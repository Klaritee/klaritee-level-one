import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads its WebAssembly and data files from its own package folder at run time.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Files these routes read from disk at run time.
  outputFileTracingIncludes: {
    "/api/**/*": ["./migrations/*.sql"],
    "/downloads/klaritee-extension.zip": ["./browser-extension/**/*"],
    "/word-addin/manifest.xml": ["./word-addin/manifest.template.xml"],
  },
  async headers() {
    return [
      {
        // Office loads the task pane in an iframe inside Word's WebView2.
        // Remove any frame-blocking headers for this route only.
        source: "/word-addin",
        headers: [
          { key: "X-Frame-Options", value: "ALLOWALL" },
          { key: "Content-Security-Policy", value: "frame-ancestors *" },
        ],
      },
    ];
  },
};

export default nextConfig;
