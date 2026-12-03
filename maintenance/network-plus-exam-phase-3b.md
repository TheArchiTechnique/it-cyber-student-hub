# Network+ functional QA and Student Hub integration

Phase 3B continues from the independently reviewed bank at `06cb60a`. Production bank version `2026-12-03.5` has 120 validated questions, with 102 single-select and 18 two-select. Both modes use the shared exam, notes-only whiteboard, and session storage components. The timed simulation draws 90 MCQs, runs for 90 minutes, and reports a raw percentage rounded to the nearest whole percent. Official metadata lists N10-009 V9, a 720 scaled passing score, and a 100–900 scale. The official exam can also include PBQs. [Exam objectives](https://lecbyo.files.cmp.optimizely.com/download/35a7403ab73211ef9dcda6f347fbf652) · [CompTIA Network+ exam details](https://www.comptia.org/en-us/certifications/network/)

## Functional parity checklist

Core 2 was checked against the shared application and its existing browser and engine suites. The Network+ checks used the built site's production routes and records. Test-only contexts supplied a shortage, an unpublished registry entry, and a synthetic bank for deterministic exhibit combinations.

| Area | Verification |
| --- | --- |
| Setup and launch | Network+ and Core 2 appear in the certification selector. Each displays its own version, headings, and Hub return link. Practice allows domain and objective filters, preset and custom counts, and feedback settings. Certification locks count, allocation, duration, and feedback timing. |
| Active questions | Verified shuffled choice labels, radio and checkbox semantics, multiple-select limits, saved and editable responses, Previous and Next, question numbering, progress, skip and return, flags, and navigator states. Immediate Practice feedback locks only the checked response. Timed questions keep answers, rationales, scores, study links, and objective tags out of active review. |
| Submission and review | Verified cancellation, manual submission, expiry with the confirmation open, exact-set multiple-select credit, rounded percentage, domain and objective results, unanswered and incorrect review, and retained answers under shuffling. A fresh attempt regenerates questions and answer order and clears responses, flags and notes. |
| Timer and restoration | Verified that the timer starts with the exam and carries its deadline through navigation, note taking, controlled clock advances, tab switching, refresh, and reopening. Expiry submits once and stops the timer. Saved attempts restore question and option order, current position, answers, flags, notes, deadline and results. Malformed or outdated saves allow starting over. |
| Isolation | Switching between Network+ and Core 2 preserves each certification's slot. Both modes share one current attempt per certification. Reset confirms before discarding that attempt and leaves the other certification's state intact. Core 2 retains its original bank, weighted selection, and save migration behavior. |
| Exam Whiteboard | Tested editing binary, CIDR, VLSM, host-range and topology notes, retaining notes during navigation and after submission, clearing notes, desktop pointer movement and keyboard resizing, narrow-screen docking, and touch activation. Core 2 regression tests cover native clipboard, minimize/restore, docking, and storage denial. The existing whiteboard is a text editor and supports text sketches. |
| Accessibility and responsive UI | Tested keyboard activation, visible answer focus, accessible names and native choice states, labelled progress, flag state, dialog focus, status feedback, and non-color answer and flag indicators. Technical tables have captions and headers. Preformatted evidence preserves spacing, and the topology diagram has a text alternative. |
| Content and navigation | Verified 120 production items and all 45 exhibits, the linked Network+ card under both the certification and Practice Tests, launch and return paths, one generated GitBook entry, and published content at the root and GitHub Pages project subpath. PBQ practice remains available through its existing library. |

## Generation and scoring

The original objective-balancing sampler drew all 10 items in objectives 2.4, 3.5 and 5.1 in every one of 200 seeded attempts. In Network+, the revised sampler reserves one randomly chosen question per primary objective, then draws remaining seats randomly within each domain without replacement. Core 2 continues to use its established sampler. Both shortage and insufficient objective capacity prevent an attempt from starting.

All 200 revised draws contained 90 unique Network+ production questions, covered all 25 primary objectives, and had distinct sets within this run. All 120 questions appeared and were omitted in at least one of the 200 draws. Every correct choice appeared in every possible answer position for that item across the run. Domain allocation and observed question exposure were as follows.

| Domain | Official weight | Bank items | Draw quota | Selections per item out of 200 |
| --- | ---: | ---: | ---: | ---: |
| Networking Concepts | 23% | 27 | 21 | 140–167 |
| Network Implementation | 20% | 24 | 18 | 135–163 |
| Network Operations | 19% | 23 | 17 | 132–159 |
| Network Security | 14% | 17 | 12 | 128–156 |
| Network Troubleshooting | 24% | 29 | 22 | 138–167 |

Scoring tests cover 90 correct, 90 incorrect, 90 unanswered, and a timed mixed set with five correct, three incorrect, and 82 unanswered. The mixed result is 6%. Test expectations independently sum responses by domain and objective. In the browser, students completed an all-bank Practice attempt and representative timed attempts with changed answers, complete and incomplete multiple-select responses, and manual and automatic submission.

## Integration and validation

- The published overview, registry, generated GitBook navigation, and two existing Hub cards make the exam discoverable. The Practice landing page describes both certifications. The app's JavaScript-disabled message links to the shared overview.
- The production question bank and centralized PBQ library keep their existing data. The certification engine accepts only single-select and multiple-select items and completes weighted generation independently of PBQ availability.
- The browser suites use Chromium and Firefox at 320×700, 390×844, 768×1024, and 1440×900 for the Network+ student workflows. The 390px case uses touch emulation. The hosted root and project subpath both load the production exam. Test environments use local builds.
- An axe scan of Practice setup, Certification setup, a timed question with a table and the whiteboard, the submission dialog, and results found no WCAG 2.0/2.1 A or AA rule violations at 390px and 1440px in Chromium. Keyboard and layout checks ran separately in both browsers.
- Validation included the exam engine and browser suites, 42 Python unit tests, strict MkDocs and built-site links, source visibility and GitBook navigation, the learning-resource and PBQ browser checks, the PBQ catalog, Hub analytics, and the Core 2 study-plan capstone.
- This checkpoint is ready for final release review. The feature branch is the integration artifact. Production deployment follows the repository's review and merge workflow.
