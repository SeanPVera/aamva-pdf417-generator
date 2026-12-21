"""CDS 2026 Annex D.13 worked example, rebuilt independently of the production encoder.

The printed example cannot be used verbatim. Its SIG value is an 88-character
ASCII85 encoding of a 70-byte DER ECDSA signature (bytes 30 44 02 20 ...), which
B.6.2.1 requirements 2 and 3 and Table D.4 (SIG F80) forbid, and it does not
verify against the printed test public key under any canonical string tried.
Its directory (DL 0041/0480, ZV 0521/0008) only balances with an 80-character
SIG and a DAK value padded with one trailing space.

This script keeps every printed data element, uses that DAK padding, and
replaces SIG with a deterministic (RFC 6979) raw r||s P-256 signature made with
the standard's published *test* key over the B.6.2 canonical string (SIG zeroed,
the unsigned DCF element omitted). The private key is AAMVA's published test
key, not any issuer's, and is used only here; the fixture stores the public key.
"""
import base64
import json
from pathlib import Path

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature

ROOT = Path(__file__).resolve().parents[2]
STANDARD = "https://www.aamva.org/getmedia/feab821e-baa5-4524-b865-3eb172b51acd/2026-DLID-Card-Design-Standard.pdf"
TEST_PRIVATE_KEY = b"""-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgeTb2t6lHkjhwZE2L
Fjk73u/bB2+5M1OU2KchB2i55NOhRANCAARkLdWngZfOPvUre9l+QB/pknKh62aH
eoN/Vi059XlogqjPczXlqigYzbrEWHuPPnnU+hWZfrbeD6YuojcdsVcE
-----END PRIVATE KEY-----"""
TEST_PUBLIC_KEY = """-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEZC3Vp4GXzj71K3vZfkAf6ZJyoetm
h3qDf1YtOfV5aIKoz3M15aooGM26xFh7jz551PoVmX623g+mLqI3HbFXBA==
-----END PUBLIC KEY-----"""
PRINTED_SIG = '0LPsb->]Ef(>"<"rNY8;H,hIADuQ&*hL;sFRPbf#+Ao<$![)MEi8?Men4J:M-IE>\\N6qCaM0*f3<c;+$0-[Q7DAr'
SCV = "DAQ,DCS,DDE,DAC,DDF,DAD,DDG,DCU,DCA,DCB,DCD,DBD,DBB,DBA,DBC,DAU,DAY,DAG,DAI,DAJ,DAK,DCG,DCK,DDA,DDB,DDJ,DDD,ZVA;DCF"
ELEMENTS = [
    ("DAQ", "T64235789"), ("DCS", "SAMPLE"), ("DDE", "N"), ("DAC", "MICHAEL"), ("DDF", "N"),
    ("DAD", "JOHN"), ("DDG", "N"), ("DCU", "JR"), ("DCA", "D"), ("DCB", "K"), ("DCD", "PH"),
    ("DBD", "06062022"), ("DBB", "06062006"), ("DBA", "06062027"), ("DBC", "1"),
    ("DAU", "068 in"), ("DAY", "BRO"), ("DAG", "2300 WEST BROAD STREET"), ("DAI", "RICHMOND"),
    ("DAJ", "VA"), ("DAK", "232690000 "), ("DCF", "2424244747474786102204"), ("DCG", "USA"),
    ("DCK", "123456789"), ("DDA", "F"), ("DDB", "06062018"), ("DDJ", "06062027"), ("DDD", "1"),
    ("SCV", SCV),
]
ZV = "ZVZVA01\r"


def assemble(sig: str, omit=()) -> str:
    dl = "DL" + "".join(c + v + "\n" for c, v in ELEMENTS if c not in omit) + "SIG" + sig + "\r"
    # Directory values describe the actual encoded stream (B.6.2.2), so they are
    # computed from the full DL subfile even when the canonical string omits DCF.
    full = "DL" + "".join(c + v + "\n" for c, v in ELEMENTS) + "SIG" + "0" * 80 + "\r"
    offset = 41
    header = "@\n\x1e\rANSI 636000" + "12" + "00" + "02"
    directory = f"DL{offset:04d}{len(full):04d}ZV{offset + len(full):04d}{len(ZV):04d}"
    return header + directory + dl + ZV


canonical = assemble("0" * 80, omit=("DCF",))
key = serialization.load_pem_private_key(TEST_PRIVATE_KEY, None)
der = key.sign(canonical.encode("utf-8"), ec.ECDSA(hashes.SHA256(), deterministic_signing=True))
r, s = decode_dss_signature(der)
raw = r.to_bytes(32, "big") + s.to_bytes(32, "big")
sig = base64.a85encode(raw).decode("ascii")
assert len(sig) == 80 and "z" not in sig
payload = assemble(sig)
printed = base64.a85decode(PRINTED_SIG)

fixture = {
    "tier": "published-example-corrected",
    "source": "scripts/research/build-v12-d13-example.py",
    "standard": STANDARD,
    "section": "CDS 2026 Annex D.13, with B.6.2.1-B.6.2.2 signature rules",
    "scope": "Synthetic example printed in the standard (Virginia layout, test key). Not an issued credential and not evidence of Virginia's v12 adoption.",
    "corrections": [
        "SIG regenerated as raw r||s (80 ASCII85 characters) with the printed test key; the printed value is DER and does not verify.",
        "DAK carries one trailing pad space, the only reading under which the printed directory (DL length 0480, ZV offset 0521) balances.",
        "Header version is 12 as in the printed bytes; the printed bullet list says 11.",
    ],
    "printedSignature": {"ascii85": PRINTED_SIG, "length": len(PRINTED_SIG), "decodedBytes": len(printed), "decodedPrefixHex": printed[:4].hex()},
    "testPublicKeyPem": TEST_PUBLIC_KEY,
    "directory": {"DL": {"offset": 41, "length": 480}, "ZV": {"offset": 521, "length": 8}},
    "canonical": canonical,
    "payload": payload,
}
assert payload[21:41] == "DL00410480ZV05210008", payload[21:41]
assert len(payload) == 529
target = ROOT / "src/core/conformance/v12-d13-example.json"
target.write_text(json.dumps(fixture, indent=2) + "\n")
print("Wrote", target.relative_to(ROOT), "directory", payload[21:41])
