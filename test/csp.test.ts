import * as fs from 'fs';
import { JSDOM } from 'jsdom';
import { expect, test } from 'vitest';

const { document } = new JSDOM(fs.readFileSync('index.html', 'utf-8')).window;
const content = document.querySelector('meta[http-equiv="Content-Security-Policy"]')!.getAttribute('content')!;
const policy = Object.fromEntries(content.split(';').map(directive => {
  const [name, ...sources] = directive.trim().split(/\s+/);
  return [name, sources];
}));

test('only scripts shipped with the app are run', () => {
  expect(policy['default-src']).toEqual(["'self'"]);
  expect(policy['script-src']).toEqual(["'self'"]);
});

test('nothing is loaded from other hosts', () => {
  expect(Object.values(policy).flat().filter(source => !["'self'", "'unsafe-inline'", 'data:', 'blob:'].includes(source))).toEqual([]);
});

// The policy would block them
test('the page has no inline scripts', () => {
  expect([...document.scripts].filter(script => script.src == '')).toEqual([]);
});
