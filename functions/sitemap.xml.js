import {escapeHTML as esc} from './_lib/security.js';
export async function onRequestGet({env}){
 const site=new URL(env.SITE_URL).origin;
 let urls=[site+'/',site+'/ar/'];
 if(env.DB&&env.LEGAL_READY==='true'){
  const {results}=await env.DB.prepare("SELECT language,slug FROM articles WHERE status='published'").all();
  urls.push(...results.map(a=>site+(a.language==='ar'?'/ar':'')+'/articles/'+a.slug));
 }
 const xml='<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>';
 return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store'}});
}
