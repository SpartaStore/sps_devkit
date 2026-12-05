// SPS DEVKIT - tiny DOM helper. All text goes through textContent: user strings are
// never parsed as HTML. There is intentionally no innerHTML usage anywhere in the UI.

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Create an element.
 * h('button', { class: 'btn', onClick: fn, dataset: { key: 'x' } }, 'Label', childEl)
 */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) applyProps(el, props);
  append(el, children);
  return el;
}

export function svg(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, String(v));
  for (const c of children) if (c) el.appendChild(c);
  return el;
}

function applyProps(el, props) {
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else if (k === 'text') el.textContent = String(v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
}

export function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === true) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export function mount(el, ...children) {
  clear(el);
  return append(el, children);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Re-render while preserving focus/caret of the element with the same data-key. */
export function preserveFocus(container, renderFn) {
  const active = document.activeElement;
  const key = active && container.contains(active) ? active.dataset.key : null;
  let start = null, end = null;
  if (key && 'selectionStart' in active) {
    try { start = active.selectionStart; end = active.selectionEnd; } catch { /* non-text input */ }
  }
  const scroll = container.scrollTop;
  renderFn();
  container.scrollTop = scroll;
  if (key) {
    const next = container.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (next) {
      next.focus({ preventScroll: true });
      if (start != null) { try { next.setSelectionRange(start, end); } catch { /* ignore */ } }
    }
  }
}
