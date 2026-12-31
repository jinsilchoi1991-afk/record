/* 노트 안의 시트 블록 — 구글시트처럼 칸을 옮겨 다니며 쓰는 표. notes.js 보다 먼저 불러온다.
   블록: { id, type:'sheet', name, half, small, tab, tabs:[{ name, w:[열 너비], rows:[[칸]] }] }
   합친 칸: 탭의 m:[[줄, 열, 높이, 너비]] — 글자는 왼쪽 위 칸에만 있고 가려진 칸은 비워 둔다. '표' 블록도 같은 형식(0번 줄 = 머리글)
   칸: 글자만 있으면 '글자', 꾸밈이 있으면 { t:'글자', b:1, bg:'#색' }  (수식·동시 편집은 없음) */
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const val = c => c == null ? '' : typeof c === 'object' ? String(c.t ?? '') : String(c);
  const okColor = c => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '';
  const dark = h => { const n = parseInt(h.length < 7 ? h.slice(1).replace(/./g, '$&$&') : h.slice(1, 7), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 120; };
  const css = c => c && typeof c === 'object' ? `${c.b ? 'font-weight:600;' : ''}${okColor(c.bg) ? `background-color:${c.bg};${dark(c.bg) ? 'color:#fff;' : ''}` : ''}` : '';
  const colName = i => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
  const DEF_W = 150, MIN_ROWS = 8, MIN_COLS = 4, SPARE_ROWS = 3;
  const COLORS = [['#fff2cc', '노랑'], ['#fbdcc0', '주황'], ['#f9dfe6', '분홍'], ['#d9eaf7', '파랑'], ['#dcefdc', '초록'], ['', '색 없음']];

  const blank = (name = '시트1', head = []) => ({ name, w: [], rows: head.length ? [head.map(t => ({ t, b: 1 }))] : [] });
  const create = (id, name = '시트', head = []) => ({ id, type: 'sheet', name, tab: 0, tabs: [blank('시트1', head)] });
  // ---------- 합친 칸 셈(시트와 표가 같이 쓴다) ----------
  const M = {
    at: (m, r, c) => (m || []).find(g => r >= g[0] && r < g[0] + g[2] && c >= g[1] && c < g[1] + g[3]),
    // 합친 칸에 걸치면 그 칸이 통째로 들어오게 네모를 넓힌다
    grow(m, b) {
      for (let again = true; again;) {
        again = false;
        for (const [r, c, h, w] of m || []) {
          if (r > b.r1 || r + h - 1 < b.r0 || c > b.c1 || c + w - 1 < b.c0) continue;
          const n = { r0: Math.min(b.r0, r), r1: Math.max(b.r1, r + h - 1), c0: Math.min(b.c0, c), c1: Math.max(b.c1, c + w - 1) };
          if (n.r0 !== b.r0 || n.r1 !== b.r1 || n.c0 !== b.c0 || n.c1 !== b.c1) { b = n; again = true; }
        }
      }
      return b;
    },
    drop: (m, b) => (m || []).filter(([r, c, h, w]) => r > b.r1 || r + h - 1 < b.r0 || c > b.c1 || c + w - 1 < b.c0),
    one: (m, b) => { const g = M.at(m, b.r0, b.c0); return g ? g[2] === b.r1 - b.r0 + 1 && g[3] === b.c1 - b.c0 + 1 : b.r0 === b.r1 && b.c0 === b.c1; },
    // 칸 하나의 colspan·rowspan. 가려진 칸이면 null
    attr(m, r, c) {
      const g = M.at(m, r, c);
      if (!g) return '';
      if (g[0] !== r || g[1] !== c) return null;
      return `${g[2] > 1 ? ` rowspan="${Number(g[2])}"` : ''}${g[3] > 1 ? ` colspan="${Number(g[3])}"` : ''}`;
    },
    // 줄(ax 0)·열(ax 1)을 at 자리에 n 개 넣거나(n > 0) 지울 때(n < 0) 합친 칸도 따라 움직인다
    shift: (m, ax, at, n) => (m || []).map(g => {
      g = [...g];
      const a = g[ax], h = g[ax + 2];
      if (n > 0) { if (at <= a) g[ax] = a + n; else if (at < a + h) g[ax + 2] = h + n; }
      else {
        const end = at - n, cut = (x, y) => Math.max(0, Math.min(y, end) - Math.max(x, at));
        g[ax] = a - cut(0, a); g[ax + 2] = h - cut(a, a + h);
      }
      return g;
    }).filter(g => g[2] > 0 && g[3] > 0 && g[2] * g[3] > 1)
  };
  const usedRows = t => { let n = t.rows.length; while (n && !(t.rows[n - 1] || []).some(c => val(c) || css(c))) n--; return (t.m || []).reduce((a, g) => Math.max(a, g[0] + g[2]), n); };
  const usedCols = t => (t.m || []).reduce((a, g) => Math.max(a, g[1] + g[3]), t.rows.reduce((m, r) => { let n = (r || []).length; while (n && !val(r[n - 1]) && !css(r[n - 1])) n--; return Math.max(m, n); }, 0));
  const tsvCell = s => /[\t\n"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  const text = b => (b.tabs || []).map(t => t.rows.slice(0, usedRows(t)).map(r => r.map(c => tsvCell(val(c))).join('\t')).join('\n')).join('\n\n');

  // 탭·줄바꿈이 든 붙여넣기 글자를 칸으로 나눈다(따옴표로 묶인 여러 줄 칸 포함)
  function parseTsv(s) {
    s = s.replace(/\r\n?/g, '\n').replace(/\n$/, '');
    const out = [[]];
    let i = 0;
    for (;;) {
      let cell = '', m = null;
      if (s[i] === '"' && (m = /^"((?:[^"]|"")*)"(?=[\t\n]|$)/.exec(s.slice(i)))) { cell = m[1].replace(/""/g, '"'); i += m[0].length; }
      else { const a = i; while (i < s.length && s[i] !== '\t' && s[i] !== '\n') i++; cell = s.slice(a, i); }
      out[out.length - 1].push(cell);
      if (i >= s.length) break;
      if (s[i] === '\n') out.push([]);
      i++;
    }
    return out;
  }
  function toHex(c) {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || '');
    const h = m ? '#' + [m[1], m[2], m[3]].map(n => Number(n).toString(16).padStart(2, '0')).join('') : okColor(c);
    return !h || /^#f{3,8}$/i.test(h) ? '' : h.toLowerCase();
  }
  // 구글시트·엑셀에서 복사하면 굵게·바탕색·합친 칸도 같이 온다. 칸 수가 글자 쪽과 맞을 때만 입힌다.
  function withStyles(grid, html) {
    if (!/<td/i.test(html || '')) return { g: grid };
    const rows = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('tr')], m = [];
    if (rows.length !== grid.length) return { g: grid };
    const trs = rows.map(() => []);
    rows.forEach((tr, i) => {
      let j = 0;
      for (const td of tr.children) {
        while (trs[i][j]) j++;
        const h = Math.min(td.rowSpan || 1, rows.length - i), w = td.colSpan || 1;
        if (w > 500) return;
        for (let a = 0; a < h; a++) for (let c = 0; c < w; c++) trs[i + a][j + c] = td;
        if (h * w > 1) m.push([i, j, h, w]);
        j += w;
      }
    });
    if (trs.some((r, i) => r.length !== grid[i].length || r.includes(undefined))) return { g: grid };
    return { m, g: grid.map((r, i) => r.map((t, j) => {
      const st = trs[i][j].style, o = { t };
      if (st.fontWeight === 'bold' || Number(st.fontWeight) >= 600) o.b = 1;
      const bg = toHex(st.backgroundColor);
      if (bg) o.bg = bg;
      return o.b || o.bg ? o : t;
    })) };
  }

  // 공유 화면·HTML 파일용(꾸밈을 직접 적어 어디서나 같은 모양)
  function readonly(b) {
    return (b.tabs || []).map(t => {
      const n = usedRows(t), m = usedCols(t);
      const name = (b.tabs.length > 1 ? `${b.name ? b.name + ' · ' : ''}${t.name}` : b.name) || '';
      return `<div style="margin:12px 0"><div style="font-weight:600;font-size:14px;margin-bottom:4px">${esc(name)}</div><div style="overflow-x:auto"><table style="border-collapse:collapse;font-size:14px">${
        Array.from({ length: n }, (_, i) => { const r = t.rows[i] || []; return `<tr>${Array.from({ length: m }, (_, j) => { const a = M.attr(t.m, i, j); return a === null ? '' : `<td${a} style="border:1px solid #dddfe4;padding:4px 8px;vertical-align:top;white-space:pre-wrap;${css(r[j])}">${esc(val(r[j]))}</td>`; }).join('')}</tr>`; }).join('')
      }</table></div></div>`;
    }).join('');
  }

  // api: { page() 지금 페이지, save(key) 저장 예약, uid(), render() 전체 다시 그리기 }
  function attach(container, api) {
    let sel = null;        // { bid, r, c, r2, c2 }
    let edit = false;      // 칸 안을 고치는 중인가(아니면 칸을 고른 상태)
    let before = null;     // 고치기 전 칸(Esc 로 되돌림)
    let live = false;      // 시트에 있던 중인가(다시 그린 뒤 그 칸으로 돌아간다)
    let drag = null;
    let pick = null;       // '셀 합병'를 누르고 끝 칸을 기다리는 중 { bid, r, c }

    const find = bid => (api.page()?.blocks || []).find(b => b.id === bid && b.type === 'sheet');
    const tabOf = b => b.tabs[Math.min(b.tab || 0, b.tabs.length - 1)];
    const root = bid => container.querySelector(`.mn-sh[data-sh="${CSS.escape(bid)}"]`);
    const cellEl = (bid, r, c) => root(bid)?.querySelector(`td[data-rc="${r}:${c}"]`);
    const mOf = bid => { const b = find(bid); return b ? tabOf(b).m : null; };
    const box = () => M.grow(mOf(sel.bid), { r0: Math.min(sel.r, sel.r2), r1: Math.max(sel.r, sel.r2), c0: Math.min(sel.c, sel.c2), c1: Math.max(sel.c, sel.c2) });
    // 가려진 칸을 가리키면 그 합친 칸의 왼쪽 위로
    const settle = () => { const g = sel && M.at(mOf(sel.bid), sel.r, sel.c); if (g) { sel.r = g[0]; sel.c = g[1]; } };
    function setPick(p) {
      pick = p;
      container.querySelectorAll('.mn-sh [data-shact="merge"]').forEach(x => { const on = !!p && x.closest('.mn-sh').dataset.sh === p.bid; x.classList.toggle('on', on); x.textContent = on ? '끝 칸을 누르세요' : '셀 합병'; });
    }
    function merge(bid) {
      const t = tabOf(find(bid)), b = box(), texts = [];
      let head = null;
      for (let i = b.r0; i <= b.r1; i++) for (let j = b.c0; j <= b.c1; j++) {
        const c = t.rows[i]?.[j];
        if (val(c).trim()) { texts.push(val(c)); head = head || c; }
        put(t, i, j, i === b.r0 && j === b.c0 ? c ?? '' : '');
      }
      const first = t.rows[b.r0][b.c0], look = css(first) ? first : head;
      put(t, b.r0, b.c0, look && typeof look === 'object' ? { ...look, t: texts.join('\n') } : texts.join('\n'));
      t.m = M.drop(t.m, b).concat([[b.r0, b.c0, b.r1 - b.r0 + 1, b.c1 - b.c0 + 1]]);
      sel = { bid, r: b.r0, c: b.c0, r2: b.r0, c2: b.c0 };
      api.save(); draw(bid); focusCell(false);
    }
    // small: 메모 사이에 끼는 작은 표 — 빈 칸을 한 줄만 둔다
    const shownRows = (t, b) => b.small ? usedRows(t) + 1 : Math.max(MIN_ROWS, usedRows(t) + SPARE_ROWS);
    const shownCols = (t, b) => b.small ? Math.max(1, usedCols(t)) : Math.max(MIN_COLS, usedCols(t) + 1);

    function put(t, r, c, v) {
      while (t.rows.length <= r) t.rows.push([]);
      const row = t.rows[r];
      while (row.length <= c) row.push('');
      row[c] = v;
    }
    function setText(t, r, c, s) {
      const old = t.rows[r]?.[c];
      if (old === undefined && !s) return;
      put(t, r, c, old && typeof old === 'object' ? { ...old, t: s } : s);
    }
    function setStyle(t, r, c, k, v) {
      const old = t.rows[r]?.[c];
      const o = old && typeof old === 'object' ? { ...old } : { t: val(old) };
      if (v) o[k] = v; else delete o[k];
      if (!o.b && !o.bg) { if (old !== undefined) put(t, r, c, o.t); } else put(t, r, c, o);
    }

    function grid(b) {
      const t = tabOf(b), R = shownRows(t, b), C = shownCols(t, b);
      const w = Array.from({ length: C }, (_, j) => t.w?.[j] || DEF_W);
      return `<table class="mn-sh-t" style="width:${w.reduce((a, x) => a + x, 36)}px"><colgroup><col style="width:36px">${w.map(x => `<col style="width:${x}px">`).join('')}</colgroup>
        <thead><tr><th></th>${w.map((_, j) => `<th data-shcol="${j}">${colName(j)}<i data-shw="${j}" title="끌어서 너비 조절"></i></th>`).join('')}</tr></thead>
        <tbody>${Array.from({ length: R }, (_, i) => `<tr><th data-shrow="${i}">${i + 1}</th>${w.map((_, j) => { const a = M.attr(t.m, i, j); if (a === null) return ''; const c = t.rows[i]?.[j]; const s = css(c); return `<td data-rc="${i}:${j}"${a}${s ? ` style="${s}"` : ''}>${esc(val(c))}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
    }
    function tabsHtml(b) {
      return b.tabs.map((t, i) => `<button class="mn-sh-tab ${i === (b.tab || 0) ? 'on' : ''}" data-shtab="${i}" title="두 번 누르면 이름 바꾸기">${esc(t.name)}</button>`).join('')
        + `<button class="mn-sh-tab" data-shact="tabadd" title="시트 탭 추가">+</button>`
        + (b.tabs.length > 1 ? `<button class="mn-sh-tab" data-shact="tabdel" title="지금 보는 탭 지우기">탭 지우기</button>` : '');
    }
    function html(b, del) {
      return `<div class="mn-sh ${b.small ? 'small' : ''}" data-sh="${esc(b.id)}">
        <div class="mn-sh-hd"><input class="mn-sh-name" value="${esc(b.name || '')}" placeholder="시트 이름"/>
          <span class="mn-sh-tools">
            <button data-shact="bold" title="굵게 (Ctrl+B)"><b>가</b></button>
            ${COLORS.map(([c, n]) => `<button class="mn-sh-dot" data-shact="bg" data-c="${c}" title="${n}" style="${c ? `background:${c}` : ''}">${c ? '' : '⌀'}</button>`).join('')}
            <button data-shact="rowadd" title="고른 줄 위에 줄 넣기">+줄</button><button data-shact="coladd" title="고른 열 왼쪽에 열 넣기">+열</button>
            <button data-shact="rowdel" title="고른 줄 지우기">−줄</button><button data-shact="coldel" title="고른 열 지우기">−열</button>
            <button data-shact="merge" title="끌어서 고른 칸들을 하나로. 한 칸만 골랐으면 이걸 누른 뒤 끝 칸을 누르기">셀 합병</button><button data-shact="split" title="합친 칸을 다시 나누기">셀 분리</button>
            <button data-shact="half" title="작은 표를 옆으로 나란히">${b.half ? '전체 폭' : '반 폭'}</button>
          </span>${del || ''}</div>
        <div class="mn-sh-scroll">${grid(b)}</div>
        <div class="mn-sh-tabs">${tabsHtml(b)}</div></div>`;
    }
    function draw(bid) {
      const el = root(bid), b = find(bid);
      if (!el || !b) return;
      el.querySelector('.mn-sh-scroll').innerHTML = grid(b);
      el.querySelector('.mn-sh-tabs').innerHTML = tabsHtml(b);
      paint();
    }
    function paint() {
      container.querySelectorAll('.mn-sh .in, .mn-sh .cur').forEach(x => x.classList.remove('in', 'cur'));
      if (!sel) return;
      const { r0, r1, c0, c1 } = box();
      if (!M.one(mOf(sel.bid), { r0, r1, c0, c1 })) for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) cellEl(sel.bid, i, j)?.classList.add('in');
      cellEl(sel.bid, sel.r, sel.c)?.classList.add('cur');
    }
    function selectAll(td) {
      const s = window.getSelection(), g = document.createRange();
      g.selectNodeContents(td); s.removeAllRanges(); s.addRange(g);
    }
    function focusCell(scroll = true) {
      const td = sel && cellEl(sel.bid, sel.r, sel.c);
      if (!td) return;
      container.querySelectorAll('.mn-sh td[contenteditable]').forEach(x => { if (x !== td) x.removeAttribute('contenteditable'); });
      td.setAttribute('contenteditable', 'plaintext-only');
      td.focus({ preventScroll: true });
      selectAll(td);
      edit = false; live = true;
      td.classList.remove('edit');
      const c = tabOf(find(sel.bid)).rows[sel.r]?.[sel.c];
      before = c === undefined ? '' : JSON.parse(JSON.stringify(c));
      if (scroll) td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    function startEdit(td) {
      edit = true; td.classList.add('edit');
      const s = window.getSelection(); s.selectAllChildren(td); s.collapseToEnd();
    }
    function go(bid, r, c, extend) {
      const b = find(bid);
      if (!b) return;
      const t = tabOf(b), el = root(bid);
      const R = shownRows(t, b), C = shownCols(t, b);
      if (el.querySelectorAll('tbody tr').length !== R || el.querySelectorAll('thead th').length !== C + 1) draw(bid);
      r = Math.max(0, Math.min(R - 1, r)); c = Math.max(0, Math.min(C - 1, c));
      if (extend && sel && sel.bid === bid) { sel.r2 = r; sel.c2 = c; paint(); cellEl(bid, r, c)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
      const g = M.at(t.m, r, c);
      if (g) { r = g[0]; c = g[1]; }
      sel = { bid, r, c, r2: r, c2: c };
      paint(); focusCell();
    }
    function copyRange(e, cut) {
      const t = tabOf(find(sel.bid)), { r0, r1, c0, c1 } = box(), rows = [], one = M.one(t.m, { r0, r1, c0, c1 });
      for (let i = r0; i <= r1; i++) rows.push(Array.from({ length: c1 - c0 + 1 }, (_, k) => t.rows[i]?.[c0 + k] ?? ''));
      e.clipboardData.setData('text/plain', one ? val(rows[0][0]) : rows.map(r => r.map(c => tsvCell(val(c))).join('\t')).join('\n'));
      e.clipboardData.setData('text/html', `<table>${rows.map((r, i) => `<tr>${r.map((c, j) => { const a = M.attr(t.m, r0 + i, c0 + j); return a === null ? '' : `<td${a} style="${css(c)}">${esc(val(c)).replace(/\n/g, '<br>')}</td>`; }).join('')}</tr>`).join('')}</table>`);
      e.preventDefault(); e.stopPropagation();
      if (cut) clearRange();
    }
    function clearRange() {
      const t = tabOf(find(sel.bid)), { r0, r1, c0, c1 } = box();
      for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) setText(t, i, j, '');
      api.save(); draw(sel.bid); focusCell(false);
    }
    function pasteGrid({ g, m }) {
      const t = tabOf(find(sel.bid)), { r0, r1, c0, c1 } = box();
      const one = g.length === 1 && g[0].length === 1;
      if (one) { for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) if (M.attr(t.m, i, j) !== null) typeof g[0][0] === 'object' ? put(t, i, j, { ...g[0][0] }) : setText(t, i, j, g[0][0]); }
      else {
        const w = Math.max(...g.map(r => r.length));
        t.m = M.drop(t.m, { r0, r1: r0 + g.length - 1, c0, c1: c0 + w - 1 }).concat((m || []).map(x => [x[0] + r0, x[1] + c0, x[2], x[3]]));
        g.forEach((row, i) => row.forEach((v, j) => put(t, r0 + i, c0 + j, v)));
        sel = { bid: sel.bid, r: r0, c: c0, r2: r0 + g.length - 1, c2: c0 + w - 1 };
      }
      api.save(); draw(sel.bid); focusCell(false);
    }
    function act(bid, k, btn) {
      const b = find(bid);
      if (!b) return;
      const t = tabOf(b), on = sel && sel.bid === bid ? box() : null;
      if (k === 'half') { b.half = !b.half; api.save(); api.render(); return; }
      if (k === 'tabadd') { b.tabs.push(blank(`시트${b.tabs.length + 1}`)); b.tab = b.tabs.length - 1; sel = null; api.save(); draw(bid); return; }
      if (k === 'tabdel') {
        if (usedRows(t) && !confirm(`'${t.name}' 탭을 지울까요? (Ctrl+Z 로 되돌릴 수 있습니다)`)) return;
        b.tabs.splice(b.tab || 0, 1); b.tab = Math.max(0, (b.tab || 0) - 1); sel = null; api.save(); draw(bid); return;
      }
      if (!on) { alert('먼저 칸을 골라 주세요.'); return; }
      if (k === 'bold' || k === 'bg') {
        const v = k === 'bg' ? btn.dataset.c : !(t.rows[sel.r]?.[sel.c]?.b) ? 1 : 0;
        for (let i = on.r0; i <= on.r1; i++) for (let j = on.c0; j <= on.c1; j++) setStyle(t, i, j, k === 'bg' ? 'bg' : 'b', v);
      }
      if (k === 'merge') {
        if (pick) { setPick(null); return; }
        if (M.one(t.m, on)) setPick({ bid, r: sel.r, c: sel.c }); else merge(bid);
        return;
      }
      if (k === 'split') {
        const left = M.drop(t.m, on);
        if (left.length === (t.m || []).length) { alert('합병한 셀을 먼저 골라 주세요.'); return; }
        t.m = left;
      }
      const n = on.r1 - on.r0 + 1, m = on.c1 - on.c0 + 1;
      if (k === 'rowdel') (t.m || []).forEach(g => { if (g[0] >= on.r0 && g[0] <= on.r1 && g[0] + g[2] - 1 > on.r1) put(t, on.r1 + 1, g[1], t.rows[g[0]]?.[g[1]] ?? ''); });   // 합친 칸의 첫 줄을 지워도 글자는 남긴다
      if (k === 'coldel') (t.m || []).forEach(g => { if (g[1] >= on.c0 && g[1] <= on.c1 && g[1] + g[3] - 1 > on.c1) put(t, g[0], on.c1 + 1, t.rows[g[0]]?.[g[1]] ?? ''); });
      if (t.m && /^row(add|del)$/.test(k)) t.m = M.shift(t.m, 0, on.r0, k === 'rowadd' ? n : -n);
      if (t.m && /^col(add|del)$/.test(k)) t.m = M.shift(t.m, 1, on.c0, k === 'coladd' ? m : -m);
      if (k === 'rowadd') { while (t.rows.length < on.r0) t.rows.push([]); t.rows.splice(on.r0, 0, ...Array.from({ length: n }, () => [])); }
      if (k === 'rowdel') t.rows.splice(on.r0, n);
      if (k === 'coladd' || k === 'coldel') {
        t.w = t.w || [];
        while (t.w.length < on.c0) t.w.push(0);
        const add = k === 'coladd';
        t.rows.forEach(r => { if (r.length > on.c0) add ? r.splice(on.c0, 0, ...Array(m).fill('')) : r.splice(on.c0, m); });
        add ? t.w.splice(on.c0, 0, ...Array(m).fill(0)) : t.w.splice(on.c0, m);
      }
      if (k === 'rowdel' || k === 'coldel') sel = { bid, r: on.r0, c: on.c0, r2: on.r0, c2: on.c0 };
      settle();
      api.save(); draw(bid); focusCell(false);
    }
    const at = e => { const td = e.target.closest?.('.mn-sh td[data-rc]'); if (!td) return null; const [r, c] = td.dataset.rc.split(':').map(Number); return { td, r, c, bid: td.closest('.mn-sh').dataset.sh }; };

    container.addEventListener('mousedown', e => {
      const sh = e.target.closest?.('.mn-sh');
      if (!sh) { live = false; return; }
      const grip = e.target.closest('[data-shw]');
      if (grip) {
        e.preventDefault(); e.stopPropagation();
        const j = Number(grip.dataset.shw), t = tabOf(find(sh.dataset.sh));
        drag = { w: j, t, x: e.clientX, from: t.w?.[j] || DEF_W, sh };
        return;
      }
      if (e.target.closest('.mn-sh-tools, .mn-sh-tabs')) { e.preventDefault(); return; }
      if (pick) {                                                // 끝 칸을 기다리던 중
        const p = at(e), from = pick;
        setPick(null);
        if (p && p.bid === from.bid && e.button === 0) {
          e.preventDefault();
          sel = { bid: p.bid, r: from.r, c: from.c, r2: p.r, c2: p.c };
          if (M.one(mOf(p.bid), box())) { paint(); focusCell(false); } else merge(p.bid);
          return;
        }
      }
      const h = e.target.closest('[data-shrow], [data-shcol]');
      if (h) {
        e.preventDefault();
        const b = find(sh.dataset.sh), t = tabOf(b);
        if (h.dataset.shrow !== undefined) { const r = Number(h.dataset.shrow); go(b.id, r, 0); if (sel) sel.c2 = Math.max(0, usedCols(t) - 1); }
        else { const c = Number(h.dataset.shcol); go(b.id, 0, c); if (sel) sel.r2 = Math.max(0, usedRows(t) - 1); }
        paint();
        return;
      }
      const p = at(e);
      if (!p || e.button !== 0) return;
      const same = sel && sel.bid === p.bid && sel.r === p.r && sel.c === p.c && document.activeElement === p.td;
      if (same && edit) return;                                  // 고치는 중이면 글자 사이를 누를 수 있게
      e.preventDefault();
      if (e.shiftKey && sel && sel.bid === p.bid) { go(p.bid, p.r, p.c, true); return; }
      go(p.bid, p.r, p.c);
      drag = { bid: p.bid };
    });
    document.addEventListener('mousemove', e => {
      if (!drag) return;
      if (!(e.buttons & 1)) { drag = null; return; }
      if (drag.w !== undefined) {
        const w = Math.max(50, Math.min(900, drag.from + e.clientX - drag.x));
        drag.t.w = drag.t.w || [];
        while (drag.t.w.length <= drag.w) drag.t.w.push(0);
        drag.t.w[drag.w] = w; drag.moved = true;
        const tb = drag.sh.querySelector('.mn-sh-t'), cols = tb.querySelectorAll('col');
        cols[drag.w + 1].style.width = w + 'px';
        tb.style.width = [...cols].reduce((a, c) => a + parseFloat(c.style.width), 0) + 'px';
        return;
      }
      const p = at(e);
      if (p && p.bid === drag.bid && sel && (p.r !== sel.r2 || p.c !== sel.c2)) { sel.r2 = p.r; sel.c2 = p.c; paint(); }
    });
    document.addEventListener('mouseup', () => { if (drag?.moved) api.save(); drag = null; });
    container.addEventListener('dblclick', e => {
      const tb = e.target.closest?.('[data-shtab]');
      if (tb) {
        const b = find(tb.closest('.mn-sh').dataset.sh), t = b.tabs[Number(tb.dataset.shtab)];
        const n = prompt('탭 이름', t.name);
        if (n && n.trim()) { t.name = n.trim(); api.save(); draw(b.id); }
        return;
      }
      const p = at(e);
      if (p && !edit) startEdit(p.td);
    });
    container.addEventListener('click', e => {
      const sh = e.target.closest?.('.mn-sh');
      if (!sh) return;
      const a = e.target.closest('[data-shact]');
      if (a) { act(sh.dataset.sh, a.dataset.shact, a); return; }
      const tb = e.target.closest('[data-shtab]');
      if (tb) {
        const b = find(sh.dataset.sh), i = Number(tb.dataset.shtab);
        if ((b.tab || 0) === i) return;
        b.tab = i; sel = null; api.save('shtab'); draw(b.id);
      }
    });
    container.addEventListener('input', e => {
      if (e.target.classList?.contains('mn-sh-name')) {
        const b = find(e.target.closest('.mn-sh').dataset.sh);
        if (b) { b.name = e.target.value; api.save('shn:' + b.id); }
        return;
      }
      const p = at(e);
      if (!p) return;
      edit = true; p.td.classList.add('edit');
      const b = find(p.bid);
      if (b) { setText(tabOf(b), p.r, p.c, p.td.innerText.replace(/\r/g, '').replace(/\n$/, '')); api.save(`sh:${p.bid}:${b.tab || 0}:${p.r}:${p.c}`); }
    });
    container.addEventListener('keydown', e => {
      const p = at(e);
      if (!p || !sel) return;
      if (e.isComposing || e.keyCode === 229) return;              // 한글·병음 조합 중
      const mod = e.ctrlKey || e.metaKey, k = e.key;
      const move = (dr, dc, ext) => {
        e.preventDefault(); e.stopPropagation();
        let r = ext ? sel.r2 : sel.r, c = ext ? sel.c2 : sel.c;
        const g = M.at(mOf(p.bid), r, c);                          // 합친 칸은 한 번에 건너간다
        if (g) { if (dr) r = dr > 0 ? g[0] + g[2] - 1 : g[0]; if (dc) c = dc > 0 ? g[1] + g[3] - 1 : g[1]; }
        go(p.bid, r + dr, c + dc, ext);
      };
      if (k === 'Tab') return move(0, e.shiftKey ? -1 : 1);
      if (k === 'Enter') {
        if (e.altKey || (mod && edit)) {
          e.preventDefault(); e.stopPropagation();
          if (!edit) startEdit(p.td);
          document.execCommand('insertText', false, '\n');
          return;
        }
        return move(e.shiftKey ? -1 : 1, 0);
      }
      if (k === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (pick) { setPick(null); return; }
        if (edit) { const t = tabOf(find(p.bid)); if (t.rows[p.r]?.[p.c] !== undefined) put(t, p.r, p.c, before); api.save(); draw(p.bid); }
        sel.r2 = sel.r; sel.c2 = sel.c; paint(); focusCell(false);
        return;
      }
      if (mod && k.toLowerCase() === 'b') { e.preventDefault(); e.stopPropagation(); act(p.bid, 'bold'); return; }
      if (edit) return;
      if (k === 'F2') { e.preventDefault(); startEdit(p.td); return; }
      if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); e.stopPropagation(); clearRange(); return; }
      if (mod && k.toLowerCase() === 'a') {
        e.preventDefault(); e.stopPropagation();
        const t = tabOf(find(p.bid));
        sel = { bid: p.bid, r: 0, c: 0, r2: Math.max(0, usedRows(t) - 1), c2: Math.max(0, usedCols(t) - 1) }; paint(); focusCell(false);
        return;
      }
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
      if (!d) return;
      if (mod) {                                                     // Ctrl+화살표 = 쓴 칸의 끝으로
        const t = tabOf(find(p.bid));
        const r = d[0] < 0 ? 0 : d[0] > 0 ? Math.max(0, usedRows(t) - 1) : sel.r2, c = d[1] < 0 ? 0 : d[1] > 0 ? Math.max(0, usedCols(t) - 1) : sel.c2;
        e.preventDefault(); e.stopPropagation(); go(p.bid, r, c, e.shiftKey);
        return;
      }
      move(d[0], d[1], e.shiftKey);
    });
    container.addEventListener('copy', e => { if (at(e) && sel && !edit) copyRange(e, false); }, true);
    container.addEventListener('cut', e => { if (at(e) && sel && !edit) copyRange(e, true); }, true);
    container.addEventListener('paste', e => {
      const p = at(e);
      if (!p || !sel) return;
      const s = e.clipboardData?.getData('text/plain') || '';
      if (!s) return;                                               // 사진만 있으면 기존 처리(페이지에 첨부)
      e.stopPropagation();
      if (edit && !/\t/.test(s)) return;                            // 고치는 중엔 그 칸 안에 붙인다
      e.preventDefault();
      pasteGrid(withStyles(parseTsv(s), e.clipboardData.getData('text/html')));
    }, true);

    return {
      html,
      // 페이지를 다시 그린 뒤: 쓰던 칸으로 돌아간다
      after() {
        pick = null;
        if (!sel) return;
        if (!find(sel.bid) || !root(sel.bid)) { sel = null; live = false; return; }
        settle();
        paint();
        if (live) focusCell(false);
      },
      // 검색 결과에서 그 칸으로
      reveal(bid, tab, r, c) {
        const b = find(bid);
        if (!b) return;
        b.tab = tab; draw(bid);
        sel = { bid, r, c, r2: r, c2: c }; paint();
        const td = cellEl(bid, r, c);
        td?.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    };
  }

  /* ---------- '표' 블록 ---------- { headers:[글자], rows:[[글자]], m:[[줄, 열, 높이, 너비]] } — 0번 줄이 머리글 */
  const allRows = b => [b.headers || [], ...(b.rows || [])];
  function tableHtml(b, canEdit) {
    const cell = (r, c, v) => {
      const a = M.attr(b.m, r, c), tag = r ? 'td' : 'th';
      return a === null ? '' : `<${tag}${a}${canEdit ? ` contenteditable="true" data-tcell="${esc(b.id)}:${r}:${c}"` : ''}>${canEdit ? esc(v) : esc(v).replace(/\n/g, '<br>')}</${tag}>`;
    };
    const [head, ...body] = allRows(b).map((row, r) => `<tr>${row.map((v, c) => cell(r, c, v)).join('')}</tr>`);
    // 머리글과 아랫줄을 합쳤으면 한 덩어리로 그린다(thead 와 tbody 사이로는 칸이 이어지지 않는다)
    const cross = (b.m || []).some(g => g[0] === 0 && g[2] > 1);
    return `<table class="mn-tbl">${cross ? `<tbody>${head}` : `<thead>${head}</thead><tbody>`}${body.join('')}</tbody></table>`;
  }
  // api: 시트와 같다. 끌어서 여러 칸 고르기, 합치기, 나누기, 고른 칸 복사
  function attachTable(container, api) {
    let sel = null, drag = false, pick = null;
    const find = bid => (api.page()?.blocks || []).find(b => b.id === bid && b.type === 'table');
    const at = e => { const el = e.target.closest?.('[data-tcell]'); if (!el) return null; const [bid, r, c] = el.dataset.tcell.split(':'); return { el, bid, r: Number(r), c: Number(c) }; };
    const box = () => M.grow(find(sel.bid)?.m, { r0: Math.min(sel.r, sel.r2), r1: Math.max(sel.r, sel.r2), c0: Math.min(sel.c, sel.c2), c1: Math.max(sel.c, sel.c2) });
    const many = () => !!sel && !!find(sel.bid) && !M.one(find(sel.bid).m, box());
    function paint() {
      container.querySelectorAll('[data-tcell].in').forEach(x => x.classList.remove('in'));
      if (!many()) return;
      const { r0, r1, c0, c1 } = box();
      container.querySelectorAll(`[data-tcell^="${CSS.escape(sel.bid)}:"]`).forEach(x => {
        const [, r, c] = x.dataset.tcell.split(':').map(Number);
        x.classList.toggle('in', r >= r0 && r <= r1 && c >= c0 && c <= c1);
      });
    }
    function range(p) {                                            // 여러 칸을 고르는 동안엔 글자 커서를 치운다
      sel.r2 = p.r; sel.c2 = p.c;
      if (many()) { if (document.activeElement?.dataset?.tcell) document.activeElement.blur(); window.getSelection().removeAllRanges(); }
      paint();
    }
    function setPick(p) {
      pick = p;
      container.querySelectorAll('[data-tblact="merge"]').forEach(x => { const on = !!p && x.dataset.b === p.bid; x.classList.toggle('on', on); x.textContent = on ? '끝 칸을 누르세요' : '셀 합병'; });
    }
    function merge() {
      const b = find(sel.bid), g = box(), rows = allRows(b), texts = [];
      if (!b.headers) b.headers = rows[0];
      for (let i = g.r0; i <= g.r1; i++) {
        while (rows[i].length <= g.c1) rows[i].push('');
        for (let j = g.c0; j <= g.c1; j++) { const v = String(rows[i][j] ?? '').trim(); if (v) texts.push(v); rows[i][j] = ''; }
      }
      rows[g.r0][g.c0] = texts.join('\n');
      b.m = M.drop(b.m, g).concat([[g.r0, g.c0, g.r1 - g.r0 + 1, g.c1 - g.c0 + 1]]);
      done({ bid: b.id, r: g.r0, c: g.c0, r2: g.r0, c2: g.c0 });
    }
    function done(next) {
      sel = next;
      api.save(); api.render();
      const el = container.querySelector(`[data-tcell="${CSS.escape(`${sel.bid}:${sel.r}:${sel.c}`)}"]`);
      if (!el) return;
      el.focus({ preventScroll: true });
      const s = window.getSelection(); s.selectAllChildren(el); s.collapseToEnd();
    }
    container.addEventListener('mousedown', e => {
      if (e.target.closest?.('[data-tblact]')) { e.preventDefault(); return; }
      const p = at(e);
      if (pick) {
        const from = pick;
        setPick(null);
        if (p && p.bid === from.bid && e.button === 0) {
          sel = { bid: p.bid, r: from.r, c: from.c, r2: p.r, c2: p.c };
          if (many()) { e.preventDefault(); merge(); return; }
        }
      }
      if (p && e.button === 2 && many()) { const g = box(); if (p.bid === sel.bid && p.r >= g.r0 && p.r <= g.r1 && p.c >= g.c0 && p.c <= g.c1) return; }
      if (p && e.shiftKey && sel && sel.bid === p.bid && (p.r !== sel.r || p.c !== sel.c)) { e.preventDefault(); range(p); return; }
      sel = p && { bid: p.bid, r: p.r, c: p.c, r2: p.r, c2: p.c };
      drag = !!p && e.button === 0;
      paint();
    });
    document.addEventListener('mousemove', e => {
      if (!drag || !sel) return;
      if (!(e.buttons & 1)) { drag = false; return; }
      const p = at(e);
      if (p && p.bid === sel.bid && (p.r !== sel.r2 || p.c !== sel.c2)) range(p);
      if (many()) { e.preventDefault(); window.getSelection().removeAllRanges(); }
    });
    document.addEventListener('mouseup', () => { drag = false; });
    container.addEventListener('focusin', e => {
      const p = at(e);
      if (p && !drag) { sel = { bid: p.bid, r: p.r, c: p.c, r2: p.r, c2: p.c }; paint(); }
    });
    container.addEventListener('input', e => {
      const p = at(e), b = p && find(p.bid);
      if (!b) return;
      const rows = allRows(b);
      if (!b.headers) b.headers = rows[0];
      if (rows[p.r]) { rows[p.r][p.c] = p.el.innerText; api.save(`tc:${p.el.dataset.tcell}`); }
    });
    container.addEventListener('click', e => {
      const btn = e.target.closest?.('[data-tblact]');
      if (!btn) return;
      const bid = btn.dataset.b, b = find(bid);
      if (!b) return;
      if (pick) { setPick(null); return; }
      if (!sel || sel.bid !== bid) { alert('먼저 표에서 칸을 골라 주세요.'); return; }
      if (btn.dataset.tblact === 'merge') { if (many()) merge(); else setPick({ bid, r: sel.r, c: sel.c }); return; }
      const g = box(), left = M.drop(b.m, g);
      if (left.length === (b.m || []).length) { alert('합병한 셀을 먼저 골라 주세요.'); return; }
      b.m = left;
      done({ bid, r: g.r0, c: g.c0, r2: g.r0, c2: g.c0 });
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !container.offsetParent) return;
      if (pick) setPick(null);
      else if (many()) { sel = null; paint(); }
    });
    document.addEventListener('copy', e => {
      if (e.defaultPrevented || !container.offsetParent || !many() || !window.getSelection().isCollapsed) return;
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      const b = find(sel.bid), { r0, r1, c0, c1 } = box(), cols = Array.from({ length: c1 - c0 + 1 }, (_, k) => c0 + k);
      const rows = allRows(b).slice(r0, r1 + 1).map(r => cols.map(j => String(r[j] ?? '')));
      e.clipboardData.setData('text/plain', rows.map(r => r.map(tsvCell).join('\t')).join('\n'));
      e.clipboardData.setData('text/html', `<table>${rows.map((r, i) => `<tr>${r.map((v, k) => { const a = M.attr(b.m, r0 + i, c0 + k); return a === null ? '' : `<td${a}>${esc(v).replace(/\n/g, '<br>')}</td>`; }).join('')}</tr>`).join('')}</table>`);
      e.preventDefault();
    });
    return {
      tools: b => `<button class="mn-mini" data-tblact="merge" data-b="${esc(b.id)}" title="끌어서 고른 칸들을 하나로. 한 칸만 골랐으면 이걸 누른 뒤 끝 칸을 누르기">셀 합병</button><button class="mn-mini" data-tblact="split" data-b="${esc(b.id)}" title="합친 칸을 다시 나누기">셀 분리</button>`,
      after() { pick = null; if (sel && !find(sel.bid)) sel = null; paint(); }
    };
  }

  window.MySheet = { attachTable, tableHtml, attach, readonly, text, val, create, usedRows };
})();
