import * as fs from 'fs/promises';

async function main() {
  // Excalidraw loads its fonts from EXCALIDRAW_ASSET_PATH
  await fs.cp('node_modules/@excalidraw/excalidraw/dist/prod/fonts', 'public/fonts', { recursive: true });
}

main();