/* 노트 안의 시트 블록 — 구글시트처럼 칸을 옮겨 다니며 쓰는 표. notes.js 보다 먼저 불러온다.
   블록: { id, type:'sheet', name, half, small, tab, tabs:[{ name, w:[열 너비], rows:[[칸]] }] }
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
  const usedRows = t => { let n = t.rows.length; while (n && !(t.rows[n - 1] || []).some(c => val(c) || css(c))) n--; return n; };
  const usedCols = t => t.rows.reduce((m, r) => { let n = (r || []).length; while (n && !val(r[n - 1]) && !css(r[n - 1])) n--; return Math.max(m, n); }, 0);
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
  // 구글시트에서 복사하면 굵게·바탕색도 같이 온다. 칸 수가 글자 쪽과 맞을 때만 입힌다.
  function withStyles(grid, html) {
    if (!/<td/i.test(html || '')) return grid;
    const trs = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('tr')].map(tr => [...tr.children]);
    if (trs.length !== grid.length || trs.some((r, i) => r.length !== grid[i].length)) return grid;
    return grid.map((r, i) => r.map((t, j) => {
      const st = trs[i][j].style, o = { t };
      if (st.fontWeight === 'bold' || Number(st.fontWeight) >= 600) o.b = 1;
      const bg = toHex(st.backgroundColor);
      if (bg) o.bg = bg;
      return o.b || o.bg ? o : t;
    }));
  }

  // 공유 화면·HTML 파일용(꾸밈을 직접 적어 어디서나 같은 모양)
  function readonly(b) {
    return (b.tabs || []).map(t => {
      const n = usedRows(t), m = usedCols(t);
      const name = (b.tabs.length > 1 ? `${b.name ? b.name + ' · ' : ''}${t.name}` : b.name) || '';
      return `<div style="margin:12px 0"><div style="font-weight:600;font-size:14px;margin-bottom:4px">${esc(name)}</div><div style="overflow-x:auto"><table style="border-collapse:collapse;font-size:14px">${
        t.rows.slice(0, n).map(r => `<tr>${Array.from({ length: m }, (_, j) => `<td style="border:1px solid #dddfe4;padding:4px 8px;vertical-align:top;white-space:pre-wrap;${css(r[j])}">${esc(val(r[j]))}</td>`).join('')}</tr>`).join('')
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

    const find = bid => (api.page()?.blocks || []).find(b => b.id === bid && b.type === 'sheet');
    const tabOf = b => b.tabs[Math.min(b.tab || 0, b.tabs.length - 1)];
    const root = bid => container.querySelector(`.mn-sh[data-sh="${CSS.escape(bid)}"]`);
    const cellEl = (bid, r, c) => root(bid)?.querySelector(`td[data-rc="${r}:${c}"]`);
    const box = () => ({ r0: Math.min(sel.r, sel.r2), r1: Math.max(sel.r, sel.r2), c0: Math.min(sel.c, sel.c2), c1: Math.max(sel.c, sel.c2) });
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
        <tbody>${Array.from({ length: R }, (_, i) => `<tr><th data-shrow="${i}">${i + 1}</th>${w.map((_, j) => { const c = t.rows[i]?.[j]; const s = css(c); return `<td data-rc="${i}:${j}"${s ? ` style="${s}"` : ''}>${esc(val(c))}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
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
      if (r0 !== r1 || c0 !== c1) for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) cellEl(sel.bid, i, j)?.classList.add('in');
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
      sel = { bid, r, c, r2: r, c2: c };
      paint(); focusCell();
    }
    function copyRange(e, cut) {
      const t = tabOf(find(sel.bid)), { r0, r1, c0, c1 } = box(), rows = [];
      for (let i = r0; i <= r1; i++) rows.push(Array.from({ length: c1 - c0 + 1 }, (_, k) => t.rows[i]?.[c0 + k] ?? ''));
      e.clipboardData.setData('text/plain', rows.map(r => r.map(c => rows.length * r.length > 1 ? tsvCell(val(c)) : val(c)).join('\t')).join('\n'));
      e.clipboardData.setData('text/html', `<table>${rows.map(r => `<tr>${r.map(c => `<td style="${css(c)}">${esc(val(c)).replace(/\n/g, '<br>')}</td>`).join('')}</tr>`).join('')}</table>`);
      e.preventDefault(); e.stopPropagation();
      if (cut) clearRange();
    }
    function clearRange() {
      const t = tabOf(find(sel.bid)), { r0, r1, c0, c1 } = box();
      for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) setText(t, i, j, '');
      api.save(); draw(sel.bid); focusCell(false);
    }
    function pasteGrid(g) {
      const t = tabOf(find(sel.bid)), { r0, r1, c0, c1 } = box();
      const one = g.length === 1 && g[0].length === 1;
      if (one) { for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) typeof g[0][0] === 'object' ? put(t, i, j, { ...g[0][0] }) : setText(t, i, j, g[0][0]); }
      else {
        g.forEach((row, i) => row.forEach((v, j) => put(t, r0 + i, c0 + j, v)));
        sel = { bid: sel.bid, r: r0, c: c0, r2: r0 + g.length - 1, c2: c0 + Math.max(...g.map(r => r.length)) - 1 };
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
      const n = on.r1 - on.r0 + 1, m = on.c1 - on.c0 + 1;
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
      const move = (dr, dc, ext) => { e.preventDefault(); e.stopPropagation(); ext ? go(p.bid, sel.r2 + dr, sel.c2 + dc, true) : go(p.bid, sel.r + dr, sel.c + dc); };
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
        if (!sel) return;
        if (!find(sel.bid) || !root(sel.bid)) { sel = null; live = false; return; }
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

  window.MySheet = { attach, readonly, text, val, create, usedRows };
})();
