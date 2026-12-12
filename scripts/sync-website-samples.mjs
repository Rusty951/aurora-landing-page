import {cpSync,existsSync,lstatSync,realpathSync,mkdirSync,readdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const routeOption=args.find(arg=>arg.startsWith('--route='));
const sourceArg=args.find(arg=>!arg.startsWith('--'));
if(args.some(arg=>arg.startsWith('--')&&!arg.startsWith('--route='))||args.filter(arg=>arg.startsWith('--route=')).length>1||args.filter(arg=>!arg.startsWith('--')).length>1)throw new Error('Usage: sync-website-samples.mjs [source] [--route=canonical-route]');
const source=resolve(sourceArg||join(root,'../aurora-website-portfolio'));
const allRoutes=['15-nocte','16-seam-hotel','17-bananablack','02-bitgyeol-curtain','04-neurin-pajang','05-haebit-light','13-chaon-law','18-formkey-productivity'];
const requested=routeOption?.slice('--route='.length);
if(routeOption&&!allRoutes.includes(requested))throw new Error('Unknown canonical route: '+requested);
const routes=routeOption?[requested]:allRoutes;
const dest=join(root,'work/demos');
// Check inputs before replacing any copy, including the SEAM entry override.
const shared=routeOption?['professional']:['professional','assets','site.js','foundation.css','reading.css'];
const actual=realpathSync(source);
if(existsSync(dest)){
 const target=realpathSync(dest);
 if(lstatSync(dest).isSymbolicLink()||actual===target||actual.startsWith(target+'/')||target.startsWith(actual+'/'))throw new Error('Keep source and copies separate');
 const known=new Set([...allRoutes,'assets','professional','site.js','foundation.css','reading.css','index.html']);
 for(const entry of readdirSync(dest,{withFileTypes:true})){
  if(entry.isSymbolicLink()||(!routeOption&&!known.has(entry.name)))throw new Error('Unrecognized entry; refusing cleanup: '+entry.name);
 }
}
for(const path of [...routes.map(r=>r+'/index.html'),...shared,'professional/typography.css',...(routes.includes('16-seam-hotel')?['16-seam-hotel/flow-journey.html']:[])]){
 const item=lstatSync(join(source,path),{throwIfNoEntry:false});
 if(['assets','professional'].includes(path)?!item?.isDirectory():!item?.isFile()||!item.size)throw new Error('Missing or empty sample input: '+path);
}
if(routeOption){mkdirSync(dest,{recursive:true});for(const route of routes)rmSync(join(dest,route),{recursive:true,force:true});}
else{rmSync(dest,{recursive:true});mkdirSync(dest,{recursive:true});}
for(const entry of [...routes,...shared])cpSync(join(source,entry),join(dest,entry),{recursive:true,force:!routeOption||routes.includes(entry)});
// Publish the accepted photo-film journey at the existing SEAM entry URL.
if(routes.includes('16-seam-hotel'))cpSync(join(source,'16-seam-hotel/flow-journey.html'),join(dest,'16-seam-hotel/index.html'));
// Archive export contains public pages and static assets only.
const archive=join(dest,'17-bananablack');
if(routes.includes('17-bananablack')){
for(const entry of ['.claude','supabase','docs','tests','scripts','.github','.vercel','analytics.js','AGENTS.md','CLAUDE.md','PROJECT_GUIDE.md','vercel.json','package.json','package-lock.json','works/manage.html','works/manage.js','works/upload.html','works/upload.js','works/portrait-private.html'])rmSync(join(archive,entry),{recursive:true,force:true});
function archiveBases(folder){for(const entry of readdirSync(folder,{withFileTypes:true})){const file=join(folder,entry.name);if(entry.isDirectory())archiveBases(file);else if(entry.name.endsWith('.html')){const base='/'+file.slice(root.length+1).replace(/[^/]+$/,'').replaceAll('\\','/');writeFileSync(file,readFileSync(file,'utf8').replace(/<head>/,'<head><base href="'+base+'">'));}}}
archiveBases(archive);
}
for(const route of routes){
 if(route==='17-bananablack')continue;
 const file=join(dest,route,'index.html');let html=readFileSync(file,'utf8');
 html=html.replace(/<head>/,'<head><base href="/work/demos/'+route+'/">');
 if(route==='18-formkey-productivity')html=html.replace('href="../index.html"','href="/work?category=website"');
 html=html.replace(/<a\b[^>]*href=["'][^"']*(?:SOURCES|README)\.md[^"']*["'][^>]*>[\s\S]*?<\/a>/g,'');
 writeFileSync(file,html);
 const license=join(dest,route,'assets/fonts/BodoniModa-OFL.txt');
 if(existsSync(license))writeFileSync(license,readFileSync(license,'utf8').replace(/[ \t]+$/gm,''));
}
if(!routeOption)writeFileSync(join(dest,'index.html'),'<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=/work?category=website"><title>홈페이지 샘플</title></head><body><a href="/work?category=website">홈페이지 포트폴리오로 이동</a></body></html>');
console.log('Synced canonical samples:',routes.join(', '));
