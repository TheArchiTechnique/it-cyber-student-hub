# Network+ question coverage for Phase 2C

This matrix adds questions `net-092` through `net-120` to the N10-009 V9 bank, version `2026-12-03.4`. Together the three matrices account for all 25 numbered objectives using one primary mapping per item. [Domains 1 and 2](network-plus-exam-phase-2a.md) · [Domains 3 and 4](network-plus-exam-phase-2b.md) · [Official Version 6.0 objectives](https://lecbyo.files.cmp.optimizely.com/download/35a7403ab73211ef9dcda6f347fbf652) · [CompTIA V9 sample questions](https://www.comptia.org/en-us/certifications/network/practice-questions/)

| Measure | Distribution |
| --- | --- |
| Domain 5 objective allocation | 5.1 = 4, 5.2 = 6, 5.3 = 7, 5.4 = 6, 5.5 = 6 |
| Format | 25 single-select, 4 multiple-select |
| Cognitive requirement | 3 recognition, 13 application, 13 analysis |
| Difficulty | 3 foundational, 17 intermediate, 9 challenging |
| Exhibits | 14 tables and 4 preformatted outputs |

## Cumulative domain coverage

| Domain | Official weight | Bank questions | Questions per timed attempt |
| --- | ---: | ---: | ---: |
| 1.0 Networking Concepts | 23% | 27 | 21 |
| 2.0 Network Implementation | 20% | 24 | 18 |
| 3.0 Network Operations | 19% | 23 | 17 |
| 4.0 Network Security | 14% | 17 | 12 |
| 5.0 Network Troubleshooting | 24% | 29 | 22 |
| Total | 100% | 120 | 90 |

## Primary coverage by item

The schema values `foundation`, `applied`, and `analysis` describe difficulty. The cognition column records the reasoning used to answer the item.

| Objective | Question ID | Directly assessed topic | Format | Cognition | Difficulty | Exhibit |
| --- | --- | --- | --- | --- | --- | --- |
| 5.1 | net-092 | Testing a probable cause with a controlled substitution | single | Recognition | foundation | None |
| 5.1 | net-093 | Scoping a reported outage before selecting a cause | single | Application | applied | None |
| 5.1 | net-094 | Planning and impact assessment after confirming a cause | single | Analysis | applied | table |
| 5.1 | net-095 | Post-repair service verification and prevention | multiple | Application | applied | None |
| 5.2 | net-096 | Split pair diagnosis despite pin continuity | single | Analysis | analysis | table |
| 5.2 | net-097 | Electromagnetic interference versus permanent cable defects | single | Analysis | analysis | table |
| 5.2 | net-098 | Duplex fiber transmit-to-receive polarity | single | Analysis | applied | table |
| 5.2 | net-099 | Directional optical attenuation and receiver sensitivity | single | Analysis | analysis | table |
| 5.2 | net-100 | PoE per-port capability and total switch allocation | multiple | Application | applied | table |
| 5.2 | net-101 | Err-disabled access port after a spanning-tree protection event | single | Application | applied | text |
| 5.3 | net-102 | Spanning-tree root selection and designated failover order | single | Analysis | analysis | table |
| 5.3 | net-103 | Incorrect access VLAN after a workstation move | single | Application | applied | None |
| 5.3 | net-104 | Missing return route despite successful forward delivery | single | Analysis | analysis | table |
| 5.3 | net-105 | Incorrect mask causes ARP for a routed destination | single | Analysis | analysis | text |
| 5.3 | net-106 | DHCP scope exhaustion with a reachable server | single | Application | applied | None |
| 5.3 | net-107 | Default gateway mismatch on a single endpoint | single | Application | applied | None |
| 5.3 | net-108 | Intermittent traffic caused by duplicate static IPv4 addresses | single | Analysis | analysis | table |
| 5.4 | net-109 | Throughput bound by a WAN shaper rather than line speed | single | Analysis | applied | table |
| 5.4 | net-110 | Jitter and late audio despite network delivery | single | Analysis | analysis | table |
| 5.4 | net-111 | Wireless interference with adequate signal strength | single | Application | applied | table |
| 5.4 | net-112 | Disassociation without an eligible roaming candidate | single | Analysis | analysis | table |
| 5.4 | net-113 | Wireless coverage loss from physical obstruction | single | Application | applied | None |
| 5.4 | net-114 | Consistent path latency versus jitter or loss | single | Application | applied | None |
| 5.5 | net-115 | Toner and probe for locating an unlabelled copper run | single | Recognition | foundation | None |
| 5.5 | net-116 | Authorized host and service inventory tool selection | single | Recognition | foundation | None |
| 5.5 | net-117 | Interpreting Windows tracert asterisks when later hops respond | single | Analysis | applied | text |
| 5.5 | net-118 | Querying AAAA records against specific resolvers on Linux | single | Application | applied | table |
| 5.5 | net-119 | Passive link tap and protocol analyzer for both traffic directions | multiple | Application | applied | None |
| 5.5 | net-120 | LLDP neighbor identity and downstream forwarding-table lookup | multiple | Application | applied | text |

## Subordinate topic review

Direct assessment is listed in the item matrix. The second column identifies related concepts used to interpret evidence or reject plausible alternatives. The last column records opportunities for further coverage.

| Objective | Related coverage or meaningful comparison | Remaining gaps |
| --- | --- | --- |
| 5.1 | Scoped the reported floor outage before selecting a cause, isolated a cause with a controlled swap, assessed change impact, and verified restoration under the conditions that originally failed. Premature closure and implementation are compared with verification and planning. | Independent scenarios for choosing another theory after a failed test, escalating outside the technician’s scope, applying top-down or divide-and-conquer methods, and final documentation after verification. |
| 5.2 | Split pair versus reversal or open circuit, CRC errors with a controlled EMI comparison, fiber polarity versus optical loss or overload, aggregate PoE allocation versus per-port capability, and err-disabled versus administrative or bundle states. | Dedicated cases for giants, runts, suspended members, incorrect copper category, shielded versus unshielded media, and mixed fiber mode or wavelength. Domain 1 covers media selection, Domain 2 covers late collisions and path MTU, and objective 5.2 includes related distractors. |
| 5.3 | Access VLAN versus downstream ACL policy, wrong root and backup priority, missing return route, DHCP exhaustion versus loss of relay, wrong mask and gateway, duplicate addresses, and host routes or ARP behavior. | Direct diagnosis of an active switching loop, an erroneous ACL match, or a wrong router default route. The bank includes related examples in 2.1, 2.2, and 4.3. |
| 5.4 | Shaping versus slow host storage, jitter versus true packet loss, longer path latency versus throughput, receiver noise versus weak signal, ineligible roaming candidate, and obstruction-related coverage loss. | More cases for network contention between legitimate flows, co-channel and adjacent-channel interference, radio-specific disassociation causes, and loss under load. Other domains cover congestion and channel planning. |
| 5.5 | Toner versus wire-map tester and visual fault locator, authorized host/service discovery versus reachability or LLDP, tracert evidence, explicit DNS resolver queries, tap-assisted capture, and Layer 2 tracing. The rationales compare ping, nslookup, netstat, tcpdump, and IP configuration evidence where relevant. | Direct selection or interpretation of more host commands, including ip, ifconfig, arp, and CDP-specific output. Additional hands-on tool scenarios could cover visual fault locators, Wi-Fi analyzers, actual speed-tool output, and switch VLAN, ARP, configuration, and PoE command output. |

The editorial check solved all 29 items from the stems and exhibits before comparing them with the stored key. Optical loss and sensitivity, switch PoE headroom, IPv4 boundaries and next hops, voice timing, throughput, and latency were independently checked. The earlier 91 items match their checkpoint.

Preliminary checks exercise Practice Mode with all 120 items and Certification Mode with 90-question draws using the five quotas above. The bank remains unpublished pending independent content QA and functional integration QA. [Shared exam foundation and authoring contract](network-plus-exam.md)
