import * as React from 'react';
import { Excalidraw, MainMenu, exportToSvg, serializeAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import '@excalidraw/excalidraw/index.css';

import Dialog from './dialog';

export interface CanvasCloseEvent {
  json: string;
  svg: string;
}

export interface CanvasDialogProps {
  open: boolean;
  onClose?: (e: CanvasCloseEvent) => void;
}

export default function CanvasDialog(props: CanvasDialogProps) {
  const [excalidrawAPI, setExcalidrawAPI] = React.useState<ExcalidrawImperativeAPI | null>(null);

  return <Dialog open={props.open} style={{ height: "100%", width: "100%" }}>
    <Excalidraw excalidrawAPI={setExcalidrawAPI}>
      <MainMenu>
        <MainMenu.Item onSelect={async () => {
          if (excalidrawAPI != null) {
            const elements = excalidrawAPI.getSceneElements();
            const appState = excalidrawAPI.getAppState();
            const files = excalidrawAPI.getFiles();
            const json = serializeAsJSON(elements, appState, files, 'local');
            const xmlSerializer = new XMLSerializer();
            const svg = xmlSerializer.serializeToString(await exportToSvg({ elements, appState, files }));

            excalidrawAPI.resetScene();

            const closeEvent: CanvasCloseEvent = {
              svg, json
            };

            if (props.onClose) {
              props.onClose(closeEvent);
            }
          }
        }}>
          Close
        </MainMenu.Item>
        <MainMenu.DefaultItems.ClearCanvas />
        <MainMenu.DefaultItems.ChangeCanvasBackground />
      </MainMenu>
    </Excalidraw>
  </Dialog>;
}