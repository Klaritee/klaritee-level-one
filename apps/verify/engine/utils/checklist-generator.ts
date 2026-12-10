/**
 * Klaritee Verify — Checklist Generator
 * 
 * Takes flags + document context → returns actionable checklist items
 * Path: engine/utils/checklist-generator.ts
 */

import actionChecklist from '../config/action-checklist.json';

export type DocumentContext = 'M&A' | 'Regulatory' | 'Internal' | 'Public_Comm' | 'default';
export type EffortLevel = 'Low' | 'Medium' | 'High';

export interface ChecklistItem {
  code: string;
  title: string;
  actions: string[];
  effort: EffortLevel;
  severity: string;
  score: number;
}

export interface Flag {
  code: string;
  severity: 'CRITICAL' | 'HIGH' | 'MED' | 'LOW';
  score: number;
  evidence_snippet?: string;
}

/**
 * Maps document type strings to context keys.
 * Accepts BOTH display labels and API values (e.g. "Legal Brief" or "legal_brief").
 */
function mapDocumentTypeToContext(documentType: string): DocumentContext {
  const mapping: Record<string, DocumentContext> = {
    // ── API values (from route.ts / frontend selectors) ──
    'client_memo': 'Internal',
    'legal_brief': 'Regulatory',
    'investor_update': 'Public_Comm',
    'earnings_communication': 'Public_Comm',
    'internal_policy': 'Internal',
    'compliance': 'Regulatory',
    'press_release': 'Public_Comm',
    'board_communication': 'Internal',
    'regulatory_filing': 'Regulatory',
    'marketing_copy': 'Public_Comm',
    'general': 'default',

    // ── Display labels (legacy / report usage) ──
    'M&A Due Diligence': 'M&A',
    'Transaction Review': 'M&A',
    'Acquisition Analysis': 'M&A',
    'Regulatory Filing': 'Regulatory',
    'SEC Filing': 'Regulatory',
    'Compliance': 'Regulatory',
    'Legal Brief': 'Regulatory',
    'Internal Policy': 'Internal',
    'Board Communication': 'Internal',
    'Client Memo': 'Internal',
    'Press Release / Public Statement': 'Public_Comm',
    'Investor Update': 'Public_Comm',
    'Earnings Communication': 'Public_Comm',
    'Marketing Copy': 'Public_Comm',
  };
  
  return mapping[documentType] || 'default';
}

/**
 * Generates checklist items for HIGH and CRITICAL flags
 */
export function generateChecklist(
  flags: Flag[],
  documentType: string
): ChecklistItem[] {
  const context = mapDocumentTypeToContext(documentType);
  const checklist: ChecklistItem[] = [];
  
  // Filter to HIGH and CRITICAL only
  const highPriorityFlags = flags.filter(
    f => f.severity === 'CRITICAL' || f.severity === 'HIGH'
  );
  
  for (const flag of highPriorityFlags) {
    const config = (actionChecklist.action_checklist as any)[flag.code];
    
    if (!config) {
      // Fallback for unknown codes
      checklist.push({
        code: flag.code,
        title: formatCodeAsTitle(flag.code),
        actions: ['Review and address this finding before distribution.'],
        effort: 'Medium',
        severity: flag.severity,
        score: flag.score,
      });
      continue;
    }
    
    // Get context-specific actions or fall back to default
    const actions = config[context] || config['default'] || [];
    const effort = config.effort_levels?.[context] || config.effort_levels?.['default'] || 'Medium';
    
    checklist.push({
      code: flag.code,
      title: formatCodeAsTitle(flag.code),
      actions,
      effort: effort as EffortLevel,
      severity: flag.severity,
      score: flag.score,
    });
  }
  
  // Sort by severity (CRITICAL first) then by score (highest first)
  checklist.sort((a, b) => {
    if (a.severity === 'CRITICAL' && b.severity !== 'CRITICAL') return -1;
    if (b.severity === 'CRITICAL' && a.severity !== 'CRITICAL') return 1;
    return b.score - a.score;
  });
  
  return checklist;
}

/**
 * Converts EXEC_SCORING_WITHOUT_METHODOLOGY → "Scoring Without Methodology"
 */
function formatCodeAsTitle(code: string): string {
  if (!code) return 'General';
  return code
    .replace(/^EXEC_/, '')
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Formats checklist for plain text output (e.g., in reports)
 */
export function formatChecklistAsText(
  checklist: ChecklistItem[],
  documentType: string
): string {
  if (checklist.length === 0) {
    return '';
  }
  
  const context = mapDocumentTypeToContext(documentType);
  let output = `DILIGENCE & NEXT-ACTION CHECKLIST\n`;
  output += `(Based on HIGH/CRITICAL flags + context: ${context})\n\n`;
  
  for (const item of checklist) {
    output += `${item.code} (${item.severity} • ${item.score.toFixed(2)})\n`;
    for (const action of item.actions) {
      output += `  → ${action}\n`;
    }
    output += `  Effort: ${item.effort}\n\n`;
  }
  
  return output;
}

/**
 * Formats checklist as HTML for web display
 */
export function formatChecklistAsHTML(
  checklist: ChecklistItem[],
  documentType: string
): string {
  if (checklist.length === 0) {
    return '';
  }
  
  const context = mapDocumentTypeToContext(documentType);
  const effortColors: Record<EffortLevel, string> = {
    Low: '#22c55e',      // green
    Medium: '#f59e0b',   // orange
    High: '#ef4444',     // red
  };
  
  let html = `
    <div class="checklist-section">
      <h3>Diligence & Next-Action Checklist</h3>
      <p class="checklist-context">Based on HIGH/CRITICAL flags + context: ${context}</p>
      <div class="checklist-items">
  `;
  
  for (const item of checklist) {
    html += `
      <div class="checklist-item">
        <div class="checklist-header">
          <span class="checklist-code">${item.code}</span>
          <span class="checklist-effort" style="background-color: ${effortColors[item.effort]}">${item.effort}</span>
        </div>
        <ul class="checklist-actions">
    `;
    
    for (const action of item.actions) {
      html += `<li>→ ${action}</li>`;
    }
    
    html += `
        </ul>
      </div>
    `;
  }
  
  html += `
      </div>
    </div>
  `;
  
  return html;
}

export default {
  generateChecklist,
  formatChecklistAsText,
  formatChecklistAsHTML,
  mapDocumentTypeToContext,
};