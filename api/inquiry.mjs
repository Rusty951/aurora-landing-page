// 홈페이지 문의 폼을 받아 대표에게 메일로 전달한다.
// 필요한 환경 변수: RESEND_API_KEY, INQUIRY_TO_EMAIL(쉼표로 여러 곳), INQUIRY_FROM_EMAIL.
// INQUIRY_DRY_RUN=1이면 메일을 보내지 않고 서버 로그에만 남긴다(로컬 확인용).

const SUCCESS_MESSAGE = '문의가 접수되었습니다. 내용을 확인한 뒤 연락드리겠습니다.';
const SAFE_ERROR_MESSAGE = '지금은 접수가 어렵습니다. 카카오톡이나 contact@aurorasound.kr로 문의해 주세요.';
const MAX_FIELD_LENGTH = 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 5;
const INQUIRY_TYPES = ['브랜딩 디자인', '마케팅 운영', '기타 문의'];

const rateLimitStore = globalThis.__auroraInquiryRateLimit || new Map();
globalThis.__auroraInquiryRateLimit = rateLimitStore;

const TEXT_FIELDS = [
  'name', 'contact', 'industry', 'url', 'message', 'website',
  'landing_path', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'first_referrer', 'first_landing_path', 'first_utm_source', 'first_utm_medium', 'first_utm_campaign', 'first_seen_at',
  'submitted_at', 'user_agent',
];

const SOURCE_NAMES = {
  ig: '인스타그램', instagram: '인스타그램', fb: '페이스북', facebook: '페이스북',
  th: '스레드', threads: '스레드', youtube: '유튜브', naver_blog: '네이버 블로그',
  naver: '네이버', kakao: '카카오', brunch: '브런치', tiktok: '틱톡',
};

const REFERRER_NAMES = [
  [/(^|\.)aurorasound\.kr$/, null],
  [/(^|\.)naver\.com$/, '네이버'],
  [/(^|\.)google\./, '구글'],
  [/(^|\.)daum\.net$/, '다음'],
  [/(^|\.)kakao\.com$/, '카카오'],
  [/(^|\.)instagram\.com$/, '인스타그램'],
  [/(^|\.)facebook\.com$/, '페이스북'],
  [/(^|\.)threads\.(net|com)$/, '스레드'],
  [/(^|\.)youtube\.com$/, '유튜브'],
  [/(^|\.)brunch\.co\.kr$/, '브런치'],
];

const sanitize = value => (typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim().slice(0, MAX_FIELD_LENGTH) : '');
const oneLine = value => value.replace(/\s+/g, ' ');

const escapeHtml = value => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export const formatKoreanTime = value => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return value || '';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: 'numeric', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date).map(({ type, value: part }) => [type, part]));
  const hour = Number(parts.hour);
  return `${parts.year}-${parts.month}-${parts.day} ${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${parts.minute} (한국 시간)`;
};

const referrerHost = referrer => {
  try { return new URL(referrer).hostname.replace(/^www\./, ''); } catch { return ''; }
};

// UTM 값을 읽지 않아도 어디서 왔는지 한 줄로 알 수 있게 한다.
export const describeVisitSource = ({ utm_source: source = '', utm_medium: medium = '', referrer = '' } = {}) => {
  if (source) {
    const name = SOURCE_NAMES[source.toLowerCase()] || source;
    if (/paid|cpc|ads?$/i.test(medium)) return `${name} 광고`;
    if (/profile|bio/i.test(medium)) return `${name} 프로필 링크`;
    return medium ? `${name} (${medium})` : name;
  }
  const host = referrerHost(referrer);
  if (host) {
    const known = REFERRER_NAMES.find(([pattern]) => pattern.test(host));
    if (known && known[1] === null) return '홈페이지 안에서 이동';
    return `${known ? known[1] : host}에서 링크로 들어옴`;
  }
  return '직접 방문 (주소 입력, 즐겨찾기, 카톡 링크 등)';
};

export const normalizeInquiry = body => {
  const inquiry = {};
  for (const field of TEXT_FIELDS) inquiry[field] = sanitize(body[field]);
  for (const field of TEXT_FIELDS) if (field !== 'message') inquiry[field] = oneLine(inquiry[field]);
  inquiry.inquiryType = INQUIRY_TYPES.includes(body.inquiryType) ? body.inquiryType : '';
  inquiry.privacyConsent = body.privacyConsent === true;
  inquiry.visit_source = describeVisitSource(inquiry);
  const sameAsThisVisit = inquiry.first_landing_path === inquiry.landing_path
    && inquiry.first_referrer === (referrerHost(inquiry.referrer).endsWith('aurorasound.kr') ? '' : inquiry.referrer)
    && inquiry.first_utm_source === inquiry.utm_source;
  if (!sameAsThisVisit && (inquiry.first_utm_source || inquiry.first_referrer || inquiry.first_landing_path)) {
    const first = describeVisitSource({
      utm_source: inquiry.first_utm_source, utm_medium: inquiry.first_utm_medium, referrer: inquiry.first_referrer,
    });
    const page = inquiry.first_landing_path ? `, 첫 페이지 ${inquiry.first_landing_path}` : '';
    const date = inquiry.first_seen_at ? `, ${formatKoreanTime(inquiry.first_seen_at)}` : '';
    inquiry.first_visit_source = `${first}${page}${date}`;
  }
  return inquiry;
};

export const validateInquiry = inquiry => {
  const errors = {};
  if (inquiry.name.length < 2) errors.name = '이름 또는 회사명을 적어 주세요.';
  const digits = inquiry.contact.replace(/[^\d]/g, '');
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inquiry.contact);
  if (!looksLikeEmail && (digits.length < 9 || digits.length > 12)) errors.contact = '연락받을 전화번호나 이메일을 적어 주세요.';
  if (inquiry.industry.length < 2) errors.industry = '업종을 적어 주세요.';
  if (!inquiry.privacyConsent) errors.privacyConsent = '연락을 위해 동의가 필요합니다.';
  return errors;
};

const rows = inquiry => [
  ['이름 또는 회사명', inquiry.name],
  ['연락처', inquiry.contact],
  ['업종', inquiry.industry],
  ['문의 유형', inquiry.inquiryType],
  ['홈페이지나 SNS 주소', inquiry.url],
  ['남기신 말', inquiry.message],
  ['이번 방문 경로', inquiry.visit_source],
  ['처음 들어온 경로', inquiry.first_visit_source],
  ['문의한 페이지', inquiry.landing_path],
  ['이전 페이지', inquiry.referrer],
  ['UTM', [inquiry.utm_source, inquiry.utm_medium, inquiry.utm_campaign, inquiry.utm_content, inquiry.utm_term].filter(Boolean).join(' / ')],
  ['제출 시각', formatKoreanTime(inquiry.submitted_at || new Date().toISOString())],
  ['브라우저', inquiry.user_agent],
].filter(([, value]) => value);

export const buildEmail = inquiry => {
  const list = rows(inquiry);
  const text = ['[오로라의소리 홈페이지 문의]', '', ...list.map(([label, value]) => `${label}: ${value}`)].join('\n');
  const tableRows = list.map(([label, value]) => `<tr><th style="width:140px;padding:10px 12px;text-align:left;background:#f1eef6;border:1px solid #ddd6e8;">${escapeHtml(label)}</th><td style="padding:10px 12px;border:1px solid #ddd6e8;">${escapeHtml(value).replaceAll('\n', '<br>')}</td></tr>`).join('');
  const html = `<div style="font-family:Arial,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#101016;line-height:1.6;"><h1 style="font-size:20px;margin:0 0 16px;">오로라의소리 홈페이지 문의</h1><table style="width:100%;border-collapse:collapse;font-size:14px;"><tbody>${tableRows}</tbody></table><p style="margin-top:16px;color:#6f6878;font-size:12px;">홈페이지 문의 폼에서 자동으로 보낸 메일입니다.</p></div>`;
  const subject = `[오로라 문의] ${inquiry.inquiryType ? `${inquiry.inquiryType} / ` : ''}${inquiry.name} / ${inquiry.industry}`;
  return { subject, text, html };
};

const parseEmails = value => (value || '').split(',').map(email => email.trim()).filter(Boolean);

const sendEmail = async (inquiry, env) => {
  const email = buildEmail(inquiry);
  if (env.INQUIRY_DRY_RUN === '1') {
    console.log('[inquiry:dry-run]\n' + email.text);
    return;
  }
  const to = parseEmails(env.INQUIRY_TO_EMAIL);
  const missing = [!env.RESEND_API_KEY && 'RESEND_API_KEY', to.length === 0 && 'INQUIRY_TO_EMAIL', !env.INQUIRY_FROM_EMAIL && 'INQUIRY_FROM_EMAIL'].filter(Boolean);
  if (missing.length) throw Object.assign(new Error(`Missing inquiry email settings: ${missing.join(', ')}`), { statusCode: 500 });
  const payload = { from: env.INQUIRY_FROM_EMAIL, to, subject: email.subject, text: email.text, html: email.html };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inquiry.contact)) payload.reply_to = inquiry.contact;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw Object.assign(new Error(`Inquiry email failed: ${response.status} ${detail.slice(0, 200)}`), { statusCode: 502 });
  }
};

const clientIp = request => {
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim();
  return request.socket?.remoteAddress || 'unknown';
};

const isRateLimited = request => {
  const now = Date.now();
  const ip = clientIp(request);
  const recent = (rateLimitStore.get(ip) || []).filter(time => now - time < RATE_LIMIT_WINDOW_MS);
  const limited = recent.length >= RATE_LIMIT_MAX;
  if (!limited) recent.push(now);
  rateLimitStore.set(ip, recent);
  return limited;
};

const readBody = async request => {
  if (request.body && typeof request.body === 'object' && !Buffer.isBuffer(request.body)) return request.body;
  if (typeof request.body === 'string') return JSON.parse(request.body || '{}');
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 32 * 1024) throw new SyntaxError('Body too large');
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') : {};
};

const sendJson = (response, statusCode, body) => {
  response.statusCode = statusCode;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
};

export default async function handler(request, response, env = process.env) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    sendJson(response, 405, { ok: false, message: 'POST 요청만 받습니다.' });
    return;
  }
  if (isRateLimited(request)) {
    sendJson(response, 429, { ok: false, message: '잠시 후 다시 시도해 주세요.' });
    return;
  }
  try {
    const body = await readBody(request);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new SyntaxError('Expected a JSON object');
    const inquiry = normalizeInquiry(body);
    // 사람에게 보이지 않는 칸이 채워져 있으면 자동 입력으로 보고 조용히 성공 처리한다.
    if (inquiry.website) {
      sendJson(response, 200, { ok: true, message: SUCCESS_MESSAGE });
      return;
    }
    const errors = validateInquiry(inquiry);
    if (Object.keys(errors).length) {
      sendJson(response, 400, { ok: false, message: '입력한 내용을 확인해 주세요.', errors });
      return;
    }
    await sendEmail(inquiry, env);
    sendJson(response, 200, { ok: true, message: SUCCESS_MESSAGE });
  } catch (error) {
    const syntax = error instanceof SyntaxError;
    console.error('[inquiry]', error?.message || error);
    sendJson(response, syntax ? 400 : error?.statusCode || 500, { ok: false, message: syntax ? '요청 형식을 확인해 주세요.' : SAFE_ERROR_MESSAGE });
  }
}
