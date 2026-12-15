# Conference coverage at 15 December 2026

Compared the packaged catalogue from main's 15 December refresh (`55a69e9`) with the expanded snapshot. Counts use 15 December for both catalogues. Upcoming includes ongoing events and excludes cancelled and postponed records. A future deadline is a source-reported cutoff. Confirm current submission availability on the event page.

| Measure | Before | After |
| --- | ---: | ---: |
| Unique catalogue events | 279 | 333 |
| Upcoming or ongoing | 277 | 331 |
| Upcoming submission deadline | 106 | 119 |
| Any recorded submission deadline | 222 | 241 |
| Submission status unknown | 55 | 88 |
| Scheduled source partitions | 18 | 19 |
| Manually reviewed edition partitions | 0 | 35 |
| Duplicate records reconciled | 6 | 8 |
| Organizer-sourced upcoming | 35 | 89 |
| Society-listed upcoming | 11 | 11 |
| Discovery leads upcoming | 231 | 231 |
| Feed records from CCFDDL | 234 of 265 (88.3%) | 234 of 321 (72.9%) |

## Discipline

An event can appear in more than one discipline when its announced scope supports it.

| Discipline | Before | After |
| --- | ---: | ---: |
| Business and management | 1 | 3 |
| Computer science and information technology | 239 | 239 |
| Economics and finance | 4 | 6 |
| Education | 2 | 17 |
| Engineering and technology | 10 | 12 |
| Environmental sciences | 11 | 15 |
| Humanities and arts | 1 | 18 |
| Law | 1 | 9 |
| Mathematics and statistics | 1 | 6 |
| Medicine and health sciences | 2 | 7 |
| Multidisciplinary research | 2 | 7 |
| Natural sciences | 9 | 11 |
| Social sciences | 5 | 21 |

## Host location

Country counts use announced locations. Unknown includes records without a verified physical country.

| Code | Before | After |
| --- | ---: | ---: |
| AR | 1 | 1 |
| AT | 5 | 6 |
| AU | 6 | 6 |
| BD | 19 | 22 |
| BE | 3 | 3 |
| BG | 1 | 1 |
| BR | 4 | 4 |
| CA | 10 | 10 |
| CH | 3 | 3 |
| CN | 14 | 14 |
| CO | 0 | 1 |
| CY | 3 | 3 |
| CZ | 1 | 1 |
| DE | 11 | 11 |
| DK | 3 | 3 |
| EE | 1 | 1 |
| ES | 6 | 8 |
| FI | 1 | 1 |
| FR | 5 | 7 |
| GB | 8 | 12 |
| GR | 7 | 7 |
| HK | 0 | 1 |
| HR | 1 | 1 |
| HU | 0 | 1 |
| IE | 6 | 8 |
| IN | 3 | 3 |
| IT | 8 | 10 |
| JP | 13 | 20 |
| KR | 4 | 5 |
| LK | 0 | 1 |
| LT | 1 | 1 |
| LU | 1 | 1 |
| MA | 2 | 2 |
| MX | 3 | 5 |
| MY | 1 | 2 |
| NL | 12 | 12 |
| NP | 0 | 2 |
| NZ | 3 | 3 |
| PK | 0 | 2 |
| PL | 3 | 3 |
| PT | 1 | 2 |
| SE | 3 | 3 |
| SG | 7 | 7 |
| TH | 1 | 11 |
| TW | 2 | 3 |
| US | 66 | 72 |
| VN | 3 | 3 |
| ZM | 0 | 1 |
| unknown | 21 | 21 |

## Collection and reuse

- The scheduled GitHub Actions job reuses the existing public source partitions, conditional requests, validation and last-known-good retention. It checks the [IAFOR organizer calendar](https://iafor.org/conferences/) at most once every three days after success. The collector reads the published titles, dates, location labels and event links. Separate events in the same series stay separate.
- Reviewed sources store selected facts and direct evidence URLs. Reviewed editions are identified as such in the catalogue and are rechecked by editing the ledger. The disclosed Thai geography registration rates distinguish the posted categories. Conflicting SITED dates are listed separately as pending, with Pakistan identified from the organizer page. [Thai geography announcement](https://geographythailand.org/agc2027/) · [SITED organizer announcement](https://sitedapp.ptut.edu.pk/) · [Conflicting schedule](https://arslancited.ptut.edu.pk/dates-fees)
- The [Wikidata query host](https://query.wikidata.org/robots.txt), [ICTP Indico](https://indico.ictp.it/robots.txt), [CERN Indico](https://indico.cern.ch/robots.txt), and [UNESCO DataHub](https://data.unesco.org/robots.txt) restrict the respective query or export paths in their robots files. They are excluded from the scheduled collector. [Confref and ConfIDent](https://www.confref.org/datasets/) are candidates for series identity and historical metadata. [Sciencesconf](https://www.sciencesconf.org/) remains a discovery candidate pending an approved reusable feed.
- [Still Open](https://stillopen.org/dataset) publishes under CC BY-NC-SA 4.0. Its dataset is outside the released feed. The [UNSD export](https://unstats.un.org/capacity-development/calendar/download/) permits CC BY-SA reuse with attribution and source-rights checks. Its retrieved forward calendar yielded too few clearly academic conference records to justify an additional licensed partition in this release.

## Remaining gaps

The catalogue remains below the 1,000-event objective and still leans toward computing. Indonesia, the Philippines, the Middle East and much of Africa need additional organizer coverage. Thailand and Bangladesh have improved but some universities have undated or conflicting announcements. The snapshot still fits the existing 2 MB transfer budget. The collector rejects overflow. Split country or source downloads only when actual output approaches that limit.

Run `node --import tsx scripts/report-conference-coverage.ts 2026-12-15` to reproduce the snapshot totals.
