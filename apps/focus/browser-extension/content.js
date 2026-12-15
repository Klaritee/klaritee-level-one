// content.js — Klaritee browser extension content script

(() => {
  "use strict";

  const SKIP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEMPLATE",
    "SVG",
    "MATH",
    "CANVAS",
  ]);

  const BLOCK_TAGS = new Set([
    "ADDRESS",
    "ARTICLE",
    "ASIDE",
    "BLOCKQUOTE",
    "DD",
    "DIV",
    "DL",
    "DT",
    "FIELDSET",
    "FIGCAPTION",
    "FIGURE",
    "FOOTER",
    "FORM",
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "HEADER",
    "HR",
    "LI",
    "MAIN",
    "NAV",
    "OL",
    "P",
    "PRE",
    "SECTION",
    "TABLE",
    "TBODY",
    "TD",
    "TFOOT",
    "TH",
    "THEAD",
    "TR",
    "UL",
  ]);

  let snapshot = null;
  const occurrenceRanges = new Map();

  function createSnapshotId() {
    return (
      crypto.randomUUID?.() ??
      `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
    );
  }

  function isReadableTextNode(node) {
    if (!(node instanceof Text) || !node.data) return false;

    let element = node.parentElement;

    while (element) {
      if (SKIP_TAGS.has(element.tagName)) return false;
      if (element.hidden || element.hasAttribute("inert")) return false;
      if (element.getAttribute("aria-hidden") === "true") return false;

      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") return false;

      element = element.parentElement;
    }

    return true;
  }

  function findBlockContainer(node) {
    let element = node.parentElement;

    while (element) {
      if (BLOCK_TAGS.has(element.tagName)) return element;
      element = element.parentElement;
    }

    return document.body ?? document.documentElement;
  }

  function shouldInsertSeparator(previousBlock, currentBlock, sourceText, rawText) {
    if (!previousBlock || !currentBlock || previousBlock === currentBlock) return false;
    if (!sourceText.length || !rawText.length) return false;
    if (/\s/.test(sourceText[sourceText.length - 1])) return false;
    if (/\s/.test(rawText[0])) return false;
    return true;
  }

  function readPage() {
    const root = document.body ?? document.documentElement;

    if (!root) {
      throw new Error("No readable page content was found.");
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return isReadableTextNode(node)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      },
    });

    const segments = [];
    let sourceText = "";
    let previousBlock = null;
    let node;

    while ((node = walker.nextNode())) {
      const rawText = node.data;
      if (!rawText) continue;

      const currentBlock = findBlockContainer(node);

      if (shouldInsertSeparator(previousBlock, currentBlock, sourceText, rawText)) {
        const textStart = sourceText.length;
        sourceText += "\n";

        segments.push({
          type: "separator",
          textStart,
          textEnd: sourceText.length,
        });
      }

      const textStart = sourceText.length;
      sourceText += rawText;

      segments.push({
        type: "text",
        node,
        textStart,
        textEnd: sourceText.length,
      });

      previousBlock = currentBlock;
    }

    return {
      id: createSnapshotId(),
      text: sourceText,
      segments,
      title: document.title,
      url: window.location.href,
    };
  }

  function findStartSegment(segments, offset) {
    return (
      segments.find(
        (segment) =>
          segment.type === "text" &&
          offset >= segment.textStart &&
          offset < segment.textEnd,
      ) ?? null
    );
  }

  function findEndSegment(segments, offset) {
    for (let index = segments.length - 1; index >= 0; index -= 1) {
      const segment = segments[index];

      if (
        segment.type === "text" &&
        offset > segment.textStart &&
        offset <= segment.textEnd
      ) {
        return segment;
      }
    }

    return null;
  }

  function crossesSeparator(segments, startOffset, endOffset) {
    return segments.some(
      (segment) =>
        segment.type === "separator" &&
        segment.textStart >= startOffset &&
        segment.textEnd <= endOffset,
    );
  }

  function locateOccurrence(segments, sourceText, occurrence) {
    const { startOffset, endOffset, matchedText } = occurrence;

    if (!Number.isInteger(startOffset) || !Number.isInteger(endOffset)) return null;
    if (startOffset < 0 || endOffset <= startOffset) return null;
    if (endOffset > sourceText.length) return null;
    if (sourceText.slice(startOffset, endOffset) !== matchedText) return null;
    if (crossesSeparator(segments, startOffset, endOffset)) return null;

    const startSegment = findStartSegment(segments, startOffset);
    const endSegment = findEndSegment(segments, endOffset);

    if (!startSegment || !endSegment) return null;

    return {
      startSegment,
      endSegment,
      startNodeOffset: startOffset - startSegment.textStart,
      endNodeOffset: endOffset - endSegment.textStart,
    };
  }

  function installHighlightStyles() {
    if (document.getElementById("klaritee-browser-highlight-style")) return;

    const style = document.createElement("style");
    style.id = "klaritee-browser-highlight-style";
    style.textContent = `
      ::highlight(klaritee-recognized) {
        background: rgba(125, 211, 252, 0.46);
        color: inherit;
      }

      ::highlight(klaritee-active) {
        background: rgba(56, 189, 248, 0.82);
        color: inherit;
        text-decoration: underline;
        text-decoration-thickness: 2px;
      }
    `;

    (document.head ?? document.documentElement).appendChild(style);
  }

  function clearHighlights() {
    occurrenceRanges.clear();

    if (CSS.highlights) {
      CSS.highlights.delete("klaritee-recognized");
      CSS.highlights.delete("klaritee-active");
    }
  }

  function createRange(occurrence) {
    if (!snapshot) return null;

    const mapped = locateOccurrence(snapshot.segments, snapshot.text, occurrence);
    if (!mapped) return null;

    const {
      startSegment,
      endSegment,
      startNodeOffset,
      endNodeOffset,
    } = mapped;

    if (!startSegment.node?.isConnected || !endSegment.node?.isConnected) {
      return null;
    }

    const range = document.createRange();
    range.setStart(startSegment.node, startNodeOffset);
    range.setEnd(endSegment.node, endNodeOffset);

    if (range.toString() !== occurrence.matchedText) {
      return null;
    }

    return range;
  }

  function highlightOccurrences(message) {
    clearHighlights();

    if (!snapshot || snapshot.id !== message.snapshotId) {
      return {
        ok: false,
        error: "The page changed. Run the contract again.",
      };
    }

    if (snapshot.text !== message.sourceText) {
      return {
        ok: false,
        error: "The analyzed contract no longer matches the page.",
      };
    }

    if (!CSS.highlights || typeof Highlight === "undefined") {
      return {
        ok: false,
        error: "This browser does not support page highlights.",
      };
    }

    installHighlightStyles();

    const ranges = [];
    const unmappedOccurrenceIds = [];

    for (const occurrence of message.occurrences ?? []) {
      const range = createRange(occurrence);

      if (!range) {
        unmappedOccurrenceIds.push(occurrence.occurrenceId);
        continue;
      }

      occurrenceRanges.set(occurrence.occurrenceId, range);
      ranges.push(range);
    }

    CSS.highlights.set("klaritee-recognized", new Highlight(...ranges));

    return {
      ok: true,
      highlightedCount: ranges.length,
      unmappedCount: unmappedOccurrenceIds.length,
      unmappedOccurrenceIds,
    };
  }

  function focusOccurrence(occurrenceId) {
    const range = occurrenceRanges.get(occurrenceId);

    if (!range) {
      return {
        ok: false,
        error: "That term is not mapped on this page.",
      };
    }

    const start = range.startContainer;
    const element =
      start.nodeType === Node.ELEMENT_NODE
        ? start
        : start.parentElement;

    element?.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest",
    });

    if (CSS.highlights && typeof Highlight !== "undefined") {
      const activeHighlight = new Highlight(range);
      CSS.highlights.set("klaritee-active", activeHighlight);

      setTimeout(() => {
        if (CSS.highlights.get("klaritee-active") === activeHighlight) {
          CSS.highlights.delete("klaritee-active");
        }
      }, 1600);
    }

    return { ok: true };
  }

  function rectsContainPoint(rects, x, y) {
    for (const rect of rects) {
      if (
        x >= rect.left &&
        x <= rect.right &&
        y >= rect.top &&
        y <= rect.bottom
      ) {
        return true;
      }
    }

    return false;
  }

  function resolveOccurrenceAtPoint(x, y) {
    let bestOccurrenceId = null;
    let bestArea = Infinity;

    for (const [occurrenceId, range] of occurrenceRanges) {
      const rects = range.getClientRects();

      if (!rects.length) continue;
      if (!rectsContainPoint(rects, x, y)) continue;

      let area = 0;

      for (const rect of rects) {
        area += rect.width * rect.height;
      }

      if (area < bestArea) {
        bestArea = area;
        bestOccurrenceId = occurrenceId;
        continue;
      }

      if (area === bestArea && occurrenceId < bestOccurrenceId) {
        bestOccurrenceId = occurrenceId;
      }
    }

    return bestOccurrenceId;
  }

  function handlePageClick(event) {
    if (occurrenceRanges.size === 0) return;
    if (event.button !== 0) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;

    const occurrenceId = resolveOccurrenceAtPoint(event.clientX, event.clientY);

    if (occurrenceId === null) return;

    event.preventDefault();
    event.stopPropagation();

    chrome.runtime.sendMessage(
      { type: "OPEN_TERM_CARD", occurrenceId },
      () => {
        void chrome.runtime.lastError;
      },
    );
  }

  const testApi = {
    findStartSegment,
    findEndSegment,
    crossesSeparator,
    locateOccurrence,
    rectsContainPoint,
    resolveOccurrenceAtPoint,
  };

  globalThis.KlariteeContentTest = testApi;

  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      try {
        if (message.type === "GET_PAGE_SNAPSHOT") {
          clearHighlights();
          snapshot = readPage();

          chrome.runtime.sendMessage({
            type: "FRAME_SNAPSHOT",
            requestId: message.requestId,
            snapshotId: snapshot.id,
            text: snapshot.text,
            title: snapshot.title,
            url: snapshot.url,
          });

          sendResponse({ ok: true });

          return true;
        }

        if (message.type === "HIGHLIGHT_OCCURRENCES") {
          if (!snapshot || snapshot.id !== message.snapshotId) {
            return false;
          }

          sendResponse(highlightOccurrences(message));
          return true;
        }

        if (message.type === "FOCUS_OCCURRENCE") {
          if (!occurrenceRanges.has(message.occurrenceId)) {
            return false;
          }

          sendResponse(focusOccurrence(message.occurrenceId));
          return true;
        }

        if (message.type === "CLEAR_HIGHLIGHTS") {
          clearHighlights();
          sendResponse({ ok: true });
          return true;
        }
      } catch (error) {
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        });
        return true;
      }

      return false;
    });

    document.addEventListener("click", handlePageClick, true);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = testApi;
  }
})();
