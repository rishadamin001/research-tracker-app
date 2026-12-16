# Scholarly search feasibility

## PubMed records in Paper Search

The source selector now offers **PubMed records · via Europe PMC** alongside broader Europe PMC coverage. It selects the existing `SRC:MED` collection. The request, search record, and paper metadata retain Europe PMC attribution. Papers retain the Europe PMC MED record identifier, normalized DOI where supplied, and existing cursor pagination, filters, saving and backup format. Core records can include citation counts, abstracts, dates and open-copy links when supplied. The scope covers PubMed records available from Europe PMC and has its own search and update behavior. [Europe PMC REST reference](https://europepmc.org/RestfulWebService)

Direct NCBI ESearch returns IDs and counts, including PubMed fielded search and MeSH behavior. ESummary retrieves summaries for IDs. EFetch provides the detailed PubMed XML record. ESearch uses `retstart` and `retmax` and exposes the first 10,000 PubMed matches. NCBI documents three requests per second per IP without a key and ten per second by default with a key. The direct route would require a separate ID-to-record retrieval step and adapter, with benefits for PubMed-specific search or XML fields. The current source choice needs neither. [NCBI request policy](https://www.ncbi.nlm.nih.gov/books/NBK25497/?report=printable) · [NCBI endpoint reference](https://www.ncbi.nlm.nih.gov/books/NBK25499/?report=printable)

## Semantic Scholar

Academic Graph exposes keyword search, paper details by supported identifiers such as DOI, references and citations. Relevance search accepts an offset and limit and returns paper records plus a continuation offset when available. Reference and citation pages have separate endpoints. The Recommendations API accepts seed paper identifiers and returns recommended papers. A future Atlas action could request one relationship from a saved or previewed paper and use the existing Library save flow. [Academic Graph reference](https://api.semanticscholar.org/api-docs/graph) · [Recommendations reference](https://api.semanticscholar.org/api-docs/recommendations)

Anonymous callers share quota, and AI2 may throttle further. AI2 lists an introductory keyed limit of 1 request per second across endpoints. Attribution to Semantic Scholar is required. The applicable data licenses vary, including CC BY-NC and ODC-BY. Commercial use would need a field and license review. A future keyed candidate would need an approved server-side secret and a narrow, rate-limited route with bounded retries, honoring `Retry-After` when supplied. The optional gateway template is a possible starting point if hosting and provider terms are approved. The probe results below provide no basis for enabling this integration in production. [API access guidance](https://www.semanticscholar.org/product/api) · [API license](https://webflow.semanticscholar.org/product/api/license)

Google Scholar and ResearchGate remain ordinary, user-opened external links. Google Scholar's official help declines bulk access and directs automated clients to its robots policy. ResearchGate's service terms restrict automated collection. No supported public search API was identified for either service. [Google Scholar help](https://scholar.google.com/intl/en-US/scholar/help.html) · [ResearchGate terms](https://www.researchgate.net/terms-of-service)

## Live observations

16 December 2026, unauthenticated requests from Node and actual Edge Chromium fetches on a loopback page. Each probe made one request per environment, with a 12-second limit.

| Probe | Node | Browser |
| --- | --- | --- |
| Europe PMC PubMed search | Initial timeout. Focused follow-up returned HTTP 200 in 3.2 s, two MED records and a cursor. | Initial timeout. Follow-up returned HTTP 200 in 3.4 s, two MED records and a cursor. |
| NCBI ESearch, ESummary, EFetch | Each returned HTTP 200 in 0.4–0.7 s with wildcard CORS. | Each returned readable HTTP 200 in 0.4–1.1 s, including valid EFetch XML. |
| Semantic Scholar keyword search and DOI detail | Both returned HTTP 429 in 0.3–1.1 s. The responses had no Retry-After or Access-Control-Allow-Origin header. | Both fetches rejected with a TypeError in 0.3–0.8 s, leaving the HTTP status unreadable to the page. Browser access to successful responses remains unestablished. |

Use `node scripts/probe-scholarly-apis.mjs` for the fixed examples, or pass a label prefix such as `"Europe PMC"` to limit it to one service. An optional `ATLAS_CHROMIUM_PATH` can supply an installed Chromium executable. The release suite validates success and failures with deterministic fixtures and does not require this probe.

The proposed PubMed source option has zero incremental recurring service cost. Europe PMC remains an external availability dependency. Semantic Scholar remains an external link while keyed reliability, quota, licensing and any hosting costs are reviewed. No payment, key, or service setup is required to review this candidate.
