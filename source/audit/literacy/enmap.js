// English skills data: Literacy progression indicators mapped to content descriptions, and draft "builds on" links.
const fs=require('fs'),vm=require('vm');
const ctx={console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('/home/claude/au/src/kw.js','utf8')+';this.termsOf=termsOf;this.prepSubject=prepSubject;',ctx);
const vc=JSON.parse(fs.readFileSync('/home/claude/au/data/curriculum.json','utf8'));
const en=vc.subjects.find(s=>s.key==='english');en.cds.forEach(c=>c.level=String(c.level));
ctx.prepSubject(en);const idf=en._idf,df=en._df,N=en._N;
const LV=['F','1','2','3','4','5','6','7','8','9','10'];
const T=new Map(en.cds.map(c=>[c.code,{d:ctx.termsOf(c.description),e:ctx.termsOf((c.el||[]).join(' '))}]));
const by=c=>en.cds.find(x=>x.code===c);
// ---- Literacy progression → content descriptions
// VCAA's own table: which English sub-strands each Literacy sub-element relates to
const SUBSTR={
 'Listening':['Language for interacting with others','Interacting with others'],
 'Interacting':['Language for interacting with others','Interacting with others'],
 'Speaking':['Language for interacting with others','Interacting with others','Creating texts'],
 'Understanding texts':['Text structure and organisation','Analysing, interpreting and evaluating','Texts in context','Examining literature','Engaging with and responding to literature','Literature and contexts'],
 'Phonological awareness':['Phonic and word knowledge'],
 'Phonic knowledge and word recognition':['Phonic and word knowledge','Word knowledge'],
 'Fluency':['Building fluency and making meaning'],
 'Creating texts':['Creating texts','Language for expressing and developing ideas','Creating literature','Text structure and organisation'],
 'Grammar':['Language for expressing and developing ideas'],
 'Punctuation':['Language for expressing and developing ideas','Creating texts'],
 'Spelling':['Phonic and word knowledge','Word knowledge'],
 'Handwriting and keyboarding':['Creating texts','Text structure and organisation']};
const CODE={'Listening':'Lis','Interacting':'Int','Speaking':'Spk','Understanding texts':'UnT','Phonological awareness':'PhA','Phonic knowledge and word recognition':'PKW','Fluency':'Flu','Creating texts':'CrT','Grammar':'Gra','Punctuation':'Pun','Spelling':'Spg','Handwriting and keyboarding':'HwK'};
function levels(curr){const m=curr.replace(/Levels?\s*/,'');if(!m.trim())return [];let a,b;const r=m.match(/^(F|\d+)\s+(?:to|and)\s+(F|\d+)$/);if(r){a=r[1];b=r[2];}else a=b=m.trim();
  const i=LV.indexOf(a),j=LV.indexOf(b);return i<0||j<0?[]:LV.slice(i,j+1);}
const SUBS=JSON.parse(fs.readFileSync('litsubs.json','utf8'));
const out={subs:[],cd:{}};const ALL=[];const CAND={};let total=0,un=0;
const score=(text,head,c)=>{const t=T.get(c.code);const Te=ctx.termsOf(text);let v=0;Te.forEach(x=>{const f=(df.get(x)||0)/N;if(f>.2)return;const w=idf(x);if(t.d.has(x))v+=w*1.5;else if(t.e.has(x))v+=w*.6;});return v;};
SUBS.forEach((s,si)=>{const sc=CODE[s.name];if(!sc)throw new Error(s.name);const sub={n:s.name,c:sc,lv:[]};
  s.levels.forEach((l,li)=>{sub.lv.push({p:l.p,curr:l.curr,g:l.g.map(g=>({h:g.h,i:g.i}))});const ls=levels(l.curr);if(!ls.length)return;
    const cands=en.cds.filter(c=>ls.includes(c.level)&&SUBSTR[s.name].includes(c.substrand));
    l.g.forEach((g,gi)=>g.i.forEach((ind,ii)=>{total++;
      const sc2=cands.map(c=>({c:c.code,v:score(ind.replace(/\(e\.g\..*$/,'')+' '+g.h,g.h,c)+score(ind,g.h,c)*.3})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
      ALL.push({si,li,gi,ii,sc2});
      if(!sc2.length||sc2[0].v<3){un++;return;}
      sc2.filter(x=>x.v>=Math.max(3,sc2[0].v*.7)).slice(0,3).forEach(x=>{(CAND[x.c]=CAND[x.c]||[]).push({r:[si,li,gi,ii],v:x.v});});}));});
  out.subs.push(sub);});
// at most 8 indicators a content description: its closest, kept in progression order
Object.entries(CAND).forEach(([c,a])=>{out.cd[c]=a.sort((x,y)=>y.v-x.v).slice(0,8).map(x=>x.r).sort((x,y)=>x[0]-y[0]||x[1]-y[1]||x[2]-y[2]||x[3]-y[3]);});
en.cds.filter(c=>!out.cd[c.code]).forEach(c=>{ALL.map(a=>({a,v:(a.sc2.find(x=>x.c===c.code)||{v:0}).v})).filter(x=>x.v>=1.8).sort((x,y)=>y.v-x.v).slice(0,2).forEach(({a})=>{(out.cd[c.code]=out.cd[c.code]||[]).push([a.si,a.li,a.gi,a.ii,1]);});});
console.log('indicators',total,'not placed',un,'CDs with indicators',en.cds.filter(c=>out.cd[c.code]).length,'of',en.cds.length);
console.log('without:',en.cds.filter(c=>!out.cd[c.code]).map(c=>c.code).join(' '));
out.src='VCAA, Literacy – Victorian Curriculum F–10 Version 2.0 (Literacy foundational skill, 20 June 2024)';
fs.writeFileSync('/home/claude/au/src/litprog.js','const LIT_PROG='+JSON.stringify(out)+';\n');
const show=c=>{console.log('\n'+c,by(c).description.slice(0,120));(out.cd[c]||[]).forEach(([si,li,gi,ii,w])=>{const s=out.subs[si];console.log('   ',s.c,s.lv[li].p,w?'(weak)':'','|',s.lv[li].g[gi].i[ii].slice(0,110));});};
['VC2E3LA06','VC2E2LY04','VC2E5LE03','VC2E1LY12','VC2E7LY07'].forEach(show);
// ---- Draft "builds on": the closest content descriptions one level down, same sub-strand first
const PREV={},WEAK={};
en.cds.filter(c=>c.level!=='F').forEach(c=>{const lv=LV[LV.indexOf(c.level)-1];const t=T.get(c.code);
  const sim=o=>{const u=T.get(o.code);let v=0;new Set([...t.d,...t.e]).forEach(x=>{const f=(df.get(x)||0)/N;if(f>.25)return;const w=idf(x);const a=t.d.has(x)?1:.4,b=u.d.has(x)?1:u.e.has(x)?.4:0;v+=w*a*b;});return v;};
  let cs=en.cds.filter(o=>o.level===lv&&o.substrand===c.substrand).map(o=>({o,v:sim(o)})).sort((a,b)=>b.v-a.v);
  let pick=cs.filter(x=>x.v>=Math.max(2.5,cs.length?cs[0].v*.75:0)).slice(0,2);
  if(!pick.length){const all=en.cds.filter(o=>o.level===lv&&o.strand===c.strand).map(o=>({o,v:sim(o)})).sort((a,b)=>b.v-a.v);
    pick=(cs.length?[cs[0]]:all.slice(0,1)).filter(Boolean);if(pick.length)WEAK[c.code]=1;}
  PREV[c.code]=pick.map(x=>x.o.code);});
fs.writeFileSync('/home/claude/au/src/enprev.js','const ENGLISH_PREV='+JSON.stringify(PREV)+';\nconst ENGLISH_PREV_WEAK='+JSON.stringify(WEAK)+';\n');
console.log('\nbuilds-on links',Object.keys(PREV).length,'weak',Object.keys(WEAK).length,'none',Object.values(PREV).filter(v=>!v.length).length);
['VC2E3LA06','VC2E4LY05','VC2E6LE02','VC2E8LY06','VC2E1LY04'].forEach(c=>console.log(c,by(c).description.slice(0,70),'\n   <-',PREV[c].map(p=>p+' '+by(p).description.slice(0,70)).join('\n   <- '),WEAK[c]?'(weak)':''));
