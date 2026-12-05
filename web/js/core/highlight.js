// SPS DEVKIT - minimal syntax highlighter for Lua and JSON.
// Produces tokens; rendering uses textContent only (no HTML injection possible).

const LUA_KW = new Set(['and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'goto', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while']);

/** Tokenise source → [{ t: 'kw'|'str'|'num'|'com'|'fn'|'key'|'punc'|'txt', v }] */
export function tokenize(src, lang = 'lua') {
  const out = [];
  let i = 0;
  const push = (t, v) => {
    if (!v) return;
    const last = out[out.length - 1];
    if (last && last.t === t && t === 'txt') last.v += v; else out.push({ t, v });
  };
  while (i < src.length) {
    const ch = src[i];
    const rest = src.slice(i);
    let m;
    if (lang === 'lua' && rest.startsWith('--')) {
      const end = src.indexOf('\n', i);
      const v = end === -1 ? rest : src.slice(i, end);
      push('com', v); i += v.length; continue;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== ch && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
      const v = src.slice(i, Math.min(j + 1, src.length));
      // JSON object keys
      if (lang === 'json' && /^\s*:/.test(src.slice(i + v.length))) push('key', v); else push('str', v);
      i += v.length; continue;
    }
    if ((m = /^-?(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(rest)) && !/[\w]/.test(src[i - 1] || '')) {
      push('num', m[0]); i += m[0].length; continue;
    }
    if ((m = /^[A-Za-z_][\w]*/.exec(rest))) {
      const w = m[0];
      if (lang === 'lua' && LUA_KW.has(w)) push('kw', w);
      else if (lang === 'json' && (w === 'true' || w === 'false' || w === 'null')) push('kw', w);
      else if (lang === 'lua' && /^\s*[({'"]/.test(src.slice(i + w.length))) push('fn', w);
      else if (lang === 'lua' && /^\s*=(?!=)/.test(src.slice(i + w.length))) push('key', w);
      else push('txt', w);
      i += w.length; continue;
    }
    if ('{}[](),=:.'.includes(ch)) { push('punc', ch); i++; continue; }
    push('txt', ch); i++;
  }
  return out;
}

/** Render tokens into a container element using spans + textContent. */
export function renderHighlighted(container, src, lang) {
  while (container.firstChild) container.removeChild(container.firstChild);
  const frag = document.createDocumentFragment();
  for (const tok of tokenize(src, lang)) {
    if (tok.t === 'txt') { frag.appendChild(document.createTextNode(tok.v)); continue; }
    const span = document.createElement('span');
    span.className = `tk-${tok.t}`;
    span.textContent = tok.v;
    frag.appendChild(span);
  }
  container.appendChild(frag);
}
