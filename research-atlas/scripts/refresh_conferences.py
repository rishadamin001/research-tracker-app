"""Refresh factual public event metadata from fixed official source URLs."""
import argparse
import zipfile
from conference_discovery import (CCF_URL, CCF_SOURCE, COMPUTING, PAGES, read_community, university_event,
                                  institutional_list, enrich, visible_text, event_type, organizer_calendar,
                                  asil_calendar, gau_calendar, management_annual_call, COUNTRIES as DISCOVERY_COUNTRIES)
import datetime as dt
import hashlib
import html
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / 'public/data/conferences-v1.json'
AGENT = 'ResearchAtlasConferenceCalendar/1.0'
LIMIT = 2_000_000
SOURCES = {
    'asil-calendar': ('American Society of International Law', 'https://asil.org/events/', 'Organizer Event JSON-LD', 'International', 'Law'),
    'gazipur-agriculture': ('Gazipur Agricultural University', 'https://gauic.gau.edu.bd/', 'Organizer announcement', 'Bangladesh', 'Natural sciences'),
    'aom-annual': ('Academy of Management', 'https://www.aom.org/events/annual-meeting/submitting/', 'Annual scholarly call', 'International', 'Business and management'),
    'iafor': ('The International Academic Forum', 'https://iafor.org/conferences/', 'Organizer calendar', 'International', 'Education and humanities'),
    'egu': ('European Geosciences Union', 'https://www.egu.eu/meetings/ical/', 'iCalendar', 'International', 'Environmental sciences'),
    'assa': ('American Economic Association', 'https://www.aeaweb.org/conference/future-annual-meetings', 'Future meeting schedule', 'United States', 'Economics and finance'),
    'itd': ('Green University of Bangladesh', 'https://itd.green.edu.bd/', 'Official announcement', 'Bangladesh', 'Social sciences'),
    'icmria': ('Daffodil International University', 'https://icmria.daffodilvarsity.edu.bd/', 'Official announcement', 'Bangladesh', 'Multidisciplinary research'),
    'icerie': ('Shahjalal University of Science and Technology', 'https://icerie2027.sust.edu/', 'Event JSON-LD', 'Bangladesh', 'Engineering and technology'),
}


SOURCES.update({key: (org, url, 'Organizer announcement', 'Bangladesh', field)
                for key, (org, url, field, *_) in PAGES.items()})
SOURCES['ulab'] = ('University of Liberal Arts Bangladesh', 'https://deh.ulab.edu.bd/deh.ulab.edu.bd/conferences',
                   'Department conference list', 'Bangladesh', 'Humanities and arts')
SOURCES['ccfddl'] = ('CCFDDL contributors', CCF_URL, 'MIT-licensed public dataset', 'International', COMPUTING)
BROAD = {'egu', 'assa', 'ccfddl', 'ulab', 'iafor', 'asil-calendar'}
REFRESH_DAYS = {'iafor': 3, 'asil-calendar': 3, 'gazipur-agriculture': 2, 'aom-annual': 3}
REVIEWED = Path(__file__).with_name('reviewed_conferences.json')

# Only normalize a country explicitly named in the location.
COUNTRIES = {
    **DISCOVERY_COUNTRIES,
    'Austria': 'AT', 'Luxembourg': 'LU', 'Switzerland': 'CH', 'Italy': 'IT',
    'Germany': 'DE', 'Czech Republic': 'CZ', 'Bulgaria': 'BG', 'Croatia': 'HR',
    'Belgium': 'BE', 'Estonia': 'EE', 'Spain': 'ES', 'Argentina': 'AR', 'Bangladesh': 'BD',
}


def geography(location):
    country = location.split(',')[-1].strip()
    if country not in COUNTRIES:
        return {}
    return dict(country=country, countryCode=COUNTRIES[country],
                region='bangladesh' if country == 'Bangladesh' else 'international')


def normalize_listing(row):
    row.update(geography(row['location']))
    # OceanICU identifies May 26, 2027 as the Brussels event. The iCal
    # listing spans the campaign. Apply this review only to that exact interval.
    if (row['url'] == 'https://ocean-icu.eu/ocean-carbon-summit/' and
            row['start'] == '2026-05-26' and row['end'] == '2027-05-26'):
        row.update(start='2027-05-26', title='European Ocean Carbon Summit',
                   source=row['url'], provenance='organizer', checked='2026-12-12')


class DirectOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def retrieve(url, headers=None):
    opener = urllib.request.build_opener(DirectOnly())
    request = urllib.request.Request(url, headers={'User-Agent': AGENT, **(headers or {})})
    for attempt in range(2):
        try:
            with opener.open(request, timeout=12) as response:
                limit = 18_000_000 if url == CCF_URL else LIMIT
                body = response.read(limit + 1)
                if len(body) > limit:
                    raise ValueError('Source exceeds size limit')
                return (body if url == CCF_URL else body.decode('utf-8-sig')), response.headers.get('ETag')
        except urllib.error.HTTPError as error:
            if error.code not in (502, 503, 504) or attempt:
                raise
        time.sleep(2)


def permitted(url):
    robots = urllib.robotparser.RobotFileParser()
    try:
        body, _ = retrieve(urllib.parse.urljoin(url, '/robots.txt'))
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return True
        raise
    robots.parse(body.splitlines())
    return robots.can_fetch(AGENT, url)


def parse_events(source, body):
    organization, url, _, _, field = SOURCES[source]
    base = dict(organizer=organization, field=field, disciplines=[field], source=url, deadlines=[], region='international')
    if source == 'ccfddl':
        yield from read_community(body)
    elif source == 'asil-calendar':
        yield from asil_calendar(body, url)
    elif source == 'gazipur-agriculture':
        yield from gau_calendar(body, url)
    elif source == 'aom-annual':
        yield from management_annual_call(body, url)
    elif source == 'iafor':
        yield from organizer_calendar(body, url)
    elif source in PAGES:
        yield university_event(source, visible_text(body))
    elif source == 'ulab':
        yield from institutional_list(body)
    elif source == 'egu':
        for entry in re.findall(r'BEGIN:VEVENT(.*?)END:VEVENT', re.sub(r'\r?\n[ \t]', '', body), re.S):
            props = dict(line.split(':', 1) for line in entry.splitlines() if ':' in line)
            start = dt.datetime.strptime(props['DTSTART;VALUE=DATE'], '%Y%m%d').date()
            end = dt.datetime.strptime(props['DTEND;VALUE=DATE'], '%Y%m%d').date() - dt.timedelta(days=1)
            title = props['SUMMARY'].replace(r'\,', ',')
            own = re.fullmatch(r'EGU General Assembly (\d{4})', title)
            location = props.get('LOCATION', '').replace(r'\,', ',')
            yield dict(base, id='egu-' + (own[1] if own else hashlib.sha256(props['UID'].encode()).hexdigest()[:20]),
                       organizer=organization if own else '', provenance='organizer' if own else 'society calendar',
                       seriesId='egu-general-assembly' if own else '', title=title, location=location,
                       start=start.isoformat(), end=end.isoformat(), url=props.get('URL') or url)
    elif source == 'assa':
        text = html.unescape(re.sub(r'<[^>]+>', '\n', body))
        for match in re.finditer(r'(January) (\d{1,2})[-–](\d{1,2}), (\d{4}) \([^)]+\)\s*([^\n]+)', text):
            _, first, last, year, location = match.groups()
            yield dict(base, id='assa-'+year, seriesId='assa', title='ASSA Annual Meeting '+year,
                       start=f'{year}-01-{int(first):02}', end=f'{year}-01-{int(last):02}', location=location.strip(),
                       city=re.split(r'\s[–-]\s',location)[0], countryCode='US', country='United States', url=url)
    elif source in ('itd', 'icmria'):
        visible = re.sub(r'<!--.*?-->|<script\b.*?</script>', ' ', body, flags=re.S | re.I)
        text = ' '.join(html.unescape(re.sub('<[^>]+>', ' ', visible)).split())
        title = re.search(r'<title>(.*?)</title>', body, re.S | re.I)
        if not title or source.upper() not in title[1] or '2027' not in title[1]:
            raise ValueError('Edition identity changed')
        date_pattern = (r'Conference dates:\s*([A-Za-z]+) (\d{1,2})[-–](\d{1,2}), (\d{4})' if source == 'itd'
                        else r'Conference dates:\s*(\d{1,2})[-–](\d{1,2}) ([A-Za-z]+) (\d{4})')
        dates = set(re.findall(date_pattern, text, re.I))
        if not dates:
            raise ValueError('No explicit edition interval')
        name = '5th International Conference on Innovation and Transformation for Development' if source == 'itd' else 'International Conference on Multidisciplinary Research, Innovation and Applications'
        row = dict(base, id=source+'-2027', seriesId=source, title=name, region='bangladesh',
                   country='Bangladesh', countryCode='BD', location='Bangladesh', url=url)
        if len(dates) > 1:
            yield dict(row, edition=2027, reason='Organizer pages give conflicting dates. Confirm the event interval before planning.')
        else:
            month, first, last, year = next(iter(dates)) if source == 'itd' else tuple(next(iter(dates))[i] for i in (2,0,1,3))
            def day(number):
                return dt.datetime.strptime(f'{month} {number} {year}', '%B %d %Y').date().isoformat()
            yield dict(row, start=day(first), end=day(last))
    else:
        for block in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', body, re.S):
            item = json.loads(block)
            if item.get('@type') != 'Event':
                continue
            location = item['location']
            city = location['address']['addressLocality']
            if location['address']['addressCountry'] != 'BD' or 'ICERIE 2027' not in item['name']:
                raise ValueError('Unexpected edition or country')
            yield dict(base, id='icerie-2027', seriesId='icerie', title=item['name'],
                       start=item['startDate'], end=item['endDate'], location=city+', Bangladesh', city=city,
                       country='Bangladesh', countryCode='BD', region='bangladesh', url=url, venue=location['name'])


def validate_record(row):
    for key, maximum in [('title',200), ('location',160), ('organizer',200), ('field',100), ('id',100), ('venue',160), ('city',100), ('url',1200)]:
        value = row.get(key, '')
        if not isinstance(value,str) or len(value) > maximum or key in ('title','id','url') and not value.strip():
            raise ValueError('Malformed source field: '+key)
    link = urllib.parse.urlsplit(row['url'])
    if link.scheme != 'https' or not link.hostname or link.username or link.password or any(ord(c)<=32 for c in row['url']):
        raise ValueError('Invalid source link')


def reconcile(old, incoming):
    records = {row['id']: row for row in incoming}
    if not records or len(records) != len(incoming) or len(records) > 2000:
        raise ValueError('Missing, duplicate or excessive records')
    active = {r['id'] for r in old if r['end'] >= dt.date.today().isoformat()}
    if len(active) >= 4 and len(set(records) & active) < len(active) * .6:
        raise ValueError('Large catalogue reduction requires review')
    for row in incoming:
        if dt.date.fromisoformat(row['end']) < dt.date.fromisoformat(row['start']):
            raise ValueError('Invalid event interval')
        link = urllib.parse.urlsplit(row['url'])
        if link.scheme != 'https' or not link.hostname or link.username or link.password:
            raise ValueError('Invalid event URL')
    previous = {row['id']: row for row in old}
    for event_id in records.keys() & previous.keys():
        records[event_id] = reconcile_publication(previous[event_id], records[event_id])
    return sorted((previous | records).values(), key=lambda r: r['id'])


def reconcile_publication(previous, current):
    def edition(row):
        return row.get('edition', int(row['start'][:4]))

    if edition(previous) != edition(current):
        return current
    merged = dict(current)
    for field, keys, warnings in [
        ('publications', ('organization', 'outlet', 'role'), ('withdrawn', 'conflicting')),
        ('indexing', ('database', 'status', 'evidence'), ('discontinued', 'conflicting')),
    ]:
        unique = {}
        for item in previous.get(field, []) + current.get(field, []):
            key = tuple(' '.join(item[name].casefold().split()) for name in keys)
            old = unique.get(key)
            if old and item['checked'] == old['checked'] and old.get('status') in warnings and item.get('status') not in warnings:
                continue
            if not old or item['checked'] >= old['checked']:
                unique[key] = item
        if not unique:
            continue
        ordered = sorted(unique.values(), key=lambda item: (item['checked'], item.get('status') in warnings), reverse=True)
        if field == 'indexing':
            contradicted = {}
            for item in ordered:
                if item['status'] in warnings:
                    contradicted.setdefault(item['database'].casefold(), item['checked'])
            ordered = [item for item in ordered if item['status'] in (*warnings, 'previous edition', 'series only') or
                       contradicted.get(item['database'].casefold(), '') < item['checked']]
        merged[field] = ordered[:12]
    return merged


def reviewed_sources(ledger=None):
    ledger = ledger if ledger is not None else json.loads(REVIEWED.read_text(encoding='utf-8'))
    checked = dt.date.fromisoformat(ledger['checked']).isoformat()
    stamp = checked + 'T00:00:00+00:00'
    partitions = {}
    for facts in ledger['events'] + ledger.get('pending', []):
        country = facts.get('country', '')
        code = COUNTRIES[country] if country else None
        row = dict(facts, field=facts['disciplines'][0], **({'countryCode': code} if code else {}),
                   region='bangladesh' if code == 'BD' else 'international',
                   checked=checked, source=facts['url'], provenance='organizer',
                   eventType=facts.get('eventType', event_type(facts['title'])))
        validate_record(row)
        key = 'reviewed-' + row['id']
        state = dict(organization=row['organizer'], url=row['source'], broad=False, method='Reviewed organizer announcement',
                     area=country or 'International', discipline=row['field'], frequency='manual review', access='Selected factual fields only',
                     verification='Recheck the organizer page before planning.', attempted=stamp, success=stamp, status='ok')
        if 'reason' in row:
            partitions[key] = dict(state, events=[], pending=[row])
        else:
            partitions[key] = dict(state, events=reconcile([], [row]), pending=[])
    return partitions


def apply_reviewed_publication(sources, facts):
    for item in facts:
        key = item['sourceKey']
        partition = sources.get(key, {})
        events = partition.get('events', [])
        for index, row in enumerate(events):
            if all(row.get(key) == item[key] for key in ('id', 'edition', 'url')):
                supplement = dict(row, publications=item['publications'], indexing=item.get('indexing', []))
                sources[key] = dict(partition, events=[*events[:index], reconcile_publication(supplement, row), *events[index+1:]])
                break


def meaningful_catalogue(snapshot):
    def facts(event):
        stable = {key: value for key, value in event.items() if key != 'checked'}
        for field in ('publications', 'indexing'):
            if field in stable:
                stable[field] = [{key: value for key, value in item.items() if key != 'checked'} for item in stable[field]]
        return stable

    return {
        key: {
            **{name: value for name, value in source.items() if name not in ('attempted', 'success', 'status', 'etag', 'events', 'pending')},
            'status': 'ok' if source['status'] == 'unchanged' else source['status'],
            **{name: [facts(event) for event in source.get(name, [])] for name in ('events', 'pending')},
        } for key, source in snapshot['sources'].items()
    }


def refresh(only=None):
    previous = json.loads(OUTPUT.read_text(encoding='utf-8')) if OUTPUT.exists() else {'sources': {}}
    clock = dt.datetime.now(dt.timezone.utc)
    now = clock.isoformat(timespec='seconds')
    stop_at = time.monotonic() + 225
    result = {'version': 1, 'attempted': now, 'sources': dict(previous['sources']) if only else {}}
    ordered = sorted(SOURCES, key=lambda name: previous['sources'].get(name, {}).get('attempted', ''))
    for key in ordered:
        org, url, method, area, field = SOURCES[key]
        if only and key not in only:
            continue
        state = previous['sources'].get(key, {'events': []}).copy()
        if not only and time.monotonic() > stop_at:
            if key in previous['sources']:
                result['sources'][key] = state
            continue
        days = REFRESH_DAYS.get(key, 1)
        attempted = state.get('attempted')
        if not only and days > 1 and attempted and state.get('status') in ('ok', 'unchanged') and (
                clock - dt.datetime.fromisoformat(attempted) < dt.timedelta(days=days)):
            result['sources'][key] = state
            continue
        state.update(organization=org, url=CCF_SOURCE if key=='ccfddl' else url, broad=key in BROAD, method=method, area=area, discipline=field, attempted=now,
                     frequency='daily' if days == 1 else f'every {days} days',
                     access='MIT' if key == 'ccfddl' else 'Public event facts only. Respect robots directives.',
                     verification='Verify dates and submission tracks against the event organizer.')
        try:
            if not permitted(url):
                raise ValueError('Robots directives restrict access')
            body, etag = retrieve(url, {'If-None-Match': state['etag']} if state.get('etag') else {})
            found = [dict(row, checked=now[:10]) for row in parse_events(key, body)]
            text = visible_text(body) if key in PAGES or key in ('itd','icerie','gazipur-agriculture') else ''
            for row in found:
                validate_record(row)
                if 'start' in row:
                    row.setdefault('eventType', event_type(row['title']))
                    if text:
                        enrich(key, row, text)
                    if key == 'egu' and row['provenance'] == 'society calendar':
                        title = row['title'].lower()
                        field = 'Natural sciences'
                        if re.search('flood|climate|river|water|estuar|ocean|hydrometeorology', title):
                            field = 'Environmental sciences'
                        elif 'ai researcher' in title:
                            field = COMPUTING
                        elif 'multidisciplinary' in title:
                            field = 'Multidisciplinary research'
                        row.update(field=field,disciplines=[field])
            pending = [row for row in found if 'reason' in row]
            dated = [row for row in found if 'start' in row]
            pending_ids = {row['id'] for row in pending}
            old_records = {row['id']: row for row in state['events']}
            for row in pending:
                if row.get('status') in ('postponed', 'cancelled') and row['id'] in old_records:
                    dated.append(dict(old_records[row['id']], status=row['status'], checked=now[:10]))
            prior = [row for row in state['events'] if row['id'] not in pending_ids]
            events = prior if pending and not dated else reconcile(prior, dated)
            state.update(events=events, pending=pending, etag=etag, success=now, status='ok')
        except urllib.error.HTTPError as error:
            if error.code == 304 and (state['events'] or state.get('pending')):
                state.update(success=now, status='unchanged')
            else:
                state['status'] = 'HTTP '+str(error.code)
        except (OSError, ValueError, KeyError, TypeError, AttributeError, OverflowError, zipfile.BadZipFile, RecursionError) as error:
            state['status'] = str(error)[:160]
        if key == 'egu' and state['status'] == 'ok':
            for record in state['events']:
                normalize_listing(record)
        print(key, state['status'], len(state['events']))
        result['sources'][key] = state
    ledger = json.loads(REVIEWED.read_text(encoding='utf-8'))
    result['sources'].update(reviewed_sources(ledger))
    apply_reviewed_publication(result['sources'], ledger.get('publicationEvidence', []))
    previous_check = previous.get('attempted')
    if not only and previous_check and clock - dt.datetime.fromisoformat(previous_check) < dt.timedelta(days=7) and (
            meaningful_catalogue(previous) == meaningful_catalogue(result)):
        print('No catalogue facts or source availability changed')
        return
    temp = OUTPUT.with_suffix('.tmp')
    encoded = json.dumps(result, ensure_ascii=False, indent=2)+'\n'
    if len(result['sources']) > 64 or len(encoded.encode('utf-8')) > LIMIT:
        raise ValueError('Catalogue exceeds the current snapshot budget. Split source partitions before publishing.')
    temp.write_text(encoded, encoding='utf-8')
    os.replace(temp, OUTPUT)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', choices=SOURCES, action='append', help='Refresh only named sources and retain the other partitions.')
    refresh(parser.parse_args().source)
