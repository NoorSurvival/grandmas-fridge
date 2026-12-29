import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {SAMPLE,answer,nag,parseNote,shoppingMarkdown,sortItems} from './agent.mjs';
import {boxStatus,readBoxNotes,uploadShoppingList} from './box.mjs';
const PORT=process.env.PORT||8080;
const sessions=new Map();
function session(req,res){
  let id=(req.headers.cookie||'').match(/fridge=([\w-]+)/)?.[1];
  if(!id||!sessions.has(id)){id=randomUUID();sessions.set(id,{items:[],sample:false,source:null});
    res.setHeader('set-cookie',`fridge=${id}; Path=/; HttpOnly; SameSite=Lax`);}
  return sessions.get(id);
}
function json(res,code,obj){res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(obj));}
async function body(req){let d='';for await(const c of req){d+=c;if(d.length>65536)throw new Error('too big');}
  try{return JSON.parse(d||'{}');}catch{return{};}}
function state(s){return {items:sortItems(s.items),sample:s.sample,source:s.source,nag:nag(s.items)};}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x'),s=session(req,res);
  try{
    if(url.pathname==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end(await readFile(new URL('../public/index.html',import.meta.url)));}
    if(url.pathname==='/health')return json(res,200,{ok:true,app:'grandmas-fridge'});
    if(url.pathname==='/connected'){const b=await boxStatus();return json(res,200,{box:{connected:b.connected,reason:b.reason||null},envKeysPresent:Object.keys(process.env).filter(k=>/BOX|TOKEN|KEY/i.test(k))});}
    if(url.pathname==='/api/state')return json(res,200,state(s));
    if(url.pathname==='/api/sample'&&req.method==='POST'){s.items=structuredClone(SAMPLE);s.sample=true;s.source='sample';return json(res,200,state(s));}
    if(url.pathname==='/api/items'&&req.method==='POST'){const b=await body(req);
      if(b.note){const parsed=parseNote(b.note);if(parsed.length){s.items.push(...parsed);}}
      else if(b.name&&b.expiry)s.items.push({name:String(b.name).slice(0,80),expiry:b.expiry,qty:String(b.qty||'').slice(0,40)});
      s.sample=false;s.source='yours';return json(res,200,state(s));}
    if(url.pathname==='/api/box'&&req.method==='POST'){const {docs,status}=await readBoxNotes();
      const items=docs.flatMap(d=>parseNote(d.text));
      if(items.length){s.items=items;s.sample=false;s.source='box';}
      return json(res,200,{...state(s),box:status,docs:docs.map(d=>d.name)});}
    if(url.pathname==='/api/ask'&&req.method==='POST'){const b=await body(req);
      return json(res,200,{answer:answer(b.q,s.items,s.sample)});}
    if(url.pathname==='/api/shopping-list'&&req.method==='POST'){
      const md=shoppingMarkdown(s.items),up=await uploadShoppingList(md);
      return json(res,200,{markdown:md,box:up});}
    return json(res,404,{error:'not found, darling'});
  }catch(e){return json(res,500,{error:String(e.message||e)});}
});
server.listen(PORT,'0.0.0.0',()=>console.log(`Grandma's Fridge on :${PORT}`));
