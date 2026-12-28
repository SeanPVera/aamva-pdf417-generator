---
"aamva-pdf417-generator": minor
---

Check version 12 against the 2026 AAMVA DL/ID Card Design Standard (October 2026, Ver 1.0) worked example in Annex D.13.

- **Signature coverage (B.6.2.2, D.13):** an `SCV` declaration may now leave `SIG` and `SCV` out of its lists, as the standard's own example does. Both are always signed, so naming either one as unsigned is rejected. Before this change the app refused to decode the standard's example at all.
- **Height (Table D.3 l.):** version 12 accepts the lower-case units the table and example use (`073 in`, `181 cm`) as well as upper case.
- **Sentinels (D.12.5):** version 12 writes `unavl` in lower case as printed, and `DAK` accepts `NONE` or `unavl` without zero-filling them. Only the exact spelling `unavl` counts as the sentinel; `UNAVL` is treated as ordinary text.
- **New conformance vector:** `src/core/conformance/v12-d13-example.json`, built by `scripts/research/build-v12-d13-example.py` without the production encoder. It reproduces the printed directory exactly (DL 0041/0480, ZV 0521/0008) and verifies with the standard's published test key.

The printed example has three errors, recorded in the fixture: its `SIG` is an 88-character DER signature that B.6.2.1 forbids and that does not verify against the printed test key; its header bytes say version 12 while its bullet list says 11; and its directory only balances with `DAK` padded by one trailing space. The vector keeps every printed element and replaces only the signature.
