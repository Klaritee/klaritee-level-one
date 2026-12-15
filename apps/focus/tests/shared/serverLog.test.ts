import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { describeErrorCode, describeErrorType, formatServerFault } from "../../lib/serverLog";

/**
 * Fault logging records an event, an error class, a machine code and fixed context, and nothing
 * the error carries. Errors here are built the way a real fault would arrive: a message, a cause
 * and driver metadata all quoting customer material.
 */

const CONTRACT_EXCERPT = "MASTER SERVICES AGREEMENT between Acme Holdings and Example Client";
const KEY = "kf_contracts_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

function hostileError(): Error {
  const error = new Error(`failed while reading: ${CONTRACT_EXCERPT}`, {
    cause: new Error(`Authorization: Bearer ${KEY}`),
  });
  return Object.assign(error, {
    name: "NeonDbError",
    code: "23505",
    detail: `Key (key_hash)=(${"a".repeat(64)}) already exists.`,
    parameters: [KEY, CONTRACT_EXCERPT],
    fileName: "Acme Holdings - confidential.docx",
  });
}

describe("server fault logging", () => {
  it("records only the event, error class, code and context", () => {
    const line = formatServerFault("focus.contract_analysis.engine_failed", hostileError(), {
      route: "/api/analyze/contract",
      authMethod: "api_key",
    });

    assert.deepEqual(JSON.parse(line), {
      route: "/api/analyze/contract",
      authMethod: "api_key",
      level: "error",
      event: "focus.contract_analysis.engine_failed",
      errorType: "NeonDbError",
      errorCode: "23505",
    });

    for (const forbidden of [CONTRACT_EXCERPT, KEY, "a".repeat(64), "confidential.docx", "Authorization", "failed while reading"]) {
      assert.equal(line.includes(forbidden), false, `must not contain ${forbidden}`);
    }
  });

  it("does not let context overwrite the fixed fields", () => {
    const line = JSON.parse(formatServerFault("focus.event", new TypeError("x"), { event: "spoofed", level: "info" }));
    assert.equal(line.event, "focus.event");
    assert.equal(line.level, "error");
  });

  it("reduces an error name that is not a class name to Error", () => {
    const named = Object.assign(new Error("x"), { name: `Contract ${CONTRACT_EXCERPT}` });
    assert.equal(describeErrorType(named), "Error");
    assert.equal(describeErrorType(new RangeError("x")), "RangeError");
    assert.equal(describeErrorType("a thrown string with content"), "string");
    assert.equal(describeErrorType(null), "null");
  });

  it("keeps only machine codes", () => {
    assert.equal(describeErrorCode({ code: "ECONNREFUSED" }), "ECONNREFUSED");
    assert.equal(describeErrorCode({ code: "23505" }), "23505");
    assert.equal(describeErrorCode({ code: `bad ${CONTRACT_EXCERPT}` }), null);
    assert.equal(describeErrorCode({ code: 42 }), null);
    assert.equal(describeErrorCode(new Error("x")), null);
    assert.equal(describeErrorCode(null), null);
  });
});
