import React from 'react';

export default function Cursor({ cursorRef }) {
  return <div id="cursor" ref={cursorRef} aria-hidden="true" />;
}
