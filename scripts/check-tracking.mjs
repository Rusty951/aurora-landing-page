import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const analytics = readFileSync(new URL('../analytics.js', import.meta.url), 'utf8');
const bootScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const trackedLinks = html => [...html.matchAll(/<a\b[^>]*data-track=[^>]*>/g)].map(match => {
  const attributes = Object.fromEntries([...match[0].matchAll(/([\w-]+)="([^"]*)"/g)].map(match => [match[1], match[2]]));
  return { id: attributes.id, getAttribute: name => attributes[name] || null };
});
const links = trackedLinks(html);
assert.equal(links.filter(link => link.getAttribute('data-track') === 'contact_guide').length, 8);
assert.equal(links.length, 13);
const emailCta = links.find(link => link.id === 'final-email-btn');
assert.equal(emailCta?.getAttribute('data-track'), 'email');
assert.equal(emailCta?.getAttribute('data-cta-location'), 'final');
assert.equal(emailCta?.getAttribute('href'), 'mailto:contact@aurorasound.kr');
const ctas = links.filter(link => link.getAttribute('data-track') === 'kakao');
assert.equal(ctas.length, 1);
assert.equal(ctas[0].id, 'final-kakao-link');
assert.equal(ctas[0].getAttribute('data-primary-cta'), 'false');
assert.equal(links.find(link => link.id === 'floating-cta-btn')?.getAttribute('data-track'), 'contact_guide');

for (const [hostname, pathname, expectedType] of [
  ['localhost', '/', 'organic_root'],
  ['100.111.129.29', '/interview', 'paid_interview'],
  ['aurora-landing-page-preview.vercel.app', '/interview', 'paid_interview'],
  ['www.aurorasound.kr', '/', 'organic_root'],
  ['www.aurorasound.kr', '/interview', 'paid_interview'],
  ['aurorasound.kr', '/interview/', 'paid_interview'],
]) for (const cta of ctas) {
  const handlers = {}, loadedScripts = [], classes = new Set();
  const document = {
    visibilityState: 'visible',
    documentElement: { classList: { add: name => classes.add(name) } },
    createElement: () => ({}),
    head: { appendChild: element => loadedScripts.push(element.src) },
    getElementsByTagName: () => [{ parentNode: { insertBefore: element => loadedScripts.push(element.src) } }],
    addEventListener: (name, callback) => { handlers[name] = callback; },
    removeEventListener: () => {},
  };
  const window = {
    URL, location: new URL('https://' + hostname + pathname + '?utm_source=release-check&utm_campaign=rebrand'),
    sessionStorage: { getItem: () => null, setItem: () => {} },
    setTimeout: () => 1, clearTimeout: () => {},
  };
  window.window = window; window.document = document; window.URLSearchParams = URLSearchParams;
  const context = vm.createContext(window);
  for (const script of bootScripts) vm.runInContext(script, context);
  vm.runInContext(analytics, context);
  assert.equal(classes.has('ad-mode'), expectedType === 'paid_interview');
  handlers.click?.({ target: { closest: () => cta } });
  const production = ['www.aurorasound.kr', 'aurorasound.kr'].includes(hostname);
  if (!production) {
    assert.equal(window.gtag, undefined); assert.equal(window.fbq, undefined);
    assert.equal(loadedScripts.length, 0, 'Preview must not load tracking providers.');
    continue;
  }
  assert.equal(window.dataLayer.filter(event => event[0] === 'config').length, 1);
  const events = window.dataLayer.filter(event => event[0] === 'event');
  assert.deepEqual(Array.from(events, event => event[1]), ['click_kakao_openchat']);
  for (const event of events) {
    assert.equal(event[2].landing_type, expectedType);
    assert.equal(event[2].landing_path, pathname);
    assert.equal(event[2].button_id, cta.id);
    assert.equal(event[2].utm_source, 'release-check');
    assert.equal(event[2].cta_location, 'final');
    assert.equal(event[2].is_primary_cta, false);
  }
  for (const link of links.filter(link => link.getAttribute('data-track') === 'contact_guide')) {
    handlers.click({ target: { closest: () => link } });
    const event = window.dataLayer.at(-1);
    assert.equal(event[1], 'click_contact_guide');
    assert.equal(event[2].cta_location, link.getAttribute('data-cta-location'));
  }
  if (expectedType === 'organic_root') {
    handlers.click({ target: { closest: () => emailCta } });
    const emailEvent = window.dataLayer.at(-1);
    assert.equal(emailEvent[1], 'click_email');
    assert.equal(emailEvent[2].cta_location, 'final');
    assert.equal(emailEvent[2].is_primary_cta, false);
  }
  if (expectedType === 'paid_interview') {
    const meta = window.fbq.queue;
    assert.equal(meta.filter(event => event[1] === 'PageView').length, 1);
    const contact = meta.filter(event => event[1] === 'Contact');
    assert.equal(contact.length, 1);
    assert.equal(contact[0][2].contact_stage, 'outbound_click');
    assert.equal(contact[0][2].button_id, cta.id);
    assert.equal(meta.some(event => event[1] === 'Lead'), false);
  } else assert.equal(window.fbq, undefined, 'Organic root must not initialize Meta.');
}
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const contact = read('rebrand/contact.js');
const inquiry = read('rebrand/inquiry.js');
const host = 'https://www.aurorasound.kr';
const storage = new Map();
const firstKey = 'aurora_first_touch_v1';

// Separate browser documents, no network and no real Google, Meta or email delivery.
function visit(route, referrer = '', { unavailable = false, form = null, fetch } = {}) {
  const clicks = [];
  const inserted = [];
  const window = {
    URL, URLSearchParams, location: new URL(route, host),
    navigator: { userAgent: 'Mock' }, fetch,
    document: {
      visibilityState: 'visible', referrer, createElement: () => ({}),
      getElementById: id => id === 'final-cta-group' ? form : null,
      head: { appendChild: node => inserted.push(node.src) },
      addEventListener: (name, handler) => { if (name === 'click') clicks.push(handler); },
    },
    get localStorage() {
      if (unavailable) throw new Error('Storage blocked');
      return { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
    },
    setTimeout() {}, clearTimeout() {},
  };
  window.window = window;
  const context = vm.createContext(window);
  vm.runInContext(analytics, context);
  vm.runInContext(analytics, context);
  assert.equal(inserted.length, 1);
  const config = window.dataLayer.filter(item => item[0] === 'config');
  assert.equal(config.length, 1);
  assert.equal(config[0][1], 'G-YQJ3DC2SQN');
  assert.deepEqual(Object.keys(config[0][2]).sort(), ['page_location', 'page_referrer']);
  assert.equal(clicks.length, 1);
  if (form) {
    vm.runInContext(contact, context);
    vm.runInContext(inquiry, context);
  }
  return {
    window, context, config: config[0][2],
    click: link => clicks[0]({ target: { closest: () => link } }),
    events: () => Array.from(window.dataLayer).filter(event => event[0] === 'event'),
  };
}

const routes = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
let buttons = 0;
for (const route of [...routes, '/privacy.html', '/terms.html']) {
  const page = visit(route);
  assert.equal(page.config.page_location, host + route);
  const source = read((route.endsWith('.html') ? route : route === '/' ? '/index.html' : route + '/index.html').slice(1));
  assert.equal((source.match(/src="\/analytics\.js\?v=\d+"/g) || []).length, 1, route);
  assert(!/href=["']\/[^"']*[?&]utm_/i.test(source), route + ' must not retag internal navigation');
  if (route.startsWith('/work')) {
    const order = source.indexOf('/analytics.js?');
    assert(order >= 0 && order < source.indexOf('/rebrand/contact.js?'), route + ' reads attribution before contact');
  }
  for (const link of trackedLinks(source).filter(link => link.getAttribute('data-track') === 'contact_guide')) {
    page.click(link);
    const [, name, fields] = page.events().at(-1);
    assert.equal(name, 'click_contact_guide');
    assert(fields.button_id, route + ' missing contact button ID');
    assert.equal(fields.landing_type, route === '/' ? 'organic_root' : route.startsWith('/work') ? 'portfolio' : 'journal');
    buttons++;
  }
}

// Profile traffic has no campaign when there is no campaign to distinguish.
for (const source of ['threads', 'ig']) {
  const route = '/?utm_source=' + source + '&utm_medium=social&utm_content=link_in_bio';
  const profile = visit(route);
  assert.equal(profile.config.page_location, host + route);
  profile.window.location = new URL('/#contact', host);
  profile.click(links.find(link => link.id === 'hero-cta-btn'));
  const [[, action, fields]] = profile.events();
  assert.equal(action, 'click_contact_guide');
  assert.equal(fields.utm_source, source);
  assert.equal(fields.utm_medium, 'social');
  assert.equal(fields.utm_content, 'link_in_bio');
  assert(!('utm_campaign' in fields));
  assert.equal(fields.button_id, 'hero-cta-btn');
  assert.equal(fields.landing_type, 'organic_root');
  assert.equal(profile.window.fbq, undefined);
  const work = visit('/work', host + route);
  assert.equal(work.config.page_location, host + '/work');
  assert.equal(work.config.page_referrer, host + '/');
  assert(!('utm_campaign' in work.window.auroraAttribution.utm));
}

const campaign = {
  utm_source: 'ig', utm_medium: 'paid_social', utm_campaign: '첫 상담', utm_content: 'story-02',
  utm_term: '브랜드 마케팅', utm_id: 'campaign_2401',
};
const ids = { gclid: 'mock-aB_12==', wbraid: 'mock-W', gbraid: 'mock-G', dclid: 'mock-D' };
const query = new URLSearchParams({ ...campaign, ...ids, category: 'photography', email: 'omit@example.invalid' });
const portfolio = visit('/work?' + query + '#omit', 'https://www.google.com/search?q=omit');
assert.equal(portfolio.config.page_referrer, 'https://www.google.com/');
const initial = new URL(portfolio.config.page_location);
assert.deepEqual(Object.fromEntries(initial.searchParams), { ...campaign, ...ids, category: 'photography' });
assert.equal(initial.hash, '');
portfolio.window.location.search = '?category=website';
vm.runInContext(contact, portfolio.context);
const first = JSON.parse(storage.get(firstKey));
assert.equal(first.first_utm_source, 'ig');
assert.equal(first.first_referrer, 'https://www.google.com/');
assert.equal(first.first_landing_path, '/work');
const guide = trackedLinks(read('work/index.html')).find(link => link.getAttribute('data-cta-location') === 'work_footer');
portfolio.click(guide);
assert.equal(portfolio.events().length, 1);
const fields = portfolio.events()[0][2];
assert.equal(fields.button_id, 'work-footer-cta-btn');
for (const [key, value] of Object.entries(campaign)) assert.equal(fields[key], value);
for (const key of Object.keys(ids)) assert.equal(fields[key], undefined);
assert.equal(portfolio.window.fbq, undefined);

const rejected = visit('/?utm_source=threads&utm_source=ignore&utm_term=010-1234-5678&utm_content=omit%40example.invalid&token=omit#omit',
  'https://example.org/path?user=omit');
rejected.click(guide);
assert.equal(rejected.config.page_location, host + '/?utm_source=threads');
assert.equal(rejected.config.page_referrer, 'https://example.org/');
assert(!JSON.stringify(rejected.window.dataLayer).includes('omit'));
assert(!JSON.stringify(rejected.window.dataLayer).includes('1234-5678'));

async function submit({ ok = true, accepted = true, spam = '', consent = true, unavailable = false, brokenTag = false } = {}) {
  const status = { dataset: {} };
  const post = [];
  const handlers = {};
  const button = { id: 'final-cta-btn' };
  const form = {
    tagName: 'FORM', dataset: {}, classList: { add() {} }, reset() {},
    addEventListener: (name, handler) => { handlers[name] = handler; },
    elements: {
      name: { value: 'omitName' }, contact: { value: 'omit@example.invalid' }, industry: { value: 'omitIndustry' },
      url: { value: 'omitUrl' }, message: { value: 'omitMessage' }, website: { value: spam },
      privacyConsent: { checked: consent }, namedItem: () => null,
    },
    querySelectorAll: () => [],
    querySelector: selector => selector === '.inquiry-status' ? status :
      selector === 'button[type="submit"]' ? button : { value: '마케팅 운영' },
  };
  const home = visit('/#contact', host + '/work?' + query, { form, unavailable, fetch: async (url, options) => {
    assert.equal(url, '/api/inquiry');
    assert.equal(options.referrerPolicy, 'no-referrer');
    post.push(JSON.parse(options.body));
    return { ok, json: async () => ({ ok: accepted, message: 'Mock' }) };
  } });
  assert.equal(home.config.page_location, host + '/');
  assert.equal(home.config.page_referrer, host + '/work');
  if (brokenTag) home.window.gtag = () => { throw new Error('Tag blocked'); };
  home.window.HTMLInputElement = class {};
  await Promise.all([1, 2].map(() => handlers.submit({ preventDefault() {} })));
  assert.equal(post.length, consent ? 1 : 0);
  const success = consent && ok && accepted;
  if (consent) assert.equal(status.dataset.tone, success ? 'success' : 'error');
  assert.equal(home.events().length, success && !spam && !brokenTag ? 1 : 0);
  if (home.events().length) {
    const [, eventName, params] = home.events()[0];
    assert.equal(eventName, 'submit_inquiry');
    assert.equal(params.button_id, 'final-cta-btn');
    assert.equal(params.landing_type, 'organic_root');
    assert.equal(params.inquiry_type, '마케팅 운영');
    assert(!JSON.stringify(home.window.dataLayer).includes('omit'));
    assert(!Object.keys(params).some(key => key.startsWith('utm_')), 'No session override from first visit');
    assert.equal(post[0].first_utm_source, unavailable ? undefined : 'ig');
    assert.equal(post[0].referrer, host + '/work');
    assert.equal(post[0].privacyConsent, true);
  }
}

// Local storage must never override the form's name, consent or analytics payload.
storage.set(firstKey, JSON.stringify({ ...first, privacyConsent: true, name: 'tampered', first_referrer: 'https://www.google.com/?private=omit' }));
await submit({ consent: false });
await submit();
await submit({ spam: 'bot' });
await submit({ accepted: false });
await submit({ ok: false });
await submit({ unavailable: true });
await submit({ brokenTag: true });
assert.deepEqual(JSON.parse(storage.get(firstKey)), first);
assert.deepEqual([...storage.keys()], [firstKey]);
const oldVisit = { ...first, first_seen_at: new Date(Date.now() - 31 * 86400000).toISOString() };
storage.set(firstKey, JSON.stringify(oldVisit));
const fresh = visit('/?utm_source=threads', host + '/work?user=omit');
vm.runInContext(contact, fresh.context);
assert.equal(JSON.parse(storage.get(firstKey)).first_utm_source, 'threads');
assert.equal(JSON.parse(storage.get(firstKey)).first_referrer, '');
console.log(`Tracking passed on ${routes.length} sitemap pages and ${buttons} inquiry links, including channel isolation, UTM, click IDs, referral privacy and successful submissions only.`);
