"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { LogOut } from "lucide-react";
import { useState } from "react";

import styles from "./page.module.css";

/**
 * The parts of Settings that read the Clerk session. Rendered only when Clerk is configured
 * (lib/auth/mode.ts), because the Clerk hooks need ClerkProvider above them.
 */
export default function ClerkAccount({ variant }: { variant: "profile" | "actions" }) {
  const { user, isLoaded: userLoaded } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut({ redirectUrl: "/" });
    } catch {
      setSigningOut(false);
    }
  }

  if (variant === "actions") {
    return (
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          onClick={() => openUserProfile()}
        >
          Manage account
        </button>
        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={() => void handleSignOut()}
          disabled={signingOut}
        >
          <LogOut className={styles.inlineIcon} />
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    );
  }

  const displayName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    null;
  const email = user?.primaryEmailAddress?.emailAddress ?? null;
  const imageUrl = user?.imageUrl ?? null;
  const initials = (displayName || email || "?").slice(0, 1).toUpperCase();

  if (!userLoaded) return <p className={styles.note}>Loading account…</p>;
  if (!user) return <p className={styles.note}>Account information is unavailable.</p>;

  return (
    <>
      <div className={styles.profileRow}>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.avatar} src={imageUrl} alt="" />
        ) : (
          <div className={styles.avatarFallback} aria-hidden="true">
            {initials}
          </div>
        )}
        <div className={styles.profileText}>
          <p className={styles.profileName}>{displayName || "Signed in"}</p>
          {email ? <p className={styles.profileEmail}>{email}</p> : null}
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          onClick={() => openUserProfile()}
        >
          Manage account
        </button>
        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={() => void handleSignOut()}
          disabled={signingOut}
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </>
  );
}
