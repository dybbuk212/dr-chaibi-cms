import {createRemoteJWKSet,jwtVerify} from 'jose';
export const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
export function fail(message,status=400){throw Object.assign(new Error(message),{status});}
export function checkOrigin(request,env){
 const origin=request.headers.get('Origin');
 if(!env.SITE_URL || origin!==new URL(env.SITE_URL).origin)fail('Origin not allowed',403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail('JSON required',415);
}
export async function readBody(request){
 const reader=request.body?.getReader();if(!reader)fail('Body required');
 let size=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>65536){await reader.cancel();fail('Request too large',413);}parts.push(value);}
 let bytes=new Uint8Array(size),offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}
 try{return JSON.parse(new TextDecoder().decode(bytes));}catch{fail('Invalid JSON');}
}
export const text=(value,max=200)=>typeof value==='string'?value.trim().slice(0,max):'';
export function requireText(value,max=200){if(typeof value!=='string'||!value.trim()||value.length>max)fail('Invalid field');return value.trim();}
let jwks, lastIssuer;
export async function authenticate(request,env){
 const issuer=env.CF_ACCESS_ISSUER?.replace(/\/$/,'');
 if(!issuer||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!env.CF_ACCESS_AUD)fail('Access configuration missing',503);
 const token=request.headers.get('Cf-Access-Jwt-Assertion');if(!token)fail('Authentication required',401);
 if(lastIssuer!==issuer){jwks=createRemoteJWKSet(new URL(issuer+'/cdn-cgi/access/certs'));lastIssuer=issuer;}
 let payload;try{({payload}=await jwtVerify(token,jwks,{issuer,audience:env.CF_ACCESS_AUD,algorithms:['RS256']}));}catch{fail('Invalid Access identity',401);}
 const email=String(payload.email||'').toLowerCase();let roles={};try{roles=JSON.parse(env.CMS_ROLES_JSON||'{}');}catch{fail('Roles configuration invalid',503);}
 const role=roles[email];if(!['doctor','secretary','moderator'].includes(role))fail('Access denied',403);
 return {email,role};
}
export function permit(user,roles){if(!roles.includes(user.role))fail('Not permitted',403);}
export async function audit(db,user,action,type,id){await db.prepare('INSERT INTO audit_log VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),user.email,action,type,id,new Date().toISOString()).run();}
export function escapeHTML(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
