import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const catalog = JSON.parse(read('work/catalog.json'));
for (const path of ['index.html', 'work/index.html', ...catalog.map(work => `work/${work.slug}/index.html`)]) {
  const html = read(path);
  const footer = html.match(/<nav class="footer-socials"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert(footer, `${path}: footer contact navigation exists`);
  assert.deepEqual([...footer.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]),
    ['footer-youtube-link', 'footer-facebook-link', 'footer-insta-link', 'footer-email-link'],
    `${path}: YouTube, Facebook, Instagram, email order`);
  const email = footer.match(/<a\b[^>]*id="footer-email-link"[\s\S]*?<\/a>/)?.[0];
  assert(email?.includes('href="mailto:contact@aurorasound.kr"'));
  assert(email?.includes('data-track="email"'));
  assert(/aria-label="[^"]*contact@aurorasound.kr/.test(email));
  assert(email?.includes('<svg') && !/[↗↘]/.test(email));
  assert.equal((html.match(/id="footer-email-link"/g) || []).length, 1);
  const links = html.match(/<a\b[^>]*id="floating-cta-btn"[^>]*>/g) || [];
  assert.equal(links.length, 1, `${path}: exactly one floating inquiry link`);
  assert(links[0].includes('href="https://open.kakao.com/o/sMBNyzpi"'));
  assert(links[0].includes('data-cta-location="floating"'));
  assert(links[0].includes('data-primary-cta="false"'));
  assert(links[0].includes('rel="noopener noreferrer"'));
  const contactScriptVersion = path === 'index.html' ? 9 : 8;
  assert.equal((html.match(/src="\/rebrand\/contact\.js\?v=\d+"/g) || []).length, 1);
  assert(html.includes(`src="/rebrand/contact.js?v=${contactScriptVersion}"`));
}
const home = read('index.html');
const pair = home.match(/<div[^>]*id="final-cta-group"[^>]*>([\s\S]*?)<\/div>/)?.[1];
assert(pair?.includes('id="final-cta-btn"') && pair?.includes('https://open.kakao.com/o/sMBNyzpi'));
assert.match(pair, /id="final-email-btn"\s+data-track="email"\s+data-cta-location="final"\s+href="mailto:contact@aurorasound.kr"/);
assert(home.indexOf('업종과 지금 운영 중인 채널, 맡기고 싶은 일을 간단히 알려주세요.') > home.indexOf('id="final-email-btn"'));

const source = read('rebrand/contact.js');
function browser({hero = true, primary = true, pairVisible = false, workPrimary = false, gallery = false, photoGallery = false, journal = false, reading = false, studio = false, faq = false, width = 1280, observers = true} = {}) {
  const handlers = {}, frames = [], mutations = [], intersections = [];
  const state = {heroBottom: 844, primaryTop: 2400, primaryBottom: 2464, galleryTop:250, galleryBottom:2200, modal: false};
  const link = {hidden: true, addEventListener: (name, callback) => {handlers['link:' + name] = callback;}};
  const heroNode = {getBoundingClientRect: () => ({bottom: state.heroBottom})};
  const primaryNode = {getBoundingClientRect: () => ({top: state.primaryTop, bottom: state.primaryBottom})};
  const pairNode = {getBoundingClientRect: () => ({top: state.pairTop ?? 2300, bottom: state.pairBottom ?? 2450})};
  const galleryNode = {getBoundingClientRect: () => ({top:state.galleryTop, bottom:state.galleryBottom})};
  const document = {
    activeElement: null,
    getElementById: id => id === 'floating-cta-btn' ? link : id === 'final-cta-group' && pairVisible ? pairNode : id === 'final-cta-btn' && primary ? primaryNode : null,
    querySelector: selector => selector === '.home-faq' ? faq ? galleryNode : null : selector === '.work-gallery, .photography-gallery, .journal-home' ? gallery || photoGallery || journal ? galleryNode : null : selector === '.work-cta-link' ? workPrimary ? primaryNode : null : selector === '.experience' ? hero ? heroNode : null : selector === '.header' ? {getBoundingClientRect: () => ({bottom: 96})} : selector === 'dialog[open]' ? state.modal ? {} : null : null,
    querySelectorAll: selector => selector.includes('.work-detail-intro') ? reading || (studio && selector.includes('.studio-services')) ? [galleryNode] : [] : [{}],
  };
  const window = {document, innerHeight: 844, innerWidth:width, addEventListener: (name, callback) => {handlers[name] = callback;}, requestAnimationFrame: callback => {frames.push(callback);}};
  window.window = window;
  if (observers) {
    window.IntersectionObserver = class {constructor(callback) {intersections.push(callback);} observe() {}};
    window.MutationObserver = class {constructor(callback) {mutations.push(callback);} observe() {}};
  }
  vm.runInContext(source, vm.createContext(window));
  const flush = () => {while (frames.length) frames.shift()();};
  const event = name => {handlers[name]();flush();};
  return {link, state, document, window, event, flush, mutations, intersections};
}
let b = browser();
assert.equal(b.link.hidden, true, 'Hero controls retain their space');
b.state.heroBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Scrolling past hero exposes inquiry');
b.state.primaryTop = 600; b.event('scroll');
assert.equal(b.link.hidden, true, 'Visible main CTA suppresses its duplicate');
b.state.primaryTop = 900; b.event('scroll');
b.document.activeElement = b.link; b.state.primaryTop = 600; b.event('scroll');
assert.equal(b.link.hidden, false, 'Layout changes preserve focused inquiry');
b.document.activeElement = null; b.event('link:blur');
assert.equal(b.link.hidden, true, 'After blur main CTA replaces floating CTA');
b.state.primaryTop = 900; b.event('scroll');
b.state.modal = true; b.mutations[0](); b.flush();
assert.equal(b.link.hidden, true, 'Modal hides floating CTA');
b.state.modal = false; b.mutations[0](); b.flush();
assert.equal(b.link.hidden, false, 'Modal close restores inquiry');
b = browser({hero: false, pairVisible: true, width: 320});
b.state.primaryTop = 0; b.state.primaryBottom = 60;
b.state.pairTop = 0; b.state.pairBottom = 155; b.event('scroll');
assert.equal(b.link.hidden, true, 'Visible email half of inquiry group suppresses the floating Kakao CTA');
b.state.pairBottom = 92; b.event('scroll');
assert.equal(b.link.hidden, false, 'Floating inquiry returns after both choices have passed');
b = browser({hero: false, primary: false});
assert.equal(b.link.hidden, false, 'Portfolio detail has inquiry without homepage hero');
b = browser({hero: false, primary: false, workPrimary: true});
assert.equal(b.link.hidden, false, 'Portfolio inquiry is available while browsing');
b.state.primaryTop = 600; b.event('scroll');
assert.equal(b.link.hidden, true, 'Visible portfolio footer CTA suppresses floating inquiry');
b.state.primaryBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Passing the portfolio footer CTA restores inquiry');
b = browser({observers: false}); b.state.heroBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Scroll fallback works without observer APIs');
b.state.primaryTop = 600; b.event('resize');
assert.equal(b.link.hidden, true, 'Resize refreshes visibility without observers');
b = browser({hero:false, primary:false, workPrimary:true, gallery:true, width:390});
assert.equal(b.link.hidden, true, 'Mobile gallery keeps sample controls unobstructed');
b.state.galleryBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Leaving the mobile gallery restores inquiry');
b.state.galleryBottom = 2200; b.window.innerWidth = 1280; b.event('resize');
assert.equal(b.link.hidden, false, 'Desktop gallery keeps its inquiry control');
b.document.activeElement = b.link; b.window.innerWidth = 390; b.event('resize');
assert.equal(b.link.hidden, false, 'Resizing preserves focused inquiry');
b.document.activeElement = null; b.event('link:blur');
assert.equal(b.link.hidden, true, 'Blur applies mobile gallery suppression');
b = browser({hero:false, primary:false, gallery:true, width:320, observers:false});
assert.equal(b.link.hidden, true, 'Mobile gallery suppression works without observers');
b = browser({hero:false, primary:false, photoGallery:true, width:390});
assert.equal(b.link.hidden, true, 'Mobile photo detail keeps photographs unobstructed');
b.state.galleryBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Leaving the photo detail gallery restores inquiry');
b = browser({hero:false, primary:false, faq:true, width:390});
assert.equal(b.link.hidden, true, 'Mobile FAQ leaves questions and answers unobstructed');
b.state.galleryBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Leaving the FAQ restores inquiry');
b.state.galleryBottom = 2200; b.window.innerWidth = 1440; b.event('resize');
assert.equal(b.link.hidden, true, 'Desktop FAQ keeps the last question unobstructed');
b.state.galleryBottom = 95; b.event('scroll');
b.document.activeElement = b.link; b.state.galleryBottom = 2200; b.window.innerWidth = 320; b.event('resize');
assert.equal(b.link.hidden, false, 'Mobile FAQ preserves an already focused inquiry');
b.document.activeElement = null; b.event('link:blur');
assert.equal(b.link.hidden, true, 'Blur applies FAQ reading space');
b = browser({hero:false, primary:false, faq:true, width:320, observers:false});
assert.equal(b.link.hidden, true, 'FAQ suppression also works without observer APIs');
b = browser({hero:false, primary:false, journal:true, width:320, observers:false});
assert.equal(b.link.hidden, true, 'Journal preview leaves mobile article copy unobstructed');
b.state.galleryBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Leaving journal preview restores inquiry');
b = browser({hero:false, primary:false, reading:true, width:320});
assert.equal(b.link.hidden, true, 'Mobile portfolio reading keeps explanations unobstructed');
b.state.galleryBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Leaving the portfolio reading area restores inquiry');
b.document.activeElement = b.link; b.state.galleryBottom = 2200; b.event('scroll');
assert.equal(b.link.hidden, false, 'Portfolio reading preserves focused inquiry');
b.document.activeElement = null; b.event('link:blur');
assert.equal(b.link.hidden, true, 'Blur applies portfolio reading suppression');
b.window.innerWidth = 1440; b.event('resize');
assert.equal(b.link.hidden, false, 'Desktop portfolio reading keeps floating inquiry');
b = browser({hero:false, primary:false, reading:true, width:390, observers:false});
assert.equal(b.link.hidden, true, 'Portfolio reading suppression also works without observers');
b = browser({hero:false, primary:false, studio:true, width:390});
assert.equal(b.link.hidden, true, 'Mobile service explanations remain unobstructed');
b.state.galleryBottom = 95; b.event('scroll');
assert.equal(b.link.hidden, false, 'Leaving services restores inquiry');
b.state.galleryBottom = 2200; b.window.innerWidth = 1440; b.event('resize');
assert.equal(b.link.hidden, false, 'Desktop services retain inquiry');
console.log(`Floating inquiry passed: ${catalog.length + 2} pages, mobile gallery, services and FAQ suppression, focus preservation, modal restore and observer fallback.`);
