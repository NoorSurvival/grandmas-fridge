// Grandma: deterministic, judgmental, loving. Built fresh 29 Dec 2026.
export const SAMPLE=[
 {name:'Milk (the big one)',expiry:offset(1),qty:'1 bottle'},
 {name:'Chicken thighs',expiry:offset(2),qty:'4 pieces'},
 {name:'Spinach, wilting dramatically',expiry:offset(0),qty:'1 bag'},
 {name:'Yoghurt cups',expiry:offset(5),qty:'3 cups'},
 {name:'Mystery leftover tub',expiry:offset(-2),qty:'1 tub, do not open near curtains'},
 {name:'Eggs',expiry:offset(9),qty:'8 eggs'},
];
function offset(d){const t=new Date();t.setDate(t.getDate()+d);return t.toISOString().slice(0,10);}
export function daysLeft(expiry,now=new Date()){
  const a=new Date(now.toISOString().slice(0,10)),b=new Date(expiry);
  return Math.round((b-a)/86400000);
}
export function humanDays(d){
  if(d<0)return `${-d} day${d===-1?'':'s'} past it, sweetie`;
  if(d===0)return 'TODAY. Move!';
  if(d===1)return 'tomorrow';
  return `in ${d} days`;
}
export function sortItems(items){return [...items].map(i=>({...i,days:daysLeft(i.expiry)})).sort((a,b)=>a.days-b.days);}
export function parseNote(text){
  const items=[];
  for(const line of String(text).split(/\n+/)){
    const m=line.match(/(.+?)(?:expires?|expiry|use by|best before)?\s*[:\-]?\s*(\d{4}-\d{2}-\d{2})/i);
    if(m&&m[1].trim().length>1) items.push({name:m[1].replace(/[-•*]/g,'').trim().slice(0,80),expiry:m[2],qty:''});
  }
  return items;
}
export function nag(items){
  const s=sortItems(items);
  if(!s.length) return "An empty fridge?! Are we fasting for fashion now? Stick a note on me, darling.";
  const bad=s.filter(i=>i.days<0),soon=s.filter(i=>i.days>=0&&i.days<=2);
  if(bad.length) return `Sweetie. ${bad[0].name} is ${humanDays(bad[0].days)}. We do NOT keep science experiments next to the butter.`;
  if(soon.length) return `${soon[0].name} — ${humanDays(soon[0].days)}. Cook it, freeze it, or explain yourself to the fridge light.`;
  return `Look at you, organised. Next to use: ${s[0].name}, ${humanDays(s[0].days)}. Grandma is almost proud. Almost.`;
}
export function answer(q,items,sample=false){
  const s=sortItems(items),t=String(q||'').toLowerCase();
  const tag=sample?' (sample fridge — stick your own notes on me)':'';
  if(/^(hi|hello|hey|grandma|yo)\b/.test(t)) return `Hello darling. ${nag(items)}${tag}`;
  if(/cook|recipe|dinner|eat|meal/.test(t)){
    const use=s.filter(i=>i.days>=0).slice(0,3);
    if(!use.length) return `Cook what, air? Add what's in the fridge first, sweetie.${tag}`;
    return `Use ${use.map(i=>i.name).join(', ')} first — oldest goes in the pan, that's the rule since 1962. Soup, stir-fry, or omelette. No excuses.${tag}`;
  }
  if(/shop|buy|list|need/.test(t)){
    const gone=s.filter(i=>i.days<0);
    return gone.length?`Shopping list: replace ${gone.map(i=>i.name).join(', ')}. And buy smaller, you live alone in that fridge, not a hotel.${tag}`
      :`Nothing to replace yet. Finish what's here first, waste not want not.${tag}`;
  }
  if(/expir|going off|bad|urgent|next|brief|what/.test(t)){
    if(!s.length) return nag(items)+tag;
    return s.slice(0,5).map(i=>`• ${i.name} — ${humanDays(i.days)}`).join('\n')+tag;
  }
  if(/thank/.test(t)) return `You're welcome, darling. Now close the fridge door, you're cooling the whole street.`;
  return `${nag(items)} Ask me what's expiring, what to cook, or for a shopping list.${tag}`;
}
export function shoppingMarkdown(items){
  const s=sortItems(items);
  return `# Grandma's Shopping List\n\n${s.filter(i=>i.days<2).map(i=>`- Use/replace: ${i.name} (${humanDays(i.days)})`).join('\n')||'- Nothing urgent. Miracles happen.'}\n\nWaste not, want not. — Grandma\n`;
}
