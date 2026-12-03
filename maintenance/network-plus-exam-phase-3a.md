# Network+ exam bank independent QA

Phase 3A reviewed production bank `2026-12-03.4` from checkpoint `30c1ab9` and issued bank `2026-12-03.5`. The review used the complete CompTIA N10-009 V9 objectives, Version 6.0. The official sample questions provided a comparison for scenario length, technical depth, direct recognition, and diagnostic reasoning. [Exam objectives](https://lecbyo.files.cmp.optimizely.com/download/35a7403ab73211ef9dcda6f347fbf652) · [CompTIA sample questions](https://www.comptia.org/en-us/certifications/network/practice-questions/)

## Review record

Each listed question was solved from its stem, choices, and exhibits with its key and rationale hidden. The comparison matched all 120 stored answer sets. A second pass reviewed each full rationale and all 498 options and their rationales. It checked the evidence for the intended conclusion, whether other choices could also fit, and whether the feedback still makes sense with shuffled choices. The review also checked 27 secondary objective tags across 26 items.

Every ID in the ranges below was reviewed. The last column lists every question that required a change. The remaining 108 questions passed as written. The prior coverage matrices list each item's direct topic, related topics and distractors, and gaps by objective.

| Domain | Reviewed IDs | Primary objective counts | Bank | Timed | Changed IDs |
| --- | --- | --- | ---: | ---: | --- |
| [1.0 Networking Concepts](network-plus-exam-phase-2a.md) | net-001–net-027 | 1.1: 3, 1.2: 3, 1.3: 3, 1.4: 5, 1.5: 3, 1.6: 3, 1.7: 4, 1.8: 3 | 27 | 21 | net-006 |
| [2.0 Network Implementation](network-plus-exam-phase-2a.md) | net-028–net-051 | 2.1: 7, 2.2: 7, 2.3: 7, 2.4: 3 | 24 | 18 | net-044, net-050 |
| [3.0 Network Operations](network-plus-exam-phase-2b.md) | net-052–net-074 | 3.1: 4, 3.2: 5, 3.3: 4, 3.4: 7, 3.5: 3 | 23 | 17 | net-068 |
| [4.0 Network Security](network-plus-exam-phase-2b.md) | net-075–net-091 | 4.1: 6, 4.2: 5, 4.3: 6 | 17 | 12 | net-076, net-079, net-082, net-087 |
| [5.0 Network Troubleshooting](network-plus-exam-phase-2c.md) | net-092–net-120 | 5.1: 4, 5.2: 6, 5.3: 7, 5.4: 6, 5.5: 6 | 29 | 22 | net-094, net-096, net-099, net-119 |
| Total | net-001–net-120 | All 25 numbered objectives | 120 | 90 | 12 |

The bank has 102 single-select and 18 two-select items, with 21 foundational, 71 applied, and 28 analysis items. Each domain includes all three levels. Of the 45 exhibits, 35 are tables, nine are text, and one is a topology diagram. The topology diagram and its text alternative agree on both leaves' uplinks.

## Corrections

Resolved seven major and five minor findings. No incorrect keys, incorrect calculations, duplicate scenarios requiring replacement, or objective mapping defects were identified. Four exhibits changed, four questions received distractor edits, and ten received edits to their overall or option explanations. The 12 questions kept their IDs, answer sets, and learning targets.

| Question | Severity | Finding and correction |
| --- | --- | --- |
| net-006 | Major | TLS termination alone leaves the backend transport unspecified. The stem and rationale establish that the isolated inspection segment carries HTTP in cleartext, so the inline IPS can enforce the required signature. [AWS target protocols](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-target-groups.html) |
| net-044 | Major | Generic enterprise authentication leaves 6 GHz compatibility uncertain. The stem now establishes WPA3-Enterprise and PMF support for both client groups. The rationale explains that band preference influences the client's decision. [Cisco 6 GHz design guide](https://www.cisco.com/c/en/us/products/collateral/wireless/catalyst-9164-series-access-points/catalyst-9166i-9164i-dg.html) |
| net-050 | Major | The runtime column disclosed the computed apparent power. The revised item requires the student to calculate VA and select a compatible unit. The rationale compares both power limits and runtime. [Schneider Electric power factor paper](https://ckm-content.se.com/ckmContent/sfc/servlet.shepherd/document/download/0691H00000FWbpSQAT) |
| net-068 | Major | An unspecified autonomous /64 can fail the global address requirement. The choices now specify the VLAN's global unicast prefix and the rationale separates address formation from default router discovery. [RFC 4861](https://www.rfc-editor.org/rfc/rfc4861.html) · [RFC 4862](https://www.rfc-editor.org/rfc/rfc4862.html) |
| net-076 | Minor | The answer and rationale identify which certificates the console presents and which root the workstations trust. [RFC 9525](https://www.rfc-editor.org/rfc/rfc9525.html) · [RFC 5280](https://www.rfc-editor.org/rfc/rfc5280.html) |
| net-079 | Major | Regional collection alone leaves dashboard processing unspecified. The correct option locates both systems in-region and restricts the OT boundary to sensor reporting. [NIST SP 800-82 Rev. 3](https://csrc.nist.gov/pubs/sp/800/82/r3/final) |
| net-082 | Major | Competing offers establish a second DHCP responder, while the client settings depend on the lease it installs. The exhibit now shows the ACK and applied gateway. The ARP distractor distinguishes the gateway IP from its link-layer mapping. [RFC 2131](https://www.rfc-editor.org/rfc/rfc2131.html#section-3.1) |
| net-087 | Minor | The stem and rationale distinguish presenting a device certificate from proving possession of its private key. [RFC 9190](https://www.rfc-editor.org/rfc/rfc9190.html) · [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.4.3) |
| net-094 | Minor | The stem repeated the repair handoff. The exhibit now supplies the confirmed fault, spare readiness, VLAN dependencies, and missing change plan. |
| net-096 | Major | The exhibit gave the definition of the keyed cable fault. Conductor colors, continuity, and near-end crosstalk now provide the evidence students must interpret. [Fluke Networks split pair identification](https://www.flukenetworks.com/support/knowledge-base/linkiq/split-pair-identification) |
| net-099 | Minor | The exhibit now identifies an optical meter reading at the fiber input. This supports a directional optical loss finding independently of the receiver's internal telemetry. [Cisco fiber troubleshooting](https://www.cisco.com/c/en/us/support/docs/switches/catalyst-9200-switch-stack/222738-troubleshoot-fiber-links-on-catalyst-900.html) |
| net-119 | Minor | The choice explanation now refers to the two tap feeds identified in the scenario. [Wireshark Ethernet capture](https://wiki.wireshark.org/capturesetup/ethernet) |

## Technical checks

Independent calculations used Python's `ipaddress`, time and decimal arithmetic. A packet-match comparison tested each proposed ACL ordering against the approved host, another partner host, and allowed and denied DNS and application flows. The exam suite also checked answer mapping after shuffle.

| Checks | Recomputed result |
| --- | --- |
| IPv4 boundaries and VLSM | net-021 ends at 172.20.79.255. net-022 allocates .64/26, .128/27, and .160/28 with 62, 30, and 14 usable addresses. net-023 needs /28. net-024 permits .65–.94 while retaining gateway .65. |
| IPv4 next hops and VLAN forwarding | net-029 uses .18 via the longest installed /27. net-030 uses external BGP first and OSPF cost 10 after withdrawal. net-034's client and gateway share .32/27 and require tag 20 at both ends. net-104 needs the headquarters route to 192.0.2.32/27 via 203.0.113.1. net-105 needs mask 255.255.255.192. net-107 and net-108 verify the addresses within their /26. |
| Power and signal | net-050 requires 850 VA, 680 W, and at least 15 minutes, met by UPS C. net-099 shows 15.7 dB of loss and a receive level 3.3 dB below minimum. net-100 has 18 W available and needs 12 W more at a Type 2-capable port. |
| Availability and performance | net-059 shows 192–200 Mb/s transmit use on the 200 Mb/s link with increasing queue drops. net-062 meets the 20-minute RPO with 15 minutes and misses the 35-minute RTO with 38 minutes. net-109's 47 Mb/s is consistent with the 50 Mb/s shaper. net-110's packet delays are 24, 22, 22, and 51 ms, with one missed deadline. net-114 has a sustained increase in RTT with the same measured spread. |
| Other configuration evidence | Checked the hop TTL, stateful service direction and ports, leaf-spine path, native VLAN and RSTP roles, Wi-Fi channel width and regulatory scope, DHCP reservations and gateway membership, dual-stack DNS records, fiber polarity, bridge priority, and Windows and BIND tool output. |

Exact comparisons found zero duplicate stems. The closest wording matches and related topic families were checked against their tasks. For example, net-011 tests a DNS transport change after truncation, net-070 tests encrypted transport and signature validation, and net-118 tests querying each resolver for an AAAA record. The longest uniquely worded choice was correct in 20 of 90 single-select items with one unique longest choice. The review prioritized answer logic, plausible mistakes, shared wording, and exhibit labels. Choice shuffling and stable IDs control answer position in both modes.

## Coverage limits

All 25 numbered objectives have direct assessment. Several subordinate topics appear chiefly through comparisons or distractors. Examples include FTP and TFTP ports, SNMPv2c community strings, active-passive recovery, and DNS cache poisoning. STP root selection is directly assessed in net-102 even though the earlier Domain 2 matrix listed it as a gap for that batch.

- **Networking Concepts** has room for dedicated-cloud-connectivity selection, additional protocol and port families, and zero-trust and SASE/SSE distinctions.
- **Network Implementation** has room for BGP policy, VLAN provisioning, aggregate-member compatibility, PDU selection, and a wider range of wireless deployments.
- **Network Operations** has room for SLA and MTBF calculations, DHCPv6 deployment, authoritative zone operations, and DoH versus DoT selection.
- **Network Security** has room for recognizing VLAN hopping and DNS manipulation from evidence, unused switch port hardening, and NAC posture remediation.
- **Network Troubleshooting** has room for escalation and final documentation, active switching loops, packet loss under load, and broader host and switch command interpretation.

## Validation

The existing production checks passed for 120 items in Practice Mode and 32 distinct 90-item Certification Mode draws. Every draw contained all 25 primary objectives with the five domain quotas above. The checks covered valid IDs, selection counts, complete rationales, exhibit paths, randomized answer mapping and scoring, and Core 2 compatibility. The browser suite rendered the 120 production items, checked the two modes against the production bank, and exercised the publication gate. Strict MkDocs build, source and navigation checks, the Python unit suite, and built-site validation passed.

The bank is ready for Phase 3B functional QA and Student Hub integration. The exam remains unpublished.
