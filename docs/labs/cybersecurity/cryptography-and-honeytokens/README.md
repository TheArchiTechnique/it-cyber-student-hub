---
description: "Use CyberChef to compare encoding, hashing, salting, and AES encryption, then optionally trigger your own honeytoken."
hub:
  kind: resource
template: article.html
---
# Cryptography and Honeytoken Detection Lab

Use real browser-based security tools to observe how cryptographic operations protect information and how a decoy resource can reveal suspicious access.

| Lab information | Details |
| --- | --- |
| Certification | CompTIA Security+ (SY0-701) |
| Estimated time | 20–25 minutes, including the optional honeytoken exercise |
| Software | Web browser; no installation required |
| Required tool | [CyberChef](https://gchq.github.io/CyberChef/) |
| Optional tool | [Canarytokens](https://canarytokens.org/) and an email account you control |
| Deliverable | Completed observation table and review responses |

## Learning objectives

- Distinguish encoding, hashing, and encryption.
- Observe how a change in input affects a cryptographic digest.
- Explain the purpose of salting and key stretching.
- Encrypt and decrypt data with a symmetric key.
- Recognize how a honeytoken functions as a detective control.

This lab supports cryptographic solutions (Objective 1.4) and, in the optional activity, fundamental security concepts and security controls (Objectives 1.2 and 1.1). Use the [Security+ Objective Breakdown](../../../certifications/comptia/security-plus/objective-breakdown.md) for additional study.

Use only the fictional values provided. Never enter real passwords, private keys, customer data, or confidential information in a public web tool.

## Setup

Open [CyberChef](https://gchq.github.io/CyberChef/) in a browser tab. Locate **Operations**, **Recipe**, **Input**, and **Output**. Search for an operation and drag it into Recipe. With Auto Bake enabled, the output updates when you change the input or recipe; otherwise select **Bake**. Clear the recipe between activities as instructed. Enter sample text without surrounding backticks or trailing spaces or line breaks.

## Part 1: encoding versus encryption

1. Enter `SecurityPlus2026` in Input.
2. Add **To Base64** to Recipe and copy the resulting output.
3. Clear the recipe and replace the input with the encoded output.
4. Add **From Base64** to recover the original text.

**Verify:** The encoded output is `U2VjdXJpdHlQbHVzMjAyNg==`. Decoding returns the original text without a secret key.

**Review:** Does Base64 provide confidentiality? How does it differ from encryption?

## Part 2: hashing and integrity

1. Clear the recipe. Enter `Payment approved for $1000`.
2. Add **SHA2** and select **256** bits. Record the digest.
3. Change the input to `Payment approved for $1001`.
4. Record the new digest and compare both outputs.

**Verify:** Each SHA-256 digest contains 64 hexadecimal characters (256 bits). A one-character input change produces a substantially different digest. A trusted reference digest can help detect unauthorized modification; a hash alone does not authenticate its source.

**Review:** Which part of the CIA triad does this comparison support? Can a SHA-256 digest be decrypted?

## Part 3: password salting

1. Keep the SHA2 recipe with 256 bits selected.
2. Enter the fictional password `Password123` and record its digest.
3. Replace the input with `Password123x7K9` and record the digest.
4. Replace the input with `Password123m2P8` and record the digest.
5. Compare the three results.

Here, `x7K9` and `m2P8` represent two example salts. This deliberately simplified demonstration is not a production password-storage scheme. Real password verifiers should use unique random salts and an appropriate dedicated password-hashing or derivation function with a suitable work factor.

**Verify:** All three digests differ even though the underlying password stays the same.

**Review:** Why do unique salts reduce the usefulness of precomputed password tables? Must a salt be secret? How does key stretching differ from salting?

## Part 4: symmetric encryption

1. Clear the recipe and enter `Confidential financial records`.
2. Add **AES Encrypt** and configure the settings in the table.
3. Copy the hexadecimal ciphertext.
4. Clear the recipe and replace the input with the ciphertext.
5. Add **AES Decrypt** and use the decryption settings shown below.
6. Confirm that the original plaintext returns.
7. Change only the decryption key to `SecurityPlus2027`. Record the result, then restore the original key.

| Setting | AES Encrypt | AES Decrypt |
| --- | --- | --- |
| Key format | UTF8 | UTF8 |
| Key | `SecurityPlus2026` | `SecurityPlus2026` |
| IV format | Hex | Hex |
| IV | `00000000000000000000000000000000` | Same value |
| Mode | CBC | CBC |
| Padding | Default PKCS#7 | Default PKCS#7 |
| Input | Raw | Hex |
| Output | Hex | Raw |
| GCM tag | Unused | Unused |

If the operation offers an option to prepend or extract the IV, leave it off: the IV is supplied explicitly.

**Verify:** The 16-byte key selects AES-128. The expected ciphertext is `ae79558f85a512c0158e0ef1de3c315cacb5d7cda526c6e74a3354ba9092607d` (ignoring hexadecimal spacing and case). The correct key recovers the original message; the wrong key fails to recover it and may produce a padding error.

The fixed key, zero IV, and CBC mode are intentionally reproducible classroom examples, not production security recommendations. Production designs should use securely generated keys, appropriate fresh IVs or nonces, and authenticated encryption when confidentiality and integrity are required.

**Review:** Why is AES symmetric? Which security goal does encryption primarily support? Why is symmetric encryption suitable for bulk data? How can asymmetric cryptography help establish session keys?

## Part 5: optional honeytoken detection

A honeytoken is a decoy resource that can produce an alert when someone interacts with it. Use an HTTP token to observe the detection mechanism without deploying anything on another person's system.

1. Open [Canarytokens](https://canarytokens.org/) and choose **Web bug**.
2. Enter an email address you control for notifications and a reminder such as `Security+ Day 2 Lab - Decoy access`.
3. Create the token. Copy its generated URL privately.
4. Visit that URL yourself in a browser tab. This intentionally triggers your own token.
5. Check your inbox and spam folder for an alert. Observe the reminder, time, and any request metadata provided.
6. Record whether an alert arrived, without including the URL, email address, source IP, or other personal information in your submitted notes.

Do not share the token, embed it on another person's website, place it in shared documents, or trigger another student's token. The hosted service can record network and browser metadata. If you prefer not to provide an email address to the service, skip the live exercise and answer the conceptual questions using the [HTTP Canarytoken documentation](https://docs.canarytokens.org/guide/http-token). If an alert is delayed or blocked, record that limitation rather than claiming a successful trigger. Remove the test token using its management controls if available.

**Review:** Imagine a decoy payroll document contains a link to the token. Would opening the text file alone necessarily trigger it, or must a request reach the token URL? Is a honeytoken primarily detective or preventive? How does a honeytoken differ from a honeypot? Why should a SOC investigate an alert instead of assuming it proves a specific attacker identity?

## Observation worksheet

Copy this table into your notes and complete it as you work.

| Observation | Your result |
| --- | --- |
| Base64 output and decoded text | |
| Original payment SHA-256 digest | |
| Modified payment SHA-256 digest | |
| Unsalted password digest | |
| First salted digest | |
| Second salted digest | |
| AES ciphertext | |
| Correct-key decryption result | |
| Wrong-key decryption result | |
| Optional: honeytoken alert received? | |

## Final knowledge check

Identify the most appropriate technology or technique for each requirement.

| Requirement | Your answer |
| --- | --- |
| Compare a downloaded file against a trusted reference digest | |
| Protect confidential data from unauthorized reading | |
| Reduce the effectiveness of reusable precomputed password attacks | |
| Increase the computational cost of password guessing | |
| Verify the origin and integrity of a signed document | |
| Detect a request to a decoy resource | |
| Change data representation without providing confidentiality | |

Review your answers using the [Security+ Objective Breakdown](../../../certifications/comptia/security-plus/objective-breakdown.md). Submit the completed observations and review responses as directed. Do not submit real credentials, live tokens, or personal alert metadata.

[Back to Cybersecurity Labs](../README.md) · [Security+](../../../certifications/comptia/security-plus/README.md) · [Student Hub](../../../../README.md)
