// ---------- Skills (Mathematics and English): the skills under each content description, and what they build on ----------
// English: skills are the learning goals of the VLP English sequences (EN_REF), the Literacy progression (LIT_PROG), and
// draft Builds on links (ENGLISH_PREV, ENGLISH_PREV_WEAK).
// For each content description:
//  - Skills to teach: the learning intentions of the VLP lessons that teach it (VLP_REF), written as skills, in lesson order;
//  - VCAA elaborations (examples from the curriculum);
//  - Numeracy progression indicators, once NUM_PROG is supplied (VCAA Numeracy progression, Victorian Curriculum 2.0);
//  - Builds on: the earlier-level content descriptions it rests on (MATHS_PREV), level by level back to Foundation,
//    each with its own skills, so a team can see what should already have been taught and check it when students struggle;
//  - Leads to: the next level's content descriptions that build on it.
const SK={level:null,strand:'',q:'',open:{},gapsOnly:false,scope:'level'};
const skOn=()=>SUBJ&&((SUBJ.key==='maths'&&typeof VLP_REF!=='undefined'&&typeof MATHS_PREV!=='undefined')||(SUBJ.key==='english'&&typeof EN_REF!=='undefined'&&typeof ENGLISH_PREV!=='undefined'));
// what each subject draws on
function SKC(){return SUBJ.key==='english'?{prev:ENGLISH_PREV,weak:typeof ENGLISH_PREV_WEAK!=='undefined'?ENGLISH_PREV_WEAK:{},prog:typeof LIT_PROG!=='undefined'?LIT_PROG:null,progName:'Literacy progression',
    strands:['Language','Literature','Literacy'],sec:'Levels 7–10',all:'Foundation–Level 10',srcKind:'VLP sequence goal',src:EN_REF.src,
    from:'the learning goals of the VLP English sequences (Phonics Plus, Literacy skills and Text study) that list it',draft:true}
  :{prev:MATHS_PREV,weak:{},prog:typeof NUM_PROG!=='undefined'?NUM_PROG:null,progName:'Numeracy progression',
    strands:['Number','Algebra','Measurement','Space','Statistics','Probability'],sec:'Levels 7–10A',all:'Foundation–Level 10A',srcKind:'VLP lesson',src:VLP_REF.src,
    from:'the learning intentions of the VLP lessons that teach it',draft:false};}
// "We will learn how to partition shapes into equal parts." → "Partition shapes into equal parts"
function skillOf(li,title){let s=String(li||'').replace(/\s+/g,' ').trim();if(!s)return String(title||'');
  s=s.replace(/^(today\s+)?we\s+(will|are|'re)\s+(be\s+)?(learning|learn)\s+(how\s+to|to)\s+/i,'')
   .replace(/^(today\s+)?we\s+(will|are)\s+(be\s+)?(learning|learn)\s+(how|what|why|that|about|when|where|which)\b/i,(m,a,b,c,d,w)=>w.toLowerCase()==='about'?'understand':'understand '+w.toLowerCase())
   .replace(/^(today\s+)?(we|i)\s+(will|are|am|can)\s+(be\s+able\s+to\s+|be\s+)?/i,'')
   .replace(/\bour\b/gi,'their').replace(/\bourselves\b/gi,'themselves').replace(/\bwe\b/gi,'they').replace(/\bus\b/g,'them');
  s=s.replace(/[.\s]+$/,'');return s.charAt(0).toUpperCase()+s.slice(1);}
const SK_IDX={};
function skIndex(){const k=SUBJ.key;if(SK_IDX[k])return SK_IDX[k];const by={},next={};
  const items=k==='english'?EN_REF.seqs:VLP_REF.les;const codesOf=k==='english'?x=>x[4]:x=>x[4];
  items.forEach((l,i)=>{codesOf(l).split(' ').filter(Boolean).forEach(c=>{(by[c]=by[c]||[]).push(i);});});
  Object.entries(SKC().prev).forEach(([c,pre])=>pre.forEach(p=>{(next[p]=next[p]||[]).push(c);}));
  return SK_IDX[k]={by,next};}
const skSeqName=si=>{const s=VLP_REF.seqs[si];return (s[0]==='F'?'Foundation':'Level '+s[0])+(s[1]?' S'+s[1]:'')+' '+s[2];};
// The skills for a content description: one per distinct learning intention, with the lessons it comes from.
// A lesson tagged with several content descriptions counts for each; where its intention shares no key words with this
// content description (or its elaborations) and the lesson is tagged with 3 or more, it goes under "Also practised in".
function skillsFor(code){const cd=SUBJ.cdBy[code];if(!cd)return {main:[],also:[]};
  if(SUBJ.key==='english')return skillsForEn(cd);
  const T=termsOf(cd.description+' '+(cd.el||[]).join(' '));
  const seen=new Map(),main=[],also=[];
  (skIndex().by[code]||[]).forEach(i=>{const l=VLP_REF.les[i];const text=skillOf(l[5],l[2]);const key=text.toLowerCase();
    const ref={si:l[0],les:l[1],supp:!!l[3],title:l[2]};
    if(seen.has(key)){seen.get(key).refs.push(ref);return;}
    const n=l[4].split(' ').filter(Boolean).length;let share=0;termsOf(l[5]+' '+l[2]).forEach(t=>{if(T.has(t))share++;});
    const sk={text,refs:[ref],own:String(VLP_REF.seqs[l[0]][0])===String(cd.level)};seen.set(key,sk);
    (n>=3&&!share?also:main).push(sk);});
  // its own level's lessons first, then other levels (in the reference's order)
  const ord=a=>a.sort((x,y)=>(y.own-x.own));return {main:ord(main),also:ord(also)};}
const skRef=r=>r.label||skSeqName(r.si)+' · '+(r.supp?'supplementary '+r.les:'Lesson '+r.les);
// English: each sequence's learning goals, for the content descriptions it lists. A goal goes under the content description
// when it shares its wording, or the sequence lists few codes; otherwise it is "also practised" there.
function skillsForEn(cd){const T=termsOf(cd.description+' '+(cd.el||[]).join(' '));const seen=new Map(),main=[],also=[];
  (skIndex().by[cd.code]||[]).forEach(i=>{const q=EN_REF.seqs[i];const n=q[4].split(' ').filter(Boolean).length;
    const label=(q[0]==='F'?'Foundation':'Level '+q[0])+' '+q[1]+' · '+q[2];
    q[3].forEach(g=>{const text=g.replace(/[.\s]+$/,'');const key=text.toLowerCase();
      if(seen.has(key)){seen.get(key).refs.push({label});return;}
      let share=0;termsOf(g).forEach(t=>{const f=(SUBJ._df.get(t)||0)/SUBJ._N;if(T.has(t)&&f<.2)share++;});
      const sk={text,refs:[{label}],own:q[0]===String(cd.level),kind:q[1]};seen.set(key,sk);
      (share||n<=3||q[1]==='Phonics Plus'?main:also).push(sk);});});
  const ord=a=>a.sort((x,y)=>(y.own-x.own));return {main:ord(main),also:ord(also)};}
// Earlier levels it builds on, level by level, back to Foundation
function chainFor(code){const out=[];let cur=[code];const seen=new Set([code]);
  for(let d=0;d<12&&cur.length;d++){const nx=[];cur.forEach(c=>(SKC().prev[c]||[]).forEach(p=>{if(!seen.has(p)&&SUBJ.cdBy[p]){seen.add(p);nx.push(p);}}));
    if(!nx.length)break;const lv=String(SUBJ.cdBy[nx[0]].level);
    // group by level (a step can reach two levels when a link stays within a level)
    const by={};nx.forEach(c=>{const l=String(SUBJ.cdBy[c].level);(by[l]=by[l]||[]).push(c);});
    Object.keys(by).sort((a,b)=>LEVELS.indexOf(b)-LEVELS.indexOf(a)).forEach(l=>{const g=out.find(o=>o.lv===l);if(g)g.codes.push(...by[l]);else out.push({lv:l,codes:by[l]});});
    cur=nx;}
  return out;}
const leadsTo=code=>(skIndex().next[code]||[]).filter(c=>SUBJ.cdBy[c]);
const numOn=()=>{const P=SKC().prog;return !!(P&&P.cd);};const PROG=()=>SKC().prog;
// The Numeracy progression indicators mapped to a content description: [{sub, code, p, curr, h, t, weak, li, si}]
function numFor(code){if(!numOn())return [];const P=PROG();return (P.cd[code]||[]).map(([si,li,gi,ii,w])=>{const s=P.subs[si],L=s.lv[li],g=L.g[gi];
  return {si,li,sub:s.n,code:s.c,p:L.p,curr:L.curr,h:g.h,t:g.i[ii],weak:!!w};});}
// The progression level before the lowest one mapped, for each sub-element: what should already be in place
function numBefore(code){const by={};numFor(code).forEach(n=>{if(!(n.si in by)||n.li<by[n.si])by[n.si]=n.li;});
  return Object.entries(by).filter(([si,li])=>li>0).map(([si,li])=>{const s=PROG().subs[si],L=s.lv[li-1];return {sub:s.n,code:s.c,p:L.p,curr:L.curr,g:L.g};});}
const numStrip=t=>{const x=String(t).replace(/\s*\(e\.g\.[^)]*\)\s*$/,'');return x.charAt(0).toUpperCase()+x.slice(1);};
function skStatus(code){if(!R)return null;const r=R.rows.find(x=>x.cd.code===code);return r?r.status:null;}

// ---------- the tab ----------
function vSkills(){
  if(!skOn())return `<div class="card"><h2>Skills</h2><p>Skills under each content description, and the earlier skills they build on, are ready for <b>English</b> and <b>Mathematics</b>. Choose one at the top right.</p></div>`;
  if(!SK.level||!LEVELS.includes(SK.level))SK.level=(R&&S.levels.length?S.levels[0]:null)||'3';
  const cds=SUBJ.cds.filter(c=>String(c.level)===SK.level&&(!SK.strand||c.strand===SK.strand)).sort((a,b)=>SKC().strands.indexOf(a.strand)-SKC().strands.indexOf(b.strand));
  const q=SK.q.trim().toLowerCase();
  const gaps=R&&SK.gapsOnly;
  const list=cds.filter(c=>(!q||(c.code+' '+c.description+' '+skillsFor(c.code).main.map(s=>s.text).join(' ')+' '+numFor(c.code).map(n=>n.t).join(' ')).toLowerCase().includes(q))&&(!gaps||['none','part'].includes(skStatus(c.code))));
  const strands=SKC().strands.filter(st=>SUBJ.cds.some(c=>String(c.level)===SK.level&&c.strand===st));
  return `<div class="card">
    <h2>Skills</h2>
    <p class="small muted">The skills under each content description: what to teach, and the skills from earlier levels it builds on. When students struggle, start with <b>Builds on</b>: these are the skills that should already be in place. Skills come from ${SKC().from} (${esc(SKC().src)}), the VCAA ${SKC().progName} and VCAA's elaborations.${SKC().draft?' <b>Builds on</b> links for English are drafts, matched by wording within each sub-strand: check them with your team.':''}</p>
    <div class="chips">${LEVELS.map(l=>`<button class="chip sm ${l===SK.level?'on':''}" data-sklv="${l}">${esc(LVSHORT(l))}</button>`).join('')}</div>
    <div class="skbar"><div class="chips">${['',...strands].map(s=>`<button class="chip sm ${s===SK.strand?'on':''}" data-skst="${esc(s)}">${s?esc(s):'All strands'}</button>`).join('')}</div>
      <input id="skQ" type="search" placeholder="Search skills or content descriptions" value="${esc(SK.q)}">
      ${R?`<label class="small"><input type="checkbox" id="skGaps" ${SK.gapsOnly?'checked':''}> Only the audit's gaps</label>`:''}</div>
    <div class="skdl small"><b>Skills scope and sequence:</b> <select id="skScope">${[['level',LVNAME(SK.level)],['f6','Foundation–Level 6'],['710',SKC().sec],['all',SKC().all]].map(([k,l])=>`<option value="${k}" ${SK.scope===k?'selected':''}>${esc(l)}</option>`).join('')}</select>
      <button class="btn sm" id="skXlsx">Excel</button> <button class="btn sm" id="skDocx">Word</button> <button class="btn sm ghost" id="skPrint">Print</button></div>
  </div>
  ${list.length?list.map(skCard).join(''):'<div class="card"><p class="muted">No content descriptions match.</p></div>'}`;
}
function skCard(cd){const code=cd.code,open=SK.open[code]!==false;const st=skStatus(code);
  const sk=skillsFor(code),ch=chainFor(code),lt=leadsTo(code),np=numFor(code);
  const skList=sk.main.length?`<ol class="sklist">${sk.main.map(s=>`<li>${esc(s.text)}<div class="skref">${s.refs.map(r=>esc(skRef(r))).join(' · ')}</div></li>`).join('')}</ol>`
    :`<p class="small muted">No VLP ${SUBJ.key==='english'?'sequence lists':'lessons are tagged with'} this content description. Use the ${SKC().progName} and VCAA elaborations below to plan the skills.</p>`;
  const also=sk.also.length?`<details class="small"><summary>Also practised: ${sk.also.length} ${SUBJ.key==='english'?'sequence goal':'lesson'}${sk.also.length===1?'':'s'} mainly for other content descriptions</summary><ul>${sk.also.map(s=>`<li>${esc(s.text)} <span class="skref">${s.refs.map(r=>esc(skRef(r))).join(' · ')}</span></li>`).join('')}</ul></details>`:'';
  const el=(cd.el||[]).length?`<h4>VCAA elaborations (examples)</h4><ul class="small skel">${cd.el.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:'';
  const num=np.length?`<h4>${SKC().progName} indicators</h4><ul class="small sknum">${np.map(n=>`<li>${esc(numStrip(n.t))}${/\(e\.g\./.test(n.t)?`<div class="skref">${esc(n.t.match(/\(e\.g\.[^)]*\)/)[0])}</div>`:''}<div class="skref">${esc(n.sub)} ${esc(n.p)} · ${esc(n.h)} · ${esc(n.curr)}${n.weak?' · closest match':''}</div></li>`).join('')}</ul>`:'';
  const nb=numBefore(code);
  const numPre=nb.length?`<h4>${SKC().progName}: the level before</h4>${nb.map(x=>`<div class="small skp"><b>${esc(x.sub)} ${esc(x.p)}</b> <span class="muted">(${esc(x.curr)})</span><ul>${x.g.flatMap(g=>g.i.map(i=>`<li>${esc(numStrip(i))}</li>`)).slice(0,4).join('')}</ul></div>`).join('')}`:'';
  const pre=ch.length?ch.map((g,k)=>`<div class="skpre ${k?'far':''}"><div class="sklv">${esc(LVNAME(g.lv))}</div>${g.codes.map(c=>{const p=SUBJ.cdBy[c];const ps=skillsFor(c).main;
      return `<div class="skp"><button class="link skgo" data-skgo="${c}">${c}</button> ${esc(p.description)}${k===0&&SKC().weak[code]?' <span class="tag s-part" title="No close match in the same sub-strand one level down: check this link">check this link</span>':''}${ps.length?`<ul>${ps.slice(0,k?3:6).map(s=>`<li>${esc(s.text)}</li>`).join('')}${ps.length>(k?3:6)?`<li class="muted">and ${ps.length-(k?3:6)} more</li>`:''}</ul>`:''}</div>`;}).join('')}</div>`).join('')
    :`<p class="small muted">${cd.level==='F'?'Foundation: this is where it starts.':'No earlier content description is linked. It starts here.'}</p>`;
  return `<div class="card skcard" id="sk-${code}">
    <div class="skhead" data-sktog="${code}"><span class="code">${code}</span> <b>${esc(cd.description)}</b> <span class="muted small">${esc(cd.strand)}</span>${st?' '+tag(st):''}<span class="skn small muted">${sk.main.length} skill${sk.main.length===1?'':'s'} · builds on ${ch.reduce((n,g)=>n+g.codes.length,0)}</span></div>
    ${open?`<div class="skbody"><div class="skcols"><div><h4>Skills to teach</h4>${skList}${also}${num}${el}</div>
      <div><h4>Builds on <span class="small muted">(should already be taught: check these first when students struggle)</span></h4>${pre}
      ${numPre}
      ${lt.length?`<h4>Leads to</h4><div class="small">${lt.map(c=>`<div><button class="link skgo" data-skgo="${c}">${c}</button> ${esc(SUBJ.cdBy[c].description)}</div>`).join('')}</div>`:''}</div></div></div>`:''}
  </div>`;
}
bind.skills=()=>{
  $$('[data-sklv]').forEach(b=>b.onclick=()=>{SK.level=b.dataset.sklv;SK.strand='';render();});
  $$('[data-skst]').forEach(b=>b.onclick=()=>{SK.strand=b.dataset.skst;render();});
  $$('[data-sktog]').forEach(h=>h.onclick=e=>{if(e.target.closest('.skgo'))return;const c=h.dataset.sktog;SK.open[c]=SK.open[c]===false;render();const el=document.getElementById('sk-'+c);if(el)el.scrollIntoView({block:'nearest'});});
  $$('[data-skgo]').forEach(b=>b.onclick=e=>{e.stopPropagation();skGo(b.dataset.skgo);});
  const q=$('#skQ');if(q)q.oninput=()=>{SK.q=q.value;clearTimeout(skGo._t);skGo._t=setTimeout(()=>{const pos=q.selectionStart;render();const n=$('#skQ');if(n){n.focus();n.setSelectionRange(pos,pos);}},250);};
  const g=$('#skGaps');if(g)g.onchange=()=>{SK.gapsOnly=g.checked;render();};
  const sc=$('#skScope');if(sc)sc.onchange=()=>{SK.scope=sc.value;};
  const run=(fn,ext)=>async()=>{try{await deliver(await fn(),skFileName()+ext);}catch(err){console.error(err);toast('Couldn’t build the file.');}};
  if($('#skXlsx'))$('#skXlsx').onclick=run(buildSkillsXlsx,'.xlsx');
  if($('#skDocx'))$('#skDocx').onclick=run(buildSkillsDocx,'.docx');
  if($('#skPrint'))$('#skPrint').onclick=()=>{$('#printArea').innerHTML=skillsHtml();window.print();};
};
function skGo(code){const cd=SUBJ.cdBy[code];if(!cd)return;SK.level=String(cd.level);SK.strand='';SK.q='';SK.gapsOnly=false;SK.open[code]=true;S.tab='skills';render();
  const el=document.getElementById('sk-'+code);if(el){el.scrollIntoView({block:'start'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600);}}
// ---------- the skills scope and sequence: Excel, Word, print ----------
function skScopeLevels(){const s=SK.scope;if(s==='level')return [SK.level];
  return LEVELS.filter(l=>s==='all'||(s==='f6'?lvHi(l)<=6:lvLo(l)>=7));}
function skScopeLabel(){const ls=skScopeLevels();return ls.length===1?LVNAME(ls[0]):SK.scope==='f6'?'Foundation–Level 6':SK.scope==='710'?SKC().sec:SKC().all;}
function skFileName(){return ('Skills-scope-and-sequence_'+SUBJ.name+'_'+skScopeLabel()).replace(/[–—]/g,'-').replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-');}
const skCds=()=>{const ls=skScopeLevels();return SUBJ.cds.filter(c=>ls.includes(String(c.level))).sort((a,b)=>LEVELS.indexOf(String(a.level))-LEVELS.indexOf(String(b.level))||SKC().strands.indexOf(a.strand)-SKC().strands.indexOf(b.strand));};
async function buildSkillsXlsx(){
  const head=['Level','Strand','Code','Content description','No.','Skill','Source',SUBJ.key==='english'?'VLP sequence / progression level':'Where it is taught (VLP) / progression level','Builds on','Leads to','When we teach it','Notes'];
  const widths=[11,13,13,48,5,60,20,42,26,26,18,30];
  const col=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
  const c=(r,i,t,s)=>`<c r="${col(i)}${r}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${xe(t)}</t></is></c>`;
  const rows=[`<row r="1" ht="24" customHeight="1">${head.map((h,i)=>c(1,i,h,1)).join('')}</row>`];let r=1;
  skCds().forEach(cd=>{const sk=skillsFor(cd.code).main;const pre=(SKC().prev[cd.code]||[]).join(', ')+(SKC().weak[cd.code]?' (check)':''),nx=leadsTo(cd.code).join(', ');
    const items=sk.map(s=>[s.text,SKC().srcKind,s.refs.map(skRef).join('; ')]).concat(numFor(cd.code).map(n=>[numStrip(n.t),SKC().progName,n.sub+' '+n.p+' ('+n.curr+')'+(n.weak?', closest match':'')]));
    if(!sk.length)(cd.el||[]).slice(0,4).forEach(e=>items.push([e,'VCAA elaboration','Not in the VLP '+(SUBJ.key==='english'?'sequences':'lessons')]));
    if(!items.length)items.push(['','','']);
    items.forEach((it,k)=>{r++;const v=[LVNAME(String(cd.level)),cd.strand,cd.code,k?'':cd.description,String(k+1),it[0],it[1],it[2],k?'':pre,k?'':nx,'',''];
      rows.push(`<row r="${r}">${v.map((t,i)=>c(r,i,t,k===0&&i<4?3:2)).join('')}</row>`);});});
  const L=col(head.length-1);
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData><autoFilter ref="A1:${L}${Math.max(r,2)}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  const fill=h=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${h}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf=(font,fillId)=>`<xf numFmtId="0" fontId="${font}" fillId="${fillId}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`;
  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="10"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill(bcol('main'))}${fill('EAF3FA')}</fills><borders count="2"><border/><border><left style="thin"><color rgb="FFD9E1EC"/></left><right style="thin"><color rgb="FFD9E1EC"/></right><top style="thin"><color rgb="FFD9E1EC"/></top><bottom style="thin"><color rgb="FFD9E1EC"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(1,2)}${xf(0,0)}${xf(2,3)}</cellXfs></styleSheet>`;
  const zip=new JSZip();const nm='Skills scope and sequence';
  zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
  zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  zip.file('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nm}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${nm}'!$A$1:$${L}$${Math.max(r,2)}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${nm}'!$1:$1</definedName></definedNames></workbook>`);
  zip.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  zip.file('xl/styles.xml',styles);zip.file('xl/worksheets/sheet1.xml',sheet);
  return zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6},mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
async function buildSkillsDocx(){
  const NV=bcol('main'),CR=bcol('accent');let body='';const date=new Date().toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'});
  body+=para(run('Skills scope and sequence: '+SUBJ.name,{b:1,sz:36,c:NV}),{after:40});
  body+=para(run([schoolName(),skScopeLabel(),'Victorian Curriculum 2.0',date].filter(Boolean).join('  ·  '),{sz:18,c:'5D5A70'}),{after:80});
  body+=para(run('For each content description: the skills to teach (from '+SKC().from+', with where they are taught), the VCAA '+SKC().progName+' indicators that relate to it, and the earlier-level content descriptions it builds on. When students struggle, check the Builds on skills first. Sources: '+SKC().src+'; '+(numOn()?PROG().src+'; ':'')+'VCAA Victorian Curriculum F–10 Version 2.0.',{sz:17,c:'5D5A70'}),{after:120});
  const w=[600,6200,3000];let lastLv='',lastSt='';
  skCds().forEach(cd=>{const lv=String(cd.level);
    if(lv!==lastLv){body+=para(run(LVNAME(lv),{b:1,sz:30,c:NV}),{before:240,after:60,keep:1});lastLv=lv;lastSt='';}
    if(cd.strand!==lastSt){body+=para(run(cd.strand,{b:1,sz:24,c:CR}),{before:120,after:40,keep:1});lastSt=cd.strand;}
    body+=para(run(cd.code+'  ',{b:1,sz:19})+run(cd.description,{sz:19}),{before:100,after:40,keep:1});
    const sk=skillsFor(cd.code).main;
    if(sk.length)body+=table(w,sk.map((s,k)=>tr([cell(para(run(String(k+1),{sz:17})),{w:w[0]}),cell(para(run(s.text,{sz:17})),{w:w[1]}),cell(para(run(s.refs.map(skRef).join('; '),{sz:15,c:'5D5A70'})),{w:w[2]})])),['No.','Skill',SUBJ.key==='english'?'VLP sequence':'Where it is taught (VLP)']);
    else body+=para(run('Not in the VLP '+(SUBJ.key==='english'?'sequences':'lessons')+'. VCAA examples: '+(cd.el||[]).slice(0,3).join(' · '),{i:1,sz:16,c:'5D5A70'}));
    const np=numFor(cd.code);if(np.length)body+=para(run(SKC().progName+': ',{b:1,sz:16,c:NV})+run(np.map(n=>n.code+' '+n.p+': '+numStrip(n.t)).join('; '),{sz:16}),{before:40,after:20});
    const ch=chainFor(cd.code);
    if(ch.length){const g=ch[0];body+=para(run('Builds on ('+LVNAME(g.lv)+')'+(SKC().weak[cd.code]?', check this link':'')+': ',{b:1,sz:16,c:NV})+run(g.codes.map(c=>c+' '+SUBJ.cdBy[c].description).join('; '),{sz:16}),{before:40,after:20});
      if(ch.length>1)body+=para(run('Earlier: ',{b:1,sz:15,c:'5D5A70'})+run(ch.slice(1).map(x=>LVSHORT(x.lv)+' '+x.codes.join(', ')).join(' · '),{sz:15,c:'5D5A70'}),{after:20});}
    const lt=leadsTo(cd.code);if(lt.length)body+=para(run('Leads to: ',{b:1,sz:15,c:'5D5A70'})+run(lt.join(', '),{sz:15,c:'5D5A70'}),{after:40});});
  body+=para(run('Content descriptions and elaborations © VCAA, Victorian Curriculum F–10 Version 2.0, licensed CC BY-NC. '+SKC().progName+' © VCAA. '+(SUBJ.key==='english'?'Skills are the sequence learning goals from the Department’s VLP English curriculum coverage documents. Builds on links for English are drafts matched by wording.':'Skills are the learning intentions of the VLP lessons (Victorian Department of Education), reworded as skills.')+'',{sz:15,c:'5D5A70',i:1}),{before:200});
  return packDocx(body,false);
}
function skillsHtml(){const date=new Date().toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'});let lastLv='',out='';
  skCds().forEach(cd=>{const lv=String(cd.level);if(lv!==lastLv){out+=`<h2>${esc(LVNAME(lv))}</h2>`;lastLv=lv;}const sk=skillsFor(cd.code).main,ch=chainFor(cd.code);
    out+=`<div class="vg"><p><b>${cd.code}</b> ${esc(cd.description)} <span class="mu">${esc(cd.strand)}</span></p>${sk.length?`<ol>${sk.map(s=>`<li>${esc(s.text)} <span class="mu">${esc(s.refs.map(skRef).join('; '))}</span></li>`).join('')}</ol>`:`<p class="mu">Not in the VLP ${SUBJ.key==='english'?'sequences':'lessons'}. VCAA examples: ${esc((cd.el||[]).slice(0,3).join(' · '))}</p>`}
      ${numFor(cd.code).length?`<p class="mu"><b>${SKC().progName}:</b> ${esc(numFor(cd.code).map(n=>n.code+' '+n.p+': '+numStrip(n.t)).join('; '))}</p>`:''}
      ${ch.length?`<p class="mu"><b>Builds on (${esc(LVNAME(ch[0].lv))}):</b> ${esc(ch[0].codes.map(c=>c+' '+SUBJ.cdBy[c].description).join('; '))}</p>`:''}</div>`;});
  return `<div class="pr"><h1>Skills scope and sequence: ${esc(SUBJ.name)}</h1><div>${esc(schoolName())}${schoolName()?' · ':''}${esc(skScopeLabel())} · ${date}</div>
    <style>.pr .vg{break-inside:avoid;margin:6px 0 10px}.pr .mu{color:#5d5a70;font-size:10.5px}.pr ol{margin:2px 0 4px 18px;padding:0;font-size:11px}</style>${out}</div>`;}
