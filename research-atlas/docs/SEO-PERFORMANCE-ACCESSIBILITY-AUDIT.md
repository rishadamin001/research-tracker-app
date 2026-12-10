# Search visibility, performance and accessibility

## Public discovery

The Pages build publishes one canonical entry URL, Open Graph and X metadata, a 1200 × 630 social image from the actual guest Home screen, and a minimal WebApplication JSON-LD record. Other builds receive host metadata only if an HTTPS site root is supplied. The data record has no ratings, reviews, or usage claims. The Content Security Policy is unchanged.

The static entry serves product information. Accounts, manuscripts, notes, attachments, search history and datasets still depend on the existing authentication and browser storage boundaries. Internal hash routes are part of the workspace. The release makes no changes to hostname-level robots rules or deployment redirects. The existing viewport, favicon, PWA manifest, PDF worker isolation and scholarly request recovery were retained.

## Search Console

1. In [Google Search Console](https://search.google.com/search-console/welcome), add the URL-prefix property `https://rishadamin001.github.io/research-tracker-app/`.
2. Choose HTML tag verification and send the exact `google-site-verification` meta tag for the public build. The verification tag belongs in the entry HTML head. It is public and should stay in place after verification.
3. After the updated build is published, choose Verify. Use URL Inspection on the canonical homepage to request indexing if desired. No tracking or analytics setup is needed. [Google ownership instructions](https://support.google.com/webmasters/answer/9008080)

## Academic source spot check

Zotero, Think. Check. Submit., Think. Check. Attend., Crossref Retraction Watch, OpenAlex source documentation and IEEE conference search returned HTTP 200. The learning DOI resolved to the matching Sage article URL before Sage returned 403. DOAJ, Zenodo and ACM also returned 403 to the automated probe. These responses did not establish broken destinations, so the links and records were retained. The separate provider workflow tests real search and pagination. Persistent CORS, throttling or downtime remain possible even with retry and recovery.

## Performance and accessibility

Home defers the manuscript editor, citation formatting and writing styles to the manuscript entry points. PDF.js remains lazy. The service worker stores only the bounded, same-origin feature bundles and can reopen features that have already loaded. It stores no PDF files or private responses.

| Local lab metric | 0.22.0 | 0.22.1 |
| --- | ---: | ---: |
| Decoded JavaScript requested by Home | 2,373,824 B | 1,217,599 B (49% less) |
| Desktop Home LCP | 344 ms | 424 ms |
| Throttled mobile Home LCP | 14.14 s | 8.23 s |
| Desktop / mobile accumulated layout shift | 0.037 / 0.120 | 0.038 / 0.120 |
| Desktop / mobile first opening through the demo picker | 355 / 721 ms | 764 / 4,070 ms |

Each timing is the median of three cold Edge runs against the same local production preview with account features off and the service worker blocked for measurement. Mobile used Pixel 7 emulation, 4× CPU slowdown, 80 ms latency and a 200 KiB/s download cap. The local preview serves uncompressed assets. The new build moves download time to the first writing session. Desktop LCP did not improve, mobile layout shift was similar, and this sample does not establish field Core Web Vitals or INP.

Nine contrast findings observed during the desktop Journey entrance cleared after removing the text fade while preserving movement and the reduced-motion setting. The Home, Atlas Journey, Discover, Library, Learn, Publish and practice editor samples had no axe violations on desktop or mobile in the comparison. The PDF reader gives keyboard focus and a visible outline to the zoomed page and uses 44 CSS pixel controls for coarse pointers. Automated scans do not certify conformance.

## Release verification

[PR #32](https://github.com/rishadamin001/research-tracker-app/pull/32) passed before merge. The [Pages workflow](https://github.com/rishadamin001/research-tracker-app/actions/runs/48508049414) passed 472 browser cases, 148 frontend tests, 10 backend tests and four account fixtures. The [separate live provider run](https://github.com/rishadamin001/research-tracker-app/actions/runs/48508049428) passed.

The public build at `44c1a41503ec9c21c44505e9c156cb46bdec8593` returned the expected HTTPS redirect, metadata and JPEG. Four live desktop and mobile cases passed, including citations, Word export and offline PDF reopen. Seeded Manuscript Studio, Evidence Desk and Reader dialog samples also passed the local desktop and mobile axe scans. Reader keyboard and offline verification passed locally in Firefox and WebKit.

## Follow-on work and rollback

Consider a small public learning section using existing Academy lessons on literature reviews, research questions, quartiles and sourcing. Introduce a sitemap only when there are useful standalone public URLs. Search ranking and snippets are controlled by search engines.

To roll back, use the established Pages release process to republish the previously verified 0.22.0 source at `2c727a5cb9821636e841d26d5a3b2bcb5c786e18`. Keep the existing IndexedDB and backup data. The maintenance release makes no storage schema changes.
