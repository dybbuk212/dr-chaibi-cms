import {build} from 'vite';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import React from 'react';
import {renderToString} from 'react-dom/server';
const domain=process.env.SITE_URL||'https://dermatologue-tanger.com';
if(!/^https:\/\/[^/]+$/.test(domain))throw Error('SITE_URL must be an HTTPS origin without trailing slash');
await build();
for(const lang of ['fr','ar']){
 const source=lang==='ar'?'main-ar':'main';
 const dir='.prerender/'+lang;
 await build({configFile:false,plugins:[(await import('@vitejs/plugin-react')).default()],build:{ssr:`src/${source}.jsx`,outDir:dir,emptyOutDir:true}});
 const {App}=await import(pathToFileURL(path.resolve(dir,source+'.js')).href);
 let body=renderToString(React.createElement(App));body=body.replace(/<link rel="preload" as="image"[^>]*?\/>/g,'');
 const dest=lang==='ar'?'dist/ar/index.html':'dist/index.html';
 let html=await fs.readFile(lang==='ar'?'dist/ar.html':'dist/index.html','utf8');
 let metadata=await fs.readFile(`seo/head-${lang}.html`,'utf8');metadata=metadata.replaceAll('https://dermatologue-tanger.com',domain);
 html=html.replace(/<head>([\s\S]*?)<\/head>/,(whole,head)=>{
  const assets=head.match(/<(?:script|link)\b[^>]*(?:src|href)="\/assets\/[^>]*(?:><\/script>|>)/g)||[];
  return '<head>'+metadata+assets.join('')+'</head>';
 }).replace('<div id="root"></div>','<div id="root">'+body+'</div>');
 html=html.replace('<html lang="fr">','<html lang="fr-MA" dir="ltr">');
 await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,html);
}
await fs.mkdir('dist/admin',{recursive:true});await fs.rename('dist/admin.html','dist/admin/index.html');await fs.rm('dist/ar.html');
// Prevent Pages' default SPA fallback returning the homepage for deleted URLs.
await fs.writeFile('dist/404.html','<!doctype html><html lang="fr"><meta charset="utf-8"><title>Page introuvable</title><h1>Page introuvable / الصفحة غير موجودة</h1><a href="/">Accueil / الرئيسية</a></html>');
await fs.writeFile('dist/_routes.json',JSON.stringify({version:1,include:['/api/*','/admin','/admin/*','/articles/*','/ar/articles/*','/sitemap.xml'],exclude:[]}));
await fs.writeFile('dist/robots.txt',`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${domain}/sitemap.xml\n`);
console.log('Bilingual pages prerendered. Booking and notifications remain disabled until configured.');
