import * as http from 'http';
import { AddressInfo } from 'net';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { fetchFile, fetchMeta } from '../src/main/fetch';

const HTML = `<html><head>
  <title>Short</title>
  <meta property="og:title" content=" Longer title ">
  <meta name="description" content="Description">
  <meta property="og:image" content="https://example.com/image.png">
</head></html>`;

const MODIFIED = 'Wed, 21 Oct 2015 07:28:00 GMT';
// "日本" in Shift_JIS
const SHIFT_JIS = Buffer.concat([Buffer.from('<title>'), Buffer.from([0x93, 0xfa, 0x96, 0x7b]), Buffer.from('</title>')]);

const responses: Record<string, [http.OutgoingHttpHeaders, string | Buffer]> = {
  '/page': [{ 'content-type': 'text/html; charset=utf-8', 'last-modified': MODIFIED }, HTML],
  '/shift-jis': [{ 'content-type': 'text/html; charset=Shift_JIS' }, SHIFT_JIS],
  '/xhtml': [{ 'content-type': 'application/xml' }, '<html><head><title>XHTML</title></head></html>'],
  '/image': [{ 'content-type': 'image/png' }, Buffer.from([1, 2, 3])],
};

let userAgent: string | undefined;
let base: string;

const server = http.createServer((request, response) => {
  userAgent = request.headers['user-agent'];

  if (request.url == '/redirect') {
    response.writeHead(302, { location: '/page' }).end();
    return;
  }

  const [headers, body] = responses[request.url!];
  response.writeHead(200, headers).end(body);
});

beforeAll(async () => {
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.close();
});

test('reads the metadata of a page', async () => {
  expect(await fetchMeta(`${base}/page`)).toEqual({
    url: `${base}/page`,
    type: 'text/html',
    title: 'Longer title',
    description: 'Description',
    imageURL: 'https://example.com/image.png',
    modified: '2015-10-21T07:28:00Z',
  });
  expect(userAgent).toBe('WhatsApp/2');
});

test('follows redirects', async () => {
  expect((await fetchMeta(`${base}/redirect`)).url).toBe(`${base}/page`);
});

test('decodes the declared charset', async () => {
  expect((await fetchMeta(`${base}/shift-jis`)).title).toBe('日本');
});

test('reads XHTML served as XML', async () => {
  expect((await fetchMeta(`${base}/xhtml`)).title).toBe('XHTML');
});

test('returns only the type of other files', async () => {
  expect(await fetchMeta(`${base}/image`)).toEqual({ url: `${base}/image`, type: 'image/png' });
});

test('downloads a file', async () => {
  const file = await fetchFile(`${base}/image`);
  expect(file).toMatchObject({ url: `${base}/image`, type: 'image/png' });
  expect(file.data).toEqual(new Uint8Array([1, 2, 3]));
});
