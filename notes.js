/* ============================================================
   my-notion 핵심 모듈 (window.MyNotion)
   - 독립 실행(index.html) 및 기존 ads-hub/record/index.html 통합 겸용
   ============================================================ */
(function () {
  const STORAGE_BUCKET = 'mn-files';
  const LOCAL_KEY = 'my_notion_local_v1';
  const PLACE_KEY = 'mn_last_place';   // 이 기기에서 마지막으로 보던 자리 {id, y, side}

  const EMOJIS = [
    ['⭐', '별 star 중요'], ['🔥', '불 fire 핫'], ['✅', '체크 check 완료'], ['📌', '핀 pin 고정'],
    ['💡', '전구 idea 아이디어'], ['📝', '메모 note 노트'], ['📄', '페이지 page 문서'], ['📚', '책 book 독서 강의'],
    ['📘', '파란책 강의'], ['🌐', '지구 web 월부 용어'], ['🎙️', '마이크 mic 통역'], ['🎤', '마이크 세미나'],
    ['💸', '돈 money 세무'], ['🧾', '영수증 tax 계산서'], ['🏠', '집 house 부동산'], ['🏢', '건물 아파트'],
    ['📅', '달력 calendar 일정'], ['⏰', '시계 time 마감'], ['❤️', '하트 heart 좋아요'], ['🧡', '주황하트'],
    ['💛', '노란하트'], ['🖤', '검정하트'], ['👏', '박수'], ['🎯', '목표 target'],
    ['🤝', '악수 모임'], ['🚗', '자동차 car'], ['✈️', '비행기 출장'], ['🛫', '출발 출장'],
    ['🤖', '로봇 ai 클로드'], ['🔗', '링크 link 공유']
  ];

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = p => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

  function matchEmoji(kw) {
    const k = (kw || '').trim().toLowerCase();
    if (!k) return null;
    const hit = EMOJIS.find(([, tags]) => tags.toLowerCase().split(' ').some(t => t === k || t.startsWith(k)));
    return hit ? hit[0] : null;
  }

  function defaultSeedPages(userId) {
    return [
      {
        id: 'p_adsense', user_id: userId, parent_id: null, title: '애드센스 (월부월백)', icon: '🌐', page_type: 'page', is_fav: true, sort_order: 1, props: {}, is_shared: false, share_token: null,
        blocks: [
          { id: 'b1', type: 'h3', style: 'blk-gray', html: '애드센스 · 월부월백 강의 · 조모임 · 독서모임 메인 허브입니다.' },
          { id: 'b2', type: 'child_page', targetId: 'p_wb_note' }
        ]
      },
      {
        id: 'p_wb_note', user_id: userId, parent_id: 'p_adsense', title: '강의 노트 시작하기', icon: '📝', page_type: 'page', is_fav: false, sort_order: 1, props: {}, is_shared: false, share_token: null,
        blocks: [
          { id: 'b10', type: 'h2', style: 'blk-yellow', html: 'PART 1 - 핵심 요약' },
          { id: 'b11', type: 'text', html: '원하는 단어를 <span class="hl-yellow"><b>마우스로 드래그</b></span>하면 H1–H3 · 형광펜 · 글자색 툴바가 바로 뜹니다.' },
          { id: 'b12', type: 'todo', checked: false, html: '강의 교재 PDF를 이 화면에 끌어다 놓아 보기' }
        ]
      },
      {
        id: 'p_somun', user_id: userId, parent_id: null, title: '소문내기', icon: '📣', page_type: 'page', is_fav: true, sort_order: 2, props: {}, is_shared: false, share_token: null,
        blocks: [
          { id: 'b15', type: 'h3', style: 'blk-gray', html: '소문내기 부업 · 메타 광고 · 벤치마킹 메인 허브입니다.' }
        ]
      },
      {
        id: 'p_workdb', user_id: userId, parent_id: null, title: '통번역 업무관리', icon: '🎙️', page_type: 'database', is_fav: true, sort_order: 3, props: {}, is_shared: false, share_token: null, blocks: []
      },
      {
        id: 'p_work_sample', user_id: userId, parent_id: 'p_workdb', title: 'IFS Food 인증 심사 통역 (예시)', icon: '🎤', page_type: 'page', is_fav: false, sort_order: 1,
        props: { 상태: '진행 중', 날짜: '2026-12-21 ~ 2026-12-23', 거래처: '한국 김제조사 / SGS China', 금액: '310만 원', 연결: '' }, is_shared: false, share_token: null,
        blocks: [
          { id: 'b20', type: 'h2', style: 'blk-yellow', html: '업무 정보 (Claude · Codex가 notion_cli.py로 읽고 업데이트)' },
          { id: 'b21', type: 'todo', checked: false, html: '발표 자료 PDF 수신 후 이 페이지에 드롭' }
        ]
      },
      {
        id: 'p_tax', user_id: userId, parent_id: null, title: '세무계획 (현커뮤니케이션)', icon: '💸', page_type: 'page', is_fav: true, sort_order: 3, props: {}, is_shared: false, share_token: null,
        blocks: [
          { id: 'b29', type: 'child_page', targetId: 'p_tax_q' },
          {
            id: 'b30', type: 'table', caption: '연간 신고 일정표',
            headers: ['연/월', '원천세 반기', '간이지급명세서', '부가세', '지급명세서'],
            rows: [['2026 1월', '✅', '✅', '✅', '✅'], ['2026 7월', '✅', '✅', '✅', '—'], ['2027 1월', '1/10', '1월', '1/15', '2/1–3/10']]
          }
        ]
      },
      {
        id: 'p_tax_q', user_id: userId, parent_id: 'p_tax', title: '세무 관련 질문', icon: '❓', page_type: 'page', is_fav: false, sort_order: 1, props: {}, is_shared: false, share_token: null,
        blocks: [
          { id: 'b31', type: 'h2', style: 'blk-yellow', html: '세무사님께 여쭤볼 질문 모음' },
          { id: 'b32', type: 'todo', checked: false, html: '부가세 매입 공제/불공제 항목 재확인' }
        ]
      },
      {
        id: 'p_estate', user_id: userId, parent_id: null, title: '투자물건 관리 · 계약서', icon: '⭐', page_type: 'page', is_fav: true, sort_order: 4, props: {}, is_shared: false, share_token: null,
        blocks: [
          {
            id: 'b40', type: 'table', caption: '보유 자산 현황 (만기 · 전세금 · 계약서)',
            headers: ['물건', '매수/시세', '전세금', '만기일', '비고'],
            rows: [['1호기', '-', '-', '-', '아래에 계약서 PDF 첨부']]
          }
        ]
      },
      {
        id: 'p_glossary', user_id: userId, parent_id: null, title: '통역 용어집 (통합)', icon: '🌐', page_type: 'glossary', is_fav: true, sort_order: 6, props: {}, is_shared: false, share_token: null,
        blocks: [
          { id: 'b50', type: 'h2', style: 'blk-yellow', html: '고객별 주의사항 · 분야별 줄글 메모' },
          { id: 'b51', type: 'text', html: '고객사별로 조심해야 할 호칭·금지 표현·배경지식을 여기에 줄글이나 하위 페이지(<code>/페이지</code>)로 자유롭게 정리하세요.' }
        ]
      },
      { id: 'p_ideas', user_id: userId, parent_id: null, title: '아이디어 보드', icon: '💡', page_type: 'ideas', is_fav: true, sort_order: 7, props: {}, is_shared: false, share_token: null, blocks: [] },
      { id: 'p_books', user_id: userId, parent_id: null, title: '독서 · 책장', icon: '📚', page_type: 'books', is_fav: true, sort_order: 8, props: {}, is_shared: false, share_token: null, blocks: [] }
    ];
  }

  function defaultSeedGlossary(userId) {
    return [
      { id: 1, user_id: userId, category: '식품·인증', ko: '위해요소중점관리', en: 'HACCP', zh: '危害分析与关键控制点', note: 'IFS Food 심사 빈출' },
      { id: 2, user_id: userId, category: '반도체', ko: '수율 개선', en: 'Yield Improvement', zh: '良率提升', note: '파운드리 공정' },
      { id: 3, user_id: userId, category: '금융', ko: '유동성 공급', en: 'Liquidity Injection', zh: '流动性注入', note: '중앙은행 브리핑' }
    ];
  }

  // ---------- 공유 전용 읽기 뷰어 (?s=token) ----------
  async function renderShared(container, sb, token) {
    container.innerHTML = `<div class="mn-root" style="max-width:820px;margin:28px auto;padding:0 16px"><div style="background:#fff;border:1px solid #e9ebef;border-radius:16px;padding:28px"><p class="mn-hint">공유 페이지를 불러오는 중…</p></div></div>`;
    const { data, error } = await sb.rpc('mn_shared_page', { p_token: token }).maybeSingle();   // 링크를 아는 사람만: 표는 직접 못 읽는다
    if (error || !data) {
      container.innerHTML = `<div class="mn-root" style="max-width:640px;margin:48px auto;padding:0 16px"><div style="background:#fff;border:1px solid #e9ebef;border-radius:16px;padding:28px;text-align:center"><h2>공유된 페이지를 찾을 수 없습니다</h2><p class="mn-hint">공유가 꺼졌거나 잘못된 링크입니다.</p></div></div>`;
      return;
    }
    const blocksHtml = renderReadonlyAll(data.blocks || []);
    container.innerHTML = `
      <div class="mn-root" style="max-width:840px;margin:24px auto 60px;padding:0 16px">
        <div style="background:#fff;border:1px solid #e9ebef;border-radius:16px;padding:28px 32px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e9ebef">
            <span class="mn-hint">🔗 실시간 읽기 전용 공유 페이지</span>
            <span class="mn-hint">업데이트: ${esc((data.updated_at || '').slice(0, 16).replace('T', ' '))}</span>
          </div>
          <h1 style="margin:0 0 18px;font-size:26px;font-weight:800">${esc(data.icon)} ${esc(data.title)}</h1>
          <div class="mn-blocks">${blocksHtml}</div>
        </div>
      </div>`;
  }

  // ---------- 사진·파일 ----------
  // 저장소는 로그인한 본인만 읽는다. 블록에는 'mnfile:경로'만 적어 두고, 볼 때 몇 시간짜리 임시 주소를 받아 채운다.
  const FILE_PREFIX = 'mnfile:';
  const PANE_VER = '0102n4';   // pane.html 을 고치면 같이 올린다
  const SIGN_SEC = 6 * 3600;
  const signedUrls = {};                       // 경로 → { url, until }
  const filePath = u => String(u || '').startsWith(FILE_PREFIX) ? u.slice(FILE_PREFIX.length) : '';
  const signedOf = p => signedUrls[p] && signedUrls[p].until > Date.now() ? signedUrls[p].url : '';
  const withDownload = (u, name) => `${u}${u.includes('?') ? '&' : '?'}download=${encodeURIComponent(name || '')}`;
  function fileAttr(b, attr, dl) {
    const p = filePath(b.url);
    if (!p) return `${attr}="${esc(b.url)}"${dl ? ` download="${esc(b.name || '')}"` : ''}`;
    const u = signedOf(p);
    const mark = `data-mnf="${esc(p)}" data-mnfa="${attr}"${dl ? ` data-mnfdl="${esc(b.name || 'file')}"` : ''}`;
    return u ? `${mark} ${attr}="${esc(dl ? withDownload(u, b.name || 'file') : u)}"` : mark;
  }
  function fileCard(b, del) {
    const name = b.name || (b.type === 'image' ? '이미지' : '파일');
    if (b.type === 'image') {
      const size = b.w && b.h ? ` width="${+b.w}" height="${+b.h}"` : '';
      return `<div class="mn-card-box mn-img-box"><div class="mn-card-hd"><span>🖼️ ${esc(name)}</span><div><a class="mn-btn" ${fileAttr(b, 'href')} target="_blank" rel="noopener">크게 ↗</a> ${del}</div></div><img class="mn-img-view"${size} ${fileAttr(b, 'src')} alt="${esc(b.name || '')}"/></div>`;
    }
    const isPdf = b.type === 'pdf' && !/\.(?!pdf$)[a-z0-9]{2,5}$/i.test(b.name || '');
    return `<div class="mn-card-box"><div class="mn-card-hd"><span>${isPdf ? '📄' : '📎'} ${esc(name)}</span><div>${isPdf ? `<a class="mn-btn" ${fileAttr(b, 'href')} target="_blank" rel="noopener">새 탭 ↗</a> ` : ''}<a class="mn-btn" ${fileAttr(b, 'href', true)}>내려받기</a> ${del}</div></div>${isPdf ? (filePath(b.url) && window.MyPdf ? MyPdf.slot(filePath(b.url)) : `<iframe class="mn-pdf-frame" ${fileAttr(b, 'src')}></iframe>`) : ''}</div>`;
  }
  async function signOne(p, sb) {
    if (!signedOf(p) && sb) {
      const { data } = await sb.storage.from(STORAGE_BUCKET).createSignedUrl(p, SIGN_SEC);
      if (data?.signedUrl) signedUrls[p] = { url: data.signedUrl, until: Date.now() + (SIGN_SEC - 1800) * 1000 };
    }
    if (!signedOf(p)) throw new Error('파일 주소를 받지 못했습니다');
    return signedOf(p);
  }
  async function fillFiles(root, sb) {
    if (window.MyPdf) MyPdf.fill(root, p => signOne(p, sb));
    const els = [...root.querySelectorAll('[data-mnf]')].filter(el => !el.hasAttribute(el.dataset.mnfa));
    const need = [...new Set(els.map(el => el.dataset.mnf))].filter(p => !signedOf(p));
    if (need.length && sb) {
      const { data, error } = await sb.storage.from(STORAGE_BUCKET).createSignedUrls(need, SIGN_SEC);
      if (error) console.warn('파일 주소를 받지 못했습니다', error.message);
      (data || []).forEach(d => { if (d.signedUrl) signedUrls[d.path] = { url: d.signedUrl, until: Date.now() + (SIGN_SEC - 1800) * 1000 }; });
    }
    els.forEach(el => {
      const u = signedOf(el.dataset.mnf);
      if (u) el.setAttribute(el.dataset.mnfa, el.dataset.mnfdl ? withDownload(u, el.dataset.mnfdl) : u);
      else if (el.tagName === 'IMG') el.alt = '사진을 불러오지 못했습니다';
    });
  }
  // 큰 사진은 긴 쪽 1600px 로 줄여 저장 용량을 아낀다(작은 사진·움직이는 그림은 그대로)
  async function shrinkImage(file) {
    if (!/^image\/(png|jpe?g|webp|bmp)$/.test(file.type)) return { file };
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
      if (k === 1 && file.size < 200 * 1024) return { file, w, h };
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
      const out = await new Promise(r => cv.toBlob(r, 'image/webp', 0.82));
      return out && out.size < file.size ? { file: out, w, h, ext: out.type === 'image/webp' ? 'webp' : 'png' } : { file, w: bmp.width, h: bmp.height };
    } catch (e) { return { file }; }
  }

  // 번호 목록의 번호: 깊이마다 세고, 목록이 끊기면 다시 1부터
  function olNums(list) {
    const out = {}; let cnt = [], row;
    list.forEach(b => {
      const at = b.row ? b.row + ':' + b.col : '';
      if (at !== row) { cnt = []; row = at; }
      const d = b.ind || 0;
      if (b.type === 'ol') { cnt.length = Math.min(cnt.length, d + 1); cnt[d] = cnt[d] ? cnt[d] + 1 : (b.start || 1); out[b.id] = cnt[d]; }
      else if (b.type === 'li' || b.type === 'todo') cnt.length = Math.min(cnt.length, d);
      else cnt = [];
    });
    return out;
  }
  // 단 나누기: 이어진 블록 가운데 row 가 같은 것끼리 한 줄, 그 안에서 col 별로 나란히
  function withCols(list, one, colsHtml) {
    let out = '';
    for (let i = 0; i < list.length;) {
      const r = list[i].row;
      if (!r) { out += one(list[i++]); continue; }
      const run = [];
      while (i < list.length && list[i].row === r) run.push(list[i++]);
      const cols = [...new Set(run.map(b => b.col || 0))].sort((a, b) => a - b);
      out += cols.length < 2 ? run.map(one).join('') : colsHtml(cols.map(c => run.filter(b => (b.col || 0) === c).map(one).join('')));
    }
    return out;
  }
  const CALL_BG = { gray: '#f1f1ef', yellow: '#fbf3db', blue: '#e7f3f8', green: '#edf3ec', pink: '#f9eef3' };
  const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const ytId = u => (/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u || '') || [])[1] || '';
  const readUrl = u => { try { return decodeURI(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); } catch (e) { return u; } };
  function renderReadonlyAll(blocks) {
    const nums = olNums(blocks);
    return withCols(blocks, b => renderReadonlyBlock(b, nums[b.id]),
      cs => `<div style="display:flex;flex-wrap:wrap;gap:8px 28px">${cs.map(c => `<div style="flex:1 1 200px;min-width:0">${c}</div>`).join('')}</div>`);
  }
  function renderReadonlyBlock(b, num) {
    const pad = b.ind ? `margin-left:${b.ind * 24}px;` : '', inner = b.html !== undefined ? b.html : esc(b.text || '');
    if (b.type === 'li' || b.type === 'ol') return `<div class="mn-blk" style="display:flex;gap:8px;${pad}"><span style="flex:none;min-width:16px">${b.type === 'ol' ? (num || 1) + '.' : '•'}</span><div class="mn-blk-body" style="flex:1">${inner}</div></div>`;
    if (b.type === 'quote') return `<div style="border-left:3px solid #37352f;padding:3px 14px;margin:6px 0">${inner}</div>`;
    if (b.type === 'callout') return `<div style="display:flex;gap:10px;background:${CALL_BG[b.bg] || CALL_BG.gray};border-radius:6px;padding:12px 14px;margin:6px 0"><span>${esc(b.icon || '💡')}</span><div style="flex:1">${inner}</div></div>`;
    if (b.type === 'bookmark') return safeUrl(b.url) ? `<a href="${esc(b.url)}" target="_blank" rel="noopener" style="display:block;border:1px solid #dddfe4;border-radius:6px;padding:10px 14px;margin:6px 0;color:inherit;text-decoration:none"><b>${esc(b.title || readUrl(b.url))}</b><br><span style="font-size:12.5px;color:#787774">${esc(readUrl(b.url))}</span></a>` : '';
    if (b.type === 'divider') return `<hr style="border:0;border-top:1px solid #e9ebef;margin:10px 0"/>`;
    if (b.type === 'child_page') return `<div style="padding:8px 12px;border:1px solid #e9ebef;border-radius:10px;background:#f7f8f9">📄 ${esc(b.title || '하위 페이지')}</div>`;
    if (b.type === 'todo') return `<div class="mn-blk"><span>${b.checked ? '☑' : '☐'}</span><div class="mn-blk-body ${b.checked ? 'done' : ''}">${b.html || esc(b.text)}</div></div>`;
    if (b.type === 'toggle') return `<details open class="mn-toggle-box"><summary style="font-weight:600;cursor:pointer">${esc(b.title)}</summary><div class="mn-toggle-body">${esc(b.body)}</div></details>`;
    if (b.type === 'table') return `<div class="mn-card-box"><div class="mn-card-hd"><span>▦ ${esc(b.caption || '표')}</span></div><div style="overflow-x:auto">${MySheet.tableHtml(b)}</div></div>`;
    if (b.type === 'image' || b.type === 'pdf' || b.type === 'file') return fileCard(b, '');
    if (b.type === 'sheet') return MySheet.readonly(b);
    return `<div class="mn-blk"><div class="mn-blk-body ${['h1', 'h2', 'h3'].includes(b.type) ? b.type : ''} ${['h1', 'h2', 'h3'].includes(b.type) ? (b.style || '') : ''}">${b.html || esc(b.text)}</div></div>`;
  }

  function defaultSeedPatterns(userId) {
    return [
      { id: 1, user_id: userId, trigger: '/수동광고', label: '워드프레스 수동광고 스니펫', content: '<!-- 푸시 수동광고 -->\n[여기에 자주 쓰는 수동광고 코드나 문구를 패턴 관리에서 수정해 두세요]' },
      { id: 2, user_id: userId, trigger: '/강의틀', label: '강의 노트 기본 틀', content: '## 1. 핵심 요약\n- [ ] 강의 복습 및 적용할 점 1가지\n## 2. Q&A / 인사이트\n' }
    ];
  }

  // ---------- 메인 워크스페이스 마운트 ----------
  async function mount(container, sb, user, opts = {}) {
    const shareBaseUrl = opts.shareBaseUrl || (location.origin + location.pathname.replace(/pane\.html$/, ''));   // 옆 창에서도 큰 화면 주소로
    const state = {
      sb, user,
      useLocalFallback: false,
      pages: {},
      glossary: [],
      patterns: [],
      ideas: [],
      ideaView: 'board',
      books: [],
      bookMonth: new Date().toISOString().slice(0, 7),
      bookOpen: null,
      bookMsg: '',
      currentId: null,
      historyStack: [],
      expanded: {},
      sideOpen: window.innerWidth > 780,
      search: '',
      glQuery: '',
      glCat: '전체',
      shareMenuOpen: false,
      shareToast: '',
      saveLabel: '저장됨',
      dragPageId: null,
      dragBlkId: null,
      emojiMode: 'insert',
      selIds: [],
      selAnchor: null,
      histHold: false,
      saveTimer: null
    };

    // 나란히 보기: 옆 창(pane)은 큰 창의 자료(hub.state)를 그대로 같이 쓴다 → 한쪽에서 고치면 다른 쪽도 같은 자료
    const pane = !!opts.pane;
    const me = {};
    const hub = opts.hub || { state, subs: [], changed(id, src) { this.subs.slice().forEach(x => { if (x.me !== src) { try { x.fn(id); } catch (e) {} } }); } };
    if (pane) state.sideOpen = false;
    else window.__mnHub = hub;

    // DOM 뼈대 준비 (플로팅 툴바 & 이모지 모달은 body에 1회 부착)
    ensureGlobalOverlays();

    function setSaveStatus(txt) {
      state.saveLabel = txt;
      const el = container.querySelector('#mnSaveStatus');
      if (el) el.textContent = txt;
      if (opts.onStatus) opts.onStatus(txt);
    }

    async function loadSeedPages(userId) {
      try {
        const res = await fetch('./migrated_seed.json', { cache: 'no-store' });
        if (res.ok) {
          const j = await res.json();
          if (Array.isArray(j.pages) && j.pages.length) {
            return j.pages.map(p => ({ ...p, user_id: userId }));
          }
        }
      } catch (e) {}
      return defaultSeedPages(userId);
    }

    async function importPagesList(list) {
      if (!Array.isArray(list) || !list.length) return 0;
      const uidVal = user ? user.id : 'local';
      const normalized = list.map(p => ({ ...p, user_id: uidVal }));
      // 부모 → 자식 순서로 정렬 (Supabase FK 안전)
      const byId = Object.fromEntries(normalized.map(p => [p.id, p]));
      const depthOf = p => {
        let d = 0, cur = p, guard = 0;
        while (cur && cur.parent_id && byId[cur.parent_id] && guard < 12) { d++; cur = byId[cur.parent_id]; guard++; }
        return d;
      };
      normalized.sort((a, b) => depthOf(a) - depthOf(b));
      if (!state.useLocalFallback && sb && user) {
        for (let i = 0; i < normalized.length; i += 25) {
          const batch = normalized.slice(i, i + 25).map(p => ({
            id: p.id, user_id: user.id, parent_id: p.parent_id || null, title: p.title, icon: p.icon || '📄',
            page_type: p.page_type || 'page', is_fav: !!p.is_fav, sort_order: p.sort_order || 0,
            props: p.props || {}, blocks: p.blocks || [], is_shared: !!p.is_shared, share_token: p.share_token || null
          }));
          await sb.from('mn_pages').upsert(batch);
        }
      }
      normalized.forEach(p => { realLists(p); state.pages[p.id] = p; });
      if (state.useLocalFallback) saveLocal();
      return normalized.length;
    }

    // 데이터 로드 (Supabase 우선, 테이블 미생성 시 로컬스토리지 폴백)
    async function loadData() {
      if (pane) {
        const hs = hub.state;
        state.pages = hs.pages; state.glossary = hs.glossary; state.patterns = hs.patterns; state.ideas = hs.ideas; state.books = hs.books;
        state.useLocalFallback = hs.useLocalFallback;
        pickInitialPage();
        return;
      }
      if (sb && user) {
        let pgRows = [], pgErr = null;
        for (let from = 0; ; from += 1000) {
          const { data: part, error: e1 } = await sb.from('mn_pages').select('*').eq('user_id', user.id).order('sort_order', { ascending: true }).order('id', { ascending: true }).range(from, from + 999);
          if (e1) { pgErr = e1; pgRows = null; break; }
          pgRows = pgRows.concat(part || []);
          if (!part || part.length < 1000) break;
        }
        if (!pgErr && pgRows) {
          if (pgRows.length === 0) {
            const seed = await loadSeedPages(user.id);
            await importPagesList(seed);
          } else {
            pgRows.forEach(p => { realLists(p); state.pages[p.id] = p; });
          }
          const { data: glRows, error: glErr } = await sb.from('mn_glossary').select('*').eq('user_id', user.id).order('id', { ascending: false });
          if (!glErr && glRows) {
            if (glRows.length === 0) {
              const gSeed = defaultSeedGlossary(user.id).map(({ id, ...rest }) => rest);
              const { data: ins } = await sb.from('mn_glossary').insert(gSeed).select();
              state.glossary = ins || [];
            } else {
              state.glossary = glRows;
            }
          }
          const { data: patRows, error: patErr } = await sb.from('mn_patterns').select('*').eq('user_id', user.id).order('id', { ascending: true });
          if (!patErr && patRows) {
            if (patRows.length === 0) {
              const pSeed = defaultSeedPatterns(user.id).map(({ id, ...rest }) => rest);
              const { data: insP } = await sb.from('mn_patterns').insert(pSeed).select();
              state.patterns = insP || [];
            } else {
              state.patterns = patRows;
            }
          } else {
            state.patterns = defaultSeedPatterns(user.id);
          }
          // 기존 대시보드 아이디어(day_fields) · 독서(settings) 실시간 로드
          const [idRes, bkRes] = await Promise.all([
            sb.from('day_fields').select('value').eq('day', '2000-01-01').eq('key', 'ideas').maybeSingle(),
            sb.from('settings').select('value').eq('key', 'books').maybeSingle()
          ]);
          state.ideas = Array.isArray(idRes?.data?.value) ? idRes.data.value : [];
          state.books = Array.isArray(bkRes?.data?.value) ? bkRes.data.value : [{ id: 'situated', title: '시추에이티드', author: '앤절라 더크워스', start: '2026-12-18', end: '', color: '#3BD43B', img: '', memo: '', saw: '', felt: '', apply: '', total: '' }];
          state.useLocalFallback = false;
          setSaveStatus('● Supabase 연결됨');
          pickInitialPage();
          return;
        }
      }
      // 폴백: 로컬 저장소
      state.useLocalFallback = true;
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state.pages = parsed.pages || {};
        Object.values(state.pages).forEach(realLists);
        state.glossary = parsed.glossary || [];
        state.patterns = parsed.patterns || defaultSeedPatterns('local');
        state.ideas = parsed.ideas || [];
        state.books = parsed.books || [{ id: 'situated', title: '시추에이티드', author: '앤절라 더크워스', start: '2026-12-18', end: '', color: '#3BD43B', img: '', memo: '', saw: '', felt: '', apply: '', total: '' }];
      } else {
        const seed = await loadSeedPages('local');
        seed.forEach(p => { state.pages[p.id] = p; });
        state.glossary = defaultSeedGlossary('local');
        state.patterns = defaultSeedPatterns('local');
        state.ideas = [];
        state.books = [{ id: 'situated', title: '시추에이티드', author: '앤절라 더크워스', start: '2026-12-18', end: '', color: '#3BD43B', img: '', memo: '', saw: '', felt: '', apply: '', total: '' }];
        saveLocal();
      }
      setSaveStatus('● 로컬 모드 (SQL 적용 후 클라우드 동기화)');
      pickInitialPage();
    }

    // ---------- 보던 자리(페이지·스크롤) 기억 ----------
    let place = {}, placeReady = false, placeTimer = null;
    try { place = JSON.parse(localStorage.getItem(PLACE_KEY)) || {}; } catch (e) {}
    const placeSave = () => { clearTimeout(placeTimer); try { localStorage.setItem(PLACE_KEY, JSON.stringify(place)); } catch (e) {} };
    function placeNote() {   // 노트가 화면에 있을 때만 적는다(다른 탭의 스크롤이 섞이지 않게)
      if (pane || !placeReady || container.hidden) return;
      place = { id: state.currentId, y: Math.round(window.scrollY), side: container.querySelector('.mn-side')?.scrollTop || 0 };
      clearTimeout(placeTimer);
      placeTimer = setTimeout(placeSave, 300);
    }
    function resume() {   // 노트 탭으로 돌아왔을 때 보던 자리로
      if (container.hidden) return;
      if (state.currentId) { try { history.replaceState({ mnPageId: state.currentId }, '', '#mn=' + encodeURIComponent(state.currentId)); } catch (e) {} }
      const same = !pane && place.id === state.currentId;
      const side = container.querySelector('.mn-side');
      if (side) side.scrollTop = place.side || 0;
      window.scrollTo(0, same ? place.y || 0 : 0);
      placeReady = true;
    }
    document.addEventListener('scroll', placeNote, { passive: true, capture: true });   // capture: 사이드바 스크롤도 받는다
    window.addEventListener('pagehide', () => { placeNote(); placeSave(); });

    function pickInitialPage() {
      const hashId = location.hash.startsWith('#mn=') ? decodeURIComponent(location.hash.slice(4)) : null;
      if (pane && !(hashId && state.pages[hashId])) { state.currentId = null; return; }
      if (hashId && state.pages[hashId]) {
        state.currentId = hashId;
        if (!history.state) try { history.replaceState({ mnPageId: hashId }, '', location.hash); } catch (e) {}
      } else if (place.id && state.pages[place.id]) {
        state.currentId = place.id;
      } else {
        const first = Object.values(state.pages).find(p => p.id === 'p_adsense') || Object.values(state.pages)[0];
        state.currentId = first ? first.id : null;
      }
      if (state.currentId) expandAncestors(state.currentId);
    }

    function expandAncestors(id) {
      let cur = state.pages[id];
      while (cur && cur.parent_id && state.pages[cur.parent_id]) {
        state.expanded[cur.parent_id] = true;
        cur = state.pages[cur.parent_id];
      }
    }

    function saveLocal() {
      localStorage.setItem(LOCAL_KEY, JSON.stringify({ pages: state.pages, glossary: state.glossary, patterns: state.patterns, ideas: state.ideas, books: state.books }));
    }

    async function saveIdeasRemote() {
      setSaveStatus('저장 중…');
      if (state.useLocalFallback || !sb || !user) { saveLocal(); setTimeout(() => setSaveStatus('● 로컬 저장됨'), 200); return; }
      const { error } = await sb.from('day_fields').upsert({ user_id: user.id, day: '2000-01-01', key: 'ideas', value: state.ideas, updated_at: new Date().toISOString() }, { onConflict: 'user_id,day,key' });
      setSaveStatus(error ? '⚠ 저장 오류' : '● 자동 저장됨');
    }

    // ---------- 아이디어 보드: 카드 하나 = 하위 페이지 하나 ----------
    // 카드(분야·구분·기한·수익화·순서)는 state.ideas, 자세한 내용은 카드의 pageId 가 가리키는 보통 노트 페이지에 둔다.
    // 옆 창이 같은 배열을 쓰므로 state.ideas 는 새 배열로 바꾸지 않고 제자리에서 고친다.
    const IGROUPS = [['due', '기한 있음'], ['later', '나중에, 시간 날 때'], ['drop', '버림']];
    const ICATS = { '본업': '#F5CE3E', '애드센스': '#F8C3D3', '방문요양': '#8FCB7E', '소문내기': '#E94F8A', '': '#D5D5DB' };
    const icat = x => (x.cat in ICATS ? x.cat : '');
    const ideaGroup = x => (IGROUPS.some(g => g[0] === x.group) ? x.group : 'later');
    const ideaPage = x => (x.pageId && state.pages[x.pageId]) || null;
    const ideaOfPage = id => state.ideas.find(x => x.pageId === id);
    const ideaTitle = x => (ideaPage(x) ? ideaPage(x).title : String(x.title || '').replace(/^\d+\.\s*/, '')) || '제목 없음';
    function ideaGist(x) {   // 카드에 보일 한두 줄: 하위 페이지의 첫 글
      const p = ideaPage(x);
      if (!p) return x.now || x.money || '';
      const b = (p.blocks || []).find(k => ['text', 'li', 'ol', 'todo', 'quote', 'callout'].includes(k.type) && blockText(k).trim());
      return b ? blockText(b).trim() : '';
    }
    function ideasChanged() { saveIdeasRemote(); hub.changed('p_ideas', me); }
    function ideaBlocks(x) {   // 카드에 담아 둔 블록(draft)이 있으면 그대로, 없으면 옛 칸에 적혀 있던 글을 하위 페이지 블록으로
      if (Array.isArray(x.draft) && x.draft.length) return x.draft.map(b => ({ ...b, id: uid('b') }));
      const out = [], add = (type, html) => out.push({ id: uid('b'), type, html });
      [['지금 상황', x.now], ['나의 생각', x.me], ['가게 · 손님 · 단골', x.funnel], ['다음에 확인할 것', x.next], ['AI 종합 판단', x.verdict]].forEach(([h, v]) => {
        const lines = String(v || '').split('\n').map(s => s.trim()).filter(Boolean);
        if (!lines.length) return;
        add('h3', h);
        lines.forEach(s => add('text', esc(s)));
      });
      const ai = Array.isArray(x.ai) ? x.ai.filter(a => a && a.text) : [];
      if (ai.length) out.push({ id: uid('b'), type: 'toggle', title: 'AI 의견', body: ai.map(a => `${a.who || 'AI'}: ${a.text}`).join('\n'), open: false });
      if (!out.length) add('text', '');
      return out;
    }
    function openIdea(i) {   // 자세히 보기: 하위 페이지로 들어간다(처음 여는 카드는 그때 만든다)
      const x = state.ideas[i];
      if (!x) return;
      if (!ideaPage(x)) {
        const id = uid('p');
        state.pages[id] = {
          id, user_id: user ? user.id : 'local', parent_id: 'p_ideas', title: ideaTitle(x), icon: '💡', page_type: 'page',
          is_fav: false, sort_order: getChildren('p_ideas').length + 1, props: {}, blocks: ideaBlocks(x), is_shared: false, share_token: null
        };
        x.pageId = id;
        delete x.draft;
        scheduleSavePage(id);
        ideasChanged();
      }
      openPage(x.pageId);
    }
    function cardForPage(pid) {   // 보드 아래에 새로 생기거나 옮겨 온 페이지에도 카드를 붙인다
      if (ideaOfPage(pid)) return;
      state.ideas.unshift({ title: state.pages[pid].title, cat: '', group: 'later', due: '', money: '', pageId: pid });
      ideasChanged();
    }
    // 카드 끌어 옮기기(마우스는 카드 아무 데나, 손가락은 ⠿ 를 잡는다)
    function ideaDragStart(ev) {
      const card = ev.currentTarget.closest('.mn-icard');
      if (ev.button || (ev.pointerType === 'mouse' ? ev.target.closest('button') : !ev.target.closest('.mn-igrip'))) return;
      const sx = ev.clientX, sy = ev.clientY, box = card.getBoundingClientRect();
      let ghost = null, mx = sx, my = sy, raf = 0;
      const place = () => {
        ghost.style.transform = `translate(${mx - sx}px, ${my - sy}px) rotate(1.5deg)`;
        const el = document.elementFromPoint(mx, my);
        const over = el && el.closest('.mn-icard'), grid = el && el.closest('.mn-igrid');
        if (!grid || !container.contains(grid) || over === card) return;
        if (!over) { if (grid !== card.parentNode) grid.appendChild(card); return; }
        const r = over.getBoundingClientRect(), sib = [...grid.children];
        const after = grid === card.parentNode ? sib.indexOf(over) > sib.indexOf(card) : mx > r.left + r.width / 2;
        grid.insertBefore(card, after ? over.nextSibling : over);
      };
      const edge = () => {   // 화면 위아래 끝에 대고 있으면 따라 내려간다
        const d = my < 90 ? my - 90 : my > innerHeight - 70 ? my - innerHeight + 70 : 0;
        if (d) { window.scrollBy(0, d / 5); place(); }
        raf = requestAnimationFrame(edge);
      };
      const move = e => {
        if (e.pointerId !== ev.pointerId) return;
        mx = e.clientX; my = e.clientY;
        if (!ghost) {
          if (Math.hypot(mx - sx, my - sy) < 6) return;
          ghost = card.cloneNode(true);
          ghost.classList.add('mn-ighost');
          Object.assign(ghost.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' });
          container.querySelector('.mn-root').appendChild(ghost);
          card.classList.add('moving');
          document.body.classList.add('mn-idragging');
          raf = requestAnimationFrame(edge);
        }
        e.preventDefault();
        place();
      };
      const end = save => {
        ['pointermove', 'pointerup', 'pointercancel', 'keydown'].forEach((n, k) => window.removeEventListener(n, [move, up, cancel, key][k], true));
        cancelAnimationFrame(raf);
        if (!ghost) return;
        ghost.remove();
        document.body.classList.remove('mn-idragging');
        window.addEventListener('click', swallow, true);   // 놓는 순간의 누름으로 페이지가 열리지 않게
        setTimeout(() => window.removeEventListener('click', swallow, true), 0);
        if (save) {
          const old = state.ideas.slice(), next = [];
          container.querySelectorAll('.mn-igrid').forEach(g => g.querySelectorAll('.mn-icard').forEach(c => {
            const x = old[Number(c.dataset.icard)];
            if (x) next.push([x, g.dataset.g]);
          }));
          if (next.length === old.length && next.some(([x, g], i) => x !== old[i] || g !== ideaGroup(x))) {
            next.forEach(([x, g]) => { x.group = g; });
            state.ideas.splice(0, old.length, ...next.map(n => n[0]));
            ideasChanged();
          }
        }
        render();
      };
      const swallow = e => { e.stopPropagation(); e.preventDefault(); };
      const up = e => { if (e.pointerId === ev.pointerId) end(true); };
      const cancel = e => { if (e.pointerId === ev.pointerId) end(false); };
      const key = e => { if (e.key === 'Escape' && ghost) { e.preventDefault(); end(false); } };
      ['pointermove', 'pointerup', 'pointercancel', 'keydown'].forEach((n, k) => window.addEventListener(n, [move, up, cancel, key][k], true));
    }

    async function saveBooksRemote() {
      setSaveStatus('저장 중…');
      if (state.useLocalFallback || !sb || !user) { saveLocal(); setTimeout(() => setSaveStatus('● 로컬 저장됨'), 200); return; }
      const { error } = await sb.from('settings').upsert({ user_id: user.id, key: 'books', value: state.books, updated_at: new Date().toISOString() }, { onConflict: 'user_id,key' });
      setSaveStatus(error ? '⚠ 저장 오류' : '● 자동 저장됨');
    }

    async function savePattern(triggerRaw, label, content) {
      let trigger = (triggerRaw || '').trim();
      if (!trigger) return;
      if (!trigger.startsWith('/')) trigger = '/' + trigger;
      const existing = state.patterns.find(p => p.trigger === trigger);
      if (state.useLocalFallback) {
        if (existing) { existing.label = label; existing.content = content; }
        else state.patterns.push({ id: Date.now(), user_id: 'local', trigger, label, content });
        saveLocal();
      } else {
        const { data } = await sb.from('mn_patterns').upsert({ user_id: user.id, trigger, label, content }, { onConflict: 'user_id,trigger' }).select().single();
        if (data) {
          if (existing) Object.assign(existing, data);
          else state.patterns.push(data);
        }
      }
      renderPatternModalList();
      render();
    }

    async function deletePattern(id) {
      state.patterns = state.patterns.filter(p => p.id !== id);
      if (state.useLocalFallback) saveLocal();
      else await sb.from('mn_patterns').delete().eq('id', id).eq('user_id', user.id);
      renderPatternModalList();
      render();
    }

    // 여러 줄 글자 → 줄마다 블록 (## 제목, - [ ] 할 일, --- 구분선 인식)
    // **굵게** *기울임* ~~취소선~~ `코드` [글자](주소) → 서식 (글자는 먼저 esc 로 안전하게)
    function mdInline(t) {
      return esc(t)
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/\*\*(\S(?:.*?\S)?)\*\*/g, '<b>$1</b>')
        .replace(/~~(\S(?:.*?\S)?)~~/g, '<s>$1</s>')
        .replace(/(^|[\s(>])\*([^\s*](?:[^*]*[^\s*])?)\*(?=$|[\s).,!?<])/g, '$1<i>$2</i>');
    }
    function linesToBlocks(lines) {
      const out = [];
      const add = (type, html, extra = {}) => out.push({ id: uid('b'), type, html, ...extra });
      let steps = [];                                      // 목록 들여쓰기 폭(2칸·4칸 어느 쪽이든)
      const depthOf = sp => {
        const w = sp.replace(/\t/g, '    ').length;
        while (steps.length && steps[steps.length - 1] > w) steps.pop();
        if (!steps.length || steps[steps.length - 1] < w) steps.push(w);
        return Math.min(6, steps.length - 1);
      };
      const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      for (let i = 0; i < lines.length; i++) {
        const line = String(lines[i]).trimEnd();
        if (!line.trim()) continue;
        let m;
        if (!/^\s*([-*•]|\d+[.)])\s/.test(line)) steps = [];
        if (/^\s*```/.test(line)) {
          let end = i + 1;
          while (end < lines.length && !/^\s*```\s*$/.test(lines[end])) end++;
          if (end < lines.length) { add('text', `<code>${lines.slice(i + 1, end).map(esc).join('<br>')}</code>`); i = end; continue; }
        }
        if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|[\s:|-]*-[\s:|-]*\|\s*$/.test(lines[i + 1] || '')) {
          const headers = cells(line), rows = [];
          i += 2;
          while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { const r = cells(lines[i]); rows.push(headers.map((_, k) => r[k] || '')); i++; }
          i--;
          out.push({ id: uid('b'), type: 'table', caption: '표', headers, rows });
          continue;
        }
        if ((m = line.match(/^(#{1,6})\s+(.+)$/))) add('h' + Math.min(3, m[1].length), mdInline(m[2]));
        else if ((m = line.match(/^(\s*)(?:[-*]\s+)?\[([ xX]?)\]\s+(.*)$/))) { const d = depthOf(m[1]); add('todo', mdInline(m[3]), { checked: /x/i.test(m[2]), ...(d ? { ind: d } : {}) }); }
        else if ((m = line.match(/^\s*>\s?(.*)$/))) {
          const last = out[out.length - 1];
          if (last && last.type === 'quote' && /^\s*>/.test(lines[i - 1] || '')) last.html += '<br>' + mdInline(m[1]); else add('quote', mdInline(m[1]));
        }
        else if (/^\s*(-{3,}|\*{3,})$/.test(line)) out.push({ id: uid('b'), type: 'divider' });
        else if ((m = line.match(/^(\s*)([-*•]|\d+[.)])\s+(.+)$/))) {
          const d = depthOf(m[1]), num = parseInt(m[2], 10);
          const cont = out.length && out.slice().reverse().find(b => (b.ind || 0) <= d)?.type === 'ol';
          add(num >= 0 ? 'ol' : 'li', mdInline(m[3]), { ...(d ? { ind: d } : {}), ...(num > 1 && !cont ? { start: num } : {}) });
        } else add('text', mdInline(line));
      }
      return out;
    }

    function insertPatternIntoPage(pg, pat) {
      if (!pg || (pg.page_type !== 'page' && pg.page_type !== 'glossary') || !pat) return;
      pg.blocks = pg.blocks || [];
      pg.blocks.push(...linesToBlocks((pat.content || '').split(/\r?\n/)));
      scheduleSavePage(pg.id);
      render();
    }

    const OLD_LI = /^((?:&nbsp;|&emsp;|[\s\u00A0\u2003])*)•(?:&nbsp;|[\s\u00A0])+/;
    function realLists(p) {
      (p.blocks || []).forEach(b => {
        const m = b.type === 'text' && typeof b.html === 'string' && b.html.includes('•') && OLD_LI.exec(b.html);
        if (!m) return;
        const sp = m[1].replace(/&nbsp;/g, ' ').replace(/&emsp;|\u2003/g, '    ').length;
        b.type = 'li'; b.html = b.html.slice(m[0].length);
        if (sp >= 2) b.ind = Math.min(6, Math.ceil(sp / 4));
      });
    }
    // 단이 하나만 남으면 보통 줄로 되돌리고, 같은 줄 안에서는 단 순서대로 모아 둔다
    function tidyCols(pg) {
      const a = pg.blocks || [];
      if (!a.some(b => b.row)) return;
      const out = [];
      for (let i = 0; i < a.length;) {
        if (!a[i].row) { out.push(a[i++]); continue; }
        const r = a[i].row, run = [];
        while (i < a.length && a[i].row === r) run.push(a[i++]);
        const cols = [...new Set(run.map(b => b.col || 0))].sort((x, y) => x - y);
        if (cols.length < 2) run.forEach(b => { delete b.row; delete b.col; });
        else run.forEach(b => { b.col = cols.indexOf(b.col || 0); });
        out.push(...run.sort((x, y) => (x.col || 0) - (y.col || 0)));
      }
      pg.blocks = out;
    }
    const sameCol = (a, b) => (a.row || '') === (b.row || '') && (a.row ? (a.col || 0) === (b.col || 0) : true);
    const inCol = (ref, nb) => { delete nb.row; delete nb.col; if (ref && ref.row) { nb.row = ref.row; nb.col = ref.col || 0; } return nb; };
    // 끌어 온 블록을 다른 블록 오른쪽에 나란히
    function placeBeside(pg, fromId, toId) {
      const from = pg.blocks.find(b => b.id === fromId), to = pg.blocks.find(b => b.id === toId);
      if (!from || !to || from === to) return;
      if (to.row && new Set(pg.blocks.filter(b => b.row === to.row).map(b => b.col)).size >= 4) { setSaveStatus('단은 4개까지 됩니다'); return; }
      pg.blocks.splice(pg.blocks.indexOf(from), 1);
      if (!to.row) { to.row = uid('r'); to.col = 0; }
      const c = to.col || 0;
      pg.blocks.forEach(b => { if (b.row === to.row && b.col > c) b.col++; });
      from.row = to.row; from.col = c + 1;
      let at = pg.blocks.indexOf(to);
      while (pg.blocks[at + 1] && pg.blocks[at + 1].row === to.row && pg.blocks[at + 1].col === c) at++;
      pg.blocks.splice(at + 1, 0, from);
      scheduleSavePage(pg.id); render();
    }
    // '/' 명령·메뉴로 넣는 새 블록들
    function newBlocks(k) {
      if (k === 'cols2' || k === 'cols3') { const row = uid('r'); return Array.from({ length: k === 'cols3' ? 3 : 2 }, (_, i) => ({ id: uid('b'), type: 'text', html: '', row, col: i })); }
      if (k === 'link') return [{ id: uid('b'), type: 'bookmark', url: '', title: '' }];
      if (k === 'callout') return [{ id: uid('b'), type: 'callout', html: '', icon: '💡', bg: 'gray' }];
      return [{ id: uid('b'), type: k, html: '' }];
    }

    // ---------- 되돌리기(Ctrl+Z): 페이지별 블록 스냅샷 ----------
    const hist = {};
    function histOf(pageId) {
      const pg = state.pages[pageId];
      if (!pg) return null;
      if (!hist[pageId]) hist[pageId] = { undo: [], redo: [], last: JSON.stringify(pg.blocks || []), key: null, t: 0, t0: 0 };
      return hist[pageId];
    }
    // key = 같은 칸에 이어서 치는 글자는 한 묶음으로(1초 쉬거나 5초 넘으면 새 묶음)
    function recordHistory(pageId, key) {
      const h = histOf(pageId);
      if (!h || state.histHold) return;
      const now = JSON.stringify(state.pages[pageId].blocks || []);
      if (now === h.last) return;
      const t = Date.now();
      const merge = key && h.key === key && h.undo.length && t - h.t < 1000 && t - h.t0 < 5000;
      if (!merge) { h.undo.push(h.last); if (h.undo.length > 80) h.undo.shift(); h.t0 = t; }
      h.redo = []; h.last = now; h.key = key || null; h.t = t;
    }
    function focusBlock(id, scroll) {
      const el = container.querySelector(`[data-mn-bid="${window.CSS && CSS.escape ? CSS.escape(id) : id}"]`);
      if (!el) return false;
      el.focus();
      const r = document.createRange();
      r.selectNodeContents(el); r.collapse(false);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      if (scroll) el.scrollIntoView({ block: 'nearest' });
      return true;
    }
    const EDITABLE = ['text', 'h1', 'h2', 'h3', 'todo', 'li', 'ol', 'quote', 'callout'];
    const LISTS = ['li', 'ol', 'todo'];
    const noText = el => !el.textContent.replace(/\u00A0/g, ' ').trim();
    function startLastLine() {
      const pg = state.pages[state.currentId];
      if (!isEditablePage(pg)) return;
      pg.blocks = pg.blocks || [];
      const last = pg.blocks[pg.blocks.length - 1];
      if (last && last.type === 'text' && !last.row && !plainOf(last.html !== undefined ? last.html : last.text).trim() && focusBlock(last.id, true)) return;
      const nb = { id: uid('b'), type: 'text', html: '' };
      pg.blocks.push(nb);                       // 빈 줄은 글을 쓸 때 저장된다
      render();
      focusBlock(nb.id, true);
    }
    // 블록 안 n번째 글자 앞에 커서
    function caretAt(id, n) {
      if (!focusBlock(id, true)) return;
      const el = document.activeElement, w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const r = document.createRange();
      let node, left = n;
      r.setStart(el, 0);
      while ((node = w.nextNode())) {
        if (left <= node.length) { r.setStart(node, left); break; }
        left -= node.length;
      }
      r.collapse(true);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    function caretRange(el) {
      const s = window.getSelection();
      if (!s || !s.rangeCount) return null;
      const r = s.getRangeAt(0);
      return el.contains(r.startContainer) && el.contains(r.endContainer) ? r : null;
    }
    // 엔터 → 커서 자리에서 둘로 나눠 아래에 새 줄
    function splitBlock(el, bid) {
      const pg = state.pages[state.currentId];
      const i = pg.blocks.findIndex(b => b.id === bid), r = caretRange(el);
      if (i < 0 || !r) return;
      const blk = pg.blocks[i];
      if ((LISTS.includes(blk.type) || blk.type === 'quote' || blk.type === 'callout') && noText(el)) {
        if (blk.ind) blk.ind--;                                       // 빈 목록에서 엔터 → 한 단계 밖으로, 맨 밖이면 보통 줄로
        else { blk.type = 'text'; blk.html = ''; delete blk.checked; delete blk.start; }
        scheduleSavePage(pg.id); render(); focusBlock(blk.id, true);
        return;
      }
      if (blk.type === 'quote' || blk.type === 'callout') {            // 상자 안에서는 줄바꿈, 빈 줄에서 한 번 더 누르면 밖으로
        const rest = document.createRange();
        rest.selectNodeContents(el); rest.setStart(r.endContainer, r.endOffset);
        const ends = /(?:<br\s*\/?>\s*){2,}$/i;
        if (!rest.toString().trim() && ends.test(el.innerHTML)) {
          blk.html = el.innerHTML.replace(ends, '');
          const nb = inCol(blk, { id: uid('b'), type: 'text', html: '' });
          pg.blocks.splice(i + 1, 0, nb);
          scheduleSavePage(pg.id); render(); focusBlock(nb.id, true);
        } else document.execCommand('insertLineBreak');
        return;
      }
      r.deleteContents();
      const head0 = document.createRange();
      head0.selectNodeContents(el); head0.setEnd(r.startContainer, r.startOffset);
      if (!noText(el) && !head0.toString() && !head0.cloneContents().querySelector('br, img')) {   // 글이 있는 줄 맨 앞에서 엔터 → 그 줄은 그대로 두고 위에 빈 줄
        const up = inCol(blk, { id: uid('b'), type: LISTS.includes(blk.type) ? blk.type : 'text', html: '' });
        if (blk.ind) up.ind = blk.ind;
        if (up.type === 'todo') up.checked = false;
        blk.html = el.innerHTML;
        pg.blocks.splice(i, 0, up);
        scheduleSavePage(pg.id); render(); caretAt(blk.id, 0);
        return;
      }
      const tail = document.createRange();
      tail.selectNodeContents(el); tail.setStart(r.startContainer, r.startOffset);
      const box = document.createElement('div');
      box.appendChild(tail.extractContents());
      blk.html = noText(el) ? '' : el.innerHTML;
      const nb = inCol(blk, { id: uid('b'), type: LISTS.includes(blk.type) ? blk.type : 'text', html: noText(box) ? '' : box.innerHTML });
      if (blk.ind) nb.ind = blk.ind;
      if (nb.type === 'todo') nb.checked = false;
      pg.blocks.splice(i + 1, 0, nb);
      scheduleSavePage(pg.id);
      render();
      caretAt(nb.id, 0);
    }
    // 줄 맨 앞 백스페이스 → 제목·할 일은 본문으로, 본문은 윗줄에 붙이기. 처리했으면 true
    function joinPrev(el, bid) {
      const pg = state.pages[state.currentId];
      const i = pg.blocks.findIndex(b => b.id === bid), r = caretRange(el);
      if (i < 0 || !r || !r.collapsed) return false;
      const head = document.createRange();
      head.selectNodeContents(el); head.setEnd(r.startContainer, r.startOffset);
      if (head.toString() || head.cloneContents().querySelector('br, img')) return false;
      const blk = pg.blocks[i], prev = pg.blocks[i - 1];
      if (blk.type !== 'text') {
        blk.type = 'text'; blk.style = ''; delete blk.checked; delete blk.start;
        scheduleSavePage(pg.id); render(); caretAt(blk.id, 0);
        return true;
      }
      if (blk.ind) { blk.ind--; scheduleSavePage(pg.id); render(); caretAt(blk.id, 0); return true; }
      if (prev && !sameCol(prev, blk)) {                              // 단의 첫 줄: 비었으면 지우고, 글이 있으면 그대로 둔다
        if (noText(el) && (blk.row || pg.blocks[i + 1])) { pg.blocks.splice(i, 1); scheduleSavePage(pg.id); render(); focusBlock(prev.id, true); }
        return true;
      }
      if (!prev) return true;
      if (!EDITABLE.includes(prev.type)) {
        if (noText(el)) { pg.blocks.splice(i, 1); scheduleSavePage(pg.id); render(); }
        return true;
      }
      const pel = container.querySelector(`[data-mn-bid="${prev.id}"]`);
      const n = pel ? pel.textContent.length : 0;
      prev.html = (prev.html !== undefined ? prev.html : esc(prev.text || '')).replace(/<br\s*\/?>$/i, '') + (noText(el) ? '' : el.innerHTML);
      pg.blocks.splice(i, 1);
      scheduleSavePage(pg.id); render(); caretAt(prev.id, n);
      return true;
    }
    function indent(ids, d) {
      const pg = state.pages[state.currentId];
      let n = 0;
      pg.blocks.forEach(b => {
        if (!ids.includes(b.id) || !['text', ...LISTS].includes(b.type)) return;
        const v = Math.max(0, Math.min(6, (b.ind || 0) + d));
        if (v !== (b.ind || 0)) { if (v) b.ind = v; else delete b.ind; n++; }
      });
      return n;
    }
    function tabKey(e, el, bid) {
      if (e.key !== 'Tab' || e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      const r = caretRange(el), head = document.createRange();
      if (!r) return;
      head.selectNodeContents(el); head.setEnd(r.startContainer, r.startOffset);
      const n = head.toString().length;
      if (indent([bid], e.shiftKey ? -1 : 1)) { scheduleSavePage(state.currentId); render(); caretAt(bid, n); }
    }
    // '---' 만 있는 줄 → 구분선. 본문·목록·체크·인용 어디서든, 한 블록 안에서 줄바꿈한 줄에서도 된다.
    // 세 번째 '-' 를 치는 순간과 엔터에서 확인한다(폰 자판은 '--' 를 '—' 로 바꾸기도 한다)
    const DASH = /^(?:[-−－─–—]{3,}|[–—]-)$/;
    function dashLine(el, bid) {
      const pg = state.pages[state.currentId], i = pg.blocks.findIndex(b => b.id === bid), blk = pg.blocks[i], r = caretRange(el);
      if (!blk || blk.type === 'callout' || !r) return false;
      const head = document.createRange(), tail = document.createRange(), up = document.createElement('div'), down = document.createElement('div');
      head.selectNodeContents(el); head.setEnd(r.startContainer, r.startOffset); up.appendChild(head.cloneContents());
      const br = [...up.querySelectorAll('br')].pop(), line = document.createRange();
      line.selectNodeContents(up); if (br) line.setStartAfter(br);
      if (!DASH.test(line.toString().replace(/\u200B/g, '').trim())) return false;
      tail.selectNodeContents(el); tail.setStart(r.endContainer, r.endOffset); down.appendChild(tail.cloneContents());
      const nl = down.querySelector('br');                                // 선이 된 줄의 끝 줄바꿈 하나는 없앤다
      if (nl) { const a = document.createRange(); a.selectNodeContents(down); a.setEndBefore(nl); if (!a.toString().trim()) nl.remove(); }
      const rest = noText(down) ? '' : down.innerHTML, hr = inCol(blk, { id: uid('b'), type: 'divider' });
      let to = blk;
      if (br) {
        line.setStartBefore(br); line.deleteContents();
        blk.html = noText(up) ? '' : up.innerHTML;
        to = inCol(blk, { id: uid('b'), type: 'text', html: rest });
        pg.blocks.splice(i + 1, 0, hr, to);
      } else {
        blk.type = 'text'; blk.style = ''; blk.html = rest; delete blk.checked; delete blk.start; delete blk.ind;
        pg.blocks.splice(i, 0, hr);
      }
      scheduleSavePage(pg.id); render(); caretAt(to.id, 0);
      return true;
    }
    // 줄 맨 앞에서 '- ' '1. ' '> ' '[] ' '# ' 을 치면 그 모양으로 바뀐다
    function autoFormat(e, el, bid) {
      if (!e.isComposing && /^insert/.test(e.inputType || '') && dashLine(el, bid)) return true;
      if (e.isComposing || !/[ \u00A0]$/.test(e.data || '')) return false;
      const pg = state.pages[state.currentId], blk = pg.blocks.find(b => b.id === bid), r = caretRange(el);
      if (!blk || blk.type !== 'text' || !r) return false;
      const head = document.createRange();
      head.selectNodeContents(el); head.setEnd(r.startContainer, r.startOffset);
      const m = /^([-*•]|(\d{1,3})[.)]|>|\[ ?\]|#{1,3})[\s\u00A0]$/.exec(head.toString());
      if (!m) return false;
      head.deleteContents();
      const k = m[1];
      blk.type = m[2] ? 'ol' : k === '>' ? 'quote' : k[0] === '[' ? 'todo' : k[0] === '#' ? 'h' + k.length : 'li';
      if (m[2] > 1) blk.start = Number(m[2]);
      if (!LISTS.includes(blk.type)) delete blk.ind;
      if (blk.type === 'todo') blk.checked = false;
      blk.html = noText(el) ? '' : el.innerHTML;
      scheduleSavePage(pg.id); render(); caretAt(bid, 0);
      return true;
    }
    // 첫 줄에서 ↑, 마지막 줄에서 ↓ → 위아래 블록으로
    function arrowMove(e, el) {
      if (slash || e.defaultPrevented || e.isComposing || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      const up = e.key === 'ArrowUp', r = caretRange(el);
      if (!r || !r.collapsed) return;
      const c = r.getClientRects()[0], box = el.getBoundingClientRect();
      if (c && !noText(el) && (up ? c.top - box.top > c.height : box.bottom - c.bottom > c.height)) return;
      const all = [...container.querySelectorAll('[data-mn-bid]')], to = all[all.indexOf(el) + (up ? -1 : 1)];
      if (!to) return;
      e.preventDefault();
      const head = document.createRange();
      head.selectNodeContents(el); head.setEnd(r.startContainer, r.startOffset);
      caretAt(to.dataset.mnBid, Math.min(head.toString().length, to.textContent.length));
    }
    function undoRedo(dir) {
      const pg = state.pages[state.currentId];
      const h = pg && histOf(pg.id);
      if (!h) return;
      if (dir < 0) recordHistory(pg.id);
      const from = dir < 0 ? h.undo : h.redo, to = dir < 0 ? h.redo : h.undo;
      if (!from.length) { setSaveStatus(dir < 0 ? '되돌릴 것이 없습니다' : '다시 실행할 것이 없습니다'); return; }
      const snap = from.pop();
      to.push(h.last);
      const before = JSON.parse(h.last), after = JSON.parse(snap);
      pg.blocks = after; h.last = snap; h.key = null;
      state.selIds = [];
      scheduleSavePage(pg.id);
      render();
      let i = 0;
      while (i < after.length && i < before.length && JSON.stringify(after[i]) === JSON.stringify(before[i])) i++;
      const tgt = after[Math.min(i, after.length - 1)];
      if (tgt) focusBlock(tgt.id, true);
    }

    // ---------- 여러 블록 선택 ----------
    const isEditablePage = pg => !!pg && (pg.page_type === 'page' || pg.page_type === 'glossary');
    function applySel() {
      container.querySelectorAll('.mn-blk[data-blkrow]').forEach(r => r.classList.toggle('mn-sel', state.selIds.includes(r.dataset.blkrow)));
    }
    function clearSel() { if (state.selIds.length) { state.selIds = []; applySel(); } }
    function setSelRange(aId, bId) {
      const pg = state.pages[state.currentId];
      if (!pg || !pg.blocks) return;
      const ids = pg.blocks.map(b => b.id);
      let a = ids.indexOf(aId), b = ids.indexOf(bId);
      if (a < 0 || b < 0) return;
      if (a > b) [a, b] = [b, a];
      state.selIds = ids.slice(a, b + 1);
      applySel();
    }
    function rowAtY(y, x) {
      const rows = [...container.querySelectorAll('.mn-blocks .mn-blk[data-blkrow]')];
      for (const r of rows) {
        const c = r.closest('.mn-col')?.getBoundingClientRect();        // 단 안이면 마우스가 있는 단만
        if (c && c.bottom > y && (x < c.left - 26 || x > c.right)) continue;
        if (y < r.getBoundingClientRect().bottom) return r;
      }
      return rows[rows.length - 1] || null;
    }
    function plainOf(html) {
      const s = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '\n');
      return new DOMParser().parseFromString(s, 'text/html').body.textContent.replace(/\u00A0/g, ' ').replace(/\n+$/, '');
    }
    function blockText(b) {
      const body = () => plainOf(b.html !== undefined ? b.html : esc(b.text || ''));
      if (b.type === 'todo') return (b.checked ? '- [x] ' : '- [ ] ') + body();
      if (b.type === 'li') return '    '.repeat(b.ind || 0) + '- ' + body();
      if (b.type === 'ol') return '    '.repeat(b.ind || 0) + (b._n || b.start || 1) + '. ' + body();
      if (b.type === 'quote') return body().split('\n').map(x => '> ' + x).join('\n');
      if (b.type === 'bookmark') return `${b.title || ''} ${b.url || ''}`.trim();
      if (b.type === 'divider') return '---';
      if (b.type === 'sheet') return MySheet.text(b);
      if (b.type === 'toggle') return (b.title || '') + (b.body ? '\n' + b.body : '');
      if (b.type === 'table') return [(b.headers || []).join('\t'), ...(b.rows || []).map(r => r.join('\t'))].join('\n');
      if (b.type === 'image' || b.type === 'pdf' || b.type === 'file') return filePath(b.url) ? (b.name || '') : `${b.name || ''} ${b.url || ''}`.trim();
      return body();
    }
    function selectedBlocks() {
      const pg = state.pages[state.currentId];
      if (!isEditablePage(pg)) return [];
      return (pg.blocks || []).filter(b => state.selIds.includes(b.id) && b.type !== 'child_page');
    }
    function deleteSel() {
      const pg = state.pages[state.currentId];
      const gone = new Set(selectedBlocks().map(b => b.id));
      if (!gone.size) return;
      pg.blocks = pg.blocks.filter(b => !gone.has(b.id));
      state.selIds = [];
      scheduleSavePage(pg.id);
      render();
    }
    function copySel(e, cut) {
      if (!container.offsetParent || !state.selIds.length) return;
      const blocks = selectedBlocks();
      if (!blocks.length) return;
      const nums = olNums(blocks), text = blocks.map(b => blockText(b.type === 'ol' ? { ...b, _n: nums[b.id] } : b)).join('\n');
      const json = JSON.stringify(blocks);
      e.clipboardData.setData('text/plain', text);
      e.clipboardData.setData('text/html', `<div data-mn-blocks="${encodeURIComponent(json)}">${renderReadonlyAll(blocks)}</div>`);
      try { e.clipboardData.setData('application/x-mn-blocks', json); } catch (err) {}
      window.__mnClip = { text, json };
      e.preventDefault();
      setSaveStatus(`블록 ${blocks.length}개 ${cut ? '잘라냄' : '복사됨'}`);
      if (cut) deleteSel();
    }
    function pasteBlocks(e) {
      if (!container.offsetParent || e.defaultPrevented) return;
      const pg = state.pages[state.currentId];
      if (!isEditablePage(pg)) return;
      const t = e.target;
      if (!t || !t.closest) return;
      const atQuick = t.id === 'mnQuickIn', atTitle = t.id === 'mnTitleIn';   // 맨 아래 입력줄 · 제목 칸에서도 블록으로
      if (!atQuick && !atTitle && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
      const host = t.closest('[data-mn-bid]');
      if (!host && t.closest('[contenteditable="true"]')) return;            // 표 칸·토글 안은 그대로
      if (!host && t !== document.body && !container.contains(t)) return;
      const cd = e.clipboardData;
      if (!cd) return;
      if ([...(cd.items || [])].some(i => i.kind === 'file')) return;        // 사진은 기존 처리
      const text = (cd.getData('text/plain') || '').replace(/\r/g, '');
      let json = '';
      try { json = cd.getData('application/x-mn-blocks') || ''; } catch (err) {}
      if (!json) {
        const m = (cd.getData('text/html') || '').match(/data-mn-blocks="([^"]+)"/);
        if (m) { try { json = decodeURIComponent(m[1]); } catch (err) {} }
      }
      if (!json && window.__mnClip && window.__mnClip.text === text) json = window.__mnClip.json;
      let blocks = null;
      if (json) { try { blocks = JSON.parse(json); } catch (err) {} }
      if (!Array.isArray(blocks)) {
        if (host && safeUrl(text.trim()) && !/\s/.test(text.trim())) {         // 주소 하나 → 누를 수 있는 링크로
          e.preventDefault();
          const u = esc(text.trim()), sel = window.getSelection();
          const label = sel.isCollapsed ? u : esc(sel.toString());
          document.execCommand('insertHTML', false, `<a href="${u}" target="_blank" rel="noopener">${label}</a>${sel.isCollapsed ? '&nbsp;' : ''}`);
          const b = pg.blocks.find(x => x.id === host.dataset.mnBid);
          if (b && onlyLink(b)) { render(); focusBlock(b.id); }                  // '카드로' 단추가 보이게
          return;
        }
        const lines = text.split('\n');
        const oneMd = /^(#{1,6}\s+\S|- \[[ xX]?\]\s+\S|-{3,}$)/.test(text.trim()) && (atQuick ? !t.value.trim() : !!host && !host.textContent.trim());
        if (lines.filter(l => l.trim()).length < 2 && !oneMd) return;        // 한 줄은 평소처럼 글자로
        blocks = linesToBlocks(lines);
      }
      blocks = blocks.filter(b => b && b.type && b.type !== 'child_page').map(b => ({ ...JSON.parse(JSON.stringify(b)), id: uid('b') }));
      if (!blocks.length) return;
      e.preventDefault();
      pg.blocks = pg.blocks || [];
      const ref = host && !state.selIds.length ? pg.blocks.find(b => b.id === host.dataset.mnBid) : null, rows = {};
      blocks.forEach(b => { if (ref && ref.row) inCol(ref, b); else if (b.row) b.row = rows[b.row] = rows[b.row] || uid('r'); });
      let idx = atTitle ? 0 : pg.blocks.length;
      if (atQuick || atTitle) { /* 입력줄은 맨 아래, 제목은 맨 위 */ }
      else if (state.selIds.length) {
        const last = Math.max(...state.selIds.map(id => pg.blocks.findIndex(b => b.id === id)));
        if (last >= 0) idx = last + 1;
      } else if (host) {
        const i = pg.blocks.findIndex(b => b.id === host.dataset.mnBid);
        if (i >= 0) {
          if (pg.blocks[i].type === 'text' && !host.textContent.replace(/\u00A0/g, ' ').trim()) { pg.blocks.splice(i, 1); idx = i; }
          else idx = i + 1;
        }
      }
      pg.blocks.splice(idx, 0, ...blocks);
      state.selIds = blocks.map(b => b.id);
      state.selAnchor = blocks[0].id;
      scheduleSavePage(pg.id);
      render();
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      const lastRow = container.querySelector(`.mn-blk[data-blkrow="${blocks[blocks.length - 1].id}"]`);
      if (lastRow) lastRow.scrollIntoView({ block: 'nearest' });
    }

    let selDrag = null;
    document.addEventListener('mousedown', e => {
      if (!container.offsetParent || e.button !== 0 || !e.target.closest) return;
      if (e.target.closest('#mnSlashPop, #mnFmtBar')) return;
      const row = container.contains(e.target) ? e.target.closest('.mn-blocks .mn-blk[data-blkrow]') : null;
      const anchor = state.selIds.length ? state.selAnchor : document.activeElement?.dataset?.mnBid;
      if (e.shiftKey && row && anchor && anchor !== row.dataset.blkrow) {
        e.preventDefault();
        setSelRange(anchor, row.dataset.blkrow);
        state.selAnchor = anchor;
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
        window.getSelection().removeAllRanges();
        return;
      }
      clearSel();
      if (!row || e.target.closest('.mn-handle, button, input, a, iframe, td, th, [data-mn-tgb], .mn-db, .mn-pdfv')) return;
      selDrag = { startId: row.dataset.blkrow, active: false };
    });
    document.addEventListener('mousemove', e => {
      if (!selDrag) return;
      if (!(e.buttons & 1)) { container.classList.remove('mn-selecting'); selDrag = null; return; }
      const r = rowAtY(e.clientY, e.clientX);
      if (!r) return;
      if (!selDrag.active) {
        if (r.dataset.blkrow === selDrag.startId) return;
        selDrag.active = true;
        slashClose();
        container.classList.add('mn-selecting');
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      }
      e.preventDefault();
      window.getSelection().removeAllRanges();
      setSelRange(selDrag.startId, r.dataset.blkrow);
      if (e.clientY < 50) window.scrollBy(0, -18);
      else if (e.clientY > window.innerHeight - 50) window.scrollBy(0, 18);
    });
    // 글을 못 쓰는 블록(하위 페이지·이미지·파일·구분선 등)은 누르면 골라진다 → 엔터로 아래에 빈 줄, Delete 로 지우기
    function selectOne(id) {
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      window.getSelection().removeAllRanges();
      state.selIds = [id];
      state.selAnchor = id;
      applySel();
    }
    document.addEventListener('mouseup', () => {
      if (selDrag && selDrag.active) { state.selAnchor = selDrag.startId; container.classList.remove('mn-selecting'); }
      else if (selDrag) {
        const b = (state.pages[state.currentId]?.blocks || []).find(x => x.id === selDrag.startId);
        if (b && !EDITABLE.includes(b.type) && window.getSelection().isCollapsed) selectOne(b.id);
      }
      selDrag = null;
    });
    container.addEventListener('click', e => {
      const h = e.target.closest && e.target.closest('.mn-handle[data-dragblk]');
      if (h && !e.shiftKey) selectOne(h.dataset.dragblk);
    });
    function blankAfterSel() {
      const pg = state.pages[state.currentId];
      const at = Math.max(...state.selIds.map(id => pg.blocks.findIndex(b => b.id === id)));
      if (at < 0) return;
      const nb = inCol(pg.blocks[at], { id: uid('b'), type: 'text', html: '' });
      pg.blocks.splice(at + 1, 0, nb);
      state.selIds = [];
      scheduleSavePage(pg.id);
      render();
      focusBlock(nb.id, true);
    }
    // 블록을 끌어 옮길 때 화면 위·아래 끝에 가면 저절로 스크롤된다(끝에 가까울수록 빠르게)
    const EDGE = 110;
    let dragY = 0, dragAt = 0, dragRaf = 0;
    function dragScroll() {
      dragRaf = 0;
      if (!state.dragBlkId || Date.now() - dragAt > 600) return;
      const top = container.querySelector('.mn-crumbs')?.getBoundingClientRect().bottom || 0, lo = Math.max(0, top) + EDGE, hi = window.innerHeight - EDGE;
      const d = dragY < lo ? dragY - lo : dragY > hi ? dragY - hi : 0;
      if (d) window.scrollBy({ top: Math.sign(d) * Math.ceil(Math.min(1, Math.abs(d) / EDGE) * 20), behavior: 'instant' });
      dragRaf = requestAnimationFrame(dragScroll);
    }
    document.addEventListener('dragover', e => {
      if (!state.dragBlkId) return;
      dragY = e.clientY; dragAt = Date.now();
      if (!dragRaf) dragRaf = requestAnimationFrame(dragScroll);
    }, true);
    document.addEventListener('copy', e => copySel(e, false));
    document.addEventListener('cut', e => copySel(e, true));
    document.addEventListener('paste', pasteBlocks);
    // 캡처 단계에서 먼저 받아, 바깥(시간표) 되돌리기와 겹치지 않게 한다
    document.addEventListener('keydown', e => {
      if (!container.offsetParent) return;
      const t = e.target || {};
      const inField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
      const pg = state.pages[state.currentId];
      const mod = e.ctrlKey || e.metaKey;
      const k = (e.key || '').toLowerCase();
      if (mod && !e.altKey && (k === 'z' || k === 'y') && isEditablePage(pg) && !inField && !e.isComposing) {
        if (t !== document.body && !container.contains(t)) return;
        e.preventDefault(); e.stopPropagation();
        slashClose();
        undoRedo(k === 'y' || e.shiftKey ? 1 : -1);
        return;
      }
      if (state.selIds.length && !inField && !t.isContentEditable) {
        if (e.key === 'Escape') clearSel();
        else if (e.key === 'Enter' && !mod && !e.isComposing && isEditablePage(pg)) { e.preventDefault(); e.stopPropagation(); blankAfterSel(); }
        else if (e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); if (indent(state.selIds, e.shiftKey ? -1 : 1)) { scheduleSavePage(state.currentId); render(); } }
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); deleteSel(); }
      }
    }, true);

    // ---------- 어디서나 '/' 명령 목록 ----------
    const SLASH_ITEMS = [
      { k: 'page', label: '📄 하위 페이지 넣기', cmd: '/페이지', keys: '/페이지 /page' },
      { k: 'text', label: '본문', cmd: '/본문', keys: '/본문 /text /글' },
      { k: 'h1', label: 'H1 큰 제목', cmd: '/h1', keys: '/h1 /큰제목 /제목1' },
      { k: 'h2', label: 'H2 소제목', cmd: '/h2', keys: '/h2 /제목 /소제목 /제목2' },
      { k: 'h3', label: 'H3 작은 제목', cmd: '/h3', keys: '/h3 /작은제목 /제목3' },
      { k: 'todo', label: '☑ 체크리스트', cmd: '[] 띄우기', keys: '/체크 /체크리스트 /할일 /todo /check' },
      { k: 'divider', label: '― 구분선', cmd: '---', keys: '/구분선 /선 /줄 /divider /hr' },
      { k: 'li', label: '• 글머리 목록', cmd: '- 띄우기', keys: '/목록 /글머리 /list /bullet' },
      { k: 'ol', label: '1. 번호 목록', cmd: '1. 띄우기', keys: '/번호 /숫자 /number' },
      { k: 'quote', label: '❝ 인용', cmd: '> 띄우기', keys: '/인용 /quote' },
      { k: 'callout', label: '💡 콜아웃 (색 상자)', cmd: '/콜아웃', keys: '/콜아웃 /callout /상자 /강조' },
      { k: 'cols2', label: '◫ 단 나누기 2개', cmd: '/2단', keys: '/2단 /단 /나란히 /columns' },
      { k: 'cols3', label: '▥ 단 나누기 3개', cmd: '/3단', keys: '/3단 /columns3' },
      { k: 'link', label: '🔗 링크 카드', cmd: '/링크', keys: '/링크 /북마크 /link /bookmark' },
      { k: 'toggle', label: '▶ 토글 (접기/펼치기)', cmd: '/토글', keys: '/토글 /toggle' },
      { k: 'table', label: '▦ 표 추가', cmd: '/표', keys: '/표 /table' },
      { k: 'sheet', label: '▤ 시트 (구글시트처럼)', cmd: '/시트', keys: '/시트 /sheet /용어' },
      { k: 'db', label: '🗂️ 데이터베이스 (표·보드·캘린더)', cmd: '/db', keys: '/db /데이터베이스 /디비 /보드 /캘린더 /갤러리 /타임라인 /database' }
    ];
    let slash = null;
    function slashCtx(el) {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || !sel.isCollapsed) return null;
      const node = sel.anchorNode;
      if (!node || node.nodeType !== 3 || !el.contains(node)) return null;
      const before = node.textContent.slice(0, sel.anchorOffset);
      const m = before.match(/(^|[\s\u00A0])\/([^\s\u00A0\/]{0,14})$/);
      if (!m) return null;
      return { node, start: before.length - m[2].length - 1, end: sel.anchorOffset, q: m[2] };
    }
    function slashClose() {
      slash = null;
      const pop = document.getElementById('mnSlashPop');
      if (pop) pop.hidden = true;
    }
    function slashDraw() {
      const pop = document.getElementById('mnSlashPop');
      if (!pop || !slash) return;
      pop.innerHTML = slash.items.map((it, i) => `<button class="mn-slash-item ${i === slash.idx ? 'on' : ''}" data-si="${i}"><span>${esc(it.label)}</span><span class="cmd">${esc(it.cmd)}</span></button>`).join('');
      pop.hidden = false;
      slashPlace();
      pop.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    }
    function slashPlace() {
      const pop = document.getElementById('mnSlashPop');
      if (!pop || !slash || pop.hidden) return;
      const sel = window.getSelection();
      let rect = sel.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : null;
      if (!rect || (!rect.width && !rect.height)) rect = (sel.rangeCount && sel.getRangeAt(0).getClientRects()[0]) || slash.el.getBoundingClientRect();
      const w = pop.offsetWidth, hgt = pop.offsetHeight;
      let top = rect.bottom + 6;
      if (top + hgt > window.innerHeight - 8) top = Math.max(8, rect.top - hgt - 6);
      pop.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, rect.left)) + 'px';
      pop.style.top = top + 'px';
    }
    function slashUpdate(el, bid) {
      const ctx = slashCtx(el);
      if (!ctx) return slashClose();
      const qv = ctx.q.toLowerCase();
      const all = SLASH_ITEMS.concat(state.patterns.map(p => ({ k: 'pat', pat: p, label: `${p.trigger} ${p.label || ''}`.trim(), cmd: '패턴', keys: p.trigger })));
      const items = all.filter(i => !qv || i.keys.toLowerCase().split(' ').some(w => w.replace(/^\//, '').startsWith(qv)) || i.label.toLowerCase().includes(qv));
      if (!items.length) return slashClose();
      slash = { el, bid, items, idx: 0 };
      slashDraw();
    }
    function slashKey(e) {
      if (!slash || e.isComposing) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        slash.idx = (slash.idx + (e.key === 'ArrowDown' ? 1 : -1) + slash.items.length) % slash.items.length;
        slashDraw();
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        slashPick(slash.idx);
      } else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        slashClose();
      }
    }
    function slashPick(i) {
      const s = slash;
      slashClose();
      const pg = state.pages[state.currentId];
      if (!s || !isEditablePage(pg)) return;
      const it = s.items[i];
      const idx = pg.blocks.findIndex(b => b.id === s.bid);
      if (!it || idx < 0) return;
      const blk = pg.blocks[idx];
      const ctx = slashCtx(s.el);
      if (ctx) {
        const sp = ctx.start > 0 && /[\s\u00A0]/.test(ctx.node.textContent[ctx.start - 1]) ? 1 : 0;   // '/' 앞에 띄운 칸도 같이 지운다
        ctx.node.deleteData(ctx.start - sp, ctx.end - ctx.start + sp);
      }
      const empty = !s.el.textContent.replace(/\u00A0/g, ' ').trim();
      blk.html = empty ? '' : s.el.innerHTML;
      // 빈 본문 줄이면 그 자리를 바꾸고, 글이 있으면 바로 아래에 넣는다
      const put = arr0 => { const arr = arr0.some(b => b.row) ? arr0 : arr0.map(b => inCol(blk, b)); if (empty && blk.type === 'text') pg.blocks.splice(idx, 1, ...arr); else pg.blocks.splice(idx + 1, 0, ...arr); };
      let focusId = null;
      if (EDITABLE.includes(it.k)) {
        if (empty) {
          blk.type = it.k;
          if (!LISTS.includes(it.k)) delete blk.ind;
          if (it.k === 'callout') { blk.icon = blk.icon || '💡'; blk.bg = blk.bg || 'gray'; }
          if (it.k === 'todo') blk.checked = false; else delete blk.checked;
          if (!['h1', 'h2', 'h3'].includes(it.k)) blk.style = '';
          focusId = blk.id;
        } else {
          const nb = inCol(blk, newBlocks(it.k)[0]);
          if (it.k === 'todo') nb.checked = false;
          pg.blocks.splice(idx + 1, 0, nb);
          focusId = nb.id;
        }
      } else if (it.k === 'toggle') put([{ id: uid('b'), type: 'toggle', open: true, title: '새 토글', body: '내용 입력' }]);
      else if (it.k === 'table') put([{ id: uid('b'), type: 'table', caption: '표', headers: ['항목', '내용', '비고'], rows: [['', '', '']] }]);
      else if (it.k === 'cols2' || it.k === 'cols3') {
        if (blk.row) { setSaveStatus('단 안에는 단을 또 넣을 수 없습니다'); render(); focusBlock(blk.id); return; }
        const arr = newBlocks(it.k);
        put(arr); focusId = arr[0].id;
      } else if (it.k === 'link') { const arr = newBlocks('link'); put(arr); setTimeout(() => container.querySelector(`[data-bmurl="${arr[0].id}"]`)?.focus(), 0); }
      else if (it.k === 'sheet') put([MySheet.create(uid('b'))]);
      else if (it.k === 'divider') {   // 선 아래 줄에서 바로 이어 쓴다
        const hr = inCol(blk, { id: uid('b'), type: 'divider' });
        if (empty && blk.type === 'text') { pg.blocks.splice(idx, 0, hr); focusId = blk.id; }
        else { const nb = inCol(blk, newBlocks('text')[0]); pg.blocks.splice(idx + 1, 0, hr, nb); focusId = nb.id; }
      }
      else if (it.k === 'pat') put(linesToBlocks((it.pat.content || '').split(/\r?\n/)));
      else if (it.k === 'page' || it.k === 'db') {
        state.histHold = true;
        const n0 = pg.blocks.length;
        if (it.k === 'db') createPage(pg.id, '새 데이터베이스', 'database'); else createPage(pg.id, '새 하위 페이지');
        state.histHold = false;
        if (pg.blocks.length === n0 + 1) put([{ ...pg.blocks.pop(), ...(it.k === 'db' ? { inline: 1 } : {}) }]);
      }
      scheduleSavePage(pg.id);
      render();
      if (focusId) focusBlock(focusId, true);
    }

    function moveBlockOrder(pg, fromId, toId, placeAfter) {
      if (!pg || !pg.blocks || !fromId || !toId || fromId === toId) return;
      const fromIdx = pg.blocks.findIndex(b => b.id === fromId);
      const toIdx = pg.blocks.findIndex(b => b.id === toId);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = pg.blocks.splice(fromIdx, 1);
      inCol(pg.blocks.find(b => b.id === toId), moved);
      let insertIdx = pg.blocks.findIndex(b => b.id === toId);
      if (placeAfter) insertIdx += 1;
      pg.blocks.splice(insertIdx, 0, moved);
      scheduleSavePage(pg.id);
      render();
    }

    function scheduleSavePage(pageId, opt = {}) {
      const pg = state.pages[pageId];
      if (!pg) return;
      tidyCols(pg);
      recordHistory(pageId, opt.key);
      pg.updated_at = new Date().toISOString();
      hub.changed(pageId, me);
      setSaveStatus('저장 중…');
      if (state.useLocalFallback) {
        saveLocal();
        setTimeout(() => setSaveStatus('● 로컬 저장됨'), 250);
        return;
      }
      // 페이지마다 따로 기다린다(다른 페이지 저장이 앞 저장을 지우지 않게)
      state.saveTimers = state.saveTimers || {};
      clearTimeout(state.saveTimers[pageId]);
      state.saveTimers[pageId] = setTimeout(async () => {
        const { error } = await sb.from('mn_pages').upsert({
          id: pg.id, user_id: user.id, parent_id: pg.parent_id, title: pg.title, icon: pg.icon,
          page_type: pg.page_type, is_fav: pg.is_fav, sort_order: pg.sort_order || 0,
          props: pg.props || {}, blocks: pg.blocks || [],
          is_shared: !!pg.is_shared, share_token: pg.share_token || null
        });
        setSaveStatus(error ? '⚠ 저장 오류' : '● 자동 저장됨');
      }, 450);
    }

    async function deletePageRemote(pageId) {
      hub.changed(pageId, me);
      if (state.useLocalFallback) { saveLocal(); return; }
      await sb.from('mn_pages').delete().eq('id', pageId).eq('user_id', user.id);
    }

    function getChildren(parentId) {
      return Object.values(state.pages)
        .filter(p => (p.parent_id || null) === (parentId || null))
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0) || (a.title || '').localeCompare(b.title || ''));
    }

    function getBreadcrumb(id) {
      const arr = [];
      let cur = state.pages[id];
      const guard = new Set();
      while (cur && !guard.has(cur.id)) {
        guard.add(cur.id);
        arr.unshift(cur);
        cur = cur.parent_id ? state.pages[cur.parent_id] : null;
      }
      return arr;
    }

    function openPage(id, { skipHistory = false } = {}) {
      if (!state.pages[id]) return;
      if (!skipHistory && state.currentId && state.currentId !== id) {
        state.historyStack.push(state.currentId);
        try { history[pane ? 'replaceState' : 'pushState']({ mnPageId: id }, '', '#mn=' + encodeURIComponent(id)); } catch (e) {}
      }
      state.currentId = id;
      state.selIds = [];
      state.shareMenuOpen = false;
      state.shareToast = '';
      if (window.innerWidth <= 780) state.sideOpen = false;
      expandAncestors(id);
      render();
    }

    function goBack() {
      const cur = state.pages[state.currentId];
      if (cur && cur.parent_id && state.pages[cur.parent_id]) {
        openPage(cur.parent_id, { skipHistory: true });
        return;
      }
      while (state.historyStack.length) {
        const prev = state.historyStack.pop();
        if (state.pages[prev]) { openPage(prev, { skipHistory: true }); return; }
      }
    }

    window.addEventListener('popstate', e => {
      // 복사해 둔 위치 주소를 같은 창에 붙여 넣은 때(뒤로 가기는 기록에 mnPageId 가 있다)
      const linked = !e.state && location.hash.startsWith('#mn=') ? decodeURIComponent(location.hash.slice(4)) : '';
      if (linked && state.pages[linked]) {
        try { history.replaceState({ mnPageId: linked, linked: 1 }, '', location.hash); } catch (err) {}
        openPage(linked, { skipHistory: true });
        return;
      }
      // 복기 같은 다른 탭으로 옮길 때도 불린다 — 그때 상위 페이지로 바뀌면 보던 자리를 잃는다
      if (container.hidden || !/^#(mn=|note)/.test(location.hash)) return;
      const cur = state.pages[state.currentId];
      if (cur && cur.parent_id && state.pages[cur.parent_id]) {
        openPage(cur.parent_id, { skipHistory: true });
      } else if (e.state?.mnPageId && state.pages[e.state.mnPageId]) {
        openPage(e.state.mnPageId, { skipHistory: true });
      }
    });

    function createPage(parentId, title = '새 페이지', pageType = 'page', rowProps = null) {
      const id = uid('p');
      const parent = parentId ? state.pages[parentId] : null;
      const isDbChild = parent && parent.page_type === 'database';
      const pg = {
        id, user_id: user ? user.id : 'local', parent_id: parentId || null,
        title, icon: pageType === 'database' ? '🗂️' : parentId === 'p_workdb' ? '🎤' : '📄', page_type: pageType,
        is_fav: false, sort_order: getChildren(parentId).length + 1,
        props: pageType === 'database' ? db.defaults() : (isDbChild && rowProps) || {},
        blocks: pageType === 'database' ? [] : [{ id: uid('b'), type: 'text', html: '' }],
        is_shared: false, share_token: null
      };
      state.pages[id] = pg;
      scheduleSavePage(id);
      if (parent && (parent.page_type === 'page' || parent.page_type === 'glossary')) {
        parent.blocks = parent.blocks || [];
        parent.blocks.push({ id: uid('b'), type: 'child_page', targetId: id });
        scheduleSavePage(parent.id);
      }
      if (parent && parent.page_type === 'ideas') cardForPage(id);
      if (parentId) state.expanded[parentId] = true;
      render();
      return id;
    }

    function isDescendant(possibleChild, ancestorId) {
      let cur = state.pages[possibleChild];
      const guard = new Set();
      while (cur && !guard.has(cur.id)) {
        guard.add(cur.id);
        if (cur.id === ancestorId) return true;
        cur = cur.parent_id ? state.pages[cur.parent_id] : null;
      }
      return false;
    }

    function movePageInto(sourceId, targetParentId) {
      if (!sourceId || !state.pages[sourceId] || sourceId === targetParentId) return;
      if (targetParentId && isDescendant(targetParentId, sourceId)) return;
      const src = state.pages[sourceId];
      const oldParent = src.parent_id ? state.pages[src.parent_id] : null;
      if (oldParent && oldParent.blocks) {
        oldParent.blocks = oldParent.blocks.filter(b => !(b.type === 'child_page' && b.targetId === sourceId));
        scheduleSavePage(oldParent.id);
      }
      src.parent_id = targetParentId || null;
      if (targetParentId && state.pages[targetParentId]) {
        const np = state.pages[targetParentId];
        if (np.page_type === 'page') {
          np.blocks = np.blocks || [];
          if (!np.blocks.some(b => b.type === 'child_page' && b.targetId === sourceId)) {
            np.blocks.push({ id: uid('b'), type: 'child_page', targetId: sourceId });
          }
          scheduleSavePage(np.id);
        }
        if (np.page_type === 'ideas') cardForPage(sourceId);
        state.expanded[targetParentId] = true;
      }
      scheduleSavePage(sourceId);
      render();
    }

    // 파일(PDF·이미지) 업로드 → Supabase Storage 또는 ObjectURL 폴백
    async function uploadFiles(files, at) {
      const pg = state.pages[state.currentId];
      if (!files || !files.length || !pg || (pg.page_type !== 'page' && pg.page_type !== 'glossary')) return;
      pg.blocks = pg.blocks || [];
      setSaveStatus('파일 업로드 중…');
      const failed = [];
      for (const file of [...files]) {
        const img = file.type.startsWith('image/');
        const small = img ? await shrinkImage(file) : { file };
        let fileUrl = '';
        if (!state.useLocalFallback && sb && user) {
          let safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          if (small.ext) safeName = safeName.replace(/\.[^.]*$/, '') + '.' + small.ext;
          const path = `${user.id}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${safeName}`;
          const { error } = await sb.storage.from(STORAGE_BUCKET).upload(path, small.file, { upsert: false, contentType: small.file.type || 'application/octet-stream', cacheControl: '31536000' });
          if (error) { failed.push(`${file.name}: ${error.message}`); continue; }
          fileUrl = FILE_PREFIX + path;
        } else fileUrl = URL.createObjectURL(small.file);
        const nb = { id: uid('b'), type: img ? 'image' : (file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? 'pdf' : 'file'), name: file.name, url: fileUrl };
        if (small.w) { nb.w = small.w; nb.h = small.h; }
        // at.id = 커서가 있던 블록 → 그 바로 아래에(빈 줄이면 그 자리에). 올리는 동안 블록이 바뀔 수 있어 그때 다시 찾는다
        const i = at && at.id ? pg.blocks.findIndex(b => b.id === at.id) : -1;
        if (i < 0) { pg.blocks.push(nb); continue; }
        const ref = pg.blocks[i];
        if (ref.row) inCol(ref, nb);
        const host = container.querySelector(`[data-mn-bid="${at.id}"]`);
        if (at.empty && ref.type === 'text' && host && !host.textContent.replace(/\u00A0/g, ' ').trim()) { pg.blocks.splice(i, 1, nb); at.empty = false; }
        else pg.blocks.splice(i + 1, 0, nb);
        at.id = nb.id;
      }
      if (failed.length) alert('올리지 못한 파일이 있습니다.\n' + failed.join('\n'));
      scheduleSavePage(pg.id);
      render();
    }

    // 무료 공유 옵션 2: 단일 HTML 파일 생성 (PC 저장 폴더 창 우선, 폴백 다운로드)
    async function exportHtml(pg) {
      const embedded = [];
      for (const b of pg.blocks || []) {
        const p = filePath(b.url);
        if (!p || !sb) { embedded.push(b); continue; }
        const { data: blob } = await sb.storage.from(STORAGE_BUCKET).download(p);
        const url = blob ? await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }) : '';
        embedded.push({ ...b, url });
      }
      const bodyParts = pg.page_type === 'database' ? db.readonly(pg.id) : renderReadonlyAll(embedded);
      const doc = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(pg.title)}</title><style>body{max-width:820px;margin:32px auto;padding:0 20px;font-family:"Pretendard",-apple-system,sans-serif;line-height:1.7;color:#091227}.hl-yellow{background:#fef08a;padding:0 3px;border-radius:4px}.hl-red{background:#fca5a5;padding:0 3px;border-radius:4px}.hl-orange{background:#fed7aa;padding:0 3px;border-radius:4px}.hl-pink{background:#fbcfe8;padding:0 3px;border-radius:4px}.hl-blue{background:#bfdbfe;padding:0 3px;border-radius:4px}.hl-green{background:#bbf7d0;padding:0 3px;border-radius:4px}.hl-gray{background:#e2e8f0;padding:0 3px;border-radius:4px}.blk-yellow{background:#fef9c3;padding:6px 10px;border-radius:8px;font-weight:600}.blk-pink{background:#fce7f3;padding:6px 10px;border-radius:8px;font-weight:600}.blk-gray{background:#f1f5f9;padding:6px 10px;border-radius:8px;font-weight:600}.tx-red{color:#dc2626;font-weight:600}.tx-blue{color:#2563eb;font-weight:600}.tx-green{color:#16a34a;font-weight:600}.mn-tbl{width:100%;border-collapse:collapse;margin:10px 0}.mn-tbl th,.mn-tbl td{border:1px solid #dddfe4;padding:8px 10px;text-align:left}.mn-tbl th{background:#f7f8f9}.mn-card-box{border:1px solid #e9ebef;border-radius:10px;overflow:hidden;margin:10px 0}.mn-card-hd{background:#f7f8f9;padding:8px 12px;font-weight:600;font-size:13px}.mn-img-view{max-width:100%;display:block;margin:10px auto}.mn-pdf-frame{width:100%;height:560px;border:0}</style></head><body><h1>${esc(pg.icon)} ${esc(pg.title)}</h1>${bodyParts}</body></html>`;
      const fname = `${(pg.title || 'note').replace(/[\\/:*?"<>|]/g, '_')}.html`;
      if (window.showSaveFilePicker) {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: fname,
            types: [{ description: 'HTML 문서', accept: { 'text/html': ['.html'] } }]
          });
          const writable = await handle.createWritable();
          await writable.write(doc);
          await writable.close();
          state.shareToast = `✓ "${fname}" 저장 완료!`;
          render();
          return;
        } catch (e) {
          if (e.name === 'AbortError') return;
        }
      }
      const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fname;
      a.click();
      state.shareToast = `✓ "${fname}" 다운로드 완료!`;
      render();
    }

    // 용어집 추가/삭제/CSV 가져오기
    async function addGlossaryRow(row) {
      if (state.useLocalFallback) {
        row.id = Date.now();
        state.glossary.unshift(row);
        saveLocal();
      } else {
        const { data } = await sb.from('mn_glossary').insert({ ...row, user_id: user.id }).select().single();
        if (data) state.glossary.unshift(data);
      }
      render();
    }

    async function deleteGlossaryRow(id) {
      state.glossary = state.glossary.filter(x => x.id !== id);
      if (state.useLocalFallback) saveLocal();
      else await sb.from('mn_glossary').delete().eq('id', id).eq('user_id', user.id);
      render();
    }

    async function importGlossaryText(rawText) {
      const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const rows = [];
      for (const line of lines) {
        const cols = line.includes('\t') ? line.split('\t') : line.split(',');
        if (cols.length < 2) continue;
        rows.push({
          category: (cols[0] || '공통').trim(),
          ko: (cols[1] || '').trim(),
          en: (cols[2] || '').trim(),
          zh: (cols[3] || '').trim(),
          note: (cols[4] || '').trim()
        });
      }
      if (!rows.length) return 0;
      if (state.useLocalFallback) {
        rows.forEach((r, i) => state.glossary.unshift({ ...r, id: Date.now() + i }));
        saveLocal();
      } else {
        const { data } = await sb.from('mn_glossary').insert(rows.map(r => ({ ...r, user_id: user.id }))).select();
        if (data) state.glossary = [...data.reverse(), ...state.glossary];
      }
      render();
      return rows.length;
    }

    // ---------- 전역 플로팅 서식 툴바 & 이모지 모달 ----------
    function ensureGlobalOverlays() {
      if (!document.getElementById('mnFmtBar')) {
        const bar = document.createElement('div');
        bar.id = 'mnFmtBar';
        bar.className = 'mn-fmt-bar';
        bar.hidden = true;
        bar.onmousedown = e => e.preventDefault();
        bar.innerHTML = `
          <button data-btype="h1" title="제목 1"><b>H1</b></button>
          <button data-btype="h2" title="제목 2"><b>H2</b></button>
          <button data-btype="h3" title="제목 3"><b>H3</b></button>
          <button data-btype="text" title="일반 본문">본문</button>
          <button data-btype="li" title="글머리 목록">•</button>
          <button data-btype="ol" title="번호 목록">1.</button>
          <button data-btype="todo" title="체크리스트">☑</button>
          <button data-btype="quote" title="인용">❝</button>
          <button data-btype="callout" title="콜아웃">💡</button>
          <span class="mn-fmt-sep"></span>
          <button data-fmt="bold"><b>B</b></button>
          <button data-fmt="underline"><u>U</u></button>
          <button data-fmt="strike"><s>S</s></button>
          <span class="mn-fmt-sep"></span>
          <button data-fmt="tx-red" class="tx-red">가</button>
          <button data-fmt="tx-blue" class="tx-blue">가</button>
          <button data-fmt="tx-green" class="tx-green">가</button>
          <span class="mn-fmt-sep"></span>
          <button data-fmt="hl-yellow" class="mn-sw" title="노란 형광펜"><i style="background:#fef08a"></i></button>
          <button data-fmt="hl-red" class="mn-sw" title="빨간 형광펜"><i style="background:#fca5a5"></i></button>
          <button data-fmt="hl-orange" class="mn-sw" title="주황 형광펜"><i style="background:#fed7aa"></i></button>
          <button data-fmt="hl-pink" class="mn-sw" title="분홍 형광펜"><i style="background:#fbcfe8"></i></button>
          <button data-fmt="hl-blue" class="mn-sw" title="파란 형광펜"><i style="background:#bfdbfe"></i></button>
          <button data-fmt="hl-green" class="mn-sw" title="초록 형광펜"><i style="background:#bbf7d0"></i></button>
          <button data-fmt="hl-gray" class="mn-sw" title="회색 형광펜"><i style="background:#e2e8f0"></i></button>
          <button data-fmt="clear" class="mn-sw" title="형광펜·색·서식 지우기"><i class="none"></i></button>
          <span id="mnHeadingColorWrap" hidden>
            <span class="mn-fmt-sep"></span>
            <button data-hbg="blk-yellow" class="mn-sw line" title="제목 줄 전체 노란색"><i style="background:#fef9c3"></i></button>
            <button data-hbg="blk-pink" class="mn-sw line" title="제목 줄 전체 분홍색"><i style="background:#fce7f3"></i></button>
            <button data-hbg="blk-gray" class="mn-sw line" title="제목 줄 전체 회색"><i style="background:#e2e8f0"></i></button>
            <button data-hbg="" class="mn-sw line" title="줄 색 없애기"><i class="none"></i></button>
          </span>
        `;
        document.body.appendChild(bar);
      }
      if (!document.getElementById('mnSlashPop')) {
        const sp = document.createElement('div');
        sp.id = 'mnSlashPop';
        sp.className = 'mn-slash-menu mn-slash-pop';
        sp.hidden = true;
        sp.onmousedown = e => e.preventDefault();
        document.body.appendChild(sp);
      }
      if (!document.getElementById('mnPatternModal')) {
        const pb = document.createElement('div');
        pb.id = 'mnPatternModal';
        pb.className = 'mn-modal-bg';
        pb.hidden = true;
        pb.innerHTML = `
          <div class="mn-modal" style="max-width:460px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <b style="font-size:14px">🧩 나만의 슬래시 패턴 관리</b>
              <button id="mnPatClose" class="mn-mini">✕</button>
            </div>
            <p class="mn-hint" style="margin:0 0 10px">예: 단축어 <code>/수동광고</code>를 등록해 두면 본문 입력창에서 <code>/수동광고</code> + Enter로 바로 들어갑니다.</p>
            <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px">
              <div style="display:grid;grid-template-columns:130px 1fr;gap:6px">
                <input id="mnPatTrigger" placeholder="/수동광고" style="border:1px solid var(--mn-line);border-radius:8px;padding:7px 9px;font-size:13px"/>
                <input id="mnPatLabel" placeholder="설명 (예: 푸시 수동광고 틀)" style="border:1px solid var(--mn-line);border-radius:8px;padding:7px 9px;font-size:13px"/>
              </div>
              <textarea id="mnPatContent" placeholder="삽입될 내용 (여러 줄 가능 · ## 제목, - [ ] 체크리스트 지원)" style="width:100%;min-height:84px;border:1px solid var(--mn-line);border-radius:8px;padding:8px 9px;font-size:13px"></textarea>
              <button id="mnPatSave" class="mn-btn pri" style="align-self:flex-end">패턴 저장</button>
            </div>
            <div id="mnPatList" style="max-height:200px;overflow-y:auto;display:flex;flex-direction:column;gap:6px"></div>
          </div>`;
        document.body.appendChild(pb);
      }
      if (!document.getElementById('mnEmojiModal')) {
        const bg = document.createElement('div');
        bg.id = 'mnEmojiModal';
        bg.className = 'mn-modal-bg';
        bg.hidden = true;
        bg.innerHTML = `
          <div class="mn-modal">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <b id="mnEmojiTitle" style="font-size:13.5px">이모지 넣기 (Alt+E)</b>
              <button id="mnEmojiClose" class="mn-mini">✕</button>
            </div>
            <input id="mnEmojiSearch" class="mn-search" type="search" placeholder="검색 (예: 체크, 별, 돈, 집, 책, 불...)" style="margin-bottom:4px"/>
            <div id="mnEmojiGrid" class="mn-emoji-grid"></div>
            <div class="mn-hint">본문에서 <code>:체크 </code> <code>:별 </code> <code>:돈 </code> 입력도 가능</div>
          </div>`;
        document.body.appendChild(bg);
      }
    }

    function openEmojiModal(mode = 'insert') {
      state.emojiMode = mode;
      const es = window.getSelection(), en = es && es.rangeCount ? es.anchorNode : null;
      state.emojiRange = en && (en.nodeType === 3 ? en.parentElement : en)?.closest?.('[data-mn-bid]') ? es.getRangeAt(0).cloneRange() : null;
      const bg = document.getElementById('mnEmojiModal');
      const title = document.getElementById('mnEmojiTitle');
      const inp = document.getElementById('mnEmojiSearch');
      title.textContent = mode === 'icon' ? '페이지 아이콘 변경' : '이모지 넣기 (Alt+E / Ctrl+Shift+E)';
      bg.hidden = false;
      inp.value = '';
      renderEmojiList('');
      setTimeout(() => inp.focus(), 20);
    }

    function renderEmojiList(q) {
      const kw = (q || '').trim().toLowerCase();
      const grid = document.getElementById('mnEmojiGrid');
      const items = EMOJIS.filter(([em, tags]) => !kw || tags.toLowerCase().includes(kw) || em.includes(kw));
      grid.innerHTML = items.map(([em, tags]) => `<button data-em="${em}" title="${esc(tags)}">${em}</button>`).join('');
    }

    function openPatternModal() {
      const m = document.getElementById('mnPatternModal');
      if (!m) return;
      m.hidden = false;
      renderPatternModalList();
      setTimeout(() => document.getElementById('mnPatTrigger')?.focus(), 20);
    }

    function renderPatternModalList() {
      const box = document.getElementById('mnPatList');
      if (!box) return;
      box.innerHTML = state.patterns.map(p => `
        <div class="mn-pop-card" style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div style="min-width:0;flex:1">
            <div><b style="color:var(--mn-blue)">${esc(p.trigger)}</b> <span class="mn-hint">${esc(p.label)}</span></div>
            <div class="mn-hint" style="white-space:pre-line;max-height:42px;overflow:hidden;margin-top:2px">${esc(p.content)}</div>
          </div>
          <button class="mn-mini" data-delpat="${p.id}" style="color:var(--mn-bad)">삭제</button>
        </div>`).join('') || `<div class="mn-hint" style="text-align:center;padding:12px">등록된 패턴이 없습니다.</div>`;
    }

    /* 글자 서식(2027-01-02 다시 씀). 전에는 지운 글자를 형광펜 안쪽에 도로 넣어서 색이 남았다.
       같은 단추를 한 번 더 누르면 꺼지고, 다른 색을 누르면 덧칠하지 않고 바뀐다. 줄바꿈과 링크는 그대로 둔다 */
    const FMT_TAG = { bold: ['B', 'STRONG'], underline: ['U'], strike: ['S', 'STRIKE', 'DEL'], hl: ['MARK'], tx: ['FONT'] };
    const fmtGroup = k => /^(hl|tx)-/.test(k) ? k.slice(0, 2) : k;
    // 이 꼬리표에서 그 서식만 뺀 것: 그대로면 같은 것, 남길 게 없으면 null
    function fmtPare(el, g) {
      const all = g === 'clear', tags = all ? [...Object.values(FMT_TAG).flat(), 'I', 'EM', 'CODE'] : FMT_TAG[g];
      if (tags.includes(el.tagName)) return null;
      const cls = [...el.classList].filter(x => !(all ? /^(hl|tx)-/ : g === 'hl' ? /^hl-/ : g === 'tx' ? /^tx-/ : /^$/).test(x));
      const style = all && el.hasAttribute('style');
      if (cls.length === el.classList.length && !style) return el;
      const n = el.cloneNode(false);
      if (cls.length) n.className = cls.join(' '); else n.removeAttribute('class');
      if (style) n.removeAttribute('style');
      return n.tagName === 'SPAN' && !n.attributes.length ? null : n;
    }
    const fmtHas = (el, k) => /^(hl|tx)-/.test(k) ? el.classList.contains(k) : FMT_TAG[k].includes(el.tagName);
    // 고른 글자가 전부 이미 그 서식인지(겹친 색은 안쪽 것이 보이는 색)
    function fmtAllOn(host, range, k) {
      const g = fmtGroup(k), tw = document.createTreeWalker(host, NodeFilter.SHOW_TEXT); let n, seen = false;
      while ((n = tw.nextNode())) {
        if (!range.intersectsNode(n)) continue;
        const a = n === range.startContainer ? range.startOffset : 0, b = n === range.endContainer ? range.endOffset : n.length;
        if (!n.data.slice(a, b).trim()) continue;
        let e = n.parentElement; while (e !== host && fmtPare(e, g) === e) e = e.parentElement;
        if (e === host || !fmtHas(e, k)) return false;
        seen = true;
      }
      return seen;
    }
    function fmtApply(host, range, kind) {
      const g = fmtGroup(kind), off = kind === 'clear' || fmtAllOn(host, range, kind);
      let frag = range.extractContents();
      // 서식 안쪽을 골랐으면 그 서식을 앞뒤로 갈라 바깥에 넣는다. 사이에 낀 다른 서식은 고른 글자에 다시 입힌다
      const at = range.startContainer, up = []; let top = -1;
      for (let e = at.nodeType === 1 ? at : at.parentElement; e && e !== host; e = e.parentElement) { if (fmtPare(e, g) !== e) top = up.length; up.push(e); }
      if (top >= 0) {
        for (const e of up.slice(0, top + 1)) { const w = fmtPare(e, g); if (!w) continue; const box = w === e ? e.cloneNode(false) : w; box.appendChild(frag); frag = document.createDocumentFragment(); frag.appendChild(box); }
        const r = document.createRange(); r.setStart(range.startContainer, range.startOffset); r.setEndAfter(up[top]);
        up[top].after(r.extractContents()); range.setStartAfter(up[top]); range.collapse(true);
      }
      [...frag.querySelectorAll('*')].reverse().forEach(e => { const w = fmtPare(e, g); if (w === e) return; if (w) { w.append(...e.childNodes); e.replaceWith(w); } else e.replaceWith(...e.childNodes); });
      if (!off) {
        const el = document.createElement(kind === 'bold' ? 'b' : kind === 'underline' ? 'u' : kind === 'strike' ? 's' : 'span');
        if (!FMT_TAG[kind]) el.className = kind;
        el.appendChild(frag); range.insertNode(el);
      } else range.insertNode(frag);
      // 가르고 남은 빈 껍데기 치우기
      [...host.querySelectorAll('b,strong,i,em,u,s,span,a,code,mark,font')].reverse().forEach(e => { if (!e.textContent && !e.querySelector('img,br')) e.remove(); });
      host.normalize();
    }

    // 전역 이벤트 연결 (1회)
    if (!window.__mnGlobalBound) {
      window.__mnGlobalBound = true;
      document.addEventListener('selectionchange', () => {
        const bar = document.getElementById('mnFmtBar');
        if (!bar) return;
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) { bar.hidden = true; return; }
        const node = sel.anchorNode;
        const host = (node?.nodeType === 3 ? node.parentElement : node)?.closest?.('[contenteditable="true"][data-mn-bid]');
        if (!host) { bar.hidden = true; return; }
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        if (!rect.width) { bar.hidden = true; return; }
        const isHeading = ['h1', 'h2', 'h3'].includes(host.dataset.mnBtype);
        const hWrap = document.getElementById('mnHeadingColorWrap');
        if (hWrap) hWrap.hidden = !isHeading;
        bar.hidden = false;
        const half = bar.offsetWidth / 2 + 6;
        bar.style.left = Math.max(half, Math.min(window.innerWidth - half, rect.left + rect.width / 2)) + 'px';
        bar.style.top = Math.max(52, rect.top - 8) + 'px';
      });
    }
    document.getElementById('mnSlashPop').onclick = e => {
      const b = e.target.closest('button[data-si]');
      if (b) slashPick(Number(b.dataset.si));
    };
    // 목록 안을 굴릴 땐 그대로 두고, 화면을 굴리면 닫지 않고 글자 위치를 따라간다
    window.addEventListener('scroll', e => { if (!slash) return; if (e.target instanceof Element && e.target.closest('#mnSlashPop')) return; slashPlace(); }, true);

    document.getElementById('mnFmtBar').onclick = e => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      const range = sel.getRangeAt(0);
      const host = (range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentElement : range.commonAncestorContainer)?.closest?.('[contenteditable="true"][data-mn-bid]');
      if (!host) return;
      const bid = host.dataset.mnBid;
      const pg = state.pages[state.currentId];
      const blk = pg?.blocks?.find(x => x.id === bid);
      if (!blk) return;

      const typeBtn = e.target.closest('button[data-btype]');
      if (typeBtn) {
        const nt = typeBtn.dataset.btype;
        blk.type = nt;
        if (nt === 'todo') blk.checked = !!blk.checked; else delete blk.checked;
        if (!['text', ...LISTS].includes(nt)) delete blk.ind;
        if (!['h1', 'h2', 'h3'].includes(nt)) blk.style = '';
        scheduleSavePage(pg.id);
        sel.removeAllRanges();
        document.getElementById('mnFmtBar').hidden = true;
        render();
        return;
      }

      const hbgBtn = e.target.closest('button[data-hbg]');
      if (hbgBtn) {
        if (['h1', 'h2', 'h3'].includes(blk.type)) {
          blk.style = hbgBtn.dataset.hbg;
          scheduleSavePage(pg.id);
          sel.removeAllRanges();
          document.getElementById('mnFmtBar').hidden = true;
          render();
        }
        return;
      }

      const btn = e.target.closest('button[data-fmt]');
      if (!btn) return;
      const kind = btn.dataset.fmt;
      fmtApply(host, range, kind);
      blk.html = host.innerHTML;
      scheduleSavePage(pg.id);
      sel.removeAllRanges();
      document.getElementById('mnFmtBar').hidden = true;
    };

    document.getElementById('mnPatClose').onclick = () => { document.getElementById('mnPatternModal').hidden = true; };
    document.getElementById('mnPatternModal').onclick = e => { if (e.target.id === 'mnPatternModal') e.target.hidden = true; };
    document.getElementById('mnPatSave').onclick = async () => {
      const tr = document.getElementById('mnPatTrigger').value.trim();
      const lb = document.getElementById('mnPatLabel').value.trim();
      const ct = document.getElementById('mnPatContent').value;
      if (!tr || !ct.trim()) { alert('단축어와 내용을 입력해 주세요.'); return; }
      await savePattern(tr, lb, ct);
      document.getElementById('mnPatTrigger').value = '';
      document.getElementById('mnPatLabel').value = '';
      document.getElementById('mnPatContent').value = '';
    };
    document.getElementById('mnPatList').onclick = e => {
      const btn = e.target.closest('button[data-delpat]');
      if (btn) deletePattern(Number(btn.dataset.delpat));
    };

    document.getElementById('mnEmojiClose').onclick = () => { document.getElementById('mnEmojiModal').hidden = true; };
    document.getElementById('mnEmojiModal').onclick = e => { if (e.target.id === 'mnEmojiModal') e.target.hidden = true; };
    document.getElementById('mnEmojiSearch').oninput = e => renderEmojiList(e.target.value);
    document.getElementById('mnEmojiGrid').onclick = e => {
      const btn = e.target.closest('button[data-em]');
      if (!btn) return;
      const em = btn.dataset.em;
      const pg = state.pages[state.currentId];
      document.getElementById('mnEmojiModal').hidden = true;
      if (state.emojiMode === 'callout' && pg) {
        const cb = pg.blocks.find(b => b.id === state.emojiBlk);
        if (cb) { cb.icon = em; scheduleSavePage(pg.id); render(); }
        return;
      }
      if (state.emojiMode === 'icon' && pg) {
        pg.icon = em; scheduleSavePage(pg.id); render(); return;
      }
      const r = state.emojiRange;
      state.emojiRange = null;
      if (r && container.contains(r.startContainer)) {
        const n = r.startContainer;
        (n.nodeType === 3 ? n.parentElement : n).closest('[data-mn-bid]')?.focus();
        const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      } else startLastLine();
      document.execCommand('insertText', false, em + ' ');
    };

    document.addEventListener('keydown', e => {
      if ((e.altKey && e.key.toLowerCase() === 'e') || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'e')) {
        if (!container.offsetParent) return;
        e.preventDefault();
        openEmojiModal('insert');
      } else if (e.key === 'Escape') {
        const m = document.getElementById('mnEmojiModal');
        if (m) m.hidden = true;
      }
    });

    // 글 속 링크는 누르면 새 탭으로 연다(글자를 끌어 고르는 중이면 그대로)
    container.addEventListener('click', e => {
      const a = e.target.closest?.('[contenteditable="true"] a[href]');
      if (!a || !window.getSelection().isCollapsed) return;
      const u = safeUrl(a.href);
      if (u) { e.preventDefault(); window.open(u, '_blank', 'noopener'); }
    });

    // ---------- 시트 블록 · 전체 검색 ----------
    const gridApi = {
      page: () => state.pages[state.currentId],
      save: key => scheduleSavePage(state.currentId, key ? { key } : {}),
      render: () => render()
    };
    const sheets = MySheet.attach(container, gridApi), tables = MySheet.attachTable(container, gridApi);
    const db = MyDb.attach(container, {
      page: id => state.pages[id],
      current: () => state.pages[state.currentId],
      rows: id => getChildren(id),
      save: (id, key) => scheduleSavePage(id, key ? { key } : {}),
      open: id => openPage(id),
      add: (id, props, title) => createPage(id, title, 'page', props),
      plain: h => plainOf(h),
      img: b => fileAttr(b, 'src'),
      fill: () => fillFiles(container, state.useLocalFallback ? null : sb),
      remove: id => {
        const p = state.pages[id];
        if (!p) return false;
        if (getChildren(id).length) { alert('안에 하위 페이지가 있어 지우지 않았습니다. 하위 페이지를 먼저 옮기거나 지워 주세요.'); return false; }
        if (!confirm(`"${p.title || '제목 없음'}" 을(를) 삭제할까요? 되돌릴 수 없습니다.`)) return false;
        clearTimeout(state.saveTimers?.[id]);
        delete state.pages[id];
        deletePageRemote(id);
        return true;
      }
    });
    // 페이지마다 찾을 글자를 한 번 뽑아 두고, 고친 페이지만 다시 뽑는다
    const sidx = {};
    function pageLines(p) {
      const old = sidx[p.id];
      if (old && old.u === p.updated_at && old.b === p.blocks) return old.lines;
      const lines = [];
      (p.blocks || []).forEach(b => {
        if (b.type === 'child_page' || b.type === 'divider') return;
        if (b.type === 'sheet') {
          b.tabs.forEach((t, ti) => t.rows.forEach((r, ri) => {
            const cells = r.map(MySheet.val);
            if (cells.some(Boolean)) lines.push({ bid: b.id, tab: ti, r: ri, cells, txt: cells.join(' · ') });
          }));
        } else blockText(b).split('\n').forEach(x => { if (x.trim()) lines.push({ bid: b.id, txt: x.trim() }); });
      });
      lines.forEach(l => { l.low = l.txt.toLowerCase(); });
      sidx[p.id] = { u: p.updated_at, b: p.blocks, lines };
      return lines;
    }
    function hitsHtml(query, under) {
      const qv = String(query || '').trim().toLowerCase();
      if (!qv) return '';
      const mark = t => {
        const i = t.toLowerCase().indexOf(qv);
        if (i < 0) return esc(t.slice(0, 90));
        const a = Math.max(0, i - 24);
        return (a ? '…' : '') + esc(t.slice(a, i)) + '<mark>' + esc(t.slice(i, i + qv.length)) + '</mark>' + esc(t.slice(i + qv.length, i + qv.length + 70));
      };
      const LIM = under ? 200 : 60, out = [];
      const pages = Object.values(state.pages).filter(p => !under || isDescendant(p.id, under));
      const line = (p, l, i) => `<button class="mn-hit" data-hit="${esc(p.id)}" data-li="${i}">${under ? `<span class="where">${esc(p.icon)} ${esc(p.title)}</span>` : ''}${l.cells && under ? `<span class="cells">${l.cells.filter(Boolean).map(c => `<span>${c.toLowerCase().includes(qv) ? mark(c) : esc(c.slice(0, 120))}</span>`).join('')}</span>` : mark(l.txt)}</button>`;
      let n = 0;
      const add = h => { if (n < LIM) out.push(h); n++; };
      if (!under) pages.filter(p => p.title.toLowerCase().includes(qv)).forEach(p => add(`<button class="mn-hit ttl" data-hit="${esc(p.id)}">${esc(p.icon)} ${mark(p.title)}</button>`));
      for (const p of pages) {
        const ls = pageLines(p);
        let first = true;
        ls.forEach((l, i) => {
          if (!l.low.includes(qv)) return;
          if (first && !under) add(`<div class="mn-hit-pg">${esc(p.icon)} ${esc(p.title)}</div>`);
          first = false;
          add(line(p, l, i));
        });
      }
      const gp = pages.find(p => p.page_type === 'glossary');
      if (gp) state.glossary.forEach(g => {
        const cells = [g.ko, g.en, g.zh, g.note].filter(Boolean);
        if (cells.join(' ').toLowerCase().includes(qv)) add(line(gp, { cells, txt: cells.join(' · ') }, 'gl'));
      });
      if (!n) return '<p class="mn-hint" style="padding:8px 10px">찾은 내용이 없습니다.</p>';
      return out.join('') + (n > LIM ? `<p class="mn-hint" style="padding:8px 10px">앞의 ${LIM}개만 보입니다. 더 길게 적어 보세요.</p>` : '');
    }
    container.addEventListener('click', e => {
      const h = e.target.closest?.('[data-hit]');
      if (!h) return;
      const p = state.pages[h.dataset.hit], li = h.dataset.li;
      if (!p) return;
      if (li === 'gl') state.glQuery = h.closest('#mnTermHits') ? state.termQ : state.search;
      const l = li && li !== 'gl' ? pageLines(p)[Number(li)] : null;
      openPage(p.id);
      if (!l) return;
      if (l.cells) { const qv = (h.closest('#mnTermHits') ? state.termQ : state.search).trim().toLowerCase(); sheets.reveal(l.bid, l.tab, l.r, Math.max(0, l.cells.findIndex(c => c.toLowerCase().includes(qv)))); return; }
      const row = container.querySelector(`[data-blkrow="${CSS.escape(l.bid)}"]`);
      row?.scrollIntoView({ block: 'center' });
      row?.classList.add('mn-flash');
    });

    // ---------- 렌더링 ----------
    function renderTree(parentId, depth) {
      return getChildren(parentId).map(p => {
        const sub = getChildren(p.id);
        const open = !!state.expanded[p.id];
        const on = state.currentId === p.id;
        return `
          <div>
            <div class="mn-tree-item ${on ? 'on' : ''}" style="padding-left:${6 + depth * 16}px" draggable="true" data-pid="${esc(p.id)}">
              <button class="mn-tree-exp ${open ? 'open' : ''}" data-exp="${esc(p.id)}">${sub.length ? (open ? '▾' : '▸') : ''}</button>
              <span class="mn-tree-ico">${esc(p.icon || '📄')}</span>
              <span class="mn-tree-title">${esc(p.title)}</span>
              <button class="mn-tree-add mn-tree-side" data-sidepane="${esc(p.id)}" title="옆 창으로 열기 (Ctrl+클릭, 또는 오른쪽으로 끌어다 놓기)">◫</button>
              <button class="mn-tree-add" data-addchild="${esc(p.id)}" title="하위 페이지 추가">+</button>
            </div>
            ${sub.length && open ? renderTree(p.id, depth + 1) : ''}
          </div>`;
      }).join('');
    }

    // ---------- 링크 카드 ----------
    // 줄 전체가 링크 하나뿐이면 { url, title }
    function onlyLink(b) {
      const m = /^\s*(?:<a [^>]*?href="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>|(https?:\/\/[^\s<&]+(?:&amp;[^\s<&]+)*))(?:&nbsp;|\s|<br\s*\/?>)*$/i.exec(b.html || '');
      if (!m) return null;
      const url = plainOf(m[1] || m[3]), t = plainOf(m[2] || '');
      return { url, title: t && t !== url && !safeUrl(t) ? t : '' };
    }
    function bookmarkCard(b, del) {
      const url = safeUrl(b.url), id = esc(b.id);
      if (!url) return `<div class="mn-bm empty"><span>🔗</span><input data-bmurl="${id}" placeholder="주소를 붙여넣고 엔터 (https://…)"/></div><div class="mn-blk-acts">${del}</div>`;
      const yt = ytId(url), play = yt && state.ytPlay === b.id;
      return `<div class="mn-bm ${yt ? 'yt' : ''}">
        ${play ? `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
          : yt ? `<button class="mn-bm-th" data-ytplay="${id}" title="여기서 재생"><img src="https://i.ytimg.com/vi/${yt}/mqdefault.jpg" alt=""/><i>▶</i></button>` : ''}
        <div class="mn-bm-tx">
          <input class="mn-bm-t" data-bmt="${id}" value="${esc(b.title || '')}" placeholder="${esc(readUrl(url).slice(0, 80))}" title="제목을 고칠 수 있습니다"/>
          <a href="${esc(url)}" target="_blank" rel="noopener"><img src="https://${esc(new URL(url).host)}/favicon.ico" alt="" referrerpolicy="no-referrer" onerror="this.remove()"/><span>${esc(readUrl(url))}</span></a>
        </div></div>
        <div class="mn-blk-acts"><button class="mn-mini" data-tolink="${id}" title="보통 링크로">링크로</button>${del}</div>`;
    }
    // 유튜브는 제목을 한 번 받아 와 적어 둔다
    function fillTitles(pg) {
      (pg?.blocks || []).filter(b => b.type === 'bookmark' && ytId(b.url) && !b.title && !b.asked).forEach(async b => {
        Object.defineProperty(b, 'asked', { value: 1, enumerable: false });
        try {
          const j = await (await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + ytId(b.url)))).json();
          const live = (state.pages[pg.id]?.blocks || []).find(x => x.id === b.id);
          if (!j.title || !live || live.title) return;
          live.title = j.title; scheduleSavePage(pg.id, { key: 'bmt:' + b.id });
          const inp = container.querySelector(`[data-bmt="${b.id}"]`);
          if (inp && !inp.value) inp.value = j.title;
        } catch (e) {}
      });
    }
    const bigSheet = b => b.type === 'sheet' && !b.small;   // small = 메모 사이에 끼는 작은 표
    const isSplit = pg => !!pg?.props?._split && (pg.blocks || []).some(bigSheet);
    function renderEditorBlocks(pg, only) {
      const list = (pg.blocks || []).filter(b => !only || (only === 'sheet') === bigSheet(b)), nums = olNums(list);
      return withCols(list, b => {
        const handle = `<span class="mn-handle" draggable="true" data-dragblk="${esc(b.id)}" title="잡아서 순서 이동">⋮⋮</span>`;
        const del = `<button class="mn-mini" data-delblk="${esc(b.id)}" title="삭제">✕</button>`;
        const wrap = (inner, alignCenter = false) => `<div class="mn-blk t-${esc(b.type)}" data-blkrow="${esc(b.id)}" ${alignCenter ? 'style="align-items:center"' : ''}>${handle}${b.ind ? `<span class="mn-ind" style="width:${b.ind * 24}px"></span>` : ''}${inner}</div>`;

        if (b.type === 'child_page') {
          const t = state.pages[b.targetId];
          if (!t) return '';
          const isDb = t.page_type === 'database', inl = isDb ? `<button class="mn-mini" data-inl="${esc(b.id)}" title="${b.inline ? '줄 하나로 접기' : '이 페이지 안에서 펼쳐 보기'}">${b.inline ? '접기' : '펼쳐 보기'}</button>` : '';
          if (isDb && b.inline) return wrap(`<div class="mn-db-in-page"><button class="mn-db-name big" data-open="${esc(t.id)}"><span>${esc(t.icon)}</span> ${esc(t.title || '제목 없음')} <small>↗</small></button>${db.html(t.id)}</div><div class="mn-blk-acts">${inl}${del}</div>`);
          return wrap(`<button class="mn-child-btn" data-open="${esc(t.id)}"><span>${esc(t.icon)}</span><b>${esc(t.title)}</b><span class="arrow">하위 페이지 열기 →</span></button><div class="mn-blk-acts">${inl}${del}</div>`, true);
        }
        if (b.type === 'divider') {
          return wrap(`<hr/><div class="mn-blk-acts">${del}</div>`, true);
        }
        if (['text', 'h1', 'h2', 'h3'].includes(b.type)) {
          const html = b.html !== undefined ? b.html : esc(b.text || '');
          const isH = ['h1', 'h2', 'h3'].includes(b.type);
          const cls = (isH ? b.type + ' ' : '') + (isH ? (b.style || '') : '');
          return wrap(`
              <div class="mn-blk-body ${cls}" contenteditable="true" data-mn-bid="${esc(b.id)}" data-mn-btype="${esc(b.type)}" data-ph="글을 쓰거나 '/' 로 명령">${html}</div>
              <div class="mn-blk-acts">${b.type === 'text' && onlyLink(b) ? `<button class="mn-mini" data-tocard="${esc(b.id)}" title="링크를 카드로 보기">카드로</button>` : ''}${del}</div>`);
        }
        if (['li', 'ol', 'quote', 'callout'].includes(b.type)) {
          const body = ph => `<div class="mn-blk-body ${b.type === 'quote' ? 'quote' : ''}" contenteditable="true" data-mn-bid="${esc(b.id)}" data-mn-btype="${b.type}" data-ph="${ph}">${b.html !== undefined ? b.html : esc(b.text || '')}</div>`;
          const acts = `<div class="mn-blk-acts">${b.type === 'callout' ? `<button class="mn-mini" data-callbg="${esc(b.id)}" title="상자 색 바꾸기">🎨</button>` : ''}${del}</div>`;
          if (b.type === 'li') return wrap(`<span class="mn-mark">${['•', '◦', '▪'][(b.ind || 0) % 3]}</span>${body('목록')}${acts}`);
          if (b.type === 'ol') return wrap(`<span class="mn-mark mn-num">${nums[b.id] || 1}.</span>${body('목록')}${acts}`);
          if (b.type === 'quote') return wrap(`${body('인용')}${acts}`);
          return wrap(`<div class="mn-callout" style="background:${CALL_BG[b.bg] || CALL_BG.gray}"><button class="mn-call-ico" data-callico="${esc(b.id)}" title="아이콘 바꾸기">${esc(b.icon || '💡')}</button>${body('내용')}</div>${acts}`);
        }
        if (b.type === 'bookmark') return wrap(bookmarkCard(b, del));
        if (b.type === 'todo') {
          const html = b.html !== undefined ? b.html : esc(b.text || '');
          return wrap(`
              <input type="checkbox" ${b.checked ? 'checked' : ''} data-todo="${esc(b.id)}" aria-label="완료 표시"/>
              <div class="mn-blk-body ${b.checked ? 'done' : ''}" contenteditable="true" data-mn-bid="${esc(b.id)}" data-mn-btype="todo" data-ph="할 일">${html}</div>
              <div class="mn-blk-acts">${del}</div>`);
        }
        if (b.type === 'toggle') {
          return wrap(`
              <div class="mn-toggle-box">
                <button class="mn-toggle-hd" data-toggle="${esc(b.id)}"><span>${b.open ? '▼' : '▶'}</span><span>${esc(b.title)}</span></button>
                ${b.open ? `<div class="mn-toggle-body" contenteditable="true" data-mn-tgb="${esc(b.id)}">${esc(b.body)}</div>` : ''}
              </div>
              <div class="mn-blk-acts">${del}</div>`);
        }
        if (b.type === 'table') {
          return wrap(`
              <div class="mn-card-box">
                <div class="mn-card-hd">
                  <span>▦ ${esc(b.caption || '표')}</span>
                  <div>
                    ${tables.tools(b)}
                    <button class="mn-mini" data-addrow="${esc(b.id)}">+ 행 추가</button>
                    ${del}
                  </div>
                </div>
                <div style="overflow-x:auto">
                  ${MySheet.tableHtml(b, true)}
                </div>
              </div>`);
        }
        if (b.type === 'image' || b.type === 'pdf' || b.type === 'file') return wrap(fileCard(b, del));
        if (b.type === 'sheet') return `<div class="mn-blk ${b.half ? 'half' : ''}" data-blkrow="${esc(b.id)}">${handle}${sheets.html(b, del)}</div>`;
        return '';
      }, cs => `<div class="mn-cols">${cs.map(c => `<div class="mn-col">${c}</div>`).join('')}</div>`);
    }

    function renderMain(pg) {
      if (!pg) return `<p class="mn-hint">왼쪽에서 페이지를 선택하거나 새로 만들어 주세요.</p>`;
      const crumbs = getBreadcrumb(pg.id);
      const parentPg = pg.parent_id ? state.pages[pg.parent_id] : null;
      const canBack = !!parentPg || state.historyStack.length > 0;
      const backLabel = parentPg ? `← ${parentPg.title}` : '← 뒤로';
      const shareUrl = `${shareBaseUrl}?s=${pg.share_token || ''}`;

      const topCrumbs = `
        <div class="mn-crumbs">
          <div class="mn-crumb-left">
            <button id="mnBackBtn" class="mn-btn" ${canBack ? '' : 'disabled'}>${esc(backLabel)}</button>
            <span style="opacity:.4">|</span>
            ${crumbs.map((c, i) => `${i > 0 ? '<span>/</span>' : ''}<button class="mn-crumb-link ${i === crumbs.length - 1 ? 'cur' : ''}" data-open="${esc(c.id)}">${esc(c.icon)} ${esc(c.title)}</button>`).join('')}
          </div>
          <div class="mn-share-wrap">
            <span id="mnSaveStatus" class="mn-hint" style="margin-right:4px">${esc(state.saveLabel)}</span>
            ${pg.page_type === 'page' && (pg.blocks || []).some(bigSheet) ? `<button id="mnSplitBtn" class="mn-btn" title="메모와 시트 배치 바꾸기">${isSplit(pg) ? '☰ 위아래로' : '◫ 나란히'}</button>` : ''}
            <button id="mnLocBtn" class="mn-btn" title="이 페이지의 위치와 주소를 복사합니다. 클로드에게 붙여 넣으면 어느 페이지인지 압니다">위치 복사</button>
            <button id="mnFavBtn" class="mn-btn" title="즐겨찾기">${pg.is_fav ? '★' : '☆'}</button>
            <button id="mnShareBtn" class="mn-btn ${pg.is_shared ? 'pri' : ''}">${pg.is_shared ? '🔗 공유 중 ▾' : '🔗 공유 ▾'}</button>
            ${pg.page_type === 'page' ? `<button id="mnDelPageBtn" class="mn-btn" style="color:var(--mn-bad)" title="페이지 삭제">삭제</button>` : ''}
            ${state.shareMenuOpen ? `
              <div class="mn-popover">
                <div style="display:flex;justify-content:space-between;align-items:center"><b>무료 공유 옵션</b><button id="mnShareClose" class="mn-mini">✕</button></div>
                <div class="mn-pop-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <div><b>1. 실시간 공유 링크</b><div class="mn-hint">수정 시 상대 화면에 실시간 반영</div></div>
                    <button id="mnToggleShare" class="mn-btn ${pg.is_shared ? 'pri' : ''}">${pg.is_shared ? '켜짐' : '켜기'}</button>
                  </div>
                  ${pg.is_shared ? `<div style="display:flex;gap:6px;margin-top:8px"><input readonly value="${esc(shareUrl)}" style="flex:1;min-width:0;font-size:12px;padding:4px 6px;border:1px solid var(--mn-line);border-radius:6px"/><button id="mnCopyShare" class="mn-btn">복사</button></div>` : ''}
                </div>
                <button id="mnExportHtml" class="mn-pop-card" style="text-align:left;cursor:pointer">
                  <div style="display:flex;justify-content:space-between"><b>2. HTML 파일 생성</b><span style="color:var(--mn-blue);font-weight:600">저장 ↓</span></div>
                  <div class="mn-hint">현재 페이지 그대로 단일 .html 파일 저장</div>
                </button>
                ${state.shareToast ? `<div class="mn-toast">${esc(state.shareToast)}</div>` : ''}
              </div>` : ''}
          </div>
        </div>`;

      // 1) 데이터베이스 페이지 → db.js
      if (pg.page_type === 'database') {
        return `
          <div class="mn-page mn-wide mn-pg-db">
            ${topCrumbs}
            <div class="mn-title-row">
              <button id="mnIconBtn" class="mn-icon-btn" title="아이콘 변경">${esc(pg.icon)}</button>
              <input id="mnTitleIn" class="mn-title-in" value="${esc(pg.title)}" placeholder="제목 없음"/>
            </div>
            <div class="mn-db-wrap">${db.html(pg.id)}</div>
          </div>`;
      }

      // 2) 통역 용어집 페이지
      if (pg.page_type === 'glossary') {
        const cats = ['전체', ...new Set(state.glossary.map(g => g.category).filter(Boolean))];
        const q = state.glQuery.trim().toLowerCase();
        const list = state.glossary.filter(g => (state.glCat === '전체' || g.category === state.glCat) && (!q || `${g.category} ${g.ko} ${g.en} ${g.zh} ${g.note}`.toLowerCase().includes(q)));
        return `
          ${topCrumbs}
          <div class="mn-title-row">
            <button id="mnIconBtn" class="mn-icon-btn">${esc(pg.icon)}</button>
            <input id="mnTitleIn" class="mn-title-in" value="${esc(pg.title)}"/>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <input id="mnGlSearch" type="search" value="${esc(state.glQuery)}" placeholder="한글·영어·중국어 즉시 검색…" style="flex:1;min-width:180px;border:1px solid var(--mn-line);border-radius:9px;padding:7px 10px;font-size:13.5px"/>
            <div style="display:flex;gap:4px;flex-wrap:wrap">
              ${cats.map(c => `<button class="mn-btn ${state.glCat === c ? 'pri' : ''}" data-glcat="${esc(c)}">${esc(c)}</button>`).join('')}
            </div>
          </div>
          <div class="mn-pop-card" style="margin-bottom:12px">
            <div style="display:grid;grid-template-columns:100px 1fr 1fr 1fr 1fr auto;gap:6px" id="mnGlAddForm">
              <input id="glCatIn" placeholder="분야" style="border:1px solid var(--mn-line);border-radius:7px;padding:6px 8px;font-size:13px"/>
              <input id="glKoIn" placeholder="한국어" style="border:1px solid var(--mn-line);border-radius:7px;padding:6px 8px;font-size:13px"/>
              <input id="glEnIn" placeholder="English" style="border:1px solid var(--mn-line);border-radius:7px;padding:6px 8px;font-size:13px"/>
              <input id="glZhIn" placeholder="中文" style="border:1px solid var(--mn-line);border-radius:7px;padding:6px 8px;font-size:13px"/>
              <input id="glNoteIn" placeholder="메모" style="border:1px solid var(--mn-line);border-radius:7px;padding:6px 8px;font-size:13px"/>
              <button id="glAddBtn" class="mn-btn pri">추가</button>
            </div>
            <details style="margin-top:8px">
              <summary class="mn-hint" style="cursor:pointer">📥 엑셀 · 스프레드시트 일괄 붙여넣기 (분야, 한국어, 영어, 중국어, 메모)</summary>
              <textarea id="glBulkIn" placeholder="엑셀에서 5열(분야·한국어·영어·중국어·메모)을 복사해 그대로 붙여넣으세요" style="width:100%;min-height:80px;margin-top:6px;border:1px solid var(--mn-line);border-radius:8px;padding:8px;font-size:13px"></textarea>
              <button id="glBulkBtn" class="mn-btn soft" style="margin-top:6px">일괄 등록</button>
            </details>
          </div>
          <div class="mn-card-box"><div style="overflow-x:auto">
            <table class="mn-tbl">
              <thead><tr><th>분야</th><th>한국어</th><th>English</th><th>中文</th><th>메모</th><th></th></tr></thead>
              <tbody>
                ${list.map(r => `<tr><td><span style="background:var(--mn-bg2);padding:2px 7px;border-radius:6px;font-size:12px">${esc(r.category)}</span></td><td><b>${esc(r.ko)}</b></td><td>${esc(r.en)}</td><td>${esc(r.zh)}</td><td class="mn-hint">${esc(r.note)}</td><td><button class="mn-mini" data-delgl="${r.id}">✕</button></td></tr>`).join('') || `<tr><td colspan="6" class="mn-hint" style="text-align:center;padding:20px">검색 결과가 없습니다.</td></tr>`}
              </tbody>
            </table>
          </div></div>
          <div id="mnDropZone" style="margin-top:22px;padding-top:16px;border-top:1px solid var(--mn-soft);border-radius:12px">
            <div class="mn-blocks">${renderEditorBlocks(pg)}</div>
            <div class="mn-quick">
              <span class="mn-hint">+</span>
              <input id="mnQuickIn" placeholder="고객별 주의사항 줄글 작성 · /페이지로 고객별 페이지 추가 · /h2 · :체크 이모지"/>
              <button id="mnQuickEmoji" class="mn-mini" title="이모지 (Alt+E)">😊</button>
            </div>
            <div id="mnSlashMenu" class="mn-slash-menu" hidden>
              <button class="mn-slash-item" data-slash="page"><span><b>📄 고객별 하위 페이지 넣기</b></span><span class="cmd">/페이지</span></button>
              <button class="mn-slash-item" data-slash="h2"><span><b>H2 고객사/분야 제목</b></span><span class="cmd">/h2</span></button>
              <button class="mn-slash-item" data-slash="todo"><span>☑ 체크리스트</span><span class="cmd">/할일</span></button>
              <button class="mn-slash-item" data-slash="toggle"><span>▶ 토글</span><span class="cmd">/토글</span></button>
            </div>
          </div>`;
      }

      // 2-b) 아이디어 보드 (카드는 day_fields 의 ideas, 자세한 내용은 하위 페이지)
      if (pg.page_type === 'ideas') {
        const itag = x => `<span class="mn-itag" style="background:${ICATS[icat(x)]}">${esc(icat(x) || '분야 미정')}</span>`;
        const boardBody = state.ideaView === 'table'
          ? `<div class="mn-card-box"><div style="overflow-x:auto"><table class="mn-tbl"><thead><tr><th>#</th><th>아이디어</th><th>분야</th><th>구분</th><th>기한</th><th>수익화</th></tr></thead><tbody>${state.ideas.map((x, i) => `<tr class="clickable" data-iopen="${i}"><td>${i + 1}</td><td><b>${esc(ideaTitle(x))}</b></td><td>${itag(x)}</td><td>${esc(IGROUPS.find(g => g[0] === ideaGroup(x))[1])}</td><td>${esc(x.due || '')}</td><td class="mn-hint">${esc(x.money || '')}</td></tr>`).join('') || `<tr><td colspan="6" class="mn-hint" style="text-align:center;padding:24px">등록된 아이디어가 없습니다.</td></tr>`}</tbody></table></div></div>`
          : `<p class="mn-hint" style="margin:0 0 4px">카드를 끌면 순서와 묶음이 바뀝니다(폰은 ⠿ 를 잡고). 앞에 있을수록 우선입니다.</p>` + IGROUPS.map(([gk, gname]) => {
              const items = state.ideas.map((x, i) => [x, i]).filter(([x]) => ideaGroup(x) === gk);
              return `<div style="font-weight:700;margin:12px 0 6px;font-size:14px">${gname} <span class="mn-hint">${items.length}</span></div>
                <div class="mn-igrid" data-g="${gk}">${items.map(([x, i]) => `
                  <div class="mn-icard" data-icard="${i}" data-iopen="${i}" style="border-top:5px solid ${ICATS[icat(x)]}">
                    <div class="mn-itop">${itag(x)}${x.due ? `<span class="mn-ichip d">기한 ${esc(x.due)}</span>` : ''}<span class="mn-igrip" title="끌어서 옮기기">⠿</span></div>
                    <b style="font-size:14.5px">${esc(ideaTitle(x))}</b>
                    <div class="mn-hint mn-igist">${esc(ideaGist(x))}</div>
                    <button type="button" class="mn-btn soft mn-imore" data-iopen="${i}">자세히 보기</button>
                  </div>`).join('')}</div>`;
            }).join('');

        return `<div class="mn-page mn-wide">
          ${topCrumbs}
          <div class="mn-ihead">
            <div class="mn-title-row" style="margin:0;flex:1"><button id="mnIconBtn" class="mn-icon-btn">${esc(pg.icon)}</button><input id="mnTitleIn" class="mn-title-in" value="${esc(pg.title)}"/></div>
            <div style="display:flex;gap:6px">
              <button id="mnIdeaBoardBtn" class="mn-btn ${state.ideaView === 'board' ? 'pri' : ''}">보드</button>
              <button id="mnIdeaTblBtn" class="mn-btn ${state.ideaView === 'table' ? 'pri' : ''}">표</button>
              <button id="mnIdeaAdd" class="mn-btn soft">+ 새 아이디어</button>
            </div>
          </div>
          ${boardBody}</div>`;
      }

      // 2-c) 독서 · 책장 (기존 대시보드 settings.books 실시간 연동)
      if (pg.page_type === 'books') {
        const BOOK_COLORS = ['#C8FF1E', '#FFD166', '#9AD1F5', '#F7A8C4', '#B8E0A8', '#D7C4F2', '#FFB38A', '#A8E6E0'];
        const pad = n => String(n).padStart(2, '0');
        const isoD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const shiftD = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return isoD(d); };
        const today = isoD(new Date());
        const bkEnd = b => b.end || today;
        const mdot = s => (s ? `${+s.slice(5, 7)}/${+s.slice(8, 10)}` : '');
        const bkPeriod = b => (b.start ? `${mdot(b.start)} ~ ${b.end ? mdot(b.end) : '읽는 중'}` : '날짜 미정');
        const lum = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return 1; const n = parseInt(m[1], 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };

        const [ry, rm] = state.bookMonth.split('-').map(Number);
        const first = new Date(ry, rm - 1, 1), last = new Date(ry, rm, 0).getDate();
        const mStart = `${state.bookMonth}-01`, mEnd = `${state.bookMonth}-${pad(last)}`;
        const inMon = state.books.filter(b => b.start && b.start <= mEnd && bkEnd(b) >= mStart);
        let calWeeks = '<div class="wh">' + ['일', '월', '화', '수', '목', '금', '토'].map(w => `<span>${w}</span>`).join('') + '</div>';
        const s0 = new Date(first); s0.setDate(1 - first.getDay());
        for (let w = 0; w < 6; w++) {
          const ws = new Date(s0); ws.setDate(s0.getDate() + w * 7); const wsI = isoD(ws), weI = shiftD(wsI, 6);
          if (w > 0 && wsI > mEnd) break;
          let cells = '';
          for (let i = 0; i < 7; i++) { const d = shiftD(wsI, i); cells += `<span class="dn ${d.slice(0, 7) !== state.bookMonth ? 'out' : ''} ${d === today ? 'today' : ''}" style="grid-column:${i + 1}">${+d.slice(8)}</span>`; }
          let row = 2, bars = '';
          inMon.filter(b => b.start <= weI && bkEnd(b) >= wsI).forEach(b => {
            const a = b.start < wsI ? 0 : Math.round((new Date(b.start) - new Date(wsI)) / 864e5);
            const e = bkEnd(b) > weI ? 6 : Math.round((new Date(bkEnd(b)) - new Date(wsI)) / 864e5);
            const col = b.color || '#C8FF1E';
            bars += `<div class="bkbar" data-bkopen="${esc(b.id)}" style="grid-row:${row++};grid-column:${a + 1}/${e + 2};background:${esc(col)};color:${lum(col) < .5 ? '#fff' : '#1a1a1a'}">${esc(b.title || '제목 없음')}${b.end ? '' : ' · 읽는 중'}</div>`;
          });
          calWeeks += `<div class="wk">${cells}${bars}</div>`;
        }

        const sortedBooks = [...state.books].sort((a, b) => (!a.end ? 0 : 1) - (!b.end ? 0 : 1) || String(b.start || '').localeCompare(String(a.start || '')));
        const curBk = state.books.find(b => b.id === state.bookOpen);

        return `
          ${topCrumbs}
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">
            <div class="mn-title-row" style="margin:0;flex:1"><button id="mnIconBtn" class="mn-icon-btn">${esc(pg.icon)}</button><input id="mnTitleIn" class="mn-title-in" value="${esc(pg.title)}"/></div>
            <button id="mnBkAdd" class="mn-btn pri">+ 책 추가</button>
          </div>
          <div class="mn-card-box" style="padding:14px;margin-bottom:14px">
            <div class="mn-cal-hd" style="margin-bottom:6px">
              <div class="mn-cal-nav"><button id="mnBkPrev" class="mn-btn">◀</button><b>${ry}년 ${rm}월</b><button id="mnBkNext" class="mn-btn">▶</button></div>
              <span class="mn-hint">이번 달 ${inMon.length}권 · 다 읽은 책 ${inMon.filter(b => b.end && b.end <= mEnd && b.end >= mStart).length}권</span>
            </div>
            <div class="mn-bkcal">${calWeeks}</div>
          </div>
          <div class="mn-card-box" style="padding:14px;margin-bottom:14px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>책장</b><span class="mn-hint">총 ${sortedBooks.length}권 · 완독 ${sortedBooks.filter(b => b.end).length}권</span></div>
            <div class="mn-shelf">
              ${sortedBooks.map(b => {
                const col = b.color || '#C8FF1E', dark = lum(col) < .5;
                return `<button class="mn-bk ${b.id === state.bookOpen ? 'on' : ''}" data-bkopen="${esc(b.id)}">
                  <div class="cv ${b.img ? 'img' : ''}" style="background-color:${esc(col)};${b.img ? `background-image:url('${esc(b.img)}');` : ''}color:${dark ? '#fff' : '#111'}"><b>${esc(b.title || '제목 없음')}</b><small>${esc(b.author || '')}</small></div>
                  <div class="t">${esc(b.title || '제목 없음')}</div><div class="p">${bkPeriod(b)}</div>${b.end ? '' : '<span class="now">읽는 중</span>'}
                </button>`;
              }).join('') || '<span class="mn-hint">"+ 책 추가"를 눌러 첫 책을 기록해 보세요.</span>'}
            </div>
            <div class="mn-ledge"></div>
          </div>
          ${curBk ? `
            <div class="mn-card-box" style="padding:16px;display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
                <b style="font-size:16px">${esc(curBk.title)} · ${bkPeriod(curBk)}</b>
                <div style="display:flex;gap:6px;align-items:center">
                  <span class="mn-toast">${esc(state.bookMsg)}</span>
                  <button id="mnBkCopy" class="mn-btn pri">월부닷컴용 복사</button>
                  <button id="mnBkDel" class="mn-btn" style="color:var(--mn-bad)">삭제</button>
                </div>
              </div>
              <div class="mn-bkf">
                <label>책 제목<input data-bk="title" value="${esc(curBk.title || '')}"/></label>
                <label>지은이<input data-bk="author" value="${esc(curBk.author || '')}"/></label>
                <label>시작일<input type="date" data-bk="start" value="${esc(curBk.start || '')}"/></label>
                <label>완독일 (읽는 중이면 비움)<input type="date" data-bk="end" value="${esc(curBk.end || '')}"/></label>
                <label>표지 색<input data-bk="color" value="${esc(curBk.color || '#C8FF1E')}"/></label>
                <label>표지 이미지 주소<input data-bk="img" value="${esc(curBk.img || '')}" placeholder="https://..."/></label>
              </div>
              <div><b>읽으면서 메모</b> <span class="mn-hint">(복사 제외)</span><textarea class="mn-bkarea" data-bk="memo">${esc(curBk.memo || '')}</textarea></div>
              <div><b>1. 본 것</b><textarea class="mn-bkarea" data-bk="saw">${esc(curBk.saw || '')}</textarea></div>
              <div><b>2. 느낀 것</b><textarea class="mn-bkarea" data-bk="felt">${esc(curBk.felt || '')}</textarea></div>
              <div><b>3. 적용할 것</b><textarea class="mn-bkarea" data-bk="apply">${esc(curBk.apply || '')}</textarea></div>
              <div><b>총평</b><textarea class="mn-bkarea" style="min-height:80px" data-bk="total">${esc(curBk.total || '')}</textarea></div>
            </div>` : ''}`;
      }

      // 3) 일반 노션 페이지
      const propKeys = Object.keys(pg.props || {}).filter(k => !k.startsWith('_'));   // _ 로 시작하면 화면 설정값
      const hasSheet = (pg.blocks || []).some(bigSheet), split = isSplit(pg);
      const idea = ideaOfPage(pg.id);
      const ideaBar = !idea ? '' : `
          <div class="mn-ibar">
            <label>분야 <select data-ik="cat">${Object.keys(ICATS).map(k => `<option value="${k}" ${icat(idea) === k ? 'selected' : ''}>${k || '분야 미정'}</option>`).join('')}</select></label>
            <label>구분 <select data-ik="group">${IGROUPS.map(([g, n]) => `<option value="${g}" ${ideaGroup(idea) === g ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label>기한 <input data-ik="due" value="${esc(idea.due || '')}" placeholder="없음" style="width:96px"/></label>
            <label class="w">수익화 <input data-ik="money" value="${esc(idea.money || '')}" placeholder="없음"/></label>
          </div>`;
      return `
        <div id="mnDropZone" class="mn-page ${hasSheet ? 'mn-wide' : ''}" style="transition:background .15s">
          ${topCrumbs}
          <div class="mn-title-row">
            <button id="mnIconBtn" class="mn-icon-btn" title="아이콘 변경">${esc(pg.icon)}</button>
            <input id="mnTitleIn" class="mn-title-in" value="${esc(pg.title)}" placeholder="제목 없음"/>
          </div>
          ${ideaBar}
          ${state.pages[pg.parent_id]?.page_type === 'database' ? db.rowHtml(pg, state.pages[pg.parent_id]) : propKeys.length ? `
            <div class="mn-props">
              ${propKeys.map(k => `<div class="mn-prop-row"><label>${esc(k)}</label><input data-prop="${esc(k)}" value="${esc(pg.props[k])}"/></div>`).join('')}
            </div>` : ''}
          ${pg.props?._terms ? `
            <div class="mn-terms">
              <input id="mnTermQ" type="search" value="${esc(state.termQ || '')}" placeholder="🔍 용어 찾기 — 한글·영어·중국어 (모든 통역 건의 메모와 시트)"/>
              <button id="mnTermAdd" class="mn-btn pri">＋ 통역 건 추가</button>
            </div>
            <div id="mnTermHits">${hitsHtml(state.termQ, pg.id)}</div>` : ''}
          <div class="${split ? 'mn-split' : 'mn-nosplit'}">
          <div class="mn-split-l">
          <div class="mn-blocks">${renderEditorBlocks(pg, split ? 'memo' : '')}</div>
          <div class="mn-quick">
            <span class="mn-hint">+</span>
            <input id="mnQuickIn" placeholder="글을 입력하세요. 명령은 '/' · 파일은 끌어다 놓기"/>
            <button class="mn-mini" data-slash="todo" title="체크리스트 넣기 ([] 띄우기)">☑ 체크</button>
            <button class="mn-mini" data-slash="divider" title="구분선 넣기 (---)">― 구분선</button>
            <button id="mnSlashBtn" class="mn-mini" title="슬래시 블록 메뉴">/</button>
            <button id="mnPatBtn" class="mn-mini" title="나만의 패턴 관리">🧩</button>
            <button id="mnQuickEmoji" class="mn-mini" title="이모지 (Alt+E)">😊</button>
            <label class="mn-mini" title="PDF/사진 첨부" style="cursor:pointer">📎<input id="mnFileIn" type="file" accept=".pdf,image/*,.xlsx,.xls,.csv,.docx,.doc,.pptx,.ppt,.hwp,.hwpx,.txt,.zip" multiple hidden/></label>
          </div>
          <div id="mnSlashMenu" class="mn-slash-menu" hidden>
            <button class="mn-slash-item" data-slash="page"><span><b>📄 하위 페이지 넣기</b></span><span class="cmd">/페이지</span></button>
            <button class="mn-slash-item" data-slash="h1"><span><b>H1 큰 제목</b></span><span class="cmd">/h1</span></button>
            <button class="mn-slash-item" data-slash="h2"><span><b>H2 소제목</b></span><span class="cmd">/h2</span></button>
            <button class="mn-slash-item" data-slash="h3"><span><b>H3 작은 제목</b></span><span class="cmd">/h3</span></button>
            <button class="mn-slash-item" data-slash="todo"><span>☑ 체크리스트</span><span class="cmd">[] 띄우기</span></button>
            <button class="mn-slash-item" data-slash="divider"><span>― 구분선</span><span class="cmd">---</span></button>
            <button class="mn-slash-item" data-slash="li"><span>• 글머리 목록</span><span class="cmd">- 띄우기</span></button>
            <button class="mn-slash-item" data-slash="ol"><span>1. 번호 목록</span><span class="cmd">1. 띄우기</span></button>
            <button class="mn-slash-item" data-slash="quote"><span>❝ 인용</span><span class="cmd">&gt; 띄우기</span></button>
            <button class="mn-slash-item" data-slash="callout"><span>💡 콜아웃 (색 상자)</span><span class="cmd">/콜아웃</span></button>
            <button class="mn-slash-item" data-slash="cols2"><span>◫ 단 나누기 2개</span><span class="cmd">/2단</span></button>
            <button class="mn-slash-item" data-slash="cols3"><span>▥ 단 나누기 3개</span><span class="cmd">/3단</span></button>
            <button class="mn-slash-item" data-slash="link"><span>🔗 링크 카드</span><span class="cmd">/링크</span></button>
            <button class="mn-slash-item" data-slash="toggle"><span>▶ 토글 (접기/펼치기)</span><span class="cmd">/토글</span></button>
            <button class="mn-slash-item" data-slash="table"><span>▦ 표 추가</span><span class="cmd">/표</span></button>
            <button class="mn-slash-item" data-slash="sheet"><span>▤ 시트 (구글시트처럼)</span><span class="cmd">/시트</span></button>
            <button class="mn-slash-item" data-slash="db"><span>🗂️ 데이터베이스 (표·보드·캘린더)</span><span class="cmd">/db</span></button>
            ${state.patterns.length ? `<div class="mn-hint" style="padding:6px 10px 2px;font-weight:700;border-top:1px solid var(--mn-soft);margin-top:4px">🧩 내 패턴</div>` + state.patterns.map(p => `<button class="mn-slash-item" data-pat="${esc(p.trigger)}"><span><b>${esc(p.trigger)}</b> ${esc(p.label)}</span><span class="cmd">패턴</span></button>`).join('') : ''}
          </div>
          </div>
          ${split ? `<div class="mn-split-r">${renderEditorBlocks(pg, 'sheet')}<button class="mn-btn" data-slash="sheet">＋ 시트</button></div>` : ''}
          </div>
          <p class="mn-hint" style="margin-top:10px">💡 줄을 드래그하면 <b>H1·H2·H3 · 굵게 · 형광펜</b> 툴바가 뜹니다 (제목 H1–H3만 줄 배경색 변경 가능) · 왼쪽 <b>⋮⋮</b>로 블록 순서 이동 · 줄 안에서 <code>/</code> 로 명령 · 여러 줄을 끌어 선택해 <b>Ctrl+C·X·V</b> · <b>Ctrl+Z</b> 되돌리기 · <code>/수동광고</code> 등 내 패턴 입력 가능</p>
        </div>`;
    }

    function render() {
      if (pane && opts.onShow) { const cp = state.pages[state.currentId]; try { opts.onShow(cp ? cp.id : null, cp ? (cp.icon || '📄') + ' ' + (cp.title || '제목 없음') : ''); } catch (e) {} }
      if (window.MyPdf) MyPdf.hold();
      slashClose();
      db.close();
      const pg = state.pages[state.currentId];
      if (pg) histOf(pg.id);
      const favs = Object.values(state.pages).filter(p => p.is_fav && p.id !== 'p_adsense' && p.id !== 'p_somun');
      const adsOn = state.currentId === 'p_adsense' || (pg && isDescendant(pg.id, 'p_adsense'));
      const somunOn = state.currentId === 'p_somun' || (pg && isDescendant(pg.id, 'p_somun'));
      const sideY = container.querySelector('.mn-side')?.scrollTop || 0;
      container.innerHTML = `
        <div class="mn-root">
          <div class="mn-wrap">
            <div class="mn-grid ${state.sideOpen ? '' : 'no-side'}">
              ${state.sideOpen ? `
                <aside class="mn-side">
                  <div class="mn-side-top">
                    <button id="mnSideToggle" class="mn-ico-btn" title="사이드바 접기">«</button>
                    <button id="mnAddChildBtn" class="mn-ico-btn" title="새 페이지 넣기">+</button>
                  </div>
                  <div class="mn-hero-pair">
                    <button class="mn-hero-box ads ${adsOn ? 'on' : ''}" data-open="p_adsense">
                      <span class="em">🌐</span>
                      <span class="nm">애드센스</span>
                      <span class="sb">월부월백 · 강의</span>
                    </button>
                    <button class="mn-hero-box somun ${somunOn ? 'on' : ''}" data-open="p_somun">
                      <span class="em">📣</span>
                      <span class="nm">소문내기</span>
                      <span class="sb">메타 · 벤치마킹</span>
                    </button>
                  </div>
                  <input id="mnSideSearch" class="mn-search" type="search" value="${esc(state.search)}" placeholder="제목·내용·시트 검색"/>
                  <div id="mnHits" ${state.search.trim() ? '' : 'hidden'}>${hitsHtml(state.search)}</div>
                  <div id="mnTreeBox" ${state.search.trim() ? 'hidden' : ''}>
                  ${favs.length ? `<div class="mn-sec-hd"><span>즐겨찾기</span></div>` + favs.map(p => `<div class="mn-tree-item ${state.currentId === p.id ? 'on' : ''}" data-open="${esc(p.id)}" style="padding-left:28px"><span class="mn-tree-ico">${esc(p.icon)}</span><span class="mn-tree-title">${esc(p.title)}</span></div>`).join('') : ''}
                  <div class="mn-sec-hd" id="mnRootDrop" style="margin-top:8px">
                    <span title="끌어서 순서와 위치를 바꿀 수 있습니다">개인 페이지</span>
                    <button id="mnAddRootBtn" class="mn-mini" title="최상위 새 페이지">+</button>
                  </div>
                  ${renderTree(null, 0)}
                  </div>
                  <div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--mn-soft)">
                    <label class="mn-btn" style="width:100%;justify-content:center;font-size:12px">
                      📥 노션 백업 JSON 가져오기
                      <input id="mnImportJson" type="file" accept=".json" hidden/>
                    </label>
                  </div>
                </aside><div id="mnSideDim" class="mn-side-dim"></div><div class="mn-rail-gap"></div>` : `
                <div class="mn-collapsed-rail">
                  <button id="mnSideToggle" class="mn-ico-btn" title="사이드바 펼치기">»</button>
                  <button id="mnAddChildBtn" class="mn-ico-btn" title="새 페이지 넣기">+</button>
                </div>`}
              <main class="mn-main">${renderMain(pg)}</main>
            </div>
          </div>
        </div>`;
      const sideEl = container.querySelector('.mn-side');
      if (sideEl) sideEl.scrollTop = sideY;
      bindEvents();
      fillFiles(container, state.useLocalFallback ? null : sb);
      sheets.after();
      tables.after();
      fillTitles(pg);
      placeNote();
    }

    function bindEvents() {
      const pg = state.pages[state.currentId];
      const q = sel => container.querySelector(sel);

      q('#mnSideToggle')?.addEventListener('click', () => { state.sideOpen = !state.sideOpen; render(); });
      q('#mnSideDim')?.addEventListener('click', () => { state.sideOpen = false; render(); });
      q('#mnAddRootBtn')?.addEventListener('click', () => openPage(createPage(null, '새 페이지')));
      q('#mnAddChildBtn')?.addEventListener('click', () => {
        if (pg && (pg.page_type === 'page' || pg.page_type === 'database')) createPage(pg.id, '새 하위 페이지');
        else openPage(createPage(null, '새 페이지'));
      });
      q('#mnSlashBtn')?.addEventListener('click', () => { const m = q('#mnSlashMenu'); if (m) m.hidden = !m.hidden; });
      q('#mnPatBtn')?.addEventListener('click', openPatternModal);
      q('#mnEmojiBtn')?.addEventListener('click', () => openEmojiModal('insert'));
      q('#mnQuickEmoji')?.addEventListener('click', () => openEmojiModal('insert'));
      q('#mnIconBtn')?.addEventListener('click', () => openEmojiModal('icon'));
      q('#mnFileIn')?.addEventListener('change', e => { uploadFiles(e.target.files); e.target.value = ''; });
      q('#mnBackBtn')?.addEventListener('click', goBack);
      // 글자를 칠 때 화면을 다시 그리지 않는다(한글 조합이 끊기지 않게)
      q('#mnSideSearch')?.addEventListener('input', e => {
        state.search = e.target.value;
        const on = !!state.search.trim();
        q('#mnHits').innerHTML = hitsHtml(state.search);
        q('#mnHits').hidden = !on; q('#mnTreeBox').hidden = on;
      });
      q('#mnTermQ')?.addEventListener('input', e => { state.termQ = e.target.value; q('#mnTermHits').innerHTML = hitsHtml(state.termQ, pg.id); });
      q('#mnTermAdd')?.addEventListener('click', () => {
        const id = createPage(pg.id, '새 통역 건'), np = state.pages[id];
        np.icon = '🎧'; np.props = { _split: 1 };
        np.blocks.push(MySheet.create(uid('b'), '용어', ['한국어', 'English', '中文', '메모']));
        scheduleSavePage(id); openPage(id);
        const ti = q('#mnTitleIn'); ti?.focus(); ti?.select();
      });
      q('#mnSplitBtn')?.addEventListener('click', () => { pg.props = { ...pg.props, _split: isSplit(pg) ? 0 : 1 }; scheduleSavePage(pg.id); render(); });
      q('#mnImportJson')?.addEventListener('change', async e => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        try {
          const j = JSON.parse(await f.text());
          const list = Array.isArray(j) ? j : (j.pages || []);
          const n = await importPagesList(list);
          alert(`${n}개 페이지를 가져왔습니다!`);
          pickInitialPage();
          render();
        } catch (err) {
          alert('JSON 파일 형식을 확인해 주세요: ' + err.message);
        }
      });

      q('#mnTitleIn')?.addEventListener('input', e => {
        if (!pg) return;
        pg.title = e.target.value;
        scheduleSavePage(pg.id);
        const x = ideaOfPage(pg.id);
        if (x) { x.title = pg.title; clearTimeout(state.ideaTimer); state.ideaTimer = setTimeout(ideasChanged, 600); }
      });

      // 제목에서 엔터 → 본문 맨 위 새 줄로 (한글 조합 중 엔터는 무시)
      q('#mnTitleIn')?.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || !isEditablePage(pg)) return;
        e.preventDefault();
        pg.blocks = pg.blocks || [];
        const first = pg.blocks[0];
        const blank = first && first.type === 'text' && !first.row && !plainOf(first.html !== undefined ? first.html : first.text || '').trim();
        if (blank && focusBlock(first.id, true)) return;   // 첫 줄이 이미 빈 줄이면 거기로, 아니면 맨 위에 새 줄
        const nb = { id: uid('b'), type: 'text', html: '' };
        pg.blocks.unshift(nb);
        scheduleSavePage(pg.id);
        render();
        focusBlock(nb.id, true);
      });

      q('#mnLocBtn')?.addEventListener('click', async e => {
        if (!pg) return;
        const btn = e.currentTarget;
        const text = `노트 위치: ${getBreadcrumb(pg.id).map(c => c.title || '제목 없음').join(' > ')}\n${shareBaseUrl}#mn=${encodeURIComponent(pg.id)}`;
        try { await navigator.clipboard.writeText(text); } catch (err) { prompt('아래 글을 복사해 주세요.', text); return; }
        btn.textContent = '복사했습니다';
        setTimeout(() => { btn.textContent = '위치 복사'; }, 1800);
      });
      q('#mnFavBtn')?.addEventListener('click', () => { if (pg) { pg.is_fav = !pg.is_fav; scheduleSavePage(pg.id); render(); } });
      q('#mnShareBtn')?.addEventListener('click', () => { state.shareMenuOpen = !state.shareMenuOpen; render(); });
      q('#mnShareClose')?.addEventListener('click', () => { state.shareMenuOpen = false; render(); });
      q('#mnToggleShare')?.addEventListener('click', () => {
        if (!pg) return;
        pg.is_shared = !pg.is_shared;
        if (pg.is_shared && !pg.share_token) pg.share_token = uid('s');
        state.shareToast = pg.is_shared ? '✓ 실시간 공유 링크 활성화됨' : '실시간 공유 꺼짐';
        scheduleSavePage(pg.id);
        render();
      });
      q('#mnCopyShare')?.addEventListener('click', () => {
        if (!pg) return;
        const url = `${shareBaseUrl}?s=${pg.share_token}`;
        navigator.clipboard?.writeText(url).catch(() => {});
        state.shareToast = '✓ 링크를 복사했습니다!';
        render();
      });
      q('#mnExportHtml')?.addEventListener('click', () => pg && exportHtml(pg));

      q('#mnDelPageBtn')?.addEventListener('click', async () => {
        const card = pg && ideaOfPage(pg.id);
        if (!pg || !confirm(`"${pg.title}" 페이지를 삭제할까요?${card ? '\n아이디어 보드의 카드도 함께 지워집니다.' : ''}`)) return;
        const pid = pg.id;
        if (card) { state.ideas.splice(state.ideas.indexOf(card), 1); ideasChanged(); }
        const parentId = pg.parent_id;
        if (parentId && state.pages[parentId]?.blocks) {
          state.pages[parentId].blocks = state.pages[parentId].blocks.filter(b => !(b.type === 'child_page' && b.targetId === pid));
          scheduleSavePage(parentId);
        }
        delete state.pages[pid];
        await deletePageRemote(pid);
        state.currentId = parentId && state.pages[parentId] ? parentId : Object.keys(state.pages)[0] || null;
        render();
      });

      // 사이드바 클릭 & 드래그앤드롭 이동
      container.querySelectorAll('[data-open]').forEach(el => {
        el.addEventListener('click', () => openPage(el.dataset.open));
      });
      container.querySelectorAll('[data-exp]').forEach(el => {
        el.addEventListener('click', e => { e.stopPropagation(); state.expanded[el.dataset.exp] = !state.expanded[el.dataset.exp]; render(); });
      });
      container.querySelectorAll('[data-sidepane]').forEach(el => {
        el.addEventListener('click', e => { e.stopPropagation(); openPane(el.dataset.sidepane); });
      });
      container.querySelectorAll('[data-addchild]').forEach(el => {
        el.addEventListener('click', e => { e.stopPropagation(); createPage(el.dataset.addchild, '새 하위 페이지'); });
      });
      container.querySelectorAll('.mn-tree-item[data-pid]').forEach(el => {
        const pid = el.dataset.pid;
        el.addEventListener('click', e => { if (e.ctrlKey || e.metaKey) openPane(pid); else openPage(pid); });
        el.addEventListener('dragstart', e => { state.dragPageId = pid; e.dataTransfer.setData('text/plain', pid); setTimeout(() => dropShow(true), 0); });
        el.addEventListener('dragover', e => { if (state.dragPageId && state.dragPageId !== pid) { e.preventDefault(); el.classList.add('drop-target'); } });
        el.addEventListener('dragleave', () => el.classList.remove('drop-target'));
        el.addEventListener('drop', e => {
          e.preventDefault(); el.classList.remove('drop-target');
          if (state.dragPageId) { movePageInto(state.dragPageId, pid); state.dragPageId = null; }
        });
        el.addEventListener('dragend', () => { state.dragPageId = null; });
      });
      const rootDrop = q('#mnRootDrop');
      if (rootDrop) {
        rootDrop.addEventListener('dragover', e => { if (state.dragPageId) { e.preventDefault(); rootDrop.classList.add('drop-target'); } });
        rootDrop.addEventListener('dragleave', () => rootDrop.classList.remove('drop-target'));
        rootDrop.addEventListener('drop', e => {
          e.preventDefault(); rootDrop.classList.remove('drop-target');
          if (state.dragPageId) { movePageInto(state.dragPageId, null); state.dragPageId = null; }
        });
      }

      // DB 속성 & 행 추가 & 월간 캘린더 컨트롤
      container.querySelectorAll('[data-prop]').forEach(inp => {
        inp.addEventListener('input', () => { pg.props[inp.dataset.prop] = inp.value; scheduleSavePage(pg.id); });
      });

      // 본문 블록 편집 + :체크 이모지 즉시 변환
      function tryColonInEditable(el, bid) {
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        const node = range.startContainer;
        if (!node || node.nodeType !== 3) return;
        const before = node.textContent.slice(0, range.startOffset);
        const m = before.match(/:([가-힣a-zA-Z]+)([\s\u00A0:])$/);
        if (!m) return;
        const em = matchEmoji(m[1]);
        if (!em) return;
        const after = node.textContent.slice(range.startOffset);
        const rep = em + '\u00A0';
        node.textContent = before.slice(0, m.index) + rep + after;
        const nr = document.createRange();
        nr.setStart(node, m.index + rep.length);
        nr.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nr);
        const blk = pg.blocks.find(x => x.id === bid);
        if (blk) { blk.html = el.innerHTML; scheduleSavePage(pg.id); }
      }

      container.querySelectorAll('[data-mn-bid]').forEach(el => {
        const bid = el.dataset.mnBid;
        el.addEventListener('input', e => {
          const blk = pg.blocks.find(x => x.id === bid);
          if (blk) { blk.html = el.innerHTML; scheduleSavePage(pg.id, { key: bid }); }
          if (autoFormat(e, el, bid)) return;
          tryColonInEditable(el, bid);
          slashUpdate(el, bid);
        });
        el.addEventListener('compositionend', () => setTimeout(() => { if (el.isConnected) dashLine(el, bid); }, 0));   // 한글 자판으로 친 '-'
        el.addEventListener('keydown', slashKey);
        el.addEventListener('keydown', e => arrowMove(e, el));
        el.addEventListener('keydown', e => tabKey(e, el, bid));
        // 한글 조합이 끝난 뒤의 엔터까지 한 번만 잡히도록 keydown 대신 beforeinput 을 쓴다
        el.addEventListener('beforeinput', e => {
          if (e.inputType === 'insertParagraph') {
            e.preventDefault();
            const go = () => (slash ? slashPick(slash.idx) : dashLine(el, bid) || splitBlock(el, bid));
            if (e.isComposing) setTimeout(go, 0); else go();
          } else if (e.inputType === 'deleteContentBackward' && e.cancelable && !e.isComposing) {
            if (joinPrev(el, bid)) e.preventDefault();
          }
        });
        el.addEventListener('keyup', e => {
          if (e.key === ' ' || e.key === ':') tryColonInEditable(el, bid);
          if (slash && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) slashUpdate(el, bid);
        });
        el.addEventListener('blur', () => setTimeout(() => { if (slash && slash.el === el && document.activeElement !== el) slashClose(); }, 150));
      });
      state.selIds = state.selIds.filter(id => (pg?.blocks || []).some(b => b.id === id));
      applySel();

      const blkOf = id => pg.blocks.find(x => x.id === id);
      const on = (attr, ev, fn) => container.querySelectorAll(`[data-${attr}]`).forEach(el => el.addEventListener(ev, e => fn(blkOf(el.getAttribute('data-' + attr)), el, e)));
      const redo = () => { scheduleSavePage(pg.id); render(); };
      on('inl', 'click', b => { b.inline = b.inline ? 0 : 1; redo(); });
      on('callbg', 'click', b => { const k = Object.keys(CALL_BG); b.bg = k[(k.indexOf(b.bg || 'gray') + 1) % k.length]; redo(); });
      on('callico', 'click', b => { state.emojiBlk = b.id; openEmojiModal('callout'); });
      on('tocard', 'click', b => { const l = onlyLink(b); if (!l) return; b.type = 'bookmark'; b.url = l.url; b.title = l.title; delete b.html; delete b.ind; redo(); });
      on('tolink', 'click', b => { b.type = 'text'; b.html = `<a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.title || b.url)}</a>`; delete b.url; delete b.title; redo(); });
      on('ytplay', 'click', b => { state.ytPlay = b.id; render(); });
      on('bmt', 'input', (b, el) => { b.title = el.value; scheduleSavePage(pg.id, { key: 'bmt:' + b.id }); });
      const setUrl = (b, v) => { v = v.trim(); if (v && !/^https?:/i.test(v) && /^[\w-]+(\.[\w-]+)+/.test(v)) v = 'https://' + v; try { new URL(v); } catch (e) { return; } if (safeUrl(v)) { b.url = v; redo(); } };
      on('bmurl', 'keydown', (b, el, e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); setUrl(b, el.value); } });
      on('bmurl', 'paste', (b, el, e) => { const v = e.clipboardData?.getData('text/plain') || ''; if (safeUrl(v.trim())) { e.preventDefault(); setUrl(b, v); } });

      container.querySelectorAll('[data-todo]').forEach(chk => {
        chk.addEventListener('change', () => {
          const blk = pg.blocks.find(x => x.id === chk.dataset.todo);
          if (blk) { blk.checked = chk.checked; scheduleSavePage(pg.id); render(); }
        });
      });
      container.querySelectorAll('[data-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const blk = pg.blocks.find(x => x.id === btn.dataset.toggle);
          if (blk) { blk.open = !blk.open; scheduleSavePage(pg.id); render(); }
        });
      });
      container.querySelectorAll('[data-mn-tgb]').forEach(el => {
        el.addEventListener('input', () => {
          const blk = pg.blocks.find(x => x.id === el.dataset.mnTgb);
          if (blk) { blk.body = el.innerText; scheduleSavePage(pg.id, { key: 'tg:' + blk.id }); }
        });
      });
      // 블록 왼쪽 ⋮⋮ 드래그 순서 이동
      container.querySelectorAll('.mn-handle[data-dragblk]').forEach(h => {
        const bid = h.dataset.dragblk;
        h.addEventListener('dragstart', e => {
          state.dragBlkId = bid;
          e.dataTransfer.setData('text/plain', bid);
          e.dataTransfer.effectAllowed = 'move';
          h.closest('.mn-blk')?.classList.add('dragging'); container.classList.add('mn-dragging');
        });
        h.addEventListener('dragend', () => {
          state.dragBlkId = null;
          container.classList.remove('mn-dragging');
          container.querySelectorAll('.mn-blk').forEach(el => el.classList.remove('dragging', 'drag-over-top', 'drag-over-bot', 'drag-over-right'));
        });
      });
      const beside = (e, rect) => e.clientX > rect.right - Math.min(120, rect.width * 0.22);   // 오른쪽 끝에 놓으면 나란히
      container.querySelectorAll('.mn-blk[data-blkrow]').forEach(row => {
        const tid = row.dataset.blkrow;
        row.addEventListener('dragover', e => {
          if (!state.dragBlkId || state.dragBlkId === tid) return;
          e.preventDefault();
          const rect = row.getBoundingClientRect();
          const after = (e.clientY - rect.top) > rect.height / 2, side = beside(e, rect);
          row.classList.toggle('drag-over-right', side);
          row.classList.toggle('drag-over-bot', after && !side);
          row.classList.toggle('drag-over-top', !after && !side);
        });
        row.addEventListener('dragleave', () => row.classList.remove('drag-over-top', 'drag-over-bot', 'drag-over-right'));
        row.addEventListener('drop', e => {
          if (!state.dragBlkId || state.dragBlkId === tid) return;
          e.preventDefault();
          const rect = row.getBoundingClientRect();
          const after = (e.clientY - rect.top) > rect.height / 2;
          const fromId = state.dragBlkId;
          container.classList.remove('mn-dragging');
          state.dragBlkId = null;
          row.classList.remove('drag-over-top', 'drag-over-bot', 'drag-over-right');
          if (beside(e, rect)) placeBeside(pg, fromId, tid); else moveBlockOrder(pg, fromId, tid, after);
        });
      });

      container.querySelectorAll('[data-delblk]').forEach(btn => {
        btn.addEventListener('click', () => {
          pg.blocks = pg.blocks.filter(x => x.id !== btn.dataset.delblk);
          scheduleSavePage(pg.id); render();
        });
      });
      container.querySelectorAll('[data-addrow]').forEach(btn => {
        btn.addEventListener('click', () => {
          const blk = pg.blocks.find(x => x.id === btn.dataset.addrow);
          if (blk) { blk.rows.push(blk.headers.map(() => '')); scheduleSavePage(pg.id); render(); }
        });
      });

      // 하단 슬래시 입력창
      const qi = q('#mnQuickIn');
      function addSlashBlock(k) {
        if (!pg || (pg.page_type !== 'page' && pg.page_type !== 'glossary')) return;
        pg.blocks = pg.blocks || [];
        if (k === 'page') { createPage(pg.id, '새 하위 페이지'); return; }
        if (k === 'db') { createPage(pg.id, '새 데이터베이스', 'database'); pg.blocks[pg.blocks.length - 1].inline = 1; scheduleSavePage(pg.id); render(); return; }
        if (k === 'h1') pg.blocks.push({ id: uid('b'), type: 'h1', html: '새 큰 제목' });
        if (k === 'h2') pg.blocks.push({ id: uid('b'), type: 'h2', html: '새 소제목' });
        if (k === 'h3') pg.blocks.push({ id: uid('b'), type: 'h3', html: '새 작은 제목' });
        if (k === 'toggle') pg.blocks.push({ id: uid('b'), type: 'toggle', open: true, title: '새 토글', body: '내용 입력' });
        if (k === 'table') pg.blocks.push({ id: uid('b'), type: 'table', caption: '표', headers: ['항목', '내용', '비고'], rows: [['', '', '']] });
        if (['todo', 'li', 'ol', 'quote', 'callout', 'cols2', 'cols3', 'link'].includes(k)) {
          const arr = newBlocks(k);
          if (k === 'todo') arr[0].checked = false;
          pg.blocks.push(...arr); scheduleSavePage(pg.id); render();
          if (k === 'link') container.querySelector(`[data-bmurl="${arr[0].id}"]`)?.focus(); else focusBlock(arr[0].id, true);
          return;
        }
        if (k === 'sheet') pg.blocks.push(MySheet.create(uid('b')));
        if (k === 'divider') {
          const nb = newBlocks('text')[0];
          pg.blocks.push({ id: uid('b'), type: 'divider' }, nb); scheduleSavePage(pg.id); render(); focusBlock(nb.id, true);
          return;
        }
        scheduleSavePage(pg.id); render();
      }
      // 입력줄을 누르면 맨 아래에 진짜 본문 줄이 생긴다(서식 막대·'/'·붙여넣기가 똑같이 된다)
      if (qi) {
        qi.addEventListener('mousedown', e => { e.preventDefault(); clearSel(); startLastLine(); });
        qi.addEventListener('focus', () => setTimeout(startLastLine, 0));
      }
      container.querySelectorAll('[data-slash]').forEach(btn => btn.addEventListener('click', () => addSlashBlock(btn.dataset.slash)));
      container.querySelectorAll('[data-pat]').forEach(btn => btn.addEventListener('click', () => {
        const pat = state.patterns.find(p => p.trigger === btn.dataset.pat);
        if (pat) insertPatternIntoPage(pg, pat);
      }));

      // 파일 드롭 & Ctrl+V 이미지 붙여넣기
      const dz = q('#mnDropZone');
      if (dz) {
        dz.addEventListener('dragover', e => { if (!state.dragPageId && !state.dragBlkId) { e.preventDefault(); dz.classList.add('mn-drop-active'); } });
        dz.addEventListener('dragleave', () => dz.classList.remove('mn-drop-active'));
        dz.addEventListener('drop', e => {
          if (state.dragPageId || state.dragBlkId) return;
          e.preventDefault(); dz.classList.remove('mn-drop-active');
          uploadFiles(e.dataTransfer.files);
        });
        dz.addEventListener('paste', e => {
          const items = e.clipboardData?.items;
          if (!items) return;
          const imgs = [];
          for (const it of items) if (it.type.startsWith('image/')) imgs.push(it.getAsFile());
          if (!imgs.length) return;
          e.preventDefault();
          const t = e.target && e.target.closest ? e.target : null;
          const host = t && t.closest('[data-mn-bid]'), rowEl = t && t.closest('.mn-blocks .mn-blk[data-blkrow]');
          let at = null;
          if (state.selIds.length) {
            const pgb = (state.pages[state.currentId] || {}).blocks || [];
            const last = Math.max(...state.selIds.map(id => pgb.findIndex(b => b.id === id)));
            if (last >= 0) at = { id: pgb[last].id };
          } else if (host) at = { id: host.dataset.mnBid, empty: !host.textContent.replace(/\u00A0/g, ' ').trim() };
          else if (rowEl) at = { id: rowEl.dataset.blkrow };
          uploadFiles(imgs, at);
        });
      }

      // 통역 용어집 이벤트
      q('#mnGlSearch')?.addEventListener('input', e => { state.glQuery = e.target.value; render(); q('#mnGlSearch')?.focus(); });
      container.querySelectorAll('[data-glcat]').forEach(b => b.addEventListener('click', () => { state.glCat = b.dataset.glcat; render(); }));
      q('#glAddBtn')?.addEventListener('click', () => {
        const ko = q('#glKoIn').value.trim(), en = q('#glEnIn').value.trim(), zh = q('#glZhIn').value.trim();
        if (!ko && !en && !zh) return;
        addGlossaryRow({ category: q('#glCatIn').value.trim() || '공통', ko, en, zh, note: q('#glNoteIn').value.trim() });
      });
      q('#glBulkBtn')?.addEventListener('click', async () => {
        const n = await importGlossaryText(q('#glBulkIn').value);
        if (n) alert(`${n}개 용어를 등록했습니다.`);
      });
      container.querySelectorAll('[data-delgl]').forEach(b => b.addEventListener('click', () => deleteGlossaryRow(Number(b.dataset.delgl))));

      // 아이디어 보드 이벤트
      q('#mnIdeaBoardBtn')?.addEventListener('click', () => { state.ideaView = 'board'; render(); });
      q('#mnIdeaTblBtn')?.addEventListener('click', () => { state.ideaView = 'table'; render(); });
      q('#mnIdeaAdd')?.addEventListener('click', () => {
        const title = prompt('새 아이디어 제목을 입력해 주세요');
        if (!title || !title.trim()) return;
        state.ideas.unshift({ title: title.trim(), cat: '애드센스', group: 'later', due: '', money: '' });
        openIdea(0);
      });
      container.querySelectorAll('[data-iopen]').forEach(el => el.addEventListener('click', e => { e.stopPropagation(); openIdea(Number(el.dataset.iopen)); }));
      container.querySelectorAll('.mn-icard').forEach(el => el.addEventListener('pointerdown', ideaDragStart));
      container.querySelectorAll('.mn-ibar [data-ik]').forEach(el => el.addEventListener('change', () => {
        const x = pg && ideaOfPage(pg.id);
        if (x) { x[el.dataset.ik] = el.value; ideasChanged(); }
      }));

      // 독서 · 책장 이벤트
      q('#mnBkPrev')?.addEventListener('click', () => { const [y, m] = state.bookMonth.split('-').map(Number); const d = new Date(y, m - 2, 1); state.bookMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; render(); });
      q('#mnBkNext')?.addEventListener('click', () => { const [y, m] = state.bookMonth.split('-').map(Number); const d = new Date(y, m, 1); state.bookMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; render(); });
      container.querySelectorAll('[data-bkopen]').forEach(el => el.addEventListener('click', () => { state.bookOpen = el.dataset.bkopen; state.bookMsg = ''; render(); }));
      q('#mnBkAdd')?.addEventListener('click', () => {
        const t = prompt('책 제목을 적어 주세요');
        if (!t || !t.trim()) return;
        const BOOK_COLORS = ['#C8FF1E', '#FFD166', '#9AD1F5', '#F7A8C4', '#B8E0A8', '#D7C4F2', '#FFB38A', '#A8E6E0'];
        const b = { id: 'b' + Date.now().toString(36), title: t.trim(), author: '', start: new Date().toISOString().slice(0, 10), end: '', color: BOOK_COLORS[state.books.length % BOOK_COLORS.length], img: '', memo: '', saw: '', felt: '', apply: '', total: '' };
        state.books.push(b);
        state.bookOpen = b.id;
        state.bookMonth = b.start.slice(0, 7);
        saveBooksRemote(); render();
      });
      q('#mnBkDel')?.addEventListener('click', () => {
        const cur = state.books.find(b => b.id === state.bookOpen);
        if (!cur || !confirm(`"${cur.title}" 기록을 지울까요?`)) return;
        state.books = state.books.filter(b => b.id !== state.bookOpen);
        state.bookOpen = null;
        saveBooksRemote(); render();
      });
      q('#mnBkCopy')?.addEventListener('click', async () => {
        const b = state.books.find(x => x.id === state.bookOpen);
        if (!b) return;
        const head = [b.title, b.author].filter(Boolean).join(' / ');
        const parts = [['읽은 책', head], ['1. 본 것', b.saw], ['2. 느낀 것', b.felt], ['3. 적용할 것', b.apply], ['총평', b.total]].filter(([, v]) => String(v || '').trim());
        const txt = parts.map(([h, v]) => h + '\n' + v).join('\n\n');
        await navigator.clipboard?.writeText(txt).catch(() => {});
        state.bookMsg = '복사했습니다!'; render();
        setTimeout(() => { state.bookMsg = ''; render(); }, 2000);
      });
      container.querySelectorAll('[data-bk]').forEach(el => {
        el.addEventListener('change', () => {
          const b = state.books.find(x => x.id === state.bookOpen);
          if (!b) return;
          b[el.dataset.bk] = el.value;
          saveBooksRemote();
          if (['title', 'author', 'start', 'end', 'color', 'img'].includes(el.dataset.bk)) render();
        });
      });
    }

    // 창을 좁히면 목록을 접고, 넓히면 다시 편다
    let narrow = window.innerWidth <= 780;
    window.addEventListener('resize', () => {
      const now = window.innerWidth <= 780;
      if (now === narrow) return;
      narrow = now;
      if (pane) return;
      if (state.sideOpen === now) { state.sideOpen = !now; render(); }
      dockLayout();
    });

    // ---------- 나란히 보기(옆 창) ----------
    // 다른 창이 고친 페이지를 내가 보고 있으면(또는 제목·위치가 바뀌었으면) 다시 그린다
    const sigOf = p => p ? [p.title, p.icon, p.parent_id, p.sort_order, p.is_fav].join('|') : '';
    const seen = {};
    let peerTimer = null;
    hub.subs.push({ me, fn(id) {
      const s = sigOf(state.pages[id]);
      const tree = seen[id] !== undefined && seen[id] !== s;
      seen[id] = s;
      if (!pane) split.panes.forEach(p => { const pg = state.pages[p.pid]; if (p.pid === id && pg) p.el.querySelector('.mn-pane-ttl').textContent = (pg.icon || '📄') + ' ' + (pg.title || '제목 없음'); });
      if (pane && !state.pages[state.currentId]) { if (opts.onGone) opts.onGone(); return; }
      if (id !== state.currentId && !(tree && !pane) && !(tree && state.pages[id] && state.pages[id].parent_id === state.currentId)) return;
      clearTimeout(peerTimer);
      peerTimer = setTimeout(() => {
        const a = document.activeElement;
        if (document.hasFocus() && a && a.tagName !== 'IFRAME' && a !== document.body && container.contains(a)) return;   // 내가 쓰는 중이면 건드리지 않는다
        render();
      }, 500);
    } });
    if (pane) window.addEventListener('pagehide', () => { hub.subs = hub.subs.filter(x => x.me !== me); });

    const PANE_KEY = 'mn_panes_v1', PANE_MAX = 3;
    const split = { panes: [], w: 46, dock: null, drop: null };
    const wide = () => window.innerWidth > 780;
    function paneSave() { try { localStorage.setItem(PANE_KEY, JSON.stringify({ ids: split.panes.map(p => p.pid), w: split.w, fs: split.panes.map(p => p.f) })); } catch (e) {} }
    function dockLayout() {
      if (pane) return;
      const on = !!split.dock && split.panes.length > 0 && !container.hidden && wide();
      if (split.dock) {
        split.dock.hidden = !on;
        split.dock.style.width = split.w + 'vw';
        split.dock.style.top = container.style.getPropertyValue('--mn-top') || '47px';
      }
      container.style.paddingRight = on ? split.w + 'vw' : '';
    }
    function dockEnsure() {
      if (split.dock) return;
      const d = document.createElement('div');
      d.className = 'mn-dock';
      d.innerHTML = '<div class="mn-dock-grip" title="끌어서 폭 조절"></div><div class="mn-dock-panes"></div>';
      document.body.appendChild(d);
      split.dock = d;
      d.querySelector('.mn-dock-grip').addEventListener('mousedown', e => {
        e.preventDefault();
        const shield = document.createElement('div');
        shield.className = 'mn-dock-shield';
        document.body.appendChild(shield);
        const move = ev => { split.w = Math.min(75, Math.max(22, Math.round((window.innerWidth - ev.clientX) / window.innerWidth * 1000) / 10)); dockLayout(); };
        const up = () => { shield.remove(); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); paneSave(); };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
      });
      new MutationObserver(dockLayout).observe(container, { attributes: true, attributeFilter: ['hidden', 'style'] });
    }
    function closePane(p) {
      split.panes = split.panes.filter(x => x !== p);
      p.el.remove();
      paneSave();
      dockLayout();
    }
    function openPane(pid, quiet) {
      if (pane || !state.pages[pid]) return;
      if (!wide()) { openPage(pid); return; }
      const had = split.panes.find(p => p.pid === pid);
      if (had) { had.el.classList.remove('flash'); void had.el.offsetWidth; had.el.classList.add('flash'); return; }
      if (split.panes.length >= PANE_MAX) closePane(split.panes[0]);
      dockEnsure();
      const el = document.createElement('div');
      el.className = 'mn-pane';
      el.innerHTML = '<div class="mn-pane-hd"><span class="mn-pane-ttl"></span><button type="button" class="mn-pane-btn" data-act="main" title="왼쪽 큰 창에서 열기">⇤</button><button type="button" class="mn-pane-btn" data-act="close" title="이 창 닫기">✕</button></div><div class="mn-pane-grip" title="끌어서 옆 창끼리 폭 조절"></div>';
      const frame = document.createElement('iframe');
      frame.title = '옆 창';
      const p = { pid, el, frame, f: split.panes.length ? split.panes.reduce((a, x) => a + x.f, 0) / split.panes.length : 1 };
      el.style.flexGrow = p.f;
      el.querySelector('.mn-pane-grip').addEventListener('mousedown', e => {
        const prev = split.panes[split.panes.indexOf(p) - 1];
        if (!prev) return;
        e.preventDefault();
        const shield = document.createElement('div');
        shield.className = 'mn-dock-shield';
        document.body.appendChild(shield);
        const left = prev.el.getBoundingClientRect().left, sumW = p.el.getBoundingClientRect().right - left, sumF = prev.f + p.f;
        const min = Math.min(140, sumW / 2);
        const move = ev => {
          const w = Math.min(sumW - min, Math.max(min, ev.clientX - left));
          prev.f = Math.round(sumF * w / sumW * 1000) / 1000; p.f = Math.round((sumF - prev.f) * 1000) / 1000;
          prev.el.style.flexGrow = prev.f; p.el.style.flexGrow = p.f;
        };
        const up = () => { shield.remove(); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); paneSave(); };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
      });
      el.appendChild(frame);
      el.querySelector('.mn-pane-ttl').textContent = (state.pages[pid].icon || '📄') + ' ' + (state.pages[pid].title || '');
      el.querySelector('[data-act="close"]').addEventListener('click', () => closePane(p));
      el.querySelector('[data-act="main"]').addEventListener('click', () => { const id = p.pid; closePane(p); openPage(id); });
      split.dock.querySelector('.mn-dock-panes').appendChild(el);
      split.panes.push(p);
      frame.src = new URL('pane.html?v=' + PANE_VER + '#mn=' + encodeURIComponent(pid), shareBaseUrl).href;
      if (!quiet) paneSave();
      dockLayout();
    }
    // 옆 창(iframe)이 부른다
    hub.sb = sb; hub.user = user;
    if (!pane) {
      hub.paneShow = (win, id, title) => {
        const p = split.panes.find(x => x.frame.contentWindow === win);
        if (!p || !id) return;
        p.el.querySelector('.mn-pane-ttl').textContent = title;
        if (p.pid !== id) { p.pid = id; paneSave(); }
      };
      hub.paneGone = win => { const p = split.panes.find(x => x.frame.contentWindow === win); if (p) closePane(p); };
    }
    // 목록에서 페이지를 끌면 오른쪽에 놓는 자리가 나타난다
    function dropShow(on) {
      if (pane || !wide()) return;
      if (!on) { if (split.drop) split.drop.hidden = true; return; }
      if (!split.drop) {
        const z = document.createElement('div');
        z.className = 'mn-split-drop';
        z.innerHTML = '<div>◫ 여기에 놓으면<br>옆 창으로 열립니다</div>';
        z.addEventListener('dragover', e => { if (state.dragPageId) { e.preventDefault(); z.classList.add('over'); } });
        z.addEventListener('dragleave', () => z.classList.remove('over'));
        z.addEventListener('drop', e => { e.preventDefault(); const id = state.dragPageId; state.dragPageId = null; dropShow(false); if (id) openPane(id); });
        document.body.appendChild(z);
        split.drop = z;
        document.addEventListener('dragend', () => dropShow(false), true);
        document.addEventListener('drop', () => setTimeout(() => dropShow(false), 0), true);
      }
      const dockOn = split.dock && !split.dock.hidden;
      split.drop.classList.remove('over');
      split.drop.style.top = container.style.getPropertyValue('--mn-top') || '47px';
      split.drop.style.width = (dockOn ? split.w : 36) + 'vw';
      split.drop.hidden = false;
    }

    await loadData();
    render();
    resume();
    if (!pane && wide()) {
      try {
        const sv = JSON.parse(localStorage.getItem(PANE_KEY)) || {};
        if (sv.w >= 22 && sv.w <= 75) split.w = sv.w;
        (sv.ids || []).slice(0, PANE_MAX).forEach(id => openPane(id, true));
        if (Array.isArray(sv.fs) && sv.fs.length === split.panes.length && sv.fs.every(f => f > 0.05 && f < 20)) split.panes.forEach((p, i) => { p.f = sv.fs[i]; p.el.style.flexGrow = p.f; });
      } catch (e) {}
    }
    return { reload: loadData, openPage, resume, mark: () => { placeNote(); placeSave(); } };   // mark: 노트 탭을 떠나기 직전에 부른다
  }

  window.MyNotion = { mount, renderShared };
})();
