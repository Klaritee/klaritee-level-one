/**
 * Klaritee Focus MCP: machine-readable capabilities, workflow and boundaries.
 *
 * Every registry figure is computed from the live registry the engine uses. Every limit is read
 * from the constant that enforces it. A registry change or a limit change moves these values with
 * it. The object depends only on the registry and the allowed-roots status, so the same server
 * configuration always returns the same capabilities.
 */

import type * as z from "zod";

import { CONTRACT_TERM_CATEGORY_METADATA } from "../../src/craneShoree/terms/categories";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import { enabledTermRegistry } from "../../src/craneShoree/terms/normalizeRegistry";
import {
  CRANE_SHOREE_REGISTRY_ID,
  CRANE_SHOREE_REGISTRY_VERSION,
  CRANE_SHOREE_TERM_REGISTRY,
} from "../../src/craneShoree/terms/registry";
import { SUPPORTED_DOCUMENT_EXTENSIONS } from "../../lib/documentExtraction/extractDocumentText";
import {
  DEFAULT_PAGE_ITEMS,
  MAX_FILE_BYTES,
  MAX_PAGE_ITEMS,
  MAX_TERM_IDS_PER_QUERY,
  MAX_TEXT_INPUT_BYTES,
  PAGE_HARD_BYTES,
  PAGE_TARGET_BYTES,
  RESPONSE_HARD_BYTES,
  SCHEMA_VERSION,
  TERM_INDEX_PREVIEW_ITEMS,
  type capabilitiesOutputSchema,
} from "../schemas";
import { ALLOWED_ROOTS_ENV, type AllowedRootsState } from "../security/allowedRoots";
import { ANALYSIS_IDLE_EXPIRY_MS, MAX_STORED_ANALYSES } from "./analysisStore";

/** MCP implementation identity. The version is the apps/focus package version (tested). */
export const FOCUS_MCP_SERVER_NAME = "klaritee-focus";
export const FOCUS_MCP_SERVER_VERSION = "0.1.0";

export const FOCUS_MCP_TOOL_NAMES = [
  "focus_analyze_contract_text",
  "focus_analyze_contract_file",
  "focus_query_analysis",
  "focus_verify_receipt",
  "focus_release_analysis",
  "focus_get_capabilities",
] as const;

export type FocusCapabilities = z.infer<typeof capabilitiesOutputSchema>;

type RegistryFacts = FocusCapabilities["registry"];

let registryFacts: RegistryFacts | undefined;

/** Registry identity, hashes and counts, computed once from the live registry. */
export function getRegistryFacts(): RegistryFacts {
  if (registryFacts) return registryFacts;
  const enabled = enabledTermRegistry(CRANE_SHOREE_TERM_REGISTRY);
  const hashes = hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY);
  registryFacts = {
    registryName: CRANE_SHOREE_REGISTRY_ID,
    registryVersion: CRANE_SHOREE_REGISTRY_VERSION,
    registryHash: hashes.registryHash,
    registryContentHash: hashes.registryContentHash,
    enabledTermCount: enabled.length,
    aliasCount: enabled.reduce((total, entry) => total + entry.aliases.length, 0),
    categoryCount: CONTRACT_TERM_CATEGORY_METADATA.length,
    categories: CONTRACT_TERM_CATEGORY_METADATA.map((entry) => ({ id: entry.id, label: entry.label })),
  };
  return registryFacts;
}

export function buildCapabilities(allowedRoots: AllowedRootsState): FocusCapabilities {
  return {
    schemaVersion: SCHEMA_VERSION,
    server: { name: FOCUS_MCP_SERVER_NAME, version: FOCUS_MCP_SERVER_VERSION },
    purpose:
      "Klaritee Focus gives an agent a deterministic first step. Call it before you reason, recommend, route, decide or act on a contract. It establishes the registered legal terms present, every exact occurrence with character offsets, the registered definitions and SHA-256 receipts. Retrieve only the evidence your task needs, so your next step stays traceable to this deterministic basis. Focus does not make the downstream decision.",
    versionAuthority:
      "The analysis runtime declares its version through the term registry: registryName, registryVersion and registryHash. No separate engine version is declared.",
    registry: getRegistryFacts(),
    workflow: [
      "1. Analyze once with focus_analyze_contract_text or focus_analyze_contract_file. Keep the analysisId.",
      "2. Read the overview: receipts, counts, category counts and the term-index preview.",
      "3. Query only the evidence your task needs with focus_query_analysis: term_index filtered by categories, term_details for up to 20 termIds, occurrences filtered by termIds, categories or an offset range.",
      "4. Request further pages with nextCursor only when your task needs them. Do not enumerate every page unless the user explicitly asks for exhaustive output.",
      "5. Use focus_verify_receipt when independent verification against the source is needed. It recomputes from the source and never trusts stored state.",
      "6. Call focus_release_analysis when you are done with an analysis.",
    ],
    tools: [
      {
        name: "focus_analyze_contract_text",
        purpose: "Run the Focus engine on contract text and return a bounded overview with an analysisId.",
      },
      {
        name: "focus_analyze_contract_file",
        purpose:
          "Extract text from one local PDF, DOCX, TXT or Markdown file inside an allowed root, run the Focus engine on it and return the same bounded overview.",
      },
      {
        name: "focus_query_analysis",
        purpose: "Retrieve one byte-bounded page of a term_index, term_details or occurrences view of a stored analysis.",
      },
      {
        name: "focus_verify_receipt",
        purpose: "Recompute the four receipt hashes from a text or file source and compare them with expected hashes.",
      },
      { name: "focus_release_analysis", purpose: "Remove a stored analysis from this connection's memory." },
      { name: "focus_get_capabilities", purpose: "Describe this server, its workflow, limits and boundaries." },
    ],
    queryViews: [
      {
        view: "term_index",
        returns: "termId, canonicalTerm, category, occurrenceCount, firstStartOffset, in order of first appearance.",
        filters: ["termIds", "categories"],
      },
      {
        view: "term_details",
        returns:
          "The term_index fields plus technicalDefinition, plainDefinition, whyItMatters and inspectNearby from the registry, once per term, in term-index order.",
        filters: ["termIds (required)"],
      },
      {
        view: "occurrences",
        returns:
          "occurrenceId, termId, canonicalTerm, matchedText, category, startOffset, endOffset, aliasId, matchPriority, in engine ledger order. Offsets are UTF-16 code-unit offsets into the analyzed text.",
        filters: ["termIds", "categories", "offsetStart", "offsetEnd"],
      },
    ],
    input: {
      supportedFileFormats: [...SUPPORTED_DOCUMENT_EXTENSIONS],
      maxFileBytes: MAX_FILE_BYTES,
      maxTextBytes: MAX_TEXT_INPUT_BYTES,
      maxTermIdsPerQuery: MAX_TERM_IDS_PER_QUERY,
      allowedRootsVariable: ALLOWED_ROOTS_ENV,
      allowedRootsStatus: allowedRoots.status,
    },
    pagination: {
      pageTargetBytes: PAGE_TARGET_BYTES,
      pageHardBytes: PAGE_HARD_BYTES,
      responseHardBytes: RESPONSE_HARD_BYTES,
      defaultPageItems: DEFAULT_PAGE_ITEMS,
      maxPageItems: MAX_PAGE_ITEMS,
      termIndexPreviewItems: TERM_INDEX_PREVIEW_ITEMS,
      cursor:
        "Opaque and deterministic. Bound to the analysisId, the view and the normalized filters. Reuse it only with the same analysisId, view and filters. maxItems may change between pages.",
    },
    analysisState: {
      scope: "This MCP connection only. In memory only. Nothing is written to disk, sent over a network or logged.",
      maxAnalyses: MAX_STORED_ANALYSES,
      idleExpirySeconds: ANALYSIS_IDLE_EXPIRY_MS / 1000,
      retained: ["receipts", "counts", "category counts", "the ordered occurrence ledger", "the compact term index"],
      notRetained: ["the analyzed text", "grouped results", "file paths", "filenames", "rendered responses"],
      notAvailableRecovery:
        "ANALYSIS_NOT_AVAILABLE means the analysis was released, expired, evicted or never created on this connection. Run the analysis tool again. The same input gives the same analysisId.",
    },
    receiptFields: [
      { field: "inputHash", covers: "SHA-256 of the exact analyzed text encoded as UTF-8." },
      {
        field: "registryHash",
        covers:
          "SHA-256 of the canonical matching surface of the enabled registry entries: ids, canonical terms, categories, priorities, versions and aliases.",
      },
      { field: "occurrencesHash", covers: "SHA-256 of the canonical JSON of the complete ordered occurrence ledger." },
      {
        field: "deterministicOutputHash",
        covers: "SHA-256 of the canonical JSON of inputHash, registryHash, occurrencesHash, occurrenceCount and uniqueTermCount.",
      },
      { field: "queryHash", covers: "SHA-256 of the canonical JSON of schemaVersion, analysisId, view and the normalized filters." },
      {
        field: "pageHash",
        covers:
          "SHA-256 of the canonical JSON of schemaVersion, analysisId, view, filters, startIndex, itemCount, totalMatchingItems, items and nextCursor when present.",
      },
    ],
    proofLimits: [
      "Every page repeats the four receipts of the complete analysis. That alone does not prove an isolated page belongs to that analysis.",
      "pageHash proves only that a page payload is unchanged relative to that hash.",
      "There is no Merkle tree, no per-page membership proof and no signed pagination manifest.",
      "Full verification needs focus_verify_receipt against the source, or every page of the occurrences view reassembled and hashed: occurrencesHash is the SHA-256 of the canonical JSON of the reassembled ledger.",
    ],
    contextUse: [
      "Responses are bounded in bytes, not in model tokens. This server does not count tokens.",
      "Pagination alone does not reduce what reaches the model if every page is requested. Selective queries do.",
    ],
    determinism: [
      "The same text analyzed against the same registry produces byte-identical results and identical receipt hashes.",
      "The same query on the same analysis produces byte-identical pages, page hashes and cursors.",
      "No language model is used anywhere in analysis, extraction, retrieval or verification.",
      "No network call is made. Analysis runs entirely on this computer.",
      "Results contain no timestamps, random identifiers or environment-dependent values.",
    ],
    boundaries: {
      provides: [
        "Recognition of terms registered in the Focus legal-term registry.",
        "Every exact occurrence with character offsets into the analyzed text.",
        "Registered explanatory material for each recognized term: technical definition, plain definition, why it matters, and related terms to inspect nearby.",
        "Deterministic SHA-256 receipts and receipt verification.",
      ],
      doesNotProvide: [
        "Severity ratings",
        "Risk scores",
        "Safe or unsafe judgments",
        "Approve or reject decisions",
        "Negotiation recommendations",
        "Remediation",
        "Legal conclusions",
        "Legal advice",
        "Model-generated interpretation",
      ],
    },
    limitations: [
      "PDF files must contain a text layer. Scanned images are not read (no OCR).",
      "Legacy .doc files are refused. Save them as .docx.",
      "One file per call. Directories, globs and recursive scans are refused.",
      "File analysis requires KLARITEE_FOCUS_MCP_ALLOWED_ROOTS.",
      "The analyzed text is not returned. For file analysis, offsets refer to the text extracted from the file. Every occurrence carries its exact matchedText.",
      "Stored analyses do not survive a server restart or a closed connection.",
    ],
  };
}
