# Security+ practice exam · SY0-701 (V7)

The [exam metadata](../docs/assets/data/practice-tests/security-plus.json) records all 28 objectives and the weights from the [CompTIA objectives, version 5.0](https://assets.ctfassets.net/82ripq7fjls2/6TYWUym0Nudqa8nGEnegjG/0f9b974d3b1837fe85ab8e6553f4d623/CompTIA-Security-Plus-SY0-701-Exam-Objectives.pdf). The Hub blueprint uses 85 selected-response items and five PBQs in 90 minutes. Only the 11 Domain 1 items exist in the [bank](../docs/assets/data/practice-tests/security-plus-questions.json). The registry entry is unpublished and the full timed policy is disabled.

## Coverage matrix

Count an item once under its primary objective. Secondary objectives support review. Each item records its specific concepts, source checks and remediation links.

| Domain | Weight | Single or multiple response, present / target | PBQs, present / target | Total target | Primary coverage |
| --- | ---: | ---: | ---: | ---: | --- |
| 1.0 | 12% | 11 / 11 | 0 / 0 | 11 | 1.1–1.4 |
| 2.0 | 22% | 0 / 19 | 0 / 1 | 20 | 2.1–2.5 pending |
| 3.0 | 18% | 0 / 15 | 0 / 1 | 16 | 3.1–3.4 pending |
| 4.0 | 28% | 0 / 23 | 0 / 2 | 25 | 4.1–4.9 pending |
| 5.0 | 20% | 0 / 17 | 0 / 1 | 18 | 5.1–5.6 pending |

| Objective | Single | Select two | Items and tested decisions |
| --- | ---: | ---: | --- |
| 1.1 | 2 | 0 | sec-001 classify a manual review, sec-002 recognize a compensating control |
| 1.2 | 3 | 0 | sec-003 attribute an export from audit records, sec-004 identify who directs session termination, sec-005 classify a decoy value |
| 1.3 | 1 | 1 | sec-006 assess dependencies and test evidence, sec-007 determine the backout deadline |
| 1.4 | 3 | 1 | sec-008 verify a software publisher, sec-009 select password storage controls, sec-010 validate revocation offline, sec-011 substitute a payment reference |

## Validation and continuation

Run `mkdocs build --strict`, then `npm run test:practice-tests`. For just the Security+ checks, run `node tests/certification-mode-browser.cjs --local --security-only`. Playwright enables the unpublished entry inside its test context. Practice uses the full metadata. The timed test scopes the allocation to Domain 1 and omits out-of-scope secondary references while retaining the same questions, keys, explanations and 90-minute clock.

Keep item and choice IDs stable. Update the bank version, matrix and test counts together. The shared engine awards one point for an exact response set. When PBQs are added, reserve each domain’s PBQ allocation within its total and extend scoring, session recovery and review for that format before enabling the full timed policy.
