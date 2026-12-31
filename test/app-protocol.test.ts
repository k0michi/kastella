import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { APP_URL, createAppHandler } from '../src/main/app-protocol';

let directory: string;
let handler: ReturnType<typeof createAppHandler>;

beforeAll(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'kastella-test-'));
  await fs.mkdir(path.join(directory, 'renderer/assets'), { recursive: true });
  await fs.mkdir(path.join(directory, 'renderer-secret'));
  await fs.writeFile(path.join(directory, 'renderer/index.html'), 'page');
  await fs.writeFile(path.join(directory, 'renderer/assets/a b.js'), 'script');
  await fs.writeFile(path.join(directory, 'renderer/assets/font.woff2'), 'font');
  await fs.writeFile(path.join(directory, 'secret.txt'), 'secret');
  await fs.writeFile(path.join(directory, 'renderer-secret/secret.txt'), 'secret');
  handler = createAppHandler(path.join(directory, 'renderer'));
});

afterAll(async () => {
  await fs.rm(directory, { recursive: true });
});

test.each([
  [APP_URL, 'page', 'text/html'],
  [APP_URL + '?a#b', 'page', 'text/html'],
  // Modules are not run with any other type
  ['kastella://app/assets/a%20b.js', 'script', 'text/javascript'],
  ['kastella://app/assets/font.woff2', 'font', 'font/woff2'],
])('serves %s', async (url, content, type) => {
  const response = await handler(new Request(url));
  expect(response.status).toBe(200);
  expect(await response.text()).toBe(content);
  expect(response.headers.get('content-type')).toBe(type);
});

test.each([
  ['a missing file', 'kastella://app/missing.js'],
  ['a directory', 'kastella://app/assets'],
  ['the root', 'kastella://app/'],
  ['another host', 'kastella://attacker/index.html'],
  ['a file outside', 'kastella://app/..%2fsecret.txt'],
  ['a file outside, on Windows', 'kastella://app/..%5csecret.txt'],
  ['a sibling with the same prefix', 'kastella://app/..%2frenderer-secret/secret.txt'],
  ['a malformed path', 'kastella://app/%ff'],
  ['a null byte', 'kastella://app/index.html%00'],
])('does not serve %s', async (_, url) => {
  const response = await handler(new Request(url));
  expect(response.status).toBe(404);
  expect(await response.text()).toBe('');
});
