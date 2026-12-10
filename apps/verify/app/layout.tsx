import type { Viewport } from "next";

import { fontClassName } from "./fonts";
import ThemeProvider, {
  type ThemeMode,
} from "./providers/ThemeProvider";

/**
 * Stated rather than inherited. Next emits a default viewport, but the whole
 * of the responsive layer depends on this one tag: without it a phone lays the
 * page out at 980px and scales it down, and every media query in the app is
 * measuring a viewport nobody is looking at.
 *
 * `viewportFit: "cover"` lets full-bleed dark surfaces reach the edges on a
 * notched device instead of sitting in letterbox bars.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Executive Verify is now a light-only experience.
  const initialTheme: ThemeMode = "light";

  return (
    <html
        lang="en"
        data-theme={initialTheme}
        style={{ colorScheme: initialTheme === "light" ? "light" : "dark" }}
      >
        <head>
          <style>{`
            ::-webkit-scrollbar { width: 6px; height: 6px; }
            ::-webkit-scrollbar-track { background: #f5f3ee; }
            ::-webkit-scrollbar-thumb { background: #c8c0b0; border-radius: 3px; }
            * { scrollbar-width: thin; scrollbar-color: #c8c0b0 #f5f3ee; }
          `}</style>
        </head>
        <body className={fontClassName} style={{ margin: 0 }}>
          <ThemeProvider initialTheme={initialTheme}>
            {children}
          </ThemeProvider>
        </body>
    </html>
  );
}
