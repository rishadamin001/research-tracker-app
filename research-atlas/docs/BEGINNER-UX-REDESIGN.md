# Beginner UX redesign

Baseline reviewed against 0.35.0. The release boundaries below keep project data in its current storage format and allow each group of changes to be verified and deployed before the next.

| Area | Classification | Finding and intended change |
| --- | --- | --- |
| Home and Atlas Journey | Leave unchanged | Idea Lab and the journey already use visual choices, provisional language and saved progress. Reuse their options and handoffs. |
| Project creation and setup | Replace with guided choices | Keep quick creation and explore-first access. Expand the existing discipline and pathway choices to offer a provisional name and relevant research goals. Institution and constraints belong in optional details. |
| Research question | Replace with guided choices | Extend existing TaskSteps and QuestionDraftBuilder to help shape an editable draft using evidence, scope and population choices. Preserve commit and revision warnings. |
| Methods and data planning | Improve visually | MethodContextSteps already branches and MethodPlanner qualifies its suggestions. Illustrate each choice with a discipline-relevant example and retain direct editing. |
| Timeline and budget | Simplify or progressively disclose | Lead with the dates calculated from the deadline. Expose one milestone offset at a time, preserving exact time and time zone and any overrides. Keep budget amounts and currency as necessary inputs. |
| My Research and Research Context | Simplify or progressively disclose | Resume work and next action come first. Consolidate empty activity panels and use the existing context disclosure for details. |
| Research Readiness | Simplify or progressively disclose | Lead with the first relevant task and a small set of remaining items. Keep full requirements and Passport exports. |
| Decision log and project history | Replace with guided choices | A category and optional reason can start a new decision. Retain editable rationale and original records and timestamps. Existing chronological history remains available. |
| Discover | Simplify or progressively disclose | Keep the search box, examples, providers and pagination. Group result actions and secondary metadata. Preserve attribution and visible retraction warnings. |
| Library and reference editing | Preserve as necessary input | The Library already offers saved sources and import. Start manual corrections from selected sources and retain original notes and citation identities. |
| Evidence Desk and screening | Improve visually | Use saved papers, existing decision controls and examples as starting points. Exact quotations, locators and original observations still require input. |
| Researcher's Notebook | Simplify or progressively disclose | Use the existing note kinds and saving workflow. Put the text editor behind clear actions when practical and retain genuine note wording and source links. |
| Atlas Academy and onboarding | Leave unchanged | Worked examples, topic guides and optional tours already allow exploration and direct project handoffs. |
| Journal Match | Replace with guided choices | Choose a project, saved papers, subject or manual mode before seeing entry fields. Validate the reviewed query boundary and keep supporting articles and match records. |
| Venue Finder | Replace with guided choices | Offer project matching, subject exploration, shortlist comparison and explicit manual entry. Start with compact saved evidence and keep complete venue checks available. |
| Conference Finder | Improve visually | Keep source-backed results, filters and calendar. Apply progressive disclosure to the personal planning actions where it reduces work. |
| Submission and reviewer replies | Simplify or progressively disclose | Use a shortlist and status choices where appropriate. Preserve actual deadlines, reviewer comments, replies and evidence. |
| Preferences and utilities | Leave unchanged | Appearance and tracking already use concise controls. Keep backup, recovery, legal and support navigation. Put the version in About. |
| Manuscript Studio | Leave unchanged | Preserve editing surface, citations, recovery and export. Shared navigation compatibility remains part of release checks. |

## Verification

Check each release with keyboard and touch, light and dark settings, high zoom and reduced motion. Use 320, 360, 390, 768, 1280 and 1440 CSS-pixel viewports for responsive checks. Inspect unusually empty areas in the browser before changing layout. Keep older project, scheduling and backup records round-trippable. Existing public provider checks supplement the fixture-based release gate.

## First-time student usability script

Give the student a fresh profile and ask them to pick a topic, create a provisional question, find and save one paper, record what they learned, add a milestone, and inspect one potential journal. Ask how they would correct the question or see why a journal was suggested. Observe the first action, blank fields encountered before a useful choice, requests for help, incorrect beliefs about evidence, tasks completed, and ability to resume after reload. Give no scripted terminology prompts. Repeat with a restored older project and with keyboard-only navigation. Record observed results separately; these are test instructions.

## Release order

- A, shared choice cards, Journal Match, Venue Finder and About.
- B, timeline, methods, question and project setup, overview, context, readiness and decisions.
- C, Discover, Library, Evidence Desk and remaining forms, followed by production smoke verification across all releases.
