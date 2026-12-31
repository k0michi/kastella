import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { readLibraryFile, writeLibraryFile } from '../src/main/library-file';

let root: string;
let library: string;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'kastella-test-'));
  library = path.join(root, 'library');
});

afterEach(async () => {
  await fs.rm(root, { recursive: true });
});

test('reads what was written, and leaves no temporary file', async () => {
  await writeLibraryFile(library, 'first');
  await writeLibraryFile(library, 'second');
  expect(await readLibraryFile(library, true)).toBe('second');
  expect(await fs.readdir(library)).toEqual(['data.json']);
});

test('a missing file is a new library', async () => {
  expect(await readLibraryFile(library, true)).toBeNull();
  await fs.mkdir(library);
  expect(await readLibraryFile(library, false)).toBeNull();
});

test('a missing configured folder is an error', async () => {
  await expect(readLibraryFile(library, false)).rejects.toThrow('ENOENT');
});

test('an unreadable file is an error', async () => {
  await fs.mkdir(path.join(library, 'data.json'), { recursive: true });
  await expect(readLibraryFile(library, true)).rejects.toThrow();
});

test('concurrent writes finish in order', async () => {
  await Promise.all(['a', 'b', 'c'].map(c => writeLibraryFile(library, c.repeat(100_000))));
  expect(await readLibraryFile(library, true)).toBe('c'.repeat(100_000));
});

test('a failed write keeps the old content and does not block later writes', async () => {
  await writeLibraryFile(library, 'old');
  const temp = path.join(library, 'data.json.tmp');
  await fs.mkdir(temp);
  await expect(writeLibraryFile(library, 'new')).rejects.toThrow();
  expect(await readLibraryFile(library, true)).toBe('old');
  await fs.rmdir(temp);
  await writeLibraryFile(library, 'new');
  expect(await readLibraryFile(library, true)).toBe('new');
});
