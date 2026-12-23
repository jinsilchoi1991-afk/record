/* ============================================================
   노트 PDF 화면 (window.MyPdf)
   - 크기: 아래 손잡이로 높이, −/＋/폭 맞춤·Ctrl+휠·두 손가락으로 확대, '크게'로 창 전체
   - 찾기: 띄어쓰기를 무시하고 찾는다(교안 PDF 는 글자 사이 띄어쓰기가 들쭉날쭉하다)
   - 노트는 고칠 때마다 화면을 새로 그리므로, 만든 PDF 화면을 버리지 않고 새 자리에 다시 끼운다
   - 높이·확대·보던 쪽은 이 기기(localStorage)에만 기억한다
   ============================================================ */
(function () {
  const CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.394/';
  const KEY = 'mn_pdf_view', CHUNK = 256 * 1024;
  const phone = () => window.innerWidth <= 780;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const views = new Map();   // 파일 → 화면

  let lib = null;
  function load() {
    return lib || (lib = (async () => {
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = CDN + 'legacy/web/pdf_viewer.css';
      document.head.append(css);
      const core = await import(CDN + 'legacy/build/pdf.min.mjs');
      globalThis.pdfjsLib = core;
      core.GlobalWorkerOptions.workerSrc = CDN + 'legacy/build/pdf.worker.min.mjs';
      return { core, web: await import(CDN + 'legacy/web/pdf_viewer.mjs') };
    })().catch(e => { lib = null; throw e; }));
  }

  let memo = {};
  try { memo = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function remember(path, part) {
    const old = memo[path] || {};
    delete memo[path];
    memo[path] = { ...old, ...part };
    const ks = Object.keys(memo);
    if (ks.length > 200) delete memo[ks[0]];
    try { localStorage.setItem(KEY, JSON.stringify(memo)); } catch (e) {}
  }

  // 큰 PDF 를 통째로 받지 않고 보는 부분만 나눠 받는다
  async function openDoc(core, getUrl) {
    const head = await fetch(await getUrl(), { method: 'HEAD' });
    const len = +head.headers.get('content-length');
    if (!head.ok || !len) return core.getDocument({ url: await getUrl(), ...docOpts() });
    const part = async (a, b, n = 0) => {
      try {
        const r = await fetch(await getUrl(), { headers: { Range: `bytes=${a}-${b - 1}` } });
        if (r.status !== 206) throw new Error('PDF 조각 ' + r.status);
        return new Uint8Array(await r.arrayBuffer());
      } catch (e) {
        if (n >= 2) throw e;
        await new Promise(r => setTimeout(r, 600 * (n + 1)));
        return part(a, b, n + 1);
      }
    };
    const first = await part(0, Math.min(CHUNK, len));
    const range = new core.PDFDataRangeTransport(len, first);
    range.requestDataRange = (a, b) => { part(a, b).then(d => range.onDataRange(a, d)).catch(e => console.warn(e)); };
    return core.getDocument({ range, rangeChunkSize: CHUNK, disableAutoFetch: true, disableStream: true, ...docOpts() });
  }
  const docOpts = () => ({ cMapUrl: CDN + 'cmaps/', cMapPacked: true, standardFontDataUrl: CDN + 'standard_fonts/', wasmUrl: CDN + 'wasm/', iccUrl: CDN + 'iccs/' });

  function create(path, getUrl) {
    const saved = memo[path] || {};
    const el = document.createElement('div');
    el.className = 'mn-pdfv';
    el.innerHTML = `
      <div class="mn-pdfv-bar">
        <span class="g"><button data-a="out" title="작게">−</button><button data-a="fit" class="pct" title="누르면 폭에 맞춤">폭 맞춤</button><button data-a="in" title="크게">＋</button></span>
        <span class="g"><input class="pg" inputmode="numeric" aria-label="쪽 번호" value="1"/><span class="of">/ –</span></span>
        <span class="g find"><input class="q" type="search" placeholder="PDF 안에서 찾기" aria-label="PDF 안에서 찾기"/><span class="cnt" aria-live="polite"></span><button data-a="prev" title="이전 (Shift+Enter)">▲</button><button data-a="next" title="다음 (Enter)">▼</button></span>
        <button data-a="full" class="full">⤢ 크게</button>
      </div>
      <div class="mn-pdfv-body"><div class="mn-pdfv-scroll" tabindex="0"><div class="pdfViewer"></div></div><p class="mn-pdfv-msg">PDF 를 여는 중…</p></div>
      <div class="mn-pdfv-grip" title="끌어서 높이 조절 · 두 번 누르면 처음 크기"><i></i></div>`;
    const $ = s => el.querySelector(s);
    const body = $('.mn-pdfv-body'), box = $('.mn-pdfv-scroll'), msg = $('.mn-pdfv-msg'), pct = $('.pct'), pgIn = $('.pg'), qIn = $('.q'), cnt = $('.cnt');
    const v = { el, path, full: false, y: 0, x: 0, dead: false };
    let viewer = null, bus = null, task = null, fit = !saved.s, asked = '', started = false;

    const setH = h => { body.style.height = h ? Math.max(180, Math.min(2400, Math.round(h))) + 'px' : ''; };
    setH(saved.h);
    const showPct = () => { pct.textContent = !viewer || fit ? '폭 맞춤' : Math.round(viewer.currentScale * 100) + '%'; };
    const doFit = () => { fit = true; viewer.currentScaleValue = 'page-width'; showPct(); remember(path, { s: 0 }); };
    function zoom(factor, origin) {
      if (!viewer) return;
      fit = false;
      viewer.updateScale({ scaleFactor: factor, drawingDelay: 300, origin });
      showPct();
      remember(path, { s: +viewer.currentScale.toFixed(3) });
    }

    // ---------- 찾기 ----------
    let qTimer = null;
    function find(prev, fresh) {
      clearTimeout(qTimer);
      const q = qIn.value.trim();
      if (!bus) return;
      const again = !fresh && q && q === asked;
      asked = q;
      if (q) cnt.textContent = again ? cnt.textContent : '찾는 중…'; else cnt.textContent = '';
      bus.dispatch('find', { source: el, type: again ? 'again' : '', query: q, caseSensitive: false, entireWord: false, highlightAll: true, findPrevious: !!prev, matchDiacritics: false });
    }
    const count = m => { if (asked && m && m.total) cnt.textContent = `${m.current || 1}/${m.total}`; };

    async function start() {
      if (started) return;
      started = true;
      try {
        const { core, web } = await load();
        if (v.dead) return;
        bus = new web.EventBus();
        const link = new web.PDFLinkService({ eventBus: bus, externalLinkTarget: 2 });
        const finder = new web.PDFFindController({ linkService: link, eventBus: bus });
        finder.match = (query, text) => {
          const cs = [...String(query).replace(/\s+/g, '')].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
          if (!cs.length) return [];
          const re = new RegExp(cs.join('\\s*'), 'giu'), out = [];
          for (let m; (m = re.exec(text));) out.push({ index: m.index, length: m[0].length });
          return out;
        };
        viewer = new web.PDFViewer({ container: box, eventBus: bus, linkService: link, findController: finder, annotationMode: 1, maxCanvasPixels: phone() ? 5e6 : 2 ** 25 });
        link.setViewer(viewer);
        bus.on('pagesinit', () => {
          if (fit) viewer.currentScaleValue = 'page-width'; else viewer.currentScale = saved.s;
          if (saved.p > 1 && saved.p <= viewer.pagesCount) viewer.currentPageNumber = saved.p;
          $('.of').textContent = '/ ' + viewer.pagesCount;
          msg.hidden = true;
          showPct();
          if (qIn.value.trim()) find(false, true);
        });
        let pTimer = null;
        bus.on('pagechanging', e => {
          if (document.activeElement !== pgIn) pgIn.value = e.pageNumber;
          clearTimeout(pTimer);
          pTimer = setTimeout(() => remember(path, { p: e.pageNumber }), 400);
        });
        bus.on('updatefindmatchescount', e => count(e.matchesCount));
        bus.on('updatefindcontrolstate', e => {
          if (!asked) { cnt.textContent = ''; return; }
          if (e.state === 1) cnt.textContent = '없음';
          else if (e.state === 3) cnt.textContent = '찾는 중…';
          else count(e.matchesCount);
        });
        task = await openDoc(core, getUrl);
        const doc = await task.promise;
        if (v.dead) { task.destroy(); return; }
        viewer.setDocument(doc);
        link.setDocument(doc);
      } catch (e) {
        if (v.dead) return;
        console.error(e);
        started = false;
        msg.hidden = false;
        msg.innerHTML = 'PDF 를 열지 못했습니다. <button type="button">다시 열기</button>';
        msg.querySelector('button').onclick = () => { msg.textContent = 'PDF 를 여는 중…'; box.firstElementChild.textContent = ''; start(); };
      }
    }

    // ---------- 크게 보기 ----------
    v.setFull = on => {
      if (v.full === on) return;
      v.hold();
      const y = v.y, x = v.x;
      if (on && v.slot) v.slot.style.minHeight = v.tall + 'px';   // 자리가 비면 페이지가 짧아져 위로 튄다
      v.full = on;
      el.classList.toggle('full', on);
      $('.full').textContent = on ? '✕ 닫기' : '⤢ 크게';
      document.documentElement.style.overflow = on ? 'hidden' : '';
      if (on) document.body.append(el);
      else if (v.slot && v.slot.isConnected) v.slot.append(el);
      else el.remove();
      if (!on && v.slot) v.slot.style.minHeight = '';
      box.scrollTop = y; box.scrollLeft = x;
      if (on) box.focus({ preventScroll: true });
    };
    v.attach = slot => {
      v.slot = slot;
      if (v.full || el.parentNode === slot) return;
      slot.style.minHeight = '';
      const y = v.y, x = v.x;
      slot.append(el);
      box.scrollTop = y; box.scrollLeft = x;
    };
    v.destroy = () => {
      v.dead = true;
      v.slot = null;
      v.setFull(false);
      ro.disconnect(); io.disconnect(); clearTimeout(qTimer);
      try { viewer && viewer.setDocument(null); } catch (e) {}
      if (task) task.destroy();
      el.remove();
    };

    // ---------- 손동작 ----------
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      if (a === 'full') v.setFull(!v.full);
      else if (!viewer) return;
      else if (a === 'in') zoom(1.2);
      else if (a === 'out') zoom(1 / 1.2);
      else if (a === 'fit') doFit();
      else find(a === 'prev');
    });
    qIn.addEventListener('input', () => { clearTimeout(qTimer); qTimer = setTimeout(() => find(false, true), 350); });
    qIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); find(e.shiftKey); } });
    const goPage = () => { const n = parseInt(pgIn.value, 10); if (viewer && n >= 1 && n <= viewer.pagesCount) viewer.currentPageNumber = n; else if (viewer) pgIn.value = viewer.currentPageNumber; };
    pgIn.addEventListener('change', goPage);
    pgIn.addEventListener('focus', () => pgIn.select());
    pgIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); goPage(); pgIn.blur(); } });
    // 노트의 단축키(블록 선택·되돌리기 등)와 섞이지 않게 여기서 멈춘다. Alt 조합은 화면 전환용이라 보낸다
    el.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); qIn.focus(); qIn.select(); }
      else if (e.key === 'Escape') {
        if (e.target === qIn && qIn.value) { e.preventDefault(); qIn.value = ''; find(false, true); }
        else if (v.full) v.setFull(false);
      }
      if (!e.altKey) e.stopPropagation();
    });
    ['copy', 'cut', 'paste'].forEach(t => el.addEventListener(t, e => e.stopPropagation()));

    v.hold = () => { if (box.isConnected && box.clientHeight) { v.y = box.scrollTop; v.x = box.scrollLeft; if (!v.full) v.tall = el.offsetHeight; } };
    box.addEventListener('scroll', v.hold, { passive: true });
    box.addEventListener('wheel', e => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 300), [e.clientX, e.clientY]);
    }, { passive: false });
    let pinch = 0;
    const gap = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    box.addEventListener('touchstart', e => { pinch = e.touches.length === 2 ? gap(e.touches) : 0; }, { passive: true });
    box.addEventListener('touchmove', e => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const d = gap(e.touches), k = d / pinch;
      if (Math.abs(k - 1) < 0.03) return;
      zoom(k, [(e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2]);
      pinch = d;
    }, { passive: false });
    box.addEventListener('touchend', () => { pinch = 0; }, { passive: true });

    const grip = $('.mn-pdfv-grip');
    grip.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      grip.setPointerCapture(e.pointerId);
      const y0 = e.clientY + window.scrollY, h0 = body.offsetHeight;
      const move = m => setH(h0 + m.clientY + window.scrollY - y0);
      const up = () => {
        grip.removeEventListener('pointermove', move);
        if (body.offsetHeight !== h0) remember(path, { h: body.offsetHeight });
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('lostpointercapture', up, { once: true });
    });
    grip.addEventListener('dblclick', () => { setH(0); remember(path, { h: 0 }); });

    let w = 0;
    const ro = new ResizeObserver(() => {
      if (!viewer || !viewer.pagesCount || !box.clientWidth || box.clientWidth === w) return;
      w = box.clientWidth;
      if (fit) viewer.currentScaleValue = 'page-width'; else viewer.update();
    });
    ro.observe(box);
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '300px' });
    io.observe(el);
    return v;
  }

  // root 안의 PDF 자리마다 화면을 끼우고, 사라진 자리의 화면은 정리한다. getUrl(파일) → 임시 주소
  function fill(root, getUrl) {
    const seen = {}, live = new Set();
    root.querySelectorAll('[data-mnpdf]').forEach(slot => {
      const path = slot.dataset.mnpdf, n = seen[path] = (seen[path] || 0) + 1, key = path + '#' + n;
      live.add(key);
      if (!views.has(key)) views.set(key, create(path, () => getUrl(path)));
      views.get(key).attach(slot);
    });
    views.forEach((v, k) => { if (!live.has(k)) { views.delete(k); v.destroy(); } });
  }

  // 노트가 화면을 새로 그리기 직전에 부른다: 보던 위치를 적어 둔다
  const hold = () => views.forEach(v => v.hold());

  window.MyPdf = { fill, hold, slot: path => `<div class="mn-pdfv-slot" style="min-height:${views.get(path + '#1')?.tall || 0}px" data-mnpdf="${esc(path)}"></div>` };
})();
