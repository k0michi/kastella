import * as React from 'react';
import styled from 'styled-components';

const DivLibraryError = styled.div`
  padding: 32px;
  user-select: text;
`;

const DivMessage = styled.div`
  margin: 16px 0;
  font-family: monospace;
`;

export interface LibraryErrorProps {
  message?: string;
}

export default function LibraryError(props: LibraryErrorProps) {
  return <DivLibraryError role="alert">
    <b>Your notes could not be loaded</b>
    <DivMessage>{props.message}</DivMessage>
    <div>data.json has not been changed. Repair it or restore it from a backup, and then restart the app.</div>
  </DivLibraryError>;
}
