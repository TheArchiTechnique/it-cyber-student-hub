# Network+ N10-009 exam foundation

Use the existing branch `feature/network-plus-final-practice-exam` for final release review. Both modes use the shared application at `docs/practice/tests/app/index.html`. The published Network+ overview links to the application with `?certification=network-plus`. The registry controls eligible certifications, and the Hub's content visibility rules generate navigation from the published overview. [Phase 3B functional QA](network-plus-exam-phase-3b.md)

## Blueprint

The Network+ V9 metadata in `docs/assets/data/practice-tests/network-plus.json` maps all 25 numbered objectives. Use the complete Version 6.0 objectives, including the subordinate topics, as the editorial scope. The official exam allows up to 90 items in 90 minutes. The Hub simulation fixes the length at 90 multiple-choice items. CompTIA publishes a passing score of 720 on a 100–900 scale. The Hub reports raw practice results and has no scaled-score conversion. [Official objectives](https://lecbyo.files.cmp.optimizely.com/download/35a7403ab73211ef9dcda6f347fbf652) · [CompTIA Network+ exam details](https://www.comptia.org/en-us/certifications/network/)

| Domain | Weight | Bank target | Timed attempt |
| --- | ---: | ---: | ---: |
| 1.0 Networking Concepts | 23% | 27 | 21 |
| 2.0 Network Implementation | 20% | 24 | 18 |
| 3.0 Network Operations | 19% | 23 | 17 |
| 4.0 Network Security | 14% | 17 | 12 |
| 5.0 Network Troubleshooting | 24% | 29 | 22 |

Largest-remainder allocation favors the higher-weight domain when two fractions tie. At 90 questions, this awards Domain 5 the last slot. Network+ randomly selects one question per primary objective, then samples the remaining questions in each domain without replacement. A shortage or missing objective coverage prevents a timed attempt from starting. The bank targets guide authoring and the timed quotas come from metadata, so the engine can use a larger bank.

## Authoring and validation

- Add original items to `docs/assets/data/practice-tests/network-plus-questions.json`. Phase 2A supplies Domains 1 and 2, Phase 2B supplies Domains 3 and 4, and Phase 2C supplies Domain 5. Bump the bank version whenever questions, rationales, or mappings change so a saved attempt cannot resume against revised content.
- Keep stable question and choice IDs. Use `objectives` with exactly one primary objective ID matching the item's `domain`. Optional `secondaryObjectives` can reference other numbered objectives. The primary objective drives selection and reporting. Secondary mappings appear in post-submission review.
- Use `type` of `single` or `multiple`. Set `selectCount` to 1 for single-select or to the required number for multiple-select. Include the same number of stable IDs in `correct` and state the number required in multiple-select stems. Scoring requires the exact set. Supply the shared Core 2 fields for choice text and rationale, overall explanation, difficulty, resources, editorial status, and checked source metadata.
- Use `evidence` for preformatted text or `exhibits` for labeled content. All exhibits have a `type` and `title`. A `text` exhibit has `text`. A `table` exhibit has string `headers` and matching string `rows`. An `image` exhibit has a meaningful `alt` description and a docs-relative `path` under `assets/images/practice-tests/`. Include the same evidence in the alt text or adjacent text when it is needed to answer. The Node suite checks that production exhibit assets exist.
- Use the official practice questions as a reference for presentation. They use short scenarios, direct recognition, plausible choices, and diagnostic wording. Prioritize interpretation, application, and troubleshooting where the objectives say “given a scenario.” Use logs, diagrams, configurations, or addressing data when they bear on the decision. Ensure “first,” “best,” and “most likely” have one defensible answer set. Check technical claims against primary references. [CompTIA Network+ V9 practice questions](https://www.comptia.org/en-us/certifications/network/practice-questions/)
- Connect each explanation to the evidence and explain why each alternative fits or fails. Show the calculation steps for addressing questions and identify the specific evidence that supports troubleshooting or configuration answers. Keep objective references, answer rationale, and instructional hints out of active timed questions. Test fixtures live under `tests/fixtures/`.

## Shared application

Core 2 retains its original save slot and schema-1 Practice Mode migration. Network+ uses a separate save slot keyed by certification and exam version. Both modes share the same timer and submission rules where applicable, exact-set scoring, review, and the floating notes-only Exam Whiteboard.

PBQs continue to launch from the centralized library. A future mixed exam can reference its stable activity IDs and metadata, with its own response and scoring adapters under the shared attempt lifecycle. Keep the current MCQ contract and leave PBQ behavior to a separately assigned phase.

Run `npm run test:practice-tests` after a strict MkDocs build. Network+ tests exercise the actual published routes and production items. Isolated fixtures cover insufficient questions, a draft registry entry, and specific exhibit combinations. Existing Core 2 suites verify Core 2 behavior. To exercise the Network+ browser flows in Firefox, run `node tests/certification-mode-browser.cjs --local --network-only --firefox` with Playwright's Firefox installed.
