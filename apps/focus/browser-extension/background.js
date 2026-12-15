// background.js — Klaritee browser extension service worker

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

const SNAPSHOT_COLLECTION_WINDOW_MS = 400;

const snapshotCollectors = new Map();

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "klaritee-review-page",
    title: "Review with Klaritee",
    contexts: ["page"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "klaritee-review-page" && tab?.id) {
    chrome.sidePanel.open({ tabId: tab.id });
  }
});

function getActiveTab(sendResponse, callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]?.id) {
      sendResponse({ ok: false, error: "No active browser tab." });
      return;
    }

    callback(tabs[0].id);
  });
}

function createRequestId(tabId) {
  return `${tabId}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function collectPageSnapshot(tabId, sendResponse) {
  const requestId = createRequestId(tabId);
  const snapshots = [];

  snapshotCollectors.set(requestId, snapshots);

  chrome.tabs.sendMessage(
    tabId,
    { type: "GET_PAGE_SNAPSHOT", requestId },
    () => {
      void chrome.runtime.lastError;
    },
  );

  setTimeout(() => {
    snapshotCollectors.delete(requestId);

    const readable = snapshots
      .filter((item) => item.text.trim().length > 0)
      .sort((a, b) => b.text.length - a.text.length)[0];

    if (!readable) {
      sendResponse({
        ok: false,
        error: "No readable contract text was found on this page.",
      });
      return;
    }

    sendResponse(readable);
  }, SNAPSHOT_COLLECTION_WINDOW_MS);
}

function sendToActiveTab(tabId, message, sendResponse) {
  chrome.tabs.sendMessage(tabId, message, (response) => {
    if (chrome.runtime.lastError) {
      sendResponse({
        ok: false,
        error: chrome.runtime.lastError.message,
      });
      return;
    }

    sendResponse(response);
  });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "FRAME_SNAPSHOT") {
    const snapshots = snapshotCollectors.get(message.requestId);

    if (snapshots && typeof message.text === "string") {
      snapshots.push({
        ok: true,
        snapshotId: message.snapshotId,
        text: message.text,
        title: message.title,
        url: message.url,
      });
    }

    sendResponse({ ok: true });
    return true;
  }

  if (message.type === "GET_PAGE_SNAPSHOT") {
    getActiveTab(sendResponse, (tabId) => {
      collectPageSnapshot(tabId, sendResponse);
    });

    return true;
  }

  if (
    message.type === "HIGHLIGHT_OCCURRENCES" ||
    message.type === "FOCUS_OCCURRENCE" ||
    message.type === "CLEAR_HIGHLIGHTS"
  ) {
    getActiveTab(sendResponse, (tabId) => {
      sendToActiveTab(tabId, message, sendResponse);
    });

    return true;
  }

  return false;
});
