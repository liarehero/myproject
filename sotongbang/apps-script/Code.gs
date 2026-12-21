/****************************************************
 * 진형쌤 소통방 — 학생·학부모 기명 채팅 (Google Apps Script)
 *  - 1:1 비공개 대화 + 단체방 + 상단 공지
 *  - 대화는 이 스프레드시트(Messages, Users 시트)에 저장
 *
 * [처음 한 번]
 *  1) 아래 CONFIG와 setup() 안의 관리자 비밀번호를 바꾼다
 *  2) 위 메뉴에서 함수 'setup' 선택 → 실행 (권한 허용)
 *     이어서 'testNotify' 실행 → 메일 권한 허용, 테스트 메일 도착 확인
 *  3) 배포 > 새 배포 > 웹 앱 / 실행: 나 / 액세스: 모든 사용자
 *  4) 나온 웹앱 URL(…/exec)을 GitHub의 sotongbang/config.js 에 붙여넣기
 *     학생·학부모: https://liarehero.github.io/myproject/sotongbang/
 *     선생님:     https://liarehero.github.io/myproject/sotongbang/admin.html
 ****************************************************/

const CONFIG = {
  TITLE: '진형쌤 소통방',
  TEACHER_NAME: '이진형 선생님',
  REQUIRE_PIN: true,      // true: 처음 들어올 때 본인이 4자리 번호를 정함 (다른 사람이 이름만 쳐서 1:1 대화를 엿보는 것 방지)
  MAX_LEN: 1000,          // 메시지 최대 글자 수
  MAX_PER_ROOM: 300,      // 화면에 불러올 최근 메시지 수
  SESSION_SEC: 21600,     // 로그인 유지 시간(초) — 6시간
  NOTIFY_EMAIL: true,     // 새 메시지가 오면 선생님 지메일로 알림
  NOTIFY_PUBLIC: true,    // 단체방 글도 알림 받기
  NOTIFY_GAP_MIN: 10,     // 같은 대화방 알림은 10분에 한 번만 (메일 폭탄 방지)
  QUIET_HOURS: [22, 7]    // 밤 10시~아침 7시엔 메일 안 보냄 (끄려면 null)
};

const SH_MSG = 'Messages';
const SH_USER = 'Users';
const MSG_COLS = 8; // id, 시각, 방, 역할, 이름, 내용, 선생님읽음, 삭제

/* ---------- 최초 설정 ---------- */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SS_ID', ss.getId());
  if (!props.getProperty('SALT')) props.setProperty('SALT', Utilities.getUuid());

  // ▼ 선생님 관리자 비밀번호 (꼭 바꾸세요)
  props.setProperty('ADMIN_PW', 'change-me-1234');

  let m = ss.getSheetByName(SH_MSG);
  if (!m) m = ss.insertSheet(SH_MSG);
  if (m.getLastRow() === 0) {
    m.appendRow(['id', '시각', '방', '역할', '이름', '내용', '선생님읽음', '삭제']);
    m.setFrozenRows(1);
  }
  let u = ss.getSheetByName(SH_USER);
  if (!u) u = ss.insertSheet(SH_USER);
  if (u.getLastRow() === 0) {
    u.appendRow(['key', '역할', '학년반', '이름', 'PIN(암호화)', '최초접속']);
    u.setFrozenRows(1);
  }
  Logger.log('설정 완료. 이제 배포 > 새 배포 > 웹 앱으로 배포하세요.');
}

/* ---------- API (GitHub Pages 화면이 여기로 요청) ---------- */
const API_FUNCS = {
  getInfo: getInfo, userLogin: userLogin, userFetch: userFetch, userSend: userSend,
  adminLogin: adminLogin, adminFetch: adminFetch, adminThread: adminThread, adminSend: adminSend,
  adminDelete: adminDelete, adminSetNotice: adminSetNotice, adminResetPin: adminResetPin
};
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return json_({ ok: true, result: getInfo(), msg: '진형쌤 소통방 서버 작동 중' }); }
function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const fn = API_FUNCS[req.fn];
    if (!fn) throw new Error('알 수 없는 요청');
    return json_({ ok: true, result: fn.apply(null, Array.isArray(req.args) ? req.args : []) });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}
function getInfo() {
  return { title: CONFIG.TITLE, teacher: CONFIG.TEACHER_NAME, requirePin: CONFIG.REQUIRE_PIN };
}

/* ---------- 공통 도우미 ---------- */
function ss_() {
  const id = PropertiesService.getScriptProperties().getProperty('SS_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}
function sheet_(n) { return ss_().getSheetByName(n); }
function clean_(s, max) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max); }
function cleanText_(s) { return String(s == null ? '' : s).replace(/\r/g, '').trim().slice(0, CONFIG.MAX_LEN); }
function safeCell_(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; } // 시트 수식 주입 방지
function hash_(s) {
  const salt = PropertiesService.getScriptProperties().getProperty('SALT') || '';
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + s));
}
function displayName_(role, cls, name) {
  return (cls ? cls + ' ' : '') + name + (role === 'parent' ? ' 학부모' : ' 학생');
}
function displayFromKey_(key) {
  const p = String(key).split('|');
  return displayName_(p[0], p[1], p[2]);
}
function cache_() { return CacheService.getScriptCache(); }

function readMessages_() {
  const sh = sheet_(SH_MSG);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, MSG_COLS).getValues().map(function (r, i) {
    return {
      row: i + 2, id: String(r[0]), ts: new Date(r[1]).getTime(), room: String(r[2]),
      role: String(r[3]), name: String(r[4]), text: String(r[5]),
      read: r[6] === true, deleted: r[7] === true
    };
  });
}
function out_(m) { return { id: m.id, ts: m.ts, role: m.role, name: m.name, text: m.text }; }
function tail_(arr) { return arr.slice(-CONFIG.MAX_PER_ROOM); }

function append_(room, role, name, text) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_(SH_MSG).appendRow([
      Utilities.getUuid(), new Date(), room, role, safeCell_(name), safeCell_(text),
      role === 'teacher', false
    ]);
  } finally { lock.releaseLock(); }
}
function notice_() { return PropertiesService.getScriptProperties().getProperty('NOTICE') || ''; }

/* ================= 학생·학부모 ================= */
function userLogin(role, cls, name, pin) {
  if (role !== 'student' && role !== 'parent') throw new Error('학생/학부모를 선택해 주세요.');
  cls = clean_(cls, 10);
  name = clean_(name, 20);
  pin = String(pin || '');
  if (!name) throw new Error('이름을 입력해 주세요.');
  if (CONFIG.REQUIRE_PIN && !/^\d{4}$/.test(pin)) throw new Error('비밀번호는 숫자 4자리예요.');

  const key = [role, cls, name].join('|');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let isNew = false;
  try {
    const sh = sheet_(SH_USER);
    const data = sh.getDataRange().getValues();
    let found = -1;
    for (let i = 1; i < data.length; i++) if (String(data[i][0]) === key) { found = i; break; }
    if (found >= 0) {
      if (CONFIG.REQUIRE_PIN && String(data[found][4]) !== hash_(pin)) {
        throw new Error('비밀번호가 맞지 않아요. 잊었다면 선생님께 말해 주세요.');
      }
    } else {
      isNew = true;
      sh.appendRow([safeCell_(key), role, safeCell_(cls), safeCell_(name), CONFIG.REQUIRE_PIN ? hash_(pin) : '', new Date()]);
    }
  } finally { lock.releaseLock(); }

  const token = Utilities.getUuid();
  cache_().put('u:' + token, key, CONFIG.SESSION_SEC);
  return { token: token, display: displayName_(role, cls, name), isNew: isNew };
}

function userKey_(token) {
  const key = cache_().get('u:' + String(token || ''));
  if (!key) throw new Error('SESSION');
  return key;
}

function userFetch(token) {
  const key = userKey_(token);
  const all = readMessages_().filter(function (m) { return !m.deleted; });
  return {
    notice: notice_(),
    pub: tail_(all.filter(function (m) { return m.room === 'public'; })).map(out_),
    dm: tail_(all.filter(function (m) { return m.room === 'dm:' + key; })).map(out_)
  };
}

function userSend(token, where, text) {
  const key = userKey_(token);
  text = cleanText_(text);
  if (!text) throw new Error('내용을 입력해 주세요.');
  const role = key.split('|')[0];
  const room = where === 'public' ? 'public' : 'dm:' + key;
  append_(room, role, displayFromKey_(key), text);
  try { notify_(room, displayFromKey_(key), text); } catch (e) { console.warn('알림 실패: ' + e); }
  return userFetch(token);
}

/* ---------- 메일 알림 ---------- */
function notify_(room, who, text) {
  if (!CONFIG.NOTIFY_EMAIL) return;
  if (room === 'public' && !CONFIG.NOTIFY_PUBLIC) return;
  if (CONFIG.QUIET_HOURS) {
    const h = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'H'));
    const q = CONFIG.QUIET_HOURS;
    if (q[0] > q[1] ? (h >= q[0] || h < q[1]) : (h >= q[0] && h < q[1])) return;
  }
  const c = cache_();
  const ck = 'n:' + room;
  if (c.get(ck)) return;                       // 최근에 이미 알림 보냄
  c.put(ck, '1', CONFIG.NOTIFY_GAP_MIN * 60);
  if (MailApp.getRemainingDailyQuota() < 5) return;

  const to = Session.getEffectiveUser().getEmail();
  const where = room === 'public' ? '단체방' : '1:1';
  const url = 'https://liarehero.github.io/myproject/sotongbang/admin.html';
  MailApp.sendEmail({
    to: to,
    subject: '[' + CONFIG.TITLE + '] ' + who + ' 새 메시지 (' + where + ')',
    body: who + ' (' + where + ')\n\n' + text.slice(0, 500) +
      '\n\n답장하러 가기: ' + url +
      '\n\n※ ' + CONFIG.NOTIFY_GAP_MIN + '분 안에 같은 방에 온 메시지는 따로 알리지 않아요.',
    name: CONFIG.TITLE
  });
}

// 메일 권한을 미리 받아두는 용도 (setup 다음에 한 번 실행)
function testNotify() {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), '[' + CONFIG.TITLE + '] 알림 테스트',
    '이 메일이 보이면 알림 설정 완료!');
}

/* ================= 선생님(관리자) ================= */
function adminLogin(pw) {
  const real = PropertiesService.getScriptProperties().getProperty('ADMIN_PW');
  if (!real || String(pw) !== real) throw new Error('비밀번호가 맞지 않아요.');
  const token = Utilities.getUuid();
  cache_().put('a:' + token, '1', CONFIG.SESSION_SEC);
  return { token: token };
}
function admin_(token) {
  if (cache_().get('a:' + String(token || '')) !== '1') throw new Error('SESSION');
}

function adminFetch(token) {
  admin_(token);
  const all = readMessages_().filter(function (m) { return !m.deleted; });
  const threads = {};
  all.forEach(function (m) {
    if (m.room.indexOf('dm:') !== 0) return;
    const k = m.room.slice(3);
    const t = threads[k] || (threads[k] = { key: k, display: displayFromKey_(k), last: 0, lastText: '', unread: 0, count: 0 });
    t.count++;
    if (m.ts >= t.last) { t.last = m.ts; t.lastText = (m.role === 'teacher' ? '나: ' : '') + m.text.slice(0, 40); }
    if (m.role !== 'teacher' && !m.read) t.unread++;
  });
  const pubAll = all.filter(function (m) { return m.room === 'public'; });
  const users = {};
  const ud = sheet_(SH_USER).getDataRange().getValues();
  for (let i = 1; i < ud.length; i++) users[String(ud[i][0])] = new Date(ud[i][5]).getTime();
  Object.keys(threads).forEach(function (k) { threads[k].joined = users[k] || 0; threads[k].role = k.split('|')[0]; });
  return {
    notice: notice_(),
    threads: Object.keys(threads).map(function (k) { return threads[k]; })
      .sort(function (a, b) { return b.last - a.last; }),
    pub: tail_(pubAll).map(out_),
    pubLast: pubAll.length ? pubAll[pubAll.length - 1].ts : 0
  };
}

function adminThread(token, key) {
  admin_(token);
  const room = 'dm:' + String(key);
  const sh = sheet_(SH_MSG);
  const all = readMessages_();
  // 읽음 처리 (한 번에 쓰기)
  const toMark = all.filter(function (m) { return m.room === room && m.role !== 'teacher' && !m.read; });
  if (toMark.length) {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const col = sh.getRange(2, 7, all.length, 1).getValues();
      toMark.forEach(function (m) { col[m.row - 2][0] = true; });
      sh.getRange(2, 7, all.length, 1).setValues(col);
    } finally { lock.releaseLock(); }
  }
  return tail_(all.filter(function (m) { return m.room === room && !m.deleted; })).map(out_);
}

function adminSend(token, room, text) {
  admin_(token);
  text = cleanText_(text);
  if (!text) throw new Error('내용을 입력해 주세요.');
  room = String(room);
  if (room !== 'public' && !/^dm:(student|parent)\|/.test(room)) throw new Error('대화방을 찾을 수 없어요.');
  append_(room, 'teacher', CONFIG.TEACHER_NAME, text);
  return true;
}

function adminDelete(token, id) {
  admin_(token);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_(SH_MSG);
    const m = readMessages_().filter(function (x) { return x.id === String(id); })[0];
    if (m) sh.getRange(m.row, 8).setValue(true);
  } finally { lock.releaseLock(); }
  return true;
}

function adminSetNotice(token, text) {
  admin_(token);
  PropertiesService.getScriptProperties().setProperty('NOTICE', cleanText_(text).slice(0, 300));
  return true;
}

// 비밀번호를 잊은 사용자 초기화: 선생님 화면에서 호출 (다음 접속 때 새 번호를 정함)
function adminResetPin(token, key) {
  admin_(token);
  const sh = sheet_(SH_USER);
  const data = sh.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(key)) { sh.deleteRow(i + 1); return true; }
  }
  return false;
}
