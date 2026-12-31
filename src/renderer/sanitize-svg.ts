import DOMPurify from 'dompurify';

const purifier = DOMPurify(window);

// Excalidraw shows embedded images through <use>, which must not refer to anything outside of the drawing
purifier.addHook('uponSanitizeAttribute', (element, data) => {
  if (element.nodeName.toLowerCase() == 'use' && /href$/i.test(data.attrName) && !data.attrValue.startsWith('#')) {
    data.keepAttr = false;
  }
});

export function sanitizeSVG(svg: string) {
  return purifier.sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true }, ADD_TAGS: ['use'] });
}
