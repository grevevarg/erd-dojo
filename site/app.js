(function () {
  'use strict';

  const D2 = window.D2Lite;
  const STORE_KEY = 'erd-dojo:v1';
  const CANVAS_W = 1600;
  const CANVAS_H = 1100;
  const TABLE_W = 250;
  const LINE_H = 20; // must match the editor's line-height

  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const el = {
    nav: $('#levelNav'), tag: $('#levelTag'), title: $('#levelTitle'), intro: $('#levelIntro'),
    concept: $('#levelConcept'), rules: $('#levelRules'),
    code: $('#code'), gutter: $('#gutter'), diagnostics: $('#diagnostics'), feedback: $('#feedback'),
    chips: $('#shapeChips'), tray: $('#tray'), placeAll: $('#placeAllBtn'),
    viewport: $('#viewport'), sizer: $('#sizer'), canvas: $('#canvas'), zoomLabel: $('#zoomLabel'), wires: $('#wires'), hiddenNote: $('#hiddenNote'),
    help: $('#helpDialog'), solution: $('#solutionDialog'), solutionCode: $('#solutionCode'), toast: $('#toast'),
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
    if (!store.levels[lv.id]) store.levels[lv.id] = { code: lv.starter || '', pos: {}, solved: false };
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
      return `<button type="button" class="${cls}" data-level="${lv.id}" title="Level ${lv.id}: ${esc(lv.title)}${solved ? ' (solved)' : ''}">` +
        `<span class="num">${solved ? '✓' : lv.id}</span><span class="nm">${esc(lv.title)}</span></button>`;
    }).join('');
  }

  function renderBrief() {
    el.tag.textContent = `Level ${level.id} · ${level.difficulty}`;
    el.title.textContent = level.title;
    el.intro.textContent = level.intro;
    el.concept.innerHTML = level.concept;
    el.rules.className = 'rules' + (level.prose ? ' prose' : '');
    el.rules.innerHTML = level.prose
      ? level.rules.map(r => `<p>${esc(r)}</p>`).join('')
      : `<ul>${level.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`;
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
        card.innerHTML = `<span class="tc-name">${esc(t.name)}</span><span class="tc-meta">${t.columns.length} cols</span>`;
        card.addEventListener('pointerdown', e => startDrag(e, t.name, true));
        card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); placeDefault(t.name); } });
        el.tray.appendChild(card);
      }
    }
    if (!el.tray.children.length) {
      el.tray.innerHTML = '<span class="tray-empty">All tables placed — drag one back here to remove it.</span>';
    } else {
      el.tray.insertAdjacentHTML('afterbegin', '<span class="tray-label">Tables</span>');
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
          if (ref) insertAtCursor(ref.dataset.ref);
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
      w = Math.max(w, p.x + TABLE_W + 90); // room for self-reference loops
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

  function markerSvg(shape, x, y, dir) {
    const g = inner => `<g transform="translate(${x} ${y}) scale(${dir} 1)">${inner}</g>`;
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

    let x1, x2, d1, d2, c1x, c2x;
    if (!self && A.r + 30 < B.l) { x1 = A.r; d1 = 1; x2 = B.l; d2 = -1; }
    else if (!self && B.r + 30 < A.l) { x1 = A.l; d1 = -1; x2 = B.r; d2 = 1; }
    else { x1 = A.r; x2 = B.r; d1 = 1; d2 = 1; }

    if (d1 !== d2) {
      const k = Math.max(40, Math.abs(x2 - x1) / 2);
      c1x = x1 + d1 * k;
      c2x = x2 + d2 * k;
    } else {
      c1x = c2x = Math.max(x1, x2) + 60 + Math.min(80, Math.abs(yb - ya) / 4);
    }
    const mid = {
      x: (x1 + 3 * c1x + 3 * c2x + x2) / 8,
      y: (ya + 3 * ya + 3 * yb + yb) / 8,
    };
    return {
      d: `M${x1} ${ya} C${c1x} ${ya} ${c2x} ${yb} ${x2} ${yb}`,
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
      el.hiddenNote.textContent = `${hiddenCount} connection${hiddenCount > 1 ? 's' : ''} not drawn — place ${[...hidden].join(', ')} on the canvas.`;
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
    return best ? ` — did you mean "${best}"?` : '';
  }

  function validate(list) {
    const errs = [];
    for (const c of list) {
      c.invalid = false;
      for (const ep of [c.a, c.b]) {
        const t = level.tableMap[ep.table];
        if (!t) {
          errs.push({ line: c.line, msg: `Unknown table "${ep.table}"${suggest(ep.table, Object.keys(level.tableMap))}` });
          c.invalid = true;
        } else if (ep.col && !t.colMap[ep.col]) {
          errs.push({ line: c.line, msg: `Table "${t.name}" has no column "${ep.col}"${suggest(ep.col, Object.keys(t.colMap))}` });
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

  function renderGutter() {
    const count = el.code.value.split('\n').length;
    const bad = new Set(errors.map(e => e.line));
    let html = '';
    for (let i = 1; i <= count; i++) html += (bad.has(i) ? `<span class="err">${i}</span>` : i) + '\n';
    el.gutter.innerHTML = html + '\n\n';
    el.gutter.scrollTop = el.code.scrollTop;
  }

  function renderDiagnostics() {
    el.diagnostics.innerHTML = errors.map(e =>
      `<button type="button" class="diag" data-line="${e.line}"><span class="ln">Line ${e.line}</span>${esc(e.msg)}</button>`).join('');
  }

  function goToLine(n) {
    const lines = el.code.value.split('\n');
    let pos = 0;
    for (let i = 0; i < n - 1 && i < lines.length; i++) pos += lines[i].length + 1;
    el.code.focus();
    el.code.setSelectionRange(pos, pos + (lines[n - 1] || '').length);
    el.code.scrollTop = Math.max(0, (n - 3) * LINE_H);
  }

  let editorTouched = false;
  function insertAtCursor(text) {
    const ta = el.code;
    if (!editorTouched) {
      ta.setSelectionRange(ta.value.length, ta.value.length);
      editorTouched = true;
    }
    ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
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
      return { error: ta === tb ? `${ta} doesn't reference itself in this schema.` : `There is no relationship between ${ta} and ${tb} in this schema.` };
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
        return { error: `This connects the wrong columns. ${r.child} references ${r.parent} through its foreign key ${r.child}.${r.fk}, which points at ${r.parent}.${r.pk}.` };
      }
      return { error: `These columns don't match any relationship between ${ta} and ${tb}. Connect a foreign key column to the key it references.` };
    }
    if (ta === tb) {
      return { error: `${ta} references itself, so connect the specific columns on both ends (${ta}.column -> ${ta}.column) to make clear which end is which.` };
    }
    return { error: `${ta} and ${tb} are linked by more than one relationship. Connect the specific columns (table.column) so it's clear which one this line is.` };
  }

  const SHAPE_WORDS = {
    'cf-one': 'zero or one', 'cf-one-required': 'exactly one', 'cf-many': 'zero or more', 'cf-many-required': 'one or more',
  };

  function endName(rel, which) {
    if (rel.child !== rel.parent) return which === 'child' ? rel.child : rel.parent;
    return which === 'child' ? `${rel.child}.${rel.fk}` : `${rel.parent}.${rel.pk}`;
  }

  function endMsg(rel, which, actual) {
    const expected = which === 'child' ? rel.childEnd : rel.parentEnd;
    if (actual === expected) return null;
    const where = esc(endName(rel, which));
    if (!D2.isCrowsFoot(actual)) {
      const what = actual === 'none' ? 'has no marker' : `has a plain “${esc(actual)}” arrowhead`;
      return `The <b>${where}</b> end ${what}. It needs a crow's foot shape (cf-one, cf-one-required, cf-many or cf-many-required).`;
    }
    const here = level.tableMap[which === 'child' ? rel.child : rel.parent];
    const other = level.tableMap[which === 'child' ? rel.parent : rel.child];
    const q = (which === 'child' ? rel.childQ : rel.parentQ) || `For one ${other.one}, how many ${here.name} can there be`;
    return `The marker at the <b>${where}</b> end (${SHAPE_WORDS[actual]}) is off. ${esc(q)} — and is zero allowed?`;
  }

  function check() {
    const results = [];
    const matched = new Map();
    conns.forEach((c, idx) => {
      const m = matchConn(c);
      if (m.error) { results.push({ ok: false, msgs: [esc(m.error)] }); return; }
      const { rel, aIsChild } = m;
      if (matched.has(rel)) {
        results.push({ ok: false, msgs: [`This relationship is already drawn on line ${conns[matched.get(rel)].line}.`] });
        return;
      }
      matched.set(rel, idx);
      const shapes = D2.endShapes(c);
      const childShape = aIsChild ? shapes.a : shapes.b;
      const parentShape = aIsChild ? shapes.b : shapes.a;
      let msgs;
      if (childShape !== rel.childEnd && parentShape !== rel.parentEnd &&
          childShape === rel.parentEnd && parentShape === rel.childEnd) {
        msgs = ['The two markers are swapped. Remember: a marker counts the table it sits <em>next to</em>.'];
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
      el.feedback.innerHTML = '<div class="fb-summary bad">Fix the errors in the editor first.</div>';
      return;
    }
    if (!conns.length) {
      el.feedback.innerHTML = '<div class="fb-summary bad">Write at least one connection first.</div>';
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
      const body = r.ok ? 'Correct.' : r.msgs.join('<br>');
      return `<li class="${r.ok ? 'ok' : 'bad'}"><button type="button" class="fb-line" data-line="${c.line}">Line ${c.line}</button>` +
        `<code>${esc(connText(c))}</code><div class="fb-msg">${body}</div></li>`;
    });
    if (missing > 0) {
      items.push(`<li class="missing"><span class="fb-line">Missing</span><div class="fb-msg">${missing} relationship${missing > 1 ? 's are' : ' is'} not drawn yet. Every foreign key is one relationship.</div></li>`);
    }

    let summary;
    if (solved) {
      const next = LEVELS.find(l => l.id === level.id + 1);
      summary = `<div class="fb-summary ok"><strong>Level complete!</strong> All ${total} relationships are correct.` +
        (next ? ` <button type="button" class="btn primary small" data-next="${next.id}">Next: ${esc(next.title)} →</button>` : ' That was the last level — nicely done.') + '</div>';
      if (!ls.solved) { ls.solved = true; saveStore(); renderNav(); }
    } else {
      summary = `<div class="fb-summary bad">${correct} of ${total} relationships correct.</div>`;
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
      `${r.child}.${r.fk} -> ${r.parent}.${r.pk}: ${r.label} {\n` +
      `  source-arrowhead.shape: ${r.childEnd}\n` +
      `  target-arrowhead.shape: ${r.parentEnd}\n}`).join('\n\n') + '\n';
  }

  function fullD2() {
    return `# Level ${level.id}: ${level.title}\ndirection: right\n\n${tablesD2(level)}\n\n# Connections\n${el.code.value.trim()}\n`;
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
      `<g class="wire"><path class="line" d="M7 12 H90"/>${markerSvg(shape, 7, 12, 1)}</g>`;
  }

  function init() {
    document.querySelectorAll('[data-legend]').forEach(s => { s.innerHTML = legendSvg(s.dataset.legend); });

    el.chips.innerHTML = D2.CROWS_FOOT.map(s =>
      `<button type="button" class="chip" data-shape="${s}" title="Insert ${s} (${SHAPE_WORDS[s]})">` +
      `<svg viewBox="-8 0 52 24" aria-hidden="true">${legendSvg(s)}</svg><span>${s.replace('cf-', '')}</span></button>`).join('');
    el.chips.addEventListener('mousedown', e => e.preventDefault()); // keep textarea focus/selection
    el.chips.addEventListener('click', e => {
      const b = e.target.closest('[data-shape]');
      if (b) insertAtCursor(b.dataset.shape);
    });

    el.nav.addEventListener('click', e => {
      const b = e.target.closest('[data-level]');
      if (b) loadLevel(Number(b.dataset.level));
    });

    el.code.addEventListener('input', onCodeChange);
    el.code.addEventListener('focus', () => { editorTouched = true; });
    el.code.addEventListener('keydown', onEditorKey);
    el.code.addEventListener('scroll', () => { el.gutter.scrollTop = el.code.scrollTop; });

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
      insertAtCursor(`${lead}a -> b: label {\n  source-arrowhead.shape: cf-\n  target-arrowhead.shape: cf-\n}\n`);
    });
    $('#exportBtn').addEventListener('click', () => copyText(fullD2(), 'Full D2 copied to clipboard'));
    $('#helpBtn').addEventListener('click', () => openDialog(el.help));
    $('#solutionBtn').addEventListener('click', () => {
      el.solutionCode.textContent = solutionD2(level);
      openDialog(el.solution);
    });
    $('#copySolutionBtn').addEventListener('click', () => copyText(solutionD2(level), 'Solution copied'));
    $('#loadSolutionBtn').addEventListener('click', () => {
      if (el.code.value.trim() && !confirm('Replace your connections with the solution?')) return;
      el.code.value = solutionD2(level);
      el.solution.close();
      placeAll();
      onCodeChange();
    });
    $('#resetBtn').addEventListener('click', () => {
      if (!confirm('Reset this level? Your connections and table positions will be cleared.')) return;
      ls.code = level.starter || '';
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

    loadLevel(store.current || 1);
    if (!store.seenHelp) {
      store.seenHelp = true;
      saveStore();
      openDialog(el.help);
    }
  }

  init();
})();
