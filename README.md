# Arabic & RTL Lint (`rtl-arabic-lint`)

A fast, **zero-dependency** GitHub Action and CLI tool that automatically checks your repository for common Arabic and right-to-left (RTL) bugs in HTML, CSS/SCSS, JavaScript/TypeScript, and JSON localization files.

## What It Checks

1. **Missing `dir="rtl"` & `lang="ar"` in HTML** — Flags HTML files containing Arabic characters where `<html>` is missing `dir="rtl"` (error) or `lang="ar"` (warning).
2. **Arabic Presentation Forms** — Detects broken shaped glyphs (`U+FB50–U+FDFF`, `U+FE70–U+FEFF`) that break search and screen readers, recommending standard Unicode Arabic (`U+0600–U+06FF`).
3. **Hidden Bidi & Zero-Width Characters** — Warns about stray Unicode bidirectional overrides (`LRE`, `RLE`, `LRO`, `RLO`, `LRI`, `RLI`) and invisible zero-width characters.
4. **Physical CSS Directional Properties** — Warns on `margin-left`, `padding-right`, `text-align: left`, etc., and suggests CSS Logical Properties (`margin-inline-start`, `text-align: start`).
5. **Unbalanced Placeholders in Arabic JSON Locales** — Catches broken `{variable}` placeholders in Arabic translation files.

## Usage in GitHub Actions

Add `.github/workflows/rtl-lint.yml` to your repository:

```yaml
name: Arabic & RTL Lint

on: [push, pull_request]

jobs:
  rtl-lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: RyoichiV2/rtl-arabic-lint@v1
        with:
          path: '.'
          fail-on-error: 'true'
          check-css-logical: 'true'
```

## Inputs

| Input | Default | Description |
| :--- | :--- | :--- |
| `path` | `.` | Root directory or file to scan |
| `fail-on-error` | `true` | Fail the workflow if any errors are found |
| `check-css-logical` | `true` | Warn on physical CSS directional properties |
| `ignore` | `node_modules,.git,dist,build,.next,coverage` | Comma-separated folder/file names to skip |

## Outputs

| Output | Description |
| :--- | :--- |
| `errors-count` | Number of errors found |
| `warnings-count` | Number of warnings found |
| `files-scanned` | Total number of files scanned |

## Run Locally

```bash
node src/index.js .
npm test
```
