import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { buildTermGroups } from "../../src/craneShoree/presentation/buildTermHighlights";

test("manifest loads the same content script in all frames", () => {
  const manifest = JSON.parse(
    readFileSync(process.cwd() + "/browser-extension/manifest.json", "utf8"),
  );

  assert.equal(manifest.manifest_version, 3);

  assert.deepEqual(manifest.permissions, [
    "activeTab",
    "sidePanel",
    "contextMenus",
    "storage",
  ]);

  assert.deepEqual(manifest.content_scripts, [
    {
      matches: ["<all_urls>"],
      js: ["content.js"],
      run_at: "document_idle",
      all_frames: true,
      match_about_blank: true,
    },
  ]);

  assert.equal(manifest.permissions.includes("scripting"), false);

  // Frame discovery was removed deliberately: the content script already runs
  // in every frame, so the service worker never enumerates them.
  assert.equal(manifest.permissions.includes("webNavigation"), false);
});

type ServiceWorkerMessage = { type: string; [key: string]: unknown };

/**
 * One outbound chrome.tabs.sendMessage call. argumentCount distinguishes the
 * current three-argument form (tabId, message, callback) from the removed
 * four-argument form that carried an { frameId } targeting option.
 */
type SentMessage = {
  tabId: number;
  message: ServiceWorkerMessage;
  argumentCount: number;
};

type RuntimeListener = (
  message: unknown,
  sender: unknown,
  sendResponse: (value: ServiceWorkerResponse) => void,
) => boolean;

type PendingTimer = { run: () => void; delayMs: number };

/** What the service worker hands back to the side panel. */
type ServiceWorkerResponse = Record<string, unknown>;

/**
 * Load background.js into a sandbox shaped like the current architecture: one
 * broadcast to the active tab, frames reporting their own text back through
 * FRAME_SNAPSHOT, and a collection window the test fires by hand rather than
 * waiting out.
 *
 * The sandbox provides no chrome.webNavigation. Reintroducing frame discovery
 * therefore fails here with a clear error instead of passing silently.
 */
function loadServiceWorker(): {
  runtimeListener: RuntimeListener;
  sent: SentMessage[];
  timers: PendingTimer[];
} {
  const source = readFileSync(
    process.cwd() + "/browser-extension/background.js",
    "utf8",
  );

  let runtimeListener: RuntimeListener | undefined;

  const sent: SentMessage[] = [];
  const timers: PendingTimer[] = [];

  const chromeMock = {
    sidePanel: {
      setPanelBehavior: () => undefined,
      open: () => undefined,
    },
    runtime: {
      lastError: undefined as { message: string } | undefined,
      onInstalled: { addListener: () => undefined },
      onMessage: {
        addListener: (listener: RuntimeListener) => {
          runtimeListener = listener;
        },
      },
    },
    contextMenus: {
      create: () => undefined,
      onClicked: { addListener: () => undefined },
    },
    tabs: {
      query: (_query: unknown, callback: (tabs: Array<{ id: number }>) => void) => {
        callback([{ id: 9 }]);
      },
      sendMessage: function (
        tabId: number,
        message: ServiceWorkerMessage,
        callback?: (response: unknown) => void,
      ) {
        sent.push({ tabId, message, argumentCount: arguments.length });

        // The snapshot broadcast is answered through FRAME_SNAPSHOT, not
        // through this callback; every other command answers here.
        if (message.type !== "GET_PAGE_SNAPSHOT") {
          callback?.({ ok: true });
        }
      },
    },
  };

  vm.runInNewContext(source, {
    chrome: chromeMock,
    setTimeout: (handler: () => void, delayMs: number) => {
      timers.push({ run: handler, delayMs });
      return timers.length;
    },
    Map,
    Error,
  });

  assert.ok(runtimeListener, "background.js did not register a message listener");

  return { runtimeListener, sent, timers };
}

test("the service worker selects the readable frame's reported snapshot", async () => {
  const { runtimeListener, sent, timers } = loadServiceWorker();

  const response = await new Promise<ServiceWorkerResponse>((resolve) => {
    const keepOpen = runtimeListener({ type: "GET_PAGE_SNAPSHOT" }, {}, resolve);

    assert.equal(keepOpen, true);

    const broadcast = sent.at(-1);
    assert.ok(broadcast);
    assert.equal(broadcast.message.type, "GET_PAGE_SNAPSHOT");
    assert.equal(broadcast.tabId, 9);

    // tabId, message, callback. A fourth argument would be the removed
    // { frameId } targeting option.
    assert.equal(broadcast.argumentCount, 3);
    assert.equal("frameId" in broadcast.message, false);

    const requestId = broadcast.message.requestId;
    assert.equal(typeof requestId, "string");

    const frames = [
      { snapshotId: "top", text: "toolbar" },
      {
        snapshotId: "doc",
        text: "This agreement contains a limitation of liability.",
      },
    ];

    for (const frame of frames) {
      runtimeListener(
        {
          type: "FRAME_SNAPSHOT",
          requestId,
          snapshotId: frame.snapshotId,
          text: frame.text,
          title: "Contract",
          url: "https://example.test/contract",
        },
        {},
        () => undefined,
      );
    }

    assert.equal(timers.length, 1);
    assert.ok(timers[0].delayMs > 0);

    timers[0].run();
  });

  assert.equal(response.ok, true);
  assert.equal(response.snapshotId, "doc");
  assert.equal(
    response.text,
    "This agreement contains a limitation of liability.",
  );

  // No frame is selected or remembered, so none is reported back.
  assert.equal("frameId" in response, false);

  // One broadcast, not one message per discovered frame.
  assert.deepEqual(
    sent.map((entry) => entry.message.type),
    ["GET_PAGE_SNAPSHOT"],
  );
});

test("the service worker reports when no frame returns readable text", async () => {
  const { runtimeListener, sent, timers } = loadServiceWorker();

  const response = await new Promise<ServiceWorkerResponse>((resolve) => {
    runtimeListener({ type: "GET_PAGE_SNAPSHOT" }, {}, resolve);

    const requestId = sent.at(-1)!.message.requestId;

    runtimeListener(
      {
        type: "FRAME_SNAPSHOT",
        requestId,
        snapshotId: "top",
        text: "   ",
        title: "Contract",
        url: "https://example.test/contract",
      },
      {},
      () => undefined,
    );

    timers[0].run();
  });

  assert.equal(response.ok, false);
  assert.equal(
    response.error,
    "No readable contract text was found on this page.",
  );
});

test("highlight commands route to the active tab without frame targeting", async () => {
  const { runtimeListener, sent, timers } = loadServiceWorker();

  await new Promise<void>((resolve) => {
    runtimeListener({ type: "GET_PAGE_SNAPSHOT" }, {}, () => resolve());

    const requestId = sent.at(-1)!.message.requestId;

    runtimeListener(
      {
        type: "FRAME_SNAPSHOT",
        requestId,
        snapshotId: "doc",
        text: "This agreement contains a limitation of liability.",
        title: "Contract",
        url: "https://example.test/contract",
      },
      {},
      () => undefined,
    );

    timers[0].run();
  });

  const result = await new Promise<ServiceWorkerResponse>((resolve) => {
    const keepOpen = runtimeListener(
      { type: "HIGHLIGHT_OCCURRENCES", occurrences: [] },
      {},
      resolve,
    );

    assert.equal(keepOpen, true);
  });

  assert.equal(result.ok, true);

  const forwarded = sent.at(-1)!;
  assert.equal(forwarded.tabId, 9);
  assert.equal(forwarded.message.type, "HIGHLIGHT_OCCURRENCES");
  assert.equal(forwarded.argumentCount, 3);
  assert.equal("frameId" in forwarded.message, false);
});

test("Crane & Shoree returns exact offsets and complete term details", () => {
  const sourceText = [
    "This agreement is effective on the Effective Date.",
    "Either party may act in its sole discretion after a material breach.",
    "The agreement includes automatic renewal, commercially reasonable efforts,",
    "an obligation to indemnify and hold harmless, a limitation of liability,",
    "governing law, severability, force majeure, assignment, and earnout provisions.",
  ].join(" ");

  const result = runCraneShoreeTermAnalysis(sourceText);

  assert.ok(result.occurrenceCount > 0);

  for (const occurrence of result.occurrences) {
    assert.equal(
      sourceText.slice(occurrence.startOffset, occurrence.endOffset),
      occurrence.matchedText,
      `offset mismatch for ${occurrence.occurrenceId}`,
    );
  }

  const groups = buildTermGroups(result.occurrences);

  assert.ok(groups.length > 0);

  const complete = groups.find(
    (group) =>
      group.technicalDefinition.length > 0 &&
      group.plainDefinition.length > 0 &&
      group.whyItMatters.length > 0 &&
      group.inspectNearby.length > 0,
  );

  assert.ok(
    complete,
    "at least one recognized term must include all four term detail fields",
  );
});

test("returned offsets map across multiple DOM text nodes", () => {
  const source = readFileSync(
    process.cwd() + "/browser-extension/content.js",
    "utf8",
  );

  const context: Record<string, unknown> = {
    module: { exports: {} },
    exports: {},
    Set,
    Map,
    Number,
    Math,
    Date,
    String,
    Error,
  };

  vm.createContext(context);
  vm.runInContext(source, context);

  const contentApi = (context.module as { exports: {
    locateOccurrence: (
      segments: Array<Record<string, unknown>>,
      sourceText: string,
      occurrence: {
        startOffset: number;
        endOffset: number;
        matchedText: string;
      },
    ) => {
      startSegment: Record<string, unknown>;
      endSegment: Record<string, unknown>;
      startNodeOffset: number;
      endNodeOffset: number;
    } | null;
  } }).exports;

  const sourceText = "limitation of liability";
  const firstNode = { id: "first" };
  const secondNode = { id: "second" };

  const segments = [
    {
      type: "text",
      node: firstNode,
      textStart: 0,
      textEnd: "limitation of ".length,
    },
    {
      type: "text",
      node: secondNode,
      textStart: "limitation of ".length,
      textEnd: sourceText.length,
    },
  ];

  const mapped = contentApi.locateOccurrence(
    segments,
    sourceText,
    {
      startOffset: 0,
      endOffset: sourceText.length,
      matchedText: sourceText,
    },
  );

  assert.ok(mapped);
  assert.equal(mapped.startSegment.node, firstNode);
  assert.equal(mapped.endSegment.node, secondNode);
  assert.equal(mapped.startNodeOffset, 0);
  assert.equal(mapped.endNodeOffset, "liability".length);
});
