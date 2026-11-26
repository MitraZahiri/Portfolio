/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · HASH ROUTER
 * ==============================================================================
 * Tiny hash router: #/city, #/building/<id>. Each route mounts into the outlet
 * and returns an unmount function, so listeners and tweens never leak between
 * views.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

/**
 * @param {Record<string, (outlet: HTMLElement, param?: string) => (() => void) | void>} routes
 * @param {HTMLElement} outlet
 * @param {(name: string, param?: string) => void} [onChange]
 */
export function createRouter(routes, outlet, onChange) {
  let unmount = null;
  let firstRender = true;

  function parse() {
    const path = window.location.hash.replace(/^#\/?/, '') || 'city';
    const [name, param] = path.split('/');
    return routes[name] ? { name, param } : { name: 'city', param: undefined };
  }

  function render() {
    const { name, param } = parse();
    if (unmount) unmount();
    unmount = null;
    outlet.replaceChildren();
    outlet.dataset.view = name;
    unmount = routes[name](outlet, param) || null;
    if (onChange) onChange(name, param);
    // Move focus to the new view for keyboard & screen-reader users
    if (!firstRender) outlet.focus({ preventScroll: true });
    firstRender = false;
  }

  window.addEventListener('hashchange', render);
  render();

  return {
    go(path) {
      if (window.location.hash === `#/${path}`) render();
      else window.location.hash = `#/${path}`;
    },
    destroy() {
      window.removeEventListener('hashchange', render);
      if (unmount) unmount();
    },
  };
}
