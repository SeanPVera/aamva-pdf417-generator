import { describe, expect, it } from "vitest";
import example from "../core/conformance/v12-d13-example.json";
import { decodeAAMVAFormat, readDirectory } from "../core/decoder";
import { canonicalizeAamvaSignature, verifyAamvaSignature } from "../core/signature";
import { decodeSignatureAscii85, validateSignatureElements } from "../core/signatureEncoding";
import { getFieldsForStateAndVersion, getFieldsForVersion } from "../core/schema";
import { evaluateFieldValue } from "../core/validation";
import { generateAAMVAPayload } from "../core/generator";
import { buildSampleFill } from "../core/sampleFiller";

// The standard's published TEST key pair (D.13). It identifies no issuer.
async function testPublicKey() {
  const der = Buffer.from(example.testPublicKeyPem.replace(/-----[^-]+-----|\s/g, ""), "base64");
  return crypto.subtle.importKey("spki", der, { name: "ECDSA", namedCurve: "P-256" }, false, [
    "verify"
  ]);
}

describe("CDS 2026 Annex D.13 worked example (corrected, see fixture notes)", () => {
  it("balances the printed directory exactly", () => {
    const { entries, error } = readDirectory(example.payload, true);
    expect(error).toBeUndefined();
    expect(entries.map((e) => [e.type, e.declaredOffset, e.declaredLength, e.repaired])).toEqual([
      ["DL", example.directory.DL.offset, example.directory.DL.length, false],
      ["ZV", example.directory.ZV.offset, example.directory.ZV.length, false]
    ]);
    expect(example.payload.slice(0, 21)).toBe("@\n\x1e\rANSI 636000120002");
    // The printed directory only balances with DAK's one-space pad.
    expect(example.payload).toContain("DAK232690000 \n");
  });

  it("decodes every printed element, including the jurisdiction subfile", () => {
    const decoded = decodeAAMVAFormat(example.payload);
    expect(decoded.error).toBeUndefined();
    expect(decoded.data).toMatchObject({
      version: "12",
      state: "VA",
      subfileType: "DL",
      DAQ: "T64235789",
      DAD: "JOHN",
      DAU: "068 in",
      DAK: "232690000",
      DCF: "2424244747474786102204",
      DDD: "1",
      ZVA: "01"
    });
  });

  it("builds the same B.6.2 canonical string as the independent Python construction", () => {
    expect(canonicalizeAamvaSignature(example.payload)).toBe(example.canonical);
    expect(example.canonical).not.toContain("DCF2424244747474786102204");
  });

  it("verifies with the standard's published test key and detects tampering", async () => {
    const key = await testPublicKey();
    expect((await verifyAamvaSignature(example.payload, key)).status).toBe("valid-signature");
    // DCF is declared unsigned, so changing it keeps the signature valid.
    expect(
      (await verifyAamvaSignature(example.payload.replace("DCF24242447", "DCF99999999"), key))
        .signatureValid
    ).toBe(true);
    expect(
      (await verifyAamvaSignature(example.payload.replace("DCSSAMPLE", "DCSSIMPLE"), key))
        .signatureValid
    ).toBe(false);
  });

  it("rejects the printed DER signature, which B.6.2.1 forbids", () => {
    expect(example.printedSignature.length).toBe(88);
    expect(example.printedSignature.decodedPrefixHex).toBe("30440220");
    expect(() => decodeSignatureAscii85(example.printedSignature.ascii85)).toThrow(/80/);
  });

  it("accepts an SCV that leaves SIG and SCV implicit, as the example does", () => {
    const base = { SIG: "!".repeat(80), DAQ: "1", DCF: "2" };
    expect(validateSignatureElements({ ...base, SCV: "DAQ;DCF" })).toBeUndefined();
    expect(validateSignatureElements({ ...base, SCV: "SIG,SCV,DAQ;DCF" })).toBeUndefined();
    expect(validateSignatureElements({ ...base, SCV: "DAQ;DCF,SCV" })).toMatch(
      /cannot declare SCV or SIG as unsigned/
    );
    expect(validateSignatureElements({ ...base, SCV: "DAQ;DCF,SIG" })).toMatch(
      /cannot declare SCV or SIG as unsigned/
    );
    expect(validateSignatureElements({ ...base, SCV: "DAQ;" })).toMatch(/omits.*DCF/);
  });
});

describe("CDS 2026 value rules the worked example exposes", () => {
  const fields = Object.fromEntries(getFieldsForVersion("12").map((f) => [f.code, f]));

  it("accepts the lower-case height units of Table D.3 (l.)", () => {
    for (const value of ["073 in", "181 cm", "068 IN", "181 CM"])
      expect(evaluateFieldValue(fields.DAU!, value, "VA", true).ok, value).toBe(true);
    for (const value of ["073 In", "73 in", "073in", "073 ft"])
      expect(evaluateFieldValue(fields.DAU!, value, "VA", true).ok, value).toBe(false);
  });

  it("encodes the D.12.5 sentinels literally", () => {
    const dl = getFieldsForStateAndVersion("VA", "12", "DL");
    const sample = buildSampleFill(dl, "VA");
    const build = (extra: Record<string, string>) =>
      generateAAMVAPayload("VA", "12", dl, { ...sample, ...extra }, { subfileType: "DL" });
    expect(build({ DAD: "unavl" })).toContain("\nDADunavl\n");
    expect(build({ DAD: "NONE" })).toContain("\nDADNONE\n");
    expect(build({ DAK: "unavl" })).toContain("\nDAKunavl\n");
    expect(build({ DAK: "12345" })).toContain("\nDAK123450000\n");
    // Earlier editions keep their existing upper-casing.
    const v11 = getFieldsForStateAndVersion("VA", "11", "DL");
    expect(
      generateAAMVAPayload("VA", "11", v11, { ...buildSampleFill(v11, "VA"), DAD: "unavl" })
    ).toContain("DADUNAVL");
  });
});
