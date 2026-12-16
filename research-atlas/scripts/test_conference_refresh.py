import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import refresh_conferences as refresh
from conference_discovery import enrich, interval, calls, university_event, organizer_calendar, asil_calendar


class RefreshTests(unittest.TestCase):
    def test_publication_claims_are_scoped_and_preserved(self):
        before = dict(id='academic-meeting-2027', start='2027-09-01', end='2027-09-02',
                      url='https://example.org/conference', checked='2026-12-12')
        enrich('icdret', before, 'Eligible papers will be submitted for inclusion in IEEE Xplore and will be submitted for indexing in Scopus.')
        self.assertEqual(before['publications'][0]['role'], 'platform')
        self.assertEqual(before['indexing'][0]['status'], 'organizer intention')
        later = dict(id=before['id'], start='2027-09-03', end='2027-09-04', url=before['url'], checked='2026-12-16')
        replacement = refresh.reconcile([before], [later])[0]
        self.assertEqual(replacement['publications'], before['publications'])
        self.assertEqual(replacement['indexing'], before['indexing'])
        enrich('icdret', later, 'Papers will not be submitted for inclusion in IEEE Xplore and will not be submitted for indexing in Scopus.')
        changed = refresh.reconcile([replacement], [later])[0]
        self.assertEqual([item['status'] for item in changed['publications']], ['withdrawn'])
        self.assertEqual([item['status'] for item in changed['indexing']], ['conflicting'])
        unrelated = dict(later, start='2028-09-03', end='2028-09-04')
        del unrelated['publications'], unrelated['indexing']
        self.assertEqual(refresh.reconcile([changed], [unrelated]), [unrelated])

    def test_gazipur_uses_official_publication_text_and_named_journal(self):
        row = dict(organizer='Gazipur Agricultural University', url='https://gauic.gau.edu.bd/', checked='2026-12-16')
        text = 'Publication of Book of Abstract. Submit your research for publication in the Annals of Bangladesh Agriculture.'
        enrich('gazipur-agriculture', row, text)
        self.assertEqual([item['role'] for item in row['publications']], ['abstract book', 'invitation'])
        self.assertEqual(row['publications'][1]['journal'], 'Annals of Bangladesh Agriculture')
        self.assertNotIn('indexing', row)

    def test_reviewed_publication_requires_the_source_url_and_exact_edition(self):
        row = dict(id='sample-2027', edition=2027, url='https://example.org/2027', start='2027-09-01')
        historical = dict(organization='Example', outlet='Proceedings 2026', role='historical proceedings',
                          evidence='https://example.org/2026', checked='2026-12-16')
        evidence = [dict(sourceKey='organizer', id=row['id'], edition=row['edition'], url=row['url'], publications=[historical])]
        next_edition = dict(row, edition=2028)
        partition = dict(events=[next_edition, row])
        sources = dict(organizer=partition)
        refresh.apply_reviewed_publication(sources, evidence)
        self.assertEqual(sources['organizer']['events'][0], next_edition)
        self.assertEqual(sources['organizer']['events'][1]['publications'], [historical])
        self.assertEqual(partition['events'][1], row)

    def test_community_dates_and_deadlines(self):
        self.assertIsNone(interval('January 2027 (tentative)'))
        self.assertEqual(interval('May 31 - June 2, 2027'), ('2027-05-31', '2027-06-02'))
        rows = calls({'timezone':'AoE', 'timeline':[{'deadline':'2027-02-15 23:59:59', 'comment':'Posters'}]})
        self.assertEqual((rows[0]['track'], rows[0]['at']), ('Posters', '2027-02-16T11:59:59Z'))

    def test_institutional_identity_and_date(self):
        date = 'Conference: Nov 18 - 19, 2027'
        with self.assertRaises(ValueError):
            university_event('icba', date)
        self.assertEqual(university_event('icba', 'ICBA ' + date)['start'], '2027-11-18')

    def test_preserve_successful_partition_after_failure(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'catalogue.json'
            path.write_bytes(refresh.OUTPUT.read_bytes())
            old = refresh.json.loads(path.read_text(encoding='utf-8'))
            with patch.object(refresh, 'OUTPUT', path), patch.object(refresh, 'permitted', side_effect=OSError('network unavailable')):
                refresh.refresh()
            new = refresh.json.loads(path.read_text(encoding='utf-8'))
            for key, previous in old['sources'].items():
                self.assertEqual(new['sources'][key]['events'], previous['events'])
                self.assertEqual(new['sources'][key]['success'], previous['success'])
                if previous.get('frequency') == 'manual review' or new['sources'][key]['attempted'] == previous['attempted']:
                    self.assertEqual(new['sources'][key]['status'], previous['status'])
                else:
                    self.assertEqual(new['sources'][key]['status'], 'network unavailable')

    def test_summit_campaign_does_not_fill_a_year_of_calendar_days(self):
        row = dict(url='https://ocean-icu.eu/ocean-carbon-summit/', location='Brussels, Belgium',
                   start='2026-05-26', end='2027-05-26')
        refresh.normalize_listing(row)
        self.assertEqual(row['start'], row['end'])
        row.update(start='2027-06-01', end='2027-06-02')
        refresh.normalize_listing(row)
        self.assertEqual(row['start'], '2027-06-01')

    def test_countries_require_explicit_evidence(self):
        self.assertEqual(refresh.geography('Vienna, Austria')['countryCode'], 'AT')
        self.assertEqual(refresh.geography('Vienna'), {})

    def test_malformed_title_is_rejected_at_source_boundary(self):
        with self.assertRaisesRegex(ValueError, 'title'):
            refresh.validate_record({'id':'edition', 'url':'https://example.org', 'title':'x'*201})

    def test_official_calendar_keeps_colocated_conferences_separate(self):
        listing = """
        <div class='conference-card-dates-and-location'><strong>Bangkok 2027</strong><br>
        February 15–19, 2027 | Bangkok, Thailand &amp; Online<br>
        Southeast Asian Conference on Education - (<a href="https://seace.iafor.org/">Website</a>)<br>
        Southeast Asian Conference on Arts &amp; Humanities - (<a href="https://seacah.iafor.org/">Website</a>)<br>
        Undergraduate Research Symposium - (<a href="https://iurs.iafor.org/">Website</a>)</div>
        """
        rows = list(organizer_calendar(listing, 'https://iafor.org/conferences/'))
        self.assertEqual({row['id'] for row in rows}, {'iafor-seace-2027','iafor-seacah-2027'})
        self.assertTrue(all(row['countryCode'] == 'TH' and row['format'] == 'hybrid' for row in rows))
        self.assertTrue(all(row['deadlines'] == [] for row in rows))

    def test_reviewed_conflicting_edition_is_pending_with_country(self):
        pending = refresh.reviewed_sources()['reviewed-sited-2027']
        self.assertEqual(pending['events'], [])
        self.assertEqual(pending['pending'][0]['countryCode'], 'PK')
        self.assertNotIn('start', pending['pending'][0])

    def test_law_calendar_accepts_research_forum_and_detects_changes(self):
        base = dict(name='Research Forum', url='https://asil.org/event/abc/',
                    startDate='2027-06-28', endDate='2027-06-29',
                    location={'name':'Host school', 'address':'Taipei, TWN'})
        def script(**updates):
            return '<script type="application/ld+json">'+refresh.json.dumps(dict(base, **updates, **{'@type':'Event'}))+'</script>'
        def read(body):
            return list(asil_calendar(body, 'https://asil.org/events/'))
        old = read(script())
        self.assertEqual(old[0]['disciplines'], ['Law'])
        self.assertEqual(old[0]['countryCode'], 'TW')
        self.assertEqual(read(script(name='Training session')), [])
        new = read(script(startDate='2027-06-29', eventStatus='https://schema.org/EventCancelled'))
        self.assertEqual(refresh.reconcile(old, new)[0]['status'], 'cancelled')
        self.assertEqual(refresh.reconcile(old, new)[0]['start'], '2027-06-29')
        with self.assertRaises(ValueError):
            read(script(url='https://example.org/event/abc/'))

    def test_reject_empty_or_surprising_replacement(self):
        with self.assertRaises(ValueError):
            refresh.reconcile([], [])
        old = [{'id': str(n), 'end':'2099-01-01'} for n in range(10)]
        with self.assertRaises(ValueError):
            refresh.reconcile(old, old[:1])


if __name__ == '__main__':
    unittest.main()
