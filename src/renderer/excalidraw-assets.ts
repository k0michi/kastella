// Imported before Excalidraw. Must be absolute, since a relative path does not work with file://
(window as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = new URL('./', location.href).href;
