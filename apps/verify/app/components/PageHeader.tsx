"use client";

import React from "react";
import { UserButton } from "@clerk/nextjs";
import { useTheme } from "../providers/ThemeProvider";

export default function PageHeader() {
  const { theme, toggleTheme } = useTheme();

 return (
    <div style={{ marginBottom: 24 }} suppressHydrationWarning>
      <div className="header-row">
        <div>
          <h1
            className="page-title"
            style={{ fontWeight: 300, letterSpacing: "-0.02em", margin: 0 }}
          >
            <span style={{ fontWeight: 600 }}>Klaritee</span> Verify
          </h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <UserButton afterSignOutUrl="/sign-in">
            <UserButton.UserProfilePage
              label="Display"
              url="display"
              labelIcon={
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect
                    x="1"
                    y="2"
                    width="14"
                    height="10"
                    rx="1.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M5 14h6M8 12v2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              }
            >
              <div>
                <h1>Display</h1>
                <p>Choose your preferred appearance.</p>
                <button type="button" onClick={toggleTheme}>
                  {theme === "dark"
                    ? "Switch to Light mode"
                    : "Switch to Dark mode"}
                </button>
              </div>
            </UserButton.UserProfilePage>
            <UserButton.UserProfileLink
              label="API"
              url="/settings/keys"
              labelIcon={
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M10.5 1.5a3.5 3.5 0 0 0-2.83 5.54L2 12.71V15h2.29l5.67-5.67A3.5 3.5 0 1 0 10.5 1.5z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="11" cy="5" r="1" fill="currentColor" />
                </svg>
              }
            />
          </UserButton>
        </div>
      </div>
    </div>
  );
}