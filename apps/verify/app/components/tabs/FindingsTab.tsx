// @ts-nocheck
"use client";

import React from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import type { ExecutiveConsumerViewModel } from "@/app/lib/consumer/executiveViewModel";
import { ActionBuckets, CalibratedActionBuckets } from "../EvalComponents";

interface FindingsTabProps {
  result: ExecEvaluation;
  actionBucketsRef: React.RefObject<HTMLDivElement | null>;
  onFindingClick: (occurrenceId: string) => void;
  onSwitchToDocument?: () => void;
  executiveView?: ExecutiveConsumerViewModel | null;
}

export default function FindingsTab({ result, actionBucketsRef, onFindingClick, onSwitchToDocument, executiveView }: FindingsTabProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div ref={actionBucketsRef}>
        {executiveView ? (
          <CalibratedActionBuckets
            executiveView={executiveView}
            onFindingClick={onFindingClick}
            onSwitchToDocument={onSwitchToDocument}
          />
        ) : (
          <ActionBuckets reasons={result.reasons} onFindingClick={onFindingClick} onSwitchToDocument={onSwitchToDocument} />
        )}
      </div>
    </div>
  );
}
