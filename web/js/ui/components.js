// SPS DEVKIT - reusable UI components (DOM only, all text via textContent).
import { h, clear } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { copyText } from '../core/clipboard.js';
import { renderHighlighted } from '../core/highlight.js';
import { t } from '../core/i18n.js';

// ---------------------------------------------------------------- buttons
export function button(label, { kind = '', size = '', iconName, onClick, tip, disabled, key, type = 'button' } = {}) {
  return h('button', {
    type, class: ['btn', kind && `btn-${kind}`, size && `btn-${size}`, !label && 'btn-icon'],
    onClick, disabled: !!disabled, 'data-tip': tip, 'aria-label': tip || label, dataset: key ? { key } : null,
  }, iconName ? icon(iconName, size === 'sm' ? 14 : 16) : null, label || null);
}

export function iconButton(iconName, tip, onClick, { kind = 'ghost', size = 'sm', disabled } = {}) {
  return button(null, { kind, size, iconName, onClick, tip, disabled });
}

/** Copy button with visual confirmation. `getText` may be a string or function. */
export function copyButton(getText, { label = null, size = 'sm', kind = 'ghost', tip, what } = {}) {
  const btn = button(label, { kind, size, iconName: 'copy', tip: tip || t('common.copy', 'Copy') });
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const text = typeof getText === 'function' ? getText() : getText;
    await copyWithFeedback(text, btn, what);
  });
  return btn;
}

export async function copyWithFeedback(text, el, what) {
  const ok = await copyText(text);
  if (ok) {
    toast('success', what ? t('toast.copiedWhat', 'Copied {what}', { what }) : t('toast.copied', 'Copied to clipboard'));
    if (el) {
      el.classList.add('copied');
      setTimeout(() => el.classList.remove('copied'), 1100);
    }
  } else {
    toast('error', t('toast.copyFailed', 'Clipboard unavailable - select the text and press Ctrl+C'));
  }
  return ok;
}

// ---------------------------------------------------------------- layout
export function card({ title, sub, iconName, actions, body, flush, cls } = {}, ...children) {
  const head = title ? h('div', { class: 'card-head' },
    iconName ? icon(iconName, 16) : null,
    h('div', { class: 'col', style: { gap: '0' } }, h('div', { class: 'card-title' }, title), sub ? h('div', { class: 'card-sub' }, sub) : null),
    actions ? h('div', { class: 'card-actions' }, actions) : null) : null;
  return h('section', { class: ['card', cls] }, head, h('div', { class: ['card-body', flush && 'flush'] }, body, ...children));
}

export function empty(iconName, title, text, action) {
  return h('div', { class: 'empty' },
    h('div', { class: 'empty-icon' }, icon(iconName, 20)),
    h('div', { class: 'empty-title' }, title),
    text ? h('div', { class: 'empty-text' }, text) : null,
    action || null);
}

export function notice(text, kind = 'info') {
  return h('div', { class: ['notice', kind] }, icon(kind === 'warn' ? 'warning' : kind === 'error' ? 'warning' : 'info', 15), h('div', null, text));
}

export function badge(text, kind = '', dot = false) {
  return h('span', { class: ['badge', kind && `badge-${kind}`, dot && 'badge-dot'] }, text);
}

export function kbd(text) { return h('span', { class: 'kbd' }, text); }

// ---------------------------------------------------------------- form controls
export function field(label, control, hint) {
  return h('label', { class: 'field' }, label ? h('span', { class: 'label' }, label) : null, control, hint ? h('span', { class: 'hint' }, hint) : null);
}

export function input({ value = '', placeholder = '', key, type = 'text', onInput, onChange, maxLength, cls, step, min, max, onEnter } = {}) {
  const el = h('input', { class: ['input', cls, type === 'number' && 'input-num'], type, value: value ?? '', placeholder, maxlength: maxLength, step, min, max, dataset: key ? { key } : null, spellcheck: 'false', autocomplete: 'off' });
  if (onInput) el.addEventListener('input', () => onInput(el.value, el));
  if (onChange) el.addEventListener('change', () => onChange(el.value, el));
  if (onEnter) el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter(el.value, el); } });
  return el;
}

export function numberInput(value, onCommit, { step = 0.01, key, precision = 3 } = {}) {
  const el = input({ value: Number.isFinite(value) ? Number(value).toFixed(precision).replace(/\.?0+$/, '') || '0' : '', type: 'number', step, key });
  const commit = () => {
    const v = parseFloat(el.value);
    if (Number.isFinite(v)) { el.classList.remove('invalid'); onCommit(v); } else el.classList.add('invalid');
  };
  el.addEventListener('change', commit);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } });
  return el;
}

export function textarea({ value = '', placeholder = '', key, onInput, maxLength, cls, rows = 3 } = {}) {
  const el = h('textarea', { class: ['textarea', cls], placeholder, maxlength: maxLength, rows, dataset: key ? { key } : null, spellcheck: 'false' });
  el.value = value ?? '';
  if (onInput) el.addEventListener('input', () => onInput(el.value, el));
  return el;
}

export function select(options, value, onChange, { key } = {}) {
  const el = h('select', { class: 'select', dataset: key ? { key } : null },
    options.map((o) => h('option', { value: o.value }, o.label)));
  el.value = String(value);
  el.addEventListener('change', () => onChange(el.value));
  return el;
}

export function toggle(label, checked, onChange, { key } = {}) {
  const inp = h('input', { type: 'checkbox', checked, dataset: key ? { key } : null });
  inp.addEventListener('change', () => onChange(inp.checked));
  return h('label', { class: 'switch' }, inp, h('span', { class: 'switch-track' }), label ? h('span', null, label) : null);
}

export function segmented(options, value, onChange) {
  return h('div', { class: 'seg', role: 'tablist' }, options.map((o) => h('button', {
    type: 'button', class: o.value === value ? 'active' : '', role: 'tab', 'aria-selected': String(o.value === value),
    'data-tip': o.tip, onClick: () => onChange(o.value),
  }, o.icon ? icon(o.icon, 14) : null, o.label)));
}

export function tabs(items, active, onChange) {
  return h('div', { class: 'tabs', role: 'tablist' }, items.map((it) => h('button', {
    type: 'button', class: ['tab', it.value === active && 'active'], role: 'tab', onClick: () => onChange(it.value),
  }, it.icon ? icon(it.icon, 14) : null, it.label, it.count != null ? h('span', { class: 'count' }, String(it.count)) : null)));
}

// ---------------------------------------------------------------- key/value rows
export function kvRow(key, value, { copy = true, copyValue, live } = {}) {
  const val = h('span', { class: 'kv-val', title: String(value ?? ''), dataset: live ? { live } : null }, value == null || value === '' ? '-' : String(value));
  return h('div', { class: 'kv-row' }, h('span', { class: 'kv-key' }, key), val,
    copy && value != null && value !== '' ? copyButton(() => copyValue ?? val.textContent, { what: key }) : h('span'));
}

// ---------------------------------------------------------------- code block
export function codeBlock(code, lang = 'lua', { rounded = false } = {}) {
  const pre = h('pre', { class: ['code', rounded && 'rounded'], tabindex: '0' });
  renderHighlighted(pre, code, lang);
  return pre;
}

// ---------------------------------------------------------------- toasts
let toastRoot = null;
export function initToasts(root) { toastRoot = root; }
export function toast(kind, message, ms = 2600) {
  if (!toastRoot || !message) return;
  const el = h('div', { class: ['toast', `toast-${kind}`], role: 'status' },
    icon(kind === 'success' ? 'check' : kind === 'error' ? 'warning' : 'info', 16), h('span', null, String(message)));
  toastRoot.appendChild(el);
  while (toastRoot.children.length > 4) toastRoot.removeChild(toastRoot.firstChild);
  setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 180); }, ms);
}

// ---------------------------------------------------------------- modal dialogs
let modalRoot = null;
let modalStack = 0;
export function initModals(root) { modalRoot = root; }
export const hasOpenModal = () => modalStack > 0;

/** Generic modal. Returns { close }. `onClose(result)` is called once. */
export function openModal({ title, iconName = 'info', body, footer, wide = false, onClose }) {
  const backdrop = h('div', { class: 'modal-backdrop' });
  const prevFocus = document.activeElement;
  let closed = false;
  const close = (result) => {
    if (closed) return;
    closed = true;
    modalStack--;
    backdrop.remove();
    document.removeEventListener('keydown', onKey, true);
    if (prevFocus && prevFocus.focus) { try { prevFocus.focus({ preventScroll: true }); } catch { /* ignore */ } }
    onClose?.(result);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(null); }
  };
  const modal = h('div', { class: ['modal', wide && 'wide'], role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'modal-head' }, icon(iconName, 18), h('span', null, title), h('span', { class: 'spacer' }), iconButton('close', t('common.close', 'Close'), () => close(null))),
    h('div', { class: 'modal-body' }, body),
    footer ? h('div', { class: 'modal-foot' }, typeof footer === 'function' ? footer(close) : footer) : null);
  backdrop.appendChild(modal);
  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(null); });
  document.addEventListener('keydown', onKey, true);
  modalRoot.appendChild(backdrop);
  modalStack++;
  setTimeout(() => (modal.querySelector('input, textarea, select, .btn-primary, .btn-danger') || modal).focus?.(), 0);
  return { close, el: modal };
}

export function confirmDialog({ title, message, confirmLabel, danger = false }) {
  return new Promise((resolve) => {
    openModal({
      title, iconName: danger ? 'warning' : 'info',
      body: h('div', null, message),
      footer: (close) => [
        button(t('common.cancel', 'Cancel'), { kind: 'ghost', onClick: () => close(false) }),
        button(confirmLabel || t('common.confirm', 'Confirm'), { kind: danger ? 'danger' : 'primary', onClick: () => close(true) }),
      ],
      onClose: (r) => resolve(r === true),
    });
  });
}

/** Form dialog with text fields. fields: [{ name, label, value, multiline, maxLength, placeholder }] */
export function formDialog({ title, iconName = 'edit', fields, submitLabel, validate }) {
  return new Promise((resolve) => {
    const values = {};
    const err = h('div', { class: 'err', style: { fontSize: '.8rem' } });
    const controls = fields.map((f) => {
      values[f.name] = f.value ?? '';
      const ctl = f.multiline
        ? textarea({ value: values[f.name], maxLength: f.maxLength, placeholder: f.placeholder, onInput: (v) => { values[f.name] = v; } })
        : input({ value: values[f.name], maxLength: f.maxLength, placeholder: f.placeholder, onInput: (v) => { values[f.name] = v; }, onEnter: () => submit() });
      return field(f.label, ctl, f.hint);
    });
    let modal;
    const submit = () => {
      const e = validate ? validate(values) : null;
      if (e) { err.textContent = e; return; }
      modal.close(values);
    };
    modal = openModal({
      title, iconName, body: [controls, err],
      footer: (close) => [
        button(t('common.cancel', 'Cancel'), { kind: 'ghost', onClick: () => close(null) }),
        button(submitLabel || t('common.save', 'Save'), { kind: 'primary', onClick: submit }),
      ],
      onClose: (r) => resolve(r),
    });
  });
}

// ---------------------------------------------------------------- context menu
let ctxRoot = null;
let ctxClose = null;
export function initContextMenu(root) {
  ctxRoot = root;
  document.addEventListener('mousedown', (e) => { if (ctxClose && !e.target.closest('.ctx-menu')) ctxClose(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ctxClose) { e.stopPropagation(); ctxClose(); } }, true);
  window.addEventListener('blur', () => ctxClose && ctxClose());
}
export const hasContextMenu = () => !!ctxClose;

/** items: [{ label, icon, onClick, danger } | 'sep'] */
export function contextMenu(x, y, items) {
  if (ctxClose) ctxClose();
  const menu = h('div', { class: 'ctx-menu', role: 'menu' }, items.map((it) => it === 'sep'
    ? h('div', { class: 'ctx-sep' })
    : h('button', { type: 'button', class: ['ctx-item', it.danger && 'danger'], role: 'menuitem', onClick: () => { ctxClose(); it.onClick(); } },
      it.icon ? icon(it.icon, 14) : null, it.label)));
  ctxRoot.appendChild(menu);
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(x, window.innerWidth - r.width - 8)}px`;
  menu.style.top = `${Math.min(y, window.innerHeight - r.height - 8)}px`;
  ctxClose = () => { menu.remove(); ctxClose = null; };
  menu.querySelector('.ctx-item')?.focus();
}

/** "More" button that opens a context menu. */
export function moreButton(getItems, tip) {
  const b = iconButton('more', tip || t('common.more', 'More actions'), (e) => {
    e.stopPropagation();
    const r = b.getBoundingClientRect();
    contextMenu(r.left, r.bottom + 4, getItems());
  });
  return b;
}

// ---------------------------------------------------------------- tooltips (data-tip attribute)
export function initTooltips(el) {
  let timer = null;
  let current = null;
  const show = (target) => {
    const text = target.getAttribute('data-tip');
    if (!text) return;
    el.textContent = text;
    const r = target.getBoundingClientRect();
    el.classList.add('show');
    const tr = el.getBoundingClientRect();
    let left = r.left + r.width / 2 - tr.width / 2;
    left = Math.max(6, Math.min(left, window.innerWidth - tr.width - 6));
    let top = r.top - tr.height - 6;
    if (top < 6) top = r.bottom + 6;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  };
  const hide = () => { clearTimeout(timer); el.classList.remove('show'); current = null; };
  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest?.('[data-tip]');
    if (target === current) return;
    hide();
    if (target) { current = target; timer = setTimeout(() => show(target), 350); }
  });
  document.addEventListener('mousedown', hide, true);
  document.addEventListener('scroll', hide, true);
}

export function spinner() { return h('span', { class: 'spinner', role: 'status', 'aria-label': 'Loading' }); }

export function skeletonRows(n = 3) {
  return h('div', { class: 'col', style: { padding: '.9rem' } }, Array.from({ length: n }, (_, i) => h('div', { class: 'skeleton', style: { width: `${90 - i * 12}%`, height: '.9rem' } })));
}

export { clear };
