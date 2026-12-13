import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

// 문의 페이지(/contact)는 홈의 문의 구간을 그대로 옮겨 만든다. 폼을 고칠 때는 index.html만 고치고 이 스크립트를 다시 돌린다.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(resolve(root, path), 'utf8');
const pick = (source, pattern, name) => {
  const found = source.match(pattern)?.[0];
  if (!found) throw new Error('Missing ' + name);
  return found;
};

export function buildContactPage() {
  const home = read('index.html');
  const shell = read('journal/index.html');
  const title = '프로젝트 문의 | 오로라의소리';
  const description = '업종과 맡기고 싶은 일을 남겨 주세요. 확인한 뒤 연락드리고, 첫 상담에서 어디서부터 시작할지 함께 정합니다.';
  const canonical = 'https://www.aurorasound.kr/contact';
  const version = name => pick(home, new RegExp('/rebrand/' + name.replace('.', '\\.') + '\\?v=\\d+'), name);

  const head = pick(shell, /<head>[\s\S]*?<\/head>/, 'shared head')
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, '$1' + description)
    .replace(/(<link rel="canonical" href=")[^"]*/, '$1' + canonical)
    .replace(/(<meta property="og:title" content=")[^"]*/, '$1' + title)
    .replace(/(<meta property="og:description" content=")[^"]*/, '$1' + description)
    .replace(/(<meta property="og:url" content=")[^"]*/, '$1' + canonical)
    .replace(/\/rebrand\/style\.css\?v=\d+/, version('style.css'))
    .replace('<link rel="canonical"', `<link rel="stylesheet" href="${version('v2.css')}"><link rel="canonical"`)
    .replace('</head>', `<script src="${version('contact.js')}" defer></script><script src="${version('inquiry.js')}" defer></script></head>`);

  const header = pick(shell, /<header\b[\s\S]*?<\/header>/, 'shared header')
    .replace(/ aria-current="page"/g, '')
    .replace(/<a class="contact-link"[^>]*>/, '<a class="contact-link" href="/contact">');
  const footer = pick(shell, /<footer\b[\s\S]*?<\/footer>/, 'shared footer');

  const section = pick(home, /<section\b[^>]*\bid="contact"[\s\S]*?<\/section>/, 'homepage contact section')
    .replace(/<p class="eyebrow reveal">[^<]*<\/p>/, '<p class="eyebrow">CONTACT</p>')
    .replace(/\n\s+/g, '\n');
  if (!section.includes('id="contact-title"') || !section.includes('id="final-cta-group"')) throw new Error('Contact section changed shape');

  return `<!doctype html>\n<html lang="ko">${head}\n<body class="v2 contact-page journal-connected"><a class="skip" href="#main">본문으로 바로가기</a>${header}<main id="main"><h1 class="sr-only">프로젝트 문의</h1>\n${section}\n</main>${footer}</body></html>\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(resolve(root, 'contact'), {recursive: true});
  writeFileSync(resolve(root, 'contact/index.html'), buildContactPage());
  console.log('Contact page generated from the homepage inquiry section.');
}
