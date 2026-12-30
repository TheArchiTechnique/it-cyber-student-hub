# Security+ practice exam · SY0-701 (V7)

The [exam metadata](../docs/assets/data/practice-tests/security-plus.json) records all 28 objectives and the weights from the [CompTIA objectives, version 5.0](https://assets.ctfassets.net/82ripq7fjls2/6TYWUym0Nudqa8nGEnegjG/0f9b974d3b1837fe85ab8e6553f4d623/CompTIA-Security-Plus-SY0-701-Exam-Objectives.pdf). The Hub blueprint uses 90 single-answer and multiple-response questions in 90 minutes. The [bank](../docs/assets/data/practice-tests/security-plus-questions.json) contains 71 single-answer and 19 select-two questions across all 28 objectives. Existing PBQs are optional study links after feedback. Practice Mode and Certification Mode use the same bank. The registry entry remains unpublished pending Student Hub integration.

## Coverage matrix

Count an item once under its primary objective. Secondary objectives support review. Each item records its specific concepts, source checks and remediation links.

| Domain | Weight | In bank | Target | Primary coverage |
| --- | ---: | ---: | ---: | --- |
| 1.0 | 12% | 11 | 11 | 1.1–1.4 |
| 2.0 | 22% | 20 | 20 | 2.1–2.5 |
| 3.0 | 18% | 16 | 16 | 3.1–3.4 |
| 4.0 | 28% | 25 | 25 | 4.1–4.9 |
| 5.0 | 20% | 18 | 18 | 5.1–5.6 |
| Total | 100% | 90 | 90 | 28 of 28 objectives |

| Objective | Single | Select two | Items and tested decisions |
| --- | ---: | ---: | --- |
| 1.1 | 2 | 0 | sec-001 classify a manual review, sec-002 recognize a compensating control |
| 1.2 | 3 | 0 | sec-003 attribute an export from audit records, sec-004 identify who directs session termination, sec-005 classify a decoy value |
| 1.3 | 1 | 1 | sec-006 assess dependencies and test evidence, sec-007 determine the backout deadline |
| 1.4 | 3 | 1 | sec-008 verify a software publisher, sec-009 select password storage controls, sec-010 validate revocation offline, sec-011 substitute a payment reference |
| 2.1 | 1 | 1 | sec-012 insider access and revenge, sec-013 espionage |
| 2.2 | 3 | 0 | sec-014 invoice diversion, sec-015 watering hole, sec-016 service exposure |
| 2.3 | 4 | 1 | sec-017 race condition, sec-018 firmware, sec-019 resource reuse, sec-020 software supply chain, sec-021 shared identity key |
| 2.4 | 5 | 1 | sec-022 worm propagation, sec-023 lockouts, sec-024 reflected and amplified traffic, sec-025 RFID cloning, sec-026 stored script, sec-027 replay |
| 2.5 | 3 | 1 | sec-028 isolation, sec-029 patching and configuration enforcement, sec-030 sensor segmentation, sec-031 application allow list |
| 3.1 | 3 | 1 | sec-032 serverless responsibilities, sec-033 guest kernels, sec-034 infrastructure template, sec-035 controller timing |
| 3.2 | 4 | 1 | sec-036 WAF placement, sec-037 IPS failure behavior, sec-038 site VPN, sec-039 jump server, sec-040 port authentication |
| 3.3 | 2 | 1 | sec-041 public and critical information, sec-042 data in use, sec-043 geographic restrictions |
| 3.4 | 3 | 1 | sec-044 cluster takeover, sec-045 journal recovery, sec-046 parallel testing, sec-047 power continuity |
| 4.1 | 2 | 1 | sec-048 individual wireless authentication, sec-049 personal phone access and selective wipe, sec-050 server-side validation |
| 4.2 | 2 | 0 | sec-051 reconcile a laptop transfer by serial number, sec-052 sanitize storage for reuse |
| 4.3 | 2 | 1 | sec-053 prioritize exposed services, sec-054 verify a scanner finding against the running build, sec-055 validate remediation |
| 4.4 | 3 | 0 | sec-056 trace a delayed SIEM alert, sec-057 tune backup notifications, sec-058 choose flow records |
| 4.5 | 3 | 1 | sec-059 scope a firewall rule, sec-060 interpret DMARC results, sec-061 correlate activity across systems, sec-062 prevent data loss and detect file changes |
| 4.6 | 3 | 1 | sec-063 federate identities, sec-064 interpret attribute-based access decisions, sec-065 distinguish authentication factors, sec-066 limit privileged access |
| 4.7 | 1 | 0 | sec-067 automate ticket routing with owner approval for account changes |
| 4.8 | 2 | 1 | sec-068 eradicate persistence, sec-069 recognize threat hunting, sec-070 document custody and verify image integrity |
| 4.9 | 2 | 0 | sec-071 verify a transaction in application logs, sec-072 correlate leases with firewall and endpoint records |
| 5.1 | 3 | 1 | sec-073 define physical security requirements, sec-074 revise the change management procedure, sec-075 separate access approval and administration, sec-076 identify delegated authority |
| 5.2 | 4 | 0 | sec-077 calculate annualized loss, sec-078 compare expected losses before and after mitigation, sec-079 classify risk transfer, sec-080 select a recovery site using RTO and RPO |
| 5.3 | 2 | 1 | sec-081 select a service-level agreement, sec-082 verify vendor claims and secure audit rights, sec-083 identify a shared supplier dependency |
| 5.4 | 2 | 1 | sec-084 distinguish a processor from a controller, sec-085 apply retention requirements to an erasure request, sec-086 report control operation through attestation |
| 5.5 | 2 | 0 | sec-087 select an independent audit, sec-088 classify an exercise by information provided and team participation |
| 5.6 | 1 | 1 | sec-089 interpret phishing exercise results, sec-090 address remote work disclosures |

## Validation and continuation

Run `mkdocs build --strict`, then `npm run test:practice-tests`. For just the Security+ checks, run `node tests/certification-mode-browser.cjs --local --security-only`. Playwright changes only the registry publication flag in its browser context. Both modes use the actual metadata and all 90 questions. The timed run includes all five domains in the 11/20/16/25/18 distribution and uses the 90-minute clock.

Keep item and choice IDs stable. Update the bank version, matrix and test counts together. The shared engine awards one point for an exact response set. Multiple-response items require both correct choices.
