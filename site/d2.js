/*
 * A small parser for the subset of D2 needed to write connections:
 *
 *   a -> b
 *   a.col -> b.col: label
 *   a -> b: label { source-arrowhead.shape: cf-many; target-arrowhead: { shape: cf-one } }
 *   (a -> b)[0].source-arrowhead.shape: cf-many
 *
 * Table definitions are not accepted; levels supply those.
 */
window.D2Lite = (function () {
  'use strict';

  const CROWS_FOOT = ['cf-one', 'cf-one-required', 'cf-many', 'cf-many-required'];
  const SHAPES = ['none', 'arrow', 'triangle', 'diamond', 'circle', 'box', 'cross', ...CROWS_FOOT];
  const OPS = ['<->', '->', '<-', '--'];

  class D2Error extends Error {
    constructor(msg, line) { super(msg); this.line = line; }
  }

  function parse(src) {
    const n = src.length;
    const conns = [];
    const errors = [];
    let i = 0;
    let line = 1;
    let depth = 0;

    const err = (msg, l = line) => { throw new D2Error(msg, l); };
    const show = ch => (ch === undefined ? 'end of input' : ch === '\n' ? 'end of line' : `"${ch}"`);

    function skipInline() {
      while (i < n) {
        const c = src[i];
        if (c === ' ' || c === '\t' || c === '\r') i++;
        else if (c === '#') { while (i < n && src[i] !== '\n') i++; }
        else break;
      }
    }

    function skipAll() {
      for (;;) {
        skipInline();
        if (src[i] === '\n') { line++; i++; }
        else if (src[i] === ';') i++;
        else return;
      }
    }

    const atStmtEnd = () => i >= n || src[i] === '\n' || src[i] === ';' || src[i] === '}';

    function quoted() {
      const q = src[i++];
      const s = i;
      while (i < n && src[i] !== q && src[i] !== '\n') i++;
      if (src[i] !== q) err('Unclosed quote');
      return src.slice(s, i++);
    }

    function ident() {
      if (src[i] === '"' || src[i] === "'") return quoted();
      const s = i;
      while (i < n) {
        const c = src[i];
        if (/[A-Za-z0-9_]/.test(c)) i++;
        else if (c === '-' && i > s && src[i + 1] !== '>' && src[i + 1] !== '-') i++;
        else break;
      }
      return i === s ? null : src.slice(s, i);
    }

    function path() {
      const first = ident();
      if (first === null) return null;
      const parts = [first];
      while (src[i] === '.') {
        i++;
        const p = ident();
        if (p === null) err('Expected a name after "."');
        parts.push(p);
      }
      return parts;
    }

    function endpoint(parts) {
      if (parts.length > 2) err(`"${parts.join('.')}" has too many parts — use table or table.column`);
      return { table: parts[0], col: parts[1] || null };
    }

    function op() {
      for (const o of OPS) if (src.startsWith(o, i)) { i += o.length; return o; }
      return null;
    }

    function value() {
      skipInline();
      if (src[i] === '"' || src[i] === "'") return quoted();
      const s = i;
      while (i < n && !'\n;{}#'.includes(src[i])) i++;
      return src.slice(s, i).trim();
    }

    function setField(conn, keys, v) {
      const k = keys.join('.');
      if (k === 'source-arrowhead.shape' || k === 'target-arrowhead.shape') {
        if (!SHAPES.includes(v)) {
          err(`Unknown arrowhead shape "${v}". Crow's foot shapes are: ${CROWS_FOOT.join(', ')}`);
        }
        conn[k[0] === 's' ? 'src' : 'dst'] = v;
        return;
      }
      if (k === 'source-arrowhead' || k === 'target-arrowhead') {
        if (SHAPES.includes(v)) err(`"${k}: ${v}" sets the arrowhead's label, not its shape. Write ${k}.shape: ${v}`);
        return; // arrowhead label
      }
      if (k === 'label') { conn.label = v; return; }
      if (/^((source|target)-arrowhead\.)?(label|style\..+)$/.test(k) || /^style\..+$/.test(k)) return;
      if (k === 'shape') err('"shape" belongs to tables, not connections. Did you mean source-arrowhead.shape?');
      err(`Unknown connection property "${k}"`);
    }

    function block(conn, prefix) {
      const open = line;
      i++; // {
      depth++;
      for (;;) {
        skipAll();
        if (i >= n) err('Missing closing "}"', open);
        if (src[i] === '}') { i++; depth--; return; }
        const k = path();
        if (!k) err(`Unexpected ${show(src[i])} inside { }`);
        skipInline();
        if (src[i] !== ':') err(`Expected ":" after "${k.join('.')}"`);
        i++;
        skipInline();
        const keyPath = prefix.concat(k);
        if (src[i] === '{') {
          block(conn, keyPath);
        } else {
          setField(conn, keyPath, value());
          skipInline();
          if (src[i] === '{') block(conn, keyPath);
        }
        skipInline();
        if (!atStmtEnd()) err(`Unexpected ${show(src[i])}`);
      }
    }

    // ": label {…}" or ": {…}" after a connection
    function tail(conn) {
      if (src[i] === ':') {
        i++;
        skipInline();
        if (src[i] !== '{') { conn.label = value(); skipInline(); }
        if (src[i] === '{') block(conn, []);
      } else if (src[i] === '{') {
        err('Missing ":" before "{"');
      }
      skipInline();
      if (src[i] === '}') err('Unexpected "}" — no block is open here');
      if (!atStmtEnd()) err(`Unexpected ${show(src[i])}`);
    }

    function connectionStatement() {
      const startLine = line;
      const a = path();
      if (!a) err(`Unexpected ${show(src[i])}`);
      skipInline();
      const o = op();
      if (!o) {
        if (src[i] === ':' || src[i] === '{' || atStmtEnd()) {
          err(`"${a.join('.')}" is not a connection. Tables are already defined — only write connections here, like a -> b`);
        }
        err(`Expected ->, <-, <-> or -- after "${a.join('.')}"`);
      }
      skipInline();
      const b = path();
      if (!b) err(`Expected a table name after "${o}"`);
      skipInline();
      if (op()) err('Chained connections (a -> b -> c) are not supported here — write one connection per line');
      const conn = { a: endpoint(a), b: endpoint(b), op: o, src: null, dst: null, label: '', line: startLine };
      tail(conn);
      conns.push(conn);
    }

    function refStatement() {
      i++; // (
      skipInline();
      const a = path();
      if (!a) err('Expected a table name after "("');
      skipInline();
      const o = op();
      if (!o) err('Expected ->, <-, <-> or --');
      skipInline();
      const b = path();
      if (!b) err(`Expected a table name after "${o}"`);
      skipInline();
      if (src[i] !== ')') err('Expected ")"');
      i++;
      if (src[i] !== '[') err('Expected [index] after ")", e.g. (a -> b)[0]');
      i++;
      const s = i;
      while (/[0-9]/.test(src[i] || '')) i++;
      if (s === i) err('Expected a number inside [ ]');
      const idx = Number(src.slice(s, i));
      if (src[i] !== ']') err('Expected "]"');
      i++;
      const ea = endpoint(a);
      const eb = endpoint(b);
      const same = (x, y) => x.table === y.table && x.col === y.col;
      const target = conns.filter(c => same(c.a, ea) && same(c.b, eb))[idx];
      if (!target) err(`There is no connection ${a.join('.')} ${o} ${b.join('.')} with index [${idx}] above this line`);
      if (src[i] === '.') {
        i++;
        const k = path();
        if (!k) err('Expected a property name after "."');
        skipInline();
        if (src[i] !== ':') err(`Expected ":" after "${k.join('.')}"`);
        i++;
        skipInline();
        if (src[i] === '{') block(target, k);
        else {
          setField(target, k, value());
          skipInline();
          if (src[i] === '{') block(target, k);
        }
        skipInline();
        if (!atStmtEnd()) err(`Unexpected ${show(src[i])}`);
      } else {
        tail(target);
      }
    }

    // Skip past the rest of a broken statement, including any block it opened.
    function recover() {
      while (i < n && src[i] !== '\n') {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') depth--;
        i++;
      }
      while (i < n && depth > 0) {
        const c = src[i++];
        if (c === '\n') line++;
        else if (c === '{') depth++;
        else if (c === '}') depth--;
      }
      depth = 0;
    }

    for (;;) {
      skipAll();
      if (i >= n) break;
      try {
        if (src[i] === '(') refStatement();
        else connectionStatement();
      } catch (e) {
        if (!(e instanceof D2Error)) throw e;
        errors.push({ line: e.line, msg: e.message });
        recover();
      }
    }
    return { conns, errors };
  }

  // Effective arrowhead at each end, including D2's default triangle on arrow ends.
  function endShapes(c) {
    const aDefault = c.op === '<-' || c.op === '<->' ? 'triangle' : 'none';
    const bDefault = c.op === '->' || c.op === '<->' ? 'triangle' : 'none';
    return { a: c.src || aDefault, b: c.dst || bDefault };
  }

  const isCrowsFoot = s => CROWS_FOOT.includes(s);

  return { parse, endShapes, isCrowsFoot, CROWS_FOOT };
})();
