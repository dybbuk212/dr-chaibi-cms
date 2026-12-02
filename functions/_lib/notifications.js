import {escapeHTML} from './security.js';
export async function enqueue(db,id,event){
 const now=new Date().toISOString();await db.batch(['email','whatsapp'].map(channel=>db.prepare('INSERT OR IGNORE INTO notification_jobs(id,appointment_id,event,channel,created_at,updated_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),id,event,channel,now,now)));
}
export async function processJobs(env){
 if(env.NOTIFICATIONS_ENABLED!=='true')return {enabled:false,processed:0};
 const {results}=await env.DB.prepare("SELECT id FROM notification_jobs WHERE status IN ('pending','failed') AND attempts<3 ORDER BY created_at LIMIT 10").all();
 const counts={enabled:true,sent:0,failed:0,skipped:0};
 for(const {id} of results){
  const now=new Date().toISOString();const claim=await env.DB.prepare("UPDATE notification_jobs SET status='processing', attempts=attempts+1, locked_at=?,updated_at=? WHERE id=? AND status IN ('pending','failed') AND attempts<3").bind(now,now,id).run();if(!claim.meta.changes)continue;
  const job=await env.DB.prepare('SELECT j.*, a.name,a.email,a.phone,a.language,a.whatsapp_opt_in,a.status AS appointment_status FROM notification_jobs j JOIN appointments a ON a.id=j.appointment_id WHERE j.id=?').bind(id).first();
  let status='sent',providerId=null,error=null;
  try{
   if(job.channel==='email'){
    const recipients=[env.RDV_TO,env.DOCTOR_EMAIL].filter(Boolean);const to=[...new Set(recipients)];
    if(!env.RESEND_API_KEY||!env.RDV_FROM||!to.length)throw Error('EMAIL_CONFIGURATION_MISSING');
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':job.id},body:JSON.stringify({from:env.RDV_FROM,to,subject:'Cabinet — mise à jour d’une demande',html:`<p>Une demande nécessite votre attention dans l’espace sécurisé du cabinet.</p><p>Référence : ${escapeHTML(job.appointment_id.slice(0,8))}</p><p><a href="${escapeHTML(env.SITE_URL)}/admin/">Ouvrir l’espace sécurisé</a></p><p>Aucune donnée médicale n’est incluse dans cet e-mail.</p>`})});
    if(!response.ok)throw Error('EMAIL_PROVIDER_'+response.status);providerId=(await response.json()).id||null;
   }else{
    if(!job.whatsapp_opt_in){status='skipped';error='NO_PATIENT_OPT_IN';}
    else{
     const template=job.language==='ar'?env.WHATSAPP_TEMPLATE_AR:env.WHATSAPP_TEMPLATE_FR;
     if(!env.WHATSAPP_TOKEN||!env.WHATSAPP_PHONE_NUMBER_ID||!env.WHATSAPP_GRAPH_VERSION||!template)throw Error('WHATSAPP_CONFIGURATION_MISSING');
     if(!/^v\d+\.\d+$/.test(env.WHATSAPP_GRAPH_VERSION)||!/^\d+$/.test(env.WHATSAPP_PHONE_NUMBER_ID))throw Error('WHATSAPP_CONFIGURATION_INVALID');
     // Generic approved template: one body parameter = short reference. No medical details, names or appointment time.
     const response=await fetch(`https://graph.facebook.com/${env.WHATSAPP_GRAPH_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,{method:'POST',headers:{Authorization:`Bearer ${env.WHATSAPP_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to:job.phone.replace('+',''),type:'template',template:{name:template,language:{code:job.language==='ar'?(env.WHATSAPP_LANGUAGE_AR||'ar'):(env.WHATSAPP_LANGUAGE_FR||'fr')},components:[{type:'body',parameters:[{type:'text',text:job.appointment_id.slice(0,8)}]}]}})});
     if(!response.ok)throw Error('WHATSAPP_PROVIDER_'+response.status);providerId=(await response.json()).messages?.[0]?.id||null;
    }
   }
  }catch(e){status='failed';error=/^[A-Z0-9_]+$/.test(e.message)?e.message:'PROVIDER_REQUEST_FAILED';}
  await env.DB.prepare('UPDATE notification_jobs SET status=?,provider_id=?,error_code=?,updated_at=? WHERE id=?').bind(status,providerId,error,new Date().toISOString(),id).run();counts[status]++;
 }
 return counts;
}
