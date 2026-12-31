import * as React from 'react';

interface DialogProps extends React.DialogHTMLAttributes<HTMLDialogElement> {
  open: boolean;
  onEscape?: (e: React.KeyboardEvent<HTMLDialogElement>) => void;
}

export default function Dialog(props: DialogProps) {
  const ref = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    if (props.open) {
      ref.current?.showModal();
    } else {
      ref.current?.close();
    }
  }, [props.open]);

  const dialogProps = { ...props, open: undefined };
  // closedby="none" keeps the browser from closing the dialog on Escape behind React's back.
  // preventDefault() is not enough, since children such as Excalidraw's menus may stop the event.
  return <dialog {...dialogProps} closedby="none" onKeyDown={e => {
    if (e.key == 'Escape') {
      e.preventDefault();

      if (props.onEscape) {
        props.onEscape(e);
      }
    }
  }} ref={ref}>{props.children}</dialog>
}