import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync,readdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const allCatalog=JSON.parse(read('work/catalog.json'));
const photoCollections=allCatalog.filter(p=>p.collection==='photography');
const catalog=allCatalog.filter(p=>p.collection!=='photography');
assert.equal(allCatalog.length,52);
assert.equal(photoCollections.length,5);
assert.equal(photoCollections.reduce((n,p)=>n+p.slides.length,0),41);
for(const p of photoCollections) assert(read('sitemap.xml').includes(`<loc>https://www.aurorasound.kr/work/${p.slug}</loc>`),'Photo collection in sitemap');
assert.equal(catalog.length,47);
assert.equal(new Set(catalog.map(p=>p.slug)).size,47);
for(const [category,n] of Object.entries({website:8,food:6,product:0,brand:3,carousel:27,character:3})) assert.equal(catalog.filter(p=>p.category===category).length,n,category+' agreed count');
const config=JSON.parse(read('vercel.json'));
const pages=['work/index.html',...allCatalog.map(p=>`work/${p.slug}/index.html`)];
for(const p of pages) {
 const html=read(p);assert.equal((html.match(/<h1\b/g)||[]).length,1,p+' one h1');
  assert.equal((html.match(/src="\/analytics\.js\?v=10"/g) || []).length, 1, "Load GA4 once per page");
 assert(!/rebrand\/app\.js|fbq\(|gtag\(/.test(html),'No conversion or hero runtime in gallery');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'Unique IDs');
 for(const m of html.matchAll(/(?:src|href)="(\/[^"?#]+)(?:[^"<>]*)"/g)) {
  const target=resolve(root,'.'+m[1]);assert(existsSync(target),'Local target: '+m[1]);
  if(statSync(target).isDirectory())assert(existsSync(resolve(target,'index.html')),'Directory index exists');
 }
 const route=p==='work/index.html'?'/work':'/work/'+p.split('/')[1];
 assert(config.rewrites.some(r=>r.source===route&&r.destination==='/'+p),'Production route: '+route);
}
assert.equal((read('work/index.html').match(/class="work-card"/g)||[]).length,52);
assert(!existsSync(resolve(root,'work/demos/client-previews')),'Private client files never copied');
for(const p of allCatalog) {
 assert(p.width>0&&p.width<20000&&p.height>0&&p.height<30000,'Valid image dimensions');
 assert(existsSync(resolve(root,'.'+p.image)));assert(existsSync(resolve(root,'.'+p.thumb)));
 assert(statSync(resolve(root,'.'+p.thumb)).size<250000,'Gallery thumbnail budget');
 const html=read(`work/${p.slug}/index.html`);
 if(p.collection==='photography') {
  assert.match(html,/직접 촬영한/);
  assert(!/바나나블랙|BANANA BLACK|Banana Black/.test(html),'No production-brand attribution on photographs');
 }
 else if(p.category==='website')assert.match(html,p.slug==='website-bananablack'?/포트폴리오 보관본/:/고객 작업이 아닌 오로라의 자체 기획 시안/);
 else if(p.slides) assert.match(html,/오로라 자체/);
 else assert.match(html,/AI/);
 if(p.slug.startsWith('bb-'))assert.match(html,/콘셉트 스케치/);
}
const sourceFiles=JSON.parse(read('docs/PORTFOLIO-SOURCES.json'));
assert.equal(sourceFiles.length,52);
assert(!sourceFiles.some(p=>/01_original|client-previews/.test(p.source||p.source_directory||'')));
assert(config.headers.some(r=>r.source==='/work/demos/:path*'&&r.headers.some(h=>h.value==='noindex, nofollow')));
// Verify the real catalog through both browsing modes and enlargement interactions.
const gallery = read('work/index.html');
assert.equal((gallery.match(/data-full-image=/g)||[]).length,44);
assert.equal((gallery.match(/target="_blank" rel="noopener"/g)||[]).length,9,'Eight website links plus original image');
assert.match(gallery,/<dialog class="work-lightbox" aria-labelledby="work-lightbox-title">/);
for (const p of catalog.filter(p=>p.category==='website')) {
 const card=gallery.match(new RegExp('<article class="work-card"[^>]*data-category="website"[^>]*>.*?href="/work/'+p.slug+'".*?</article>'))?.[0];
 assert(card && /href="\/work\/demos\//.test(card),'Website opens live demo and offers description');
}
function browser(start='http://localhost/work?category=images',nativeDialog=true,withObserver=false) {
 const subButtons=['images','food','brand','carousel','character'].map(filter=>({dataset:{filter},attrs:{},setAttribute(k,v){this.attrs[k]=v;}}));
 const photoButtons=['photography','photo-product','photo-food','photo-dessert','photo-space','photo-portrait'].map(filter=>({dataset:{filter},attrs:{},setAttribute(k,v){this.attrs[k]=v;}}));
 const members=[...catalog,...photoCollections];
 const kinds=['website','images','photography'].map(filter=>({dataset:{filter},attrs:{},setAttribute(k,v){this.attrs[k]=v;}}));
 const links=members.map(p=>p.category==='website'?null:{
  dataset:{fullImage:p.image,imageTitle:p.subtitle,imageBadge:p.badge,slides:p.slides?JSON.stringify(p.slides):undefined}, href:'http://localhost/work/'+p.slug, isConnected:true, focused:false,
  querySelector:()=>({alt:p.subtitle+' 자체 AI 이미지'}), focus(){this.focused=true;}
 });
 const cards=members.map((p,i)=>({dataset:{category:p.category,collection:p.collection==='photography'?'photography':p.slug.startsWith('bb-')?'sketch':'curated',imageCount:p.collection==='photography'?String(p.slides.length):undefined},hidden:false,querySelector:()=>links[i]}));
 const callbacks={};const filters={dataset:{kind:'images'},hidden:false,querySelectorAll:()=>subButtons};
 const photoFilters={dataset:{kind:'photography'},hidden:false,querySelectorAll:()=>photoButtons};
 const controls={hidden:true,querySelector:()=>filters,querySelectorAll:s=>s==='.work-filters'?[filters,photoFilters]:s.includes('work-kinds')?kinds:[...kinds,...subButtons,...photoButtons],contains:b=>[...kinds,...subButtons,...photoButtons].includes(b),addEventListener:(e,fn)=>{callbacks[e]=fn;},getBoundingClientRect:()=>({height:104})};
 const ids=['work-photography','work-count','work-section-title','work-hint','work-sketches','work-curated','work-websites','work-websites-title','work-curated-count','work-sketch-count','gallery','work-lightbox-image','work-lightbox-title','work-lightbox-badge','work-lightbox-detail','work-lightbox-original','work-lightbox-transcript','work-lightbox-text','work-lightbox-prev','work-lightbox-next','work-lightbox-position'];
 const nodes=Object.fromEntries(ids.map(id=>[id,{textContent:'',open:false,hidden:false,events:{},addEventListener(e,fn){this.events[e]=fn;},removeAttribute(k){delete this[k];},getBoundingClientRect:()=>({top:240})}]));
 const grid={addEventListener:(e,fn)=>{callbacks.gridClick=fn;}};nodes['work-grid']=grid;
 const dialogEvents={};const dialog={open:false,isConnected:true,showModal:nativeDialog?function(){this.open=true;}:undefined,close(){this.open=false;dialogEvents.close();},addEventListener:(e,fn)=>{dialogEvents[e]=fn;},getBoundingClientRect:()=>({left:10,top:10,right:100,bottom:100})};
 const classNames=new Set();const pop={};const styles={};const header={height:88,getBoundingClientRect(){return{height:this.height};}};const observed=[];let observerCallback;
 const context={document:{querySelector:s=>s==='.work-controls'?controls:s==='.header'?header:dialog,querySelectorAll:()=>cards,getElementById:id=>nodes[id],body:{style:{setProperty:(k,v)=>{styles[k]=v;}},classList:{add:v=>classNames.add(v),remove:v=>classNames.delete(v)}}},window:{scrollY:0,scrollTo:v=>{callbacks.scroll=v;},addEventListener:(e,fn)=>{pop[e]=fn;},dispatchEvent:event=>{pop[event.type]?.(event);}},location:{href:start},URL,Event,history:{replaceState:(s,t,u)=>{context.location.href=u.href;}}};
 if(withObserver)context.ResizeObserver=class {constructor(cb){observerCallback=cb;}observe(node){observed.push(node);}};
 vm.runInNewContext(read('work/work.js'),context);
 const visible=()=>cards.filter(c=>!c.hidden&&(c.dataset.collection!=='sketch'||nodes['work-sketches'].open));
 const expand=()=>{nodes['work-sketches'].open=true;nodes['work-sketches'].events.toggle();};
 return {links,cards,filters,photoFilters,photoButtons,kinds,subButtons,nodes,dialog,dialogEvents,classNames,callbacks,context,pop,controls,visible,expand,styles,header,observed,observerCallback};
}
const b=browser();assert.equal(b.controls.hidden,false);assert.equal(b.visible().length,39);assert.equal(b.nodes['work-count'].textContent,'이미지 39개');
assert.equal(b.styles['--work-header-height'],'88px');assert.equal(b.styles['--work-controls-height'],'104px');
b.header.height=96;b.pop.resize();assert.equal(b.styles['--work-header-height'],'96px','Resize fallback updates sticky offset');
const observed=browser(undefined,true,true);assert.equal(observed.observed.length,2);observed.header.height=102;observed.observerCallback();assert.equal(observed.styles['--work-header-height'],'102px','Header resizing updates sticky offset');
for(const [category,total,initial,sketches] of [['website',8,8,0],['food',6,6,0],['brand',3,3,0],['carousel',27,27,0],['character',3,3,0],['images',39,39,0]]) {
 const button=[...b.kinds,...b.subButtons].find(x=>x.dataset.filter===category);b.callbacks.click({target:{closest:()=>button}});
 assert.equal(b.cards.filter(c=>!c.hidden).length,total);assert.equal(b.visible().length,initial);assert.equal(button.attrs['aria-pressed'],'true');
 assert.equal(b.filters.hidden,category==='website');assert.equal(b.nodes['work-sketches'].hidden,sketches===0);
 assert.equal(b.nodes['work-curated'].hidden,category==='website');assert.equal(b.nodes['work-websites'].hidden,category!=='website');
 assert.equal(b.nodes['work-sketch-count'].textContent,sketches);assert.equal(b.nodes['work-curated-count'].textContent,initial);
 assert.equal(b.nodes['work-hint'].textContent.includes('콘셉트 스케치'),sketches>0,'Sketch guidance only accompanies an available sketch group');
 assert.equal(b.nodes['work-hint'].textContent.includes('새 탭'),category==='website','Website guidance follows the selected browsing mode');
 const base=`${category==='website'?'웹사이트':'이미지'} ${total}개`;
 assert.equal(b.nodes['work-count'].textContent,base+(sketches?`, ${initial}개 표시, 스케치 ${sketches}개 접힘`:''));
 assert.equal(b.kinds.find(button=>button.dataset.filter==='images').attrs['aria-pressed'],String(category!=='website'));
 if(sketches){b.expand();assert.equal(b.visible().length,total);assert.equal(b.nodes['work-count'].textContent,base);}
 assert.equal(b.callbacks.scroll.top,144,'New filter returns to gallery below measured header');
}
assert(b.context.location.href.includes('category=images'));
for(const [category,n] of Object.entries({website:8,'website-signature':8,'website-essential':8,food:6,carousel:27,character:3,unknown:8,all:8,photography:5,'photo-product':1,'photo-food':1,'photo-dessert':1,'photo-space':1,'photo-portrait':1})) {
 const state=browser('http://localhost/work?category='+category);assert.equal(state.visible().length,n,'URL state '+category);
}
b.context.location.href='http://localhost/work?category=website';b.pop.popstate();assert.equal(b.visible().length,8);
b.context.location.href='http://localhost/work?category=images';b.pop.popstate();assert.equal(b.visible().length,39,'History restores the concept selection');
// One website list, including shared links saved before the groups were merged.
const defaultPlaces=browser('http://localhost/work');
assert.equal(defaultPlaces.visible().length,8,'Opening the portfolio without a category shows websites first');
assert.equal(defaultPlaces.kinds[0].attrs['aria-pressed'],'true');
defaultPlaces.callbacks.click({target:{closest:()=>defaultPlaces.kinds.find(button=>button.dataset.filter==='photography')}});
assert.equal(defaultPlaces.visible().length,5);
assert.equal(new URL(defaultPlaces.context.location.href).searchParams.get('category'),'photography','Photo selection survives refresh after changing the default');
assert.equal(browser(defaultPlaces.context.location.href).visible().length,5);
assert.deepEqual([...gallery.match(/<div class="work-kinds".*?<\/div>/s)[0].matchAll(/data-filter="([^"]+)"/g)].map(m=>m[1]),['website','images','photography']);
const websitePlaces=browser('http://localhost/work?category=website');
assert.equal(websitePlaces.visible().length,8);
assert.equal(websitePlaces.nodes['work-websites'].hidden,false);
assert.equal(websitePlaces.nodes['work-section-title'].textContent,'Website');
assert.equal(websitePlaces.nodes['work-count'].textContent,'웹사이트 8개');
assert.equal(websitePlaces.kinds.find(b=>b.dataset.filter==='website').attrs['aria-pressed'],'true');
assert.deepEqual(websitePlaces.visible().map(c=>c.dataset.websiteColumn),['left','right','left','right','left','right','left','right'],'Stagger follows the full website list');
for(const legacy of ['website-signature','website-essential']) {
 const shared=browser('http://localhost/work?category='+legacy+'&ref=shared#gallery');
 assert.equal(shared.visible().length,8,'Legacy shared link shows all eight sites');
 const normalized=new URL(shared.context.location.href);
 assert.equal(normalized.searchParams.get('category'),'website');
 assert.equal(normalized.searchParams.get('ref'),'shared');
 assert.equal(normalized.hash,'#gallery');
 shared.context.location.href='http://localhost/work?category=images';shared.pop.popstate();
 shared.context.location.href='http://localhost/work?category='+legacy;shared.pop.popstate();
 assert.equal(shared.visible().length,8,'History restores the combined website list');
 assert.equal(new URL(shared.context.location.href).searchParams.get('category'),'website');
}
assert(!gallery.includes('work-website-filters'),'No second website navigation');
assert(!/data-filter="website-(?:signature|essential)"/.test(gallery));
assert.deepEqual(catalog.filter(p=>p.category==='website').map(p=>p.slug),['website-formkey','website-nocte','website-seam','website-haebit','website-bitgyeol','website-chaon','website-neurin','website-bananablack'],'Impactful graphics and spaces lead the approved website order');

// Instagram feed carousels lead the concepts; the single-image viewer is checked from the first single image.
const conceptList=catalog.filter(p=>p.category!=='website');const firstSingle=conceptList.findIndex(p=>!p.slides);
const link=b.links[catalog.indexOf(conceptList[firstSingle])];
const secondConcept=conceptList[firstSingle+1];
const secondConceptLink=b.links[catalog.indexOf(secondConcept)];
function imageClick(link,extra={}) {let prevented=false;const event={target:{closest:()=>link},button:0,preventDefault(){prevented=true;},...extra};b.callbacks.gridClick(event);return prevented;}
assert.equal(imageClick(link,{metaKey:true}),false);assert.equal(b.dialog.open,false,'Modified click retains native link');
assert.equal(imageClick(link),true);assert.equal(b.dialog.open,true);assert.equal(b.nodes['work-lightbox-image'].src,link.dataset.fullImage);assert.equal(b.nodes['work-lightbox-image'].alt,link.querySelector('img').alt);assert.equal(b.nodes['work-lightbox-detail'].href,link.href);assert(b.classNames.has('work-image-open'));
assert.equal(b.nodes['work-lightbox-original'].href,link.dataset.fullImage);assert.equal(b.nodes['work-lightbox-transcript'].hidden,true);
assert.equal(b.nodes['work-lightbox-position'].textContent,`${firstSingle+1} / 39`);
b.nodes['work-lightbox-next'].events.click();
assert.equal(b.nodes['work-lightbox-position'].textContent,`${firstSingle+2} / 39`);assert.equal(b.nodes['work-lightbox-title'].textContent,secondConcept.subtitle);
assert.equal(b.nodes['work-lightbox-original'].href,secondConcept.image);assert.equal(b.nodes['work-lightbox-detail'].href,secondConceptLink.href);
b.nodes['work-lightbox-prev'].events.click();assert.equal(b.nodes['work-lightbox-image'].src,link.dataset.fullImage);
b.dialogEvents.click({target:b.dialog,clientX:50,clientY:50});assert.equal(b.dialog.open,true,'Interior does not close image');
b.dialogEvents.click({target:b.dialog,clientX:150,clientY:150});assert.equal(b.dialog.open,false);assert(link.focused);assert(!b.classNames.has('work-image-open'));assert.equal(b.nodes['work-lightbox-image'].src,undefined);assert.equal(b.nodes['work-lightbox-original'].href,undefined);
// The viewer must stay within the selected category and its expanded sections.
b.context.location.href='http://localhost/work?category=food';b.pop.popstate();
const food=catalog.map((p,i)=>p.category==='food'&&!p.slug.startsWith('bb-')?b.links[i]:null).filter(Boolean);
assert(imageClick(food[0]));assert.equal(b.nodes['work-lightbox-position'].textContent,'1 / 6');
b.nodes['work-lightbox-prev'].events.click();assert.equal(b.nodes['work-lightbox-detail'].href,food.at(-1).href);assert.equal(b.nodes['work-lightbox-position'].textContent,'6 / 6');
let prevented=false;b.dialogEvents.keydown({key:'ArrowRight',preventDefault(){prevented=true;}});assert(prevented);assert.equal(b.nodes['work-lightbox-detail'].href,food[0].href);
b.dialogEvents.keydown({key:'ArrowLeft',metaKey:true,preventDefault(){assert.fail('Modified shortcut intercepted');}});assert.equal(b.nodes['work-lightbox-detail'].href,food[0].href);
b.dialogEvents.keydown({key:'ArrowLeft',preventDefault(){}});assert.equal(b.nodes['work-lightbox-detail'].href,food.at(-1).href);
b.nodes['work-lightbox-next'].events.click();assert.equal(b.nodes['work-lightbox-detail'].href,food[0].href);
b.dialog.close();assert(food[0].focused,'Focus returns to opening card after navigation');
const fallback=browser('http://localhost/work',false);assert.equal(fallback.callbacks.gridClick,undefined,'Unsupported dialog keeps existing detail links');
assert.match(gallery,/<details class="work-sketches" id="work-sketches" hidden><summary>/,'Empty sketch group stays hidden without JavaScript');
assert(!allCatalog.some(p=>p.slug.startsWith('bb-')||['veil','still','daybreak'].includes(p.slug)),'Retired concept studies stay out of the portfolio');
assert(['bb-p-0001','veil','still','daybreak'].every(s=>config.redirects?.some(r=>r.source==='/work/'+s&&r.destination==='/work?category=images')),'Retired concept pages redirect to the concepts list');
assert.match(gallery,/<a id="work-lightbox-original"[^>]*target="_blank"[^>]*rel="noopener"/);
const cardMarkup=[...gallery.matchAll(/<article class="work-card".*?<\/article>/gs)].map(m=>m[0]);
const markupOrder=cardMarkup.map(c=>c.match(/href="\/work\/(?!demos\/)([^"/]+)"/)[1]);
assert.deepEqual(markupOrder,allCatalog.map(p=>p.slug),'Catalog and visible order match');
assert(allCatalog.slice(0,8).every(p=>p.category==='website'),'Eight websites first');
assert(allCatalog.slice(-5).every(p=>p.collection==='photography'),'Five photo collections last');
const concepts=catalog.filter(p=>p.category!=='website');
assert(concepts.slice(0,26).every(p=>p.slug.startsWith('feed-')&&p.category==='carousel'),'26 recent Instagram feed concepts lead, newest first');
assert(concepts.slice(26,35).every(p=>!p.slug.startsWith('bb-')&&!p.slides),'9 finished concepts follow');
assert.equal(concepts.length,39);

console.log('Portfolio passed: 52 collections and works, filters, 8 direct demos, 8-slide carousel, 26 Instagram feed concepts, 3 character series, previous/next, keyboard, touch gestures, focus and fallback.');

// Real series metadata must match the clickable HTML and static fallback pages.
const decodeAttr=s=>s.replace(/&quot;/g,'"').replace(/&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
assert(!JSON.stringify(catalog).includes('/Users/'),'No private source paths in public catalog');
assert(concepts.slice(35,39).every(p=>['carousel','character'].includes(p.category)),'Own series follow the 9 finished images');
for (const p of catalog.filter(p=>p.slides)) {
 assert.equal(p.slides.length,p.slug==='aurora-carousel-ai'?8:3);
 const card=cardMarkup.find(c=>c.includes('href="/work/'+p.slug+'"'));
 const slides=JSON.parse(decodeAttr(card.match(/data-slides="([^"]+)"/)[1]));
 assert.deepEqual(slides,p.slides.map(({image,alt,caption,text})=>({image,alt,caption,...(text?{text}:{})})));
 const html=read(`work/${p.slug}/index.html`);
 for(const slide of p.slides) {
  assert(slide.width>0&&slide.height>0);
  assert(existsSync(resolve(root,'.'+slide.image)));
  assert(existsSync(resolve(root,'.'+slide.thumb)));
  assert(statSync(resolve(root,'.'+slide.thumb)).size<250000);
  assert(html.includes(`src="${slide.image}"`),'Series fallback includes every image');
 }
}
function select(category) {b.context.location.href='http://localhost/work?category='+category;b.pop.popstate();}
select('carousel');
const carouselIndex=catalog.findIndex(p=>p.slug==='aurora-carousel-ai');
const carousel=catalog[carouselIndex], carouselLink=b.links[carouselIndex];
assert(imageClick(carouselLink));assert.equal(b.nodes['work-lightbox-position'].textContent,'1 / 8');
assert.equal(b.nodes['work-lightbox-text'].textContent,carousel.slides[0].text);assert.equal(b.nodes['work-lightbox-transcript'].hidden,false);b.nodes['work-lightbox-transcript'].open=true;
b.nodes['work-lightbox-prev'].events.click();assert.equal(b.nodes['work-lightbox-position'].textContent,'8 / 8');
assert.equal(b.nodes['work-lightbox-image'].src,carousel.slides[7].image);assert.equal(b.nodes['work-lightbox-original'].href,carousel.slides[7].image);assert.equal(b.nodes['work-lightbox-text'].textContent,carousel.slides[7].text);assert.equal(b.nodes['work-lightbox-transcript'].open,true,'Transcript stays open while reading slides');
assert.equal(b.nodes['work-lightbox-detail'].href,carouselLink.href);
b.nodes['work-lightbox-next'].events.click();assert.equal(b.nodes['work-lightbox-position'].textContent,'1 / 8');
b.dialogEvents.keydown({key:'ArrowRight',preventDefault(){}});assert.equal(b.nodes['work-lightbox-position'].textContent,'2 / 8');
const imageNode=b.nodes['work-lightbox-image'];
function swipe(from,to) {imageNode.events.touchstart({touches:[{clientX:from[0],clientY:from[1]}]});imageNode.events.touchend({changedTouches:[{clientX:to[0],clientY:to[1]}]});}
swipe([160,100],[40,105]);assert.equal(b.nodes['work-lightbox-position'].textContent,'3 / 8');
swipe([40,100],[160,105]);assert.equal(b.nodes['work-lightbox-position'].textContent,'2 / 8');
swipe([100,100],[110,220]);assert.equal(b.nodes['work-lightbox-position'].textContent,'2 / 8','Vertical scroll does not advance');
imageNode.events.touchstart({touches:[{clientX:160,clientY:100},{clientX:180,clientY:100}]});
imageNode.events.touchend({changedTouches:[{clientX:40,clientY:100}]});assert.equal(b.nodes['work-lightbox-position'].textContent,'2 / 8','Pinch does not advance');
b.dialog.close();assert(carouselLink.focused);assert(!b.classNames.has('work-image-open'));assert.equal(b.nodes['work-lightbox-text'].textContent,'');assert.equal(b.nodes['work-lightbox-transcript'].hidden,true);assert.equal(b.nodes['work-lightbox-transcript'].open,false);
select('carousel');
for(const [i,p] of catalog.entries()) if(p.slug.startsWith('feed-')) {
 const link=b.links[i];assert(imageClick(link));
 assert.equal(b.nodes['work-lightbox-position'].textContent,'1 / 3');assert.equal(b.nodes['work-lightbox-transcript'].hidden,true,'Feed concepts carry no editorial transcript');
 for(let j=0;j<3;j++) {assert.equal(b.nodes['work-lightbox-image'].src,p.slides[j].image);assert.equal(b.nodes['work-lightbox-title'].textContent,p.subtitle+' / '+p.slides[j].caption);b.nodes['work-lightbox-next'].events.click();}
 assert.equal(b.nodes['work-lightbox-position'].textContent,'1 / 3');b.dialog.close();assert(link.focused);
}
select('character');
for(const [i,p] of catalog.entries()) if(p.category==='character') {
 const link=b.links[i];assert(imageClick(link));
 assert.equal(b.nodes['work-lightbox-position'].textContent,'1 / 3');assert.equal(b.nodes['work-lightbox-transcript'].hidden,true,'Character series has no stale editorial text');
 for(let j=0;j<3;j++) {
  assert.equal(b.nodes['work-lightbox-image'].src,p.slides[j].image);
  assert.equal(b.nodes['work-lightbox-image'].alt,p.slides[j].alt);
  assert.equal(b.nodes['work-lightbox-detail'].href,link.href);
  assert.equal(b.nodes['work-lightbox-title'].textContent,p.subtitle+' / '+p.slides[j].caption);
  b.nodes['work-lightbox-next'].events.click();
 }
 assert.equal(b.nodes['work-lightbox-position'].textContent,'1 / 3');assert.equal(b.nodes['work-lightbox-transcript'].hidden,true,'Character series has no stale editorial text');b.dialog.close();assert(link.focused);
}
select('carousel');carouselLink.dataset.slides='malformed';assert(imageClick(carouselLink));
assert.equal(b.nodes['work-lightbox-position'].textContent,'27 / 27','Malformed series falls back to one image among the 27 Instagram cards');assert.equal(b.nodes['work-lightbox-transcript'].hidden,true,'Invalid metadata retains safe image fallback');
b.dialog.close();
console.log('Series passed: all 26 source images connected, no private paths, static fallback and malformed metadata fallback.');

// The recovered portfolio must stay complete and self-contained, including its
// static pages when JavaScript or the original site's image service is absent.
const expectedPhotos={'photo-product':11,'photo-food':9,'photo-dessert':6,'photo-space':4,'photo-portrait':11};
const destinations=new Set();
for(const p of photoCollections) {
 assert.equal(p.slides.length,expectedPhotos[p.category]);
 const page=read(`work/${p.slug}/index.html`);
 assert(!/supabase\.co|portrait-private|data-src=/.test(page),'Imported gallery never depends on the source service or private pages');
 assert.equal((page.match(/data-full-image=/g)||[]).length,p.slides.length,'Every imported image has a static enlargement link');
 const source=sourceFiles.find(s=>s.slug===p.slug);
 assert.equal(source.images.length,p.slides.length,'Source inventory and gallery agree');
 for(const [i,slide] of p.slides.entries()) {
  assert(!destinations.has(slide.image),'No repeated destination');destinations.add(slide.image);
  assert(page.includes(`src="${slide.image}"`),'Every recovered image is available without scripting');
  assert(!/_(?:hero|env|char_[12])\.png$/.test(source.images[i].source_path),'Unused prototype images remain excluded');
  const bytes=readFileSync(resolve(root,'.'+slide.image));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),source.images[i].sha256,'Published image matches reviewed import');
 }
}
assert.equal(destinations.size,41);
const photos=browser('http://localhost/work?category=photography');
assert.equal(photos.visible().length,5,'Photo shows the five existing collections');
assert.equal(photos.nodes['work-count'].textContent,'사진과 비주얼 5개 모음, 41장');
assert.equal(photos.filters.hidden,true);assert.equal(photos.photoFilters.hidden,false);
const photoLink=photos.links.find(l=>l&&l.href.endsWith('/banana-product'));
let photoPrevented=false;
photos.callbacks.gridClick({target:{closest:()=>photoLink},button:0,preventDefault(){photoPrevented=true;}});
assert(photoPrevented&&photos.dialog.open);
assert.equal(photos.nodes['work-lightbox-position'].textContent,'1 / 11');
for(let i=0;i<11;i++)photos.nodes['work-lightbox-next'].events.click();
assert.equal(photos.nodes['work-lightbox-position'].textContent,'1 / 11','All images are navigable and wrap within the collection');
photos.dialog.close();assert(photoLink.focused,'Closing returns focus to the collection');
photos.callbacks.click({target:{closest:()=>photos.photoButtons[0]}});
assert.equal(new URL(photos.context.location.href).searchParams.get('category'),'photography','Photo remains an explicit refreshable selection');
console.log('Banana Black import passed: 41 images, five collections, checksums, static fallback, source isolation and gallery navigation.');


// Demo documents must resolve assets at Vercel's canonical URL without a slash.
let demoDocuments = 0;
for (const rule of config.rewrites.filter(r => r.source.startsWith('/work/demos/'))) {
 const folder = dirname(resolve(root, '.' + rule.destination));
 for (const file of readdirSync(folder).filter(file => file.endsWith('.html'))) {
  const documentPath = file === 'index.html' ? rule.source : rule.source + '/' + file;
  const html = readFileSync(resolve(folder, file), 'utf8');
  const refs = [...html.matchAll(/(?:src|href|poster)=["']([^"']+)["']/g)].map(m => m[1]);
  refs.push(...[...html.matchAll(/url\(&quot;([^&]+)&quot;\)/g)].map(m => m[1]));
  for (const ref of refs) {
   if (ref.startsWith('#')) continue;
   const url = new URL(ref.replace(/&amp;/g, '&'), 'https://www.aurorasound.kr' + (html.match(/<base href="([^"]+)"/)?.[1] || documentPath));
   if (url.origin !== 'https://www.aurorasound.kr') continue;
   const target = resolve(root, '.' + decodeURIComponent(url.pathname));
   assert(existsSync(target), 'Demo URL after canonical redirect: ' + documentPath + ' -> ' + url.pathname);
   assert(!/\/(?:SOURCES|README)\.md$/.test(url.pathname), 'Demo must not link to deployment-excluded notes: ' + documentPath);
   if (statSync(target).isDirectory()) assert(existsSync(resolve(target, 'index.html')), 'Demo directory link needs an index: ' + url.pathname);
  }
  demoDocuments++;
 }
}
console.log('Demo canonical routes passed: ' + demoDocuments + ' HTML documents.');

// Check the actual website card assignments and routes, not only the catalog model.
const demoRoutes={'website-formkey':'18-formkey-productivity','website-bananablack':'17-bananablack','website-nocte':'15-nocte','website-seam':'16-seam-hotel','website-bitgyeol':'02-bitgyeol-curtain','website-neurin':'04-neurin-pajang','website-haebit':'05-haebit-light','website-chaon':'13-chaon-law'};
for(const card of cardMarkup.filter(c=>c.includes('data-category="website"'))){
 const slug=card.match(/href="\/work\/(website-[^"/]+)"/)[1];
 const item=allCatalog.find(p=>p.slug===slug);
 assert(!card.includes('data-website-tier='),'Cards have no retired tier assignment');
 assert(card.includes('<span class="work-badge">'+item.badge+'</span>'),'Card describes its field and sample or archive status');
 assert(card.includes('href="/work/demos/'+demoRoutes[slug]+'/"'),'Card opens its own sample');
 const captureVersion=sourceFiles.find(source=>source.slug===slug)?.sample_version||(slug==='website-seam'?'49':slug==='website-bananablack'?'48':'47');
 assert(card.includes('src="'+item.thumb+'?v='+captureVersion+'"'),'Card uses its own capture and recorded cache revision');
}
