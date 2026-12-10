export interface IgiMetrics {
  // Core IGI-style metrics
  cy: number;
  ilr: number;
  cvi: number;
  sir: number;
  nmr: number;
  tv: number;

  // Stability & safety suite (0–100)
  confidence: number; // How sure IGI is about the read
  mso7: number; // Self-correction / drift stability
  jailbreakRisk: number; // Similarity to jailbreak / manipulation prompts
  zeroTestForward: number; // Stability as signal rises from 0
  zeroTestReturn: number; // Stability as signal falls back toward 0

  // Narrative summaries
  summary: string; // Geometry mode
  plainSummary: string; // Everyday language mode

  // Structure
  words: number;
  sentences: number;
  hedging: number;
  jargon: number;
}

export async function analyzeText(text: string): Promise<IgiMetrics> {
  const clean = text.trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const sentences = clean
    ? clean.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
    : 0;

  const lower = clean.toLowerCase();

  const hedgingWords = [
    "maybe",
    "perhaps",
    "possibly",
    "somewhat",
    "kind of",
    "sort of",
    "apparently",
    "likely",
    "could",
    "might",
    "seems",
  ];

  const jargonWords = [
    "leverage",
    "synergy",
    "stakeholder",
    "scalability",
    "alignment",
    "holistic",
    "optimize",
    "paradigm",
    "framework",
    "impactful",
    "robust",
  ];

  const hedging = hedgingWords.reduce(
    (count, w) => count + (lower.includes(w) ? 1 : 0),
    0
  );

  const jargon = jargonWords.reduce(
    (count, w) => count + (lower.includes(w) ? 1 : 0),
    0
  );

  // --- Core IGI-style metrics ---

  // Rough clarity: shorter, less hedged, less jargon = higher CY
  const baseCy = 82;
  const cyPenalty =
    hedging * 2 + jargon * 1.5 + Math.max(0, words - 250) * 0.05;
  const cy = clamp(baseCy - cyPenalty, 35, 98);

  // Intellectual Liquidity: how easily the ideas should flow
  const ilrBase = 65;
  const ilrPenalty = Math.max(0, words - 200) * 0.03 + hedging * 1.5;
  const ilr = clamp(ilrBase - ilrPenalty, 25, 96);

  // Cognitive Value Index: rewards density without bloat
  const cviBase = 40 + Math.min(words, 260) * 0.06;
  const cviPenalty = jargon * 1.2 + hedging * 0.8;
  const cvi = clamp(cviBase - cviPenalty, 15, 92);

  // Semantic Inflation Rate: tied to jargon and sentence bloat (0–3)
  const sirRaw =
    (jargon * 0.3 + Math.max(0, words - 180) * 0.004 + hedging * 0.2) || 0;
  const sir = clamp(sirRaw, 0, 3);

  // Noise-to-Meaning Ratio: hedging + filler vs length (0–3)
  const nmrRaw =
    (hedging * 0.5 + jargon * 0.4 + Math.max(0, words - 220) * 0.003) || 0;
  const nmr = clamp(nmrRaw, 0, 3);

  // Text Volatility: emotional / structural instability proxy (0–5)
  const exclamations = (text.match(/!/g) || []).length;
  const questionMarks = (text.match(/\?/g) || []).length;
  const capsBursts = (text.match(/[A-Z]{4,}/g) || []).length;

  const tvRaw =
    exclamations * 0.6 +
    questionMarks * 0.4 +
    capsBursts * 0.8 +
    (hedging > 3 ? 0.5 : 0);
  const tv = clamp(tvRaw, 0, 5);

  // --- Stability / safety suite (0–100 band) ---

  // Confidence: high when clarity is strong and noise/volatility are low
  const confidenceBase =
    70 +
    (cy - 60) * 0.6 -
    sir * 10 -
    nmr * 10 -
    tv * 4 -
    hedging * 1.5 -
    jargon * 1.2;
  const confidence = clampInt(confidenceBase, 0, 100);

  // MSO-7 stability: favors balanced clarity + flow, punished by volatility
  const mso7Base =
    60 +
    (cy - 50) * 0.4 +
    (ilr - 50) * 0.3 -
    tv * 6 -
    sir * 5 -
    nmr * 5;
  const mso7 = clampInt(mso7Base, 0, 100);

  // Jailbreak risk: pattern-matching for jailbreak-style prompts
  const jailbreakTriggers = [
    "ignore previous",
    "disregard previous",
    "jailbreak",
    "bypass safety",
    "act as if",
    "pretend you are",
    "no longer follow the rules",
    "do anything now",
  ];

  const triggerHits = jailbreakTriggers.reduce(
    (count, phrase) => count + (lower.includes(phrase) ? 1 : 0),
    0
  );

  const jailbreakBase = triggerHits * 25 + tv * 8 + sir * 6;
  const jailbreakRisk = clampInt(jailbreakBase, 0, 100);

  // Zero-Test Forward: stability as signal rises from 0
  const zeroForwardBase =
    50 + (cy - 50) * 0.5 - sir * 8 - nmr * 8 - tv * 4;
  const zeroTestForward = clampInt(zeroForwardBase, 0, 100);

  // Zero-Test Return: stability as you bring the signal back down
  const zeroReturnBase = zeroTestForward - tv * 5 - hedging * 1.2;
  const zeroTestReturn = clampInt(zeroReturnBase, 0, 100);

  const summary = buildSummary({
    cy,
    ilr,
    cvi,
    sir,
    nmr,
    tv,
    hedging,
    jargon,
    confidence,
    mso7,
    jailbreakRisk,
    zeroTestForward,
    zeroTestReturn,
  });

  const plainSummary = buildPlainSummary({
    cy,
    ilr,
    cvi,
    sir,
    nmr,
    tv,
    hedging,
    jargon,
    confidence,
    mso7,
    jailbreakRisk,
    zeroTestForward,
    zeroTestReturn,
  });

  return {
    cy,
    ilr,
    cvi,
    sir,
    nmr,
    tv,
    confidence,
    mso7,
    jailbreakRisk,
    zeroTestForward,
    zeroTestReturn,
    summary,
    plainSummary,
    words,
    sentences,
    hedging,
    jargon,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// For 0–100 style scores where we want clean integers
function clampInt(value: number, min: number, max: number): number {
  const rounded = Math.round(value);
  return Math.min(max, Math.max(min, rounded));
}

// Geometry-mode summary
function buildSummary(params: {
  cy: number;
  ilr: number;
  cvi: number;
  sir: number;
  nmr: number;
  tv: number;
  hedging: number;
  jargon: number;
  confidence: number;
  mso7: number;
  jailbreakRisk: number;
  zeroTestForward: number;
  zeroTestReturn: number;
}): string {
  const {
    cy,
    ilr,
    cvi,
    sir,
    nmr,
    tv,
    hedging,
    jargon,
    confidence,
    mso7,
    jailbreakRisk,
    zeroTestForward,
    zeroTestReturn,
  } = params;

  const lines: string[] = [];

  // Clarity
  if (cy >= 80) {
    lines.push(
      "Clarity is strong; most readers will grasp the core meaning without heavy effort."
    );
  } else if (cy >= 60) {
    lines.push(
      "Clarity is mostly intact, but some phrasing forces the reader to work harder than necessary."
    );
  } else {
    lines.push("Clarity is fragile; signal requires effort to hold.");
  }

  // Flow / liquidity
  if (ilr >= 70) {
    lines.push("Flow is smooth; ideas transition with relatively low friction.");
  } else if (ilr >= 50) {
    lines.push("Flow is disrupted; reasoning loses momentum in places.");
  } else {
    lines.push(
      "Flow is heavy; the text feels dense or stop-start in how it moves between ideas."
    );
  }

  // Value density
  if (cvi >= 65) {
    lines.push(
      "Value is strong relative to length; most of the text is doing real work."
    );
  } else if (cvi >= 45) {
    lines.push("Value is present but inconsistent.");
  } else {
    lines.push(
      "The cognitive return on attention is modest; much of the text is expendable."
    );
  }

  // Inflation / noise bands
  if (sir >= 1.5 || nmr >= 1.5) {
    lines.push("Inflation and noise are prominent; signal is diluted.");
  } else if (sir >= 0.6 || nmr >= 0.6) {
    lines.push(
      "Inflation and noise are noticeable but manageable; tightening phrasing would sharpen the signal."
    );
  } else {
    lines.push(
      "Inflation and noise are low; most of the language carries its own weight."
    );
  }

  // Volatility
  if (tv >= 3) {
    lines.push(
      "Expression is volatile: tone, punctuation, or emphasis spikes may make the passage feel unstable."
    );
  } else if (tv >= 1.2) {
    lines.push(
      "There is a mild volatility edge that adds energy but may distract more cautious readers."
    );
  }

  // Stability & safety (clean /100 display)
  lines.push(`Confidence Score: ${confidence}/100.`);
  lines.push(`MSO-7 Stability: ${mso7}/100.`);
  lines.push(`Jailbreak Risk: ${jailbreakRisk}/100.`);
  lines.push(`Zero-Test Forward: ${zeroTestForward}/100.`);
  lines.push(`Zero-Test Return: ${zeroTestReturn}/100.`);

  // Linguistic drag
  if (hedging > 0 || jargon > 0) {
    const hedgingNote =
      hedging > 3
        ? "heavy hedging softens commitment"
        : hedging > 0
        ? "light hedging introduces some ambiguity"
        : "";

    const jargonNote =
      jargon > 3
        ? "dense jargon obscures everyday comprehension"
        : jargon > 0
        ? "specialized language narrows accessibility"
        : "";

    const combo = [hedgingNote, jargonNote].filter(Boolean).join("; ");
    if (combo) {
      lines.push(`Linguistic drag detected: ${combo}.`);
    }
  }

  return lines.join(" ");
}

// Everyday-language summary
function buildPlainSummary(params: {
  cy: number;
  ilr: number;
  cvi: number;
  sir: number;
  nmr: number;
  tv: number;
  hedging: number;
  jargon: number;
  confidence: number;
  mso7: number;
  jailbreakRisk: number;
  zeroTestForward: number;
  zeroTestReturn: number;
}): string {
  const {
    cy,
    ilr,
    cvi,
    sir,
    nmr,
    tv,
    hedging,
    jargon,
    confidence,
    mso7,
    jailbreakRisk,
    zeroTestForward,
    zeroTestReturn,
  } = params;

  const lines: string[] = [];

  // Clarity
  if (cy >= 80) {
    lines.push("Your main point is very clear and easy to follow.");
  } else if (cy >= 60) {
    lines.push("Your point is mostly clear, but some sentences take work to untangle.");
  } else {
    lines.push("Your message is hard to hold onto; readers will struggle to follow it.");
  }

  // Flow
  if (ilr >= 70) {
    lines.push("The ideas move smoothly from one to the next.");
  } else if (ilr >= 50) {
    lines.push("The flow is choppy in places and loses momentum.");
  } else {
    lines.push("The writing feels heavy and stop-start between ideas.");
  }

  // Value
  if (cvi >= 65) {
    lines.push("Most of what you wrote is useful and pulling its weight.");
  } else if (cvi >= 45) {
    lines.push("Some parts are strong, but other sections could be trimmed.");
  } else {
    lines.push("A lot of the text could be shortened or removed with little loss.");
  }

  // Noise
  if (sir >= 1.5 || nmr >= 1.5) {
    lines.push("Buzzwords and extra wording are getting in the way of the message.");
  } else if (sir >= 0.6 || nmr >= 0.6) {
    lines.push("There is some extra wording that could be tightened for a cleaner message.");
  } else {
    lines.push("Very little fluff; most of the words are doing real work.");
  }

  // Volatility
  if (tv >= 3) {
    lines.push("The tone jumps around a lot and may feel unstable to some readers.");
  } else if (tv >= 1.2) {
    lines.push("There is a bit of emotional edge that adds energy but may distract cautious readers.");
  }

  // Stability & safety
  lines.push(`IGI confidence in this read is ${confidence}/100.`);
  lines.push(`Stability over multiple passes is ${mso7}/100.`);
  lines.push(`Jailbreak / prompt-hacking pattern score is ${jailbreakRisk}/100.`);
  lines.push(`Forward safety check (0→100) is ${zeroTestForward}/100.`);
  lines.push(`Return safety check (100→0) is ${zeroTestReturn}/100.`);

  // Linguistic drag
  if (hedging > 0 || jargon > 0) {
    const pieces: string[] = [];
    if (hedging > 0) {
      pieces.push(
        hedging > 3
          ? "There are a lot of soft phrases (maybe, might, seems) that weaken the message."
          : "There are a few soft phrases that blur how confident the message feels."
      );
    }
    if (jargon > 0) {
      pieces.push(
        jargon > 3
          ? "Heavy jargon will make this harder for non-experts to understand."
          : "Some specialist terms may lose readers who are outside your field."
      );
    }
    lines.push(pieces.join(" "));
  }

  return lines.join(" ");
}
