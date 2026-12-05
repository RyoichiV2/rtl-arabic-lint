#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { scanPath } = require('./checker');

function getInput(name, fallback) {
  const envKey = `INPUT_${name.replace(/ /g, '_').toUpperCase()}`;
  const val = process.env[envKey];
  return val !== undefined && val !== '' ? val : fallback;
}

function setOutput(name, value) {
  const outputFile = process.env.GITHUB_OUTPUT;
  if (outputFile) {
    fs.appendFileSync(outputFile, `${name}=${value}\n`, 'utf8');
  }
}

function writeSummary(result) {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryFile) return;

  const lines = [
    '## Arabic & RTL Lint Summary',
    '',
    `- **Files scanned:** ${result.filesScanned}`,
    `- **Errors:** ${result.errorsCount}`,
    `- **Warnings:** ${result.warningsCount}`,
    ''
  ];

  if (result.issues.length > 0) {
    lines.push('| Severity | File | Line | Rule | Message |');
    lines.push('| :--- | :--- | :--- | :--- | :--- |');
    for (const issue of result.issues.slice(0, 50)) {
      const safeMsg = issue.message.replace(/\|/g, '\\|');
      lines.push(`| ${issue.severity} | \`${issue.file}\` | ${issue.line} | \`${issue.rule}\` | ${safeMsg} |`);
    }
  } else {
    lines.push('All scanned files passed Arabic & RTL checks cleanly.');
  }

  fs.appendFileSync(summaryFile, lines.join('\n') + '\n', 'utf8');
}

function run() {
  const targetPath = path.resolve(process.cwd(), getInput('path', process.argv[2] || '.'));
  const failOnError = getInput('fail-on-error', 'true').toLowerCase() === 'true';
  const checkCssLogical = getInput('check-css-logical', 'true').toLowerCase() === 'true';
  const ignoreRaw = getInput('ignore', 'node_modules,.git,dist,build,.next,coverage');
  const ignore = ignoreRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!fs.existsSync(targetPath)) {
    console.error(`::error::Target path does not exist: ${targetPath}`);
    process.exit(1);
  }

  const result = scanPath(targetPath, { checkCssLogical, ignore });

  for (const issue of result.issues) {
    const level = issue.severity === 'error' ? 'error' : 'warning';
    console.log(`::${level} file=${issue.file},line=${issue.line},title=${issue.rule}::${issue.message}`);
  }

  console.log(
    `\nArabic & RTL Lint: scanned ${result.filesScanned} file(s) — ${result.errorsCount} error(s), ${result.warningsCount} warning(s).`
  );

  setOutput('errors-count', result.errorsCount);
  setOutput('warnings-count', result.warningsCount);
  setOutput('files-scanned', result.filesScanned);
  writeSummary(result);

  if (failOnError && result.errorsCount > 0) {
    process.exit(1);
  }
}

run();
