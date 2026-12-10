---
hub:
  kind: resource
---
# Security+ Objective Breakdown

A study reference for CompTIA Security+ (SY0-701, V7). Follow the objective numbers to review how controls work, distinguish similar technologies, and decide what evidence or safeguards fit a security scenario.

Use this alongside the [official CompTIA SY0-701 objectives](https://assets.ctfassets.net/82ripq7fjls2/6TYWUym0Nudqa8nGEnegjG/0f9b974d3b1837fe85ab8e6553f4d623/CompTIA-Security-Plus-SY0-701-Exam-Objectives.pdf), document version 5.0. The guide covers all 28 numbered objectives across the five domains.

## Exam domains

| Domain | Weight |
| --- | ---: |
| [1.0 General Security Concepts](#10-general-security-concepts) | 12% |
| [2.0 Threats, Vulnerabilities, and Mitigations](#20-threats-vulnerabilities-and-mitigations) | 22% |
| [3.0 Security Architecture](#30-security-architecture) | 18% |
| [4.0 Security Operations](#40-security-operations) | 28% |
| [5.0 Security Program Management and Oversight](#50-security-program-management-and-oversight) | 20% |

## 1.0 General Security Concepts

### 1.1 Security control categories and functions

A control's **category** describes how it is implemented. Its **type** describes the job it performs. A firewall rule that blocks traffic is both technical and preventive. The firewall's alerting function can also be detective.

| Category | How it works | Example |
| --- | --- | --- |
| **Technical** | Hardware or software enforces a rule or monitors activity. | A firewall blocks inbound traffic to a database. |
| **Managerial** | Leadership uses planning, policies, and oversight to direct security. | A risk assessment guides spending on access controls. |
| **Operational** | People perform security work through an established process. | An analyst reviews privileged access every quarter. |
| **Physical** | A device or barrier protects a physical place or asset. | A locked rack limits access to network switches. |

| Type | What it does | Example |
| --- | --- | --- |
| **Preventive** | Stops an unwanted action before it succeeds. | A door lock keeps unauthorized visitors out. |
| **Deterrent** | Discourages an attempt by increasing the perceived chance of consequences. | A prominent sign warns that the area is monitored. |
| **Detective** | Identifies an event or condition for review. | A motion sensor sends an alert after hours. |
| **Corrective** | Restores a system or limits lasting effects after a problem occurs. | A known-good backup restores damaged records. |
| **Compensating** | Provides alternative protection when the preferred control is impractical. | An access gateway with strong authentication protects a legacy app that cannot enforce it directly. |
| **Directive** | Tells people what actions are required or expected. | A procedure requires visitors to sign in and have an escort. |

### 1.2 How organizations establish and enforce trust

#### Security objectives and access decisions

| Concept | What it protects | Scenario clue |
| --- | --- | --- |
| **Confidentiality** | Keeps information from unauthorized disclosure. | Only payroll staff can read salary records. |
| **Integrity** | Preserves accuracy and guards against unauthorized modification. | A verified signature detects changes to a software package. |
| **Availability** | Keeps systems and data usable when required. | A standby service handles traffic during maintenance. |

These three goals form the **Confidentiality, Integrity, and Availability (CIA) triad**. **Non-repudiation** provides evidence that helps establish who performed an action. A verifiable digital signature, sound key custody, and trustworthy timestamps can support a claim about who signed a record and when.

| Step in authentication, authorization, and accounting (AAA) | Question answered | Example |
| --- | --- | --- |
| **Authentication** | Can the claimant prove this identity? | A person presents a password and security key. A service can prove its identity with a certificate and the corresponding private key. |
| **Authorization** | Which resources and actions may this identity access? | Access policy gives a help desk role permission to reset passwords while reserving account deletion for administrators. |
| **Accounting** | What did the authenticated identity do and when? | Session and administrative logs record the identity, time, and action for review. |

**Authorization models** express how decisions are made, such as centrally assigned labels, permissions granted by an owner, roles, or attributes of the request. See [4.6](#46-identity-and-access-management) for how to tell them apart. **Gap analysis** compares current controls or performance to a defined target. A review might find that the access standard requires individual administrator IDs while a shared account remains in use. The resulting gap informs a remediation action and a way to verify closure.

#### Zero Trust decisions and enforcement

**Zero Trust** evaluates access to each protected resource using explicit policy and current evidence. Network location alone conveys no entitlement. **Adaptive identity** uses signals such as device health, identity assurance, and session risk to adjust the decision or require stronger authentication. **Threat scope reduction** narrows permissions and communication paths, limiting how far a compromised identity or device can reach. **Policy-driven access control** applies consistent rules to each combination of subject, device, resource, and context.

| Component | Plane | Responsibility |
| --- | --- | --- |
| **Policy engine** | Control | Evaluates policy and signals and decides whether access should be granted, denied, or revoked. |
| **Policy administrator** | Control | Carries out the decision by directing changes to the communication path or session. |
| **Policy enforcement point** | Data | Permits, monitors, or terminates the data connection. It receives instructions from the policy administrator over the control plane. A gateway can fill this role. |
| **Subject/system** | Data | A user or service requests access from a source system. Once authorized, it reaches the protected resource through the enforcement point. |

The **control plane** makes and administers decisions. The **data plane** carries permitted traffic to the protected resource. An **implicit trust zone** is the area beyond an enforcement boundary where traffic can flow under an existing trust decision. Smaller zones and additional enforcement closer to valuable resources constrain the consequences of that trust. For example, when a device falls out of compliance, the policy engine decides to revoke its finance access. The policy administrator instructs the enforcement point to close the session.

#### Physical protection and deception

| Control | What to look for |
| --- | --- |
| **Bollards** | Posts that prevent vehicles from reaching a building entrance or vulnerable utility equipment. |
| **Access control vestibule** | An entry area with controlled doors that separates the outside from the protected area. Interlocking door rules can limit tailgating. |
| **Fencing** | Delineates a perimeter, slows access, and channels people through controlled entrances. |
| **Video surveillance** | Provides live observation and recorded evidence. Placement, lighting, and retention affect what footage can establish. |
| **Security guard** | Verifies visitors, patrols, and responds to alerts using judgment that fixed controls lack. |
| **Access badge** | Identifies a person or presents a credential to a reader. Promptly revoking lost badges helps prevent reuse. |
| **Lighting** | Improves visibility for guards and cameras and discourages concealment near entryways. |
| **Infrared sensor** | Detects body-heat changes or interruption of an infrared beam, depending on the design. |
| **Pressure sensor** | Detects weight or force, such as a person stepping on a monitored mat. |
| **Microwave sensor** | Detects movement through changes in reflected microwave energy across a monitored area. |
| **Ultrasonic sensor** | Uses high-frequency sound and detects motion or distance changes in its echoes. |

**Deception** gives defenders signals from assets that legitimate users rarely touch. An isolated decoy can also disrupt an intruder’s progress by drawing attention away from production resources. Investigate decoy alerts with surrounding evidence.

| Decoy | Role | Recognition example |
| --- | --- | --- |
| **Honeypot** | Presents an instrumented decoy host or service. | A connection to a dummy file server generates a high-interest alert. |
| **Honeynet** | Provides multiple connected decoy systems. | Sensors see suspicious activity across several fake services. |
| **Honeyfile** | Places a monitored decoy document where unauthorized browsing might uncover it. | A file-opening event reveals access to a fake budget worksheet. |
| **Honeytoken** | Plants a monitored data item such as a fake account identifier or credential. | Attempted use of an otherwise unused decoy credential alerts responders. |

### 1.3 Change management and security impact

A change should move from an accountable **owner** through an **approval process** that records the decision and who authorized it. Involve **stakeholders** such as application owners, network administrators, security staff, and affected business teams. Perform an **impact analysis** across confidentiality, integrity, availability, and service dependencies. Attach **test results** that show both required access and expected denials. Schedule a **maintenance window** for disruption and staffing. Define a **backout plan** with a trigger, recovery steps, and validation, and follow the **standard operating procedure (SOP)** for communication, execution, and review.

| Technical implication | What to check before implementation |
| --- | --- |
| **Allow lists and deny lists** | Verify how explicit permits and blocks interact, including precedence, exceptions, and default behavior. |
| **Restricted activities** | Identify freeze periods, restricted tools, operator permissions, and steps requiring an additional approver. |
| **Downtime** | Determine the allowable outage, affected users, and how to confirm service returns. |
| **Service restart** | Know which background service must reload and what active connections or dependent services will be affected. |
| **Application restart** | Confirm how to restart the application and what happens to sessions, queues, and in-progress work. |
| **Legacy applications** | Check support limits and compatibility, including older protocol or dependency requirements that may need isolation. |
| **Dependencies** | Trace requirements such as identity, name resolution, databases, certificates, and upstream network paths. |

For a firewall change, test application connectivity from an authorized network and denial from a disallowed network. Record both results and the rollback trigger. After approval and deployment, update **diagrams** to reflect traffic paths, and update **policies and procedures** when requirements or operating steps change. **Version control** records what changed, who changed it, and which configuration was deployed. A prior recorded version can inform rollback, with additional planning for changes that affect persisted data.

### 1.4 Cryptography, keys, and certificates

#### Cryptographic goals and primitives

| Technology | Mechanism and purpose | Limits and typical use |
| --- | --- | --- |
| **Symmetric encryption** | Encryption and decryption use the same secret key. The Advanced Encryption Standard (AES) is a common symmetric cipher. | Efficient for bulk data at rest or during a session. Parties need a secure way to establish and protect the shared key. Use an authenticated mode where the design calls for confidentiality and integrity. |
| **Asymmetric cryptography** | Uses a mathematically related public key and private key. An appropriate public-key encryption scheme lets a sender encrypt for the holder of the corresponding private key. | Supports encryption, signatures, or key agreement depending on the algorithm. Public-key operations typically cost more than symmetric operations. |
| **Hashing** | Maps input to a fixed-length digest with a one-way function such as the 256-bit Secure Hash Algorithm (SHA-256). | Compare against a trusted digest to detect alteration. An unprotected digest offers no proof of who supplied the data, and ordinary fast hashes are unsuitable alone for password storage. |
| **Digital signature** | Uses a private signing key to produce a signature over a message, typically through a digest. The matching public key verifies that the signed contents are intact and that the signer controlled the private key. | A signed file can still be read by anyone who receives it unless it is separately encrypted. Confidence in who signed it depends on the trusted identity binding and key custody. |

**Key exchange** establishes shared key material without sending the resulting secret in cleartext. A protocol such as **Transport Layer Security (TLS)** can use Elliptic Curve Diffie-Hellman Ephemeral (ECDHE) to agree on session keys and authenticate the exchange using a server certificate and proof of private-key possession. It then protects application traffic with symmetric encryption. Binding the exchange to the verified server identity prevents an on-path party from negotiating separate sessions while posing as the server. **Transport or communication encryption** protects data between the endpoints of that encrypted connection. If a proxy terminates TLS, the proxy sees the plaintext and needs its own protected connection to the backend where required.

An **algorithm** is the defined method for encryption, hashing, signing, or key agreement. For example, Rivest-Shamir-Adleman (RSA) supports public-key encryption or signing through distinct schemes, while Elliptic Curve Digital Signature Algorithm (ECDSA) serves signing and verification. Mode, implementation, and parameter choice matter alongside the algorithm. **Key length** affects resistance to guessing within an algorithm family. Raw lengths across symmetric encryption, public-key systems, and elliptic-curve systems represent different security strengths, so use approved comparable strengths and configurations.

| Password-storage protection | Purpose | How to recognize it |
| --- | --- | --- |
| **Salting** | Adds a unique random value to each password before deriving its verifier. | Identical passwords produce different stored verifiers. The salt can be stored with the verifier and defeats reusable precomputed tables. |
| **Key stretching** | Uses a deliberately expensive password-based derivation to increase the cost of each guess. | The password record may include work or memory parameters for a function such as Argon2id or Password-Based Key Derivation Function 2 (PBKDF2). Use a salt and an appropriate work factor together. |

#### Encryption granularity

| Level | What it covers | When it fits |
| --- | --- | --- |
| **Full-disk** | Data across a drive, subject to implementation details such as required boot areas. | Protects data on a stolen laptop whose drive remains cryptographically locked, such as a powered-off laptop with protected key release. After the drive is unlocked, the operating system controls access, even when the screen is locked. |
| **Partition** | A chosen subdivision of a disk. | Separates protected work data from another partition under a different policy. |
| **Volume** | A logical storage unit that may correspond to one partition or span underlying storage. | Encrypts an entire mounted data volume with one storage policy. |
| **File** | A specific file or set of files. | Protects a sensitive document independently of other files, if it stays encrypted across copies. |
| **Database** | Database files or storage managed by the database platform. | Protects database storage and, where supported, backups. Authorized queries may still receive plaintext. |
| **Record** | An individual record or selected fields. | Limits which application workflows can decrypt a particular customer record or identifier. |

#### Key protection and life cycle

**Public key infrastructure (PKI)** binds identities to public keys through certificates, policies, trusted issuers, and validation. A **public key** is shareable and can verify a signature or support encryption, depending on its designated usage. The owner safeguards a **private key**, which can sign or decrypt depending on its usage. Separate keys according to purpose. **Key escrow** retains protected recovery material with a designated custodian for approved recovery, typically of encrypted data. Require controls for retrieval such as dual approval and auditing. Escrowing signing keys can undermine accountability.

| Tool | Where it fits | What makes it distinct |
| --- | --- | --- |
| **Trusted Platform Module (TPM)** | An endpoint protects keys and records measurements of its boot state. | Can seal a disk-unlock key to expected platform measurements. Platform changes may trigger recovery. |
| **Hardware security module (HSM)** | A dedicated protected module handles operations such as certificate signing or organization-wide key protection. | Safeguarded keys can stay inside the module while approved systems request cryptographic operations. |
| **Key management system (KMS)** | Manages keys across their life cycle through a central service. | Enforces permissions and records creation, use, rotation, revocation, and retirement. It may use an HSM for hardware-backed protection. |
| **Secure enclave** | An isolated execution environment protects selected code or data in use. | Limits access from the normal operating environment. Its isolation guarantees depend on platform design. |

Generate keys with approved randomness, restrict use to authorized identities, set rotation and retirement rules, and track what encrypted data still needs a recovery key. Treat key compromise as an incident. Assess certificates and affected data, revoke and replace the compromised material, and verify services use the replacements.

#### Concealment and public ledgers

| Technique | What it changes | Example and limit |
| --- | --- | --- |
| **Obfuscation** | Makes information harder to understand or recognize while retaining some utility. | Altered source identifiers slow casual inspection. Security depends on stronger controls when confidentiality is required. |
| **Steganography** | Hides the existence of a message within a carrier such as an image. | A hidden message may still be readable if discovered unless separately encrypted. |
| **Tokenization** | Replaces sensitive values with surrogates. A controlled mapping or token service can resolve tokens where required. | A checkout application stores a payment token and leaves the original payment data under tighter controls. |
| **Data masking** | Redacts or substitutes part or all of a value for display or use. | Support sees only the last four digits of an identifier. A permanently masked test dataset can limit exposure from production copies. |

A **blockchain** groups records into blocks and links them with hashes. A shared network may apply consensus rules to agree on history. Changing a prior block breaks subsequent hash links and conflicts with the accepted history under those rules. An **open public ledger** lets anyone inspect the recorded transactions and verify the history under the ledger's rules. Store sensitive records in a system with access controls because ledger entries are public. Verifying the original real-world claim requires separate evidence.

#### Certificate issuance and validation

| Certificate concept | What it means in practice |
| --- | --- |
| **Certificate authority (CA)** | Signs certificates under an issuance policy. An intermediate CA can issue certificates under a trusted root while the root key remains more tightly protected. |
| **Root of trust** | A trust anchor that the client already trusts, commonly represented by a root CA certificate in a local trust store. The client uses it to verify the chain of issuer signatures. |
| **Certificate signing request (CSR)** | Carries a requested identity and a public key, with a signature made using the corresponding private key. The private key stays with its holder while the CA validates the request. |
| **Self-signed certificate** | Signed with its own corresponding private key. A local service can use one when clients have a secure way to establish explicit trust in it. |
| **Third-party certificate** | Signed by an outside CA. Trust depends on the client accepting the issuing chain and verifying the presented identity, validity, usage, and applicable revocation status. |
| **Wildcard certificate** | Covers a matching set of names, such as a single subdomain label in `*.example.com`. Deeper subdomains or the base domain require appropriate separate names. Sharing its private key across servers broadens the impact of compromise. |
| **Certificate revocation list (CRL)** | A CA periodically publishes a signed list of revoked certificates. Cached lists reduce query traffic but may lag revocations. |
| **Online Certificate Status Protocol (OCSP)** | Queries revocation status for a particular certificate. A signed response can report good, revoked, or unknown. A server may staple a signed response so the client can check its validity and freshness without querying the responder directly. |

For a TLS connection to `payroll.example.com`, the client verifies a chain from the server certificate through any intermediates to a trusted root. It checks dates and permitted uses, matches the expected hostname to the certificate's subject alternative names, and evaluates revocation status as required. A valid chain with a mismatched hostname still fails identity verification.

A trusted file digest lets a student verify a download's integrity. A verified signature adds authenticity by binding the signed contents to a signing key associated with an identity. Trustworthy identity records, timestamps, and key custody can support non-repudiation. Encryption limits who can read the contents.

## 2.0 Threats, Vulnerabilities, and Mitigations

### 2.1 Threat actors, capabilities, and motives

A **threat** is a circumstance or actor with the potential to cause harm. A **vulnerability** is a weakness that makes harm possible, and **risk** combines the likelihood of harm with its impact. A criminal group is a threat actor, an unsupported remote-access server is a vulnerability, and interruption of claims processing is one business risk.

| Actor or activity | Common characteristics | What might distinguish it |
| --- | --- | --- |
| **Nation-state** | An actor sponsored or directed by a government may have substantial funding, talent, and time. | Strategic targets and sustained access may suggest espionage, influence, or wartime objectives. These clues are insufficient for attribution on their own. |
| **Unskilled attacker** | Relies on readily available tools and opportunistic targeting with limited customization. | Broad activity hitting common exposures across unrelated organizations. Lack of sophistication can still result in serious harm. |
| **Hacktivist** | Acts for a political or philosophical cause. | Public claims, defacement, leaks, or disruption timed around a cause or public event. |
| **Insider threat** | A person with legitimate access, such as an employee or contractor, causes harm intentionally or through error. A coerced insider can also misuse access. | Normal credentials used outside a job function or unusual bulk access after an employment change. |
| **Organized crime** | Coordinates roles and infrastructure to make money through fraud, extortion, or trafficking in stolen data. | Payment demands, stolen account sales, or repeated campaigns against lucrative targets. |
| **Shadow information technology (shadow IT)** | Staff use unsanctioned applications, devices, or cloud services to meet a perceived business need. | A departmental file-sharing service has sensitive records but no approved owner, access review, or retention controls. Assess exposure and provide an approved workflow. |

**Internal or external** describes where access or influence originates. **Resources and funding** affect staffing, time, and infrastructure. **Sophistication and capability** describe how effectively an actor can plan and adapt. An external group using a stolen staff account can look internal in access logs. Correlate identity, device, and behavior before drawing conclusions.

| Motivation | Typical objective or evidence |
| --- | --- |
| **Data exfiltration** | Moves information beyond approved control. Abnormal outbound transfers may reflect collection for sale, leverage, or intelligence. |
| **Espionage** | Seeks intelligence such as proprietary research or strategic communications and may favor quiet, sustained access. |
| **Service disruption** | Makes systems or services unavailable, often targeting a business-critical period. |
| **Blackmail** | Uses the threat of publication or other harm to coerce a person or organization. |
| **Financial gain** | Seeks a payout through fraud, theft, extortion, or monetizing access. |
| **Philosophical or political beliefs** | Tries to publicize a cause, undermine an opponent, or influence public perception. |
| **Ethical motivation** | Helps surface weaknesses for remediation, with authorization and reporting through an agreed process. |
| **Revenge** | Seeks retaliation, sometimes aimed at a specific employer, person, or platform. |
| **Disruption or chaos** | Seeks confusion or disorder, even without a measurable payout or a defined political goal. |
| **War** | Supports military or strategic objectives, for example by disrupting an adversary's communications or logistics. |

### 2.2 Threat vectors, exposure, and social engineering

A **threat vector** is a route or means by which a threat reaches a target. An **attack surface** is the collection of reachable paths, interfaces, and people. An exposed web portal expands the surface, while a fraudulent email directing a user to a look-alike portal is a message-based vector.

| Vector or exposure | Recognition and defense |
| --- | --- |
| **Email, Short Message Service (SMS), and instant messaging (IM)** | Any can deliver an unexpected link, file, or request. Apply filtering where available and provide convenient reporting across channels. |
| **Image-based** | An embedded link, Quick Response (QR) code, or untrusted image processing can expose users or software. Verify destinations before sign-in and keep image parsers current. |
| **File-based** | Attachments or shared files may contain untrusted active content or trigger defects in file handlers. Validate origin, restrict active content, and use isolated inspection when appropriate. |
| **Voice call** | A caller uses urgency or authority to gain information or approvals. Use an established callback number or authenticated support channel. |
| **Removable device** | Untrusted media can carry harmful files or present unexpected hardware functions. Use managed media, restrict device classes, and report found devices. |
| **Vulnerable software** | Client-based software installs an app or agent with local code and an update path. An agentless service can still expose a browser interface, management connector, or remote service. Inventory and secure both deployment models. |
| **Unsupported system or application** | Updates may be unavailable while the service stays reachable. Replace it or use restricted access and monitoring until it can be retired. |
| **Unsecured wireless, wired, or Bluetooth network** | Wireless exposures include rogue or weakly protected access points. Wired exposures include open jacks and unauthorized devices. Bluetooth exposures include untrusted pairing or unnecessary discoverability. Match controls to the medium and require authenticated access. |
| **Open service ports** | Each listening service can accept traffic wherever network rules allow it. Review whether it is needed and reachable only from approved sources. |
| **Default credentials** | Vendor-supplied credentials are commonly shared or predictable. Set unique credentials or disable default accounts before exposing a system. |
| **Supply chain** | A **managed service provider (MSP)** may have delegated access, a **vendor** may deliver code or updates, and a **supplier** may provide parts or upstream services. Verify each party's access, dependencies, update integrity, and response obligations. |

| Social engineering method | Clue and response |
| --- | --- |
| **Phishing** | A deceptive message asks for disclosure or action. Verify an unexpected password, payment, or document request through a known portal or contact. |
| **Vishing** and **smishing** | Voice phishing uses calls, while SMS phishing uses texts. Treat the displayed caller or sender as a clue that requires independent verification. |
| **Misinformation and disinformation** | Both involve false or misleading information. Disinformation is spread deliberately, while misinformation can be shared inadvertently. Verify the source and use a trusted communication channel for corrections. |
| **Impersonation** and **pretexting** | Impersonation assumes a trusted identity. A pretext supplies a fabricated reason for a request, such as an urgent audit. Verify both identity and business need. |
| **Business email compromise (BEC)** | An actual compromised or impersonated business identity requests a payment, account change, or data. Independently verify payment instructions even in a familiar-looking thread. |
| **Watering hole** | A site routinely visited by the target group becomes a path to harmful content. Investigate correlated referrals and endpoint alerts from users with a shared browsing pattern. |
| **Brand impersonation** | A message or site borrows a familiar organization's naming and visual identity. Navigate from a known address or app. |
| **Typosquatting** | A look-alike name relies on misspelling or visual confusion. Validate the registered domain before sharing information or authorizing access. |

### 2.3 Vulnerabilities across systems and applications

A vulnerability describes the weakness. A malicious event describes how the weakness was used or what defenders observed. For example, unchecked input boundaries are a weakness and unexpected crashes are evidence to investigate.

| Vulnerability | How it arises and what reduces exposure |
| --- | --- |
| **Memory injection** | A flaw or excessive process permissions can let unauthorized code execute in the context of a running process. Process isolation, memory protections, patching, and endpoint telemetry help protect and monitor sensitive processes. |
| **Buffer overflow** | A program exceeds a buffer's bounds, which can corrupt memory and affect application behavior. Bounds checking, memory-safe code, and security updates reduce risk. |
| **Race condition** | A result depends on the ordering or timing of concurrent activity. A **time-of-check (TOC)** check can become stale by **time-of-use (TOU)** if the target changes in between. Atomic operations and synchronization keep validation and use consistent. |
| **Malicious update** | A trusted update path distributes altered or adversarial code. Separate build and signing permissions, validate signatures and provenance, and monitor deployments for unexpected changes. |
| **Operating system (OS) weakness** | A kernel, driver, service, or permission flaw can affect the system broadly. Compare the affected version and configuration to advisories and apply supported fixes or isolation. |
| **Structured Query Language injection (SQLi)** | Untrusted input becomes part of a database command's structure. Parameterized queries separate values from instructions, and narrowly scoped database accounts reduce impact. |
| **Cross-site scripting (XSS)** | Untrusted content is interpreted as script in another user's browser under the site's origin. Context-specific output encoding, safe rendering, and browser policy reduce exposure. |
| **Firmware, end-of-life, and legacy hardware** | Firmware flaws operate below the OS. End-of-life hardware may lack security fixes, while legacy hardware often depends on older interfaces or capabilities. Inventory revisions and support status and isolate or replace equipment as needed. |
| **Virtual machine (VM) escape** | A defect in virtual isolation permits a guest to affect the host or another isolation boundary. Patch the virtualization stack, restrict unnecessary virtual devices, and separate workloads by trust. |
| **Resource reuse** | Data or permissions persist when storage, memory, or cloud resources are allocated to a new tenant or workload. Verify sanitization, isolation, and clean provisioning. |
| **Cloud-specific weakness** | Overbroad cloud roles, exposed storage, or weak management-plane boundaries can affect data and workloads at scale. Use explicit permissions, policy checks, and audit telemetry. |
| **Supply chain weakness** | A service provider's delegated access, a hardware provider's component integrity, or a software provider's packages may expose downstream customers. Review supplier controls, provenance, and revocation options. |
| **Cryptographic weakness** | Weak algorithms, key reuse, poor randomness, expired trust, or mishandled private keys defeat intended guarantees. Address the failing layer, such as rotating an exposed key or replacing an obsolete algorithm. |
| **Misconfiguration** | A setting such as public storage or an overly permissive rule exceeds the design's intent. Compare effective state with the baseline and verify through an access test. |
| **Sideloading and jailbreaking** | Sideloading installs outside the usual store or managed channel. Jailbreaking bypasses platform restrictions. Managed app sourcing and integrity checks reduce their respective risks. |
| **Zero-day** | A newly discovered weakness for which defenders have had no advance opportunity to apply a fix. A zero-day attack uses such a weakness. A known vulnerability with an available patch remains an exposure on unpatched systems. Limit reachability and monitor for vendor guidance and suspicious activity where a fix is pending. |

### 2.4 Indicators of malicious activity

An **indicator** is evidence to corroborate. Similar effects can come from administrative changes, faults, or normal business activity. Establish timeline, scope, and expected behavior before escalation.

#### Malware and physical events

| Type | Mechanism and potential impact | Clues and defensive action |
| --- | --- | --- |
| **Ransomware** | Denies access through encryption or locking. An extortion campaign may also involve data theft. | Mass file changes or a ransom note warrant isolation, preservation of evidence, and validation of clean recovery copies. |
| **Trojan** | Masquerades as desirable software and runs a hidden function when launched. | A new utility creates unexpected processes or connections. Review provenance and restrict applications to approved software. |
| **Worm** | Spreads from system to system without needing users to run an infected host file. | Similar alerts appearing across peers in rapid succession warrant segmentation, isolation, and patching of affected services. |
| **Spyware** | Monitors user or device activity and captures information. | Unusual access to browsers, screens, or telemetry suggests reviewing endpoint activity and removing unapproved software. |
| **Bloatware** | Unneeded bundled software adds resource use and potentially unnecessary privileges or services. | Extra packages on a fresh deployment warrant an inventory and baseline review. Investigate intent using package provenance and observed behavior. |
| **Virus** | Attaches to a host file or object and spreads when that host executes or is transferred and run. | Repeated detections in altered files call for endpoint scanning and clean versions of affected files. |
| **Keylogger** | Records input through software or hardware and can expose typed credentials. | Unexpected input-monitoring permissions or unfamiliar inline peripherals warrant inspection and credential remediation from a trusted device. |
| **Logic bomb** | Activates a harmful action when a specified condition occurs. | Repeated activity tied to a date or event warrants checking scheduled activity and approved code changes. Review and separate duties for sensitive jobs. |
| **Rootkit** | Conceals activity or artifacts by altering trusted views of the system. | Disagreement between live inspection and a trusted offline view warrants preserving evidence and rebuilding from a trusted source when warranted. |
| **Physical brute force** | Applies force to defeat a barrier or enclosure. | Bent hardware or forced-door alarms call for immediate physical security response and evidence preservation. |
| **Radio frequency identification (RFID) cloning** | A copied credential identifier or behavior is presented as the original credential. | Implausible badge use warrants review of reader logs and video, credential revocation, and use of stronger credential technology. |
| **Environmental attack** | Disrupts power, cooling, or other physical operating conditions. | Unexplained facility alarms and equipment shutdowns warrant checking physical access, utilities, and independent environmental monitoring. |

#### Network, application, and cryptographic events

| Type | Mechanism and possible impact | Clues and defense |
| --- | --- | --- |
| **Distributed denial of service (DDoS)** | Multiple sources exhaust a service, upstream link, or state table. A **reflected** attack sends replies from intermediaries to the victim. **Amplification** means those replies consume more resources than the initiating traffic. The techniques can occur together. | Traffic from many sources, or bursts of unsolicited responses, should be correlated with upstream telemetry. Coordinate upstream filtering or scrubbing and protect service capacity. |
| **Domain Name System (DNS) attack** | Manipulates DNS resolution, makes it unavailable, or abuses DNS as a communication channel. | Unexpected destinations, record changes, or unusual query patterns warrant resolver, authoritative-server, and endpoint review. Use controlled resolvers and protect domain administration. |
| **Wireless attack** | Targets the radio medium, wireless association, or trust in an access point. | Mass disconnects or an unexpected transmitter advertising a familiar name warrant wireless monitoring and validation of enterprise authentication. |
| **On-path attack** | A party on the communication path intercepts or modifies traffic. | Surprising certificate, gateway, or address-resolution changes warrant reviewing trust and network telemetry. Enforce authenticated encryption and address the source of path changes. |
| **Credential replay** | Reuses captured authentication material such as a token to impersonate its owner. | A valid session appearing from a new device or in parallel with a legitimate session warrants token review. Use short lifetimes, revocation, and replay-resistant authentication where supported. |
| **Malicious code** | Unauthorized instructions or files are delivered or executed, potentially enabling later compromise. | Unexpected payload detection and downstream endpoint activity call for corroboration, isolation, and controls on code execution. |
| **Application injection** | Application logic handles supplied data as instructions. | Unexpected interpreter or database errors and unusual backend activity warrant log review and correction of data handling. Keep inputs separate from commands. |
| **Buffer overflow activity** | Memory corruption follows a write outside its allowed bounds. | Repeated crashes or memory protection alerts after similar requests warrant version and patch checks and temporary exposure controls. |
| **Application replay** | Repeats a previously valid request to cause a duplicate action. | Duplicate transfer or operation IDs warrant validation of uniqueness enforcement, freshness checks, and idempotency where appropriate. |
| **Privilege escalation** | Expands privileges beyond the granted level. Horizontal escalation reaches another user’s resources at a similar privilege level. Vertical escalation reaches a more privileged role. | Unplanned role or group changes and privileged activity by routine accounts warrant reviewing audit trails and enforcing least privilege. |
| **Forgery** | An attacker causes a false request or record to appear legitimate, for example by abusing a browser's authenticated state. | A valid session with an unexpected state-changing action warrants origin and request-token checks, plus additional confirmation for sensitive actions. |
| **Directory traversal** | Unsafely handling paths lets application requests reach files outside an intended directory. | Attempts to access unrelated files warrant checking normalized-path confinement and limiting service file permissions. |
| **Downgrade** | Steers a connection toward weaker negotiated security. | Unexpectedly old protocol versions or weak cipher use warrant checking negotiation logs and enforcing an approved minimum. |
| **Collision and birthday attacks** | A **collision** uses two inputs with the same digest to undermine integrity assumptions. A **birthday attack** takes advantage of the probability of matching among many pairs, making collisions easier to find than a match for a chosen digest under ideal assumptions. | A disputed file with a matching legacy digest warrants checking trusted signatures and stronger digests. Replace collision-weakened algorithms in integrity-sensitive uses. |
| **Password spraying and brute force** | **Spraying** tries a small set of common passwords across many identities. **Brute force guessing** repeatedly tries candidates, often against a single account or verifier. | Broad low-frequency failures suggest spraying. Repeated failures on one identity suggest concentrated guessing. Correlate across users and sources and apply rate limits and multifactor authentication (MFA). |

#### Interpreting indicators in context

| Indicator | What to check |
| --- | --- |
| **Account lockout** | Compare the source and timing with password resets, stale service credentials, and activity against other accounts. |
| **Concurrent session usage** | Compare device, network, token, and user history. Multiple authorized devices are common. |
| **Blocked content** | Review what the filter blocked, who initiated access, whether it repeated, and whether related traffic was allowed. |
| **Impossible travel** | Two locations appear too far apart for the elapsed time. Check virtual private network exits, mobile carriers, and clock accuracy before declaring compromise. |
| **Resource consumption** | Review abnormal bandwidth, CPU, memory, storage, or connection use against workload and patch schedules. |
| **Resource inaccessibility** | Check which users and paths are affected. Distinguish malicious disruption from expired trust, permissions, or an operational outage. |
| **Out-of-cycle logging** | Events appear at an unusual time or volume for a system or job. Compare against scheduling, maintenance, and time synchronization. |
| **Published or documented indicators** | A known malicious domain, file digest, or behavior gives an investigation lead. Compare evidence age, source reliability, and local context. |
| **Missing logs** | Check ingestion, retention, time ranges, and evidence of tampering. A logging gap limits conclusions about what happened. |

If several accounts experience low-frequency failures followed by a new session on one identity, compare identity logs, device details, and authenticator events. Contain the affected account and sessions if evidence supports compromise. A legitimate session exit address or a stale scheduled credential can explain isolated clues.

### 2.5 Mitigations and enterprise hardening

| Mitigation | Where it helps |
| --- | --- |
| **Segmentation** | Separates zones and enforces traffic rules between them. A finance service can accept traffic only from the application tier, reducing lateral movement. |
| **Access control list (ACL) and permissions** | An ACL is a list describing who or what can access a resource or which traffic can pass. Permissions describe allowed actions such as reading, writing, or administering a resource. Verify effective permissions, including inheritance. |
| **Application allow list** | Permits approved executables, publishers, or identities under an execution policy. Inventory normal software and test the policy before enforcing it. |
| **Isolation** | Separates a system from normal communication. A quarantined endpoint may retain a restricted channel for management and evidence collection. |
| **Patching** | Removes known defects with tested updates. Establish exposure, maintenance, and post-update validation. |
| **Encryption** | Reduces disclosure if storage or communications are accessed. Pair it with good key custody and authorization. |
| **Monitoring** | Surfaces events and deviations that merit response. Define baselines, responsible responders, and escalation criteria. |
| **Least privilege** | Grants only the resources, actions, and time needed for the job. Review permissions after role changes and revoke short-term access. |
| **Configuration enforcement** | Applies an approved baseline and detects or corrects drift. Review approved exceptions to avoid undoing legitimate requirements. |
| **Decommissioning** | Retires services and their access paths. Remove routing or name entries, revoke identities and secrets, and sanitize data according to retention policy. |

**Hardening** reduces an individual system's exposure. Enable **encryption** for local sensitive data, install **endpoint protection** to examine activity, and use a **host-based firewall** to constrain allowed network traffic. A **host-based intrusion prevention system (HIPS)** can block suspicious host behaviors. Disable unused **ports and protocols**, change **default passwords**, and remove **unnecessary software** so fewer components require oversight.

Related practice: [Phishing Email Investigation](../../../practice/pbqs/a-plus-core-2/phishing-email-investigation/README.md) and [Malware Investigation & Remediation](../../../practice/pbqs/a-plus-core-2/malware-investigation-remediation/README.md).

## 3.0 Security Architecture

### 3.1 Architecture models and their security tradeoffs

#### Where and how workloads run

| Model | How it works | Security or operations clue |
| --- | --- | --- |
| **Cloud and shared responsibility** | The provider operates some layers while the customer secures others. A **responsibility matrix** assigns configuration, patching, data, identity, and incident duties for each service. | With self-managed cloud VMs, customers generally patch the guest OS. In a managed runtime the provider may patch that layer while customers still secure their application code, access roles, and data. Check the actual service and contract. |
| **Hybrid cloud** | Links on-premises or private resources with public cloud services. | Identity, connectivity, data placement, incident logging, and recovery span environments. Include **third-party vendors** and their integrations in the responsibility matrix and access review. |
| **On-premises** | The organization directly operates infrastructure in its facilities or dedicated space. | Direct control over design carries responsibility for staffing, utilities, physical security, backups, and maintenance. |
| **Infrastructure as code (IaC)** | Describes resources and settings in versioned definitions deployed by automation. | Review changes, test generated policies, and detect drift. A single flawed template can replicate an insecure configuration at scale. |
| **Serverless** | The provider abstracts server operation and runs workloads on demand, often in response to events. | The organization still controls application logic, dependencies, event permissions, and data. Review function roles and logging. |
| **Microservices** | Separate small services expose defined interfaces and can be deployed independently. | Individual services can scale and fail separately, while service identities, dependencies, and service-to-service traffic multiply. |
| **Centralized and decentralized** | Centralized control concentrates decisions or services. Decentralized designs place more responsibility in separate nodes or teams. | Common policy is easier to enforce centrally. Distributed teams can retain local capability but need coordination and consistent safeguards. |
| **Containerization** | Bundles the application and its dependencies while generally sharing the host kernel. | Inspect images, restrict container privileges, and protect the host. A kernel weakness can threaten multiple containers. |
| **Virtualization** | A hypervisor runs VMs, each with a guest OS and virtual hardware. | Guest OSs need separate maintenance in addition to hypervisor patching. Shared host resources and management interfaces still require protection. |
| **High availability (HA)** | Keeps services running through component failures using redundancy, health checks, and failover. | Validate state, capacity, and independence of components. Two nodes that share the same failed dependency may stop together. |

#### Network and specialized-system models

- **Physical isolation** separates equipment or networks by infrastructure. A strict **air gap** provides no direct network path to another environment. Approved media transfers and maintenance workflows still need controls. **Logical segmentation** restricts communication on shared equipment using mechanisms such as virtual local area networks (VLANs), routing controls, and firewalls. The decisive question is which communication paths policy and enforcement actually permit.
- **Software-defined networking (SDN)** separates network control from forwarding and uses programmable policies to configure traffic handling. Protect the controller and its administrative interfaces because changes can affect many devices.
- **Internet of Things (IoT)** devices sense or act in the physical environment and may rely on a vendor cloud or lightweight firmware. Inventory devices, isolate unnecessary traffic, and plan for limited update support.
- **Industrial control systems (ICS)** operate physical processes. **Supervisory control and data acquisition (SCADA)** provides supervisory visibility and control over equipment which may be geographically distributed. Availability, safe operation, planned downtime, and tested changes often dominate patching decisions.
- An **embedded system** performs dedicated functions within a device, such as a badge reader or controller. A **real-time operating system (RTOS)** schedules work to meet defined deadlines. A system can respond quickly on average and still be unsuitable if it misses a safety-critical deadline.

#### Design considerations

| Consideration | Question to ask |
| --- | --- |
| **Availability and resilience** | What must remain reachable, and how will it absorb faults and return to operation? Availability focuses on service access. Resilience includes adaptation and recovery. |
| **Cost** | What are the expected capital, recurring, staffing, and recovery costs? Include data transfer and redundancy. |
| **Responsiveness** | Are latency and jitter acceptable when users or controllers depend on a remote service? |
| **Scalability and compute** | Can processing, memory, and network capacity grow with demand or continue under failover? A platform's ability to scale still depends on quotas and architecture. |
| **Ease of deployment** | Can a tested configuration be rolled out repeatably within operational constraints? |
| **Risk transference** | Which operational or financial consequences can a provider or insurer take on under contract, and which obligations remain with the organization? |
| **Ease of recovery** | How quickly can staff restore functionality, keys, configurations, and dependencies in the right order? |
| **Patch availability and inability to patch** | Is an update available, supported, and safe to deploy? If a critical controller cannot be patched during normal operations, restrict access, monitor traffic, and plan a tested replacement or maintenance window. |
| **Power** | Which workloads need battery or generator power, and which recover safely after loss? |

### 3.2 Infrastructure placement and secure access

#### Placement, failure behavior, and device roles

Begin with a traffic path and its trust boundaries. Choose **device placement** so enforcement sees the path it protects. Use **security zones** to group resources with similar trust and requirements, and use explicit **connectivity** rules for required flows. Verify the **attack surface** by checking what becomes reachable from users, the internet, partners, and management networks. A publicly reachable reverse proxy belongs in a separate zone with narrowly allowed connections to the application, and the database should accept only its required application traffic.

| Design choice | Behavior and selection |
| --- | --- |
| **Fail-open** | Allows traffic or access to continue when a control fails. This may preserve a critical function while temporarily reducing inspection or enforcement. |
| **Fail-closed** | Denies traffic or access when a control fails. This preserves the access boundary but can interrupt service. Evaluate safety and business requirements before selecting the behavior. |
| **Active and passive** | Active devices probe, block, or otherwise act on activity. Passive devices observe and report, minimizing interference with the observed path. |
| **Inline and tap/monitor** | An inline device sits in the forwarding path and may enforce decisions immediately. A network tap or mirror provides a copy to a monitor, so its availability is separate from forwarding. |
| **Jump server** | Provides a controlled intermediate host to administer protected systems. Concentrate approved access, MFA, and session logging there and block routine direct administrative access. |
| **Proxy server** | Intermediates a connection. A forward proxy manages client egress, and a reverse proxy receives requests on behalf of backend services. Review whether it terminates encryption and what trust it needs. |
| **Intrusion detection system (IDS)** | Looks for suspicious patterns and typically alerts from a monitoring position. Good for visibility when blocking could create unacceptable disruption. |
| **Intrusion prevention system (IPS)** | Can block matching malicious traffic, typically inline for network prevention. Use tested policy and plan for false positives or appliance failures. |
| **Load balancer** | Distributes traffic and can remove unhealthy backends. Use health checks that test meaningful application readiness. |
| **Sensors** | Observe traffic or other activity and supply telemetry. Place them where they see the relevant paths and account for encryption and visibility gaps. |

At the access edge, **port security** constrains which devices can use a switch interface. Some implementations restrict learned Media Access Control (MAC) addresses. **Institute of Electrical and Electronics Engineers (IEEE) 802.1X** authenticates a device or user before allowing network access. **Extensible Authentication Protocol (EAP)** provides a framework for methods such as certificate-based authentication. The client exchanges EAP messages with the switch or access point, which commonly relays them to a central server. The access device enforces the resulting decision. For example, a managed laptop that passes certificate-based authentication can join the employee network. An unapproved device can be denied access or directed to a restricted network, depending on policy.

#### Firewall selection

| Firewall type | What it evaluates | Where it fits |
| --- | --- | --- |
| **Layer 4 firewall** | Uses transport and network fields such as addresses, ports, protocol, and optionally connection state. | Separates approved services and network paths by connection rules. |
| **Layer 7 firewall capabilities** | Interpret application protocols or request properties. | Apply policies based on application identity or request properties, even when multiple applications share a port. Visibility depends on finding or decrypting the relevant application traffic. |
| **Web application firewall (WAF)** | Inspects web requests and responses against application-specific policies. | Protects a public web app from suspicious web traffic while developers fix the underlying flaws. |
| **Next-generation firewall (NGFW)** | Combines stateful traffic control with capabilities such as application identification, identity-aware policy, and integrated prevention. | Enforces broad zone or egress policies when traffic needs more context than port numbers provide. |
| **Unified threat management (UTM)** | Packages multiple functions such as firewalling, filtering, and intrusion prevention into one managed system. | Simplifies deployment where consolidated management fits capacity and resilience requirements. Products can overlap with NGFWs. |

#### Remote communications and control selection

- A **virtual private network (VPN)** creates a protected logical connection over a shared network. **Remote access** connects a person or device to approved resources, while a site-to-site VPN connects networks. Evaluate device posture, MFA, routing scope, session logging, and which resources require access.
- **Tunneling** carries one traffic flow inside another. **TLS**-based remote access can protect application sessions or provide a broader tunnel depending on the product. **Internet Protocol Security (IPsec)** protects Internet Protocol (IP) traffic and is common in network-to-network and remote-access designs. A tunnel requires configured authentication and encryption to deliver those security properties.
- **Software-defined wide area networking (SD-WAN)** centrally manages network links and can steer branch traffic according to policy, performance, or application. **Secure access service edge (SASE)** delivers networking and security functions together through a service architecture, often with cloud-delivered access and inspection. A project that needs path selection has a different requirement from one that also needs consistent distributed access policy for remote users.

Select controls by mapping required connectivity, threat, and acceptable failure behavior. For a public ordering site, a WAF can inspect web requests, a zone boundary can limit backend reachability, and a passive sensor can monitor selected traffic without introducing another forwarding dependency. Validate attack surface reduction and normal application availability together.

Related reference: [Ports & Protocols](../../../reference/ports-and-protocols.md).

### 3.3 Classifying and protecting data

#### Data types and classifications

**Data type** describes the nature of information or the obligations attached to it. **Data classification** maps information to handling and protection rules. One payroll record can be financial and regulated, classified restricted, and marked critical for payroll processing.

| Type | What matters |
| --- | --- |
| **Regulated** | Laws, regulations, or an applicable contractual standard impose handling requirements on certain information. Identify the requirement before assigning controls. |
| **Trade secret** | Confidential business knowledge derives value from secrecy, so limit disclosure and maintain records of authorized access. |
| **Intellectual property** | Creations or rights such as software, patent materials, and copyrighted work may have licensing or access constraints. Some are public and still legally protected. |
| **Legal information** | Contracts, investigation records, or litigation materials may carry confidentiality, retention, or preservation requirements. |
| **Financial information** | Transactions, budgets, and reports need integrity and authorized handling. Some published reports are public. |
| **Human-readable and non-human-readable** | Text or reports can be read directly. Binary or encoded records need software or decoding to interpret. Encoding alone offers no confidentiality. |

| Classification | Example handling intent |
| --- | --- |
| **Public** | Approved for public disclosure, with publication and integrity controls as needed. |
| **Sensitive** | Disclosure, alteration, or loss would cause harm and warrants controlled handling. |
| **Confidential** | Shared only with authorized people or systems, such as unpublished financial results. |
| **Restricted** | Narrowly assigned to specifically approved people or workflows, often with the highest handling controls under an organization's policy. |
| **Private** | Personal or otherwise nonpublic information subject to controlled use and access. |
| **Critical** | Necessary to sustain essential operations or important objectives. Prioritize integrity, availability, and recovery even where disclosure is permitted. |

Labels and their ordering depend on policy. Apply the organization's actual handling rules for transmission, copying, storage, access, and deletion.

#### States, location, and control choices

| Data state | Example | Fitting protection |
| --- | --- | --- |
| **At rest** | Stored database, device file, or backup. | Encrypt storage and restrict key and file permissions. |
| **In transit** | A request moving between client, proxy, and server. | Encrypt and authenticate each required connection, including internal hops where warranted. |
| **In use** | A process holds the record in memory to calculate a result. | Restrict process access, reduce exposure in memory and logs, or use protected execution when the design requires it. |

**Data sovereignty** concerns which legal jurisdictions govern storage, processing, and access. **Geolocation** describes where a device, user, or resource is physically or logically located. **Geographic restrictions** are technical or operational rules that constrain access or placement by location, such as limiting storage and backups to approved regions. An IP-derived location is useful context and can be inaccurate. Review replicas, backups, and third-party access when evaluating location requirements.

| Protection | Why select it |
| --- | --- |
| **Encryption** | Keeps the original data confidential for authorized decryption. Protect the keys and account for where plaintext must exist. |
| **Hashing** | Supports integrity comparisons against a trusted digest or specialized password verification with a suitable password-hashing function. |
| **Masking** | Limits what a viewer or nonproduction dataset can reveal. |
| **Tokenization** | Keeps original values out of routine workflows using controlled substitutes. |
| **Obfuscation** | Makes a representation harder to interpret, with confidentiality depending on other protections for sensitive data. |
| **Segmentation** | Restricts which networks or workloads can directly reach data stores. |
| **Permission restrictions** | Limit what authorized identities can read, modify, export, or administer after connection. |

### 3.4 Availability, resilience, and recovery

#### Keeping services available

**Load balancing** distributes work among available instances. **Clustering** coordinates multiple nodes as one service and may manage state or failover. A load balancer can redirect traffic when a web instance fails, while a database cluster may elect a replacement primary. Verify that enough capacity remains and that shared dependencies, quorum, and state are ready. **Redundancy** provides additional components. **Disaster recovery (DR)** restores systems and data following a major disruption. **Continuity of operations** keeps essential functions running during disruption, possibly through manual work, secondary staff, or alternate facilities while IT restores services.

| Recovery site | Readiness | Tradeoff |
| --- | --- | --- |
| **Hot** | Equipped and ready, often with continuously replicated data and rapid service activation. | Fast recovery typically requires higher cost and ongoing synchronization. |
| **Warm** | Partially equipped or preconfigured, with some data or systems needing activation. | Balances standing cost and restoration time. |
| **Cold** | Space and basic facilities are available, while equipment and data require setup or delivery. | Lower recurring cost usually comes with the longest recovery. |

**Geographic dispersion** separates recovery sites or services across locations that are unlikely to share the same hazard. **Platform diversity** reduces dependence on a common platform failure or vulnerability and adds maintenance complexity. **Multi-cloud** can reduce dependence on a single provider when workloads and data are portable, dependencies are independent, and failover is tested. **Capacity planning** checks that enough **people** are trained and available, enough **technology** can carry the failover load, and **infrastructure** such as bandwidth, power, and facilities can support both recovery and peak operations.

#### Testing and recoverable copies

| Test | How it works |
| --- | --- |
| **Tabletop exercise** | Staff talk through decisions, escalation, and responsibilities in a scenario without moving production traffic. |
| **Failover test** | Moves service to a standby system and measures whether the workflow and dependencies function, including return to normal operation. |
| **Simulation** | Exercises procedures or systems under modeled failure conditions to observe actions and timing. |
| **Parallel processing** | Runs the alternate workflow alongside normal processing and compares outputs before relying on it. |

| Backup or recovery decision | What to verify |
| --- | --- |
| **Onsite and offsite backups** | An onsite copy can restore quickly after a local device failure. An offsite copy protects against facility-wide loss. Isolate or make a copy immutable to resist compromise of production credentials. |
| **Backup frequency** | Align recovery points to tolerable data loss and verify jobs finish. An hourly schedule can only meet an hourly loss target if usable copies and supporting logs are available. |
| **Backup encryption** | Protect backups in storage and transit and test access to keys during recovery. |
| **Snapshots** | Capture storage or VM state at a point in time. A snapshot that shares the production storage failure domain needs independent protection. |
| **Recovery** | Restore data and dependencies, verify integrity and service behavior, and measure time and data loss from the selected restore point. |
| **Replication** | Copies changes to another system. Synchronous or asynchronous design affects loss and latency. Replication can propagate deletion or corruption, so preserve historical copies. |
| **Journaling** | Records ordered operations that can support transaction recovery or point-in-time restoration when combined with a usable base and retained logs. |

An **uninterruptible power supply (UPS)** provides immediate short-term power for continuity or orderly shutdown. A **generator** can sustain a longer outage after startup and transfer, subject to fuel and maintenance. Test the transition and size both against the load they will carry.

## 4.0 Security Operations

### 4.1 Securing computing resources

#### Baselines and hardening targets

A **secure baseline** defines how a class of systems should be configured. **Establish** it using requirements, benchmarks, and compatibility tests. **Deploy** via managed images, policy, or automated configuration and verify the result. **Maintain** it by checking drift, reviewing exceptions, and retesting after changes. For example, after deploying a workstation baseline, a configuration scan and test sign-in can verify that local administrative access was reduced without breaking recovery access.

| Hardening target | Controls to verify |
| --- | --- |
| **Mobile devices** | Enforce screen lock, supported OS versions, storage protection, and approved apps. Use managed work data where the ownership model requires it. |
| **Workstations** | Update software, limit local administration, enable storage encryption and endpoint protection, and remove unnecessary startup items. |
| **Switches** | Disable unused interfaces, authenticate access ports where supported, limit management paths, and use controlled configuration backups. |
| **Routers** | Restrict management services, secure administrative access, and allow only intended routing relationships and transit traffic. |
| **Cloud infrastructure** | Review effective roles, public reachability, storage access, and default logging. Validate access from allowed and disallowed identities. |
| **Servers** | Remove unneeded services, patch, separate service identities, and restrict administrative and application ports. |
| **ICS and SCADA** | Segment control networks, tightly control remote access, and coordinate configuration changes and updates with process and safety owners. |
| **Embedded systems** | Inventory firmware and replace default credentials where supported. Disable or restrict maintenance interfaces. |
| **RTOS** | Use platform-supported controls and verify logging or security changes preserve required response deadlines. |
| **IoT devices** | Inventory expected destinations, restrict communication, and isolate unsupported devices pending an approved replacement or exception. |

#### Wireless and mobile deployment

A wireless **site survey** measures coverage, interference, and capacity at the installation site. A **heat map** shows where signal or other measured conditions are strong or weak. Compare planned and measured results and identify excessive coverage outside controlled areas, trouble spots, and roaming needs.

| Mobile model | Ownership and control |
| --- | --- |
| **Bring your own device (BYOD)** | Staff supply personal devices. Use work containers or selective controls and define what information administrators may collect or remove. |
| **Corporate-owned, personally enabled (COPE)** | The organization owns and manages the device while allowing defined personal use. Separate corporate and personal data where supported. |
| **Choose your own device (CYOD)** | The user chooses from an approved set. The organization's program determines ownership, provisioning, and support responsibilities. |

**Mobile device management (MDM)** enrolls devices, applies policies, pushes profiles or apps, and can remotely lock or wipe the device or work data according to platform and ownership rules. **Cellular** uses a carrier network and can provide independent connectivity during a local outage. **Wi-Fi** attaches to a local network and uses its authentication and encryption policy. **Bluetooth** supports nearby devices and requires attention to pairing and approved peripherals.

**Wi-Fi Protected Access 3 (WPA3)** protects wireless links. WPA3-Personal uses **Simultaneous Authentication of Equals (SAE)** for password-based authentication, while WPA3-Enterprise uses 802.1X and an EAP method. **Remote Authentication Dial-In User Service (RADIUS)** commonly supports centralized AAA. The access point or controller relays authentication information to the RADIUS server, which returns the decision and applicable policy. **Authentication protocols** establish identity or possession of a credential. **Cryptographic protocols and algorithms** establish and protect the session, including key establishment and link encryption. A valid Wi-Fi password or successful EAP exchange answers who can join. Encryption protects what is transmitted.

#### Application protections

- **Input validation** checks accepted format, type, length, and business rules on a trusted side of the application. Keep unsafe interpretation out of downstream systems with controls such as parameterized queries and safe output handling.
- **Secure cookies** use attributes such as Secure for encrypted transport, HttpOnly to restrict script access, and SameSite to limit use in selected cross-site requests. Set session lifetime and scope as well.
- **Static code analysis** inspects source or compiled artifacts without running the program, helping catch patterns such as unsafe input handling before deployment. Review findings in context.
- **Code signing** binds a release artifact to a signing identity and detects alterations. Verify the signer, chain, and artifact, and protect the signing service against unauthorized releases.
- **Sandboxing** limits a process's file, network, memory, or privilege access so suspicious behavior can be contained or observed. Treat the isolation facility itself as part of the security boundary.
- **Monitoring** tracks expected use and changes after deployment. For a new release, compare errors, sign-in events, outbound destinations, and integrity alerts with the known baseline.

### 4.2 Asset ownership and life cycle

| Stage | Security work and evidence |
| --- | --- |
| **Acquisition and procurement** | Assess supplier, support dates, licensing, update process, management capability, and data handling before purchase. Record approvals and acceptance checks. |
| **Assignment and accounting** | Assign an accountable owner, physical or logical custodian, and user or business purpose. Classify the data or asset so handling follows policy. |
| **Monitoring and asset tracking** | Maintain an **inventory** with identifiers, locations, versions, and ownership. **Enumeration** discovers or lists currently observable assets and services. Reconcile discoveries with the inventory to find missing or unauthorized items. |
| **Disposal and decommissioning** | Revoke accounts, secrets, licenses, and network access. **Sanitization** renders data recovery infeasible to the required level through a method suitable for the media. **Destruction** is a sanitization method that physically renders the media unusable when required. Record treatment, custody, and **certification** of completion. |

**Data retention** specifies which records must be kept, for how long, and how to dispose of them after that period. Before retiring a storage device or subscription, verify preservation obligations, migrate retained records, then dispose of the asset. A sanitization certificate can document the method, operator, devices, and verification outcome.

### 4.3 Vulnerability management and remediation

#### Finding weaknesses

| Method | What it reveals |
| --- | --- |
| **Vulnerability scanning** | Checks inventories, configuration evidence, and known weakness signatures. Credentialed checks can inspect local patch or setting evidence, while external scans show visible exposure. |
| **Static and dynamic application analysis** | Static analysis examines an artifact without running it. Dynamic analysis observes a running application and its responses. Each finds problems the other can miss. |
| **Package monitoring** | Tracks dependencies and flags versions with reported issues or unsupported status. Match package records to deployed versions before setting priority. |
| **Threat feeds** | Provide indicators or intelligence. **Open-source intelligence (OSINT)** uses public content. **Proprietary or third-party** sources offer provider-collected context. An **information-sharing organization** aggregates peer observations across a sector. **Dark web** reporting can provide leads about exposed data or stolen access that require corroboration. |
| **Penetration testing** | An authorized, scoped assessment validates whether weaknesses have meaningful security impact. A scan offers broader coverage and often more uncertain findings. See [5.5](#55-audits-attestation-and-security-assessments). |
| **Responsible disclosure and bug bounty** | A disclosure program provides an authorized way to report issues and coordinate handling. A bug bounty may pay qualifying rewards under published scope and rules. |
| **System or process audit** | Checks design and operation against requirements, such as whether approved changes appeared consistently in production records. |

#### Confirming and prioritizing findings

| Concept | How to use it |
| --- | --- |
| **True positive and false positive** | A true positive correctly flags a real weakness. A false positive reports one that is absent, such as a version assumption overlooking a backported fix. Confirm with authoritative patch and configuration evidence. |
| **False negative** | A weakness is present but missed. Incomplete credentials, stale checks, or an unscanned asset can leave a blind spot. Review coverage and scan quality. |
| **Common Vulnerabilities and Exposures (CVE)** | A record and identifier for a publicly disclosed vulnerability. CompTIA's objective uses the label “Common Vulnerability Enumeration.” Use the identifier to correlate advisories, affected versions, and scanner findings. |
| **Common Vulnerability Scoring System (CVSS)** | Describes technical severity through a score and vector. Use environmental and threat information where available, alongside business risk and actual exposure. |
| **Vulnerability classification** | Groups findings by weakness, affected layer, or remediation path. Several alerts may represent the same underlying configuration issue. |
| **Exposure factor** | In quantitative loss calculations, the estimated fraction of asset value lost in one event. In remediation decisions, also evaluate how much of the affected asset or functionality is actually exposed. |
| **Environmental variables** | Reachability, required privileges, asset role, compensating controls, and the organization's deployment influence likelihood and impact. |
| **Industry and organizational impact** | An outage on a patient scheduling system or industrial controller can outweigh a higher-scored issue on a disconnected training system. Account for regulation, safety, service dependency, and loss. |
| **Risk tolerance and prioritization** | Use defined tolerances, active exploitation evidence, exposure, business impact, and remediation deadlines to order work. Assign each approved action an owner and due date. |

**Example finding.** A scan reports a vulnerable library on an internet-facing portal. Verify the installed package and vendor fix status, confirm where the library is used, and compare external reachability with the expected architecture. If the finding is confirmed and exposure is material, prioritize patching or restrict access until the fix is in place. Preserve the evidence that supports the decision.

#### Response, validation, and reporting

**Patching** corrects known defects. **Segmentation** reduces reachability when an immediate fix is impractical. A **compensating control** can reduce risk while a required change is pending, for example through a narrowly restricted gateway. **Insurance** transfers specified financial loss under the policy terms and leaves the technical weakness in place. A documented **exception** approves a planned deviation under stated conditions, often with an expiry. An **exemption** removes an applicable requirement for a defined case under policy. For both, record the reason, owner, approval, compensating controls, and review date.

**Rescanning** checks whether the scanner still finds the issue. An **audit** evaluates evidence against requirements. **Verification** separately confirms the fix or interim control, for example by checking the deployed version and testing access from a disallowed zone. **Reporting** tracks verified closures, remaining exposure, exception expirations, and deadlines. Use trends to identify places where patching or inventory repeatedly falls behind.

### 4.4 Monitoring, alerting, and response

#### What to observe and how to act

Monitor **systems** for process starts, account changes, resource use, and patch status. Monitor **applications** for login and transaction behavior, errors, and unexpected data access. Monitor **infrastructure** for traffic flows, device health, and configuration changes. Sync clocks and attach stable host, user, and application identifiers so events can be correlated.

**Log aggregation** collects events in a common destination and can normalize fields. **Alerting** flags a matching rule or abnormal trend for action. **Scanning** periodically or continuously inspects systems and configurations. **Reporting** summarizes findings and trends for operators or managers. **Archiving** retains historical data under access, retention, and integrity rules. When an alert fires, validate against other evidence, contain or **quarantine** affected resources if warranted, remediate the cause, and validate that services are safe to restore. **Alert tuning** narrows false positives through context and checks that meaningful detections still work.

| Monitoring tool or method | What it contributes |
| --- | --- |
| **Security Content Automation Protocol (SCAP)** | A suite of specifications for expressing and exchanging machine-readable configuration, vulnerability, and assessment data. |
| **Benchmarks** | Recommended settings or test criteria for a technology. Tailor and approve the settings before enforcing them on production systems. |
| **Agents and agentless monitoring** | An agent runs on the system and can collect detailed local activity. Agentless methods use external protocols or connectors and depend on reachability and delegated permissions. |
| **Security information and event management (SIEM)** | Collects and correlates logs for searches, detections, dashboards, and investigation. It can alert on identity events and endpoint signals tied to the same account. |
| **Antivirus** | Detects, blocks, or quarantines harmful files and behavior. Check action taken and coverage before assuming the host is clean. |
| **Data loss prevention (DLP)** | Detects and enforces rules around sensitive data use or movement based on content, labels, and context. |
| **Simple Network Management Protocol (SNMP) traps** | Network devices send unsolicited event notifications such as a link or fan changing state. A trap indicates what the sender reported, and missed traps can leave gaps. |
| **NetFlow** | Provides flow summaries such as source, destination, ports, and bytes. Use it to detect traffic patterns. Where payload inspection is needed, use an appropriate capture or application log. |
| **Vulnerability scanners** | Identify known exposure and configuration weaknesses. Schedule checks with ownership, coverage, and operational impact in mind. |

**Alert example.** An endpoint alert says an unknown executable was quarantined. Correlate the parent process, execution status, user, and destination with logs. If the file executed before quarantine, examine subsequent activity and validate the host before releasing it. A file removed on arrival and a file stopped after running require different levels of investigation.

### 4.5 Adjusting enterprise defensive controls

#### Traffic and operating system controls

A **firewall rule** combines a match and an action. Review source, destination, direction, **ports and protocols**, connection state if used, and logging. **Access lists** apply ordered permissions or denials on platforms that use first-match evaluation. Confirm precedence and defaults on the actual platform. A **screened subnet**, also called a **demilitarized zone (DMZ)**, separates externally reachable services from internal resources.

| Example rule order | Source | Destination | Protocol and port | Decision |
| --- | --- | --- | --- | --- |
| 10 | Internet | Public web proxy in the screened subnet | Transmission Control Protocol (TCP) 443 | Allow and log |
| 20 | Public web proxy | Application service | TCP 443 | Allow and log |
| 90 | Internet | Internal networks | Any | Deny and log |

In this simplified zone policy, unlisted new flows are denied. Verify permitted access to the proxy, permitted proxy-to-app connections, and failed direct access to the app. A stateful device can permit appropriate return traffic for established connections. Review redundant or shadowed rules before changing order.

**IDS/IPS signatures** match known patterns. **Trends** or anomaly detections compare observed behavior or volume with baseline expectations. A signature update can improve recognition of a known threat, while trend analysis can surface an unusual transfer with no known signature. Validate the action and tune with representative permitted and blocked traffic.

| Capability | Configuration decision |
| --- | --- |
| **Agent-based web filter** | Applies web policy on the device, including outside the corporate network if supported. Protect the agent and verify it receives policy updates. |
| **Centralized proxy** | Applies policy to web traffic routed through a shared intermediary. Verify roaming coverage and TLS visibility requirements. |
| **Uniform Resource Locator (URL) scanning** | Evaluates requested addresses or links. CompTIA lists this as “Universal Resource Locator” scanning. Paths within encrypted sessions may require access through the browser, endpoint, or an appropriately configured proxy. |
| **Content categorization** | Groups sites or requests into classes for policy, such as gambling or file sharing. Test misclassifications and the request process for justified exceptions. |
| **Block rules and reputation** | Block rules deny selected URLs, domains, or categories. Reputation uses history or intelligence to estimate risk. Compare a suspicious rating with other evidence before extending policy. |
| **Group Policy** | Centrally sets supported Windows user and computer options. Check resulting policy and inheritance on representative devices. |
| **Security-Enhanced Linux (SELinux)** | Enforces mandatory policy using labels and rules that restrict process actions in addition to usual permissions. Review policy and denial logs to identify the affected label or rule. |
| **Secure protocols** | Select a protocol that provides the required security, the port used by the authorized service, and the transport method the endpoints support. For example, administrative Secure Shell (SSH) over TCP may replace cleartext Telnet, with keys and limited management reachability. Verify encryption, authentication, and the application bound to the selected port. |
| **DNS filtering** | Refuses or redirects resolution of disallowed domains through controlled resolvers. Enforce resolver use and investigate known sharing or classification errors. |

#### Email, endpoints, and data

| Capability | What it verifies or does |
| --- | --- |
| **Sender Policy Framework (SPF)** | Checks whether the sending server is authorized for the envelope sender domain or relevant mail server identity. Forwarding can affect results. |
| **DomainKeys Identified Mail (DKIM)** | Uses a domain's signature to verify covered message content and headers. Message modifications can invalidate the signature. |
| **Domain-based Message Authentication, Reporting, and Conformance (DMARC)** | Checks alignment of the visible From domain with a passing SPF or DKIM identity. The domain publishes a requested disposition for failures and can receive reports. Verify the business request independently of the authentication result. |
| **Email security gateway** | Applies controls such as attachment inspection, filtering, identity checks, or quarantine before delivery or on egress. Validate handling of legitimate forwarded mail. |
| **File integrity monitoring (FIM)** | Detects changes to monitored digests, permissions, or metadata against a known baseline. If monitoring reports a changed digest for a logging configuration, compare the timestamp, owner, and expected digest with the approved change record. An unmatched change after a new administrative login warrants investigation. |
| **DLP** | Applies content or classification rules to actions such as copying to removable media or uploading to a portal. Verify allowed business workflows and the blocked case. |
| **Network access control (NAC)** | Checks identity and possibly posture before allowing, limiting, or quarantining a network connection. It can place a device in a remediation network when checks fail. |
| **Endpoint detection and response (EDR)** | Records and analyzes endpoint activity with response options such as host isolation. Use it to trace process trees and affected devices. |
| **Extended detection and response (XDR)** | Correlates and responds across multiple security sources such as endpoint, email, identity, and network telemetry. Integration coverage depends on deployment. |
| **User behavior analytics** | Compares identity activity with baselines for that user or peers. Investigate unusual download volume or unusual login context with corroborating evidence. |

### 4.6 Identity and access management

#### Account life cycle and trust

**Identity and access management (IAM)** links identities to permissions and their ongoing use. **Identity proofing** establishes a person's claimed real-world identity during enrollment. **Provisioning** creates accounts, credentials, and approved group or role memberships. **Deprovisioning** disables access, revokes active session material and authenticators, and removes entitlements when no longer needed. For a role change, re-evaluate old permissions before granting new ones.

**Permission assignments** determine effective actions. Nested groups, inherited permissions, direct grants, and exceptions can broaden access unexpectedly. **Attestation** is a documented confirmation, such as a manager certifying that listed access remains appropriate. **Interoperability** is the ability for identity systems and applications to exchange usable claims, identifiers, and decisions. Test claim mapping, account linking, and disablement across the identity boundary.

**Federation** establishes trust so an application or organization can accept claims from a trusted identity provider. **Single sign-on (SSO)** lets a user sign in once and access multiple integrated services using that sign-in state. A company can use SSO internally or across federated partners. Use shared sign-in controls carefully because compromise of the central identity can affect multiple services.

| Protocol or framework | Main purpose | Recognition clue |
| --- | --- | --- |
| **Lightweight Directory Access Protocol (LDAP)** | Queries and manages directory objects and can support authentication through a bind. Protect credentials and traffic with an appropriate secure transport configuration. | An app looks up a user's groups in an enterprise directory. |
| **Security Assertion Markup Language (SAML)** | Passes Extensible Markup Language (XML) assertions from an identity provider to a service, commonly for browser SSO. The service validates the signature on the assertion or the enclosing response as required by its profile. | A company sign-in sends an authentication assertion to a partner portal. |
| **OAuth 2.0** | Delegates scoped authorization to a client through access tokens. | An application obtains limited permission to read a calendar through an application programming interface (API). |
| **OpenID Connect (OIDC)** | Adds an identity layer on OAuth 2.0, including an identity token for the application to validate. | An application needs to establish the user's identity as part of signing in through an identity provider. |

If a scheduling app needs calendar access, an OAuth access token can carry that permission. If it also needs to know who signed in, it can validate an OIDC ID token issued for that application. A separate partner portal can use a SAML assertion for the same sign-in purpose.

#### Access decisions and authentication factors

| Access model | Basis for access | Recognition example |
| --- | --- | --- |
| **Mandatory access control (MAC)** | Centrally enforced labels and clearances under mandatory policy. | A document's classification and the reader's clearance are both evaluated. The owner cannot override policy. |
| **Discretionary access control (DAC)** | A resource owner or delegated grantor has discretion to change permissions within policy. | A folder owner grants a colleague read access. |
| **Role-based access control (RBAC)** | Privileges belong to defined job roles. | Every authorized payroll clerk receives the same standard permissions. |
| **Rule-based access control** | System-wide rules decide based on stated conditions. | An administrative interface is reachable only from a management network. |
| **Attribute-based access control (ABAC)** | Policy evaluates subject, resource, action, or environmental attributes. | A claims reviewer may read records assigned to their region from compliant devices. |
| **Time-of-day restrictions** | Policy uses a permitted window or schedule. | A service account can connect only while the scheduled job runs. |
| **Least privilege** | Restricts permission to the minimum actions, resources, and duration required. | An operator receives temporary restart rights on one service without general administration. |

**MFA** combines at least two independent types of evidence. **Something you know** includes a password or personal identification number (PIN). **Something you have** includes a physical **hard token**, a device holding a **soft token**, or a hardware **security key** using challenge-response. **Something you are** includes **biometrics** such as a fingerprint. CompTIA also lists **somewhere you are**, a location signal that systems can employ for contextual policy. Because location is uncertain and can be shared or imitated, pair it with independently verified authenticators. Two passwords are both knowledge factors.

A hardware key that binds authentication to the legitimate service origin resists common credential phishing. One-time codes can still be disclosed or relayed. A biometric match can verify the user locally and unlock access to a cryptographic authenticator. The implementation determines what independent factors are actually verified.

#### Passwords and privileged access

**Length** and uniqueness help resist guessing and reuse. **Complexity** can widen the possible character set, but predictable composition or mandatory substitutions are weak signals. Screen commonly used or exposed passwords, allow long passphrases, and prevent **reuse** across systems. **Password age** measures elapsed time since a change, and an **expiration** policy forces a change at a defined time. Follow applicable policy and favor evidence-driven resets for ordinary human passwords when rules permit, including when compromise is suspected. **Password managers** generate and store unique credentials in a protected vault. **Passwordless** methods use other proofs, such as device-bound cryptographic credentials, and still need secure enrollment and recovery.

**Privileged access management (PAM)** governs elevated accounts and sessions. **Just-in-time (JIT) permissions** activate a role for a specific approved period. **Password vaulting** stores and controls checkout or rotation of privileged secrets. **Ephemeral credentials** expire quickly, such as a short-lived token or certificate issued for an approved task. Access time and credential lifetime are separate controls. Audit approvals and activity, then remove the elevated grant after use.

### 4.7 Automation and orchestration

**Automation** executes a defined task with minimal manual effort. **Orchestration** coordinates multiple automated and manual steps across systems. A single script that disables an account is automation. A reviewed workflow that verifies the alert, opens an incident ticket, asks for approval, disables access, and records evidence is orchestration.

| Use case | Example and safeguard |
| --- | --- |
| **User provisioning** | Create access from approved role data, and verify that retries preserve the intended permission set. |
| **Resource provisioning** | Deploy infrastructure from versioned templates and verify required logging and private-by-default settings. |
| **Guardrails** | Reject or flag proposed configurations that violate requirements such as publicly writable storage. Manage and review exceptions. |
| **Security groups** | Generate network permissions from approved service dependencies. Test least privilege and preview the impact of changes. |
| **Ticket creation and escalation** | Open a single tracked ticket from linked alerts and route it based on severity and ownership. Record the underlying evidence. |
| **Enabling and disabling services or access** | Quarantine an endpoint or limit an account using a preapproved workflow. Require appropriate review for high-impact scope and record recovery steps. |
| **Continuous integration and testing** | Run analysis and policy checks as changes are proposed or merged. Block deployment for defined failures and make the evidence reviewable. |
| **Integrations and APIs** | Use authenticated interfaces to pass identifiers and actions among systems. Scope service credentials, handle errors and retries, and audit real changes. |

**Security orchestration, automation, and response (SOAR)** coordinates playbooks and integrates responses across tools. A SIEM may correlate a suspicious sign-in, and a SOAR workflow may enrich the event, create a ticket, and ask an analyst to approve session revocation.

Automation saves **time** and improves **efficiency** and **reaction time** by repeating checks and gathering context quickly. It enforces **baselines** and **standard infrastructure configurations** as deployments grow, helping teams **scale securely**. Automating repetitive steps allows the same staff to handle more cases as a **workforce multiplier** and can support **employee retention** by reducing repetitive work. Balance the benefits against **complexity**, **cost**, and **technical debt** from outdated workflows and brittle assumptions. A central orchestrator can become a **single point of failure**, and **ongoing supportability** requires owners, monitoring, documentation, testing, a way to pause actions, and a fallback process.

### 4.8 Incident response and digital forensics

#### Responding to an incident

| Activity | Decision or outcome |
| --- | --- |
| **Preparation** | Set roles, playbooks, communication paths, access, logging, and evidence procedures. Train and exercise the people who will use them. |
| **Detection** | Identify a potential incident from alerts, reports, or monitoring. Record source, timestamps, and initial observations. |
| **Analysis** | Validate evidence, determine scope and affected services, and decide severity and next action. Compare alternative explanations. |
| **Containment** | Restrict spread or access, such as isolating affected hosts or revoking sessions. Balance urgency, evidence preservation, and operational impact. |
| **Eradication** | Remove malicious components and persistence, eliminate the exploited weakness, and rotate affected secrets. Rebuild when trust cannot be verified. |
| **Recovery** | Restore from trusted sources, validate normal and security behavior, and monitor for recurrence. Define criteria for returning to service. |
| **Lessons learned** | Document root causes, response gaps, and improvements with owners and deadlines. Track that corrective actions are validated. |

**Training** prepares specific roles to recognize incidents and execute procedures. **Tabletop testing** walks through decisions and handoffs, while a **simulation** tests how people, tools, and procedures react to modeled events. **Root cause analysis** seeks the underlying conditions that allowed the incident, such as an approval process that routinely bypassed patching. **Threat hunting** proactively looks for credible hypotheses or behaviors across data even without an alert. It seeks evidence and can produce better detections or scoped investigations.

If an endpoint shows rapid unexpected file changes, isolate it from shared storage when evidence suggests active spread. Preserve available logs and the current system state according to incident procedures. Validate the cause and backups before recovery, then monitor for the same activity on other endpoints.

#### Preserving and explaining digital evidence

| Forensic activity | Purpose |
| --- | --- |
| **Legal hold** | Directs preservation of potentially relevant information and suspends normal disposal for data in scope. Coordinate with legal or policy owners on scope and release. |
| **Chain of custody** | Records who handled evidence, when it moved, and how it was protected. A hash helps demonstrate integrity but cannot document possession or transfers by itself. |
| **Acquisition** | Collects evidence such as storage images, cloud exports, or volatile memory when authorized. Record methods, scope, dates, and known collection limitations. |
| **Preservation** | Maintains originals, metadata, and integrity under controlled access. Work from verified copies when feasible. |
| **Reporting** | Explains findings, methods, evidence, and uncertainty so another reader can distinguish observation from inference. |
| **Electronic discovery (e-discovery)** | Identifies, preserves, collects, reviews, and produces relevant electronic information for a legal or regulatory process. Relevance and scope drive collection and review. |

### 4.9 Logs and evidence in investigations

| Source | Evidence it can provide | Limits or checks |
| --- | --- | --- |
| **Firewall logs** | Source and destination, ports, rule and decision, and possibly byte or session counts. | A permitted flow establishes reachability under a rule. Correlate with application or identity evidence for success or user actions. |
| **Application logs** | Login or business actions, errors, user or session IDs, and transaction results. | Request IDs link events across services. Application logs may omit network paths or endpoint behavior. |
| **Endpoint logs** | Process relationships, file changes, protection actions, and device activity. | Confirm agent coverage and whether data arrived before isolation or device failure. |
| **OS-specific security logs** | Authentication, privilege use, account changes, and audit events under platform policy. | A logon's meaning depends on event type, host role, and audit settings. |
| **IPS and IDS logs** | Detection rule, direction, confidence, and action such as alert or drop. | Verify whether the packet was blocked and whether other attempts reached the host. |
| **Network logs** | DNS, address assignment, switch activity, and flow metadata that link devices and connections over time. | Address reassignment, translation, and tunnels require context when attributing traffic. |
| **Metadata** | Context about records or activity, such as timestamps, size, sender fields, IP addresses, content type, or request IDs. | Determine how each field was generated and whether it could be inaccurate or modified. |
| **Vulnerability scans** | Known conditions that made exposure possible at scan time. | Confirm affected version, timing, and reachability, then corroborate with event data to assess exploitation. |
| **Automated reports** | Filtered or aggregated evidence for a period. | Know the report's time zone, filters, and included systems before using it to bound an incident. |
| **Dashboards** | Trends and pivots for quick triage across alerts and data sources. | Drill down to original events and check collection delays or gaps. |
| **Packet captures** | Headers, session timing, and available payloads at one point in the network. | Encryption, capture placement, truncated packets, or drops can limit conclusions. |

#### Correlating a short investigation

The following simplified records use Coordinated Universal Time (UTC). The authentication and export records come from the same service. Session ID `83a` links those two records. Request ID `R-417` can help trace that export through other application logs. The firewall's device field represents a hostname added during log enrichment from contemporaneous device and address records.

```
14:02:11Z auth      user=lee device=FIN-27 result=denied reason=invalid_password
14:04:33Z auth      user=lee device=FIN-27 result=allowed session=83a
14:05:17Z app       user=lee session=83a action=report_export request=R-417 result=ok
14:05:19Z endpoint  device=FIN-27 event=protected_file_written action=observed
14:05:25Z firewall  device=FIN-27 dst=203.0.113.18 dst_port=443 action=denied
```

The records show a successful sign-in, an export, a file write, and a separately denied outbound connection. Check whether the export was authorized, whether the endpoint write matches the exported file, and whether any other connections carried that data. The failed sign-in could be a typing mistake, and a denied connection establishes a block for that recorded flow. Look for additional evidence before attributing the events to one incident. Correlate identity, device, and network evidence and retain original timestamps. For a missing collector interval, check whether the original logs are still available on the source.

Related practice: [Wireshark Packet Analysis Lab](../../../labs/networking/wireshark/README.md).

## 5.0 Security Program Management and Oversight

### 5.1 Security governance and accountability

**Governance** sets direction, assigns oversight and decision rights, and monitors how security supports the organization's objectives.

| Document | What it provides | Example |
| --- | --- | --- |
| **Policy** | Management-approved intent and mandatory expectations. | Information security policy requires protection of restricted records and names accountable owners. |
| **Standard** | A specific, measurable requirement that supports policy. | The encryption standard specifies approved algorithms, minimum strengths, and key protection. |
| **Procedure** | Repeatable steps for carrying out a task. | The offboarding procedure tells staff how to revoke accounts, sessions, and badges. |
| **Guideline** | Recommended advice that permits professional judgment. | A guideline suggests practical ways to protect work from being viewed in a shared public space. |

#### Applying governance documents

- An **acceptable use policy (AUP)** defines approved use of organizational accounts, services, and equipment. **Information security policies** set broader protection, accountability, and escalation expectations.
- **Business continuity** policies establish how essential work continues through disruption. **Disaster recovery** policies guide restoration of systems and data. **Incident response** policies state who can declare and handle incidents and when to escalate or notify.
- A **software development life cycle (SDLC)** policy embeds security requirements, design review, testing, and release controls from planning through retirement. A **change management policy** sets required authorization and evidence for changes. Its **procedure** specifies who files, tests, approves, executes, and validates the change.
- A **password standard** sets measurable requirements for credential controls. An **access control standard** defines approval, least privilege, and review requirements. **Physical security standards** can specify facility zones and badge controls. **Encryption standards** set applicable use, algorithms, and key handling requirements.
- **Onboarding and offboarding procedures** match access to a person's approved role and revoke it when appropriate. **Playbooks** give teams role-based actions and decisions for repeatable scenarios such as suspected account compromise.
- **External considerations** include regulations, applicable law, and industry commitments. Identify which **local or regional**, **national**, and **global** requirements apply across operations and data jurisdictions. Map them to controls and designated owners.
- **Monitoring and revision** verify compliance, evaluate metrics and exceptions, and update documents after changes in obligations, risk, or system design. Record version, approval, effective date, and communication to affected staff.

#### Governance structures and data roles

| Structure or role | Responsibility |
| --- | --- |
| **Board** | Provides strategic oversight and may approve risk appetite and monitor large exposures. |
| **Committee** | Reviews standards, issues, or exceptions and coordinates decisions across business units and may escalate risks to the board. |
| **Government entity** | Creates or enforces public requirements and may provide sector or agency oversight. Determine its applicable authority. |
| **Centralized governance** | A central group manages organization-wide policy and decisions. It improves consistency and can create decision bottlenecks. |
| **Decentralized governance** | Business units make decisions closer to their operations within assigned authority. A shared minimum standard helps maintain consistency. |
| **System or data owner** | Is accountable for a system or information asset's use, classification, or access decisions as defined by the organization. |
| **Controller** | Determines the purposes and means of processing personal data where the legal role applies. |
| **Processor** | Processes personal data on a controller's behalf under defined instructions and obligations. |
| **Custodian or steward** | A custodian operates technical safeguards and keeps records usable. A steward commonly maintains data definitions, quality, and handling. Exact responsibilities depend on the governance model. |

### 5.2 Risk assessment, treatment, and business impact

#### Identify, assess, and analyze

**Risk identification** records the asset or service, possible threat or event, vulnerabilities, existing safeguards, and the potential business consequence. **Risk assessment** evaluates and prioritizes those scenarios on an agreed basis. An **ad hoc assessment** responds to a change or newly identified issue. A **one-time** assessment covers a particular event or decision, such as an acquisition. A **recurring** assessment repeats on a schedule. **Continuous** assessment refreshes risk using ongoing telemetry and changing conditions.

| Term | How to apply it |
| --- | --- |
| **Qualitative analysis** | Rates likelihood and impact with ordinal categories such as low, medium, and high. Define criteria so different assessors can explain and compare scores. |
| **Quantitative analysis** | Uses numerical estimates such as event frequency and expected financial loss. Record assumptions and ranges because input uncertainty changes the result. |
| **Probability and likelihood** | Probability is a numeric chance over a stated interval or condition. Likelihood can express that chance as a probability or qualitative estimate. Frequency expresses the expected number of events in a period. |
| **Impact** | The consequence when an event occurs, including outage, safety, contractual, financial, privacy, or reputation effects. |
| **Asset value (AV)** | The monetary value assigned to the asset in the scenario. Use a consistent basis, such as replacement cost. |
| **Exposure factor (EF)** | The fraction of asset value lost from a single occurrence. An event expected to destroy a quarter of the asset value has an exposure factor of 25%. |
| **Single loss expectancy (SLE)** | Estimated monetary loss for one event. Multiply AV by EF expressed as a decimal. |
| **Annualized rate of occurrence (ARO)** | Expected events per year. One event every four years on average is 0.25 per year. |
| **Annualized loss expectancy (ALE)** | Estimated annual loss. Multiply SLE by ARO. This is a modeled average over time, with actual yearly losses varying. |

**Worked example.** Equipment valued at $80,000 would lose 25% of its value during a modeled incident. An expected frequency of once in four years yields the following estimates.

- SLE = $80,000 × 0.25 = **$20,000 per event**.
- ARO = 1 ÷ 4 = **0.25 events per year**.
- ALE = $20,000 × 0.25 = **$5,000 per year**.

**Compare a control.** If improved detection and shutdown lower the loss to 10% at the same event frequency, residual SLE is $8,000 and residual ALE is $2,000. Estimated annual loss reduction is $3,000. A $1,200 annual control cost leaves an estimated $1,800 per year before other effects. Document whether the control also changes event frequency and include nonfinancial impacts in the decision.

#### Recording and treating risk

A **risk register** records scenarios, likelihood and impact, existing and planned controls, owners, deadlines, and residual risk. A **risk owner** is accountable for monitoring and deciding or escalating the response. A **key risk indicator (KRI)** tracks a signal related to exposure, such as the number of overdue critical patches on public systems. A **risk threshold** is the defined point that triggers action or escalation. For example, exceeding the patch deadline on any internet-facing system can require escalation.

**Risk appetite** expresses the broad amount and kind of risk leadership is willing to take pursuing objectives. An **expansionary** appetite may take more uncertainty to pursue growth. A **conservative** appetite limits exposure, and a **neutral** appetite balances benefit and downside without a strong general tilt. **Risk tolerance** sets acceptable variation or limits for a specific objective or risk. **Risk reporting** communicates changes in exposure, control status, trend, ownership, and decisions that require attention.

| Strategy | Decision | Example |
| --- | --- | --- |
| **Accept** | Acknowledge the residual risk, obtain appropriate approval, and monitor it. | Accept a short delay in patching a restricted service with documented safeguards. An **exception** approves a departure from a requirement under defined conditions. An **exemption** removes the requirement for a case within policy. Record scope and review. |
| **Avoid** | Stop or decline the activity giving rise to risk. | Retire a public service whose business benefit no longer justifies its exposure. |
| **Transfer** | Shift specified costs or responsibilities under an agreement. | Purchase insurance with defined coverage, exclusions, and deductibles. Track remaining exposure. |
| **Mitigate** | Reduce likelihood or impact with safeguards. | Segment the service, patch affected assets, and verify controls. |

#### Business impact and recovery measures

A **business impact analysis (BIA)** identifies essential functions, supporting dependencies, and how disruption costs change over time. Use it to set recovery priorities and measurable objectives.

| Measure | What it describes | Example |
| --- | --- | --- |
| **Recovery time objective (RTO)** | Target time within which a service should be restored after disruption. | A four-hour RTO after a 10:00 outage means order entry must be back by 14:00. |
| **Recovery point objective (RPO)** | The point to which data must be recovered, often expressed as acceptable data loss measured backward from disruption. | A 30-minute RPO for that 10:00 outage requires a recovery point of 09:30 or later. Restoring at 14:00 using an 08:00 copy meets the RTO and misses the RPO by 90 minutes. |
| **Mean time to repair (MTTR)** | Observed average time to repair across failures. Definitions and measurement windows depend on the organization. | Three repairs lasting one, two, and three hours have a two-hour mean. |
| **Mean time between failures (MTBF)** | Average operating time between failures of a repairable system under defined conditions. | 900 operating hours across three observed failure intervals yields 300 hours on average. |

RTO and RPO are recovery targets. MTTR and MTBF summarize observed service or component behavior. A recovery test can reveal where measured restoration time exceeds the business target.

### 5.3 Third-party and supply chain risk

#### Selection, assessment, and monitoring

**Due diligence** evaluates whether a potential vendor can meet requirements before the organization commits. Review data access, business dependencies, financial and operational viability, incident response, subcontractors, and exit options. A **conflict of interest** can bias evaluation, such as a purchasing reviewer who has a financial stake in a bidder. Disclose it and assign an independent reviewer under policy.

- **Vendor questionnaires** provide a structured way to collect details about controls, data location, continuity, and suppliers. Ask for supporting evidence and scope high-impact claims.
- **Penetration testing** provides scoped evidence about technical exposure. Review scope, date, unresolved findings, and remediation. Require explicit authorization and **rules of engagement** defining when and where work may occur, prohibited actions, communications, and handling of evidence.
- A **right-to-audit clause** reserves the ability to review defined controls or records under agreed conditions. **Internal audit evidence** can show governance and control operation. An **independent assessment** gives an outside view subject to scope, dates, and exceptions.
- **Supply chain analysis** examines subcontractors, software components, physical suppliers, dependencies, and concentration risk. Determine whether a single provider or region supports supposedly independent functions.
- **Vendor monitoring** checks continuing performance, incidents, service metrics, assurance report renewal, changes to subprocessors, and closure of agreed findings. Reassess promptly when services, controls, or ownership change.

| Agreement | What it governs | Recognition clue |
| --- | --- | --- |
| **Service-level agreement (SLA)** | Measurable service performance and remedies or reporting. | The agreement sets uptime, response, or restoration targets. |
| **Memorandum of agreement (MOA)** | Records specific responsibilities or commitments between parties. | Parties assign who runs an exercise, provides resources, and owns each deliverable. |
| **Memorandum of understanding (MOU)** | Records a common intent or framework for cooperation. | Two organizations document a shared approach to incident coordination. |
| **Master service agreement (MSA)** | Establishes recurring commercial and legal terms for services. | Liability, payment, and confidentiality terms apply across multiple engagements. |
| **Work order (WO) and statement of work (SOW)** | A work order authorizes specified work under the governing relationship, and a statement of work describes scope, deliverables, milestones, and acceptance criteria. Usage varies by organization. | A new monitoring deployment has an agreed scope and completion conditions. |
| **Non-disclosure agreement (NDA)** | Restricts disclosure and use of defined confidential information. | A supplier receives sensitive diagrams under handling and disclosure terms. |
| **Business partners agreement (BPA)** | Documents operational responsibilities and expectations for an ongoing partnership. | Partners agree on shared access, incident notification, data use, and ending the relationship. |

The effect of an agreement depends on its terms and applicable law. Review the signed language, especially when an SLA, statement of work, and master terms cover overlapping obligations.

### 5.4 Compliance monitoring and privacy

**Compliance** demonstrates that operations meet applicable requirements with evidence. **Internal reporting** gives management status, gaps, and remediation ownership. **External reporting** provides required information to a regulator, customer, or independent recipient under the relevant scope and deadline. Non-compliance can result in **fines**, **sanctions**, **reputational damage**, **loss of a license**, and **contractual impacts** such as remedies or termination. The requirements and consequences depend on the actual obligation.

| Practice | Evidence it supports |
| --- | --- |
| **Due diligence** | Investigation and verification to understand requirements and risks, such as evaluating a provider before granting access. |
| **Due care** | Reasonable safeguards and ongoing maintenance, such as reviewing access, patching, and addressing known gaps. |
| **Attestation** | A formal assertion by an accountable party that a control or claim meets defined criteria, backed by suitable evidence. |
| **Acknowledgement** | Evidence a person received or accepted a policy or instruction. Further testing can establish whether the control operates. |
| **Internal and external monitoring** | Internal teams track requirements continuously or periodically. Independent or regulatory reviewers can examine evidence externally for their defined scope. |
| **Automation** | Collects configuration or access evidence and flags drift. Review coverage, exceptions, and the accuracy of the check against the requirement. |

#### Privacy roles and handling

A **data subject** is an individual to whom personal information relates. A **controller** determines purposes and means of processing and a **processor** acts on its behalf where those terms apply. An internal **data owner** has organizational accountability for an asset or its use. Privacy rights and responsibilities follow applicable law and purpose, so assess **local or regional**, **national**, and **global** requirements for each operation and transfer.

A **data inventory** maps what personal data exists, where it is kept, its purpose, recipients, and owners. **Retention** defines how long it is needed and when it should be deleted, de-identified, or further preserved. The **right to be forgotten**, or right to erasure where applicable, lets a person request deletion in defined circumstances. A request workflow verifies identity, identifies affected systems and processors, evaluates lawful retention or hold requirements, and documents the outcome.

### 5.5 Audits, attestation, and security assessments

An **audit** evaluates evidence against specified criteria. An **assessment** measures design, performance, or risk against a defined scope. An **attestation** formally communicates a scoped assertion of conformity or control operation. Check the criteria, period, signer, independence, and any exceptions when reading it.

| Review setting | Typical activity |
| --- | --- |
| **Internal compliance review** | Maps requirements to evidence and identifies departures for remediation. |
| **Audit committee** | Oversees assurance, reviews audit findings and remediation, and may report material issues to the board. |
| **Self-assessment** | A control owner evaluates their own controls, often with a checklist and evidence. Independence is limited. |
| **External regulatory review or examination** | An authorized body examines required records, processes, or controls under sector or legal authority. |
| **External assessment** | An outside evaluator measures practices or controls to an agreed scope and states findings or maturity. |
| **Independent third-party audit** | An independent auditor assesses evidence against defined criteria under an engagement. Review period, sampling, scope, and exceptions before relying on results. |

#### Penetration testing and exercise scope

**Penetration testing** is explicitly authorized testing to demonstrate the practical impact of security weaknesses within an agreed scope. **Vulnerability scanning** looks for known conditions broadly and can support coverage checks and remediation validation. Penetration testing yields evidence of consequences and control behavior for selected scenarios. Define rules of engagement, point of contact, stop conditions, and deliverables before testing.

| Exercise dimension | What differs |
| --- | --- |
| **Physical** | Evaluates facilities, access control, and staff procedures within authorized locations and constraints. |
| **Offensive** | An authorized team simulates adversary behavior to measure the exposure and potential business impact of weaknesses. |
| **Defensive** | A team exercises detection, triage, and response to events and documents gaps in telemetry and playbooks. |
| **Integrated** | Testers and defenders coordinate scenarios and use the resulting evidence to improve detections, controls, and response. |
| **Known environment** | Participants receive substantial architecture, access, or configuration information to examine known areas deeply. |
| **Partially known environment** | Participants receive selected information or access, such as a typical user context, for a focused assessment. |
| **Unknown environment** | Participants receive minimal environment details to evaluate what initially exposed surfaces reveal. Scope and authorization are still defined. |
| **Passive reconnaissance** | Reviews existing information without directly interacting with target services. |
| **Active reconnaissance** | Uses authorized direct interaction to learn about the scoped environment. It can generate observable activity and requires clear rules and coordination. |

### 5.6 Security awareness and behavior

#### Recognize, report, and respond

A **phishing campaign** for awareness uses authorized simulations and feedback to help users recognize and report suspicious messages. Teach signs such as unexpected sign-in or payment requests, inconsistent senders, unusual destinations, and urgency that discourages verification. A user should pause, verify through a trusted channel, and report using the approved path. A responder should preserve relevant headers and timestamp, check scope and related user actions, contain confirmed threats, and tell affected users what action to take. Track reporting speed and quality as well as participation.

| Anomalous behavior | What might distinguish it | Appropriate response |
| --- | --- | --- |
| **Risky** | A worker uses a personal storage service for a sensitive customer export to meet a deadline. | Limit exposure and identify an approved workflow that meets the business need. |
| **Unexpected** | An account retrieves far more records than usual or starts signing in from an unfamiliar device. | Establish the job context and compare identity, device, and data access records. |
| **Unintentional** | A sender chooses an incorrect recipient or sends a file with excessive permissions. | Report quickly, remove or restrict access where possible, and improve guidance or defaults. |

#### Build and sustain training

| Topic | Skill to practice |
| --- | --- |
| **Policies and handbooks** | Find acceptable use, information handling, and reporting rules and identify whom to contact. |
| **Situational awareness** | Recognize when a request, physical environment, or workflow puts information at risk and verify before acting. |
| **Insider threat** | Spot behavior that warrants review, protect privacy during reporting, and understand that mistakes or coercion can cause harm. |
| **Password management** | Use unique credentials, approved password managers and MFA, and report unexpected prompts or suspected compromise. |
| **Removable media and cables** | Use approved devices and charging equipment and report found or unknown peripherals. |
| **Social engineering** | Verify identity, authorization, and business context through an independent channel. |
| **Operational security** | Limit unnecessary disclosure of schedules, access details, sensitive materials, or work patterns. |
| **Hybrid and remote work** | Protect screens and calls in shared spaces, use supported access methods, and follow policy for home and travel equipment. |

**Development** starts from role-specific risks, learning outcomes, accessible materials, and expected actions. **Execution** delivers onboarding, exercises, and refreshers at appropriate intervals. **Initial reporting and monitoring** establish a baseline for participation, scenario results, and response times. **Recurring reporting and monitoring** compare trends, track follow-up, and identify gaps after new threats or policy changes. For example, if several employees verify payment changes correctly but report them late, practice the reporting workflow and measure the time to alert the response team in the next exercise.

[Official CompTIA Objectives](https://assets.ctfassets.net/82ripq7fjls2/6TYWUym0Nudqa8nGEnegjG/0f9b974d3b1837fe85ab8e6553f4d623/CompTIA-Security-Plus-SY0-701-Exam-Objectives.pdf) · [Back to Security+](README.md) · [Student Hub](../../../../README.md)
