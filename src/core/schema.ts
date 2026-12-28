import { getJurisdictionSubfileElements } from "./jurisdictionRules";
import { applyObservedFields, getObservedEncodingProfile } from "./observedProfiles";

export interface FieldOption {
  value: string;
  label: string;
  /** Native title / chip tooltip — what the code means on a real credential. */
  description?: string;
  /** CSS color (or `left|right` split) drawn as a swatch on the chip. */
  swatch?: string;
}

export interface AAMVAField {
  code: string;
  label: string;
  type: "string" | "char" | "zip" | "date";
  required?: boolean;
  dateFormat?: string;
  options?: FieldOption[];
  /**
   * Which subfile the element is written to. Omitted means the DL/ID subfile,
   * which is every AAMVA-standard element. `"jurisdiction"` marks an element of
   * a jurisdiction-defined `Z*` subfile, whose codes are not AAMVA data
   * elements and must not be written into the DL/ID subfile.
   */
  subfile?: "jurisdiction";
  /**
   * Optional override of the shared `AAMVA_FIELD_LIMITS` cap. Used for
   * jurisdiction-defined elements (whose codes are not in that table) and
   * for version-specific widths that tighten a shared entry.
   */
  maxLength?: number;
  /** Preserve the exact case and whitespace of cryptographic wire values. */
  opaque?: boolean;
  /** Source-profile-specific absence markers; never enabled by generic schemas. */
  allowedSentinels?: string[];
  /** Edition-specific wire constraints, independent of shared legacy limits. */
  fixedLength?: number;
  pattern?: string;
  /** Observed edition-specific format replacing a jurisdiction's shared current validator. */
  jurisdictionPattern?: string;
  characterSet?: "latin1";
}

export interface AAMVAVersionDef {
  name: string;
  fields: AAMVAField[];
}

export type FieldGroupId =
  | "identity"
  | "physical"
  | "address"
  | "license"
  | "privileges"
  | "jurisdiction";

export interface FieldGroupDef {
  id: FieldGroupId;
  label: string;
  description: string;
}

// Display order is the order groups appear in the UI.
export const AAMVA_FIELD_GROUPS: FieldGroupDef[] = [
  {
    id: "identity",
    label: "Identity",
    description: "Names, date of birth, sex, and name truncation indicators."
  },
  {
    id: "address",
    label: "Address",
    description: "Mailing address used on the credential."
  },
  {
    id: "physical",
    label: "Physical Description",
    description: "Height, weight, eye and hair color, race/ethnicity."
  },
  {
    id: "license",
    label: "License Details",
    description: "Document numbers, dates, country, compliance and indicator fields."
  },
  {
    id: "privileges",
    label: "Driving Privileges",
    description: "Vehicle class, restrictions, and endorsements."
  },
  {
    id: "jurisdiction",
    label: "Jurisdiction Subfile",
    description:
      "Elements the issuing jurisdiction defines for itself, written to a separate Z* subfile."
  }
];

// Field code → group. Groups are universal across AAMVA versions.
const FIELD_CODE_TO_GROUP: Record<string, FieldGroupId> = {
  // Identity
  DAA: "identity",
  DCS: "identity",
  DAC: "identity",
  DAD: "identity",
  DCT: "identity",
  DCU: "identity",
  DCI: "identity",
  DBB: "identity",
  DBC: "identity",
  DDE: "identity",
  DDF: "identity",
  DDG: "identity",
  // Address
  DAG: "address",
  DAH: "address",
  DAI: "address",
  DAJ: "address",
  DAK: "address",
  // Physical
  DAU: "physical",
  DAW: "physical",
  DAX: "physical",
  DAY: "physical",
  DAZ: "physical",
  DCL: "physical",
  DCE: "physical",
  // License Details
  DAQ: "license",
  DCF: "license",
  DCG: "license",
  DCK: "license",
  DBA: "license",
  DBD: "license",
  DDB: "license",
  DDH: "license",
  DDI: "license",
  DDJ: "license",
  DDA: "license",
  DDK: "license",
  DDL: "license",
  DDM: "license",
  DDN: "license",
  DDO: "license",
  DDP: "license",
  DDD: "license",
  // Privileges
  DAR: "privileges",
  DAS: "privileges",
  DAT: "privileges",
  DCA: "privileges",
  DCB: "privileges",
  DCD: "privileges",
  DDC: "privileges",
  DCM: "privileges",
  DCN: "privileges",
  DCO: "privileges",
  DCP: "privileges",
  DCQ: "privileges",
  DCR: "privileges"
};

export function getFieldGroup(code: string): FieldGroupId {
  // Jurisdiction-defined subfile elements are Z-prefixed by the AAMVA
  // reservation and never appear in the table above — they belong to one
  // jurisdiction, not to the standard.
  if (code.startsWith("Z")) return "jurisdiction";
  return FIELD_CODE_TO_GROUP[code] || "license";
}

export const AAMVA_FIELD_OPTIONS: Record<string, FieldOption[]> = {
  DBC: [
    {
      value: "1",
      label: "1 — Male",
      description:
        "AAMVA sex of record: male. This is the code in the barcode, not a gender-identity field."
    },
    {
      value: "2",
      label: "2 — Female",
      description:
        "AAMVA sex of record: female. This is the code in the barcode, not a gender-identity field."
    },
    {
      value: "9",
      label: "9 — Not specified",
      description:
        "The jurisdiction did not encode male or female. 9 is not a third sex — it means the field is not specified."
    }
  ],
  DAY: [
    {
      value: "BLK",
      label: "BLK — Black",
      description: "AAMVA eye color: black. Encode BLK, not the word Black.",
      swatch: "#1a1a1a"
    },
    {
      value: "BLU",
      label: "BLU — Blue",
      description: "AAMVA eye color: blue. Encode BLU, not the word Blue.",
      swatch: "#3b6ea5"
    },
    {
      value: "BRO",
      label: "BRO — Brown",
      description: "AAMVA eye color: brown. Encode BRO, not the word Brown.",
      swatch: "#6b3d1f"
    },
    {
      value: "GRY",
      label: "GRY — Gray",
      description: "AAMVA eye color: gray. Encode GRY, not Grey or Gray.",
      swatch: "#7a7a7a"
    },
    {
      value: "GRN",
      label: "GRN — Green",
      description: "AAMVA eye color: green. Encode GRN, not the word Green.",
      swatch: "#3d7a4a"
    },
    {
      value: "HAZ",
      label: "HAZ — Hazel",
      description: "AAMVA eye color: hazel. Encode HAZ, not the word Hazel.",
      swatch: "#8a6a3a"
    },
    {
      value: "MAR",
      label: "MAR — Maroon",
      description: "AAMVA eye color: maroon. Encode MAR, not the word Maroon.",
      swatch: "#6b1f2a"
    },
    {
      value: "PNK",
      label: "PNK — Pink",
      description: "AAMVA eye color: pink. Encode PNK, not the word Pink.",
      swatch: "#c97a8a"
    },
    {
      value: "DIC",
      label: "DIC — Dichromatic",
      description:
        "Two different eye colors (heterochromia). Encode DIC. AAMVA has no left/right split.",
      swatch: "#3b6ea5|#6b3d1f"
    },
    {
      value: "UNK",
      label: "UNK — Unknown",
      description: "Eye color was not recorded. Encode UNK, not a blank — this field is required.",
      swatch: "transparent"
    }
  ],
  DAZ: [
    {
      value: "BAL",
      label: "BAL — Bald",
      description: "AAMVA hair color: bald. Encode BAL, not the word Bald."
    },
    {
      value: "BLK",
      label: "BLK — Black",
      description: "AAMVA hair color: black. Encode BLK, not the word Black.",
      swatch: "#1a1a1a"
    },
    {
      value: "BLN",
      label: "BLN — Blond",
      description: "AAMVA hair color: blond. Encode BLN, not Blonde or Blond.",
      swatch: "#d4b86a"
    },
    {
      value: "BRO",
      label: "BRO — Brown",
      description: "AAMVA hair color: brown. Encode BRO, not the word Brown.",
      swatch: "#6b3d1f"
    },
    {
      value: "GRY",
      label: "GRY — Gray",
      description: "AAMVA hair color: gray. Encode GRY, not Grey or Gray.",
      swatch: "#9a9a9a"
    },
    {
      value: "RED",
      label: "RED — Red/Auburn",
      description: "AAMVA hair color: red or auburn. Encode RED, not Auburn.",
      swatch: "#a33a28"
    },
    {
      value: "SDY",
      label: "SDY — Sandy",
      description: "AAMVA hair color: sandy. Encode SDY, not the word Sandy.",
      swatch: "#c4a574"
    },
    {
      value: "WHI",
      label: "WHI — White",
      description: "AAMVA hair color: white. Encode WHI, not the word White.",
      swatch: "#f4f4f0"
    },
    {
      value: "UNK",
      label: "UNK — Unknown",
      description: "Hair color was not recorded. Encode UNK, or omit the field — it is optional.",
      swatch: "transparent"
    }
  ],
  DCG: [
    {
      value: "USA",
      label: "USA — United States",
      description: "Country of the credential: United States. Almost every US DL/ID encodes USA."
    },
    {
      value: "CAN",
      label: "CAN — Canada",
      description: "Country of the credential: Canada."
    },
    {
      value: "MEX",
      label: "MEX — Mexico",
      description: "Country of the credential: Mexico."
    }
  ],
  DDE: [
    {
      value: "T",
      label: "T — Truncated",
      description: "The name was cut to fit the field length."
    },
    { value: "N", label: "N — Not truncated", description: "The full name is in the barcode." },
    { value: "U", label: "U — Unknown", description: "Truncation status was not recorded." }
  ],
  DDF: [
    {
      value: "T",
      label: "T — Truncated",
      description: "The name was cut to fit the field length."
    },
    { value: "N", label: "N — Not truncated", description: "The full name is in the barcode." },
    { value: "U", label: "U — Unknown", description: "Truncation status was not recorded." }
  ],
  DDG: [
    {
      value: "T",
      label: "T — Truncated",
      description: "The name was cut to fit the field length."
    },
    { value: "N", label: "N — Not truncated", description: "The full name is in the barcode." },
    { value: "U", label: "U — Unknown", description: "Truncation status was not recorded." }
  ],
  DDA: [
    {
      value: "F",
      label: "F — REAL ID",
      description:
        "Fully Compliant. This card meets the REAL ID Act. TSA and federal facilities accept it for domestic air travel and building access."
    },
    {
      value: "N",
      label: "N — Federal limits apply",
      description:
        "Non-Compliant. Not a REAL ID. Valid as a state DL/ID, but not accepted at TSA checkpoints or federal buildings after enforcement. The face is typically marked FEDERAL LIMITS APPLY."
    }
  ],
  DDK: [
    {
      value: "1",
      label: "1 — Donor",
      description: "Organ donor. Encode 1 or 0; do not write the word."
    },
    { value: "0", label: "0 — Not a donor", description: "Not an organ donor." }
  ],
  DDL: [
    {
      value: "1",
      label: "1 — Veteran",
      description: "Veteran. Encode 1 or 0; do not write the word."
    },
    { value: "0", label: "0 — Not a veteran", description: "Not a veteran." }
  ],
  DDD: [
    {
      value: "1",
      label: "1 — Limited duration",
      description: "Temporary / limited-duration document (for example a non-citizen term)."
    },
    { value: "0", label: "0 — Not limited duration", description: "Full-term credential." }
  ],
  DCL: [
    {
      value: "AI",
      label: "AI — Alaskan/American Indian",
      description:
        "AAMVA race/ethnicity: Alaskan or American Indian. Many states omit this field entirely."
    },
    {
      value: "AP",
      label: "AP — Asian/Pacific Islander",
      description: "AAMVA race/ethnicity: Asian or Pacific Islander."
    },
    {
      value: "BK",
      label: "BK — Black",
      description: "AAMVA race/ethnicity: Black."
    },
    {
      value: "H",
      label: "H — Hispanic origin",
      description: "AAMVA race/ethnicity: Hispanic origin."
    },
    {
      value: "O",
      label: "O — Non-Hispanic",
      description: "AAMVA race/ethnicity: Non-Hispanic."
    },
    {
      value: "U",
      label: "U — Unknown",
      description: "AAMVA race/ethnicity was not recorded."
    },
    {
      value: "W",
      label: "W — White",
      description: "AAMVA race/ethnicity: White."
    }
  ],
  // CDS 2025 document-type indicators. Each is, in the standard's words,
  // "either absent or has the following value" — so there is one option and
  // omitting the element is the other state.
  DDM: [
    {
      value: "1",
      label: "1 — CDL or CLP",
      description:
        "Commercial Driver's License or Commercial Learner's Permit. FMCSA-required. Omit when it is neither."
    }
  ],
  DDN: [
    {
      value: "1",
      label: "1 — Non-domiciled",
      description:
        "The CDL/CLP holder is not domiciled in the issuing jurisdiction. Only valid alongside DDM."
    }
  ],
  DDO: [
    {
      value: "1",
      label: "1 — Enhanced credential",
      description: "Enhanced Driver License or Enhanced Identification Card."
    }
  ],
  DDP: [
    {
      value: "1",
      label: "1 — Permit",
      description: "The credential is a permit (original, motorcycle, commercial, and so on)."
    }
  ]
};

export const AAMVA_FIELD_LIMITS: Record<string, number> = {
  DCS: 40,
  DAC: 40,
  DAD: 40,
  DAA: 125,
  DCT: 80,
  DCU: 5,
  DAG: 35,
  DAH: 35,
  DAI: 20,
  DAJ: 2,
  DAK: 11,
  DAQ: 25,
  DCA: 6,
  DCB: 12,
  DCD: 5,
  DBA: 8,
  DBB: 8,
  DBC: 1,
  DBD: 8,
  DAU: 6,
  DAY: 3,
  DAZ: 3,
  DAW: 3,
  DAX: 3,
  DCF: 25,
  DCG: 3,
  DCK: 25,
  DCL: 2,
  DDE: 1,
  DDF: 1,
  DDG: 1,
  DDA: 1,
  DDB: 8,
  DDC: 8,
  DDK: 1,
  DDL: 1,
  DDD: 1,
  DAR: 4,
  DAS: 10,
  DAT: 5,
  DDM: 1,
  DDN: 1,
  DDO: 1,
  DDP: 1
};

export const AAMVA_STATE_EXCLUDED_FIELDS: Record<string, string[]> = {
  NY: ["DAW", "DAX", "DAZ", "DCL"],
  CT: ["DAW", "DAX", "DCL"],
  VT: ["DAW", "DAX", "DCL"],
  // DAW is not excluded: a decoded Maine ID card carries it, and dropping the
  // element cost the subfile its code, value and separator. DAX (weight in
  // kilograms) and DCL have not been observed on a Maine card either way.
  ME: ["DAX", "DCL"],
  NH: ["DAW", "DAX", "DCL"],
  AL: ["DAX", "DCL"],
  AK: ["DAX", "DCL"],
  AZ: ["DAX", "DCL"],
  AR: ["DAX", "DCL"],
  CA: ["DAX", "DCL"],
  CO: ["DAX", "DCL"],
  DE: ["DAX", "DCL"],
  FL: ["DAX", "DCL"],
  GA: ["DAX", "DCL"],
  HI: ["DAX", "DCL"],
  ID: ["DAX", "DCL"],
  IL: ["DAX", "DCL"],
  IN: ["DAX", "DCL"],
  IA: ["DAX", "DCL"],
  KS: ["DAX", "DCL"],
  KY: ["DAX", "DCL"],
  LA: ["DAX", "DCL"],
  MD: ["DAX", "DCL"],
  MA: ["DAX", "DCL"],
  MI: ["DAX", "DCL"],
  MN: ["DAX", "DCL"],
  MS: ["DAX", "DCL"],
  MO: ["DAX", "DCL"],
  MT: ["DAX", "DCL"],
  NE: ["DAX", "DCL"],
  NV: ["DAX", "DCL"],
  NJ: ["DAX", "DCL"],
  NM: ["DAX", "DCL"],
  NC: ["DAX", "DCL"],
  ND: ["DAX", "DCL"],
  OH: ["DAX", "DCL"],
  OK: ["DAX", "DCL"],
  OR: ["DAX", "DCL"],
  PA: ["DAX", "DCL"],
  RI: ["DAX", "DCL"],
  SC: ["DAX", "DCL"],
  SD: ["DAX", "DCL"],
  TN: ["DAX", "DCL"],
  TX: ["DAX", "DCL"],
  UT: ["DAX", "DCL"],
  VA: ["DAX", "DCL"],
  WA: ["DAX", "DCL"],
  WV: ["DAX", "DCL"],
  WI: ["DAX", "DCL"],
  WY: ["DAX", "DCL"],
  DC: ["DAX", "DCL"]
};

// The 2009 through 2013 editions also recognize materially compliant cards.
const LEGACY_COMPLIANCE_TYPE: AAMVAField = {
  code: "DDA",
  label: "REAL ID / Compliance Type",
  type: "string",
  options: [...AAMVA_FIELD_OPTIONS.DDA!, { value: "M", label: "M - Materially compliant" }]
};

// Annex D, Table D.4 defines DDC for DLs through 2020. The 2025 edition reserves it.
const HAZMAT_EXPIRATION: AAMVAField = {
  code: "DDC",
  label: "HAZMAT Endorsement Expiration Date",
  type: "date"
};

// In 2010, Annex D added the optional birthday thresholds for both DLs and IDs.
const AGE_THRESHOLD_DATES: AAMVAField[] = [
  { code: "DDH", label: "Under 18 Until", type: "date" },
  { code: "DDI", label: "Under 19 Until", type: "date" },
  { code: "DDJ", label: "Under 21 Until", type: "date" }
];

// Annex D, Table D.4 from 2009 through 2026 allows full hair colors or D20 abbreviations.
const HAIR_COLOR: AAMVAField = {
  code: "DAZ",
  label: "Hair Color",
  type: "string",
  maxLength: 12,
  options: [
    ...AAMVA_FIELD_OPTIONS.DAZ!,
    ...[
      "BALD",
      "BLACK",
      "BLONDE",
      "BROWN",
      "GRAY",
      "RED",
      "AUBURN",
      "SANDY",
      "WHITE",
      "UNKNOWN"
    ].map((value) => ({ value, label: value }))
  ]
};

const V04_FIELDS: AAMVAField[] = [
  { code: "DCA", label: "Vehicle Class", type: "string", required: true },
  { code: "DCB", label: "Restriction Codes", type: "string", required: true },
  { code: "DCD", label: "Endorsement Codes", type: "string", required: true },
  { code: "DBA", label: "Expiration Date", type: "date", required: true },
  { code: "DCS", label: "Customer Family Name", type: "string", required: true },
  { code: "DAC", label: "Customer First Name", type: "string", required: true },
  { code: "DAD", label: "Customer Middle Name", type: "string" },
  { code: "DBD", label: "Document Issue Date", type: "date", required: true },
  { code: "DBB", label: "Date of Birth", type: "date", required: true },
  { code: "DBC", label: "Sex", type: "char", required: true },
  { code: "DAY", label: "Eye Color", type: "string", required: true },
  { code: "DAU", label: "Height", type: "string", required: true },
  { code: "DAG", label: "Address Street", type: "string", required: true },
  { code: "DAH", label: "Address Line 2", type: "string" },
  { code: "DAI", label: "City", type: "string", required: true },
  { code: "DAJ", label: "Jurisdiction Code", type: "string", required: true },
  { code: "DAK", label: "Postal Code", type: "zip", required: true },
  { code: "DAQ", label: "Customer ID Number", type: "string", required: true },
  { code: "DCF", label: "Document Discriminator", type: "string", required: true },
  { code: "DCG", label: "Country Identification", type: "string", required: true },
  { code: "DCK", label: "Inventory Control Number", type: "string" },
  { code: "DDE", label: "Family Name Truncation", type: "string", required: true },
  { code: "DDF", label: "First Name Truncation", type: "string", required: true },
  { code: "DDG", label: "Middle Name Truncation", type: "string", required: true },
  { code: "DCU", label: "Name Suffix", type: "string" },
  { code: "DAW", label: "Weight (pounds)", type: "string" },
  HAIR_COLOR,
  { code: "DCL", label: "Race/Ethnicity", type: "string" },
  LEGACY_COMPLIANCE_TYPE,
  { code: "DDB", label: "Card Revision Date", type: "date" },
  HAZMAT_EXPIRATION,
  {
    code: "DDD",
    label: "Limited Duration Document Indicator",
    type: "char",
    options: [{ value: "1", label: "1 - Temporary lawful status" }]
  }
];

const V05_FIELDS: AAMVAField[] = [...V04_FIELDS, ...AGE_THRESHOLD_DATES];

/**
 * The 2025 Card Design Standard, AAMVA version 11.
 *
 * Built from the 2020 (version 10) DL subfile with the element-set changes the
 * standard lists. Verified against the published PDF, whose own example header
 * reads `AAMVA Version Number: 11`:
 *
 *   - `DCL` (race/ethnicity) is gone. The standard now records it as
 *     "Placeholder for future data element", so the code is reserved rather
 *     than reused. The AKA name elements and the HAZMAT endorsement expiry
 *     are also reserved in this edition.
 *   - `DDM`/`DDN`/`DDO`/`DDP` are added: CDL, non-domiciled, enhanced
 *     credential, and permit indicators. Each is F1N and "either absent or"
 *     the value 1, which is why the option tables above carry a single entry.
 *   - `DAK` is specified to zero-fill to nine digits ("e.g. 123450000"), not
 *     the eleven the shared length table carries. The table is left alone so a
 *     dashed ZIP+4 still validates and the encoder still strips the dash;
 *     `maxLength` on the field below is what narrows it for this version.
 *
 * `DDN` carries a constraint this table cannot express: the standard says it
 * "can only be present if the CDL Indicator is present". That belongs in
 * `validateCrossFieldConsistency`.
 */
const V11_BASE_FIELDS: AAMVAField[] = [
  { code: "DCA", label: "Vehicle Class", type: "string", required: true },
  { code: "DCB", label: "Restriction Codes", type: "string", required: true },
  { code: "DCD", label: "Endorsement Codes", type: "string", required: true },
  { code: "DBA", label: "Expiration Date", type: "date", required: true },
  { code: "DCS", label: "Customer Family Name", type: "string", required: true },
  { code: "DAC", label: "Customer First Name", type: "string", required: true },
  { code: "DAD", label: "Customer Middle Name", type: "string" },
  { code: "DBD", label: "Document Issue Date", type: "date", required: true },
  { code: "DBB", label: "Date of Birth", type: "date", required: true },
  { code: "DBC", label: "Sex", type: "char", required: true },
  { code: "DAY", label: "Eye Color", type: "string", required: true },
  { code: "DAU", label: "Height", type: "string", required: true },
  { code: "DAG", label: "Address Street", type: "string", required: true },
  { code: "DAH", label: "Address Line 2", type: "string" },
  { code: "DAI", label: "City", type: "string", required: true },
  { code: "DAJ", label: "Jurisdiction Code", type: "string", required: true },
  { code: "DAK", label: "Postal Code", type: "zip", required: true, maxLength: 9 },
  { code: "DAQ", label: "Customer ID Number", type: "string", required: true },
  { code: "DCF", label: "Document Discriminator", type: "string", required: true },
  { code: "DCG", label: "Country Identification", type: "string", required: true },
  { code: "DCK", label: "Inventory Control Number", type: "string" },
  { code: "DDE", label: "Family Name Truncation", type: "string", required: true },
  { code: "DDF", label: "First Name Truncation", type: "string", required: true },
  { code: "DDG", label: "Middle Name Truncation", type: "string", required: true },
  { code: "DCU", label: "Name Suffix", type: "string" },
  { code: "DAW", label: "Weight (pounds)", type: "string" },
  HAIR_COLOR,
  { code: "DDA", label: "REAL ID / Compliance Type", type: "string" },
  { code: "DDB", label: "Card Revision Date", type: "date" },
  { code: "DDK", label: "Organ Donor Indicator", type: "string" },
  { code: "DDL", label: "Veteran Indicator", type: "string" },
  { code: "DDD", label: "Limited Duration Document Indicator", type: "string" },
  { code: "DDM", label: "CDL Indicator", type: "char" },
  { code: "DDN", label: "Non-Domiciled Indicator", type: "char" },
  { code: "DDO", label: "Enhanced Credential Indicator", type: "char" },
  { code: "DDP", label: "Permit Indicator", type: "char" }
];

// CDS 2026 Tables D.3 and D.4, printed pages 68-75. Reserved codes are omitted.
const V12_FIELDS: AAMVAField[] = [
  ...V11_BASE_FIELDS.map((field): AAMVAField => {
    if (field.code === "DAD") return { ...field, required: true };
    // D.12.5: a mandatory element with no data is "NONE"; unavailable data is
    // "unavl". Free-text elements already accept both; the postal-code format
    // check would otherwise reject them.
    if (field.code === "DAK") return { ...field, allowedSentinels: ["NONE", "unavl"] };
    if (field.code === "DCG")
      return { ...field, options: [{ value: "USA", label: "USA - United States" }] };
    // Table D.3 (l.) and the D.13 example write the unit in lower case ("073 in",
    // "181 cm", "068 in"). Upper case stays valid because default generation
    // upper-cases ordinary strings; mixed case such as "In" is still rejected.
    if (field.code === "DAU")
      return { ...field, fixedLength: 6, pattern: "^[0-9]{3} (?:in|cm|IN|CM)$" };
    if (["DDK", "DDL", "DDD"].includes(field.code))
      return { ...field, options: [{ value: "1", label: "1 - Present" }] };
    if (field.code === "DAW") return { ...field, fixedLength: 3, pattern: "^[0-9]{3}$" };
    return field;
  }),
  { code: "DCI", label: "Place of Birth", type: "string", maxLength: 33 },
  { code: "DCJ", label: "Audit Information", type: "string", maxLength: 25 },
  {
    code: "DCE",
    label: "Weight Range",
    type: "char",
    options: Array.from({ length: 10 }, (_, index) => ({
      value: String(index),
      label: String(index)
    }))
  },
  {
    code: "DCM",
    label: "Standard Vehicle Classification",
    type: "string",
    fixedLength: 4,
    maxLength: 4,
    pattern: "^[A-Z0-9]+$"
  },
  {
    code: "DCN",
    label: "Standard Endorsement Codes",
    type: "string",
    fixedLength: 5,
    maxLength: 5,
    pattern: "^[A-Z0-9]+$"
  },
  {
    code: "DCO",
    label: "Standard Restriction Codes",
    type: "string",
    fixedLength: 12,
    maxLength: 12,
    pattern: "^[A-Z0-9]+$"
  },
  { code: "DCP", label: "Vehicle Classification Description", type: "string", maxLength: 50 },
  { code: "DCQ", label: "Endorsement Description", type: "string", maxLength: 50 },
  { code: "DCR", label: "Restriction Description", type: "string", maxLength: 50 },
  {
    code: "DAX",
    label: "Weight (kilograms)",
    type: "string",
    fixedLength: 3,
    maxLength: 3,
    pattern: "^[0-9]{3}$"
  },
  ...AGE_THRESHOLD_DATES,
  { code: "SIG", label: "Digital Signature", type: "string", maxLength: 80, opaque: true },
  { code: "SCV", label: "Signature Coverage", type: "string", opaque: true }
];

export const AAMVA_VERSIONS: Record<string, AAMVAVersionDef> = {
  "01": {
    name: "AAMVA DL/ID-2000 (Version 01)",
    fields: [
      { code: "DAA", label: "Full Name", type: "string", required: true },
      { code: "DAG", label: "Address Street", type: "string", required: true },
      { code: "DAH", label: "Address Line 2", type: "string" },
      { code: "DAI", label: "City", type: "string", required: true },
      { code: "DAJ", label: "Jurisdiction Code", type: "string", required: true },
      { code: "DAK", label: "Postal Code", type: "zip", required: true },
      { code: "DAQ", label: "Customer ID Number", type: "string", required: true },
      { code: "DAR", label: "Vehicle Class", type: "string" },
      { code: "DAS", label: "Restriction Codes", type: "string" },
      { code: "DAT", label: "Endorsement Codes", type: "string" },
      {
        code: "DBA",
        label: "Expiration Date",
        type: "date",
        required: true,
        dateFormat: "YYYYMMDD"
      },
      { code: "DBB", label: "Date of Birth", type: "date", required: true, dateFormat: "YYYYMMDD" },
      {
        code: "DBC",
        label: "Sex",
        type: "char",
        required: true,
        options: [
          {
            value: "M",
            label: "M — Male",
            description: "AAMVA DL/ID-2000 sex of record: male. Later versions use 1 instead of M."
          },
          {
            value: "F",
            label: "F — Female",
            description:
              "AAMVA DL/ID-2000 sex of record: female. Later versions use 2 instead of F."
          }
        ]
      },
      { code: "DBD", label: "Document Issue Date", type: "date", dateFormat: "YYYYMMDD" },
      { code: "DAU", label: "Height", type: "string" },
      { code: "DAY", label: "Eye Color", type: "string" },
      { code: "DAW", label: "Weight", type: "string" }
    ]
  },
  "02": {
    name: "AAMVA CDS 2003 (Version 02)",
    fields: [
      { code: "DCT", label: "Customer Given Names", type: "string", required: true },
      { code: "DCS", label: "Customer Family Name", type: "string", required: true },
      { code: "DCU", label: "Name Suffix", type: "string" },
      { code: "DAG", label: "Address Street", type: "string", required: true },
      { code: "DAH", label: "Address Line 2", type: "string" },
      { code: "DAI", label: "City", type: "string", required: true },
      { code: "DAJ", label: "Jurisdiction Code", type: "string", required: true },
      { code: "DAK", label: "Postal Code", type: "zip", required: true },
      { code: "DAQ", label: "Customer ID Number", type: "string", required: true },
      { code: "DCA", label: "Vehicle Class", type: "string", required: true },
      { code: "DCB", label: "Restriction Codes", type: "string", required: true },
      { code: "DCD", label: "Endorsement Codes", type: "string", required: true },
      { code: "DBA", label: "Expiration Date", type: "date", required: true },
      { code: "DBB", label: "Date of Birth", type: "date", required: true },
      { code: "DBC", label: "Sex", type: "char", required: true },
      { code: "DBD", label: "Document Issue Date", type: "date", required: true },
      { code: "DAU", label: "Height", type: "string", required: true },
      { code: "DAY", label: "Eye Color", type: "string", required: true },
      { code: "DCF", label: "Document Discriminator", type: "string", required: true },
      { code: "DCG", label: "Country Identification", type: "string", required: true },
      { code: "DAW", label: "Weight (pounds)", type: "string", required: true },
      { code: "DAX", label: "Weight (kilograms)", type: "string" },
      { code: "DAZ", label: "Hair Color", type: "string" },
      { code: "DCL", label: "Race/Ethnicity", type: "string" }
    ]
  },
  "03": {
    name: "AAMVA DL/ID-2005 (Version 03)",
    fields: [
      { code: "DCS", label: "Customer Family Name", type: "string", required: true },
      { code: "DCT", label: "Customer Given Names", type: "string", required: true },
      { code: "DCU", label: "Name Suffix", type: "string" },
      { code: "DAG", label: "Address Street", type: "string", required: true },
      { code: "DAH", label: "Address Line 2", type: "string" },
      { code: "DAI", label: "City", type: "string", required: true },
      { code: "DAJ", label: "Jurisdiction Code", type: "string", required: true },
      { code: "DAK", label: "Postal Code", type: "zip", required: true },
      { code: "DAQ", label: "Customer ID Number", type: "string", required: true },
      { code: "DCA", label: "Vehicle Class", type: "string", required: true },
      { code: "DCB", label: "Restriction Codes", type: "string", required: true },
      { code: "DCD", label: "Endorsement Codes", type: "string", required: true },
      { code: "DBA", label: "Expiration Date", type: "date", required: true },
      { code: "DBB", label: "Date of Birth", type: "date", required: true },
      { code: "DBC", label: "Sex", type: "char", required: true },
      { code: "DBD", label: "Document Issue Date", type: "date", required: true },
      { code: "DAU", label: "Height", type: "string", required: true },
      { code: "DAY", label: "Eye Color", type: "string", required: true },
      { code: "DCF", label: "Document Discriminator", type: "string", required: true },
      { code: "DCG", label: "Country Identification", type: "string", required: true },
      { code: "DCK", label: "Inventory Control Number", type: "string" },
      { code: "DAW", label: "Weight (pounds)", type: "string" },
      { code: "DAZ", label: "Hair Color", type: "string" },
      { code: "DCL", label: "Race/Ethnicity", type: "string" }
    ]
  },
  "04": {
    name: "AAMVA DL/ID-2009 (Version 04)",
    fields: V04_FIELDS
  },
  "05": {
    name: "AAMVA DL/ID-2010 (Version 05)",
    fields: V05_FIELDS
  },
  "06": {
    name: "AAMVA DL/ID-2011 (Version 06)",
    fields: V05_FIELDS
  },
  "07": {
    name: "AAMVA DL/ID-2012 (Version 07)",
    fields: V05_FIELDS
  },
  "08": {
    name: "AAMVA DL/ID-2013 (Version 08)",
    fields: [
      { code: "DCA", label: "Vehicle Class", type: "string", required: true },
      { code: "DCB", label: "Restriction Codes", type: "string", required: true },
      { code: "DCD", label: "Endorsement Codes", type: "string", required: true },
      { code: "DBA", label: "Expiration Date", type: "date", required: true },
      { code: "DCS", label: "Customer Family Name", type: "string", required: true },
      { code: "DAC", label: "Customer First Name", type: "string", required: true },
      { code: "DAD", label: "Customer Middle Name", type: "string" },
      { code: "DBD", label: "Document Issue Date", type: "date", required: true },
      { code: "DBB", label: "Date of Birth", type: "date", required: true },
      { code: "DBC", label: "Sex", type: "char", required: true },
      { code: "DAY", label: "Eye Color", type: "string", required: true },
      { code: "DAU", label: "Height", type: "string", required: true },
      { code: "DAG", label: "Address Street", type: "string", required: true },
      { code: "DAH", label: "Address Line 2", type: "string" },
      { code: "DAI", label: "City", type: "string", required: true },
      { code: "DAJ", label: "Jurisdiction Code", type: "string", required: true },
      { code: "DAK", label: "Postal Code", type: "zip", required: true },
      { code: "DAQ", label: "Customer ID Number", type: "string", required: true },
      { code: "DCF", label: "Document Discriminator", type: "string", required: true },
      { code: "DCG", label: "Country Identification", type: "string", required: true },
      { code: "DCK", label: "Inventory Control Number", type: "string" },
      { code: "DDE", label: "Family Name Truncation", type: "string", required: true },
      { code: "DDF", label: "First Name Truncation", type: "string", required: true },
      { code: "DDG", label: "Middle Name Truncation", type: "string", required: true },
      { code: "DCU", label: "Name Suffix", type: "string" },
      { code: "DAW", label: "Weight (pounds)", type: "string" },
      HAIR_COLOR,
      { code: "DCL", label: "Race/Ethnicity", type: "string" },
      LEGACY_COMPLIANCE_TYPE,
      { code: "DDB", label: "Card Revision Date", type: "date" },
      HAZMAT_EXPIRATION,
      ...AGE_THRESHOLD_DATES,
      { code: "DDK", label: "Organ Donor Indicator", type: "string" },
      { code: "DDL", label: "Veteran Indicator", type: "string" },
      { code: "DDD", label: "Limited Duration Document Indicator", type: "string" }
    ]
  },
  "09": {
    name: "AAMVA DL/ID-2016 (Version 09)",
    fields: [
      { code: "DCA", label: "Vehicle Class", type: "string", required: true },
      { code: "DCB", label: "Restriction Codes", type: "string", required: true },
      { code: "DCD", label: "Endorsement Codes", type: "string", required: true },
      { code: "DBA", label: "Expiration Date", type: "date", required: true },
      { code: "DCS", label: "Customer Family Name", type: "string", required: true },
      { code: "DAC", label: "Customer First Name", type: "string", required: true },
      { code: "DAD", label: "Customer Middle Name", type: "string" },
      { code: "DBD", label: "Document Issue Date", type: "date", required: true },
      { code: "DBB", label: "Date of Birth", type: "date", required: true },
      { code: "DBC", label: "Sex", type: "char", required: true },
      { code: "DAY", label: "Eye Color", type: "string", required: true },
      { code: "DAU", label: "Height", type: "string", required: true },
      { code: "DAG", label: "Address Street", type: "string", required: true },
      { code: "DAH", label: "Address Line 2", type: "string" },
      { code: "DAI", label: "City", type: "string", required: true },
      { code: "DAJ", label: "Jurisdiction Code", type: "string", required: true },
      { code: "DAK", label: "Postal Code", type: "zip", required: true },
      { code: "DAQ", label: "Customer ID Number", type: "string", required: true },
      { code: "DCF", label: "Document Discriminator", type: "string", required: true },
      { code: "DCG", label: "Country Identification", type: "string", required: true },
      { code: "DCK", label: "Inventory Control Number", type: "string" },
      { code: "DDE", label: "Family Name Truncation", type: "string", required: true },
      { code: "DDF", label: "First Name Truncation", type: "string", required: true },
      { code: "DDG", label: "Middle Name Truncation", type: "string", required: true },
      { code: "DCU", label: "Name Suffix", type: "string" },
      { code: "DAW", label: "Weight (pounds)", type: "string" },
      HAIR_COLOR,
      { code: "DCL", label: "Race/Ethnicity", type: "string" },
      { code: "DDA", label: "REAL ID / Compliance Type", type: "string" },
      { code: "DDB", label: "Card Revision Date", type: "date" },
      HAZMAT_EXPIRATION,
      ...AGE_THRESHOLD_DATES,
      { code: "DDK", label: "Organ Donor Indicator", type: "string" },
      { code: "DDL", label: "Veteran Indicator", type: "string" },
      { code: "DDD", label: "Limited Duration Document Indicator", type: "string" }
    ]
  },
  "10": {
    name: "AAMVA DL/ID-2020 (Version 10)",
    fields: [
      { code: "DCA", label: "Vehicle Class", type: "string", required: true },
      { code: "DCB", label: "Restriction Codes", type: "string", required: true },
      { code: "DCD", label: "Endorsement Codes", type: "string", required: true },
      { code: "DBA", label: "Expiration Date", type: "date", required: true },
      { code: "DCS", label: "Customer Family Name", type: "string", required: true },
      { code: "DAC", label: "Customer First Name", type: "string", required: true },
      { code: "DAD", label: "Customer Middle Name", type: "string" },
      { code: "DBD", label: "Document Issue Date", type: "date", required: true },
      { code: "DBB", label: "Date of Birth", type: "date", required: true },
      { code: "DBC", label: "Sex", type: "char", required: true },
      { code: "DAY", label: "Eye Color", type: "string", required: true },
      { code: "DAU", label: "Height", type: "string", required: true },
      { code: "DAG", label: "Address Street", type: "string", required: true },
      { code: "DAH", label: "Address Line 2", type: "string" },
      { code: "DAI", label: "City", type: "string", required: true },
      { code: "DAJ", label: "Jurisdiction Code", type: "string", required: true },
      { code: "DAK", label: "Postal Code", type: "zip", required: true },
      { code: "DAQ", label: "Customer ID Number", type: "string", required: true },
      { code: "DCF", label: "Document Discriminator", type: "string", required: true },
      { code: "DCG", label: "Country Identification", type: "string", required: true },
      { code: "DCK", label: "Inventory Control Number", type: "string" },
      { code: "DDE", label: "Family Name Truncation", type: "string", required: true },
      { code: "DDF", label: "First Name Truncation", type: "string", required: true },
      { code: "DDG", label: "Middle Name Truncation", type: "string", required: true },
      { code: "DCU", label: "Name Suffix", type: "string" },
      { code: "DAW", label: "Weight (pounds)", type: "string" },
      HAIR_COLOR,
      { code: "DCL", label: "Race/Ethnicity", type: "string" },
      { code: "DDA", label: "REAL ID / Compliance Type", type: "string" },
      { code: "DDB", label: "Card Revision Date", type: "date" },
      HAZMAT_EXPIRATION,
      ...AGE_THRESHOLD_DATES,
      { code: "DDK", label: "Organ Donor Indicator", type: "string" },
      { code: "DDL", label: "Veteran Indicator", type: "string" },
      { code: "DDD", label: "Limited Duration Document Indicator", type: "string" }
    ]
  },
  "11": {
    name: "AAMVA DL/ID-2025 (Version 11)",
    fields: [...V11_BASE_FIELDS, ...AGE_THRESHOLD_DATES]
  },
  "12": {
    name: "AAMVA DL/ID-2026 (Version 12)",
    fields: V12_FIELDS.map((field) => ({ ...field, characterSet: "latin1" }))
  }
};

/**
 * Version tokens in ascending order.
 *
 * `Object.keys(AAMVA_VERSIONS)` cannot be used for display: "10" and "11" are
 * canonical integer-like keys, so JavaScript hoists them ahead of the
 * zero-padded string keys "01".."09" and every dropdown built from it listed
 * version 10 first. The keys are all two-digit and zero-padded, so a plain
 * lexicographic sort is correct.
 */
export const AAMVA_VERSION_KEYS: readonly string[] = Object.keys(AAMVA_VERSIONS).sort();

/** True when `v` is a version this app can build a form and a payload for. */
export function isSupportedVersion(v: string): boolean {
  return Object.prototype.hasOwnProperty.call(AAMVA_VERSIONS, v);
}

/**
 * The cap that actually applies to a field.
 *
 * A field's own `maxLength` wins so a version can tighten a shared table entry
 * — CDS 2025 narrows DAK to nine while the table stays at eleven. Both the
 * validator and the form control read this, because deriving the input's
 * `maxLength` from the shared table alone let a user type eleven characters
 * into a field validation would then reject at nine.
 */
export function getEffectiveMaxLength(field: AAMVAField): number | undefined {
  return field.maxLength ?? AAMVA_FIELD_LIMITS[field.code];
}

export function getFieldsForVersion(v: string): AAMVAField[] {
  return AAMVA_VERSIONS[v]?.fields || [];
}

/** Earlier editor versions saved v03 given names as separate DAC and DAD fields. */
export function withV03DraftGivenNames(
  version: string,
  fields: Record<string, string>
): Record<string, string> {
  if (version !== "03" || fields.DCT !== undefined || !fields.DAC) return fields;
  // Remove only printable padding here. The encoder must still reject control bytes.
  const first = fields.DAC.replace(/^ +| +$/g, "");
  if (!first) return fields;
  const middle = fields.DAD?.replace(/^ +| +$/g, "");
  return { ...fields, DCT: middle ? first + " " + middle : first };
}

// Pre-built Sets of excluded field codes per state — avoids repeated Set construction.
const _EXCLUDED_SETS: Readonly<Record<string, ReadonlySet<string>>> = Object.fromEntries(
  Object.entries(AAMVA_STATE_EXCLUDED_FIELDS).map(([k, v]) => [k, new Set(v)])
);

// Memoization cache for getFieldsForStateAndVersion — the set of (state, version) combos
// is small and fixed at runtime, so this Map grows to at most ~54×11 = 594 entries.
const _stateVersionFieldCache = new Map<string, AAMVAField[]>();

/** Elements that exist only to carry driving privileges an ID card does not confer. */
const DRIVING_PRIVILEGE_CODES = ["DCA", "DCB", "DCD"];

/** Apply Annex D document-type rules before adding a named specimen's observed exceptions. */
export function fieldsForDocumentType(
  fields: AAMVAField[],
  version: string,
  subfileType: "DL" | "ID"
): AAMVAField[] {
  if (subfileType === "DL") return fields;
  if (["10", "11", "12"].includes(version)) {
    const dlOnly = [
      ...DRIVING_PRIVILEGE_CODES,
      "DDC",
      "DDM",
      "DDN",
      "DDP",
      "DCM",
      "DCN",
      "DCO",
      "DCP",
      "DCQ",
      "DCR"
    ];
    return fields.filter((f) => !dlOnly.includes(f.code));
  }
  // Historical IL IDs carry privilege codes, while the v09 Maine ID omits them.
  return fields
    .filter((f) => f.code !== "DDC")
    .map((f) =>
      f.required && DRIVING_PRIVILEGE_CODES.includes(f.code) ? { ...f, required: false } : f
    );
}

export function getFieldsForStateAndVersion(
  stateCode: string,
  v: string,
  subfileType: "DL" | "ID" = "DL",
  encodingProfileId?: string
): AAMVAField[] {
  const profile = getObservedEncodingProfile(encodingProfileId, stateCode, v, subfileType);
  const cacheKey = `${stateCode}:${v}:${subfileType}:${encodingProfileId ?? ""}`;
  const cached = _stateVersionFieldCache.get(cacheKey);
  if (cached) return cached;

  const allFields = getFieldsForVersion(v);
  let result: AAMVAField[];

  if (!stateCode) {
    result = allFields;
  } else {
    // No issuer v12 layout is verified yet. Historical omission assumptions
    // must not hide optional elements from the new standards schema.
    const excludedSet = v === "12" ? undefined : _EXCLUDED_SETS[stateCode];
    if (!excludedSet || excludedSet.size === 0) {
      result = allFields;
    } else {
      result = allFields.filter((f) => f.required || !excludedSet.has(f.code));
    }
  }

  // Elements of the jurisdiction's own Z* subfile, appended so the form renders
  // them and the store holds them like any other value. They are tagged
  // `subfile: "jurisdiction"` and never written into the DL/ID subfile — see
  // the partition in `generateAAMVAPayload`.
  const jurisdictionElements = profile
    ? (profile.encoding.jurisdictionSubfile?.elements ?? [])
    : stateCode
      ? getJurisdictionSubfileElements(stateCode, v)
      : [];
  if (jurisdictionElements.length > 0) {
    result = result.concat(
      jurisdictionElements.map((el) => ({
        code: el.code,
        label: el.label,
        type: "string" as const,
        subfile: "jurisdiction" as const,
        maxLength: el.maxLength
      }))
    );
  }

  result = fieldsForDocumentType(result, v, subfileType);
  if (profile) result = applyObservedFields(result, profile);
  _stateVersionFieldCache.set(cacheKey, result);
  return result;
}

// Derived from the same list the form renders, so the set of fields the
// generator demands can never drift from the set the user was shown. Reading
// the version table directly (and ignoring `stateCode`, as this used to) only
// happened to agree because the exclusion filter above keeps required fields.
export function getMandatoryFields(
  stateCode: string,
  version: string,
  subfileType: "DL" | "ID" = "DL",
  encodingProfileId?: string
): AAMVAField[] {
  return getFieldsForStateAndVersion(stateCode, version, subfileType, encodingProfileId).filter(
    (f) => f.required
  );
}

export function describeVersion(v: string): string {
  const info = AAMVA_VERSIONS[v];
  if (!info) return "Unknown version";

  return (
    `Version: ${info.name}\n` +
    `Fields:\n` +
    info.fields.map((f) => `${f.code} — ${f.label}${f.required ? " (mandatory)" : ""}`).join("\n")
  );
}
