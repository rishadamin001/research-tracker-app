# Public event adapters. Only fixed registry URLs are requested by the collector.
import datetime as dt
import html
import io
import re
import zipfile
from pathlib import Path

CCF_URL = 'https://codeload.github.com/ccfddl/ccf-deadlines/zip/refs/heads/main'
CCF_SOURCE = 'https://github.com/ccfddl/ccf-deadlines'
COMPUTING = 'Computer science and information technology'
ENGINEERING = 'Engineering and technology'
SCIENCE = 'Natural sciences'
MEDICINE = 'Medicine and health sciences'
SOCIAL = 'Social sciences'
HUMANITIES = 'Humanities and arts'
COUNTRIES = {
    'USA':'US', 'United States':'US', 'UK':'GB', 'United Kingdom':'GB', 'Scotland':'GB',
    'China':'CN', 'Japan':'JP', 'Canada':'CA', 'Italy':'IT', 'Singapore':'SG', 'Greece':'GR',
    'Australia':'AU', 'Ireland':'IE', 'Brazil':'BR', 'France':'FR', 'Vietnam':'VN',
    'Poland':'PL', 'Sweden':'SE', 'Republic of Korea':'KR', 'South Korea':'KR',
    'India':'IN', 'Cyprus':'CY', 'Denmark':'DK', 'New Zealand':'NZ', 'Mexico':'MX',
    'Taiwan':'TW', 'Morocco':'MA', 'The Netherlands':'NL', 'Netherlands':'NL',
    'Lithuania':'LT', 'Portugal':'PT', 'Norway':'NO', 'Finland':'FI', 'Israel':'IL',
    'Hong Kong':'HK', 'Thailand':'TH', 'Malaysia':'MY', 'Hungary':'HU', 'Turkey':'TR',
    'United Arab Emirates':'AE', 'UAE':'AE', 'Luxembourg':'LU', 'Austria':'AT',
    'Zambia':'ZM', 'Colombia':'CO', 'Pakistan':'PK', 'Sri Lanka':'LK', 'Nepal':'NP', 'Indonesia':'ID',
    'Philippines':'PH', 'Jordan':'JO', 'Ethiopia':'ET', 'South Africa':'ZA', 'Argentina':'AR', 'Switzerland':'CH', 'Germany':'DE', 'Spain':'ES', 'Belgium':'BE', 'Bangladesh':'BD',
}


def event_type(title):
    for pattern, kind in [
        ('school', 'School'), ('workshop', 'Workshop'), ('symposium', 'Symposium'),
        ('congress', 'Congress'), ('conference', 'Conference'),
        ('meeting|meetup|assembly|summit', 'Research meeting'),
    ]:
        if re.search(r'\b(' + pattern + r')\b', title, re.I):
            return kind
    return 'Other academic event'


def date_of(value):
    for pattern in ('%B %d, %Y', '%b %d, %Y', '%d %B %Y', '%d %b %Y'):
        try:
            return dt.datetime.strptime(value, pattern).date().isoformat()
        except ValueError:
            pass
    raise ValueError('Unrecognized date')


def interval(value):
    match = re.fullmatch(r'([A-Za-z]+) (\d{1,2})(?: *[-–] *(?:([A-Za-z]+) )?(\d{1,2}))?,? (\d{4})', value.strip())
    if not match:
        return None
    month, first, other_month, last, year = match.groups()
    return (date_of(f'{first} {month} {year}'), date_of(f'{last or first} {other_month or month} {year}'))


def calls(edition):
    result = []
    zone = edition.get('timezone', '')
    for track in edition.get('timeline', []):
        comment = str(track.get('comment') or '')
        if len(comment) > 100:
            continue
        for key, kind, label in [('abstract_deadline','abstract','Abstract'), ('deadline','paper','Submission'),
                                 ('decision_deadline','acceptance','Decision')]:
            value = str(track.get(key, ''))
            if not re.fullmatch(r'\d{4}-\d\d-\d\d \d\d:\d\d:\d\d', value):
                continue
            when = dt.datetime.fromisoformat(value)
            row = dict(date=value[:10], label=label, kind=kind, cutoff=(value[11:]+' '+zone).strip())
            if comment:
                row['track'] = comment
            offset = re.fullmatch(r'UTC([+-]\d{1,2})?', zone)
            if zone == 'AoE' or offset:
                hours = -12 if zone == 'AoE' else int(offset[1] or 0)
                row['at'] = (when - dt.timedelta(hours=hours)).isoformat()+'Z'
            if row not in result:
                result.append(row)
    return sorted(result, key=lambda d: d['date'])[:8]


def read_community(body):
    # The MIT-licensed CCFDDL repository includes images and tools. Never
    # extract the ZIP or execute anything in it. Parse bounded data files only.
    import yaml

    class DataLoader(yaml.SafeLoader):
        def compose_node(self, parent, index):
            if self.check_event(yaml.AliasEvent):
                raise ValueError('Unexpected YAML alias')
            return super().compose_node(parent, index)

    with zipfile.ZipFile(io.BytesIO(body)) as archive:
        license_entry = archive.getinfo('ccf-deadlines-main/LICENSE')
        notice = Path(__file__).resolve().parents[1] / 'public/data/ccfddl-LICENSE.txt'
        if license_entry.file_size > 4096 or archive.read(license_entry).decode().split() != notice.read_text(encoding='utf8').split():
            raise ValueError('Changed data license requires review')
        paths = [p for p in archive.infolist() if re.fullmatch(
            r'ccf-deadlines-main/conference/[\w-]+/[\w.-]+\.yml', p.filename)]
        if not paths or len(paths) > 1200 or sum(p.file_size for p in paths) > 6_000_000:
            raise ValueError('Unexpected conference data size')
        for entry in paths:
            if entry.file_size > 100_000:
                raise ValueError('Unexpected conference file size')
            try:
                series = yaml.load(archive.read(entry), Loader=DataLoader)
            except yaml.YAMLError as error:
                raise ValueError('Invalid calendar YAML') from error
            for record in series:
                acronym = record['title']
                for edition in record.get('confs', []):
                    year = int(edition['year'])
                    if year < 2027 or not edition['link'].startswith('https://'):
                        continue
                    dates = interval(edition['date'])
                    if not dates or int(dates[0][:4]) != year:
                        continue
                    description = record['description']
                    location = edition['place']
                    if location == 'TBD':
                        location = ''
                    country = re.split(r' / | \(', location.split(',')[-1].strip())[0]
                    geography = {}
                    if country in COUNTRIES:
                        code = COUNTRIES[country]
                        geography.update(countryCode=code, country={'US':'United States','GB':'United Kingdom',
                            'NL':'Netherlands','KR':'South Korea','AE':'United Arab Emirates'}.get(code, country))
                    key = re.sub('[^a-z0-9-]+', '-', str(edition['id']).lower())
                    yield dict(id='ccf-'+key, acronym=acronym, edition=year,
                               seriesId=entry.filename.split('/')[-1][:-4], organizer='',
                               title=f'{description} ({acronym} {year})', field=COMPUTING, disciplines=[COMPUTING],
                               region='bangladesh' if country=='Bangladesh' else 'international',
                               location=location, start=dates[0], end=dates[1], url=edition['link'],
                               source=CCF_SOURCE, provenance='discovery lead', deadlines=calls(edition),
                               eventType=event_type(description), **geography)

# Registry rows describe page identities and the source's date syntax.
# No dates are generated by recurrence. A missing interval fails the partition.
PAGES = {
    'icba': ('Khwaja Yunus Ali University', 'https://www.icba.kyau.edu.bd/', SCIENCE,
             'International Conference on Biological Advancement', 'Sirajganj', r'Conference: (Nov \d+ - \d+, \d{4})'),
    'dueic': ('University of Dhaka', 'https://econduconference.du.ac.bd/', 'Economics and finance',
              'DU Economics International Conference', 'Dhaka', r'Conference Dates (\d+ January–\d+ February \d{4})'),
    'icgra': ('BUET and MIST', 'https://icgra.buet.ac.bd/2027/deadlines', ENGINEERING,
              'International Conference on Green Architecture', 'Dhaka', r'International Conference (\d+-\d+ November \d{4})'),
    'medicon': ('Sylhet Agricultural University', 'https://medicon.sau.ac.bd/important-dates', MEDICINE,
                'Scientific Conference on Veterinary Medicine', 'Sylhet', r'Conference: (\d+–\d+ January \d{4})'),
    'qpain': ('IEEE Photonics Society Bangladesh Chapter', 'https://qpain.org/', ENGINEERING,
              'International Conference on Quantum Photonics, Artificial Intelligence & Networking', 'Chattogram',
              r'Conference Dates (\d+ March - \d+ April \d{4})'),
    'miac': ('IEEE Computational Intelligence Society Bangladesh Chapter', 'https://imiac.org/', COMPUTING,
             'International Conference on Machine Intelligence and Advanced Computing', "Cox's Bazar", r'Dates (June \d+-\d+, \d{4})'),
    'ncim': ('Dhaka University of Engineering & Technology', 'https://confncim.org/', COMPUTING,
             'International Conference on Next-Generation Computing, IoT and Machine Learning', 'Gazipur',
             r'Conference Dates (June \d+–\d+, \d{4})'),
    'icdret': ('United International University', 'https://icdret.uiu.ac.bd/', ENGINEERING,
               'International Conference on the Developments in Renewable Energy Technology', 'Dhaka', r'Dates (\d+–\d+ June \d{4})'),
    'icsasd': ('Khulna Agricultural University', 'https://www.icsasd.com/', SCIENCE,
               'International Conference on Smart Agriculture for Sustainable Development', 'Khulna',
               r'Date (January \d+ – January \d+, \d{4})'),
    'iciurp': ('Chittagong University of Engineering & Technology', 'https://iciurp.cuet.ac.bd/deadlines', ENGINEERING,
               'International Conference on Integrated Urban and Regional Planning', 'Chattogram',
               r'Conference Dates (\d+ – \d+ January \d{4})'),
    'hamdard': ('Hamdard University Bangladesh', 'https://conference.hamdarduniversity.edu.bd/', MEDICINE,
                'International Conference on Natural Products & Traditional Medicine', 'Gazaria',
                r'Dates (\d+–\d+ January \d{4})'),
}
LABELS = {
    'abstract': 'Abstract submission', 'paper': 'Full paper submission',
    'acceptance': 'Acceptance notification', 'registration': 'Registration', 'camera-ready': 'Camera-ready submission',
    'early-registration': 'Early registration',
}
MILESTONES = {
    'icba': [('paper','Submission Deadline:'), ('acceptance','Notification:'), ('camera-ready','Camera Ready:'), ('registration','Registration:')],
    'dueic': [('abstract','Extended Abstract Deadline'), ('paper',r'Full Paper (?:Deadline|6,000.{1,165}?Deadline:)')],
    'icgra': [('paper','Deadline for full paper/poster submission'), ('acceptance','Notification of full paper/ poster acceptance'),
              ('camera-ready','Camera-Ready Paper Submission'), ('early-registration','Deadline for Early Bird Registration'),
              ('registration','Deadline for Regular Registration')],
    'qpain': [('paper','Paper Submission Deadline'), ('acceptance','Notification of Acceptance'),
              ('camera-ready','Camera-Ready Submission'), ('registration','Registration Deadline')],
    'ncim': [('paper','Paper Submission Deadline'), ('acceptance','Notification of Acceptance'),
             ('camera-ready','Camera-Ready Submission'), ('registration','Registration Deadline')],
    'icdret': [('paper','Paper submission closes'), ('acceptance','Acceptance notification')],
    'icsasd': [('abstract','Abstract Submission'), ('acceptance','Acceptance Notification'),
               ('paper','Full Paper Submission'), ('registration','Registration Deadline')],
    'iciurp': [('abstract','Abstract Submission Deadline'), ('acceptance','Full Paper Acceptance Notification'),
               ('paper','Full Paper Submission'), ('camera-ready','Camera-ready Paper Submission')],
    'itd': [('abstract',r'Abstract Submission: (?:November \d+, \d{4} )?'), ('acceptance',r'Acceptance Notification: (?:November \d+, \d{4} )?'),
            ('registration',r'Registration Deadline: (?:December \d+, \d{4} )?'), ('paper','Full Paper Submission:')],
}


def visible_text(body):
    text = re.sub(r'(?is)<(script|style)\b.*?</\1>|<!--.*?-->', ' ', body)
    text = ' '.join(html.unescape(re.sub('<[^>]+>', ' ', text)).split())
    return re.sub(r'(?<=\d) (th|rd|st|nd)\b', '', text)


def enrich(key, row, text):
    deadlines = []
    pattern = r'\s*(\d{1,2} [a-z]{3,9} \d{4}|[a-z]{3,9} \d{1,2}, \d{4})'
    for kind, label in MILESTONES.get(key, []):
        match = re.search(label+pattern, text, re.I)
        if match:
            deadline = dict(kind=kind, date=date_of(match[1]), label=LABELS[kind])
            if key in ('icsasd','dueic','itd') and kind == 'paper':
                deadline['track'] = 'Full papers after abstract stage'
            deadlines.append(deadline)
    if key == 'medicon':
        cutoff = re.search(r'Closes strictly before (\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)', text)
        if cutoff and 'Asia/Dhaka' in text:
            deadlines.append(dict(kind='abstract', label='Abstract submission', date=cutoff[1],
                                  cutoff='before '+cutoff[2]+' Asia/Dhaka'))
    if key == 'icerie':
        for kind, label in [('abstract','Extended Abstract Submission'), ('paper','Full Paper Submission')]:
            match = re.search(r'([A-Z][a-z]{2} \d{1,2}, \d{4}) '+label, text)
            if match:
                deadlines.append(dict(kind=kind, label=label, date=date_of(match[1])))
    if deadlines:
        row['deadlines'] = deadlines

    def publish(org, outlet, role, conditions):
        row.setdefault('publications', []).append(dict(organization=org, outlet=outlet, role=role,
            conditions=conditions, evidence=row['url'], checked=row['checked']))

    if key in ('icdret','qpain','ncim','miac') and re.search(r'submitted for inclusion (?:in|into) IEEE Xplore', text, re.I):
        publish('IEEE', 'IEEE Xplore', 'platform', 'The organizer plans to submit eligible papers to IEEE Xplore. Check presentation and quality requirements. Inclusion is subject to review.')
    if key == 'icba' and 'published in conference proceedings' in text:
        publish('ICBA', 'Conference proceedings', 'proceedings', 'The organizer lists accepted and presented papers for the proceedings.')
        if 'considered for publication in partner journals' in text:
            publish('ICBA', 'Partner journals · titles pending', 'invitation', 'Presented work may be considered for a separate journal publication.')
    if key == 'icerie' and 'Accepted papers will be published in the conference proceedings' in text:
        publish('ICERIE', 'Conference proceedings', 'proceedings', 'The organizer lists accepted papers for the proceedings.')
    if key == 'icgra' and 'Selected papers will be considered' in text:
        publish('ICGrA', 'Peer-reviewed journals · titles pending', 'invitation', 'Only selected papers will be considered for journal review.')


def university_event(key, text):
    organizer, url, field, title, city, pattern = PAGES[key]
    match = re.search(pattern, text, re.I)
    if not match or key.lower() not in text.lower():
        raise ValueError('Edition identity or event dates missing')
    value = match[1]
    day_first = re.fullmatch(r'(\d+) (?:([A-Za-z]+) )?[-–] (\d+) ([A-Za-z]+) (\d{4})', re.sub(r'\s*[-–]\s*', ' - ', value))
    if day_first:
        first, month, last, end_month, year = day_first.groups()
        start, end = date_of(f'{first} {month or end_month} {year}'), date_of(f'{last} {end_month} {year}')
    else:
        start, end = interval(value)
    year = int(start[:4])
    row = dict(id=key+'-'+str(year), acronym=key.upper(), edition=year, seriesId=key,
               title=f'{title} ({key.upper()} {year})', organizer=organizer, field=field, city=city,
               country='Bangladesh', countryCode='BD', location=city+', Bangladesh', region='bangladesh',
               disciplines=[field], url=url, source=url, provenance='organizer', eventType='Conference', deadlines=[])
    if key == 'hamdard' and re.search(r'(?:December 2026 · Gazaria|January 2026 Conference dates)',text):
        row.update(reason='The main announcement says 26–27 January 2027. The schedule and footer give conflicting dates. Confirm with the organizer.')
    else:
        row.update(start=start,end=end)
    return row


def institutional_list(body):
    # ULAB labels its current calls separately from the archive. Links are
    # evidence only. Never follow an arbitrary URL from the listing.
    current = re.split(r'(?i)>\s*Past\s*<', body)[0]
    for block in re.findall(r'(?is)<h4\b[^>]*>(.*?)</h4>', current):
        text = visible_text(block)
        link = re.search(r'href="(https://deh\.ulab\.edu\.bd/[\w/-]+)"', block)
        match = re.search(r'(.+?) on ([A-Z][a-z]+ \d+[-–]\d+, (\d{4})) Venue:', text)
        if not link or not match or 'Conference' not in text:
            continue
        year = int(match[3])
        row = dict(id='ulab-'+link[1].rstrip('/').split('/')[-1].lower().replace('_','-'),
                   title=match[1], edition=year, organizer='University of Liberal Arts Bangladesh',
                   region='bangladesh', countryCode='BD', country='Bangladesh', location='Dhaka, Bangladesh',
                   city='Dhaka', disciplines=[HUMANITIES], field=HUMANITIES, eventType='Conference',
                   provenance='organizer', url=link[1], deadlines=[])
        if link[1].endswith('/international_conference_2027') and match[2] != 'April 2-3, 2027':
            row.update(reason='The department index and conference page disagree on dates. Check with ULAB.')
        else:
            start, end = interval(match[2])
            row.update(start=start, end=end)
        yield row

def organizer_calendar(body, source):
    """Read event facts from the publisher's own linked calendar cards."""
    blocks = re.findall(r"""<div\s+class=['"]conference-card-dates-and-location['"]>(.*?)</div>""", body, re.S)
    for block in blocks:
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        date_line = next((visible_text(line) for line in lines if '|' in line), '').strip()
        date, separator, location = date_line.partition('|')
        dates = interval(date) if separator else None
        if not dates:
            continue
        start, end = dates
        location = location.strip()
        physical_location = re.sub(r'\s*&\s*Online$', '', location, flags=re.I)
        country = physical_location.split(',')[-1].strip()
        code = COUNTRIES.get(country)
        for line in lines:
            link = re.fullmatch(r"""(.*?)\s+-\s*\(<a\s+href=['"](https://([a-z0-9-]+)\.iafor\.org/?)['"][^>]*>Website</a>\).*""", line)
            if not link:
                continue
            name, url, series = link.groups()
            name = visible_text(name).strip()
            # A Symposium with a separate program may occupy fewer days than the group.
            if event_type(name) != 'Conference':
                continue
            subjects = [field for match, field in (
                ('education|language learning', 'Education'), ('arts|humanities|cultural studies|language learning|media', HUMANITIES),
                ('social sciences|psychology|behavioral sciences|cultural studies', SOCIAL),
                ('aging|gerontology', MEDICINE),
            ) if re.search(match, name, re.I)]
            if not subjects:
                continue
            row = dict(id=f'iafor-{series}-{start[:4]}', seriesId=f'iafor-{series}', title=name, url=url.rstrip('/') + '/',
                       start=start, end=end, organizer='The International Academic Forum', field=subjects[0],
                       disciplines=subjects, location=location, region='international', source=source,
                       provenance='organizer', eventType='Conference', deadlines=[])
            if code:
                row.update(country=country, countryCode=code)
            if physical_location != location:
                row['format'] = 'hybrid'
            yield row
