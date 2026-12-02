import React,{useEffect,useState} from 'react';
export default function PublishedArticles({lang}){
 const [articles,setArticles]=useState([]);
 useEffect(()=>{let active=true;fetch('/api/articles?lang='+lang).then(r=>r.ok?r.json():[]).then(a=>{if(active&&Array.isArray(a))setArticles(a);}).catch(()=>{});return()=>{active=false;};},[lang]);
 if(!articles.length)return null;
 return <section className="section advice"><p className="eyebrow">{lang==='ar'?'مقالات معتمدة':'ARTICLES VALIDÉS'}</p><h2>{lang==='ar'?'من العيادة':'Les publications du cabinet'}</h2><div className="guide-grid">{articles.map(a=><article key={a.slug}><h3><a href={(lang==='ar'?'/ar':'')+'/articles/'+a.slug}>{a.title}</a></h3><p>{a.excerpt}</p><a className="underlink" href={(lang==='ar'?'/ar':'')+'/articles/'+a.slug}>{lang==='ar'?'قراءة المقال':'Lire l’article'} →</a></article>)}</div></section>;
}
