/**
 * Klaritee Verify — Word Report Generator with Checklist (LEGACY)
 *
 * NOTE (Chunk 5): This module is currently unused — the active Word export
 * path is exportToWord() in exportUtils.ts which now consumes calibrated
 * boundary truth via executiveView. If this module is ever re-activated,
 * it MUST be updated to consume CalibratedBoundaryResult or
 * ExecutiveReportModel instead of the stale AnalysisResult shape.
 *
 * Path: app/lib/generate-word-report.ts
 */

import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  AlignmentType,
  BorderStyle,
  WidthType,
  ShadingType,
  HeadingLevel,
} from 'docx';
import { ChecklistItem } from '../../engine/utils/checklist-generator';

interface AnalysisResult {
  run_id: string;
  engine_version: string;
  timestamp: string;
  input_hash: string;
  composite_score: number;
  structural: number;
  evidence: number;
  exposure: number;
  verdict: string;
  flags: Flag[];
  checklist: ChecklistItem[];
  document_title?: string;
  document_type: string;
  lens: string;
}

interface Flag {
  code: string;
  severity: 'CRITICAL' | 'HIGH' | 'MED' | 'LOW';
  score: number;
  evidence_snippet?: string;
  suggested_fix?: string[];
}

const PRIMARY = '00D4AA';
const HIGH_COLOR = 'DC2626';
const MED_COLOR = 'F59E0B';
const EFFORT_COLORS = {
  Low: '22C55E',
  Medium: 'F59E0B',
  High: 'EF4444',
};

export async function generateWordReport(analysis: AnalysisResult): Promise<Buffer> {
  const children: Paragraph[] = [];

  // --- Header ---
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: 'KLARITEE VERIFY', font: 'Arial', size: 36, bold: true, color: PRIMARY }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: `Executive Lens v${analysis.engine_version} — Deterministic Verdict + Receipts`,
          font: 'Arial',
          size: 20,
          color: '666666',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
      children: [
        new TextRun({
          text: `Verification Report — ${analysis.document_title || 'Document'}`,
          font: 'Arial',
          size: 24,
          bold: true,
        }),
      ],
    })
  );

  // --- Composite Score ---
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: String(analysis.composite_score),
          font: 'Arial',
          size: 72,
          bold: true,
          color: PRIMARY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({ text: 'COMPOSITE', font: 'Arial', size: 20, color: '666666' }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
      children: [
        new TextRun({
          text: `Structural: ${analysis.structural}  |  Evidence: ${analysis.evidence}  |  Exposure: ${analysis.exposure}`,
          font: 'Arial',
          size: 22,
        }),
      ],
    })
  );

  // --- Fix Before Filing (HIGH/CRITICAL only) ---
  const highPriorityFlags = analysis.flags.filter(
    f => f.severity === 'CRITICAL' || f.severity === 'HIGH'
  );

  if (highPriorityFlags.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 400, after: 200 },
        children: [
          new TextRun({
            text: 'FIX BEFORE FILING',
            font: 'Arial',
            size: 28,
            bold: true,
            color: HIGH_COLOR,
          }),
          new TextRun({
            text: ` — ${highPriorityFlags.length} finding${highPriorityFlags.length > 1 ? 's' : ''}`,
            font: 'Arial',
            size: 22,
            color: '666666',
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: 'Critical and high-severity findings with clear repair paths. Address these before distribution.',
            font: 'Arial',
            size: 20,
            italics: true,
            color: '666666',
          }),
        ],
      })
    );

    for (const flag of highPriorityFlags) {
      const severityColor = flag.severity === 'CRITICAL' ? HIGH_COLOR : MED_COLOR;

      children.push(
        new Paragraph({
          spacing: { before: 200, after: 100 },
          children: [
            new TextRun({
              text: `${flag.severity} • ${flag.score.toFixed(2)}`,
              font: 'Arial',
              size: 20,
              bold: true,
              color: severityColor,
            }),
            new TextRun({
              text: ` — ${formatCodeAsTitle(flag.code)}`,
              font: 'Arial',
              size: 20,
              bold: true,
            }),
          ],
        })
      );

      if (flag.evidence_snippet) {
        children.push(
          new Paragraph({
            spacing: { after: 100 },
            indent: { left: 400 },
            children: [
              new TextRun({
                text: `"${flag.evidence_snippet}"`,
                font: 'Arial',
                size: 18,
                italics: true,
                color: '444444',
              }),
            ],
          })
        );
      }

      if (flag.suggested_fix && flag.suggested_fix.length > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 50 },
            indent: { left: 400 },
            children: [
              new TextRun({
                text: 'SUGGESTED FIX',
                font: 'Arial',
                size: 18,
                bold: true,
                color: '666666',
              }),
            ],
          })
        );

        for (const fix of flag.suggested_fix) {
          children.push(
            new Paragraph({
              indent: { left: 600 },
              children: [
                new TextRun({ text: `→ ${fix}`, font: 'Arial', size: 18 }),
              ],
            })
          );
        }
      }
    }
  }

  // --- DILIGENCE & NEXT-ACTION CHECKLIST (NEW SECTION) ---
  if (analysis.checklist && analysis.checklist.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 600, after: 200 },
        children: [
          new TextRun({
            text: 'DILIGENCE & NEXT-ACTION CHECKLIST',
            font: 'Arial',
            size: 28,
            bold: true,
            color: PRIMARY,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 300 },
        children: [
          new TextRun({
            text: `(Based on HIGH/CRITICAL flags + context: ${analysis.document_type})`,
            font: 'Arial',
            size: 20,
            italics: true,
            color: '666666',
          }),
        ],
      })
    );

    for (const item of analysis.checklist) {
      const effortColor = EFFORT_COLORS[item.effort] || EFFORT_COLORS.Medium;

      children.push(
        new Paragraph({
          spacing: { before: 200, after: 100 },
          children: [
            new TextRun({
              text: item.code,
              font: 'Arial',
              size: 22,
              bold: true,
            }),
          ],
        })
      );

      for (const action of item.actions) {
        children.push(
          new Paragraph({
            indent: { left: 400 },
            spacing: { after: 50 },
            children: [
              new TextRun({
                text: `→ ${action}`,
                font: 'Arial',
                size: 20,
              }),
            ],
          })
        );
      }

      children.push(
        new Paragraph({
          indent: { left: 400 },
          spacing: { after: 200 },
          children: [
            new TextRun({
              text: `Effort: `,
              font: 'Arial',
              size: 18,
              italics: true,
              color: '666666',
            }),
            new TextRun({
              text: item.effort,
              font: 'Arial',
              size: 18,
              bold: true,
              color: effortColor,
            }),
          ],
        })
      );
    }
  }

  // --- Audit Receipt ---
  children.push(
    new Paragraph({
      spacing: { before: 600, after: 200 },
      children: [
        new TextRun({
          text: 'AUDIT RECEIPT & DISCLAIMER',
          font: 'Arial',
          size: 24,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      children: [new TextRun({ text: `run_id: ${analysis.run_id}`, font: 'Courier New', size: 18 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: `engine_version: ${analysis.engine_version}`, font: 'Courier New', size: 18 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: `timestamp_utc: ${analysis.timestamp}`, font: 'Courier New', size: 18 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: `input_hash: ${analysis.input_hash}`, font: 'Courier New', size: 18 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: `lens: ${analysis.lens}`, font: 'Courier New', size: 18 })],
    }),
    new Paragraph({
      children: [new TextRun({ text: `verdict: ${analysis.verdict}`, font: 'Courier New', size: 18 })],
    }),
    new Paragraph({
      spacing: { before: 300, after: 200 },
      children: [
        new TextRun({
          text: 'This report was generated by Klaritee Verify, a deterministic document verification tool. Outputs are for informational purposes and do not constitute legal, financial, or compliance advice. Findings are algorithmically derived and should be reviewed by qualified professionals before any decisions are made. Always perform independent verification of claims identified in this report.',
          font: 'Arial',
          size: 16,
          italics: true,
          color: '666666',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200 },
      children: [
        new TextRun({
          text: '© 2026 Klaritee Inc. All rights reserved.',
          font: 'Arial',
          size: 16,
          color: '666666',
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        children,
      },
    ],
  });

  return await Packer.toBuffer(doc);
}

function formatCodeAsTitle(code: string): string {
  return code
    .replace(/^EXEC_/, '')
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export default generateWordReport;