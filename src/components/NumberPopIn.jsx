import React, { useState } from 'react';
import '../styles/number-pop-in.css';

export function NumberPopIn({ value }) {
  const digits = String(value);
  const [numbers, setNumbers] = useState({ current: digits, previous: digits });

  if (digits !== numbers.current) {
    setNumbers({ current: digits, previous: numbers.current });
  }

  const previous = numbers.previous.padStart(digits.length).slice(-digits.length);
  const animate = digits !== numbers.previous;

  return (
    <span key={digits} className={`t-digit-group${animate ? ' is-animating' : ''}`} aria-hidden="true">
      {Array.from(digits, (digit, index) => {
        if (previous[index] === digit) {
          return <span key={index} className="t-digit" data-same>{digit}</span>;
        }
        const stagger = Math.max(0, 3 - (digits.length - index));
        return (
          <span key={index} className="t-digit-slot" data-stagger={stagger || undefined}>
            {previous[index] !== ' ' && <span className="t-digit-old">{previous[index]}</span>}
            <span className="t-digit">{digit}</span>
          </span>
        );
      })}
    </span>
  );
}
