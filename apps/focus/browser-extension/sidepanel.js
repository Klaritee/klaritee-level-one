(() => {
  "use strict";

  // The Klaritee Focus server this extension talks to. The download at /downloads/klaritee-extension.zip
  // sets this to the address of the server it was downloaded from.
  const API_URL = "http://localhost:3002/api/analyze/contract";

  let currentSnapshot = null;
  let currentResult = null;

  const cardsByOccurrenceId = new Map();

  const $ = (id) => document.getElementById(id);

  const readyView = $("readyView");
  const loadingView = $("loadingView");
  const errorView = $("errorView");
  const resultsView = $("resultsView");
  const errorMessage = $("errorMessage");
  const termsList = $("termsList");
  const mappingWarning = $("mappingWarning");
  const newRunButton = $("newRunButton");

  function showOnly(view) {
    readyView.hidden = view !== readyView;
    loadingView.hidden = view !== loadingView;
    errorView.hidden = view !== errorView;
    resultsView.hidden = view !== resultsView;
  }

  async function getPageSnapshot() {
    const response = await chrome.runtime.sendMessage({ type: "GET_PAGE_SNAPSHOT" });

    if (!response?.ok) {
      throw new Error(response?.error || "Could not read the contract on this page.");
    }

    if (typeof response.text !== "string" || !response.text.trim()) {
      throw new Error("No readable contract text was found on this page.");
    }

    return response;
  }

  async function analyze(text) {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        payload && typeof payload.error === "string"
          ? payload.error
          : `Contract review failed (${response.status}).`,
      );
    }

    if (!payload || !Array.isArray(payload.occurrences) || !Array.isArray(payload.groups)) {
      throw new Error("Klaritee returned an invalid contract result.");
    }

    return payload;
  }

  async function applyHighlights() {
    const response = await chrome.runtime.sendMessage({
      type: "HIGHLIGHT_OCCURRENCES",
      snapshotId: currentSnapshot.snapshotId,
      sourceText: currentResult.sourceText,
      occurrences: currentResult.occurrences,
    });

    if (!response?.ok) {
      throw new Error(response?.error || "The contract could not be highlighted.");
    }

    return response;
  }

  async function focusOccurrence(occurrenceId) {
    const response = await chrome.runtime.sendMessage({
      type: "FOCUS_OCCURRENCE",
      occurrenceId,
    });

    if (!response?.ok) {
      throw new Error(response?.error || "That term could not be located on the page.");
    }
  }

  function detailSection(title, copy) {
    const section = document.createElement("section");
    section.className = "term-section";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = copy;

    section.append(heading, paragraph);
    return section;
  }

  function buildTermRow(group, index) {
    const row = document.createElement("li");
    row.className = "term-row";

    const number = document.createElement("span");
    number.className = "term-number";
    number.textContent = String(index + 1);

    const card = document.createElement("article");
    card.className = "term-card";

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "term-toggle";
    toggle.setAttribute("aria-expanded", "false");

    const name = document.createElement("span");
    name.className = "term-name";
    name.textContent =
      group.canonicalTerm.charAt(0).toUpperCase() + group.canonicalTerm.slice(1);

    const count = document.createElement("span");
    count.className = "term-count";
    count.textContent = String(group.occurrenceCount);

    const chevron = document.createElement("span");
    chevron.className = "chevron";
    chevron.textContent = "›";
    chevron.setAttribute("aria-hidden", "true");

    toggle.append(name, count, chevron);

    const details = document.createElement("div");
    details.className = "term-details";

    details.append(
      detailSection("What it means", group.technicalDefinition || ""),
      detailSection("Plain English", group.plainDefinition || ""),
      detailSection("Why it matters", group.whyItMatters || ""),
    );

    if (Array.isArray(group.inspectNearby) && group.inspectNearby.length) {
      details.append(
        detailSection("Look nearby for", group.inspectNearby.join(", ")),
      );
    }

    let occurrenceIndex = 0;
    let syncNav = () => {};

    if (group.occurrences.length > 1) {
      const nav = document.createElement("div");
      nav.className = "occurrence-nav";

      const previous = document.createElement("button");
      previous.type = "button";
      previous.textContent = "Previous";

      const position = document.createElement("div");
      position.className = "occurrence-position";

      const next = document.createElement("button");
      next.type = "button";
      next.textContent = "Next";

      syncNav = () => {
        position.textContent = `${occurrenceIndex + 1} of ${group.occurrences.length}`;
        previous.disabled = occurrenceIndex === 0;
        next.disabled = occurrenceIndex === group.occurrences.length - 1;
      };

      previous.addEventListener("click", async (event) => {
        event.stopPropagation();
        if (occurrenceIndex === 0) return;
        occurrenceIndex -= 1;
        syncNav();
        await focusOccurrence(group.occurrences[occurrenceIndex].occurrenceId);
      });

      next.addEventListener("click", async (event) => {
        event.stopPropagation();
        if (occurrenceIndex >= group.occurrences.length - 1) return;
        occurrenceIndex += 1;
        syncNav();
        await focusOccurrence(group.occurrences[occurrenceIndex].occurrenceId);
      });

      syncNav();
      nav.append(previous, position, next);
      details.append(nav);
    }

    function setExpanded(expanded) {
      card.classList.toggle("expanded", expanded);
      toggle.setAttribute("aria-expanded", String(expanded));
    }

    function selectOccurrence(index) {
      occurrenceIndex = index;
      syncNav();
    }

    toggle.addEventListener("click", async () => {
      const expanded = !card.classList.contains("expanded");
      setExpanded(expanded);

      if (expanded && group.occurrences[occurrenceIndex]) {
        try {
          await focusOccurrence(group.occurrences[occurrenceIndex].occurrenceId);
        } catch (error) {
          showError(error instanceof Error ? error.message : String(error));
        }
      }
    });

    card.append(toggle, details);
    row.append(number, card);

    for (const [index, occurrence] of group.occurrences.entries()) {
      cardsByOccurrenceId.set(occurrence.occurrenceId, {
        card,
        toggle,
        index,
        setExpanded,
        selectOccurrence,
      });
    }

    return row;
  }

  function renderResults(result) {
    $("uniqueCount").textContent = String(result.uniqueTermCount ?? 0);

    cardsByOccurrenceId.clear();
    termsList.replaceChildren();

    for (const [index, group] of result.groups.entries()) {
      termsList.appendChild(buildTermRow(group, index));
    }
  }

  function openTermCardFromPage(occurrenceId) {
    const entry = cardsByOccurrenceId.get(occurrenceId);

    if (!entry) return;

    entry.selectOccurrence(entry.index);
    entry.setExpanded(true);

    entry.card.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    entry.toggle.focus();
  }

  function showError(message) {
    errorMessage.textContent = message || "Contract review failed.";
    newRunButton.hidden = true;
    showOnly(errorView);
  }

  async function runContract() {
    showOnly(loadingView);
    newRunButton.hidden = true;
    mappingWarning.hidden = true;
    mappingWarning.textContent = "";

    try {
      await chrome.runtime.sendMessage({ type: "CLEAR_HIGHLIGHTS" });

      currentSnapshot = await getPageSnapshot();
      const result = await analyze(currentSnapshot.text);

      if (result.sourceText !== currentSnapshot.text) {
        throw new Error("The analyzed contract does not match the browser page.");
      }

      currentResult = result;
      renderResults(result);

      const highlightResult = await applyHighlights();

      if (highlightResult.unmappedCount > 0) {
        mappingWarning.hidden = false;
        mappingWarning.textContent =
          `${highlightResult.unmappedCount} recognized occurrence${highlightResult.unmappedCount === 1 ? "" : "s"} could not be mapped to this page.`;
      }

      newRunButton.hidden = false;
      showOnly(resultsView);
    } catch (error) {
      currentSnapshot = null;
      currentResult = null;
      showError(error instanceof Error ? error.message : String(error));
    }
  }

  $("reviewButton").addEventListener("click", () => void runContract());
  $("retryButton").addEventListener("click", () => void runContract());

  newRunButton.addEventListener("click", () => {
    termsList.replaceChildren();
    $("uniqueCount").textContent = "0";
    mappingWarning.hidden = true;
    mappingWarning.textContent = "";
    currentSnapshot = null;
    currentResult = null;

    void runContract();
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "OPEN_TERM_CARD") {
      openTermCardFromPage(message.occurrenceId);
    }
  });

  showOnly(readyView);
})();
