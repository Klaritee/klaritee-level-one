/**
 * Klaritee Focus MCP: limits, policy constants and Zod v4 schemas for every tool.
 *
 * Output schemas are strict. A field that is not declared here cannot pass validation, so nothing
 * such as severity, risk, a score, a verdict, a recommendation, sourceText, a path or a filename
 * can leave the server inside a result.
 */

import * as z from "zod";

import { MAX_DOCUMENT_BYTES } from "../lib/documentExtraction/extractDocumentText";
import {
  CONTRACT_TERM_CATEGORY_METADATA,
  type ContractTermCategory,
} from "../src/craneShoree/terms/categories";

// ── Identity ─────────────────────────────────────────────────────────────────

/** Version of every MCP result shape defined in this file. */
export const SCHEMA_VERSION = "focus-mcp/1";

/** analysisId = ANALYSIS_ID_PREFIX + deterministicOutputHash. */
export const ANALYSIS_ID_PREFIX = "fa1_";

// ── Input limits ─────────────────────────────────────────────────────────────

/** Per file: the same 10 MB (10,485,760 bytes) the extraction route enforces. */
export const MAX_FILE_BYTES = MAX_DOCUMENT_BYTES;

/**
 * Per text input: 8 MiB (8,388,608 bytes) measured as UTF-8. Leaves room under the stdio
 * transport's 10 MB per-message limit for the JSON-RPC envelope and string escaping.
 */
export const MAX_TEXT_INPUT_BYTES = 8 * 1024 * 1024;

export function utf8ByteLength(text: string): number {
  return Buffer.byteLength(text, "utf8");
}

// ── Response bounds ──────────────────────────────────────────────────────────

/** A page stops before its canonical payload would exceed this many UTF-8 bytes. */
export const PAGE_TARGET_BYTES = 16 * 1024;
/** No page payload may exceed this. A single item above it is refused with ITEM_TOO_LARGE. */
export const PAGE_HARD_BYTES = 48 * 1024;
/** No complete JSON-RPC response may exceed this. */
export const RESPONSE_HARD_BYTES = 128 * 1024;
export const TERM_INDEX_PREVIEW_ITEMS = 20;
export const DEFAULT_PAGE_ITEMS = 25;
export const MAX_PAGE_ITEMS = 100;
export const MAX_TERM_IDS_PER_QUERY = 20;

// ── Shared pieces ────────────────────────────────────────────────────────────

export const CATEGORY_IDS = CONTRACT_TERM_CATEGORY_METADATA.map((entry) => entry.id) as [
  ContractTermCategory,
  ...ContractTermCategory[],
];

const categorySchema = z.enum(CATEGORY_IDS);
const sha256Hex = z.string().regex(/^[0-9a-f]{64}$/, "Expected a lowercase hexadecimal SHA-256 digest.");
const offset = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const count = z.number().int().nonnegative();

export const analysisIdSchema = z
  .string()
  .regex(/^fa1_[0-9a-f]{64}$/, "Expected an analysisId returned by a Focus analysis tool.")
  .describe("The analysisId returned by focus_analyze_contract_text or focus_analyze_contract_file.");

export const QUERY_VIEWS = ["term_index", "term_details", "occurrences"] as const;
export type QueryView = (typeof QUERY_VIEWS)[number];

export const receiptsSchema = z.strictObject({
  inputHash: sha256Hex.describe("SHA-256 of the exact analyzed text encoded as UTF-8."),
  registryHash: sha256Hex.describe("SHA-256 of the registry's canonical matching surface."),
  occurrencesHash: sha256Hex.describe("SHA-256 of the canonical JSON of the complete ordered occurrence ledger."),
  deterministicOutputHash: sha256Hex.describe(
    "SHA-256 of the canonical JSON of inputHash, registryHash, occurrencesHash, occurrenceCount and uniqueTermCount.",
  ),
});

const registrySchema = z.strictObject({ registryName: z.string(), registryVersion: z.string() });

export const termIndexItemSchema = z.strictObject({
  termId: z.string(),
  canonicalTerm: z.string(),
  category: categorySchema,
  occurrenceCount: count,
  firstStartOffset: offset,
});

export const termDetailItemSchema = z.strictObject({
  termId: z.string(),
  canonicalTerm: z.string(),
  category: categorySchema,
  technicalDefinition: z.string(),
  plainDefinition: z.string(),
  whyItMatters: z.string(),
  inspectNearby: z.array(z.string()),
  occurrenceCount: count,
  firstStartOffset: offset,
});

export const occurrenceItemSchema = z.strictObject({
  occurrenceId: z.string(),
  termId: z.string(),
  canonicalTerm: z.string(),
  matchedText: z.string(),
  category: categorySchema,
  startOffset: offset,
  endOffset: offset,
  aliasId: z.string(),
  matchPriority: z.number(),
});

// ── Analysis tools ───────────────────────────────────────────────────────────

export const analyzeTextInputSchema = z.strictObject({
  text: z
    .string()
    .describe("The contract text to analyze. Must contain non-whitespace characters. At most 8 MiB as UTF-8."),
});

export const analyzeFileInputSchema = z.strictObject({
  path: z
    .string()
    .describe(
      "Absolute path to one local .pdf, .docx, .txt or .md file, at most 10 MB, inside a directory listed in KLARITEE_FOCUS_MCP_ALLOWED_ROOTS.",
    ),
});

export const analysisOverviewSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  analysisId: analysisIdSchema,
  registry: registrySchema,
  receipts: receiptsSchema,
  counts: z.strictObject({
    occurrenceCount: count,
    uniqueTermCount: count,
    categoryCounts: z
      .array(z.strictObject({ category: categorySchema, termCount: count, occurrenceCount: count }))
      .describe("Each category with at least one recognized term, in registry category order."),
  }),
  termIndexPreview: z.strictObject({
    items: z.array(termIndexItemSchema).max(TERM_INDEX_PREVIEW_ITEMS),
    totalTerms: count,
    hasMore: z.boolean(),
  }),
  availableViews: z.array(z.enum(QUERY_VIEWS)),
  nextStep: z.strictObject({ tool: z.literal("focus_query_analysis"), instructions: z.string() }),
});

// ── focus_query_analysis ─────────────────────────────────────────────────────

export const queryInputSchema = z.strictObject({
  analysisId: analysisIdSchema,
  view: z
    .enum(QUERY_VIEWS)
    .describe(
      "term_index: compact list of recognized terms. term_details: registered definitions for the termIds given. occurrences: exact occurrence records.",
    ),
  termIds: z
    .array(z.string().min(1).max(200))
    .min(1)
    .optional()
    .describe("Up to 20 termIds from this analysis. Required for term_details. Optional filter for term_index and occurrences."),
  categories: z
    .array(categorySchema)
    .min(1)
    .max(CATEGORY_IDS.length)
    .optional()
    .describe("Registry category ids. Optional filter for term_index and occurrences."),
  offsetStart: offset
    .optional()
    .describe("occurrences only. Include occurrences with startOffset >= offsetStart."),
  offsetEnd: offset.optional().describe("occurrences only. Include occurrences with endOffset <= offsetEnd."),
  cursor: z
    .string()
    .min(1)
    .max(2048)
    .optional()
    .describe("nextCursor from the previous page of the same query. Use with the same analysisId, view and filters."),
  maxItems: z
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_ITEMS)
    .optional()
    .describe("Maximum items on this page, 1 to 100, default 25. The 16 KiB byte target still applies."),
});

export const queryFiltersSchema = z.strictObject({
  termIds: z.array(z.string()).optional(),
  categories: z.array(categorySchema).optional(),
  offsetStart: offset.optional(),
  offsetEnd: offset.optional(),
});

export const queryPageSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  analysisId: analysisIdSchema,
  view: z.enum(QUERY_VIEWS),
  receipts: receiptsSchema,
  query: z.strictObject({ filters: queryFiltersSchema, queryHash: sha256Hex }),
  page: z.strictObject({
    startIndex: count,
    itemCount: count,
    totalMatchingItems: count,
    hasMore: z.boolean(),
    nextCursor: z.string().optional(),
    payloadBytes: count,
    pageHash: sha256Hex,
  }),
  items: z.array(z.union([termIndexItemSchema, termDetailItemSchema, occurrenceItemSchema])),
});

// ── focus_verify_receipt ─────────────────────────────────────────────────────

export const receiptHashFields = [
  "inputHash",
  "registryHash",
  "occurrencesHash",
  "deterministicOutputHash",
] as const;

export const verifyReceiptInputSchema = z.strictObject({
  source: z
    .discriminatedUnion("kind", [
      z.strictObject({
        kind: z.literal("text"),
        text: z.string().describe("The exact text the receipt was produced from. At most 8 MiB as UTF-8."),
      }),
      z.strictObject({
        kind: z.literal("file"),
        path: z
          .string()
          .describe("Absolute path to the file the receipt was produced from, inside an allowed root."),
      }),
    ])
    .describe("Where to recompute the receipt from. The engine always runs fresh on this source."),
  expected: receiptsSchema.describe("The receipt hashes to check."),
});

export const verifyReceiptOutputSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  verified: z.boolean().describe("True only when all four recomputed hashes equal the expected hashes."),
  checks: z
    .array(
      z.strictObject({
        field: z.enum(receiptHashFields),
        expected: sha256Hex,
        actual: sha256Hex,
        match: z.boolean(),
      }),
    )
    .length(receiptHashFields.length),
  registry: registrySchema,
});

// ── focus_release_analysis ───────────────────────────────────────────────────

export const releaseInputSchema = z.strictObject({ analysisId: analysisIdSchema });

export const releaseOutputSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  analysisId: analysisIdSchema,
  released: z.literal(true).describe("No state for this analysisId remains on this connection."),
  code: z.literal("ANALYSIS_RELEASED"),
});

// ── focus_get_capabilities ───────────────────────────────────────────────────

export const capabilitiesInputSchema = z.strictObject({});

export const capabilitiesOutputSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  server: z.strictObject({ name: z.string(), version: z.string() }),
  purpose: z.string(),
  versionAuthority: z.string(),
  registry: z.strictObject({
    registryName: z.string(),
    registryVersion: z.string(),
    registryHash: sha256Hex,
    registryContentHash: sha256Hex,
    enabledTermCount: count,
    aliasCount: count,
    categoryCount: count,
    categories: z.array(z.strictObject({ id: categorySchema, label: z.string() })),
  }),
  workflow: z.array(z.string()),
  tools: z.array(z.strictObject({ name: z.string(), purpose: z.string() })),
  queryViews: z.array(z.strictObject({ view: z.enum(QUERY_VIEWS), returns: z.string(), filters: z.array(z.string()) })),
  input: z.strictObject({
    supportedFileFormats: z.array(z.enum(["pdf", "docx", "txt", "md"])),
    maxFileBytes: count,
    maxTextBytes: count,
    maxTermIdsPerQuery: count,
    allowedRootsVariable: z.literal("KLARITEE_FOCUS_MCP_ALLOWED_ROOTS"),
    allowedRootsStatus: z.enum(["CONFIGURED", "NOT_CONFIGURED", "INVALID"]),
  }),
  pagination: z.strictObject({
    pageTargetBytes: count,
    pageHardBytes: count,
    responseHardBytes: count,
    defaultPageItems: count,
    maxPageItems: count,
    termIndexPreviewItems: count,
    cursor: z.string(),
  }),
  analysisState: z.strictObject({
    scope: z.string(),
    maxAnalyses: count,
    idleExpirySeconds: count,
    retained: z.array(z.string()),
    notRetained: z.array(z.string()),
    notAvailableRecovery: z.string(),
  }),
  receiptFields: z.array(z.strictObject({ field: z.string(), covers: z.string() })),
  proofLimits: z.array(z.string()),
  contextUse: z.array(z.string()),
  determinism: z.array(z.string()),
  boundaries: z.strictObject({ provides: z.array(z.string()), doesNotProvide: z.array(z.string()) }),
  limitations: z.array(z.string()),
});
