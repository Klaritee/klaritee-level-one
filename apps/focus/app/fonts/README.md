# Self-hosted fonts

These files are loaded with `next/font/local`, so building the site makes no
request to Google Fonts. Fetching fonts from Google at build time made
Turbopack builds fail intermittently, depending on the CSS Google returned.

Each file is the Latin subset of the font, taken unmodified from its
Fontsource 5.3.0 package on the npm registry. Every font is licensed under
the SIL Open Font License 1.1. The license is kept beside its files.

| Font               | Files                                         | Used by                        |
| ------------------ | --------------------------------------------- | ------------------------------ |
| Instrument Sans    | 400, 500, 600 normal                          | app/layout.tsx                 |
