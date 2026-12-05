// SPS DEVKIT - NUI <-> Lua bridge.
// In FiveM, GetParentResourceName() exists and callbacks go to https://<resource>/<name>.
// Outside FiveM (browser preview) a mock handler is installed by main.js.

export const IS_FIVEM = typeof window !== 'undefined' && typeof window.GetParentResourceName === 'function';

let mockHandler = null;
export function setMockHandler(fn) { mockHandler = fn; }

export async function post(name, data = {}) {
  if (!IS_FIVEM) {
    if (!mockHandler) return { ok: false, error: 'no_backend' };
    try { return (await mockHandler(name, data)) ?? { ok: true }; } catch (e) { return { ok: false, error: String(e) }; }
  }
  try {
    const res = await fetch(`https://${window.GetParentResourceName()}/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(data),
    });
    const text = await res.text();
    return text ? JSON.parse(text) : { ok: true };
  } catch (e) {
    return { ok: false, error: 'bridge_error' };
  }
}

/** Open one of the official links (FiveM: external browser via invokeNative). */
export function openUrl(url) {
  if (IS_FIVEM && typeof window.invokeNative === 'function') window.invokeNative('openUrl', url);
  else window.open(url, '_blank', 'noopener');
}
