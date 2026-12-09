// ---------- Year overviews (Mathematics): consistent VLP-style year overviews from a school's own planning documents ----------
// Reads each document's units (a term × week grid, term headings with week rows, or any plan the CAM reader can follow),
// then lays every one out the same way: Term 1–4 rows × Weeks 1–10, a block per unit coloured by strand, with its
// content descriptions. Timing the document didn't give is estimated and marked. Downloads: Word (A3), Excel, print.
const YO={docs:[],sel:0,unit:null,busy:false};
const YO_KEY='vca.yo.v1';
const YO_ST=['Number','Algebra','Measurement','Space','Statistics','Probability','Other'];
const YO_COL={Number:['1E6FA8','E3EFF9'],Algebra:['5B3F8F','EEE8F6'],Measurement:['0F7B6C','E1F3EF'],Space:['A65E12','FBEBDD'],Statistics:['B0215A','FBE4EE'],Probability:['5E7316','EEF3DE'],Other:['5D5A70','EEEDF3']};
const YO_KIND={assess:['6B6880','F1F0F5'],consol:['6B6880','F6F6F8'],event:['8A5200','FFF4DE']};
const yoOn=()=>SUBJ&&SUBJ.key==='maths';
const YO_NUMW={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11};
const yoN=s=>{s=String(s).toLowerCase();return YO_NUMW[s]||parseInt(s,10);};
// "Week One", "Week 3", "Wk 3", "W3", "3": a single week number
function yoWk(t){t=String(t||'').trim();let m=t.match(/^(?:weeks?|wk|w)\.?\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven)\b/i)||t.match(/^(\d{1,2})$/);
  if(!m)return null;const n=yoN(m[1]);return n>=1&&n<=11?n:null;}
// "Week 2 & 3", "Weeks 1–4", "Week 8 and 9", "Week 6": a run of weeks
function yoWkRange(t){t=String(t||'');const m=t.match(/\bw(?:ee)?ks?\.?\s*(\d{1,2})(?:\s*(?:-|–|to|&|and|,)\s*(\d{1,2}))?(?:\s*(?:-|–|to|&|and|,)\s*(\d{1,2}))?/i);
  if(!m)return null;const a=+m[1],b=+(m[3]||m[2]||m[1]);return a>=1&&b<=11&&b>=a?[a,b]:null;}
function yoDur(t){const m=String(t||'').match(/(?:^|[^\w])(\d{1,2})\s*(?:weeks?|wks?)\b/i);return m&&!/w(ee)?ks?\.?\s*$/i.test(String(t).slice(0,m.index+1))?+m[1]:null;}
function yoTerm(t){const m=String(t||'').match(/\bterm\s*(\d|one|two|three|four)\b/i)||String(t||'').match(/^T([1-4])\b/);if(!m)return null;const n=yoN(m[1]);return n>=1&&n<=4?n:null;}
// the levels a document is for: from its codes, else from its name and headings ("Grade 1 2", "3_4", "Grade 5 | Grade 6")
function yoLevelsIn(text,fname){const out=new Set();const t=String(text).replace(/\b\d\.\d\b/g,' ').replace(/\b(19|20)\d\d\b/g,' ');
  if(/\b(foundation|prep)\b/i.test(t))out.add('F');
  for(const m of t.matchAll(/\b(?:grades?|years?|levels?|yrs?|lvl)\s*[-_]?\s*(\d{1,2}A?|F)((?:\s*(?:\/|&|and|-|–|_|,|\s)\s*\d{1,2}A?)*)/gi)){
    [m[1],...(m[2].match(/\d{1,2}A?/g)||[])].forEach(x=>{const l=YOE.lvKey(x);if(LEVELS.includes(l))out.add(l);});}
  const fn=String(fname||'').replace(/\b\d\.\d\b/g,' ').replace(/\b(19|20)\d\d\b/g,' ');
  for(const m of fn.matchAll(/(?:^|[^\d.])(\d)\s*[_\/&-]\s*(\d)(?![\d.])/g))if(+m[2]===+m[1]+1){out.add(m[1]);out.add(m[2]);}
  return LEVELS.filter(l=>out.has(l));}
const yoTitleNorm=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// a cell's text → the unit in it (title, the rest, its kind)
function yoCell(text){const lines=String(text).split('\n').map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean);
  const plain=l=>l.replace(/\(?\s*VC2?[ME](?:F|10A|\d{1,2})[A-Z]{1,3}\d{2}\s*\)?\s*[,;]?/g,' ').replace(/\(\s*\)/g,'').replace(/\s+/g,' ').replace(/^[\s,;:–-]+|[\s,;:–-]+$/g,'').trim();
  const L=lines.filter(l=>plain(l).length>1);if(!L.length)return null;
  let title=L[0],kind='unit';
  if(/^(assessment|assessments)\b\s*[:–-]?\s*$/i.test(title)||/^(pat\b|essential assessment|summative assessment)/i.test(title)){kind='assess';const nx=L.slice(1).find(l=>!/^grade|^year|^level/i.test(l));title='Assessment'+(nx&&!/^assessment$/i.test(title)?'':'')+(nx?': '+nx:'');if(/^(pat|essential)/i.test(L[0]))title='Assessment: '+L[0];}
  if(/^(consolidation|review|revision)\b/i.test(title))kind='consol';
  else if(YOE.EVENT.test(title)&&kind==='unit'&&!YOE.codesIn(text).length)kind=/naplan|camp|excursion|incursion|sport|swimming|athletic|carnival|holiday|curriculum day|pupil/i.test(title)?'event':kind;
  return {title:plain(title),full:lines.join('\n'),kind};}
function yoShort(t){t=String(t||'').replace(/\s+/g,' ').trim();if(t.length<=46)return t;
  let s=t.split(/\s*\(\s*/)[0];if(s.length>46)s=s.split(/,|;|\s[–—-]\s/)[0];if(s.length>46){s=s.slice(0,44);s=s.slice(0,Math.max(s.lastIndexOf(' '),20))+'…';}return s;}

// ---------- reading a document's units ----------
function yoExtract(blocks,fname){
  const units=[],focus={},notes=[];let term=null,order=0;
  const add=(o)=>{o.order=order++;units.push(o);};
  const allText=blocks.map(b=>b.type==='grid'?b.rows.map(r=>r.map(x=>x.t).join(' | ')).join('\n'):b.lines.map(l=>l.t).join('\n')).join('\n');
  blocks.forEach(b=>{
    if(b.type==='text'){b.lines.forEach(l=>{const t=yoTerm(l.t);if(t&&l.t.length<40)term=t;});return;}
    const rows=b.rows;let h=-1,wk={},first=1e9;
    for(let i=0;i<Math.min(rows.length,4);i++){const c=rows[i].filter(x=>yoWk(x.t)!=null||/^consolidation$/i.test(x.t.trim()));
      if(c.filter(x=>yoWk(x.t)!=null).length>=3){h=i;rows[i].forEach(x=>{const n=yoWk(x.t)||(/^consolidation$/i.test(x.t.trim())?11:null);if(n)for(let k=x.c;k<x.c+(x.span||1);k++)wk[k]=n;});first=Math.min(...Object.keys(wk).map(Number));break;}}
    if(h>=0){
      // A: weeks across the top, a row per term
      let tIdx=0;
      for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r.length)continue;
        const lab=r.filter(x=>x.c<first).map(x=>x.t).join('\n');const t=yoTerm(lab)||yoTerm(r.map(x=>x.t).join(' '))||(tIdx+1);tIdx=t;
        if(t>4)continue;const f=lab.replace(/\bterm\s*(\d|one|two|three|four)\b\s*[:–-]?/i,'').replace(/\s+/g,' ').trim();if(f)focus[t]=(focus[t]?focus[t]+' ':'')+f;
        let prev=null;
        r.filter(x=>x.c>=first).sort((a,b)=>a.c-b.c).forEach(x=>{const ws=[];for(let k=x.c;k<x.c+(x.span||1);k++)if(wk[k])ws.push(wk[k]);if(!ws.length)return;
          const cl=yoCell(x.t);if(!cl)return;const from=Math.min(...ws),to=Math.min(10,Math.max(...ws));if(from>10&&cl.kind!=='consol')return;
          if(prev&&yoTitleNorm(prev.title)===yoTitleNorm(cl.title)&&prev.to>=from-1){prev.to=Math.max(prev.to,to);if(prev.full.indexOf(cl.full)<0)prev.full+='\n'+cl.full;return;}
          prev={title:cl.title,full:cl.full,kind:cl.kind,term:t,from:Math.min(from,10),to:Math.min(to,10),src:b.name};add(prev);});}
      return;}
    // A': terms across the top, a row per week
    const th=rows.slice(0,4).findIndex(r=>r.filter(x=>yoTerm(x.t)&&x.t.length<30).length>=2);
    if(th>=0){const tcol={};rows[th].forEach(x=>{const t=yoTerm(x.t);if(t&&x.t.length<30)for(let k=x.c;k<x.c+(x.span||1);k++)tcol[k]=t;});
      const last={};
      for(let i=th+1;i<rows.length;i++){const r=rows[i];if(!r.length)continue;const lab=r.find(x=>!tcol[x.c]);const w=lab?(yoWkRange(lab.t)||(yoWk(lab.t)?[yoWk(lab.t),yoWk(lab.t)]:null)):null;if(!w)continue;
        r.filter(x=>tcol[x.c]).forEach(x=>{const cl=yoCell(x.t);if(!cl)return;const t=tcol[x.c];const p=last[t];
          if(p&&yoTitleNorm(p.title)===yoTitleNorm(cl.title)&&p.to>=w[0]-1){p.to=Math.max(p.to,Math.min(10,w[1]));return;}
          last[t]={title:cl.title,full:cl.full,kind:cl.kind,term:t,from:Math.min(w[0],10),to:Math.min(w[1],10),src:b.name};add(last[t]);});}
      return;}
    // B: a row per unit, labelled with its weeks ("Week 2 & 3 / Properties of number | …"), under a Term heading
    const firstLines=r=>{const c=r.slice().sort((a,c)=>a.c-c.c)[0];return c?String(c.t).split('\n').map(x=>x.trim()).filter(Boolean):[];};
    const wrows=rows.filter(r=>r.length&&firstLines(r).some(l=>/^w(ee)?ks?\b/i.test(l)&&yoWkRange(l)));
    if(wrows.length>=2){let hdr=null;
      rows.forEach(r=>{if(!r.length)return;const cells=r.slice().sort((a,c)=>a.c-c.c);const L0=firstLines(r);const t0=L0.join(' ');
        const tt=yoTerm(t0);if(tt&&t0.length<40&&!yoWkRange(t0)){term=tt;return;}
        const wl=L0.filter(l=>/^w(ee)?ks?\b/i.test(l)&&yoWkRange(l));if(!wl.length){if(!hdr&&cells.length>1)hdr=cells;return;}
        const evs=wl.filter(l=>/naplan|camp|excursion|athletics|swimming|carnival|holiday|curriculum day/i.test(l));
        evs.forEach(l=>{const w=yoWkRange(l);add({title:(l.match(/\(([^)]+)\)/)||[0,l.replace(/^w(ee)?ks?\s*[\d\s&,–-]+/i,'')])[1].trim()||'School event',full:l,kind:'event',term:term||null,from:w[0],to:w[1],src:b.name});});
        const main=wl.filter(l=>!evs.includes(l));if(!main.length)return;const w=yoWkRange(main[main.length-1]);
        const own=L0.filter(l=>!wl.includes(l));const rest=cells.slice(1).filter(x=>x.t.trim());
        if(!own.length&&!rest.length)return;
        const cl=own.length?yoCell(own.join('\n')):yoCell(rest[0].t);if(!cl)return;
        const full=own.join('\n')+(rest.length?'\n':'')+rest.map(x=>{const hn=hdr&&hdr.find(y=>y.c===x.c);return (hn?hn.t.split('\n')[0].replace(/\s+/g,' ').trim()+': ':'')+x.t;}).join('\n');
        add({title:cl.title,full:full.trim(),kind:cl.kind,term:term||null,from:Math.min(w[0],10),to:Math.min(w[1],10),src:b.name});});
      return;}
  });
  // anything else: the Map Creator's reader (units with a term or semester, or in order), weeks to be estimated
  if(!units.length){const f=YOE.findUnits({name:fname,blocks});const list=f.mode==='split'&&f.split.length?f.split:[f.whole];
    list.forEach(u=>{if(u.event)return;const full=u.text.join('\n');const w=yoWkRange(u.name)||yoWkRange(full.slice(0,200));
      add({title:YOE.unitName(u.name),full,kind:/^(consolidation|review|revision)\b/i.test(u.name)?'consol':/^assessment/i.test(u.name)?'assess':'unit',term:u.term||null,sem:u.sem||null,from:w?w[0]:null,to:w?w[1]:null,dur:yoDur(full.slice(0,300)),lv:u.level||null,src:u.where});});
    if(units.length)notes.push('No term-by-week grid found, so the units were read in order'+(units.some(u=>u.term)?' with the terms given':'')+'. Check the timing.');}
  // levels: from the codes, else from the name and headings
  const codes=YOE.codesIn(allText);const byL={};codes.forEach(c=>{const l=String(SUBJ.cdBy[c].level);byL[l]=(byL[l]||0)+1;});
  let levels=LEVELS.filter(l=>byL[l]);
  const named=yoLevelsIn(fname.replace(/[_]+/g,' ').replace(/\.[^.]+$/,'')+'\n'+allText.slice(0,1500),fname.replace(/\.[^.]+$/,''));
  if(!levels.length)levels=named;else if(named.length&&named.every(l=>!levels.includes(l)))notes.push('The document’s name suggests '+named.map(LVNAME).join(' and ')+', but its codes are for '+levels.map(LVNAME).join(' and ')+'.');
  return {units,levels,focus,notes};}

// ---------- making an overview from a document ----------
function yoStrand(codes,title){const n={};codes.forEach(c=>{const cd=SUBJ.cdBy[c];if(cd)n[cd.strand]=(n[cd.strand]||0)+1;});
  const es=Object.entries(n).sort((a,b)=>b[1]-a[1]);if(es.length){const tied=es.filter(e=>e[1]===es[0][1]).map(e=>e[0]);if(tied.length>1){const k=yoStrand([],title);if(tied.includes(k))return k;}return es[0][0];}
  const t=String(title).toLowerCase();
  if(/chance|probab|likel/.test(t))return 'Probability';if(/data|statistic|graph|survey|mean|median|mode\b|tally/.test(t))return 'Statistics';
  if(/pattern|algebra|equation|linear|quadratic|expression|unknown value|function/.test(t))return 'Algebra';
  if(/shape|2d|3d|object|geometr|location|position|map|transform|symmetr|angle|net\b|nets\b|spatial/.test(t))return 'Space';
  if(/measur|length|mass|capacity|volume|area|perimeter|time|clock|calendar|temperature|duration/.test(t))return 'Measurement';
  if(/number|place value|count|addition|subtraction|add|subtract|multipl|division|divid|fraction|decimal|percent|money|financ|integer|ratio|subitis|partition|operation|factor|prime|bodmas/.test(t))return 'Number';
  return 'Other';}
// content descriptions a unit's wording points to (for documents that don't list codes)
function yoLikely(text,levels,title){prepSubject(SUBJ);const T=termsOf(text);const cds=SUBJ.cds.filter(cd=>levels.includes(String(cd.level)));
  const trig=SUBJ.concepts?SUBJ.concepts.filter(c=>!c.opt&&c.t.test(text)).map(c=>c.id):[];
  const sc=cds.map(cd=>{let v=0;T.forEach(t=>{if(cd._all&&cd._all.has(t)){const f=(SUBJ._df.get(t)||0)/SUBJ._N;if(f<0.25)v+=SUBJ._idf(t)*(t.includes(' ')?1.6:1);}});
    if(trig.length&&cd.concepts&&cd.concepts.some(i=>trig.includes(i)))v+=3;return {cd,v};}).sort((a,b)=>b.v-a.v);
  const best=sc.length?sc[0].v:0;if(best<5)return [];const st=yoStrand([],title);
  return sc.filter(x=>x.v>=Math.max(5,best*0.6)&&(st==='Other'||x.cd.strand===st||x.v>=best*0.9)).slice(0,4*levels.length).map(x=>x.cd.code);}
// estimate the timing a document didn't give: terms from semesters or order, weeks shared out in each term
function yoPlace(ov){const U=ov.units;
  const sem={1:[],2:[]};U.forEach(u=>{if(!u.term&&u.sem)sem[u.sem].push(u);});
  [1,2].forEach(s=>{const L=sem[s];L.forEach((u,i)=>{u.term=(s-1)*2+1+(i>=L.length/2?1:0);u.estT=true;});});
  const none=U.filter(u=>!u.term&&!u.shelf);
  if(none.length&&none.length===U.filter(u=>!u.shelf).length)none.forEach((u,i)=>{u.term=Math.floor(i*4/none.length)+1;u.estT=true;});
  else none.forEach(u=>{u.shelf=true;});
  [1,2,3,4].forEach(t=>{const inT=U.filter(u=>u.term===t&&!u.shelf);const fixed=inT.filter(u=>u.from);const loose=inT.filter(u=>!u.from);if(!loose.length)return;
    const used=new Set();fixed.forEach(u=>{for(let w=u.from;w<=u.to;w++)used.add(w);});
    let free=[];for(let w=1;w<=10;w++)if(!used.has(w))free.push(w);if(!free.length)free=[1,2,3,4,5,6,7,8,9,10];
    const known=loose.reduce((n,u)=>n+(u.dur||0),0),unk=loose.filter(u=>!u.dur).length;const each=unk?Math.max(1,Math.floor((free.length-known)/unk)):0;
    let k=0;loose.forEach((u,i)=>{const n=Math.max(1,u.dur||each);const seg=free.slice(k,k+n);k+=n;
      if(!seg.length){u.from=free[free.length-1];u.to=u.from;}else{u.from=seg[0];u.to=seg[seg.length-1];}
      if(i===loose.length-1&&k<free.length&&!u.dur)u.to=free[free.length-1];u.estW=true;});});
  U.forEach(u=>{if(u.from&&u.to<u.from)u.to=u.from;});}
let YO_ID=0;
function yoBuild(name,kind,blocks){const x=yoExtract(blocks,name);const levels=x.levels.length?x.levels:[];
  const units=x.units.map(u=>{const codes=YOE.codesIn(u.full);const likely=codes.length||u.kind!=='unit'||!levels.length?[]:yoLikely(u.title+'. '+u.full,levels,u.title);
    return {id:'u'+(++YO_ID),title:yoShort(u.title),long:u.title,full:u.full,kind:u.kind,term:u.term||null,sem:u.sem||null,from:u.from||null,to:u.to||null,dur:u.dur||null,
      codes,likely,strand:u.kind==='unit'?yoStrand(codes.length?codes:likely,u.title+' '+u.full.slice(0,300)):'Other',order:u.order,src:u.src||''};});
  const ov={id:'o'+(++YO_ID),file:name,kind,title:'',levels,focus:x.focus,notes:x.notes,units};yoPlace(ov);ov.title=yoOvTitle(ov);return ov;}
const yoLvLabel=ls=>!ls.length?'Level not found':ls.length===1?LVNAME(ls[0]):ls.length===2?(ls[0]==='F'?'Foundation and Level ':'Levels ')+ls.slice(ls[0]==='F'?1:0).join(' and '):'Levels '+ls[0]+'–'+ls[ls.length-1];
const yoOvTitle=ov=>yoLvLabel(ov.levels)+' Mathematics';

// ---------- storage ----------
function yoSave(){try{localStorage.setItem(YO_KEY,JSON.stringify({docs:YO.docs,sel:YO.sel}));}catch(e){}}
function yoLoad(){try{const d=JSON.parse(localStorage.getItem(YO_KEY)||'null');if(d&&Array.isArray(d.docs)){YO.docs=d.docs;YO.sel=Math.min(d.sel||0,Math.max(0,d.docs.length-1));
  YO.docs.forEach(o=>o.units.forEach(u=>{const n=+String(u.id).replace(/\D/g,'');if(n>YO_ID)YO_ID=n;}));const m=YO.docs.map(o=>+String(o.id).replace(/\D/g,''));YO_ID=Math.max(YO_ID,...m,0);}}catch(e){}}
yoLoad();

// ---------- the view ----------
const yoCur=()=>YO.docs[YO.sel]||null;
function yoLanes(units){const L=[];units.slice().sort((a,b)=>a.from-b.from||b.to-a.to).forEach(u=>{let k=0;while((L[k]||[]).some(v=>!(u.to<v.from||u.from>v.to)))k++;(L[k]=L[k]||[]).push(u);u._lane=k;});return Math.max(1,L.length);}
function yoColours(u){return u.kind==='unit'?YO_COL[u.strand]||YO_COL.Other:YO_KIND[u.kind]||YO_COL.Other;}
function yoBlock(u){const [c,bg]=yoColours(u);const est=u.estT||u.estW;const codes=u.codes.length?u.codes:u.likely;
  return `<div class="yob ${u.kind!=='unit'?'yok-'+u.kind:''} ${est?'yoest':''} ${YO.unit===u.id?'sel':''}" draggable="true" data-you="${u.id}" tabindex="0" style="grid-column:${u.from+1}/${u.to+2};grid-row:${u._row};background:#${bg};border-left-color:#${c}" title="${esc(u.long+(est?' (timing estimated)':''))}">
    <b style="color:#${c}">${esc(u.title)}</b>${codes.length?`<span class="yoc">${esc(codes.map(x=>x.replace(/^VC2M/,'')).join(' '))}${u.codes.length?'':' ≈'}</span>`:''}${est?'<span class="yoe" title="Timing estimated">≈</span>':''}</div>`;}
function yoGrid(ov){let row=2;let cells='',blocks='',labels='';
  for(let t=1;t<=4;t++){const us=ov.units.filter(u=>u.term===t&&!u.shelf&&u.from);const n=yoLanes(us);
    labels+=`<div class="yot" style="grid-row:${row}/${row+n}"><b>Term ${t}</b>${ov.focus&&ov.focus[t]?`<span>${esc(yoShort(ov.focus[t]))}</span>`:''}</div>`;
    for(let k=0;k<n;k++)for(let w=1;w<=10;w++)cells+=`<div class="yoz ${w===10?'yo10':''}" data-yot="${t}" data-yow="${w}" style="grid-row:${row+k};grid-column:${w+1}"></div>`;
    us.forEach(u=>{u._row=row+u._lane;blocks+=yoBlock(u);});row+=n;}
  const head=`<div class="yoh" style="grid-column:1"></div>${[1,2,3,4,5,6,7,8,9,10].map(w=>`<div class="yoh" style="grid-column:${w+1}">Week ${w}</div>`).join('')}`;
  return `<div class="yogrid">${head}${labels}${cells}${blocks}</div>`;}
function yoGaps(ov){const used=new Set();ov.units.filter(u=>!u.shelf).forEach(u=>{u.codes.forEach(c=>used.add(c));u.likely.forEach(c=>used.add(c));});
  return ov.levels.map(l=>({l,all:SUBJ.cds.filter(cd=>String(cd.level)===l),miss:SUBJ.cds.filter(cd=>String(cd.level)===l&&!used.has(cd.code))}));}
// VLP sequences that teach a content description at its level
function yoVlpFor(code){if(typeof VLP_REF==='undefined')return [];const out={};VLP_REF.les.forEach(l=>{if(l[4].split(' ').includes(code)){const q=VLP_REF.seqs[l[0]];if(q&&String(q[0])===String(SUBJ.cdBy[code].level))out[l[0]]=q;}});
  return Object.entries(out).map(([i,q])=>({i:+i,lv:q[0],n:q[1],title:q[2],strand:q[3],les:VLP_REF.les.filter(x=>x[0]===+i&&!x[3]).length}));}
function yoDetail(ov){const u=ov.units.find(x=>x.id===YO.unit);if(!u)return '';
  const opt=(n,v)=>`<option value="${v}" ${n==v?'selected':''}>${v}</option>`;
  return `<div class="card yodet" id="yodet"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">${esc(u.title)}</h3>${u.estT||u.estW?'<span class="tag s-part">Timing estimated</span>':''}<span style="margin-left:auto"><button class="btn sm ghost" id="yoClose">Close</button></span></div>
    <div class="yoform small"><label>Title <input type="text" id="yoTitle" value="${esc(u.title)}"></label>
      <label>Term <select id="yoTermSel">${[1,2,3,4].map(t=>`<option value="${t}" ${u.term===t?'selected':''}>Term ${t}</option>`).join('')}</select></label>
      <label>Weeks <select id="yoFrom">${[1,2,3,4,5,6,7,8,9,10].map(w=>opt(u.from,w)).join('')}</select> to <select id="yoTo">${[1,2,3,4,5,6,7,8,9,10].map(w=>opt(u.to,w)).join('')}</select></label>
      <label>Strand <select id="yoStr">${YO_ST.map(s=>`<option ${u.strand===s?'selected':''}>${s}</option>`).join('')}</select></label>
      <label>Type <select id="yoKind">${[['unit','Unit'],['assess','Assessment'],['consol','Consolidation'],['event','School event']].map(([k,l])=>`<option value="${k}" ${u.kind===k?'selected':''}>${l}</option>`).join('')}</select></label></div>
    <div class="small"><b>Content descriptions</b> ${u.codes.length?'(listed in the document)':u.likely.length?'(matched by wording: check them)':''}: ${(u.codes.length?u.codes:u.likely).map(c=>`<span class="yocd" title="${esc(SUBJ.cdBy[c]?SUBJ.cdBy[c].description:'')}">${c} <button class="link" data-yorm="${c}" title="Remove">×</button></span>`).join(' ')||'<span class="muted">none</span>'}
      <input type="text" id="yoAddCd" placeholder="Add a code, e.g. VC2M3N01" style="width:200px"> <button class="btn sm ghost" id="yoAddCdB">Add</button></div>
    <details class="small"><summary>What the document says</summary><div class="yofull">${esc(u.full).replace(/\n/g,'<br>')}</div><div class="muted">From ${esc(ov.file)}${u.src?' › '+esc(u.src):''}</div></details>
    <div style="margin-top:8px"><button class="btn sm ghost" id="yoShelf">${u.shelf?'Put back in the overview':'Move to the shelf'}</button> <button class="btn sm ghost" id="yoDel">Delete</button>${u.estT||u.estW?' <button class="btn sm ghost" id="yoOk">Timing is right</button>':''}</div></div>`;}
function vYo(){
  if(!yoOn())return `<div class="card"><h2>Year overviews</h2><p>The year overview builder is ready for <b>Mathematics</b>. Choose Mathematics at the top right.</p></div>`;
  const ov=yoCur();
  const docs=YO.docs.map((o,i)=>{const n=o.units.filter(u=>u.kind==='unit').length,est=o.units.filter(u=>u.estT||u.estW).length;
    return `<button class="yodoc ${i===YO.sel?'on':''}" data-yodoc="${i}"><b>${esc(o.title)}</b><span>${esc(o.file)}</span><span>${n} unit${n===1?'':'s'}${est?' · '+est+' timed by estimate':''}</span></button>`;}).join('');
  let main='';
  if(ov){const gaps=yoGaps(ov);const shelf=ov.units.filter(u=>u.shelf||!u.from||!u.term);
    const lvChips=LEVELS.filter(l=>l!=='10A').map(l=>`<button class="chip sm ${ov.levels.includes(l)?'on':''}" data-yolv="${l}">${l==='F'?'F':l}</button>`).join('');
    const listed=ov.units.some(u=>u.codes.length),matched=ov.units.some(u=>u.likely.length);
    main=`<div class="card"><div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><h2 style="margin:0">${esc(ov.title)} year overview</h2><span class="small muted">from ${esc(ov.file)}</span></div>
      <div class="small" style="margin:6px 0">Levels: ${lvChips} <span class="muted">(read from the document${listed?'’s codes':''}; click to change)</span></div>
      ${ov.notes.length?`<div class="note small">${ov.notes.map(esc).join('<br>')}</div>`:''}
      ${yoGrid(ov)}
      <div class="yoshelf" data-yoshelf="1"><b class="small">Shelf</b> <span class="small muted">Units without a place in the year. Drag a unit here to take it out, or from here into a week.</span><div>${shelf.map(u=>{const [c,bg]=yoColours(u);return `<span class="yob yos ${YO.unit===u.id?'sel':''}" draggable="true" data-you="${u.id}" tabindex="0" style="background:#${bg};border-left-color:#${c}"><b style="color:#${c}">${esc(u.title)}</b></span>`;}).join('')||'<span class="small muted">Empty</span>'}</div></div>
      <div class="yolegend small">${YO_ST.slice(0,6).map(s=>`<span><i style="background:#${YO_COL[s][1]};border-left:4px solid #${YO_COL[s][0]}"></i>${s}</span>`).join('')}<span><i class="yok-assess"></i>Assessment</span><span><i class="yok-consol"></i>Consolidation</span><span><i class="yoest" style="background:#fff"></i>≈ Timing estimated</span>${matched?'<span>Codes with ≈: matched by wording</span>':''}</div>
      <p class="small muted">Click a unit to edit it. Drag a unit to another week or term; its length stays the same. Codes show without “VC2M”.</p></div>
      ${yoDetail(ov)}
      <div class="card"><h3>Content descriptions not in this overview</h3>
        ${!listed&&!matched?'<p class="small">This document doesn’t list content description codes and its wording didn’t match any closely, so gaps can’t be checked. Add codes to the units, or run the audit on the document.</p>':''}
        ${gaps.map(g=>`<div class="yogap"><b>${esc(LVNAME(g.l))}</b>: ${g.all.length-g.miss.length} of ${g.all.length} in the overview${listed?'':' (by wording)'}.
          ${g.miss.length?`<ul class="small">${g.miss.map(cd=>{const v=yoVlpFor(cd.code);return `<li><b>${cd.code}</b> ${esc(cd.description)}${v.length?`<div class="skref">VLP: ${v.map(q=>`${esc(LVNAME(q.lv))} · ${esc(q.title)} (${q.les} lessons) <button class="link" data-yovlp="${q.i}">Add to the shelf</button>`).join(' · ')}</div>`:''}</li>`;}).join('')}</ul>`:' <span class="tag s-cov">All in the overview</span>'}</div>`).join('')}</div>`;}
  return `<div class="card"><h2>Year overviews <span class="small muted">Mathematics</span></h2>
    <p class="small muted">Add your school’s yearly planners, overviews or scopes and sequences, in any layout (Word, Excel, PowerPoint, PDF). Each becomes a year overview in the same layout as the VLP year overviews: Term 1–4 by Weeks 1–10, a block per unit coloured by strand, with its content descriptions. Where a document doesn’t give the weeks or term, the tool estimates them and marks them ≈. Check each overview, then download them together for a consistent set.</p>
    <div class="yodrop" id="yoDrop"><input type="file" id="yoFile" multiple accept=".docx,.xlsx,.xlsm,.pptx,.pdf,.csv,.txt"><b>Drop planning documents here</b> or <label for="yoFile" class="link">choose files</label>${YO.busy?' <span class="muted">Reading…</span>':''}</div>
    ${YO.docs.length?`<div class="yodocs">${docs}</div><div class="skdl small" style="margin-top:10px"><b>Download</b> <select id="yoWhich"><option value="cur">this overview</option><option value="all">all ${YO.docs.length} overviews</option></select> <button class="btn sm" id="yoDocx">Word (A3)</button> <button class="btn sm" id="yoXlsx">Excel</button> <button class="btn sm ghost" id="yoPrint">Print</button> <span style="margin-left:auto"></span><button class="btn sm ghost" id="yoRemove">Remove this overview</button> <button class="btn sm ghost" id="yoClear">Start again</button></div>`:''}</div>${main}`;}
async function yoAddFiles(files){YO.busy=true;render();
  for(const f of files){try{const buf=await f.arrayBuffer();const r=await YOE.readAny(f.name,buf);const ov=yoBuild(f.name,r.kind,r.blocks);
      if(!ov.units.length){toast('No units found in '+f.name+'.');continue;}YO.docs.push(ov);YO.sel=YO.docs.length-1;}
    catch(e){console.error(e);toast(f.name+': '+(e.message||'couldn’t be read'),4000);}}
  YO.docs.sort((a,b)=>LEVELS.indexOf(a.levels[0]||'zz')-LEVELS.indexOf(b.levels[0]||'zz'));YO.busy=false;yoSave();render();}
bind.yo=()=>{if(!yoOn())return;const ov=yoCur();const rr=()=>{yoSave();render();};
  const fi=$('#yoFile');if(fi)fi.onchange=()=>{const fs=[...fi.files];fi.value='';if(fs.length)yoAddFiles(fs);};
  const dz=$('#yoDrop');if(dz){dz.ondragover=e=>{e.preventDefault();dz.classList.add('over');};dz.ondragleave=()=>dz.classList.remove('over');
    dz.ondrop=e=>{e.preventDefault();dz.classList.remove('over');const fs=[...(e.dataTransfer.files||[])];if(fs.length)yoAddFiles(fs);};}
  $$('[data-yodoc]').forEach(b=>b.onclick=()=>{YO.sel=+b.dataset.yodoc;YO.unit=null;rr();});
  if($('#yoClear'))$('#yoClear').onclick=()=>{if(confirm('Remove every overview and start again?')){YO.docs=[];YO.sel=0;YO.unit=null;rr();}};
  if($('#yoRemove'))$('#yoRemove').onclick=()=>{YO.docs.splice(YO.sel,1);YO.sel=Math.max(0,YO.sel-1);YO.unit=null;rr();};
  const dl=(fn,ext)=>async()=>{const list=$('#yoWhich').value==='all'?YO.docs:[yoCur()];try{await deliver(await fn(list),yoFileName(list)+ext);}catch(e){console.error(e);toast('Couldn’t build the file.');}};
  if($('#yoDocx'))$('#yoDocx').onclick=dl(yoDocx,'.docx');if($('#yoXlsx'))$('#yoXlsx').onclick=dl(yoXlsx,'.xlsx');
  if($('#yoPrint'))$('#yoPrint').onclick=()=>{const list=$('#yoWhich').value==='all'?YO.docs:[yoCur()];$('#printArea').innerHTML=yoHtml(list);window.print();};
  if(!ov)return;
  $$('[data-yolv]').forEach(b=>b.onclick=()=>{const l=b.dataset.yolv;ov.levels=ov.levels.includes(l)?ov.levels.filter(x=>x!==l):LEVELS.filter(x=>x===l||ov.levels.includes(x));ov.title=yoOvTitle(ov);rr();});
  const U=id=>ov.units.find(u=>u.id===id);
  $$('[data-you]').forEach(b=>{b.onclick=()=>{YO.unit=YO.unit===b.dataset.you?null:b.dataset.you;render();const d=document.getElementById('yodet');if(d)d.scrollIntoView({block:'nearest',behavior:'smooth'});};
    b.onkeydown=e=>{if(e.key==='Enter')b.click();};
    b.ondragstart=e=>{e.dataTransfer.setData('text/plain',b.dataset.you);e.dataTransfer.effectAllowed='move';};});
  $$('[data-yot]').forEach(z=>{z.ondragover=e=>{e.preventDefault();z.classList.add('over');};z.ondragleave=()=>z.classList.remove('over');
    z.ondrop=e=>{e.preventDefault();const u=U(e.dataTransfer.getData('text/plain'));if(!u)return;const n=u.from&&u.to?u.to-u.from:Math.max(0,(u.dur||2)-1);
      u.term=+z.dataset.yot;u.from=+z.dataset.yow;u.to=Math.min(10,u.from+n);u.shelf=false;u.estT=u.estW=false;YO.unit=u.id;rr();};});
  const sh=$('[data-yoshelf]');if(sh){sh.ondragover=e=>{e.preventDefault();sh.classList.add('over');};sh.ondragleave=()=>sh.classList.remove('over');
    sh.ondrop=e=>{e.preventDefault();const u=U(e.dataTransfer.getData('text/plain'));if(u){u.shelf=true;rr();}};}
  $$('[data-yovlp]').forEach(b=>b.onclick=()=>{const i=+b.dataset.yovlp,q=VLP_REF.seqs[i];const les=VLP_REF.les.filter(x=>x[0]===i);const codes=[...new Set(les.flatMap(x=>x[4].split(' ')).filter(c=>SUBJ.cdBy[c]))];
    const u={id:'u'+(++YO_ID),title:'VLP: '+q[2],long:'VLP '+LVNAME(q[0])+' sequence '+q[1]+': '+q[2],full:'Victorian Lesson Plans, '+LVNAME(q[0])+' sequence '+q[1]+': '+q[2]+' ('+les.filter(x=>!x[3]).length+' lessons)',kind:'unit',term:null,from:null,to:null,
      dur:Math.max(1,Math.ceil(les.filter(x=>!x[3]).length/5)),codes,likely:[],strand:yoStrand(codes,q[2]),order:999,src:'VLP',shelf:true,vlp:true};ov.units.push(u);YO.unit=u.id;toast('Added to the shelf: drag it into a week.');rr();});
  const u=U(YO.unit);if(!u)return;
  $('#yoClose').onclick=()=>{YO.unit=null;render();};
  $('#yoTitle').onchange=e=>{u.title=e.target.value.trim()||u.title;rr();};
  $('#yoTermSel').onchange=e=>{u.term=+e.target.value;if(!u.from){u.from=1;u.to=Math.max(1,(u.dur||2));}u.shelf=false;u.estT=false;rr();};
  $('#yoFrom').onchange=e=>{const n=u.to-u.from;u.from=+e.target.value;u.to=Math.min(10,Math.max(u.from,u.from+n));u.estW=false;if(!u.term)u.term=1;u.shelf=false;rr();};
  $('#yoTo').onchange=e=>{u.to=Math.max(u.from||1,+e.target.value);u.estW=false;rr();};
  $('#yoStr').onchange=e=>{u.strand=e.target.value;rr();};$('#yoKind').onchange=e=>{u.kind=e.target.value;rr();};
  $$('[data-yorm]').forEach(b=>b.onclick=()=>{const c=b.dataset.yorm;u.codes=u.codes.filter(x=>x!==c);u.likely=u.likely.filter(x=>x!==c);rr();});
  $('#yoAddCdB').onclick=()=>{const c=YOE.codesIn($('#yoAddCd').value.toUpperCase());if(!c.length){toast('That isn’t a Mathematics content description code.');return;}
    if(!u.codes.length&&u.likely.length){u.codes=u.likely.slice();u.likely=[];}c.forEach(x=>{if(!u.codes.includes(x))u.codes.push(x);});u.strand=yoStrand(u.codes,u.title);rr();};
  $('#yoShelf').onclick=()=>{u.shelf=!u.shelf;if(!u.shelf&&(!u.term||!u.from)){u.term=u.term||1;u.from=u.from||1;u.to=u.to||Math.min(10,u.from+(u.dur||2)-1);}rr();};
  $('#yoDel').onclick=()=>{ov.units=ov.units.filter(x=>x!==u);YO.unit=null;rr();};
  if($('#yoOk'))$('#yoOk').onclick=()=>{u.estT=u.estW=false;rr();};
};
const yoFileName=list=>('Year-overview_Mathematics_'+(list.length===1?yoLvLabel(list[0].levels):'whole-school')).replace(/[–—]/g,'-').replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-');

// ---------- downloads ----------
function yoTermUnits(ov,t){const us=ov.units.filter(u=>u.term===t&&!u.shelf&&u.from);const n=yoLanes(us);return {us,n};}
async function yoDocx(list){const NV=bcol('main');const date=new Date().toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'});
  const W0=1500,WW=2070,widths=[W0].concat(Array(10).fill(WW));let body='';
  list.forEach((ov,oi)=>{if(oi)body+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    body+=para(run(ov.title+' year overview',{b:1,sz:40,c:NV}),{after:20});
    body+=para(run([schoolName(),'Victorian Curriculum 2.0','From '+ov.file,date].filter(Boolean).join('  ·  '),{sz:16,c:'5D5A70'}),{after:80});
    const head=['Term'].concat([1,2,3,4,5,6,7,8,9,10].map(w=>'Week '+w));const rows=[];
    for(let t=1;t<=4;t++){const {us,n}=yoTermUnits(ov,t);
      for(let k=0;k<n;k++){const lane=us.filter(u=>u._lane===k).sort((a,b)=>a.from-b.from);const cells=[];
        cells.push(k===0?`<w:tc><w:tcPr><w:tcW w:w="${W0}" w:type="dxa"/>${n>1?'<w:vMerge w:val="restart"/>':''}<w:shd w:val="clear" w:color="auto" w:fill="EFEDF6"/></w:tcPr>${para(run('Term '+t,{b:1,sz:22,c:NV}),{after:20})}${ov.focus&&ov.focus[t]?para(run(yoShort(ov.focus[t]),{sz:15,c:'5D5A70'}),{after:0}):''}</w:tc>`:`<w:tc><w:tcPr><w:tcW w:w="${W0}" w:type="dxa"/><w:vMerge/><w:shd w:val="clear" w:color="auto" w:fill="EFEDF6"/></w:tcPr>${para('')}</w:tc>`);
        let w=1;lane.forEach(u=>{if(u.from>w){cells.push(cell('',{w:WW*(u.from-w),span:u.from-w}));}
          const [c,bg]=yoColours(u);const codes=u.codes.length?u.codes:u.likely;const span=u.to-u.from+1;
          cells.push(cell(para(run(u.title+(u.estT||u.estW?' ≈':''),{b:1,sz:20,c:c}),{after:20})+(codes.length?para(run(codes.join(', ')+(u.codes.length?'':' (by wording)'),{sz:14,c:'5D5A70'}),{after:0}):''),{w:WW*span,span:span>1?span:0,fill:bg}));w=u.to+1;});
        if(w<=10)cells.push(cell('',{w:WW*(11-w),span:11-w>1?11-w:0}));
        rows.push(`<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${Math.max(700,Math.floor(2500/n))}"/></w:trPr>${cells.join('')}</w:tr>`);}}
    body+=table(widths,rows,head);
    body+=para(run('Strands: ',{b:1,sz:14,c:NV})+YO_ST.slice(0,6).map(s=>run('■ ',{sz:14,c:YO_COL[s][0]})+run(s+'   ',{sz:14})).join('')+run('≈ timing estimated (the document didn’t give it).',{sz:14,c:'5D5A70'}),{before:80,after:40});
    const sh=ov.units.filter(u=>u.shelf||!u.from||!u.term);if(sh.length)body+=para(run('Not placed in the year: ',{b:1,sz:15,c:NV})+run(sh.map(u=>u.title).join('; '),{sz:15}),{after:40});
    yoGaps(ov).forEach(g=>{body+=para(run(LVNAME(g.l)+': ',{b:1,sz:15,c:NV})+run((g.all.length-g.miss.length)+' of '+g.all.length+' content descriptions in the overview. ',{sz:15})+(g.miss.length?run('Not in it: ',{b:1,sz:15,c:'B0002A'})+run(g.miss.map(cd=>{const v=yoVlpFor(cd.code);return cd.code+(v.length?' (VLP: '+v.map(q=>q.title).join(', ')+')':'');}).join('; '),{sz:14}):''),{after:30});});});
  return packDocx(body,'a3');}
async function yoXlsx(list){const head=['Overview','Levels','Term','Weeks','Unit','Type','Strand','Content descriptions','Codes from','Timing','Source document','What the document says'];
  const rows=[];list.forEach(ov=>{ov.units.slice().sort((a,b)=>(a.shelf?9:a.term||9)-(b.shelf?9:b.term||9)||(a.from||0)-(b.from||0)).forEach(u=>{const codes=u.codes.length?u.codes:u.likely;
    rows.push([ov.title,ov.levels.map(LVNAME).join(', '),u.shelf||!u.term?'Not placed':'Term '+u.term,u.shelf||!u.from?'':(u.from===u.to?'Week '+u.from:'Weeks '+u.from+'–'+u.to),u.title,{unit:'Unit',assess:'Assessment',consol:'Consolidation',event:'School event'}[u.kind],u.kind==='unit'?u.strand:'',codes.join(', '),u.codes.length?'The document':u.likely.length?'Matched by wording':'',u.estT||u.estW?'Estimated':'From the document',ov.file,u.full.slice(0,1500)]);});
    yoGaps(ov).forEach(g=>g.miss.forEach(cd=>{const v=yoVlpFor(cd.code);rows.push([ov.title,LVNAME(g.l),'Not in the overview','','VLP: '+(v.map(q=>q.title).join('; ')||'none'),'Gap',cd.strand,cd.code,'','',ov.file,cd.description]);}));});
  return yoSheet('Year overviews',head,rows,[22,16,12,12,34,13,13,34,16,15,28,60]);}
function yoSheet(name,head,rows,widths){const col=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
  const c=(r,i,t,s)=>`<c r="${col(i)}${r}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${xe(t)}</t></is></c>`;
  const xr=[`<row r="1">${head.map((h,i)=>c(1,i,h,1)).join('')}</row>`].concat(rows.map((v,k)=>`<row r="${k+2}">${v.map((t,i)=>c(k+2,i,t==null?'':String(t),v[5]==='Gap'?3:2)).join('')}</row>`));
  const L=col(head.length-1),last=Math.max(rows.length+1,2);
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${xr.join('')}</sheetData><autoFilter ref="A1:${L}${last}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  const fill=h=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${h}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf=(font,fillId)=>`<xf numFmtId="0" fontId="${font}" fillId="${fillId}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`;
  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill(bcol('main'))}${fill(COL.none)}</fills><borders count="2"><border/><border><left style="thin"><color rgb="FFD9E1EC"/></left><right style="thin"><color rgb="FFD9E1EC"/></right><top style="thin"><color rgb="FFD9E1EC"/></top><bottom style="thin"><color rgb="FFD9E1EC"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(1,2)}${xf(0,0)}${xf(0,3)}</cellXfs></styleSheet>`;
  const zip=new JSZip();
  zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
  zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  zip.file('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${name}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${name}'!$A$1:$${L}$${last}</definedName></definedNames></workbook>`);
  zip.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  zip.file('xl/styles.xml',styles);zip.file('xl/worksheets/sheet1.xml',sheet);
  return zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6},mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}
function yoHtml(list){const date=new Date().toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'});
  return `<div class="pr yopr"><style>@page{size:A3 landscape;margin:10mm}.yopr{font-family:Arial,sans-serif;color:#1F1646}.yopr .pg{page-break-after:always}.yopr .pg:last-child{page-break-after:auto}.yopr h1{font-size:24px;margin:0}.yopr .m{font-size:11px;color:#5D5A70;margin:2px 0 8px}
    .yopr table{border-collapse:collapse;width:100%;table-layout:fixed}.yopr td,.yopr th{border:1px solid #d6d3e2;padding:4px;font-size:11px;vertical-align:top}.yopr th{background:#1F1646;color:#fff}.yopr td.t{background:#EFEDF6;width:9%}.yopr td.t b{display:block}.yopr .c{font-size:9px;color:#5D5A70;display:block;margin-top:2px}.yopr .f{font-size:10.5px;margin:4px 0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>
    ${list.map(ov=>{let rows='';for(let t=1;t<=4;t++){const {us,n}=yoTermUnits(ov,t);
      for(let k=0;k<n;k++){let w=1,cells='';us.filter(u=>u._lane===k).sort((a,b)=>a.from-b.from).forEach(u=>{if(u.from>w)cells+=`<td colspan="${u.from-w}"></td>`;const [c,bg]=yoColours(u);const codes=u.codes.length?u.codes:u.likely;
          cells+=`<td colspan="${u.to-u.from+1}" style="background:#${bg};border-left:4px solid #${c}"><b style="color:#${c}">${esc(u.title)}${u.estT||u.estW?' ≈':''}</b>${codes.length?`<span class="c">${esc(codes.join(', '))}${u.codes.length?'':' (by wording)'}</span>`:''}</td>`;w=u.to+1;});
        if(w<=10)cells+=`<td colspan="${11-w}"></td>`;rows+=`<tr style="height:${n>1?50:80}px">${k===0?`<td class="t" rowspan="${n}"><b>Term ${t}</b>${ov.focus&&ov.focus[t]?`<span class="c">${esc(yoShort(ov.focus[t]))}</span>`:''}</td>`:''}${cells}</tr>`;}}
      const gaps=yoGaps(ov);
      return `<div class="pg"><h1>${esc(ov.title)} year overview</h1><div class="m">${esc([schoolName(),'Victorian Curriculum 2.0','From '+ov.file,date].filter(Boolean).join(' · '))}</div>
        <table><tr><th style="width:9%">Term</th>${[1,2,3,4,5,6,7,8,9,10].map(w=>`<th>Week ${w}</th>`).join('')}</tr>${rows}</table>
        <div class="f">${YO_ST.slice(0,6).map(s=>`<span style="color:#${YO_COL[s][0]}">■</span> ${s}`).join('  ')}  · ≈ timing estimated</div>
        ${gaps.map(g=>`<div class="f"><b>${esc(LVNAME(g.l))}:</b> ${g.all.length-g.miss.length} of ${g.all.length} content descriptions in the overview.${g.miss.length?' <b style="color:#B0002A">Not in it:</b> '+esc(g.miss.map(cd=>cd.code).join(', ')):''}</div>`).join('')}</div>`;}).join('')}</div>`;}
window.__YO=YO;
