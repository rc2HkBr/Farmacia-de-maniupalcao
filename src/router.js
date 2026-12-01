export function navigate(to, options = {}) {
  if (!to) return;
  const transitionTypes = Array.isArray(options?.transitionTypes)
    ? options.transitionTypes.filter(Boolean)
    : [];

  const target = new URL(to, window.location.origin);
  if (target.origin !== window.location.origin) {
    window.open(to, '_blank', 'noopener,noreferrer');
    return;
  }
  const nextUrl = `${target.pathname}${target.search}${target.hash}`;
  if (nextUrl === `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.dispatchEvent(new CustomEvent('colatto:routechange', { detail: { transitionTypes } }));
    return;
  }
  window.history.pushState({}, '', nextUrl);
  window.scrollTo({ top: 0, behavior: 'instant' });
  window.dispatchEvent(new CustomEvent('colatto:routechange', { detail: { transitionTypes } }));
}

export function bindSpaLinks(root = document) {
  root.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const link = event.target.closest('a[data-spa="true"], a[href^="/"]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (
      !href ||
      href.startsWith('/admin') ||
      href.startsWith('/api/') ||
      href.startsWith('/spin.html') ||
      link.target === '_blank'
    ) {
      return;
    }

    const rawTypes = link.dataset?.transitionTypes || '';
    const transitionTypes = rawTypes
      .split(/[\s,]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    event.preventDefault();
    navigate(href, { transitionTypes });
  });
}
