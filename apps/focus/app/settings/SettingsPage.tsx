"use client";

import { PanelLeftOpen } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import AppSidebar from "@/components/AppSidebar";

import ApiAccessPanel from "./ApiAccessPanel";
import ClerkAccount from "./ClerkAccount";
import styles from "./page.module.css";

type SettingsSection =
  | "account"
  | "privacy"
  | "api-access"
  | "account-actions";

const SECTIONS: { id: SettingsSection; label: string }[] = [
  { id: "account", label: "Account" },
  { id: "privacy", label: "Privacy & Data" },
  { id: "api-access", label: "API Access" },
  { id: "account-actions", label: "Account Actions" },
];

/**
 * The section named in the address, such as /settings?section=api-access, read from the browser.
 * Null during prerender and when the address names no section this page has.
 */
function subscribeToNothing(): () => void {
  return () => {};
}
function useRequestedSection(): SettingsSection | null {
  return useSyncExternalStore(
    subscribeToNothing,
    () => (new URLSearchParams(window.location.search).get("section") === "api-access" ? "api-access" : null),
    () => null,
  );
}

export default function SettingsPage({ clerkEnabled }: { clerkEnabled: boolean }) {
  const requestedSection = useRequestedSection();
  const [chosenSection, setActiveSection] = useState<SettingsSection | null>(null);
  const sections = clerkEnabled ? SECTIONS : SECTIONS.filter((section) => section.id !== "account-actions");
  const wanted: SettingsSection = chosenSection ?? requestedSection ?? "account";
  const activeSection: SettingsSection = sections.some((section) => section.id === wanted) ? wanted : "account";
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <main className={isSidebarCollapsed ? styles.shellCollapsed : styles.shell}>
      {isSidebarCollapsed ? (
        <button
          type="button"
          className={styles.reopenButton}
          aria-label="Expand sidebar"
          onClick={() => setIsSidebarCollapsed(false)}
        >
          <PanelLeftOpen className={styles.navIcon} />
        </button>
      ) : null}

      <aside className={styles.sidebar} aria-label="Klaritee Focus navigation">
        <AppSidebar
          activeItem="settings"
          newAnalysisHref="/app"
          onCollapse={() => setIsSidebarCollapsed(true)}
        />
      </aside>

      <section className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>Settings</h1>
          <p className={styles.subtitle}>
            Manage your account, API access, and privacy.
          </p>
        </header>

        <div className={styles.layout}>
          <nav className={styles.sectionNav} aria-label="Settings sections">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                className={
                  activeSection === section.id
                    ? styles.sectionButtonActive
                    : styles.sectionButton
                }
                onClick={() => setActiveSection(section.id)}
              >
                {section.label}
              </button>
            ))}
          </nav>

          <div className={styles.panel}>
            {activeSection === "account" ? (
              <>
                <h2 className={styles.panelTitle}>Account</h2>
                {clerkEnabled ? (
                  <>
                    <p className={styles.panelLead}>
                      Your sign-in details from Clerk. Profile changes go through Manage account.
                    </p>
                    <ClerkAccount variant="profile" />
                  </>
                ) : (
                  <>
                    <p className={styles.panelLead}>
                      This is a local installation. Sign-in is off, and everything you do here belongs to a single local user.
                    </p>
                    <p className={styles.note}>
                      To add sign-in, set the Clerk keys described in SETUP.md and rebuild.
                    </p>
                  </>
                )}
              </>
            ) : null}

            {activeSection === "privacy" ? (
              <>
                <h2 className={styles.panelTitle}>Privacy & Data</h2>
                <p className={styles.panelLead}>
                  Klaritee Focus analyzes the contract you submit for the current review.
                </p>
                <div className={styles.privacyBlock}>
                  <div>
                    <h3>Your contracts</h3>
                    <p>Submitted contract text is processed for the analysis in front of you.</p>
                  </div>
                  <div>
                    <h3>Analysis</h3>
                    <p>Contract term recognition is deterministic and returns the same result for the same input.</p>
                  </div>
                  <div>
                    <h3>Account information</h3>
                    <p>
                      {clerkEnabled
                        ? "Sign-in details are managed by Clerk."
                        : "Sign-in is off. No account information is collected."}
                    </p>
                  </div>
                </div>
              </>
            ) : null}

            {activeSection === "api-access" ? <ApiAccessPanel /> : null}

            {clerkEnabled && activeSection === "account-actions" ? (
              <>
                <h2 className={styles.panelTitle}>Account Actions</h2>
                <p className={styles.panelLead}>
                  Manage your profile or sign out of Klaritee Focus.
                </p>
                <ClerkAccount variant="actions" />
              </>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
