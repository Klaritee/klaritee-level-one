"use client";

import React from "react";
import type { ContractModel } from "@/app/lib/verify/lenses/contract/types";
import StatCard from "@/app/components/ui/StatCard";
import styles from "@/app/styles/ui.module.css";

export default function ContractQuickFacts({ model }: { model: ContractModel }) {
  return (
    <div className={styles.statsGrid}>
      <StatCard label="Sections" value={model.sections.length} />
      <StatCard label="Definitions" value={model.definitions.length} />
      <StatCard label="Obligations" value={model.obligations.length} />
      <StatCard label="Timeline events" value={model.timelineEvents.length} />
      <StatCard label="Economics" value={model.economics.length} />
      <StatCard label="Cross references" value={model.crossReferences.length} />
    </div>
  );
}
