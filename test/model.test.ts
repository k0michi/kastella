import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import LibraryModel, { LIBRARY_VERSION } from '../src/renderer/library-model';
import Model, { LibraryState } from '../src/renderer/model';

const valid = JSON.stringify({ nodes: LibraryModel.blankTree(), files: [], tags: [{ id: 't', name: 'old', color: '#fff' }], instances: [], version: LIBRARY_VERSION });
const writeLibrary = vi.fn(async (_: string) => { });
const readLibrary = vi.fn<() => Promise<string | null>>();

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => { });
  writeLibrary.mockClear();
  vi.stubGlobal('bridge', {
    readLibrary, writeLibrary,
    getInstanceID: async () => 'i', getHostname: async () => 'h', getUsername: async () => 'u',
    now: async () => 1_700_000_000_123_456_789n, setEdited: async () => { },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

async function editAndWait(model: Model) {
  model.library.createTag('new');
  await vi.advanceTimersByTimeAsync(10_000);
}

describe('does not save after a failed load', () => {
  test.each([
    ['broken JSON', valid.slice(0, -1)],
    ['an empty file', ''],
    ['an empty object', '{}'],
    ['missing nodes', JSON.stringify({ files: [], tags: [], instances: [], version: LIBRARY_VERSION })],
    ['missing files', JSON.stringify({ nodes: LibraryModel.blankTree(), tags: [], instances: [], version: LIBRARY_VERSION })],
    ['a newer version', JSON.stringify({ ...JSON.parse(valid), version: LIBRARY_VERSION + 1 })],
  ])('%s', async (_, json) => {
    readLibrary.mockResolvedValue(json);
    const model = new Model();
    await model.loadLibrary();
    expect(model.libraryState.get()).toBe(LibraryState.Failed);
    expect(model.libraryError).toBeTruthy();
    await editAndWait(model);
    expect(writeLibrary).not.toHaveBeenCalled();
  });

  test('a read error', async () => {
    readLibrary.mockRejectedValue(new Error('EACCES'));
    const model = new Model();
    await model.loadLibrary();
    expect(model.libraryState.get()).toBe(LibraryState.Failed);
    await editAndWait(model);
    expect(writeLibrary).not.toHaveBeenCalled();
  });
});

test('does not save while loading', async () => {
  readLibrary.mockReturnValue(new Promise(() => { }));
  const model = new Model();
  model.loadLibrary();
  await editAndWait(model);
  expect(writeLibrary).not.toHaveBeenCalled();
});

test.each([['an existing library', valid, ['old', 'new']], ['a new library', null, ['new']]])('saves %s', async (_, json, tags) => {
  readLibrary.mockResolvedValue(json);
  const model = new Model();
  await model.loadLibrary();
  expect(model.libraryState.get()).toBe(LibraryState.Ready);
  await editAndWait(model);
  expect(JSON.parse(writeLibrary.mock.lastCall![0]).tags.map((t: { name: string }) => t.name)).toEqual(tags);
});
