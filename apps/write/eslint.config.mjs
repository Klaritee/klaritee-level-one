import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // src/ and tests/ are copied byte for byte from the engine's source commit
    // (see RELEASE_MANIFEST.json). They are not edited for this release, so
    // their existing `any` types and `require` calls are reported as warnings
    // on every run rather than hidden. Release code (app/, lib/, components/,
    // scripts/) is held to the full rule set.
    files: ["src/**/*.ts", "tests/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-require-imports": "warn",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
  ]),
]);

export default eslintConfig;
