# Conference publication evidence · 0.34.0

Compared the previous shipped catalogue and this candidate on 16 December 2026. Counts use each release’s reconciliation rules. The same SUST social-science edition was listed under two titles and now has one card.

| Measure | 0.33.0 | 0.34.0 candidate |
| --- | ---: | ---: |
| Upcoming or ongoing events | 341 | 340 |
| Source records with publication relationships | 7 | 11 |
| Distinct upcoming events with publication relationships | 12 | 15 |
| Events with organizer-evidenced current-edition publication opportunities, including conditional routes | 11 | 14 |
| Bangladesh events with current-edition publication opportunities | 9 | 11 |
| Events with previous-edition proceedings or indexing evidence | 5 | 6 |
| Events with verified earlier-edition indexing evidence in DBLP | 4 | 4 |
| Events with independent exact-edition or series-level index evidence | 0 | 0 |

GAU’s abstract book and separate journal invitation use the existing scheduled official announcement. IUB’s law proceedings and SUST’s abstract book and journal special issue use reviewed organizer announcements. The existing AOM source record carries separate 2027 and 2026 proceedings evidence, reconciled against its exact edition, ID and organizer URL. ULAB’s conflicting dates still require confirmation. [GAU](https://gauic.gau.edu.bd/) · [IUB](https://iub.ac.bd/page/4th-IUB-Undergraduate-Law-Students-Research-Conference-2027) · [SUST](https://icss2027.sust.edu.bd/) · [AOM 2027](https://www.aom.org/events/annual-meeting/registering-and-attending/) · [AOM archive](https://www.aom.org/publications/journals/proceedings/)

DBLP provides directly identifiable computer-science editions. The ACM CHI 2025 proceedings DOI and ISBN were matched against the publisher and the Crossref DOI record. Crossref registration and OpenAlex bibliographic coverage can help identify historical works. Scopus and Web of Science need their own coverage evidence. No paid API, generic scholarly search, publisher scraping or per-visitor enrichment was added. The collector distinguishes explicit organizer indexing intentions from verified coverage and preserves evidence when a source is temporarily unavailable. [DBLP edition](https://dblp.org/rec/conf/chi/2025.html) · [ACM proceedings](https://doi.org/10.1145/3706598) · [Crossref metadata terms](https://www.crossref.org/services/metadata-retrieval/) · [OpenAlex metadata](https://help.openalex.org/how-to/platform-metadata/) · [Scopus sources](https://www.scopus.com/sources) · [Web of Science Master Journal List](https://mjl.clarivate.com/home)

Run `node --import tsx scripts/report-conference-coverage.ts 2026-12-16` to reproduce the candidate counts.

## Bangladesh-first 0.33.0 candidate comparison

The 15 December comparison uses the same date and the two packaged snapshots. Upcoming and ongoing records exclude cancellations and postponements. Bangladesh is the first-use view. The preference, international view and remote shortcut are available without location access.

| Measure | Public 0.31.0 baseline | Candidate |
| --- | ---: | ---: |
| Unique records | 333 | 342 |
| Upcoming or ongoing | 331 | 340 |
| Bangladesh | 22 | 26 |
| Law | 9 | 13 |
| Organizer-sourced | 89 | 98 |
| Upcoming submission deadlines | 119 | 125 |
| Society listings | 11 | 11 |
| Community leads | 231 | 231 |
| Verified open calls with announced windows or a recent explicit open notice | 0 | 4 |
| Events with edition-specific remote presentation evidence | 0 | 5 |
| Verified open calls with remote presentation | 0 | 1 |
| Scheduled source partitions | 19 | 22 |

Changes by other disciplines: business and management 3 → 4, economics and finance 6 → 7, engineering and technology 12 → 13, natural sciences 11 → 13, and social sciences 21 → 23. Other discipline totals stay as listed in the 0.31.0 After column below. Country changes besides Bangladesh: Australia 6 → 7, India 3 → 4, Taiwan 3 → 4, and unknown or online-only location 21 → 23. Other countries stay as shown below. These counts measure catalogue coverage, and dates and participation terms should be checked with the organizer.

The open-call filter uses an announced opening date or an explicit notice checked within the last 14 days, in addition to a future or same-day cutoff. An online submission form, a virtual audience, or a hybrid label alone does not prove off-site presentation. The remote filter requires a separate evidence link. [IUB undergraduate conference](https://iub.ac.bd/page/4th-IUB-Undergraduate-Law-Students-Research-Conference-2027) · [ACSS remote presentation](https://acss.iafor.org/call-for-papers/) · [ISA Virtual call](https://www.isanet.org/Conferences/Virtual-2027/Call)

## Source candidate registry

Discovery candidates are manually checked. Only the sources named in the collector registry run automatically. Start with the [Bangladesh UGC directory](https://ugc.gov.bd/service-details/permanent-campus-information) and official university or society announcements. A checked source link is not approval to reuse its page or crawl additional paths.

| Candidate group | Approach and current coverage |
| --- | --- |
| Dhaka and Gazipur | [University of Dhaka](https://www.du.ac.bd/), [BUET](https://www.buet.ac.bd/), [IUB](https://iub.ac.bd/), [NSU](https://www.northsouth.edu/), [BRAC University](https://www.bracu.ac.bd/), [EWU](https://www.ewubd.edu/), [AIUB](https://www.aiub.edu/), [UIU](https://www.uiu.ac.bd/), [DIU](https://daffodilvarsity.edu.bd/), [ULAB](https://ulab.edu.bd/), [AUB](https://aub.ac.bd/), [Jahangirnagar University](https://juniv.edu.bd/), [BMU](https://bmu.ac.bd/) and [MIST](https://mist.ac.bd/). Existing approved edition feeds remain. Gazipur Agricultural University's official event page is newly monitored. The IUB page renders its announcement in a browser and was reviewed manually. |
| Other divisions | [University of Rajshahi](https://www.ru.ac.bd/), [University of Chittagong](https://cu.ac.bd/), [SUST](https://www.sust.edu/), [Khulna University](https://ku.ac.bd/), [Bangladesh Agricultural University](https://bau.edu.bd/) and [JUST](https://just.edu.bd/). The current SUST social science and JUST materials events are reviewed editions. The generic HTTP responses carry little conference data. Keep looking for readable official calendars and Bangla announcements. |
| Law | ASIL's public listing supplies Event JSON-LD and now runs automatically. The adapter selects academic meetings and research forums and excludes seminars and training. [ESIL](https://esil-sedi.eu/events/) has a public calendar, but the tested calendar-export path returned HTML and contains duplicate-language listings. [ICON·S](https://www.icon-society.org/icon-s-annual-conference/), [Law and Society](https://www.lawandsociety.org/) and [ALSA](https://www.alsa.asia/) remain manual evidence while reusable feeds are evaluated. |
| Business and other disciplines | AOM's public annual scholarly call is monitored and its journal calls are excluded. The existing IAFOR public organizer calendar continues. The separate ACSS, SEACE and SEACAH call pages substantiate virtual presentation on those editions. |

The new sources ran through the existing collector with robots checks, HTTPS-only nonredirecting requests, timeouts and conditional ETags where offered. Work is ordered by oldest attempt and bounded. The snapshot keeps a 2 MB cap and the existing offline last-known-good behavior. A routine unchanged run skips its data commit except for a weekly freshness update. An explicit organizer cancellation or postponement keeps the saved identity and personal notes. External calendar exports are separate copies.

Further verified coverage is needed across Bangladeshi institutions and disciplines. The candidate remains below 100 Bangladesh events, 200 law events and 1,500 total upcoming opportunities. There are no additional recurring services.

## 0.31.0 coverage at 15 December 2026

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
