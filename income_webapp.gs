/**
 * 수입결산 시트 ↔ 기록 화면 연결 (2026-12-09)
 * 시트 "2026 수입결산"의 [확장 프로그램 > Apps Script]에 붙여넣고 웹 앱으로 배포한다.
 * 기록 화면이 로그인 토큰을 보내면 Supabase 에 물어 본인인지 확인한 뒤에만 응답한다(비밀 키 없음).
 * 원본은 ads-hub/record/income_webapp.gs — 고치면 시트 쪽도 다시 붙여넣고 새 버전으로 배포한다.
 */
const SB_URL = 'https://bldfhpfjoqpuvvyugnyk.supabase.co';
const SB_KEY = 'sb_publishable_Kw59bnE5Fx4Kld18kY6VjA_cfbPSqBH';   // 공개용 키
const OWNER = '3fdc0056-9d0d-4cb3-987f-f817cfd223e6';              // 기록 화면 로그인 계정 번호
const TAB = '업무내역';

function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    if (!isOwner_(req.token)) out = { ok: false, error: 'auth' };
    else if (req.action === 'confirm') out = confirm_(req);
    else out = data_();
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function isOwner_(token) {
  if (!token) return false;
  const cache = CacheService.getScriptCache();
  const key = 'tk' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  if (cache.get(key) === '1') return true;
  const r = UrlFetchApp.fetch(SB_URL + '/auth/v1/user', {
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return false;
  const ok = JSON.parse(r.getContentText()).id === OWNER;
  if (ok) cache.put(key, '1', 300);
  return ok;
}

function cols_(head) {
  const c = {};
  head.forEach((h, i) => { c[String(h).replace(/\s+/g, '')] = i; });
  return c;
}

function data_() {
  const ss = SpreadsheetApp.getActive();
  const v = ss.getSheetByName(TAB).getDataRange().getDisplayValues();
  const c = cols_(v[0]);
  const items = [];
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (!r[c['거래처']] || String(r[c['월']]).indexOf('합계') >= 0) continue;
    items.push({
      row: i + 1, month: r[c['월']], day: r[c['일']], client: r[c['거래처']], desc: r[c['내용']],
      income: r[c['실제소득']], state: r[c['업무상태']], paid: r[c['입금완료']] === 'TRUE',
      paidDate: r[c['입금확인일']], amount: r[c['금액상태']]
    });
  }
  const pick = (name, range) => { const s = ss.getSheetByName(name); return s ? s.getRange(range).getDisplayValues() : []; };
  return { ok: true, items: items, monthly: pick('월별 수입 요약', 'A1:D13'), years: pick('대시보드', 'A4:G16'), clients: pick('대시보드', 'H4:I40') };
}

function confirm_(req) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(TAB);
    const c = cols_(sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0]);
    const row = Number(req.row);
    if (!(row >= 2 && row <= sh.getLastRow())) return { ok: false, error: 'row' };
    const cur = sh.getRange(row, 1, 1, sh.getLastColumn()).getDisplayValues()[0];
    // 그 사이 시트 줄이 밀렸으면 엉뚱한 건에 표시하지 않는다
    if (cur[c['거래처']] !== req.client || cur[c['내용']] !== req.desc) return { ok: false, error: 'moved' };
    const paid = req.paid !== false;
    const day = paid ? Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd') : '';
    sh.getRange(row, c['입금완료'] + 1).setValue(paid);
    sh.getRange(row, c['입금확인일'] + 1).setValue(day);
    return { ok: true, row: row, paid: paid, paidDate: day };
  } finally {
    lock.releaseLock();
  }
}
