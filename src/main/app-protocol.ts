import * as fs from 'fs/promises';
import * as path from 'path';
import mime from 'mime';

// The page is not loaded from file://, where 'self' in the CSP would also match
// every other file, including those on other hosts (file://host/share/...)
export const APP_SCHEME = 'kastella';
const APP_HOST = 'app';
export const APP_URL = `${APP_SCHEME}://${APP_HOST}/index.html`;

/** Serves the files in `root`, and nothing else */
export function createAppHandler(root: string) {
  return async (request: Request) => {
    try {
      const url = new URL(request.url);
      const filePath = path.join(root, decodeURIComponent(url.pathname));

      if (request.method != 'GET' || url.host != APP_HOST || !filePath.startsWith(root + path.sep)) {
        return notFound();
      }

      return new Response(new Uint8Array(await fs.readFile(filePath)), {
        headers: { 'content-type': mime.getType(filePath) ?? 'application/octet-stream' }
      });
    } catch (e) {
      return notFound();
    }
  };
}

function notFound() {
  return new Response(null, { status: 404 });
}
