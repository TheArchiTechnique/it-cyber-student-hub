---
description: "Use CyberChef to compare encoding, hashing, salting, and AES encryption, then optionally trigger your own honeytoken."
hub:
  kind: resource
template: article.html
---
# Cryptography and Honeytoken Detection Lab

Use CyberChef to encode text, check message integrity, compare salted password digests, and recover an encrypted message. Then, in an optional exercise, see what happens when a browser requests a decoy URL.

| Lab information | Details |
| --- | --- |
| Certification | CompTIA Security+ (SY0-701) |
| Estimated time | 20–25 minutes for Parts 1–4, plus about 5 minutes for the optional exercise |
| Software | Web browser with internet access. No installation required. |
| Required tool | [CyberChef](https://gchq.github.io/CyberChef/) |
| Optional tool | [Canarytokens](https://canarytokens.org/generate) and an email account you control |
| Deliverable | Completed observation table and review responses |

## Learning objectives

- Distinguish encoding, hashing, and encryption.
- Observe how a change in input affects a cryptographic digest.
- Explain the purpose of salting and key stretching.
- Encrypt and decrypt data with a symmetric key.
- Recognize how a honeytoken functions as a detective control.

### Security+ Objective Breakdown

| Where in the lab | Read the relevant section |
| --- | --- |
| Parts 1–4 and the final check | [1.4 Cryptography, keys, and certificates](../../../certifications/comptia/security-plus/objective-breakdown.md#14-cryptography-keys-and-certificates) covers encryption, hashing, salting, key stretching, and digital signatures. |
| Parts 2 and 4 | [1.2 Security objectives and access decisions](../../../certifications/comptia/security-plus/objective-breakdown.md#security-objectives-and-access-decisions) explains confidentiality and integrity. |
| Part 5 | [1.2 Physical protection and deception](../../../certifications/comptia/security-plus/objective-breakdown.md#physical-protection-and-deception) compares honeytokens and honeypots. [1.1 Security control categories and functions](../../../certifications/comptia/security-plus/objective-breakdown.md#11-security-control-categories-and-functions) explains detective controls. |

Use only the fictional values provided. Never enter real passwords, private keys, customer data, or confidential information in a public web tool.

## Setup

1. Keep this lab open and [open CyberChef](https://gchq.github.io/CyberChef/) in a second tab. Copy the [observation worksheet](#observation-worksheet) into your notes so you can record results as you go.
2. Find **Operations**, **Recipe**, **Input**, and **Output**. Search for an operation in **Operations**, then drag it into **Recipe**. To run the recipe, enable **Auto Bake** or select **Bake!** after each change.
3. When a step says to clear the recipe, select the **Clear recipe** trash icon at the top of **Recipe**. When it says to replace the input, select all existing text in **Input** before pasting. Copy only the text inside the backticks, including any spaces within it.

## Part 1 · Encoding versus encryption

**Base64** represents bytes as text using a standard set of characters. Start with a short string so you can see the full encode-and-decode cycle.

1. Enter `SecurityPlus2026` in Input.
2. Add **To Base64** to Recipe and copy the resulting output.
3. Clear the recipe and replace the input with the encoded output.
4. Add **From Base64** to recover the original text.

**Check your result.** The encoded output is `U2VjdXJpdHlQbHVzMjAyNg==`. Decoding returns `SecurityPlus2026` using only the Base64 rules.

**Explain what you saw.** Could someone who intercepted the encoded text read it? What would they need to decrypt a message protected with AES?

## Part 2 · Hashing and integrity

**SHA-256** produces a fixed-size digest. Treat the first digest as the trusted reference and change the last digit of the payment amount to see how the new digest compares.

1. Clear the recipe. Enter `Payment approved for $1000`.
2. Add **SHA2**. Set **Size** to **256**, leave **Rounds** at **64**, and record the digest.
3. Change the input to `Payment approved for $1001`.
4. Record the new digest and compare both outputs.

**Check your result.** Each SHA-256 digest has 64 hexadecimal characters (256 bits). The original starts with `208881f9` and the modified version starts with `8b6a1eeb`. If these differ from your results, check the size, rounds, and exact input text. A mismatch against a trusted reference shows that the inputs differ. Source authentication requires separate evidence, such as a verified digital signature.

**Explain what you saw.** Which part of the CIA triad does the comparison support? What makes a trusted reference digest important? Can you decrypt the digest to read the payment text?

## Part 3 · Password salting

A **salt** is a value combined with a password before deriving its verifier. In this exercise, keep the same fictional password and change only the sample salt.

1. Keep the SHA2 recipe with 256 bits selected.
2. Enter the fictional password `Password123` and record its digest.
3. Replace the input with `Password123x7K9` and record the digest.
4. Replace the input with `Password123m2P8` and record the digest.
5. Compare the three results. Use the worksheet to keep the unsalted result and the two salted results in order.

**Check your result.** All three digests should differ. The sample salts `x7K9` and `m2P8` change the input while the password stays the same.

Production password storage combines a unique random salt with a dedicated password-hashing function. **Key stretching** makes each guess more expensive by using a configurable work factor. The fast SHA-256 operation here lets you see how changing the salt affects the digest.

**Explain what you saw.** If two accounts use the same password with unique salts, why would precomputed results for one account fail to carry over to the other? Must a salt be secret? What does key stretching add?

## Part 4 · Symmetric encryption

**AES** uses the same secret key to encrypt and decrypt. In CBC mode, the initialization vector (**IV**) also needs to match during decryption.

1. Clear the recipe and enter `Confidential financial records`.
2. Add **AES Encrypt** and apply the settings in the **Encrypt** column. Use the format selectors next to **Key** and **IV** to set `UTF8` and `Hex`, respectively.
3. Copy the hexadecimal ciphertext from **Output** and record it in your worksheet.
4. Clear the recipe and paste the ciphertext into **Input**, replacing the original message.
5. Add **AES Decrypt** and apply the **Decrypt** settings. Record the recovered text.
6. Change only the decryption key to `SecurityPlus2027`. Record the error or output. Restore `SecurityPlus2026` to confirm that the original text returns again.

| Setting | Encrypt | Decrypt |
| --- | --- | --- |
| Key format | UTF8 | UTF8 |
| Key | `SecurityPlus2026` | `SecurityPlus2026` |
| IV format | Hex | Hex |
| IV | `00000000000000000000000000000000` | Same value (32 zeros) |
| Mode | CBC | CBC |
| Input | Raw | Hex |
| Output | Hex | Raw |
| Include IV in output | Off | — |
| IV from input | — | Off |

CBC applies PKCS#7 padding automatically. Keep the IV options off wherever they appear so that CyberChef uses the IV you entered explicitly.

**Check your result.** The 16-byte key selects AES-128. The ciphertext should match the value below, regardless of spaces or case. The correct key recovers `Confidential financial records`. The wrong key may produce a padding error or unreadable output.

```
ae79558f85a512c0158e0ef1de3c315cacb5d7cda526c6e74a3354ba9092607d
```

If you see an invalid key length, confirm that **Key** is set to **UTF8** and contains exactly `SecurityPlus2026`. If the correct key still fails, check the IV, **CBC**, the **Hex** input setting, and whether you copied the entire ciphertext.

The fixed key and zero IV make the classroom output reproducible. Production systems use securely generated keys and follow the cipher mode's IV or nonce requirements. Authenticated encryption also provides integrity protection.

**Explain what you saw.** What makes this encryption symmetric, and which CIA goal does it primarily support? Why do protocols such as TLS use symmetric encryption for application data after establishing a shared session key?

## Part 5 · Optional honeytoken detection

A **honeytoken** is a monitored decoy item. In this case, the item is a URL, and a request to that URL can generate an alert. Use your own browser and a notification email address you control. To practice without creating a token, use the sample alert below.

1. Open [the Canarytokens generator](https://canarytokens.org/generate) and choose **Web bug**.
2. In **Mail me here when the alert fires**, enter your notification address. In **Remind me of this when the alert fires**, enter a label such as `Security+ Lab - Decoy access`.
3. Select **Create Canarytoken** and copy the generated URL. Keep the URL private.
4. Paste the URL into a new browser tab's address bar and visit it once to trigger your own token. Look for the alert in your inbox and spam folder. Match the reminder and timestamp to your test request.
5. Record **Alert received** or **Alert not received**. If nothing arrives, use the sample alert to finish the review. Remove the test token through its management page if the option is available.

The hosted service can record request metadata such as IP address and browser details. Visit only the token you created and leave notification addresses, token URLs, and personal alert metadata out of your notes. See the [HTTP Canarytoken documentation](https://docs.canarytokens.org/guide/http-token) for the generator walkthrough.

**Sample alert for the offline option.** At 14:32 UTC, an HTTP request reached the token URL labeled `Security+ Lab - Decoy access`. Add **Sample alert reviewed** to your worksheet and use the sample to answer the same questions.

**Explain what the alert shows.** If a plain-text payroll decoy contains the URL, what action would make the token fire? Is the control primarily detective or preventive? How does the token differ from a honeypot? What other evidence, such as proxy logs or a known test request, would help a security operations center determine what generated the alert?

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
| Optional honeytoken result (live or sample) | |

## Final knowledge check

Identify the most appropriate technology or technique for each requirement. Compare your choices with the sections linked in the [Security+ Objective Breakdown table](#security-objective-breakdown).

| Requirement | Your answer |
| --- | --- |
| Compare a downloaded file against a trusted reference digest | |
| Protect confidential data from unauthorized reading | |
| Reduce the effectiveness of reusable precomputed password attacks | |
| Increase the computational cost of password guessing | |
| Verify the origin and integrity of a signed document using the signer's trusted public key | |
| Detect a request to a decoy resource | |
| Change data representation without providing confidentiality | |

Submit your completed observations and review responses as directed.

[Back to Cybersecurity Labs](../README.md) · [Security+](../../../certifications/comptia/security-plus/README.md) · [Student Hub](../../../../README.md)
