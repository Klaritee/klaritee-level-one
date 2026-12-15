"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { PanelLeft } from "lucide-react";
import AppSidebar from "@/components/AppSidebar";

type SidebarProps = Omit<ComponentProps<typeof AppSidebar>, "onCollapse">;

/**
 * The Focus workspace frame: the collapsible sidebar and the page beside it.
 * Shared by the dashboard and the public sample results, so both render the
 * same workspace.
 *
 * Until the reader opens or closes it, the sidebar follows the screen size:
 * shown beside the page on desktop, closed on phones and tablets. That choice
 * is made in CSS, so the first paint is already correct on every screen.
 */
export default function WorkspaceShell({
  sidebar,
  children,
}: {
  sidebar: SidebarProps;
  children: ReactNode;
}) {
  // null: follow the screen size. true or false: the reader's choice.
  const [open, setOpen] = useState<boolean | null>(null);

  const panelVisibility =
    open === null ? "hidden lg:block" : open ? "block" : "hidden";
  const expandVisibility = open === null ? "lg:hidden" : "";

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-black/25 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      ) : null}
      <div
        className={`${panelVisibility} fixed inset-y-0 left-0 z-40 w-[240px] lg:static lg:z-auto lg:shrink-0`}
      >
        <AppSidebar {...sidebar} onCollapse={() => setOpen(false)} />
      </div>

      {open ? null : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`${expandVisibility} fixed top-4 left-4 z-50 w-10 h-10 inline-flex items-center justify-center rounded-lg border border-black/10 bg-white/90 text-foreground shadow-sm hover:bg-white transition-colors`}
          aria-label="Expand sidebar"
          title="Expand sidebar"
        >
          <PanelLeft className="w-[19px] h-[19px]" />
        </button>
      )}

      {children}
    </div>
  );
}
