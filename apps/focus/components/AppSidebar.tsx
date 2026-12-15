"use client";

import Link from "next/link";
import { BookOpen, Building2, CircleHelp, PanelLeftClose, Plus, Puzzle, Settings } from "lucide-react";

type AppSidebarProps = {
  /** Resets the dashboard in place. Ignored when newAnalysisHref is set. */
  onNewAnalysis?: () => void;
  onCollapse?: () => void;
  /**
   * Marks the current destination. Omitted on /app, which renders exactly as
   * before.
   */
  activeItem?: "extensions" | "guide" | "founding-firm" | "faq" | "settings";
  /**
   * When set, New Analysis navigates instead of resetting in place. Pages that
   * are not the dashboard cannot reset it, so they link back to it.
   */
  newAnalysisHref?: string;
};

const NAV_ITEM_BASE =
  "w-full min-h-11 px-3 flex items-center gap-3 rounded-lg text-sm";
const NAV_ITEM_IDLE = `${NAV_ITEM_BASE} text-white/60 hover:bg-white/[0.06] hover:text-white transition-colors`;
const NAV_ITEM_ACTIVE = `${NAV_ITEM_BASE} bg-white/[0.10] text-white font-medium transition-colors`;

export default function AppSidebar({
  onNewAnalysis,
  onCollapse,
  activeItem,
  newAnalysisHref,
}: AppSidebarProps) {
  return (
    <aside className="h-full w-full flex flex-col bg-[#11100f] text-white">
      <div className="flex items-start justify-between gap-3 px-4 pt-5 pb-6">
        <div className="text-[28px] leading-none font-normal tracking-[-0.035em] text-[#f7f4ee]" style={{ fontFamily: "var(--focus-ui-font)" }}>
          Klaritee
        </div>

        {onCollapse ? (
          <button
            type="button"
            onClick={onCollapse}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-white/65 hover:bg-white/[0.07] hover:text-white transition-colors"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-[18px] h-[18px]" />
          </button>
        ) : null}
      </div>

      <nav className="px-3" aria-label="Primary navigation">
        {newAnalysisHref ? (
          <Link
            href={newAnalysisHref}
            className="w-full min-h-11 px-3 flex items-center gap-3 rounded-lg text-white text-sm font-medium text-left hover:bg-white/[0.06] transition-colors"
          >
            <Plus className="w-[18px] h-[18px]" />
            <span>New Analysis</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={onNewAnalysis}
            className="w-full min-h-11 px-3 flex items-center gap-3 rounded-lg text-white text-sm font-medium text-left hover:bg-white/[0.06] transition-colors"
          >
            <Plus className="w-[18px] h-[18px]" />
            <span>New Analysis</span>
          </button>
        )}
        <Link
          href="/downloads"
          className={activeItem === "extensions" ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}
          aria-label="Extensions"
          aria-current={activeItem === "extensions" ? "page" : undefined}
          style={{ marginTop: "8px" }}
        >
          <Puzzle className="w-[18px] h-[18px]" />
          <span>Extensions</span>
        </Link>
        <Link
          href="/guide"
          className={activeItem === "guide" ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}
          aria-label="Guide"
          aria-current={activeItem === "guide" ? "page" : undefined}
        >
          <BookOpen className="w-[18px] h-[18px]" />
          <span>Guide</span>
        </Link>
      </nav>

      <div className="mt-auto px-3 pb-4 space-y-1">
        <Link
          href="/founding-firm"
          className={activeItem === "founding-firm" ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}
          aria-label="Founding Firm"
          aria-current={activeItem === "founding-firm" ? "page" : undefined}
        >
          <Building2 className="w-[18px] h-[18px]" />
          <span>Founding Firm</span>
        </Link>

        <Link
          href="/faq"
          className={activeItem === "faq" ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}
          aria-label="FAQ"
          aria-current={activeItem === "faq" ? "page" : undefined}
        >
          <CircleHelp className="w-[18px] h-[18px]" />
          <span>FAQ</span>
        </Link>

        <Link
          href="/settings"
          className={activeItem === "settings" ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}
          aria-label="Settings"
          aria-current={activeItem === "settings" ? "page" : undefined}
        >
          <Settings className="w-[18px] h-[18px]" />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}
