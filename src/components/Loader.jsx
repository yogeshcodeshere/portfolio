import React from 'react';

export default function Loader({ loaderRef, counterRef }) {
  return (
    <div id="loader" ref={loaderRef} aria-live="polite">
      <h3>YOGESH</h3>
      <span id="counter" ref={counterRef}>
        0
      </span>
      <span>%</span>
    </div>
  );
}
