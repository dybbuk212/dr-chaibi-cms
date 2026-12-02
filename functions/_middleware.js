import {authenticate,json} from './_lib/security.js';
export async function onRequest(context){
 const path=new URL(context.request.url).pathname;
 if(path==='/admin'||path.startsWith('/admin/')){
  try{await authenticate(context.request,context.env);}catch(e){return json({error:e.status?e.message:'Authentication unavailable'},e.status||503);}
 }
 const response=await context.next();const h=new Headers(response.headers);h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','strict-origin-when-cross-origin');
 if(path.startsWith('/admin')||path.startsWith('/api/admin')){h.set('Cache-Control','no-store');h.set('X-Robots-Tag','noindex, nofollow');}
 // No server-side request-body or patient-data logging.
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers:h});
}
