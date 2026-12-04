import { useLayoutEffect, useRef } from 'react';

/**
 * transitions.dev — Number pop-in.
 * Troca somente os dígitos que mudaram, em um tambor 3D.
 */
export function NumberPopIn({ value, className = '', ariaLabel }) {
  const groupRef = useRef(null);
  const currentRef = useRef('');

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const next = String(value ?? '');

    if (!group.childNodes.length) {
      group.replaceChildren(
        ...[...next].map((char) => {
          const digit = document.createElement('span');
          digit.className = 't-digit';
          digit.textContent = char;
          digit.dataset.same = '';
          return digit;
        })
      );
      currentRef.current = next;
      return;
    }

    if (next === currentRef.current) return;

    const old = currentRef.current;
    let same = 0;
    while (same < old.length && same < next.length && old[same] === next[same]) same += 1;

    group.classList.remove('is-animating');
    group.replaceChildren();

    [...next].forEach((char, index) => {
      const fresh = document.createElement('span');
      fresh.className = 't-digit';
      fresh.textContent = char;

      if (index < same || !/\d/.test(char)) {
        fresh.dataset.same = '';
        group.appendChild(fresh);
        return;
      }

      const slot = document.createElement('span');
      slot.className = 't-digit-slot';
      const fromEnd = next.length - 1 - index;
      if (fromEnd === 1) slot.dataset.stagger = '1';
      else if (fromEnd === 0) slot.dataset.stagger = '2';

      const oldChar = old[old.length - (next.length - index)];
      if (oldChar && /\d/.test(oldChar)) {
        const oldDigit = document.createElement('span');
        oldDigit.className = 't-digit-old';
        oldDigit.setAttribute('aria-hidden', 'true');
        oldDigit.textContent = oldChar;
        slot.appendChild(oldDigit);
      }

      slot.appendChild(fresh);
      group.appendChild(slot);
    });

    currentRef.current = next;
    void group.offsetHeight;
    group.classList.add('is-animating');
  }, [value]);

  return (
    <span
      ref={groupRef}
      className={`t-digit-group ${className}`.trim()}
      aria-label={ariaLabel ?? String(value ?? '')}
      aria-live="polite"
      aria-atomic="true"
    />
  );
}
