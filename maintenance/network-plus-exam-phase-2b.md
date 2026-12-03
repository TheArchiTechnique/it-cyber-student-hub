# Network+ question coverage for Phase 2B

This matrix adds questions `net-052` through `net-091` to the Network+ N10-009 V9 bank, version `2026-12-03.3`. Each item contributes to exactly one primary objective. [Domains 1 and 2 coverage matrix](network-plus-exam-phase-2a.md) [Official Version 6.0 objectives](https://lecbyo.files.cmp.optimizely.com/download/35a7403ab73211ef9dcda6f347fbf652) · [CompTIA V9 sample questions](https://www.comptia.org/en-us/certifications/network/practice-questions/)

| Measure | Distribution |
| --- | --- |
| New questions | 23 Network Operations, 17 Network Security |
| Cumulative bank | 27 Networking Concepts, 24 Network Implementation, 23 Network Operations, 17 Network Security, 0 Network Troubleshooting |
| Format | 34 single-select, 6 multiple-select |
| Cognitive requirement | 8 recognition, 21 application, 11 analysis |
| Difficulty | 8 foundational, 24 intermediate, 8 challenging |
| Exhibits | 10 tables and 2 preformatted outputs |

## Primary coverage by item

The schema values `foundation`, `applied`, and `analysis` represent difficulty. The cognition column records the reasoning used to answer the item.

| Objective | Question ID | Directly assessed topic | Format | Cognition | Difficulty | Exhibit |
| --- | --- | --- | --- | --- | --- | --- |
| 3.1 | net-052 | Rack diagram versus logical and cabling records | single | Recognition | foundation | None |
| 3.1 | net-053 | IPAM and asset inventory for network expansion | multiple | Application | applied | None |
| 3.1 | net-054 | End-of-support lifecycle and controlled cutover | single | Application | applied | None |
| 3.1 | net-055 | Site-specific configuration rollback versus baseline and failed state | single | Analysis | applied | table |
| 3.2 | net-056 | SNMP OID and MIB interpretation | single | Recognition | foundation | None |
| 3.2 | net-057 | SNMPv3 authentication and privacy on the polling path | single | Analysis | analysis | table |
| 3.2 | net-058 | Flow export versus packet capture at a busy edge | single | Application | applied | None |
| 3.2 | net-059 | Performance baselines and corroborating congestion indicators | single | Analysis | applied | table |
| 3.2 | net-060 | API-based ingestion and cross-source SIEM correlation | single | Application | applied | None |
| 3.3 | net-061 | MTTR as an observed repair metric | single | Recognition | foundation | None |
| 3.3 | net-062 | Recovery timeline versus RPO and RTO thresholds | single | Analysis | analysis | table |
| 3.3 | net-063 | Cold, warm, and hot recovery site trade-offs | single | Application | applied | None |
| 3.3 | net-064 | Active-active service and functional failover validation | multiple | Application | applied | None |
| 3.4 | net-065 | Reverse DNS record selection | single | Recognition | foundation | None |
| 3.4 | net-066 | DHCP exclusion versus client reservation | multiple | Analysis | analysis | table |
| 3.4 | net-067 | DHCP relay on a routed client VLAN | single | Application | applied | None |
| 3.4 | net-068 | SLAAC prefix and IPv6 default router learning | single | Application | applied | None |
| 3.4 | net-069 | Forward DNS MX and AAAA changes | multiple | Analysis | analysis | table |
| 3.4 | net-070 | DNSSEC validation versus encrypted resolver transport | single | Application | applied | None |
| 3.4 | net-071 | Local PTP precision versus authenticated NTP with NTS | single | Application | applied | None |
| 3.5 | net-072 | Local console versus network-based management | single | Recognition | foundation | None |
| 3.5 | net-073 | Site-to-site VPN and full-tunnel client access | single | Application | applied | None |
| 3.5 | net-074 | Out-of-band bastion access during a production routing outage | single | Analysis | analysis | table |
| 4.1 | net-075 | Integrity of network configuration records | single | Recognition | foundation | None |
| 4.1 | net-076 | Private PKI and TLS service identity | single | Application | applied | None |
| 4.1 | net-077 | SAML federation, SSO, and distinct authentication factors | single | Application | applied | None |
| 4.1 | net-078 | RADIUS access authentication and TACACS+ device administration | multiple | Application | applied | None |
| 4.1 | net-079 | OT segmentation, least privilege, and data locality | single | Application | applied | None |
| 4.1 | net-080 | Honeypot versus honeynet and passive monitoring | single | Recognition | foundation | None |
| 4.2 | net-081 | ARP poisoning from changed gateway bindings | single | Analysis | analysis | table |
| 4.2 | net-082 | Rogue DHCP service inferred from competing offers | single | Application | applied | text |
| 4.2 | net-083 | Distributed availability attack versus an application surge | single | Analysis | applied | table |
| 4.2 | net-084 | Physical social engineering at badge-controlled doors | single | Recognition | foundation | None |
| 4.2 | net-085 | Wireless evil twin identified from SSID, inventory, and authentication | single | Analysis | analysis | text |
| 4.3 | net-086 | Management service hardening and stale key revocation | multiple | Application | applied | None |
| 4.3 | net-087 | Wired 802.1X with certificate-based network admission | single | Application | applied | None |
| 4.3 | net-088 | Port security restriction and alerting without shutdown | single | Application | applied | None |
| 4.3 | net-089 | Inbound ACL ordering, host exceptions, and implicit deny | single | Analysis | analysis | table |
| 4.3 | net-090 | URL path filtering versus host or content controls | single | Application | applied | None |
| 4.3 | net-091 | Screened subnet boundaries for a public service | single | Application | applied | None |

## Subordinate topic review

The item matrix identifies direct assessment. The second column records related coverage and meaningful distractors. The last column gives gaps for future expansion.

| Objective | Related coverage or meaningful comparison | Remaining gaps |
| --- | --- | --- |
| 3.1 | Rack elevation compared with cable maps and logical diagrams. IPAM and inventory compared with a wireless survey and SLA. The lifecycle item distinguishes planned change control from break-fix requests. | Direct selection of Layer 1, 2, and 3 diagrams, SLA calculations or interpretation, wireless survey design, software licensing and patch scheduling, and controlled decommissioning. |
| 3.2 | SNMP trap versus polling scope, v2c community strings versus SNMPv3 security levels, interface counters versus flow records, and port mirroring versus metadata collection. Availability and performance signals are compared, and the SIEM item uses an audit API and syslog. | Direct configuration of notification targets, choosing when to use full captures, ad hoc versus scheduled discovery, and ongoing configuration-drift monitoring. |
| 3.3 | MTTR contrasted with MTBF and recovery targets. Measured recovery intervals, warm-site selection, and an active-active functional test cover distinct decisions. Active-passive and tabletop exercises are plausible alternatives under different needs. | MTBF calculation, direct active-passive design selection, and exercise design for a tabletop or cross-team recovery exercise. |
| 3.4 | Lease duration contrasted with reservations, and DHCP options compared with relay. SLAAC uses the router lifetime to learn the default router. A and AAAA records support an MX target. DNSSEC and DoT address different parts of resolution, and the time item compares NTP, NTS, and hardware-timestamped PTP. | Lease-duration sizing, DHCPv6 and mixed RA configurations, primary/secondary and authoritative/recursive zone behavior, hosts-file precedence, direct CNAME/TXT/NS choices, and DoH versus DoT selection. |
| 3.5 | Local console contrasted with SSH, GUI, and API. Branch routing uses site-to-site VPN, while remote client designs contrast full tunneling, split tunneling, and clientless access. The outage item uses an authorized bastion over out-of-band infrastructure. | Direct selection of a clientless portal, split tunneling by policy, and routine management API versus GUI operation. |
| 4.1 | Integrity contrasted with confidentiality and availability. TLS trust compared with self-signed exceptions and encryption at rest. SAML, SSO, MFA, application roles, RADIUS, TACACS+, and LDAP have distinct uses. The OT item joins segmentation with data locality. | Risk and threat terminology, geofencing, time-based authentication, deepening role-based authorization, physical controls, honeynet selection, PCI DSS/GDPR recognition, and guest or BYOD-specific policy. |
| 4.2 | Observable impact governs classification. ARP cache changes contrast with MAC flooding and DNS poisoning. DHCP offer evidence distinguishes an unauthorized DHCP service, and BSSID/authentication evidence distinguishes wireless impersonation. Distributed link saturation is compared with single-source DoS and a legitimate surge. | Direct assessment of VLAN hopping, MAC flooding, DNS manipulation, malware beaconing, unintentional rogue APs, and social engineering beyond tailgating. On-path interception appears as a possible consequence of ARP poisoning. |
| 4.3 | Key deauthorization and legacy service removal, certificate-based admission versus MAC allowlisting, port-security violation behavior, first-match ACL ordering, URL filtering versus content scanning, and screened subnet policy. | Disabling unused physical ports, production-environment credential rotation, content-category and file-type filtering, and NAC posture remediation. |

The editorial review solved the questions from the stems and exhibits before comparing the selected answers with the stored keys. It recalculated the recovery intervals and address boundaries and checked the ACL’s effect on the permitted host, other partner hosts, and DNS traffic.

The 91-question bank is available to automated Practice Mode tests. The student launch remains unpublished, and Certification Mode still requires 22 Network Troubleshooting questions in a timed attempt. Phase 2C adds the 29 Domain 5.0 bank items. [Shared exam foundation and authoring contract](network-plus-exam.md)

[Continue to the Domain 5 coverage matrix](network-plus-exam-phase-2c.md)
