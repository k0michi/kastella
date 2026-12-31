// @vitest-environment jsdom
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';
import SVGImage from '../src/renderer/components/svg-image';
import { File } from '../src/renderer/node';
import { sanitizeSVG } from '../src/renderer/sanitize-svg';

function sanitize(content: string) {
  const element = document.createElement('div');
  element.innerHTML = sanitizeSVG(`<svg xmlns="http://www.w3.org/2000/svg">${content}</svg>`);
  return element;
}

test.each([
  ['script', '<script>alert(1)</script>'],
  ['event handler', '<rect onclick="alert(1)"/><image href="x" onerror="alert(1)"/>'],
  ['HTML in foreignObject', '<foreignObject><img src="x" onerror="alert(1)"/><iframe src="https://example.com/"></iframe></foreignObject>'],
  ['javascript: link', '<a href="javascript:alert(1)"><text>x</text></a>'],
  ['animation of a link', '<a><animate attributeName="href" values="javascript:alert(1)"/></a>'],
])('removes code: %s', (_, content) => {
  const { innerHTML } = sanitize(content);
  expect(innerHTML).toContain('<svg');
  expect(innerHTML).not.toMatch(/alert|<script|<iframe|\son\w+=/i);
});

test.each([
  ['href', 'https://example.com/a.svg#a'],
  ['xlink:href', 'https://example.com/a.svg#a'],
  ['href', 'data:image/svg+xml,x#a'],
])('<use> cannot refer to anything outside of the drawing: %s="%s"', (name, value) => {
  const use = sanitize(`<use ${name}="${value}"/>`).querySelector('use')!;
  expect(use.getAttributeNames()).toEqual([]);
});

test('keeps what Excalidraw needs', () => {
  const font = '@font-face { font-family: Virgil; src: url("data:font/woff2;base64,AAAA"); }';
  const element = sanitize(`
    <defs>
      <style class="style-fonts">${font}</style>
      <symbol id="image-a"><image href="data:image/png;base64,AAAA" width="100%" height="100%"></image></symbol>
      <clipPath id="frame"><rect width="10" height="10"></rect></clipPath>
    </defs>
    <mask id="mask"><rect fill="#fff" width="10" height="10"></rect></mask>
    <g clip-path="url(#frame)" mask="url(#mask)"><use href="#image-a" width="60" height="60" opacity="0.5"></use></g>
    <path d="M0 0 L10 10" stroke="#1e1e1e" fill="none"></path>
    <a href="https://example.com/"><text font-family="Virgil" style="white-space: pre;">Hello 日本語</text></a>`);

  expect(element.querySelector('style')!.textContent).toBe(font);
  expect(element.querySelector('symbol#image-a image')!.getAttribute('href')).toBe('data:image/png;base64,AAAA');
  expect(element.querySelector('use')!.getAttribute('href')).toBe('#image-a');
  expect(element.querySelector('clipPath#frame rect')).not.toBeNull();
  expect(element.querySelector('g')!.getAttribute('clip-path')).toBe('url(#frame)');
  expect(element.querySelector('g')!.getAttribute('mask')).toBe('url(#mask)');
  expect(element.querySelector('path')!.getAttribute('d')).toBe('M0 0 L10 10');
  expect(element.querySelector('a')!.getAttribute('href')).toBe('https://example.com/');
  expect(element.querySelector('text')!.textContent).toBe('Hello 日本語');
});

test('drawings are sanitized when they are shown', async () => {
  vi.stubGlobal('bridge', {
    readTextFile: async () => '<svg xmlns="http://www.w3.org/2000/svg"><rect onclick="alert(1)"/><script>alert(1)</script></svg>'
  });
  const container = document.createElement('div');
  const root = createRoot(container);
  root.render(React.createElement(SVGImage, { file: { id: 'a' } as File }));

  await vi.waitFor(() => expect(container.querySelector('rect')).not.toBeNull());
  expect(container.innerHTML).not.toContain('alert');
  root.unmount();
});
