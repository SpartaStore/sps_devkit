// SPS DEVKIT - clipboard with fallbacks.
// FiveM's CEF often rejects navigator.clipboard; the hidden-textarea execCommand path
// is the reliable one there, so it is tried first. Returns true on success.

export async function copyText(text) {
  text = String(text ?? '');
  if (legacyCopy(text)) return true;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 800)),
      ]);
      return true;
    }
  } catch { /* fall through */ }
  return false;
}

function legacyCopy(text) {
  const prev = document.activeElement;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0;pointer-events:none;';
  document.body.appendChild(ta);
  let ok = false;
  try {
    ta.select();
    ta.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
  } catch { ok = false; }
  document.body.removeChild(ta);
  if (prev && typeof prev.focus === 'function') { try { prev.focus({ preventScroll: true }); } catch { /* ignore */ } }
  return ok;
}
