'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { lintContent } = require('../src/checker');

test('passes valid Arabic HTML with dir="rtl" and lang="ar"', () => {
  const html = '<!doctype html>\n<html lang="ar" dir="rtl">\n<body><h1>مرحباً بكم</h1></body>\n</html>';
  const issues = lintContent('index.html', html);
  assert.equal(issues.length, 0);
});

test('flags Arabic HTML missing dir="rtl" and lang="ar"', () => {
  const html = '<html>\n<body><h1>مرحباً بكم</h1></body>\n</html>';
  const issues = lintContent('index.html', html);
  assert.equal(issues.length, 2);
  assert.equal(issues[0].rule, 'html-missing-rtl');
  assert.equal(issues[0].severity, 'error');
  assert.equal(issues[1].rule, 'html-missing-lang-ar');
  assert.equal(issues[1].severity, 'warning');
});

test('ignores English-only HTML without dir="rtl"', () => {
  const html = '<html lang="en"><body><h1>Hello World</h1></body></html>';
  const issues = lintContent('en.html', html);
  assert.equal(issues.length, 0);
});

test('flags Arabic Presentation Forms as errors', () => {
  const shaped = '\uFEE3\uFEAE\uFEA3\uFE92\uFE8E';
  const text = `{"title": "${shaped}"}`;
  const issues = lintContent('ar.json', text);
  assert.equal(issues.some((i) => i.rule === 'arabic-presentation-forms' && i.severity === 'error'), true);
});

test('flags Bidi override control characters as warnings', () => {
  const text = 'const label = "مرحبا \u202E";';
  const issues = lintContent('app.js', text);
  assert.equal(issues.some((i) => i.rule === 'bidi-control-character' && i.severity === 'warning'), true);
});

test('warns on physical CSS properties when checkCssLogical is enabled', () => {
  const css = '.card {\n  margin-left: 16px;\n  text-align: right;\n}';
  const issues = lintContent('styles.css', css, { checkCssLogical: true });
  assert.equal(issues.length, 2);
  assert.equal(issues[0].rule, 'css-logical-property');
});

test('skips CSS logical check when checkCssLogical is false', () => {
  const css = '.card { margin-left: 16px; }';
  const issues = lintContent('styles.css', css, { checkCssLogical: false });
  assert.equal(issues.length, 0);
});

test('flags unbalanced placeholders in Arabic JSON locale files', () => {
  const json = JSON.stringify({ greeting: 'أهلاً {name' });
  const issues = lintContent('locales/ar.json', json);
  assert.equal(issues.some((i) => i.rule === 'unbalanced-placeholder' && i.severity === 'error'), true);
});
