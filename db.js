/* 노트 탭의 데이터베이스(DB) 화면 — 표·보드·캘린더·갤러리·타임라인 + 필터·정렬·그룹
   행은 하위 페이지 하나, 칸 값은 행 페이지 props 의 글자다. 칸 종류·보기 설정은 DB 페이지 props._db 에 둔다.
   _db 가 없으면 값에서 칸 종류를 추정해 보여 주기만 하고, 사용자가 설정을 바꿀 때 처음 저장한다. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = p => p + Math.random().toString(36).slice(2, 9);
  const T = '__t';                                    // 이름(페이지 제목) 칸
  const TYPES = { text: ['글', '≡'], num: ['숫자', '#'], sel: ['선택', '◉'], multi: ['여러 개 선택', '☰'], date: ['날짜', '▦'], check: ['체크', '☑'], url: ['링크', '↗'] };
  const VIEWS = { table: ['표', '▦'], board: ['보드', '▥'], calendar: ['캘린더', '📅'], gallery: ['갤러리', '▣'], timeline: ['타임라인', '☰'] };
  // 보라·주황·초록·파랑은 노션 사진에서 잰 색, 나머지는 같은 톤으로 맞춘 색(2027-01-02)
  const COLORS = { blue: ['#d6e3f6', '#2f4a70'], yellow: ['#f4e6c3', '#5a4517'], green: ['#dee6de', '#35523e'], orange: ['#f0ded0', '#644326'], pink: ['#f1dde6', '#6b314c'], purple: ['#e7dff1', '#513d67'], brown: ['#eadfd8', '#5b4237'], red: ['#f6dcd7', '#6f302a'], gray: ['#e9e7e4', '#4b4945'] };
  const ico = t => `<i class="mn-ti" data-t="${t}"></i>`;
  const CNAME = { blue: '파랑', yellow: '노랑', green: '초록', orange: '주황', pink: '분홍', purple: '보라', brown: '갈색', red: '빨강', gray: '회색' };
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const toDate = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
  const gap = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
  const DOW = '일월화수목금토';

  // ---------- 값 ----------
  const TOK = '(\\d{4})-(\\d\\d)-(\\d\\d)(?:[T ](\\d\\d):(\\d\\d)(?::\\d\\d(?:\\.\\d+)?)?(Z)?)?';
  const DATE_RE = new RegExp(`^\\s*${TOK}(?:\\s*(?:~|→)\\s*${TOK})?\\s*$`);
  function dates(v) {                                 // '날짜[ 시각][ ~ 날짜[ 시각]]' → { s, st, e, et }
    const m = DATE_RE.exec(String(v || ''));
    if (!m) return null;
    const one = i => {
      if (!m[i]) return ['', ''];
      if (m[i + 5]) { const d = new Date(`${m[i]}-${m[i + 1]}-${m[i + 2]}T${m[i + 3]}:${m[i + 4]}:00Z`); return [ymd(d), `${pad(d.getHours())}:${pad(d.getMinutes())}`]; }
      return [`${m[i]}-${m[i + 1]}-${m[i + 2]}`, m[i + 3] ? `${m[i + 3]}:${m[i + 4]}` : ''];
    };
    const [s, st] = one(1), [e, et] = one(7);
    return { s, st, e: e || s, et, range: !!e && (e !== s || !!et) };
  }
  const dateStr = d => !d || !d.s ? '' : d.s + (d.st ? ' ' + d.st : '') + (d.e && (d.e !== d.s || d.et) ? ` ~ ${d.e}${d.et ? ' ' + d.et : ''}` : '');
  function showDate(v) {
    const d = dates(v);
    if (!d) return String(v || '');
    const f = (s, y) => `${y ? s.slice(0, 4) + '.' : ''}${+s.slice(5, 7)}.${+s.slice(8, 10)}(${DOW[toDate(s).getDay()]})`;
    const end = !d.range ? '' : d.e === d.s ? `~${d.et}` : ` ~ ${f(d.e, d.e.slice(0, 4) !== d.s.slice(0, 4))}${d.et ? ' ' + d.et : ''}`;
    return f(d.s, true) + (d.st ? ' ' + d.st : '') + end;
  }
  const isOn = v => /^(✓|✔|예|yes|true|o)$/i.test(String(v || '').trim());
  const num = v => { const s = String(v ?? '').replace(/[,\s원₩$%]/g, ''); return s && !isNaN(s) ? Number(s) : null; };
  const link = (u, n = 40) => `<a href="${esc(u)}" target="_blank" rel="noopener" title="${esc(u)}">${esc(u.replace(/^https?:\/\/(www\.)?/, '').slice(0, n))}${u.length > n + 12 ? '…' : ''}</a>`;
  const linkify = t => String(t).split(/(https?:\/\/[^\s<>"]+)/).map((x, i) => i % 2 ? link(x, 28) : esc(x)).join('');
  const parts = v => String(v || '').split(/\s*,\s*/).filter(Boolean);
  const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';

  function guess(k, vals) {
    const v = vals.map(x => x.trim()).filter(Boolean), n = v.length;
    if (!n) return /금액|가격|비용/.test(k) ? 'num' : /날짜|일자|date/i.test(k) ? 'date' : 'text';
    if (v.every(x => x === '✓')) return 'check';
    if (v.every(x => DATE_RE.test(x))) return 'date';
    if (v.every(x => safeUrl(x) && !/\s/.test(x))) return 'url';
    if (v.every(x => num(x) !== null)) return 'num';
    const uniq = new Set(v);
    if (v.every(x => x.length <= 24)) {
      if (/상태|진행|분류|구분|종류|status/i.test(k) && uniq.size <= 20) return 'sel';
      const pc = new Set(v.flatMap(parts));
      if (v.some(x => x.includes(',')) && n >= 4 && pc.size <= 15 && pc.size <= v.flatMap(parts).length / 2) return 'multi';
      if (n >= 4 && uniq.size <= 20 && uniq.size <= n / 2) return 'sel';
    }
    return 'text';
  }
  const autoColor = (v, i) => /완료|done|끝/i.test(v) ? 'green' : /진행|progress|작성 중/i.test(v) ? 'yellow' : /시작 전|예정|대기|next/i.test(v) ? 'blue' : Object.keys(COLORS)[i % 8];

  function attach(container, api) {
    const ui = {};                                    // DB 별 화면 상태(보던 보기, 찾는 글자, 달력 달 …)
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem('mn_db_view') || '{}'); } catch (e) {}
    const U = id => (ui[id] = ui[id] || { q: '', fold: {}, limit: 100 });
    const val = (r, k) => k === T ? r.title || '' : String(r.props?.[k] ?? '');
    const undo = [];

    // ---------- 설정 ----------
    function cfg(pg) {
      const saved = pg.props?._db, rows = api.rows(pg.id);
      const c = saved ? JSON.parse(JSON.stringify(saved)) : {};
      c.cols = c.cols || []; c.gone = c.gone || [];
      const known = new Set([...c.cols, ...c.gone].map(x => x.k)), found = {};
      rows.forEach(r => Object.entries(r.props || {}).forEach(([k, v]) => { if (k[0] !== '_' && !known.has(k)) (found[k] = found[k] || []).push(String(v ?? '')); }));
      const add = Object.keys(found).map(k => ({ k, t: guess(k, found[k]), n_: found[k].filter(x => x.trim()).length }));
      const rank = x => /^(상태|진행사항|status)$/i.test(x.k) ? 0 : x.t === 'date' ? 1 : 2;
      if (!saved) add.sort((a, b) => rank(a) - rank(b) || b.n_ - a.n_);
      add.forEach(x => { delete x.n_; c.cols.push(x); });
      if (!saved && !c.cols.length) c.cols = [{ k: '상태', t: 'sel', o: [{ v: '시작 전', c: 'blue' }, { v: '진행 중', c: 'yellow' }, { v: '완료', c: 'green' }] }, { k: '날짜', t: 'date' }];
      if (!c.views || !c.views.length) {
        const has = t => c.cols.some(x => x.t === t);
        c.views = [{ id: 'v1', type: 'table' }];
        if (has('sel')) c.views.push({ id: 'v2', type: 'board' });
        if (has('date')) c.views.push({ id: 'v3', type: 'calendar' });
        if (c.cols.some(x => x.k === '상태') && c.cols.some(x => x.k === '날짜')) c.views.unshift(c.views.pop());   // 일정표는 캘린더부터
      }
      return c;
    }
    const viewOf = (id, c) => c.views.find(v => v.id === seen[id]) || c.views[0];
    const colOf = (c, k) => k === T ? { k: T, t: 'text', n: '이름' } : c.cols.find(x => x.k === k);
    const label = col => col.n || col.k;
    const vname = v => v.name || VIEWS[v.type][0];
    function change(id, fn, quiet) {
      const pg = api.page(id);
      if (!pg) return;
      const c = cfg(pg);
      fn(c, viewOf(id, c));
      pg.props = { ...(pg.props || {}), _db: c };
      api.save(id, 'db');
      if (!quiet) paint(id);
    }
    function options(pg, col) {
      const list = (col.o || []).map(x => ({ ...x })), have = new Set(list.map(x => x.v));
      api.rows(pg.id).forEach(r => (col.t === 'multi' ? parts(val(r, col.k)) : [val(r, col.k).trim()]).forEach(v => { if (v && !have.has(v)) { have.add(v); list.push({ v }); } }));
      list.forEach((x, i) => { x.c = x.c || autoColor(x.v, i); });
      return list;
    }
    const groupCol = (c, v) => colOf(c, v.group) || (v.type === 'board' ? c.cols.find(x => x.t === 'sel') || c.cols.find(x => x.t === 'check') : null);
    const dateCol = (c, v) => { const x = colOf(c, v.date); return x && x.t === 'date' ? x : c.cols.find(y => y.t === 'date'); };
    const colorCol = c => c.cols.find(x => x.k === '상태' && x.t === 'sel') || c.cols.find(x => x.t === 'sel');
    function shown(c, v) {
      if (v.show) return v.show.map(k => c.cols.find(x => x.k === k)).filter(Boolean);
      if (v.type === 'table') return c.cols;
      const g = groupCol(c, v);
      return c.cols.filter(x => !g || x.k !== g.k).slice(0, 3);
    }

    // ---------- 필터 · 정렬 · 그룹 ----------
    const OPS = {
      text: [['has', '포함'], ['no', '포함 안 함'], ['is', '같음'], ['set', '값이 있음'], ['empty', '비어 있음']],
      num: [['eq', '='], ['gt', '>'], ['ge', '≥'], ['lt', '<'], ['le', '≤'], ['set', '값이 있음'], ['empty', '비어 있음']],
      sel: [['is', '같음'], ['not', '아님'], ['set', '값이 있음'], ['empty', '비어 있음']],
      date: [['today', '오늘'], ['week', '이번 주'], ['month', '이번 달'], ['next7', '앞으로 7일'], ['last30', '지난 30일'], ['on', '이 날'], ['from', '이 날부터'], ['to', '이 날까지'], ['set', '값이 있음'], ['empty', '비어 있음']],
      check: [['on', '체크됨'], ['off', '체크 안 됨']]
    };
    const opsOf = t => OPS[t] || (t === 'multi' ? [['is', '포함'], ['not', '포함 안 함'], ['set', '값이 있음'], ['empty', '비어 있음']] : OPS.text);
    const needs = (t, op) => !['set', 'empty', 'today', 'week', 'month', 'next7', 'last30', 'off'].includes(op) && t !== 'check';
    function pass(r, f, c) {
      const col = colOf(c, f.k);
      if (!col) return true;
      const v = val(r, f.k).trim(), w = String(f.v || '').trim();
      if (needs(col.t, f.op) && !w) return true;       // 아직 값을 안 고른 조건은 건너뛴다
      if (f.op === 'set') return !!v;
      if (f.op === 'empty') return !v;
      if (col.t === 'check') return isOn(v) === (f.op === 'on');
      if (col.t === 'num') { const a = num(v), b = num(w); return a !== null && b !== null && { eq: a === b, gt: a > b, ge: a >= b, lt: a < b, le: a <= b }[f.op]; }
      if (col.t === 'date') {
        const d = dates(v);
        if (!d) return false;
        const n = today(), wd = new Date().getDay(), hit = (a, b) => d.s <= b && d.e >= a;
        return { today: () => hit(n, n), week: () => hit(addDays(n, -wd), addDays(n, 6 - wd)), month: () => hit(n.slice(0, 8) + '01', n.slice(0, 8) + '31'), next7: () => hit(n, addDays(n, 7)), last30: () => hit(addDays(n, -30), n), on: () => hit(w, w), from: () => d.e >= w, to: () => d.s <= w }[f.op]();
      }
      if (col.t === 'multi') return parts(v).includes(w) === (f.op === 'is');
      const a = v.toLowerCase(), b = w.toLowerCase();
      return { has: a.includes(b), no: !a.includes(b), is: a === b, not: a !== b }[f.op];
    }
    function visible(pg, c, v) {
      const q = U(pg.id).q.trim().toLowerCase(), fs = v.filter || [];
      let rows = api.rows(pg.id);
      if (q) rows = rows.filter(r => (r.title + ' ' + c.cols.map(x => val(r, x.k)).join(' ')).toLowerCase().includes(q));
      if (fs.length) rows = rows.filter(r => v.any ? fs.some(f => pass(r, f, c)) : fs.every(f => pass(r, f, c)));
      const sorts = (v.sort || []).map(s => ({ ...s, col: colOf(c, s.k) })).filter(s => s.col);
      if (!sorts.length) return rows;
      const order = {};
      sorts.forEach(s => { if (s.col.t === 'sel') { order[s.k] = {}; options(pg, s.col).forEach((o, i) => { order[s.k][o.v] = i; }); } });
      const key = (r, s) => { const x = val(r, s.k).trim(); return s.col.t === 'check' ? (isOn(x) ? 1 : 0) : !x ? null : s.col.t === 'num' ? num(x) : s.col.t === 'sel' ? order[s.k][x] : s.col.t === 'date' ? (d => d ? `${d.s} ${d.st || '00:00'}` : x)(dates(x)) : x; };
      return rows.slice().sort((a, b) => {
        for (const s of sorts) {
          const x = key(a, s), y = key(b, s);
          if (x === y) continue;
          if (x === null) return 1;                    // 빈 값은 늘 아래로
          if (y === null) return -1;
          const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'ko', { numeric: true });
          if (d) return s.dir === 'desc' ? -d : d;
        }
        return 0;
      });
    }
    function groups(pg, col, rows) {
      if (col.t === 'check') return [{ v: '✓', name: '체크됨', rows: rows.filter(r => isOn(val(r, col.k))) }, { v: '', name: '체크 안 됨', rows: rows.filter(r => !isOn(val(r, col.k))) }];
      let names;
      const of = r => { const v = val(r, col.k).trim(); return col.t === 'multi' ? parts(v) : col.t === 'date' ? (d => d ? [d.s.slice(0, 7)] : [])(dates(v)) : v ? [v] : []; };
      if (col.t === 'sel' || col.t === 'multi') names = options(pg, col);
      else names = [...new Set(rows.flatMap(of))].sort((a, b) => a.localeCompare(b, 'ko', { numeric: true })).map(v => ({ v }));
      const out = names.map(o => ({ v: o.v, c: o.c, name: col.t === 'date' ? `${o.v.slice(0, 4)}년 ${+o.v.slice(5)}월` : o.v, rows: rows.filter(r => of(r).includes(o.v)) }));
      out.push({ v: '', name: '비어 있음', rows: rows.filter(r => !of(r).length) });
      return out;
    }

    // ---------- 그리기 ----------
    const tag = (v, c) => `<span class="mn-tag" style="background:${COLORS[c || 'gray'][0]};color:${COLORS[c || 'gray'][1]}">${esc(v)}</span>`;
    const optCache = new Map();                        // 한 번 그리는 동안만 쓴다
    const colorOf = (pg, col, v) => { const key = pg.id + '\u0001' + col.k; if (!optCache.has(key)) optCache.set(key, Object.fromEntries(options(pg, col).map(o => [o.v, o.c]))); return optCache.get(key)[v]; };
    function cell(pg, col, r) {
      const v = val(r, col.k);
      if (col.t === 'check') return `<span class="mn-chk ${isOn(v) ? 'on' : ''}">${isOn(v) ? '✓' : ''}</span>`;
      if (!v.trim()) return '';
      if (col.t === 'sel') return tag(v.trim(), colorOf(pg, col, v.trim()));
      if (col.t === 'multi') return parts(v).map(x => tag(x, colorOf(pg, col, x))).join(' ');
      if (col.t === 'date') return esc(showDate(v));
      if (col.t === 'num') { const n = num(v); return n === null ? esc(v) : n.toLocaleString('ko-KR', { maximumFractionDigits: 6 }); }
      if (col.t === 'url' && safeUrl(v.trim())) return link(v.trim());
      return `<div class="mn-clip">${linkify(v)}</div>`;
    }
    const openBtn = (r, cls = '') => `<button class="mn-db-name ${cls}" data-da="open" data-r="${esc(r.id)}"><span>${esc(r.icon || '📄')}</span> ${esc(r.title || '제목 없음')}</button>`;
    const props = (pg, c, v, r) => shown(c, v).filter(x => val(r, x.k).trim()).map(x => `<div class="mn-db-p" title="${esc(label(x))}">${x.t === 'check' ? esc(label(x)) + ' ' : ''}${cell(pg, x, r)}</div>`).join('');
    const more = r => `<button class="mn-db-more" data-da="rowmenu" data-r="${esc(r.id)}" title="옮기기·복제·삭제">⋯</button>`;

    function tableHtml(pg, c, v, rows) {
      const cols = shown(c, v), g = v.group && colOf(c, v.group), u = U(pg.id);
      const head = `<tr><th data-da="colmenu" data-k="${T}" style="width:${c.tw || 260}px">${ico('name')}이름<i class="mn-db-rz" data-rz="${T}"></i></th>${cols.map(x => `<th data-da="colmenu" data-k="${esc(x.k)}" style="width:${x.w || (x.t === 'check' ? 80 : 160)}px">${ico(x.t)}${esc(label(x))}<i class="mn-db-rz" data-rz="${esc(x.k)}"></i></th>`).join('')}<th class="add" data-da="addcol" title="칸 추가">＋</th></tr>`;
      const line = r => `<tr data-row="${esc(r.id)}"><td class="nm" data-r="${esc(r.id)}" data-k="${T}">${openBtn(r)}<span class="mn-db-acts"><button data-da="rename" data-r="${esc(r.id)}" title="이름 고치기">✎</button>${more(r)}</span></td>${cols.map(x => `<td class="t-${x.t}" data-da="cell" data-r="${esc(r.id)}" data-k="${esc(x.k)}">${cell(pg, x, r)}</td>`).join('')}<td></td></tr>`;
      const addRow = gv => `<tr class="new"><td colspan="${cols.length + 2}"><button data-da="addrow" ${gv === undefined ? '' : `data-g="${esc(gv)}"`}>＋ 새로 만들기</button></td></tr>`;
      let body, cut = 0;
      if (g) {
        body = groups(pg, g, rows).filter(x => x.rows.length || (x.v && g.t === 'sel')).map(x => {
          const shut = u.fold[v.id + x.v];
          return `<tr class="grp"><td colspan="${cols.length + 2}"><button data-da="fold" data-g="${esc(x.v)}">${shut ? '▸' : '▾'}</button> ${x.c ? tag(x.name, x.c) : `<b>${esc(x.name)}</b>`} <span class="cnt">${x.rows.length}</span></td></tr>${shut ? '' : x.rows.map(line).join('') + addRow(x.v)}`;
        }).join('');
      } else { cut = Math.max(0, rows.length - u.limit); body = rows.slice(0, u.limit).map(line).join('') + (cut ? `<tr class="new"><td colspan="${cols.length + 2}"><button data-da="morerows">↓ ${cut}개 더 보기</button></td></tr>` : '') + addRow(); }
      return `<div class="mn-db-x"><table class="mn-db-t"><thead>${head}</thead><tbody>${body}</tbody><tfoot>${footHtml(pg, c, v, rows)}</tfoot></table></div>`;
    }
    function footHtml(pg, c, v, rows) {
      return `<tr><td>${rows.length}개</td>${shown(c, v).map(x => {
        const ns = x.t === 'num' ? rows.map(r => num(val(r, x.k))).filter(n => n !== null) : [];
        if (x.t === 'check') return `<td>${rows.filter(r => isOn(val(r, x.k))).length}개 체크</td>`;
        return `<td class="t-${x.t}">${ns.length ? '합계 ' + ns.reduce((a, b) => a + b, 0).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) : ''}</td>`;
      }).join('')}<td></td></tr>`;
    }
    function boardHtml(pg, c, v, rows) {
      const g = groupCol(c, v);
      if (!g) return empty('보드는 <b>선택</b>이나 <b>체크</b> 칸으로 나눕니다. 위 <b>그룹</b>에서 나눌 칸을 고르거나, 속성에서 선택 칸을 추가하세요.');
      return `<div class="mn-db-x"><div class="mn-bd">${groups(pg, g, rows).filter(x => x.v || x.rows.length || g.t === 'check').map(x => `
        <div class="mn-bd-c" data-drop="${esc(x.v)}"><div class="mn-bd-h">${x.c ? tag(x.name, x.c) : `<b>${esc(x.name)}</b>`} <span class="cnt">${x.rows.length}</span></div>
        ${x.rows.map(r => `<div class="mn-card2" draggable="true" data-drag="${esc(r.id)}" data-da="open" data-r="${esc(r.id)}"><div class="nm">${esc(r.icon || '📄')} ${esc(r.title || '제목 없음')}</div>${props(pg, c, v, r)}${more(r)}</div>`).join('')}
        <button class="mn-bd-add" data-da="addrow" data-g="${esc(x.v)}" data-open="1">＋ 새로 만들기</button></div>`).join('')}</div></div>`;
    }
    const empty = t => `<div class="mn-db-empty">${t}</div>`;
    const lastDay = (rows, k) => rows.map(r => dates(val(r, k))?.s).filter(Boolean).sort().pop();
    function calHtml(pg, c, v, rows) {
      const dc = dateCol(c, v), u = U(pg.id);
      if (!dc) return empty('캘린더에는 <b>날짜</b> 칸이 필요합니다. 속성에서 날짜 칸을 추가하세요.');
      if (!u.ym) { const last = lastDay(rows, dc.k); u.ym = last && last < today().slice(0, 7) ? last.slice(0, 7) : today().slice(0, 7); }
      const [y, m] = u.ym.split('-').map(Number), first = `${u.ym}-01`, start = addDays(first, -toDate(first).getDay());
      const days = new Date(y, m, 0).getDate(), total = Math.ceil((toDate(first).getDay() + days) / 7) * 7, cc = colorCol(c), now = today();
      const evs = rows.map(r => ({ r, d: dates(val(r, dc.k)) })).filter(x => x.d).sort((a, b) => (a.d.s + a.d.st).localeCompare(b.d.s + b.d.st));
      const cells = Array.from({ length: total }, (_, i) => {
        const ds = addDays(start, i);
        return `<div class="mn-cal-cell ${ds.slice(0, 7) !== u.ym ? 'out' : ''} ${ds === now ? 'today' : ''}" data-day="${ds}"><div class="mn-cal-day"><span class="num ${ds === now ? 'today-badge' : ''}">${+ds.slice(8)}</span><button class="mn-cal-add" data-da="addday" data-d="${ds}" title="${ds} 에 추가">+</button></div>
          ${evs.filter(x => ds >= x.d.s && ds <= x.d.e).map(({ r, d }) => { const col = COLORS[(cc && colorOf(pg, cc, val(r, cc.k).trim())) || 'gray']; return `<button class="mn-cal-ev" draggable="true" data-drag="${esc(r.id)}" data-from="${ds}" data-da="open" data-r="${esc(r.id)}" style="background:${col[0]};color:${col[1]}" title="${esc(r.title)} · ${esc(showDate(val(r, dc.k)))}">${d.st && ds === d.s ? `<b>${d.st}</b> ` : ''}<span class="ic">${esc(r.icon || '')} </span>${esc(r.title || '제목 없음')}</button>`; }).join('')}</div>`;
      }).join('');
      const none = rows.length - evs.length;
      return `<div class="mn-cal-hd"><div class="mn-cal-nav"><button class="mn-btn" data-da="calgo" data-n="-1">◀</button><b>${y}년 ${m}월</b><button class="mn-btn" data-da="calgo" data-n="1">▶</button><button class="mn-btn" data-da="calgo" data-n="0">오늘</button></div>
        <div class="mn-db-legend">${cc ? options(pg, cc).slice(0, 8).map(o => tag(o.v, o.c)).join(' ') : ''}${none ? `<span>날짜 없음 ${none}개</span>` : ''}</div></div>
        <div class="mn-cal-grid">${[...DOW].map((d, i) => `<div class="mn-cal-dow ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${d}</div>`).join('')}${cells}</div>`;
    }
    function galleryHtml(pg, c, v, rows) {
      const u = U(pg.id), cut = rows.length - u.limit;
      return `<div class="mn-gal">${rows.slice(0, u.limit).map(r => {
        const img = (r.blocks || []).find(b => b.type === 'image' && b.url);
        const txt = img ? '' : (r.blocks || []).map(b => b.html !== undefined ? api.plain(b.html) : '').filter(x => x.trim()).slice(0, 5).join('\n').slice(0, 160);
        return `<div class="mn-card2 g" data-da="open" data-r="${esc(r.id)}"><div class="cv">${img ? `<img ${api.img(img)} alt="" loading="lazy">` : txt ? `<p>${esc(txt)}</p>` : `<i>${esc(r.icon || '📄')}</i>`}</div><div class="nm">${esc(r.icon || '📄')} ${esc(r.title || '제목 없음')}</div>${props(pg, c, v, r)}${more(r)}</div>`;
      }).join('')}<button class="mn-gal-add" data-da="addrow" data-open="1">＋ 새로 만들기</button></div>${cut > 0 ? `<button class="mn-btn" data-da="morerows">↓ ${cut}개 더 보기</button>` : ''}`;
    }
    const SCALE = { week: [36, 35, '주'], month: [16, 84, '월'], quarter: [6, 210, '분기'] };   // 하루 너비, 보이는 날 수
    function timeHtml(pg, c, v, rows) {
      const dc = dateCol(c, v), u = U(pg.id);
      if (!dc) return empty('타임라인에는 <b>날짜</b> 칸이 필요합니다. 속성에서 날짜 칸을 추가하세요.');
      const sc = SCALE[v.scale] ? v.scale : 'month', [w, n] = SCALE[sc], now = today();
      if (!u.tl) { const last = lastDay(rows, dc.k); u.tl = addDays(last && last < now ? last : now, -Math.round(n / 4)); }
      const a = u.tl, b = addDays(a, n - 1), cc = colorCol(c);
      const all = rows.map(r => ({ r, d: dates(val(r, dc.k)) })).filter(x => x.d), on = all.filter(x => x.d.s <= b && x.d.e >= a);
      if (!(v.sort || []).length) on.sort((x, y) => x.d.s.localeCompare(y.d.s));
      let months = '', days = '';
      for (let i = 0; i < n;) { const s = addDays(a, i), d = toDate(s), len = Math.min(n - i, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1); months += `<span style="width:${len * w}px">${len * w > 50 ? `${d.getFullYear()}년 ${d.getMonth() + 1}월` : ''}</span>`; i += len; }
      for (let i = 0; i < n; i++) { const s = addDays(a, i), wd = toDate(s).getDay(), t = sc === 'week' ? `${+s.slice(8)}` : wd === 1 && sc === 'month' ? +s.slice(8) : ''; days += `<span class="${s === now ? 'now' : wd === 0 || wd === 6 ? 'we' : ''}" style="width:${w}px">${t}</span>`; }
      const line = now >= a && now <= b ? `<i class="now" style="left:${gap(a, now) * w + w / 2}px"></i>` : '';
      const bars = on.map(({ r, d }) => {
        const s = d.s < a ? a : d.s, e = d.e > b ? b : d.e, x = gap(a, s) * w, wd = (gap(s, e) + 1) * w, col = COLORS[(cc && colorOf(pg, cc, val(r, cc.k).trim())) || 'gray'];
        return `<div class="mn-tl-r"><div class="mn-tl-n">${openBtn(r)}</div><div class="mn-tl-l" style="width:${n * w}px;background-size:${w * 7}px 100%;background-position:${-((toDate(a).getDay() + 6) % 7) * w}px 0">${line}<div class="mn-tl-b" data-bar="${esc(r.id)}" data-r="${esc(r.id)}" style="left:${x}px;width:${wd - 2}px;background:${col[0]};color:${col[1]}" title="${esc(r.title)} · ${esc(showDate(val(r, dc.k)))}"><i data-edge="s"></i><span>${esc(r.title || '제목 없음')}</span><i data-edge="e"></i></div></div></div>`;
      }).join('');
      return `<div class="mn-cal-hd"><div class="mn-cal-nav"><button class="mn-btn" data-da="tlgo" data-n="-1">◀</button><button class="mn-btn" data-da="tlgo" data-n="0">오늘</button><button class="mn-btn" data-da="tlgo" data-n="1">▶</button></div>
        <div class="mn-db-legend">${Object.entries(SCALE).map(([k, x]) => `<button class="mn-btn ${k === sc ? 'pri' : ''}" data-da="tlscale" data-s="${k}">${x[2]}</button>`).join('')}<span>${all.length - on.length ? `이 기간 밖 ${all.length - on.length}개` : ''}</span></div></div>
        <div class="mn-db-x"><div class="mn-tl" data-w="${w}"><div class="mn-tl-r mn-tl-hd"><div class="mn-tl-n"></div><div style="width:${n * w}px"><div class="mo">${months}</div><div class="dy">${days}</div></div></div>${bars || empty('이 기간에는 없습니다. ◀ ▶ 로 옮겨 보세요.')}</div></div>
        <button class="mn-bd-add" data-da="addday" data-d="${now}">＋ 새로 만들기</button>`;
    }
    const DRAW = { table: tableHtml, board: boardHtml, calendar: calHtml, gallery: galleryHtml, timeline: timeHtml };

    function barHtml(pg, c, v) {
      const n = (v.filter || []).length, s = (v.sort || []).length, b = (da, t, on) => `<button class="mn-db-tool ${on ? 'on' : ''}" data-da="${da}">${t}</button>`;
      return `<div class="mn-db-tabs">${c.views.map(x => `<button class="${x.id === v.id ? 'on' : ''}" data-da="view" data-v="${esc(x.id)}" ${x.id === v.id ? 'title="한 번 더 누르면 보기 설정"' : ''}>${ico(x.type)}${esc(vname(x))}${x.id === v.id ? ' <small>▾</small>' : ''}</button>`).join('')}<button data-da="addview" title="보기 추가">＋</button></div>
        <div class="mn-db-tools"><input class="mn-db-q" type="search" placeholder="찾기" value="${esc(U(pg.id).q)}">${b('filter', `필터${n ? ' ' + n : ''}`, n)}${b('sort', `정렬${s ? ' ' + s : ''}`, s)}${v.type === 'table' || v.type === 'board' ? b('group', '그룹', v.group) : ''}${v.type === 'calendar' || v.type === 'timeline' ? b('datecol', '기준 날짜', v.date) : ''}${b('cols', '속성')}<button class="mn-btn pri" data-da="addrow" data-open="1">새로 만들기</button></div>`;
    }
    function bodyHtml(pg, c, v) { optCache.clear(); return DRAW[v.type](pg, c, v, visible(pg, c, v)); }
    function html(id) {
      const pg = api.page(id);
      if (!pg) return '';
      const c = cfg(pg), v = viewOf(id, c);
      return `<div class="mn-db" data-db="${esc(id)}" data-v="${esc(v.id + v.type)}"><div class="mn-db-bar">${barHtml(pg, c, v)}</div><div class="mn-db-body">${bodyHtml(pg, c, v)}</div></div>`;
    }
    // 행 페이지 위쪽의 속성 칸
    function rowHtml(r, parent) {
      const c = cfg(parent);
      optCache.clear();
      return `<div class="mn-props mn-db-rp" data-db="${esc(parent.id)}" data-props="${esc(r.id)}">${c.cols.map(x => `<div class="mn-prop-row"><label data-da="colmenu" data-k="${esc(x.k)}" title="누르면 속성 설정">${ico(x.t)}<span>${esc(label(x))}</span></label><div class="v t-${x.t}" data-da="cell" data-r="${esc(r.id)}" data-k="${esc(x.k)}">${cell(parent, x, r)}</div></div>`).join('')}<button class="mn-bd-add" data-da="addcol">＋ 속성 추가</button></div>`;
    }
    function paint(id, bodyOnly) {
      const pg = api.page(id);
      if (!pg) return;
      container.querySelectorAll(`[data-db="${CSS.escape(id)}"]`).forEach(root => {
        if (root.dataset.props) { const r = api.page(root.dataset.props); if (r) root.outerHTML = rowHtml(r, pg); return; }
        const c = cfg(pg), v = viewOf(id, c), x = root.dataset.v === v.id + v.type ? root.querySelector('.mn-db-x')?.scrollLeft || 0 : 0;
        root.dataset.v = v.id + v.type;
        if (!bodyOnly) root.querySelector('.mn-db-bar').innerHTML = barHtml(pg, c, v);
        root.querySelector('.mn-db-body').innerHTML = bodyHtml(pg, c, v);
        const nx = root.querySelector('.mn-db-x');
        if (nx) nx.scrollLeft = x;
      });
      api.fill();
    }

    // ---------- 값 바꾸기 ----------
    function setVal(rid, k, v, noUndo) {
      const r = api.page(rid);
      if (!r || val(r, k) === v) return false;
      if (!noUndo) { undo.push({ rid, k, v: val(r, k) }); if (undo.length > 100) undo.shift(); }
      if (k === T) r.title = v; else r.props = { ...(r.props || {}), [k]: v };
      api.save(rid, 'db');
      return true;
    }
    function addRow(id, preset = {}, open) {
      const pg = api.page(id), c = cfg(pg), v = viewOf(id, c), p = {};
      if (!pg.props?._db) change(id, () => {}, true);
      const st = c.cols.find(x => x.k === '상태' && x.t === 'sel');
      if (st && options(pg, st).some(o => o.v === '시작 전')) p.상태 = '시작 전';
      if (c.cols.some(x => x.k === '거래처')) p.날짜 = today();              // 통번역 업무관리는 예전처럼 오늘 날짜로
      (v.any ? [] : v.filter || []).forEach(f => { const col = colOf(c, f.k); if (col && f.k !== T && f.v && ((f.op === 'is' && col.t !== 'text') || (f.op === 'on' && col.t === 'date'))) p[f.k] = f.v; else if (col && col.t === 'check' && f.op === 'on') p[f.k] = '✓'; });
      const nid = api.add(id, { ...p, ...preset }, '');
      U(id).limit = Math.max(U(id).limit, api.rows(id).length);
      if (open) api.open(nid);
      else { paint(id); const td = container.querySelector(`td.nm[data-r="${CSS.escape(nid)}"]`); if (td) inline(td); }
    }

    // ---------- 칸 고치기 ----------
    function refresh(td) {                             // 그 칸만 다시 그린다(다른 칸을 누르던 클릭이 끊기지 않게)
      const id = td.closest('[data-db]')?.dataset.db, pg = api.page(id), r = api.page(td.dataset.r);
      if (!pg || !r) return;
      const c = cfg(pg), k = td.dataset.k;
      optCache.clear();
      if (k === T) { const b = td.querySelector('.mn-db-name'); if (b) b.outerHTML = openBtn(r); } else td.innerHTML = cell(pg, colOf(c, k), r);
      const v = viewOf(id, c), foot = td.closest('table')?.querySelector('tfoot');
      if (foot) foot.innerHTML = footHtml(pg, c, v, visible(pg, c, v));
    }
    function near(td, dx, dy) {
      const tr = td.closest('tr'), i = [...tr.children].indexOf(td);
      if (dx) { let n = td; do n = dx > 0 ? n.nextElementSibling : n.previousElementSibling; while (n && !n.dataset.k); return n; }
      let n = tr; do n = dy > 0 ? n.nextElementSibling : n.previousElementSibling; while (n && !n.dataset.row);
      return n && n.children[i];
    }
    function inline(td) {
      const r = api.page(td.dataset.r), k = td.dataset.k;
      if (!r || td.querySelector('.mn-db-in')) return;
      const col = k === T ? { t: 'text' } : colOf(cfg(api.page(td.closest('[data-db]').dataset.db)), k), old = val(r, k), keep = td.innerHTML;
      td.classList.add('edit');
      td.innerHTML = `<textarea class="mn-db-in" rows="1" ${col.t === 'num' ? 'inputmode="decimal"' : ''}></textarea>`;
      const ta = td.firstChild;
      ta.value = old;
      const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, 30) + 'px'; };
      fit(); ta.focus(); ta.select();
      let done = false;
      const end = ok => {
        if (done) return;
        done = true;
        td.classList.remove('edit'); td.innerHTML = keep;
        if (ok) setVal(r.id, k, ta.value.replace(/\s+$/, ''));
        refresh(td);
      };
      ta.addEventListener('input', fit);
      ta.addEventListener('blur', () => end(true));
      ta.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Escape') { e.preventDefault(); end(false); }
        else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const n = td.closest('tr') && near(td, 0, 1); end(true); if (n) inline(n); }
        else if (e.key === 'Tab') { e.preventDefault(); const n = td.closest('tr') && near(td, e.shiftKey ? -1 : 1, 0); end(true); if (n) edit(n); }
      });
    }
    function edit(td) {
      const id = td.closest('[data-db]').dataset.db, pg = api.page(id), k = td.dataset.k, r = api.page(td.dataset.r), col = k === T ? { t: 'text' } : colOf(cfg(pg), k);
      if (!r || !col) return;
      if (col.t === 'check') { setVal(r.id, k, isOn(val(r, k)) ? '' : '✓'); refresh(td); } else if (col.t === 'sel' || col.t === 'multi') pickPop(td, id, r.id, k);
      else if (col.t === 'date') datePop(td, id, r.id, k);
      else inline(td);
    }

    // ---------- 뜨는 창 ----------
    let pop = null;
    function closePop() { if (!pop) return; const p = pop; pop = null; p.el.remove(); if (p.end) p.end(); }
    function openPop(at, draw, end) {
      closePop();
      const el = document.createElement('div');
      el.className = 'mn-root mn-db-pop';
      document.body.appendChild(el);
      const box = at.getBoundingClientRect();
      pop = { el, end, draw: () => { el.innerHTML = draw(); place(); } };
      const place = () => {
        const w = el.offsetWidth, h = el.offsetHeight;
        el.style.left = Math.max(8, Math.min(box.left, innerWidth - w - 8)) + 'px';
        el.style.top = (box.bottom + 4 + h < innerHeight ? box.bottom + 4 : Math.max(8, Math.min(box.top - h - 4, innerHeight - h - 8))) + 'px';
      };
      pop.draw();
      el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') closePop(); });
      return el;
    }
    const act = (el, fn) => el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b && el.contains(b)) fn(b.dataset.p, b, e); });
    document.addEventListener('mousedown', e => { if (pop && !pop.el.contains(e.target)) closePop(); }, true);

    // 선택 칸: 고르기·새로 만들기·색
    function pickPop(at, id, rid, k) {
      let q = '', tune = '';
      const col = () => colOf(cfg(api.page(id)), k), cur = () => { const v = val(api.page(rid), k); return col().t === 'multi' ? parts(v) : v.trim() ? [v.trim()] : []; };
      const done = () => { if (at.isConnected && at.dataset.k === k) refresh(at); else paint(id); };
      const list = () => {
        const all = options(api.page(id), col()), s = q.trim(), hit = all.filter(o => o.v.toLowerCase().includes(s.toLowerCase())), on = cur();
        return `${on.length ? `<button class="it" data-p="clear">비우기</button>` : ''}${hit.map(o => `<div class="opt"><button class="it" data-p="pick" data-v="${esc(o.v)}">${tag(o.v, o.c)}${on.includes(o.v) ? ' ✓' : ''}</button><button class="mini" data-p="tune" data-v="${esc(o.v)}" title="이름·색">⋯</button></div>${tune === o.v ? `<div class="tune"><input data-ren value="${esc(o.v)}"><button class="mn-btn" data-p="ren">이름 바꾸기</button><div>${Object.keys(COLORS).map(c => `<button class="sw" data-p="color" data-c="${c}" title="${CNAME[c]}" style="background:${COLORS[c][0]}">${c === o.c ? '✓' : ''}</button>`).join('')}</div></div>` : ''}`).join('')}${s && !all.some(o => o.v === s) ? `<button class="it" data-p="pick" data-v="${esc(s.replace(/,/g, ' '))}">＋ 만들기 ${tag(s, 'gray')}</button>` : ''}`;
      };
      const el = openPop(at, () => `<input class="q" placeholder="찾거나 새로 만들기"><div class="ls">${list()}</div>`);
      const redraw = () => { el.querySelector('.ls').innerHTML = list(); };
      const inp = el.querySelector('.q');
      const pick = v => {
        const c = col(), on = cur();
        if (!options(api.page(id), c).some(o => o.v === v)) change(id, cc => { const x = colOf(cc, k), os = options(api.page(id), x); x.o = [...os, { v, c: autoColor(v, os.length) }]; }, true);
        setVal(rid, k, c.t === 'multi' ? (on.includes(v) ? on.filter(x => x !== v) : [...on, v]).join(', ') : v);
        done();
        if (c.t === 'multi') { q = ''; inp.value = ''; redraw(); inp.focus(); } else closePop();
      };
      inp.addEventListener('input', () => { q = inp.value; redraw(); });
      inp.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; const s = q.trim(), b = options(api.page(id), col()).find(o => o.v.toLowerCase() === s.toLowerCase()) || (s && options(api.page(id), col()).find(o => o.v.toLowerCase().includes(s.toLowerCase()))); if (s) pick(b ? b.v : s.replace(/,/g, ' ')); });
      if (innerWidth > 780) inp.focus();
      act(el, (p, b) => {
        if (p === 'clear') { setVal(rid, k, ''); done(); closePop(); }
        else if (p === 'pick') pick(b.dataset.v);
        else if (p === 'tune') { tune = tune === b.dataset.v ? '' : b.dataset.v; redraw(); }
        else {
          const nv = p === 'ren' ? el.querySelector('[data-ren]').value.trim().replace(/,/g, ' ') : tune, was = tune, pg = api.page(id);
          if (!nv) return;
          const os = options(pg, col());
          if (nv !== was) api.rows(id).forEach(r => { const xs = parts(val(r, k)); if (col().t === 'multi' ? xs.includes(was) : val(r, k).trim() === was) setVal(r.id, k, col().t === 'multi' ? [...new Set(xs.map(x => x === was ? nv : x))].join(', ') : nv, true); });
          change(id, cc => {
            const got = new Set();
            colOf(cc, k).o = os.map(o => o.v === was ? { v: nv, c: p === 'color' ? b.dataset.c : o.c } : o).filter(o => !got.has(o.v) && got.add(o.v));
            if (nv !== was) cc.views.forEach(v => (v.filter || []).forEach(f => { if (f.k === k && f.v === was) f.v = nv; }));
          }, true);
          tune = nv; redraw(); done();
        }
      });
    }
    function datePop(at, id, rid, k) {
      const d = dates(val(api.page(rid), k)) || { s: '', st: '', e: '', et: '', range: false }, raw = val(api.page(rid), k);
      const el = openPop(at, () => `<div class="dt"><label>시작<input type="date" data-f="s" value="${d.s}"><input type="time" data-f="st" value="${d.st}"></label><label>끝<input type="date" data-f="e" value="${d.range ? d.e : ''}"><input type="time" data-f="et" value="${d.et}"></label></div>${raw && !d.s ? `<p class="hint">지금 값: ${esc(raw)}</p>` : ''}<div class="ft"><button class="mn-btn" data-p="today">오늘</button><button class="mn-btn" data-p="clear">비우기</button><button class="mn-btn pri" data-p="ok">닫기</button></div>`);
      const g = f => el.querySelector(`[data-f="${f}"]`), put = () => {
        const x = { s: g('s').value, st: g('st').value, e: g('e').value, et: g('et').value };
        if (!x.s) return;
        if (!x.e && x.et) x.e = x.s;
        if (x.e && x.e < x.s) x.e = x.s;
        setVal(rid, k, dateStr(x));
        if (at.isConnected && at.dataset.k === k) refresh(at); else paint(id);
      };
      el.addEventListener('change', put);
      act(el, p => { if (p === 'today') { g('s').value = today(); put(); } else if (p === 'clear') { setVal(rid, k, ''); if (at.isConnected) refresh(at); closePop(); } else closePop(); });
    }
    const typeSel = (name, t) => `<select data-f="${name}">${Object.entries(TYPES).map(([k, x]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${x[1]} ${x[0]}</option>`).join('')}</select>`;
    function addColPop(at, id) {
      const el = openPop(at, () => `<b>칸 추가</b><input class="q" placeholder="이름 (예: 담당자)">${typeSel('t', 'text')}<div class="ft"><button class="mn-btn pri" data-p="ok">추가</button></div>`), inp = el.querySelector('.q');
      inp.focus();
      const go = () => {
        let k = inp.value.trim().replace(/^_+/, '');
        if (!k) { inp.focus(); return; }
        const t = el.querySelector('[data-f=t]').value;
        closePop();
        change(id, (c, v) => {
          if (c.cols.some(x => label(x) === k)) k += ' 2';
          while ([...c.cols, ...c.gone].some(x => x.k === k)) k += ' ';
          c.cols.push({ k, t }); if (v.show) v.show.push(k);
        });
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) go(); });
      act(el, go);
    }
    function colPop(at, id, k) {
      const pg = api.page(id), col = colOf(cfg(pg), k), inTable = !!at.closest('table');
      const el = openPop(at, () => k === T ? `<button class="it" data-p="asc">↑ 오름차순</button><button class="it" data-p="desc">↓ 내림차순</button><button class="it" data-p="filter">이 칸으로 필터</button>` : `<input class="q" value="${esc(label(col))}" title="칸 이름"><label class="ln">종류 ${typeSel('t', col.t)}</label>${inTable ? `<button class="it" data-p="asc">↑ 오름차순</button><button class="it" data-p="desc">↓ 내림차순</button><button class="it" data-p="filter">이 칸으로 필터</button>` : ''}<button class="it" data-p="left">${inTable ? '← 왼쪽으로' : '↑ 위로'}</button><button class="it" data-p="right">${inTable ? '→ 오른쪽으로' : '↓ 아래로'}</button>${inTable ? '<button class="it" data-p="hide">이 보기에서 숨기기</button>' : ''}<button class="it bad" data-p="gone">칸 치우기 (값은 남음)</button>`,
        () => { const n = el.querySelector('.q')?.value.trim(); if (n && n !== label(col)) change(id, c => { const x = colOf(c, k); if (x) x.n = n; }); });
      const q = el.querySelector('.q');
      if (q) q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) closePop(); });
      el.addEventListener('change', e => { if (e.target.dataset.f === 't') change(id, c => { colOf(c, k).t = e.target.value; }); });
      act(el, p => {
        const bar = container.querySelector(`.mn-db[data-db="${CSS.escape(id)}"] [data-da=filter]`);
        closePop();
        if (p === 'asc' || p === 'desc') change(id, (c, v) => { v.sort = [{ k, dir: p }, ...(v.sort || []).filter(s => s.k !== k)]; });
        else if (p === 'filter') { change(id, (c, v) => { v.filter = [...(v.filter || []), newFilter(colOf(c, k))]; }); filterPop(container.querySelector(`.mn-db[data-db="${CSS.escape(id)}"] [data-da=filter]`) || bar, id); }
        else if (p === 'hide') change(id, (c, v) => { v.show = shown(c, v).map(x => x.k).filter(x => x !== k); });
        else if (p === 'gone') change(id, c => { const x = colOf(c, k); c.cols = c.cols.filter(y => y !== x); c.gone.push(x); });
        else move(id, k, p === 'left' ? -1 : 1);
      });
    }
    function move(id, k, d) {
      change(id, (c, v) => {
        const sh = v.show || c.cols.map(x => x.k), i = sh.indexOf(k), other = sh[i + d];
        if (v.show && i >= 0 && other) [v.show[i], v.show[i + d]] = [v.show[i + d], v.show[i]];
        const a = c.cols.findIndex(x => x.k === k), b = other ? c.cols.findIndex(x => x.k === other) : a + d;
        if (a >= 0 && c.cols[b]) [c.cols[a], c.cols[b]] = [c.cols[b], c.cols[a]];
      });
    }
    function colsPop(at, id) {
      const el = openPop(at, () => {
        const c = cfg(api.page(id)), v = viewOf(id, c), on = new Set(shown(c, v).map(x => x.k));
        return `<b>이 보기에 보일 속성</b>${c.cols.map(x => `<div class="opt"><label class="it"><input type="checkbox" data-c="${esc(x.k)}" ${on.has(x.k) ? 'checked' : ''}> ${TYPES[x.t][1]} ${esc(label(x))}</label><button class="mini" data-p="up" data-k="${esc(x.k)}">↑</button><button class="mini" data-p="down" data-k="${esc(x.k)}">↓</button></div>`).join('')}<button class="it" data-p="add">＋ 속성 추가</button>${c.gone.length ? `<b>치운 칸</b>${c.gone.map(x => `<button class="it" data-p="back" data-k="${esc(x.k)}">↩ ${esc(label(x))} 되살리기</button>`).join('')}` : ''}`;
      });
      el.addEventListener('change', e => { const k = e.target.dataset.c; if (k) change(id, (c, v) => { const on = new Set(shown(c, v).map(x => x.k)); if (e.target.checked) on.add(k); else on.delete(k); v.show = [...(v.show || c.cols.map(x => x.k)).filter(x => on.has(x)), ...[...on].filter(x => !(v.show || c.cols.map(y => y.k)).includes(x))]; }); });
      act(el, (p, b) => {
        if (p === 'add') { const t = container.querySelector(`.mn-db[data-db="${CSS.escape(id)}"] [data-da=cols]`); addColPop(t || at, id); return; }
        if (p === 'back') change(id, (c, v) => { const x = c.gone.find(y => y.k === b.dataset.k); c.gone = c.gone.filter(y => y !== x); c.cols.push(x); if (v.show) v.show.push(x.k); });
        else move(id, b.dataset.k, p === 'up' ? -1 : 1);
        pop.draw();
      });
    }
    const newFilter = col => ({ k: col.k, op: opsOf(col.t)[0][0], v: '' });
    const colSel = (c, k, f) => `<select data-f="${f}">${[colOf(c, T), ...c.cols].map(x => `<option value="${esc(x.k)}" ${x.k === k ? 'selected' : ''}>${esc(label(x))}</option>`).join('')}</select>`;
    function filterPop(at, id) {
      const el = openPop(at, () => {
        const pg = api.page(id), c = cfg(pg), v = viewOf(id, c), fs = v.filter || [];
        return `<b>필터</b>${fs.length > 1 ? `<label class="ln"><select data-f="any"><option value="">모두 맞는 것</option><option value="1" ${v.any ? 'selected' : ''}>하나라도 맞는 것</option></select></label>` : ''}${fs.map((f, i) => {
          const col = colOf(c, f.k);
          if (!col) return `<div class="fl" data-i="${i}">치운 칸의 조건<button class="mini" data-p="del">✕</button></div>`;
          const inp = !needs(col.t, f.op) ? '' : col.t === 'sel' || col.t === 'multi' ? `<select data-f="v"><option value="">고르기</option>${options(pg, col).map(o => `<option ${o.v === f.v ? 'selected' : ''}>${esc(o.v)}</option>`).join('')}</select>` : `<input data-f="v" type="${col.t === 'date' ? 'date' : 'text'}" value="${esc(f.v)}" placeholder="값">`;
          return `<div class="fl" data-i="${i}">${colSel(c, f.k, 'k')}<select data-f="op">${opsOf(col.t).map(o => `<option value="${o[0]}" ${o[0] === f.op ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>${inp}<button class="mini" data-p="del">✕</button></div>`;
        }).join('')}<button class="it" data-p="add">＋ 조건 추가</button>${fs.length ? '<button class="it" data-p="none">모두 지우기</button>' : ''}`;
      });
      const upd = (e, live) => {
        const f = e.target.dataset.f, i = +e.target.closest('.fl')?.dataset.i, w = e.target.value;
        if (!f || (live && f !== 'v')) return;
        change(id, (c, v) => { if (f === 'any') v.any = w ? 1 : 0; else if (f === 'k') v.filter[i] = newFilter(colOf(c, w)); else v.filter[i][f] = w; });
        if (!live && f !== 'v') pop.draw();
      };
      el.addEventListener('input', e => { if (e.target.tagName === 'INPUT') upd(e, true); });
      el.addEventListener('change', e => { if (e.target.tagName === 'SELECT') upd(e); });
      act(el, (p, b) => { change(id, (c, v) => { v.filter = v.filter || []; if (p === 'add') v.filter.push(newFilter(c.cols.find(x => x.t === 'sel') || colOf(c, T))); else if (p === 'none') v.filter = []; else v.filter.splice(+b.closest('.fl').dataset.i, 1); }); pop.draw(); });
    }
    function sortPop(at, id) {
      const el = openPop(at, () => {
        const c = cfg(api.page(id)), ss = viewOf(id, c).sort || [];
        return `<b>정렬</b>${ss.map((s, i) => `<div class="fl" data-i="${i}">${colSel(c, s.k, 'k')}<select data-f="dir"><option value="asc">오름차순</option><option value="desc" ${s.dir === 'desc' ? 'selected' : ''}>내림차순</option></select><button class="mini" data-p="del">✕</button></div>`).join('')}<button class="it" data-p="add">＋ 정렬 추가</button>`;
      });
      el.addEventListener('change', e => { const i = +e.target.closest('.fl').dataset.i; change(id, (c, v) => { v.sort[i][e.target.dataset.f] = e.target.value; }); });
      act(el, (p, b) => { change(id, (c, v) => { v.sort = v.sort || []; if (p === 'add') v.sort.push({ k: ([...c.cols].sort((x, y) => (y.t === 'date') - (x.t === 'date')).find(x => !v.sort.some(s => s.k === x.k)) || { k: T }).k, dir: 'desc' }); else v.sort.splice(+b.closest('.fl').dataset.i, 1); }); pop.draw(); });
    }
    function choose(at, title, list, cur, fn) {
      const el = openPop(at, () => `<b>${title}</b>${list.map(([k, t]) => `<button class="it" data-p="x" data-k="${esc(k)}">${esc(t)}${k === (cur || '') ? ' ✓' : ''}</button>`).join('')}`);
      act(el, (p, b) => { closePop(); fn(b.dataset.k); });
    }
    function viewPop(at, id) {
      const c0 = cfg(api.page(id)), v0 = viewOf(id, c0);
      const el = openPop(at, () => `<input class="q" value="${esc(vname(v0))}" title="보기 이름"><b>모양</b>${Object.entries(VIEWS).map(([k, x]) => `<button class="it" data-p="type" data-t="${k}">${x[1]} ${x[0]}${k === v0.type ? ' ✓' : ''}</button>`).join('')}<b>보기</b><button class="it" data-p="left">← 앞으로</button><button class="it" data-p="copy">복제</button>${c0.views.length > 1 ? '<button class="it bad" data-p="del">이 보기 지우기 (자료는 남음)</button>' : ''}`,
        () => { const n = el.querySelector('.q').value.trim(); if (n && n !== vname(v0)) change(id, c => { const x = c.views.find(y => y.id === v0.id); if (x) x.name = n; }); });
      el.querySelector('.q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) closePop(); });
      act(el, (p, b) => {
        closePop();
        change(id, c => {
          const i = c.views.findIndex(x => x.id === v0.id), x = c.views[i];
          if (p === 'type') { x.type = b.dataset.t; delete x.show; }
          else if (p === 'copy') { const n = { ...JSON.parse(JSON.stringify(x)), id: uid('v'), name: vname(x) + ' 사본' }; c.views.splice(i + 1, 0, n); look(id, n.id); }
          else if (p === 'left' && i > 0) c.views.splice(i - 1, 0, c.views.splice(i, 1)[0]);
          else if (p === 'del') c.views.splice(i, 1);
        });
      });
    }
    function look(id, vid) { seen[id] = vid; try { localStorage.setItem('mn_db_view', JSON.stringify(seen)); } catch (e) {} }
    function rowPop(at, id, rid) {
      const c = cfg(api.page(id)), v = viewOf(id, c), g = v.type === 'board' ? groupCol(c, v) : null;
      const el = openPop(at, () => `<button class="it" data-p="open">열기</button>${g && g.t !== 'check' ? `<button class="it" data-p="group">${esc(label(g))} 바꾸기</button>` : ''}<button class="it" data-p="copy">복제</button><button class="it bad" data-p="del">삭제</button>`);
      act(el, p => {
        closePop();
        if (p === 'open') api.open(rid);
        else if (p === 'group') pickPop(at, id, rid, g.k);
        else if (p === 'copy') { const r = api.page(rid), n = api.page(api.add(id, { ...(r.props || {}) }, (r.title || '') + ' 사본')); n.icon = r.icon; n.blocks = JSON.parse(JSON.stringify(r.blocks || [])).filter(b => b.type !== 'child_page').map(b => ({ ...b, id: uid('b') })); api.save(n.id); paint(id); }
        else if (api.remove(rid)) paint(id);
      });
    }

    // ---------- 누르기 ----------
    const ACT = {
      open: (id, el) => api.open(el.dataset.r),
      rename: (id, el) => inline(el.closest('td')),
      rowmenu: (id, el) => rowPop(el, id, el.dataset.r),
      cell: (id, el) => edit(el),
      colmenu: (id, el) => colPop(el, id, el.dataset.k),
      addcol: (id, el) => addColPop(el, id),
      view: (id, el) => { const c = cfg(api.page(id)); if (viewOf(id, c).id === el.dataset.v) viewPop(el, id); else { look(id, el.dataset.v); paint(id); } },
      addview: (id, el) => choose(el, '새 보기', Object.entries(VIEWS).map(([k, x]) => [k, `${x[1]} ${x[0]}`]), null, t => change(id, c => { const n = { id: uid('v'), type: t }; c.views.push(n); look(id, n.id); })),
      filter: (id, el) => filterPop(el, id),
      sort: (id, el) => sortPop(el, id),
      cols: (id, el) => colsPop(el, id),
      group: (id, el) => { const c = cfg(api.page(id)), v = viewOf(id, c), bd = v.type === 'board'; choose(el, '무엇으로 나눌까요', [...(bd ? [] : [['', '나누지 않음']]), ...c.cols.filter(x => bd ? ['sel', 'multi', 'check'].includes(x.t) : x.t !== 'url').map(x => [x.k, label(x)])], bd ? groupCol(c, v)?.k : v.group, k => change(id, (cc, vv) => { vv.group = k; })); },
      datecol: (id, el) => { const c = cfg(api.page(id)), v = viewOf(id, c); choose(el, '기준 날짜', c.cols.filter(x => x.t === 'date').map(x => [x.k, label(x)]), dateCol(c, v)?.k, k => { const u = U(id); u.ym = u.tl = ''; change(id, (cc, vv) => { vv.date = k; }); }); },
      fold: (id, el) => { const u = U(id), k = viewOf(id, cfg(api.page(id))).id + el.dataset.g; u.fold[k] = !u.fold[k]; paint(id, true); },
      morerows: id => { U(id).limit += 300; paint(id, true); },
      addrow: (id, el) => {
        const c = cfg(api.page(id)), v = viewOf(id, c), g = groupCol(c, v), p = {};
        if (el.dataset.g !== undefined && g) p[g.k] = g.t === 'date' ? (el.dataset.g ? el.dataset.g + '-01' : '') : el.dataset.g;
        const dc = v.type === 'calendar' || v.type === 'timeline' ? dateCol(c, v) : null;
        if (dc) p[dc.k] = today();
        addRow(id, p, !!el.dataset.open);
      },
      addday: (id, el) => { const c = cfg(api.page(id)), dc = dateCol(c, viewOf(id, c)); addRow(id, dc ? { [dc.k]: el.dataset.d } : {}, true); },
      calgo: (id, el) => { const u = U(id), n = +el.dataset.n; if (!n) u.ym = today().slice(0, 7); else { const d = new Date(+u.ym.slice(0, 4), +u.ym.slice(5) - 1 + n, 1); u.ym = ymd(d).slice(0, 7); } paint(id, true); },
      tlgo: (id, el) => { const u = U(id), n = +el.dataset.n, s = SCALE[viewOf(id, cfg(api.page(id))).scale] || SCALE.month; u.tl = n ? addDays(u.tl, n * Math.round(s[1] / 2)) : addDays(today(), -Math.round(s[1] / 4)); paint(id, true); },
      tlscale: (id, el) => { U(id).tl = ''; change(id, (c, v) => { v.scale = el.dataset.s; }); }
    };
    let skipClick = false;
    container.addEventListener('click', e => {
      if (skipClick) { skipClick = false; if (e.target.closest('.mn-db')) { e.stopPropagation(); return; } }
      const el = e.target.closest?.('[data-da]'), root = el && el.closest('[data-db]');
      if (!root || !container.contains(el) || e.target.closest('.mn-db-in, .mn-db-rz') || e.target.closest('a')) return;
      ACT[el.dataset.da]?.(root.dataset.db, el);
    });
    container.addEventListener('input', e => {
      if (!e.target.classList?.contains('mn-db-q')) return;
      const id = e.target.closest('[data-db]').dataset.db;
      U(id).q = e.target.value; paint(id, true);
    });
    // 되돌리기: DB 화면에서 Ctrl+Z → 마지막으로 바꾼 칸
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || (e.key || '').toLowerCase() !== 'z' || !container.offsetParent || api.current()?.page_type !== 'database') return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const u = undo.pop();
      e.preventDefault(); e.stopPropagation();
      if (!u || !api.page(u.rid)) return;
      setVal(u.rid, u.k, u.v, true);
      paint(api.page(u.rid).parent_id);
    }, true);

    // ---------- 끌기: 보드 칸 옮기기 · 캘린더 날짜 옮기기 ----------
    let drag = null;
    const zone = e => drag && e.target.closest?.('[data-drop], [data-day]');
    const unmark = () => container.querySelectorAll('.mn-db .over').forEach(x => x.classList.remove('over'));
    container.addEventListener('dragstart', e => {
      const el = e.target.closest?.('[data-drag]');
      if (!el) return;
      drag = { rid: el.dataset.drag, from: el.dataset.from, id: el.closest('[data-db]').dataset.db };
      e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', api.page(drag.rid)?.title || '');
    });
    container.addEventListener('dragover', e => { const z = zone(e); if (!z || z.closest('[data-db]').dataset.db !== drag.id) return; e.preventDefault(); if (!z.classList.contains('over')) { unmark(); z.classList.add('over'); } });
    container.addEventListener('dragend', () => { drag = null; unmark(); });
    container.addEventListener('drop', e => {
      const z = zone(e), d = drag;
      if (!z || z.closest('[data-db]').dataset.db !== d.id) return;
      e.preventDefault(); e.stopPropagation();
      drag = null;
      const c = cfg(api.page(d.id)), v = viewOf(d.id, c), r = api.page(d.rid);
      if (z.dataset.day) { const dc = dateCol(c, v); shift(d.rid, dc.k, gap(d.from, z.dataset.day), gap(d.from, z.dataset.day)); }
      else { const g = groupCol(c, v); setVal(d.rid, g.k, g.t === 'multi' && z.dataset.drop ? [...new Set([...parts(val(r, g.k)), z.dataset.drop])].join(', ') : z.dataset.drop); }
      paint(d.id);
    });
    function shift(rid, k, ds, de) {
      const x = dates(val(api.page(rid), k));
      if (!x) return;
      const s = addDays(x.s, ds), e = addDays(x.e, de);
      setVal(rid, k, dateStr({ s: s > e && ds ? e : s, st: x.st, e: e < s && de && !ds ? s : e, et: x.et }));
    }
    // 타임라인 막대 끌기 · 표 칸 너비
    container.addEventListener('pointerdown', e => {
      const bar = e.target.closest?.('[data-bar]'), rz = e.target.closest?.('[data-rz]');
      if ((!bar && !rz) || e.button) return;
      e.preventDefault();
      const id = (bar || rz).closest('[data-db]').dataset.db, x0 = e.clientX;
      let fin;
      if (rz) {
        const th = rz.closest('th'), w0 = th.offsetWidth;
        fin = { mv: dx => { th.style.width = Math.max(60, w0 + dx) + 'px'; }, up: dx => { if (dx) change(id, c => { const w = Math.max(60, w0 + dx); if (rz.dataset.rz === T) c.tw = w; else colOf(c, rz.dataset.rz).w = w; }); } };
      } else {
        const w = +bar.closest('.mn-tl').dataset.w, edge = e.target.dataset.edge, l0 = bar.offsetLeft, w0 = bar.offsetWidth;
        fin = {
          mv: dx => { const n = Math.round(dx / w) * w; if (edge !== 'e') bar.style.left = l0 + (edge ? Math.min(n, w0 - w) : n) + 'px'; if (edge) bar.style.width = Math.max(w - 2, w0 + (edge === 'e' ? n : -n)) + 'px'; },
          up: dx => { const n = Math.round(dx / w); if (Math.abs(dx) < 4) { api.open(bar.dataset.r); return; } if (n) { const c = cfg(api.page(id)); shift(bar.dataset.r, dateCol(c, viewOf(id, c)).k, edge === 'e' ? 0 : n, edge === 's' ? 0 : n); } paint(id); }
        };
      }
      const mv = ev => fin.mv(ev.clientX - x0), up = ev => {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', no);
        skipClick = true; setTimeout(() => { skipClick = false; }, 0);
        fin.up(ev.clientX - x0);
      }, no = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', no); paint(id); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', no);
    });

    // HTML 내보내기용 표
    function readonly(id) {
      const pg = api.page(id), c = cfg(pg), v = viewOf(id, c), cols = v.type === 'table' ? shown(c, v) : c.cols;
      optCache.clear();
      const st = 'border:1px solid #dddfe4;padding:6px 9px;text-align:left;vertical-align:top';
      return `<table style="border-collapse:collapse;font-size:14px"><tr>${['이름', ...cols.map(label)].map(x => `<th style="${st};background:#f7f7f5">${esc(x)}</th>`).join('')}</tr>${visible(pg, c, v).map(r => `<tr><td style="${st}">${esc(r.icon || '')} ${esc(r.title)}</td>${cols.map(x => `<td style="${st}">${x.t === 'check' ? (isOn(val(r, x.k)) ? '✓' : '') : cell(pg, x, r)}</td>`).join('')}</tr>`).join('')}</table>`;
    }
    return { html, rowHtml, paint, addRow, readonly, close: closePop, defaults: () => ({ _db: { cols: [{ k: '상태', t: 'sel', o: [{ v: '시작 전', c: 'blue' }, { v: '진행 중', c: 'yellow' }, { v: '완료', c: 'green' }] }, { k: '날짜', t: 'date' }], views: [{ id: 'v1', type: 'table' }, { id: 'v2', type: 'board' }, { id: 'v3', type: 'calendar' }] } }) };
  }
  window.MyDb = { attach, dates, showDate, guess };
})();
