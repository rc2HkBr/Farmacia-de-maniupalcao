import React, { useState } from 'react';
import '../styles/number-subtle-change.css';

export function NumberSubtleChange({ value, format = String }) {
  const [numbers, setNumbers] = useState({ current: value, previous: value });
  if (!Object.is(value, numbers.current)) {
    setNumbers({ current: value, previous: numbers.current });
  }

  const text = format(value);
  const previousText = format(numbers.previous);
  const sameLength = text.length === previousText.length;
  const didChange = text !== previousText;

  return (
    <span>
      <span className="sr-only">{text}</span>
      <span
        key={text}
        className={`t-subtle-number${didChange ? ' is-animating' : ''}`}
        style={{ '--subtle-dir': value >= numbers.previous ? 1 : -1 }}
        aria-hidden="true"
      >
        {Array.from(text, (character, index) => {
          const previous = sameLength ? previousText[index] : '';
          if (!didChange || !/[0-9]/.test(character) || character === previous) {
            return <React.Fragment key={index}>{character}</React.Fragment>;
          }
          return (
            <span key={index} className="t-subtle-slot">
              {/[0-9]/.test(previous) && <span className="t-subtle-old">{previous}</span>}
              <span className="t-subtle-new">{character}</span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
