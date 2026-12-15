# Research Atlas 0.32.0 Play candidate

## Release gates

- The owner approves `com.researchatlas.app`, confirms the developer identity and supplies a monitored private support and privacy email. Set the repository Actions variable `ATLAS_PRIVACY_CONTACT_EMAIL` to that address.
- Apply the migration first to an isolated Supabase environment. Verify a disposable Google account's new OAuth session, email confirmation, deletion and stale-session rejection. Confirm refresh-token revocation and account isolation. Apply to production before exposing the new UI. Verify the guest-accessible `#privacy`, `#support` and `#account-deletion` routes after a separately approved Pages release. [Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111) · [Supabase sessions](https://supabase.com/docs/guides/auth/sessions)
- Version 0.32.0 preserves this site's origin and device-local data. Account deletion removes the Supabase account and profile in one transaction. The profile policies also check the JWT's live session. Complete the installed Play build and physical-device checks before wider testing.

## Android build and signing

Use JDK 17, Gradle 8.11.1, Android SDK and Build Tools 36. Build the debug device check with `:app:assembleDebug`. Build with `-PatlasProduction=true :app:bundleRelease` for the proposed `com.researchatlas.app`, Android `1.0.0`, version code 2, min API 24 and target API 36. Without an upload key the bundle is unsigned. [Target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878) · [16 KB compatibility](https://developer.android.com/guide/practices/page-sizes)

After approving the package, generate an upload key in Android Studio under **Build → Generate Signed Bundle/APK**. Keep the keystore outside the repository. Back it up encrypted in owner-controlled storage and keep the recovery secret separately. Supply `ATLAS_UPLOAD_KEYSTORE`, `ATLAS_UPLOAD_STORE_PASSWORD`, `ATLAS_UPLOAD_KEY_ALIAS` and `ATLAS_UPLOAD_KEY_PASSWORD` privately to Gradle and clear them after use. Check the resulting AAB with `jarsigner -verify`. [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756)

## Digital Asset Links

The project site cannot publish files at the account origin root. The remote check found no accessible `rishadamin001.github.io` user-site repository. A Pages user site in that repository can serve `/.well-known/assetlinks.json` while the existing app remains at `/research-tracker-app/`. Confirm root ownership and preserve any existing user-site build and assets. Use an Actions artifact or include `.nojekyll` when publishing directly. Review other applications on the same origin before associating it with the Android app.

Complete [the template](assetlinks.template.json) with the approved package and the **Play app-signing** SHA-256 fingerprint from App integrity. The upload fingerprint signs the bundle sent to Play. The debug fingerprint is for the local APK. Use the certificate matching the installed app for any test association. Publish only approved associations. Check HTTPS 200, JSON content type, absence of redirects, and matching package and SHA-256 at the origin root. Use `node scripts/check-android-web-prerequisites.mjs URL --package PACKAGE --fingerprint FINGERPRINT` and test trusted fullscreen on the Play-installed app. [GitHub Pages site types](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Digital Asset Links](https://developer.android.com/training/app-links/configure-assetlinks)

## Play Console checklist

1. Use the existing developer account. Complete any identity and physical-device verification it shows. Confirm package, developer display name, contact details and Education or Productivity category before creating the app. [Create an app](https://support.google.com/googleplay/android-developer/answer/9859152)
2. Review the listing, assets, privacy and deletion URLs, and [Data Safety worksheet](PLAY-DATA-SAFETY.md). Finish reviewer access, ads, target audience and content-rating declarations using the installed candidate. [App content](https://support.google.com/googleplay/android-developer/answer/9859455)
3. Configure Play App Signing after approval. Start with internal testing once upload is authorized. Add approved accounts and share the opt-in link. Qualifying personal accounts need at least 12 testers opted into a closed test for 14 consecutive days before applying for production access. Check the dashboard for the owner’s requirements and review pre-launch results. Proceed to production only with explicit approval. [Testing tracks](https://support.google.com/googleplay/android-developer/answer/9845334) · [Closed-test rule](https://support.google.com/googleplay/android-developer/answer/14151465)

## Physical-device tester checklist

Use a dedicated test profile and disposable research data. Record device, Android version, browser, app identity and signing source. Verify launch and splash, guest onboarding, Idea Lab, Atlas Journey, Focus Studio and planning. Save a search result, open the Library, attach a sample PDF, add an annotation, and type and format a manuscript. Export DOCX, RIS and BibTeX. Verify conference filters, tracker and calendar return. Verify real Google login, profile edit, logout and synthetic account deletion without local data loss. Test Back, offline reopen, rotation, task switching, keyboard layout, encrypted backup import/export, large text and TalkBack. Preserve any existing device and browser data.
