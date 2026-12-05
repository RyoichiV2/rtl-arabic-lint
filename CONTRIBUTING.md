# Contributing to Arabic & RTL Lint

Thank you for your interest in improving Arabic & RTL support across open-source projects!

## Ways to Contribute

- **Add new lint rules**: e.g., detecting hardcoded `left`/`right` Tailwind classes, unescaped RTL punctuation, or mixed numeral systems.
- **Add framework support**: e.g., JSX/TSX `dir` prop checks for React/Next.js or Vue template directives.
- **Improve tests & documentation**: Add edge-case tests in `test/checker.test.js` or translate docs.

## Local Development

1. Fork and clone the repository.
2. Make sure you have Node.js 18+ installed (no `npm install` needed—zero dependencies!).
3. Run the test suite:
   ```bash
   npm test
   ```
4. Open a Pull Request describing your change and tests.
