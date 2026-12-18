# Play Data Safety worksheet for 0.45.1

Review against the Play-signed build before filing. This worksheet includes the browser-based workspace launched by the Android wrapper. [Google Play Data Safety guidance](https://support.google.com/googleplay/android-developer/answer/10787469)

| Flow | Data and destination | Suggested classification |
| --- | --- | --- |
| Optional Google sign-in | Google and Supabase process account identifier, name, email and avatar information. Supabase stores identity and sessions. The browser stores its PKCE session. | Collected, optional, account management. Review the service-provider and user-initiated transfer exceptions before answering sharing. |
| Private academic profile | Supabase stores user-entered academic fields, ORCID, display name and profile preference. Activity is read from local data. | Collected, optional, account management and app functionality. Review Name, User IDs and Other personal info. Confirm processor treatment before excluding sharing. |
| Scholarly lookups | OpenAlex, Europe PMC and Crossref receive the requested search terms and filters or work IDs, ISSNs and DOIs. Search history is also saved on-device. | Review In-app search history and Other user-generated content. App functionality. Treat third-party transfers as sharing unless the applicable exception is verified. Do not assume ephemeral processing. |
| Scholar, institution and live suggestions | OpenAlex or ROR receive names, lookups and filters. Opt-in suggestions can send typed terms before submission. | Review optional search history and third-party processing. Avoid confidential terms. |
| Research Quest and Academy | Project milestone confirmations and browser-local skills. | Local unless the user transfers an export. |
| External scholarly and calendar links | Clicking a named service sends the query or chosen event details to the external destination. Calendar file exports are local. | Review the user-initiated transfer exception for external links. Files that stay on the device are outside collection. |
| Site host and catalogue | GitHub Pages and GitHub raw hosting receive ordinary HTTPS connection information. The catalogue is shared, and tracker entries remain on the device. | Confirm provider log handling and relevant identifier categories. Ordinary web requests do not establish location tracking by Atlas. |
| Projects, manuscripts, plans, PDFs, Reader notes, snapshots and backups | Browser-local processing and storage with local downloads and optional backup encryption. | Outside collection when kept on-device. |
| Ads, diagnostics and wrapper | No Atlas ad SDK, product analytics or marketing cookies were identified. Android Browser Helper uses the device browser. | Confirm on the final build and review browser/Play processing separately. |

Working answers for review. The app collects some data. Sign-in and private profiles are optional. Service connections use HTTPS. Confirm processing roles and retention with the owner. Answer Yes on account deletion only after the public route and genuine Supabase deletion pass. Internal-only testing is exempt from the form. Closed testing and production require it. See [Privacy](../PRIVACY.md).
