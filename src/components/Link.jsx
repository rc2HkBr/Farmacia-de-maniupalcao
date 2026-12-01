import React from 'react';
import { navigate } from '../router.js';

/**
 * Link SPA compatível com View Transitions do React 19 / @animate-ui/components-page-transition.
 * Aceita transitionTypes (ex: ['nav-back']) para orientar animações de ida/volta.
 */
export function Link({
  href = '/',
  transitionTypes = [],
  onClick,
  target,
  children,
  ...props
}) {
  const handleClick = (event) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      target === '_blank'
    ) {
      return;
    }

    if (
      href &&
      (href.startsWith('/') ||
        (typeof window !== 'undefined' && href.startsWith(window.location.origin)))
    ) {
      event.preventDefault();
      navigate(href, { transitionTypes });
    }
  };

  return (
    <a
      href={href}
      target={target}
      data-transition-types={transitionTypes.length ? transitionTypes.join(' ') : undefined}
      onClick={handleClick}
      {...props}
    >
      {children}
    </a>
  );
}
