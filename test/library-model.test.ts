import { beforeEach, describe, expect, test, vi } from 'vitest';
import LibraryModel, { LIBRARY_VERSION } from '../src/renderer/library-model';
import { AnchorNode, Node } from '../src/renderer/node';
import Timestamp from '../src/renderer/timestamp';

const DATE = '2022-08-01T12:34:56.123456789+09:00';
const THIS_INSTANCE = 'this-instance';

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => { });
  vi.stubGlobal('bridge', {
    getInstanceID: async () => THIS_INSTANCE,
    getHostname: async () => 'host',
    getUsername: async () => 'user',
    now: async () => 1_700_000_000_123_456_789n,
  });
});

// Loads a library the way the app does, and waits for the initialization to finish
async function load(data: unknown) {
  const library = new LibraryModel();
  // The constructor starts initializing a blank library, which must not interfere
  await flush();
  library.initializeFromJSON(JSON.stringify(data));
  await flush();
  return library;
}

function flush() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

function save(library: LibraryModel) {
  return JSON.parse(library.toJSON());
}

function text(id: string, content: unknown, rest: object = {}) {
  return { type: 'text', id, content, created: DATE, modified: DATE, ...rest };
}

function tree(...children: object[]) {
  return [
    { type: 'directory', id: 'master', children },
    { type: 'directory', id: 'trash', children: [] },
  ];
}

function root(...children: object[]) {
  return { type: 'directory', id: 'root', children: tree(...children) };
}

describe('current version', () => {
  const data = {
    nodes: root(
      {
        type: 'directory', id: 'dir', name: 'dir', created: DATE, modified: DATE, children: [
          text('a', ['plain', { type: 'bold', children: ['bold'] }], { tags: ['tag'], list: 'ordered', children: [] }),
        ]
      },
      {
        type: 'anchor', id: 'b', created: DATE, modified: DATE, children: [],
        contentURL: 'https://example.com/', contentType: 'text/html', contentAccessed: DATE, contentModified: '2022-08-01',
      },
      { type: 'canvas', id: 'c', created: DATE, modified: DATE, children: [], fileID: 'f1', previewFileID: 'f2' },
    ),
    files: [{ id: 'f1', type: 'application/json', accessed: DATE, modified: DATE }, { id: 'f2', type: 'image/svg+xml' }],
    tags: [{ id: 'tag', name: 'Tag', color: '#123456' }],
    instances: [{ id: 'other', hostname: 'h', username: 'u', createdAt: DATE, updatedAt: DATE }],
    version: LIBRARY_VERSION,
  };

  test('is saved back without losing or altering anything', async () => {
    const saved = save(await load(data));
    const { instances, ...rest } = saved;
    const { instances: originalInstances, ...originalRest } = data;

    expect(rest).toEqual(originalRest);
    expect(instances[0]).toEqual(originalInstances[0]);
    expect(instances).toHaveLength(2);
    expect(instances[1]).toMatchObject({ id: THIS_INSTANCE, hostname: 'host', username: 'user' });
  });

  test('is stable when saved and loaded repeatedly', async () => {
    const once = save(await load(data));
    expect(save(await load(once))).toEqual(once);
  });

  test('restores timestamps and the memoized tree structure', async () => {
    const library = await load(data);
    const a = library.getNode('a');

    expect(a.created).toBeInstanceOf(Timestamp);
    expect(a.created!.asString()).toBe(DATE);
    expect((library.getNode('b') as AnchorNode).contentAccessed).toBeInstanceOf(Timestamp);
    expect(a.parent).toBe(library.getNode('dir'));
    expect(a.depth).toBe(3);
    expect(['root', 'master', 'dir', 'a', 'b', 'c', 'trash'].map(id => library.getNode(id).index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  test('is rejected if it is newer than the app', async () => {
    const library = new LibraryModel();
    await expect(library.initializeFromJSON(JSON.stringify({ ...data, version: LIBRARY_VERSION + 1 }))).rejects.toThrow('not compatible');
  });
});

describe('migration', () => {
  test('from version 5: a flat list becomes a tree ordered by index', async () => {
    const library = await load({
      nodes: [
        text('second', '2', { index: 1 }),
        text('first', '1', { index: 0 }),
        { type: 'directory', id: 'dir', name: 'dir', created: DATE, modified: DATE, index: 2 },
        text('inner-2', 'i2', { index: 4, parentID: 'dir' }),
        text('inner-1', 'i1', { index: 3, parentID: 'dir' }),
        text('deleted', 'x', { index: 5, parentID: 'trash' }),
      ],
      files: [],
      tags: [],
      version: 5,
    });
    const ids = (nodes: Node[]) => nodes.map(n => n.id);

    expect(ids(library.getNode('master').children)).toEqual(['first', 'second', 'dir']);
    expect(ids(library.getNode('dir').children)).toEqual(['inner-1', 'inner-2']);
    expect(ids(library.getNode('trash').children)).toEqual(['deleted']);

    const saved = save(library);
    expect(saved.version).toBe(LIBRARY_VERSION);
    expect(saved.nodes.children[0].children[0]).toEqual(text('first', ['1'], { children: [] }));
  });

  test('from version 9: text, heading and quote contents become inline nodes', async () => {
    const library = await load({
      nodes: tree(
        text('t', 'text', { children: [] }),
        text('h', 'heading', { type: 'heading', children: [text('q', 'quote', { type: 'quote', children: [] })] }),
        { type: 'math', id: 'm', expression: 'x', created: DATE, modified: DATE, children: [] },
      ),
      files: [],
      tags: [],
      version: 9,
    });

    expect(library.getNode('t')).toMatchObject({ content: ['text'] });
    expect(library.getNode('h')).toMatchObject({ content: ['heading'] });
    expect(library.getNode('q')).toMatchObject({ content: ['quote'] });
    expect(library.getNode('m')).not.toHaveProperty('content');
  });

  test('from version 10: nodes get a root, and contents are not wrapped again', async () => {
    const library = await load({ nodes: tree(text('t', ['text'], { children: [] })), files: [], tags: [], version: 10 });

    expect(library.nodes.get().id).toBe('root');
    expect(library.getNode('t')).toMatchObject({ content: ['text'] });
  });

  test('from version 11: text-embed is renamed to code', async () => {
    const library = await load({
      nodes: root({ type: 'text-embed', id: 'e', fileID: 'f', created: DATE, modified: DATE, children: [] }),
      files: [{ id: 'f', type: 'text/plain' }],
      tags: [],
      version: 11,
    });

    expect(library.getNode('e')).toMatchObject({ type: 'code', fileID: 'f' });
  });

  test('from version 15: tags without a color get one', async () => {
    const library = await load({
      nodes: root(),
      files: [],
      tags: [{ id: '1', name: 'none' }, { id: '2', name: 'red', color: '#ff0000' }],
      devices: [],
      version: 15,
    });

    expect(library.getTag('1')!.color).toMatch(/^#[0-9a-f]{6}$/);
    expect(library.getTag('2')!.color).toBe('#ff0000');
  });

  test('from version 16: devices are renamed to instances', async () => {
    const saved = save(await load({
      nodes: root(),
      files: [],
      tags: [],
      devices: [{ id: 'd', name: 'old-host', registeredAt: DATE }],
      version: 16,
    }));

    expect(saved).not.toHaveProperty('devices');
    expect(saved.instances[0]).toEqual({ id: 'd', hostname: 'old-host', username: '(unknown)', createdAt: DATE, updatedAt: DATE });
  });
});
