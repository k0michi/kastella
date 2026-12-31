// Imported before Excalidraw, which loads its fonts from here instead of a CDN
(window as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = new URL('./', location.href).href;
