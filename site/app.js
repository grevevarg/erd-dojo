(function () {
  'use strict';

  const D2 = window.D2Lite;
  const I18N = window.ERD_I18N;
  const STORE_KEY = 'erd-dojo:v1';
  const CANVAS_W = 1600;
  const CANVAS_H = 1100;
  const TABLE_W = 250;
  const LINE_H = 20; // must match the editor's line-height
  const STUB = 30;    // length of the straight piece that carries each end's symbol
  const PANEL_W = 420;

  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const el = {
    nav: $('#levelNav'), tag: $('#levelTag'), title: $('#levelTitle'), intro: $('#levelIntro'),
    concept: $('#levelConcept'), rules: $('#levelRules'),
    code: $('#code'), gutter: $('#gutter'), diagnostics: $('#diagnostics'), feedback: $('#feedback'),
    chips: $('#shapeChips'), tray: $('#tray'), placeAll: $('#placeAllBtn'),
    viewport: $('#viewport'), sizer: $('#sizer'), canvas: $('#canvas'), zoomLabel: $('#zoomLabel'), wires: $('#wires'), hiddenNote: $('#hiddenNote'),
    help: $('#helpDialog'), helpBody: $('#helpBody'), solution: $('#solutionDialog'), solutionCode: $('#solutionCode'), toast: $('#toast'),
    layout: $('#layout'), splitter: $('#splitter'), mirror: $('#mirror'), wrap: $('#wrapToggle'),
  };

  // ---------- language

  let lang = 'en';
  const t = (key, ...args) => {
    const v = key in I18N[lang] ? I18N[lang][key] : I18N.en[key];
    return typeof v === 'function' ? v(...args) : v;
  };
  // Level text fields are a string or { en, sv }.
  const L = v => (v && typeof v === 'object' && !Array.isArray(v) ? (v[lang] ?? v.en) : v);
  const errText = e => {
    if (e.text) return e.text();
    const f = I18N[lang].d2[e.key] || I18N.en.d2[e.key];
    return f ? f(...e.args) : e.key;
  };

  // ---------- levels

  const LEVELS = window.ERD_LEVELS.map(lv => {
    const tables = lv.tables.map(t => {
      const columns = t.columns.map(([name, type, flags = '']) => {
        const f = flags.split(/\s+/);
        return { name, type, pk: f.includes('pk'), fk: f.includes('fk'), uk: f.includes('uk'), nullable: f.includes('null') };
      });
      return { ...t, columns, colMap: Object.fromEntries(columns.map(c => [c.name, c])) };
    });
    return { ...lv, tables, tableMap: Object.fromEntries(tables.map(t => [t.name, t])) };
  });

  // ---------- persistence (per-browser convenience only)

  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && typeof s === 'object' && s.levels) return s;
    } catch (e) { /* ignore */ }
    return { levels: {}, current: 1 };
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* ignore */ }
  }
  function levelState(lv) {
    if (!store.levels[lv.id]) store.levels[lv.id] = { code: L(lv.starter) || '', pos: {}, solved: false };
    return store.levels[lv.id];
  }

  let store = loadStore();
  let level = null;
  let ls = null;
  let conns = [];      // parsed connections (with .invalid set by validate)
  let tableEls = {};
  let checked = null;  // { code, status: ['ok'|'bad', ...] }
  let zoom = 1;

  // ---------- header / brief

  function renderNav() {
    el.nav.innerHTML = LEVELS.map(lv => {
      const solved = levelState(lv).solved;
      const cls = ['lvl', lv === level && 'active', solved && 'solved'].filter(Boolean).join(' ');
      return `<button type="button" class="${cls}" data-level="${lv.id}" title="${esc(t('levelTitle', lv.id, L(lv.title), solved))}">` +
        `<span class="num">${solved ? '✓' : lv.id}</span><span class="nm">${esc(L(lv.title))}</span></button>`;
    }).join('');
  }

  function renderBrief() {
    const rules = L(level.rules);
    el.tag.textContent = t('levelTag', level.id, L(level.difficulty));
    el.title.textContent = L(level.title);
    el.intro.textContent = L(level.intro);
    el.concept.innerHTML = L(level.concept);
    el.rules.className = 'rules' + (level.prose ? ' prose' : '');
    el.rules.innerHTML = level.prose
      ? rules.map(r => `<p>${esc(r)}</p>`).join('')
      : `<ul>${rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`;
  }

  function loadLevel(id) {
    level = LEVELS.find(l => l.id === id) || LEVELS[0];
    ls = levelState(level);
    store.current = level.id;
    saveStore();
    checked = null;
    renderNav();
    renderBrief();
    renderTables();
    el.code.value = ls.code;
    el.code.scrollTop = 0;
    el.feedback.hidden = true;
    el.feedback.innerHTML = '';
    el.viewport.scrollTo(0, 0);
    reparse();
  }

  // ---------- tables & tray

  function buildTable(t) {
    const node = document.createElement('div');
    node.className = 'tbl';
    node.dataset.table = t.name;
    const rows = t.columns.map(c => {
      const badges = [c.pk && '<b class="badge pk">PK</b>', c.fk && '<b class="badge fk">FK</b>',
        c.uk && '<b class="badge uk">UQ</b>', c.nullable && '<b class="badge nl">NULL</b>'].filter(Boolean).join('');
      return `<div class="tbl-row" data-col="${esc(c.name)}" data-ref="${esc(t.name)}.${esc(c.name)}">` +
        `<span class="col-name">${esc(c.name)}</span><span class="col-type">${esc(c.type)}</span><span class="col-keys">${badges}</span></div>`;
    }).join('');
    node.innerHTML = `<div class="tbl-head" data-ref="${esc(t.name)}">${esc(t.name)}</div>${rows}`;
    return node;
  }

  function renderTables() {
    const tr = t;
    el.canvas.querySelectorAll('.tbl').forEach(n => n.remove());
    el.tray.innerHTML = '';
    tableEls = {};
    for (const t of level.tables) {
      const p = ls.pos[t.name];
      if (p) {
        const node = buildTable(t);
        node.style.left = p.x + 'px';
        node.style.top = p.y + 'px';
        node.addEventListener('pointerdown', e => startDrag(e, t.name, false));
        el.canvas.appendChild(node);
        tableEls[t.name] = node;
      } else {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'tray-card';
        card.dataset.table = t.name;
        card.innerHTML = `<span class="tc-name">${esc(t.name)}</span><span class="tc-meta">${esc(tr('cols', t.columns.length))}</span>`;
        card.addEventListener('pointerdown', e => startDrag(e, t.name, true));
        card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); placeDefault(t.name); } });
        el.tray.appendChild(card);
      }
    }
    if (!el.tray.children.length) {
      el.tray.innerHTML = `<span class="tray-empty">${esc(tr('allPlaced'))}</span>`;
    } else {
      el.tray.insertAdjacentHTML('afterbegin', `<span class="tray-label">${esc(tr('tablesLabel'))}</span>`);
    }
    el.placeAll.disabled = level.tables.every(t => ls.pos[t.name]);
  }

  function placeDefault(name) {
    const t = level.tableMap[name];
    ls.pos[name] = { x: t.pos[0], y: t.pos[1] };
    saveStore();
    renderTables();
    draw();
  }

  function placeAll() {
    for (const t of level.tables) if (!ls.pos[t.name]) ls.pos[t.name] = { x: t.pos[0], y: t.pos[1] };
    saveStore();
    renderTables();
    draw();
  }

  const inside = (ev, node) => {
    const r = node.getBoundingClientRect();
    return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
  };

  function startDrag(e, name, fromTray) {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const target = e.target;
    let node, grabX, grabY;
    let moved = false;

    if (fromTray) {
      grabX = 28 * zoom; grabY = 16 * zoom;
    } else {
      node = tableEls[name];
      const r = node.getBoundingClientRect();
      grabX = e.clientX - r.left;
      grabY = e.clientY - r.top;
    }

    const canvasPos = ev => {
      const cr = el.canvas.getBoundingClientRect();
      return {
        x: Math.round(clamp((ev.clientX - cr.left - grabX) / zoom, 0, CANVAS_W - TABLE_W)),
        y: Math.round(clamp((ev.clientY - cr.top - grabY) / zoom, 0, CANVAS_H - 60)),
      };
    };

    const onMove = ev => {
      if (!moved) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 4) return;
        moved = true;
        if (fromTray) {
          node = buildTable(level.tableMap[name]);
          node.classList.add('ghost');
          node.style.transform = `scale(${zoom})`;
          document.body.appendChild(node);
        }
        node.classList.add('dragging');
        document.body.classList.add('is-dragging');
      }
      if (fromTray) {
        node.style.left = ev.clientX - grabX + 'px';
        node.style.top = ev.clientY - grabY + 'px';
      } else {
        const p = canvasPos(ev);
        ls.pos[name] = p;
        node.style.left = p.x + 'px';
        node.style.top = p.y + 'px';
        scheduleDraw();
      }
      el.tray.classList.toggle('drop-target', inside(ev, el.tray));
    };

    const onUp = ev => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      el.tray.classList.remove('drop-target');
      document.body.classList.remove('is-dragging');
      if (!moved) {
        if (fromTray) placeDefault(name);
        else {
          const ref = target.closest('[data-ref]');
          if (ref) insertAtCursor(ref.dataset.ref, true);
        }
        return;
      }
      if (fromTray) {
        node.remove();
        if (ev.type === 'pointerup' && inside(ev, el.viewport)) ls.pos[name] = canvasPos(ev);
      } else {
        node.classList.remove('dragging');
        if (inside(ev, el.tray)) delete ls.pos[name];
      }
      saveStore();
      renderTables();
      draw();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  // ---------- zoom

  function setZoom(z) {
    zoom = Math.round(clamp(z, 0.4, 1.5) * 100) / 100;
    el.canvas.style.transform = `scale(${zoom})`;
    el.sizer.style.width = CANVAS_W * zoom + 'px';
    el.sizer.style.height = CANVAS_H * zoom + 'px';
    el.zoomLabel.textContent = Math.round(zoom * 100) + '%';
    store.zoom = zoom;
    saveStore();
  }

  function zoomToFit() {
    let w = 0, h = 0;
    for (const t of level.tables) {
      const p = ls.pos[t.name] || { x: t.pos[0], y: t.pos[1] };
      const n = tableEls[t.name];
      w = Math.max(w, p.x + TABLE_W + STUB + 110); // room for self-reference loops
      h = Math.max(h, p.y + (n ? n.offsetHeight : 34 + 26 * t.columns.length) + 30);
    }
    setZoom(Math.min(1, el.viewport.clientWidth / w, el.viewport.clientHeight / h));
    el.viewport.scrollTo(0, 0);
  }

  // ---------- wires

  let drawQueued = false;
  function scheduleDraw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; draw(); });
  }

  // Each end is its own shape: a short straight stub leaving the table, with the
  // symbol drawn on it. The curved line starts where the stub ends, so the symbol
  // never sits on a bend.
  function markerSvg(shape, x, y, dir) {
    const g = inner => `<g class="marker" transform="translate(${x} ${y}) scale(${dir} 1)">` +
      `<line x1="0" y1="0" x2="${STUB}" y2="0"/>${inner}</g>`;
    const bar = at => `<line x1="${at}" y1="-7" x2="${at}" y2="7"/>`;
    const circle = at => `<circle class="hollow" cx="${at}" cy="0" r="4.5"/>`;
    const crow = '<line x1="0" y1="-8" x2="14" y2="0"/><line x1="0" y1="8" x2="14" y2="0"/>';
    switch (shape) {
      case 'cf-one': return g(bar(8) + circle(20));
      case 'cf-one-required': return g(bar(8) + bar(15));
      case 'cf-many': return g(crow + circle(21));
      case 'cf-many-required': return g(crow + bar(19));
      case 'none': return '';
      default: return g('<path class="solid" d="M0 0 L12 -5 L12 5 Z"/>');
    }
  }

  function box(name) {
    const n = tableEls[name];
    return { l: n.offsetLeft, t: n.offsetTop, r: n.offsetLeft + n.offsetWidth, b: n.offsetTop + n.offsetHeight, node: n };
  }

  function anchorY(bx, ep, frac) {
    if (ep.col) {
      const row = bx.node.querySelector(`[data-col="${CSS.escape(ep.col)}"]`);
      if (row) return bx.t + row.offsetTop + row.offsetHeight / 2;
    }
    return bx.t + (bx.b - bx.t) * frac;
  }

  function geometry(c, offset) {
    const A = box(c.a.table);
    const B = box(c.b.table);
    const self = c.a.table === c.b.table;
    const ya = anchorY(A, c.a, self ? 0.4 : 0.5) + (c.a.col ? 0 : offset);
    let yb = anchorY(B, c.b, self ? 0.75 : 0.5) + (c.b.col ? 0 : offset);
    if (self && Math.abs(ya - yb) < 8) yb = ya + 18;

    const gap = 2 * STUB + 24; // facing sides need room for both stubs
    let x1, x2, d1, d2, c1x, c2x;
    if (!self && A.r + gap < B.l) { x1 = A.r; d1 = 1; x2 = B.l; d2 = -1; }
    else if (!self && B.r + gap < A.l) { x1 = A.l; d1 = -1; x2 = B.r; d2 = 1; }
    else { x1 = A.r; x2 = B.r; d1 = 1; d2 = 1; }

    // the curve runs between the outer ends of the two stubs
    const ax = x1 + d1 * STUB;
    const bx = x2 + d2 * STUB;
    if (d1 !== d2) {
      const k = Math.max(24, Math.abs(bx - ax) / 2);
      c1x = ax + d1 * k;
      c2x = bx + d2 * k;
    } else {
      c1x = c2x = Math.max(ax, bx) + 40 + Math.min(80, Math.abs(yb - ya) / 4);
    }
    const mid = {
      x: (ax + 3 * c1x + 3 * c2x + bx) / 8,
      y: (ya + yb) / 2,
    };
    return {
      d: `M${ax} ${ya} C${c1x} ${ya} ${c2x} ${yb} ${bx} ${yb}`,
      a: { x: x1, y: ya, dir: d1 }, b: { x: x2, y: yb, dir: d2 }, mid,
    };
  }

  function draw() {
    const status = checked && checked.code === el.code.value ? checked.status : null;
    const parts = [];
    const hidden = new Set();
    const pairCount = {};
    let hiddenCount = 0;

    conns.forEach((c, idx) => {
      if (c.invalid) return;
      const missing = [c.a.table, c.b.table].filter(t => !tableEls[t]);
      if (missing.length) { hiddenCount++; missing.forEach(t => hidden.add(t)); return; }
      const key = [c.a.table, c.b.table].sort().join('|');
      const k = pairCount[key] = (pairCount[key] || 0) + 1;
      const offset = k === 1 ? 0 : (k % 2 ? 1 : -1) * Math.floor(k / 2) * 18;
      const g = geometry(c, offset);
      const shapes = D2.endShapes(c);
      const cls = 'wire' + (status ? ' ' + status[idx] : '');
      parts.push(`<g class="${cls}" data-line="${c.line}"><path class="line" d="${g.d}"/>` +
        markerSvg(shapes.a, g.a.x, g.a.y, g.a.dir) + markerSvg(shapes.b, g.b.x, g.b.y, g.b.dir) +
        (c.label ? `<text class="wire-label" x="${g.mid.x}" y="${g.mid.y - 6}">${esc(c.label)}</text>` : '') + '</g>');
    });

    el.wires.innerHTML = parts.join('');
    el.hiddenNote.hidden = hiddenCount === 0;
    if (hiddenCount) {
      el.hiddenNote.textContent = t('hidden', hiddenCount, [...hidden].join(', '));
    }
  }

  // ---------- editor

  function lev(a, b) {
    const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = dp[j];
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return dp[b.length];
  }

  function suggest(name, options) {
    let best = null, bestD = 3;
    for (const o of options) {
      const d = lev(name.toLowerCase(), o.toLowerCase());
      if (d < bestD) { best = o; bestD = d; }
    }
    return best ? t('didYouMean', best) : '';
  }

  function validate(list) {
    const errs = [];
    for (const c of list) {
      c.invalid = false;
      for (const ep of [c.a, c.b]) {
        const tbl = level.tableMap[ep.table];
        if (!tbl) {
          errs.push({ line: c.line, text: () => t('unknownTable', ep.table) + suggest(ep.table, Object.keys(level.tableMap)) });
          c.invalid = true;
        } else if (ep.col && !tbl.colMap[ep.col]) {
          errs.push({ line: c.line, text: () => t('unknownCol', tbl.name, ep.col) + suggest(ep.col, Object.keys(tbl.colMap)) });
          c.invalid = true;
        }
      }
    }
    return errs;
  }

  let errors = [];
  function reparse() {
    const res = D2.parse(el.code.value);
    conns = res.conns;
    errors = res.errors.concat(validate(conns)).sort((a, b) => a.line - b.line);
    renderGutter();
    renderDiagnostics();
    draw();
  }

  // Line numbers. With wrapping on, one code line can take several visual rows,
  // so each line is measured in a hidden mirror of the textarea.
  let wrapOn = true;
  let lineTops = [];
  function renderGutter() {
    const lines = el.code.value.split('\n');
    const bad = new Set(errors.map(e => e.line));
    let heights = null;
    if (wrapOn) {
      el.mirror.style.width = Math.max(0, el.code.clientWidth - 24) + 'px'; // minus textarea padding
      el.mirror.innerHTML = lines.map(l => `<div>${esc(l) || '&#8203;'}</div>`).join('');
      heights = Array.from(el.mirror.children, d => d.offsetHeight || LINE_H);
      el.mirror.innerHTML = '';
    }
    let html = '';
    let top = 0;
    lineTops = [];
    lines.forEach((_, i) => {
      const h = heights ? heights[i] : LINE_H;
      lineTops.push(top);
      top += h;
      html += `<div${bad.has(i + 1) ? ' class="err"' : ''} style="height:${h}px">${i + 1}</div>`;
    });
    el.gutter.innerHTML = html + '<div style="height:80px"></div>';
    el.gutter.scrollTop = el.code.scrollTop;
  }

  function setWrap(on) {
    wrapOn = on;
    el.wrap.checked = on;
    el.code.setAttribute('wrap', on ? 'soft' : 'off');
    el.code.classList.toggle('wrap', on);
    store.wrap = on;
    saveStore();
    renderGutter();
  }

  function renderDiagnostics() {
    el.diagnostics.innerHTML = errors.map(e =>
      `<button type="button" class="diag" data-line="${e.line}"><span class="ln">${esc(t('line', e.line))}</span>${esc(errText(e))}</button>`).join('');
  }

  function goToLine(n) {
    const lines = el.code.value.split('\n');
    let pos = 0;
    for (let i = 0; i < n - 1 && i < lines.length; i++) pos += lines[i].length + 1;
    el.code.focus();
    el.code.setSelectionRange(pos, pos + (lines[n - 1] || '').length);
    el.code.scrollTop = Math.max(0, (lineTops[n - 1] || 0) - 2 * LINE_H);
  }

  // spaced: put a space before the text if it would glue onto a word, and one
  // after it, so clicking two names in a row gives "a b " instead of "ab".
  let editorTouched = false;
  function insertAtCursor(text, spaced) {
    const ta = el.code;
    if (!editorTouched) {
      ta.setSelectionRange(ta.value.length, ta.value.length);
      editorTouched = true;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    if (spaced) {
      const prev = ta.value[start - 1];
      const next = ta.value[end];
      if (prev !== undefined && !/[\s([{.]/.test(prev)) text = ' ' + text;
      if (next === undefined || !/[ \t]/.test(next)) text += ' ';
    }
    ta.setRangeText(text, start, end, 'end');
    ta.focus();
    onCodeChange();
  }

  let saveTimer = null;
  function onCodeChange() {
    reparse();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { ls.code = el.code.value; saveStore(); }, 300);
  }

  function onEditorKey(e) {
    const ta = el.code;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCheck();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end');
      onCodeChange();
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      const before = ta.value.slice(0, ta.selectionStart);
      const cur = before.slice(before.lastIndexOf('\n') + 1);
      let indent = cur.match(/^\s*/)[0];
      if (/\{\s*$/.test(cur)) indent += '  ';
      e.preventDefault();
      ta.setRangeText('\n' + indent, ta.selectionStart, ta.selectionEnd, 'end');
      onCodeChange();
    } else if (e.key === '}') {
      // dedent a closing brace typed on an otherwise blank line
      const before = ta.value.slice(0, ta.selectionStart);
      const lineStart = before.lastIndexOf('\n') + 1;
      const cur = before.slice(lineStart);
      if (/^ {2,}$/.test(cur) && ta.selectionStart === ta.selectionEnd) {
        e.preventDefault();
        ta.setRangeText(cur.slice(2) + '}', lineStart, ta.selectionStart, 'end');
        onCodeChange();
      }
    }
  }

  // ---------- checking

  function matchConn(c) {
    const ta = c.a.table, tb = c.b.table;
    const cands = level.rels.filter(r => (r.child === ta && r.parent === tb) || (r.child === tb && r.parent === ta));
    if (!cands.length) {
      return { error: ta === tb ? t('noSelf', ta) : t('noRel', ta, tb) };
    }
    const fits = [];
    for (const r of cands) {
      for (const aIsChild of [true, false]) {
        const ch = aIsChild ? c.a : c.b;
        const pa = aIsChild ? c.b : c.a;
        if (ch.table !== r.child || pa.table !== r.parent) continue;
        if (ch.col && ch.col !== r.fk) continue;
        if (pa.col && pa.col !== r.pk) continue;
        fits.push({ rel: r, aIsChild });
      }
    }
    if (fits.length === 1) return fits[0];
    if (!fits.length) {
      if (cands.length === 1) {
        const r = cands[0];
        return { error: t('wrongCols', r.child, r.fk, r.parent, r.pk) };
      }
      return { error: t('colsNoMatch', ta, tb) };
    }
    if (ta === tb) return { error: t('selfNeedsCols', ta) };
    return { error: t('parallelNeedsCols', ta, tb) };
  }

  function endName(rel, which) {
    if (rel.child !== rel.parent) return which === 'child' ? rel.child : rel.parent;
    return which === 'child' ? `${rel.child}.${rel.fk}` : `${rel.parent}.${rel.pk}`;
  }

  function endMsg(rel, which, actual) {
    const expected = which === 'child' ? rel.childEnd : rel.parentEnd;
    if (actual === expected) return null;
    const where = esc(endName(rel, which));
    if (!D2.isCrowsFoot(actual)) {
      return actual === 'none' ? t('noMarker', where) : t('plainArrow', where, esc(actual));
    }
    const here = level.tableMap[which === 'child' ? rel.child : rel.parent];
    const other = level.tableMap[which === 'child' ? rel.parent : rel.child];
    const q = L(which === 'child' ? rel.childQ : rel.parentQ) || t('defaultQ', L(other.one), here.name);
    return t('wrongMarker', where, t('shapeWords')[actual], esc(q));
  }

  function check() {
    const results = [];
    const matched = new Map();
    conns.forEach((c, idx) => {
      const m = matchConn(c);
      if (m.error) { results.push({ ok: false, msgs: [esc(m.error)] }); return; }
      const { rel, aIsChild } = m;
      if (matched.has(rel)) {
        results.push({ ok: false, msgs: [t('alreadyDrawn', conns[matched.get(rel)].line)] });
        return;
      }
      matched.set(rel, idx);
      const shapes = D2.endShapes(c);
      const childShape = aIsChild ? shapes.a : shapes.b;
      const parentShape = aIsChild ? shapes.b : shapes.a;
      let msgs;
      if (childShape !== rel.childEnd && parentShape !== rel.parentEnd &&
          childShape === rel.parentEnd && parentShape === rel.childEnd) {
        msgs = [t('swapped')];
      } else {
        msgs = [endMsg(rel, 'child', childShape), endMsg(rel, 'parent', parentShape)].filter(Boolean);
      }
      results.push({ ok: !msgs.length, msgs });
    });
    return { results, missing: level.rels.length - matched.size };
  }

  function connText(c) {
    const ep = e => e.col ? `${e.table}.${e.col}` : e.table;
    return `${ep(c.a)} ${c.op} ${ep(c.b)}`;
  }

  function runCheck() {
    el.feedback.hidden = false;
    if (errors.length) {
      el.feedback.innerHTML = `<div class="fb-summary bad">${esc(t('fixFirst'))}</div>`;
      return;
    }
    if (!conns.length) {
      el.feedback.innerHTML = `<div class="fb-summary bad">${esc(t('writeOne'))}</div>`;
      return;
    }
    const { results, missing } = check();
    checked = { code: el.code.value, status: results.map(r => (r.ok ? 'ok' : 'bad')) };
    draw();

    const correct = results.filter(r => r.ok).length;
    const total = level.rels.length;
    const solved = correct === total && missing === 0 && results.length === total;
    const items = results.map((r, i) => {
      const c = conns[i];
      const body = r.ok ? t('correct') : r.msgs.join('<br>');
      return `<li class="${r.ok ? 'ok' : 'bad'}"><button type="button" class="fb-line" data-line="${c.line}">${esc(t('line', c.line))}</button>` +
        `<code>${esc(connText(c))}</code><div class="fb-msg">${body}</div></li>`;
    });
    if (missing > 0) {
      items.push(`<li class="missing"><span class="fb-line">${esc(t('missingTag'))}</span><div class="fb-msg">${esc(t('missing', missing))}</div></li>`);
    }

    let summary;
    if (solved) {
      const next = LEVELS.find(l => l.id === level.id + 1);
      summary = `<div class="fb-summary ok">${t('complete', total)}` +
        (next ? ` <button type="button" class="btn primary small" data-next="${next.id}">${esc(t('next', L(next.title)))}</button>` : esc(t('lastLevel'))) + '</div>';
      if (!ls.solved) { ls.solved = true; saveStore(); renderNav(); }
    } else {
      summary = `<div class="fb-summary bad">${esc(t('score', correct, total))}</div>`;
    }
    el.feedback.innerHTML = summary + `<ul class="fb-list">${items.join('')}</ul>`;
  }

  // ---------- D2 export / solution

  function tablesD2(lv) {
    return lv.tables.map(t => {
      const cols = t.columns.map(c => {
        const cons = [c.pk && 'primary_key', c.fk && 'foreign_key', c.uk && 'unique'].filter(Boolean);
        const cs = !cons.length ? '' : cons.length === 1 ? ` {constraint: ${cons[0]}}` : ` {constraint: [${cons.join('; ')}]}`;
        const type = /[()]/.test(c.type) ? `"${c.type}"` : c.type;
        return `  ${c.name}: ${type}${cs}`;
      });
      return `${t.name}: {\n  shape: sql_table\n${cols.join('\n')}\n}`;
    }).join('\n\n');
  }

  function solutionD2(lv) {
    return lv.rels.map(r =>
      `${r.child}.${r.fk} -> ${r.parent}.${r.pk}: ${L(r.label)} {\n` +
      `  source-arrowhead.shape: ${r.childEnd}\n` +
      `  target-arrowhead.shape: ${r.parentEnd}\n}`).join('\n\n') + '\n';
  }

  function fullD2() {
    return `${t('d2Level', level.id, L(level.title))}\ndirection: right\n\n${tablesD2(level)}\n\n${t('d2Connections')}\n${el.code.value.trim()}\n`;
  }

  async function copyText(text, msg) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e2) { /* ignore */ }
      ta.remove();
    }
    toast(msg);
  }

  let toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
  }

  function openDialog(d) {
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', '');
  }

  // ---------- wiring

  function legendSvg(shape) {
    return `<rect class="ent" x="-6" y="2.5" width="13" height="19" rx="2"/>` +
      `<g class="wire"><path class="line" d="M${7 + STUB} 12 H90"/>${markerSvg(shape, 7, 12, 1)}</g>`;
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-title]').forEach(n => { n.title = t(n.dataset.i18nTitle); });
    document.querySelectorAll('[data-i18n-aria]').forEach(n => { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));

    el.helpBody.innerHTML = I18N[lang].helpHtml;
    el.helpBody.querySelectorAll('[data-legend]').forEach(s => { s.innerHTML = legendSvg(s.dataset.legend); });

    const words = t('shapeWords');
    el.chips.innerHTML = D2.CROWS_FOOT.map(s =>
      `<button type="button" class="chip" data-shape="${s}" title="${esc(t('insertShape', s, words[s]))}">` +
      `<svg viewBox="-8 0 52 24" aria-hidden="true">${legendSvg(s)}</svg><span>${s.replace('cf-', '')}</span></button>`).join('');

    if (level) {
      renderNav();
      renderBrief();
      renderTables();
      renderDiagnostics();
      draw();
      if (!el.feedback.hidden) runCheck();
    }
  }

  function setLang(l) {
    lang = I18N[l] ? l : 'en';
    store.lang = lang;
    saveStore();
    applyLang();
  }

  // ---------- resizable left panel

  let panelW = PANEL_W;
  function setPanelW(w) {
    const max = Math.max(320, window.innerWidth - 360);
    panelW = Math.round(clamp(w, 300, max));
    el.layout.style.setProperty('--panel-w', panelW + 'px');
  }

  function initSplitter() {
    const sp = el.splitter;
    sp.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      sp.setPointerCapture(e.pointerId);
      document.body.classList.add('is-resizing');
      const left = el.layout.getBoundingClientRect().left;
      const move = ev => setPanelW(ev.clientX - left);
      const up = () => {
        sp.removeEventListener('pointermove', move);
        sp.removeEventListener('pointerup', up);
        sp.removeEventListener('pointercancel', up);
        document.body.classList.remove('is-resizing');
        store.panelW = panelW;
        saveStore();
      };
      sp.addEventListener('pointermove', move);
      sp.addEventListener('pointerup', up);
      sp.addEventListener('pointercancel', up);
    });
    sp.addEventListener('dblclick', () => { setPanelW(PANEL_W); store.panelW = panelW; saveStore(); });
    sp.addEventListener('keydown', e => {
      const step = e.shiftKey ? 60 : 20;
      if (e.key === 'ArrowLeft') setPanelW(panelW - step);
      else if (e.key === 'ArrowRight') setPanelW(panelW + step);
      else return;
      e.preventDefault();
      store.panelW = panelW;
      saveStore();
    });
    window.addEventListener('resize', () => setPanelW(store.panelW || panelW));
    setPanelW(store.panelW || PANEL_W);
  }

  function init() {
    lang = store.lang && I18N[store.lang] ? store.lang
      : (navigator.language || '').toLowerCase().startsWith('sv') ? 'sv' : 'en';
    applyLang();
    initSplitter();

    document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

    el.chips.addEventListener('mousedown', e => e.preventDefault()); // keep textarea focus/selection
    el.chips.addEventListener('click', e => {
      const b = e.target.closest('[data-shape]');
      if (b) insertAtCursor(b.dataset.shape, true);
    });

    el.nav.addEventListener('click', e => {
      const b = e.target.closest('[data-level]');
      if (b) loadLevel(Number(b.dataset.level));
    });

    el.code.addEventListener('input', onCodeChange);
    el.code.addEventListener('focus', () => { editorTouched = true; });
    el.code.addEventListener('keydown', onEditorKey);
    el.code.addEventListener('scroll', () => { el.gutter.scrollTop = el.code.scrollTop; });
    el.wrap.addEventListener('change', () => setWrap(el.wrap.checked));
    if (window.ResizeObserver) {
      let lastW = 0;
      new ResizeObserver(() => {
        const w = el.code.clientWidth;
        if (w !== lastW) { lastW = w; if (wrapOn) renderGutter(); }
      }).observe(el.code);
    }

    const lineJump = e => {
      const b = e.target.closest('button[data-line]');
      if (b) goToLine(Number(b.dataset.line));
    };
    el.diagnostics.addEventListener('click', lineJump);
    el.feedback.addEventListener('click', e => {
      const next = e.target.closest('[data-next]');
      if (next) loadLevel(Number(next.dataset.next));
      else lineJump(e);
    });

    $('#checkBtn').addEventListener('click', runCheck);
    $('#templateBtn').addEventListener('click', () => {
      const ta = el.code;
      const before = ta.value.slice(0, ta.selectionStart);
      const lead = before && !before.endsWith('\n') ? '\n' : '';
      const label = lang === 'sv' ? 'etikett' : 'label';
      insertAtCursor(`${lead}a -> b: ${label} {\n  source-arrowhead.shape: cf-\n  target-arrowhead.shape: cf-\n}\n`);
    });
    $('#exportBtn').addEventListener('click', () => copyText(fullD2(), t('copiedD2')));
    $('#helpBtn').addEventListener('click', () => openDialog(el.help));
    $('#solutionBtn').addEventListener('click', () => {
      el.solutionCode.textContent = solutionD2(level);
      openDialog(el.solution);
    });
    $('#copySolutionBtn').addEventListener('click', () => copyText(solutionD2(level), t('copiedSolution')));
    $('#loadSolutionBtn').addEventListener('click', () => {
      if (el.code.value.trim() && !confirm(t('confirmLoad'))) return;
      el.code.value = solutionD2(level);
      el.solution.close();
      placeAll();
      onCodeChange();
    });
    $('#resetBtn').addEventListener('click', () => {
      if (!confirm(t('confirmReset'))) return;
      ls.code = L(level.starter) || '';
      ls.pos = {};
      saveStore();
      loadLevel(level.id);
    });
    el.placeAll.addEventListener('click', placeAll);
    $('#zoomIn').addEventListener('click', () => setZoom(zoom + 0.1));
    $('#zoomOut').addEventListener('click', () => setZoom(zoom - 0.1));
    $('#zoomFit').addEventListener('click', zoomToFit);
    setZoom(store.zoom || (window.innerWidth < 900 ? 0.6 : 1));

    for (const d of [el.help, el.solution]) {
      d.addEventListener('click', e => { if (e.target === d) d.close(); });
    }

    wrapOn = store.wrap !== false;
    loadLevel(store.current || 1);
    setWrap(wrapOn);
    if (!store.seenHelp) {
      store.seenHelp = true;
      saveStore();
      openDialog(el.help);
    }
  }

  init();
})();
