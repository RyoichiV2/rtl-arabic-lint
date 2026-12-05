'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const PRESENTATION_FORMS_RE = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;
const BIDI_CONTROL_RE = /[\u202A-\u202E\u2066-\u2069]/;
const ZERO_WIDTH_RE = /[\u200B\u200E\u200F]/;

const SUPPORTED_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.css',
  '.scss',
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.vue',
  '.svelte',
  '.json',
  '.md'
]);

const CSS_PHYSICAL_RULES = [
  { pattern: /\bmargin-left\s*:/i, suggestion: 'margin-inline-start' },
  { pattern: /\bmargin-right\s*:/i, suggestion: 'margin-inline-end' },
  { pattern: /\bpadding-left\s*:/i, suggestion: 'padding-inline-start' },
  { pattern: /\bpadding-right\s*:/i, suggestion: 'padding-inline-end' },
  { pattern: /\bborder-left\s*:/i, suggestion: 'border-inline-start' },
  { pattern: /\bborder-right\s*:/i, suggestion: 'border-inline-end' },
  { pattern: /\btext-align\s*:\s*left\b/i, suggestion: 'text-align: start' },
  { pattern: /\btext-align\s*:\s*right\b/i, suggestion: 'text-align: end' },
  { pattern: /\bfloat\s*:\s*left\b/i, suggestion: 'float: inline-start' },
  { pattern: /\bfloat\s*:\s*right\b/i, suggestion: 'float: inline-end' }
];

function lintContent(filePath, content, options = {}) {
  const checkCssLogical = options.checkCssLogical !== false;
  const ext = path.extname(filePath).toLowerCase();
  const issues = [];
  const lines = content.split(/\r?\n/);

  if ((ext === '.html' || ext === '.htm') && ARABIC_CHAR_RE.test(content)) {
    const htmlTagMatch = content.match(/<html\b([^>]*)>/i);
    if (htmlTagMatch) {
      const attrs = htmlTagMatch[1];
      const lineIndex = content.slice(0, htmlTagMatch.index).split(/\r?\n/).length;

      if (!/\bdir\s*=\s*["']rtl["']/i.test(attrs)) {
        issues.push({
          file: filePath,
          line: lineIndex,
          severity: 'error',
          rule: 'html-missing-rtl',
          message: 'HTML file contains Arabic text but <html> tag is missing dir="rtl".'
        });
      }

      if (!/\blang\s*=\s*["']ar(-[A-Za-z]+)?["']/i.test(attrs)) {
        issues.push({
          file: filePath,
          line: lineIndex,
          severity: 'warning',
          rule: 'html-missing-lang-ar',
          message: 'HTML file contains Arabic text but <html> tag is missing lang="ar".'
        });
      }
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const line = lines[i];

    if (PRESENTATION_FORMS_RE.test(line)) {
      issues.push({
        file: filePath,
        line: lineNum,
        severity: 'error',
        rule: 'arabic-presentation-forms',
        message:
          'Found Arabic Presentation Forms (U+FB50-U+FDFF / U+FE70-U+FEFF). Use standard Unicode Arabic (U+0600-U+06FF) so search and screen readers work.'
      });
    }

    if (BIDI_CONTROL_RE.test(line)) {
      issues.push({
        file: filePath,
        line: lineNum,
        severity: 'warning',
        rule: 'bidi-control-character',
        message:
          'Found invisible Bidi control/override character (e.g., LRE/RLE/LRO/RLO/LRI/RLI). Prefer explicit HTML dir attributes or CSS unicode-bidi.'
      });
    }

    if (ZERO_WIDTH_RE.test(line)) {
      issues.push({
        file: filePath,
        line: lineNum,
        severity: 'warning',
        rule: 'invisible-zero-width-char',
        message: 'Found invisible zero-width or directional mark character (U+200B/U+200E/U+200F) that may cause unexpected rendering.'
      });
    }

    if (i > 0 && line.includes('\uFEFF')) {
      issues.push({
        file: filePath,
        line: lineNum,
        severity: 'warning',
        rule: 'unexpected-bom',
        message: 'Found unexpected UTF-8 BOM (U+FEFF) in the middle of the file.'
      });
    }

    if (checkCssLogical && (ext === '.css' || ext === '.scss')) {
      for (const rule of CSS_PHYSICAL_RULES) {
        if (rule.pattern.test(line)) {
          issues.push({
            file: filePath,
            line: lineNum,
            severity: 'warning',
            rule: 'css-logical-property',
            message: `Physical CSS property detected; prefer logical property "${rule.suggestion}" for proper RTL support.`
          });
        }
      }
    }
  }

  if (ext === '.json') {
    try {
      const parsed = JSON.parse(content);
      checkJsonPlaceholders(filePath, parsed, issues);
    } catch {
      issues.push({
        file: filePath,
        line: 1,
        severity: 'error',
        rule: 'invalid-json',
        message: 'Failed to parse JSON file.'
      });
    }
  }

  return issues;
}

function checkJsonPlaceholders(filePath, node, issues) {
  if (typeof node === 'string') {
    if (ARABIC_CHAR_RE.test(node)) {
      const openBraces = (node.match(/\{/g) || []).length;
      const closeBraces = (node.match(/\}/g) || []).length;
      if (openBraces !== closeBraces) {
        issues.push({
          file: filePath,
          line: 1,
          severity: 'error',
          rule: 'unbalanced-placeholder',
          message: `Unbalanced curly braces in Arabic locale string: "${node.slice(0, 60)}"`
        });
      }
    }
    return;
  }

  if (Array.isArray(node)) {
    for (const item of node) {
      checkJsonPlaceholders(filePath, item, issues);
    }
    return;
  }

  if (node && typeof node === 'object') {
    for (const value of Object.values(node)) {
      checkJsonPlaceholders(filePath, value, issues);
    }
  }
}

function collectFiles(rootDir, ignoreSet) {
  const results = [];

  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (ignoreSet.has(entry.name)) {
        continue;
      }
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && SUPPORTED_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        results.push(fullPath);
      }
    }
  }

  const stat = fs.statSync(rootDir);
  if (stat.isFile()) {
    return [rootDir];
  }
  walk(rootDir);
  return results;
}

function scanPath(targetPath, options = {}) {
  const ignoreSet = new Set(options.ignore || ['node_modules', '.git', 'dist', 'build', '.next', 'coverage']);
  const files = collectFiles(targetPath, ignoreSet);
  const allIssues = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const relPath = path.relative(process.cwd(), file) || file;
    const issues = lintContent(relPath, content, options);
    allIssues.push(...issues);
  }

  return {
    filesScanned: files.length,
    issues: allIssues,
    errorsCount: allIssues.filter((i) => i.severity === 'error').length,
    warningsCount: allIssues.filter((i) => i.severity === 'warning').length
  };
}

module.exports = {
  lintContent,
  collectFiles,
  scanPath
};
