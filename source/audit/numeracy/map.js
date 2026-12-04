// Map each Numeracy progression indicator (VCAA, Victorian Curriculum 2.0) to the Mathematics content descriptions
// it supports: content descriptions at the indicator's aligned curriculum levels, in strands that fit the sub-element,
// ranked by shared key words (idf-weighted) with the content description and its elaborations.
const fs=require('fs'),vm=require('vm');
const ctx={console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('/home/claude/au/src/kw.js','utf8')+';this.termsOf=termsOf;this.prepSubject=prepSubject;',ctx);
const vc=JSON.parse(fs.readFileSync('/home/claude/au/data/curriculum.json','utf8'));
const ma=vc.subjects.find(s=>s.key==='maths');ma.cds.forEach(c=>c.level=String(c.level));
ctx.prepSubject(ma);const idf=ma._idf,df=ma._df,N=ma._N;
const SUBS=JSON.parse(fs.readFileSync('subs.json','utf8'));
const CODE={'Number and place value':'NPV','Counting processes':'CPr','Additive strategies':'AdS','Multiplicative strategies':'MuS','Interpreting fractions':'InF','Proportional thinking':'PrT','Number patterns and algebraic thinking':'NPA','Understanding money':'UnM','Understanding units of measurement':'UuM','Understanding geometric properties':'UGP','Positioning and locating':'PoL','Measuring time':'MeT','Understanding chance':'UnC','Interpreting and representing data':'IRD'};
const STR={NPV:['Number','Algebra'],CPr:['Number','Algebra'],AdS:['Number','Algebra'],MuS:['Number','Algebra'],InF:['Number','Measurement'],PrT:['Number','Measurement','Algebra'],NPA:['Algebra','Number'],UnM:['Number'],UuM:['Measurement'],UGP:['Space','Measurement'],PoL:['Space'],MeT:['Measurement'],UnC:['Probability'],IRD:['Statistics']};
const LV=['F','1','2','3','4','5','6','7','8','9','10','10A'];
function levels(curr){const m=curr.replace(/Levels?\s*/,'');let a,b;
  let r=m.match(/^(F|\d+)\s+(?:to|and)\s+(F|\d+)$/);if(r){a=r[1];b=r[2];}else{a=b=m.trim();}
  const i=LV.indexOf(a),j=LV.indexOf(b);const out=LV.slice(i,j+1);if(out.includes('10'))out.push('10A');return out;}
const cdT=new Map(ma.cds.map(c=>[c.code,{d:ctx.termsOf(c.description),e:ctx.termsOf((c.el||[]).join(' '))}]));
const out={subs:[],cd:{}};const ALL=[];let unmapped=0,total=0;
SUBS.forEach(s=>{const sc=CODE[s.name];if(!sc)throw new Error('no code '+s.name);
  const sub={n:s.name,c:sc,lv:[]};
  s.levels.forEach(l=>{const ls=levels(l.curr);sub.lv.push({p:l.p,curr:l.curr,g:l.g.map(g=>({h:g.h,i:g.i}))});
    const cands=ma.cds.filter(c=>ls.includes(c.level)&&STR[sc].includes(c.strand));
    l.g.forEach(g=>g.i.forEach((ind,ii)=>{total++;
      const T=ctx.termsOf(ind.replace(/\(e\.g\..*$/,'')+' '+g.h),Te=ctx.termsOf(ind);
      const scored=cands.map(c=>{const t=cdT.get(c.code);let v=0;
        Te.forEach(x=>{const f=(df.get(x)||0)/N;if(f>.2)return;const w=idf(x)*(T.has(x)?1:.5);if(t.d.has(x))v+=w*1.5;else if(t.e.has(x))v+=w*.6;});
        // the sub-element's main strand gets a small lift
        if(c.strand===STR[sc][0])v*=1.15;return {c:c.code,v};}).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
      ALL.push({sc,p:l.p,li:sub.lv.length-1,h:g.h,ind,scored});
      if(!scored.length||scored[0].v<3){unmapped++;return;}
      scored.filter(x=>x.v>=Math.max(3,scored[0].v*.7)).slice(0,3).forEach(x=>{(out.cd[x.c]=out.cd[x.c]||[]).push([sc,l.p,sub.lv.length-1,g.h,ind]);});}));});
  out.subs.push(sub);});
// a content description with no indicator above the bar: its two closest at its levels, if they share enough
ma.cds.filter(c=>!out.cd[c.code]).forEach(c=>{const best=ALL.map(a=>({a,v:(a.scored.find(x=>x.c===c.code)||{v:0}).v})).filter(x=>x.v>=1.8).sort((x,y)=>y.v-x.v).slice(0,2);
  best.forEach(({a})=>{(out.cd[c.code]=out.cd[c.code]||[]).push([a.sc,a.p,a.li,a.h,a.ind,1]);});});
const n=ma.cds.filter(c=>out.cd[c.code]).length;
console.log('indicators',total,'unmapped',unmapped,'CDs with indicators',n,'of',ma.cds.length);
console.log('CDs without:',ma.cds.filter(c=>!out.cd[c.code]&&!/10A/.test(c.code)).map(c=>c.code).join(' '));
['VC2M3N03','VC2M2N04','VC2M5M01','VC2M7A02','VC2M4ST02'].forEach(c=>{console.log('\n'+c,ma.cds.find(x=>x.code===c).description);(out.cd[c]||[]).forEach(x=>console.log('   ',x[0],x[1],'|',x[4].slice(0,110)));});
fs.writeFileSync('numprog.json',JSON.stringify(out));
