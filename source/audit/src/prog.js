// ---------- Progression view: the VCAA Numeracy progression (Mathematics) or Literacy progression (English) ----------
// Sub-elements × curriculum levels; click a P-level for its indicators and the content descriptions they map to.
// After an audit: each indicator's status comes from the content descriptions it maps to (covered if any is covered).
const pgOn=()=>skOn()&&numOn();
const PG_NUM=l=>l==='F'?0:parseInt(l,10);
// "Levels 3 to 5", "Levels F and 1", "Level F" → curriculum levels in this subject
function pgLevels(curr){const t=(String(curr).match(/\b(F|\d+)\b/g)||[]);if(!t.length)return [];
  let ls=/\bto\b/.test(curr)&&t.length>=2?['F','1','2','3','4','5','6','7','8','9','10'].filter(l=>PG_NUM(l)>=PG_NUM(t[0])&&PG_NUM(l)<=PG_NUM(t[t.length-1])):t;
  if(ls.includes('10')&&LEVELS.includes('10A'))ls=ls.concat('10A');return ls.filter(l=>LEVELS.includes(l));}
const PG_IDX={};
function pgIdx(){const k=SUBJ.key;if(PG_IDX[k])return PG_IDX[k];const P=PROG();
  const ind=P.subs.map(s=>s.lv.map(L=>L.g.map(g=>g.i.map(()=>({cds:[],weak:false})))));
  Object.entries(P.cd).forEach(([code,list])=>list.forEach(([si,li,gi,ii,w])=>{const x=ind[si][li][gi][ii];x.cds.push(code);if(w)x.weak=true;}));
  const lv=P.subs.map(s=>{let prev=[];return s.lv.map(L=>{const ls=pgLevels(L.curr);if(ls.length)prev=ls;return ls.length?ls:prev;});});
  return PG_IDX[k]={ind,lv};}
const pgName=()=>SKC().progName;
// status of one indicator in the audit (null = none of its content descriptions is in the audit)
function pgIndStatus(x){if(!R||!x.cds.length)return null;const st=x.cds.map(c=>{const r=R.rows.find(y=>y.cd.code===c);return r?r.status:null;}).filter(Boolean);
  if(!st.length)return null;return st.includes('cov')?'cov':st.includes('part')?'part':st.every(s=>s==='na')?'na':'none';}
function pgStats(si,li){const c={cov:0,part:0,none:0,na:0,n:0};pgIdx().ind[si][li].forEach(g=>g.forEach(x=>{const s=pgIndStatus(x);if(s){c[s]++;c.n++;}}));return c;}
const pgCls=c=>!c||!c.n?'':c.cov===c.n?'pgc':c.cov+c.part>0?'pgp':'pgn';
const pgLvName=(si,li)=>{const L=PROG().subs[si].lv[li];return L.curr||pgIdx().lv[si][li].map(LVNAME).join(', ');};
// P-levels in the levels chosen (for downloads and the audit)
function pgInScope(levels){const out=[];PROG().subs.forEach((s,si)=>s.lv.forEach((L,li)=>{if(pgIdx().lv[si][li].some(l=>levels.includes(l)))out.push([si,li]);}));return out;}
const pgAuditLevels=()=>R?LEVELS.filter(l=>S.levels.includes(l)):[];

function vProg(){const P=PROG(),I=pgIdx();const sel=SK.pg||'';const [ssi,sli]=sel.split(':').map(Number);
  const bands=SUBJ.key==='maths'?[['Foundation–2',['F','1','2']],['Levels 3–6',['3','4','5','6']],['Levels 7–10A',['7','8','9','10','10A']]]:[['Foundation–2',['F','1','2']],['Levels 3–6',['3','4','5','6']],['Levels 7–10',['7','8','9','10']]];
  const LV=bands.flatMap(b=>b[1]);
  const head=`<tr><th class="wgtop" rowspan="2">Sub-element</th>${bands.map(([b,ls],k)=>`<th colspan="${ls.length}" class="wgk${k}">${b}</th>`).join('')}</tr><tr>${LV.map(l=>`<th class="wgl ${l===SK.level?'cur':''}">${esc(LVSHORT(l)==='Foundation'?'F':l)}</th>`).join('')}</tr>`;
  const rows=P.subs.map((s,si)=>`<tr><td class="wgn">${esc(s.n)}</td>${LV.map(l=>{const ps=s.lv.map((L,li)=>li).filter(li=>I.lv[si][li].includes(l));
      return `<td class="pgcell ${l===SK.level?'cur':''}">${ps.map(li=>{const c=R?pgStats(si,li):null;return `<button class="pgb ${pgCls(c)} ${sel===si+':'+li?'sel':''}" data-pg="${si}:${li}" title="${esc(s.n+' '+s.lv[li].p+' ('+pgLvName(si,li)+')')}${c&&c.n?': '+c.cov+' of '+c.n+' indicators covered in the audit':''}">${esc(s.lv[li].p)}</button>`;}).join('')}</td>`;}).join('')}</tr>`).join('');
  let det='';
  if(sel&&P.subs[ssi]&&P.subs[ssi].lv[sli]){const s=P.subs[ssi],L=s.lv[sli],c=R?pgStats(ssi,sli):null;
    const grp=L.g.map((g,gi)=>`<div class="pgg">${g.h?`<div class="sklv">${esc(g.h)}</div>`:''}<ul class="small">${g.i.map((t,ii)=>{const x=I.ind[ssi][sli][gi][ii];const st=pgIndStatus(x);
        return `<li>${esc(numStrip(t))}${/\(e\.g\./.test(t)?`<div class="skref">${esc(t.match(/\(e\.g\.[^)]*\)/)[0])}</div>`:''}<div class="pgcds">${x.cds.length?x.cds.map(cd=>{const r=R&&R.rows.find(y=>y.cd.code===cd);return `<button class="link skgo" data-skgo="${cd}" title="${esc((SUBJ.cdBy[cd]?SUBJ.cdBy[cd].description:'')+(r&&x.cds.length>1?' ('+STATUS[r.status]+')':''))}">${cd}</button>`;}).join(' · ')+(x.weak?' <span class="muted">(closest match)</span>':''):'<span class="muted">No content description matched</span>'}${st?' '+tag(st):''}</div></li>`;}).join('')}</ul></div>`).join('');
    const prev=sli>0?`<button class="btn sm ghost" data-pg="${ssi}:${sli-1}">‹ ${esc(s.lv[sli-1].p)}</button>`:'',next=sli<s.lv.length-1?`<button class="btn sm ghost" data-pg="${ssi}:${sli+1}">${esc(s.lv[sli+1].p)} ›</button>`:'';
    det=`<div class="card wgdet" id="pgdet"><div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><h3 style="margin:0">${esc(s.n)} · ${esc(L.p)}</h3><span class="small muted">${esc(pgLvName(ssi,sli))}</span><span style="margin-left:auto">${prev} ${next}</span></div>
      ${c&&c.n?`<p class="small">In the audit: <b>${c.cov}</b> of ${c.n} indicators have a covered content description${c.part?', '+c.part+' partly':''}${c.none?', '+c.none+' not evident':''}.</p>`:R?'<p class="small muted">None of these indicators maps to a content description in the audit.</p>':''}
      ${grp}<p class="small muted">Content descriptions are matched to indicators by level, strand and wording${SUBJ.key==='maths'?'':' and sub-strand'}: a guide, not VCAA's own mapping.</p></div>`;}
  const ls=skScopeLevels();
  return `<div class="card"><h3>${esc(pgName())}</h3>
    <p class="small muted">VCAA's ${esc(pgName())} (Victorian Curriculum 2.0): ${P.subs.length} sub-elements, each in progression levels (P1, P2…) aligned to curriculum levels. Choose a progression level to see its indicators and the content descriptions that teach them. Use the level before to check what should already be in place.${R?' Colours show the audit: <span class="pgb pgc">P</span> every indicator has a covered content description, <span class="pgb pgp">P</span> some, <span class="pgb pgn">P</span> none.':''}</p>
    <div class="wgwrap"><table class="wgt pgt">${head}${rows}</table></div>
    <div class="skdl small" style="margin-top:10px"><b>${esc(pgName())}</b> for ${esc(skScopeLabel())}${R?' with the audit status':''}: <button class="btn sm" id="pgXlsx">Excel</button> <button class="btn sm" id="pgDocx">Word</button> <button class="btn sm ghost" id="pgPrint">Print</button> <span class="muted">Change the levels with the Skills scope and sequence list above.</span></div>
    <p class="small muted">Source: ${esc(PROG().src)}.</p></div>${det}`;}

// ---------- coverage in the audit ----------
function pgCover(levels){const I=pgIdx();return PROG().subs.map((s,si)=>{const ps=s.lv.map((L,li)=>li).filter(li=>I.lv[si][li].some(l=>levels.includes(l)));
  const c={cov:0,part:0,none:0,na:0,n:0};const lv=ps.map(li=>{const x=pgStats(si,li);['cov','part','none','na','n'].forEach(k=>c[k]+=x[k]);return {li,p:s.lv[li].p,c:x};});
  return {si,n:s.n,ps:lv,c};}).filter(x=>x.ps.length&&x.c.n);}
function pgSummaryCard(){if(!R||!pgOn())return '';const ls=pgAuditLevels();const cv=pgCover(ls);if(!cv.length)return '';
  const tot={cov:0,part:0,none:0,na:0,n:0};cv.forEach(x=>['cov','part','none','na','n'].forEach(k=>tot[k]+=x.c[k]));
  return `<div class="card"><h2>${esc(pgName())} coverage</h2><p class="small muted">Progression levels aligned to ${esc(levelLabel())}. An indicator counts as covered when a content description it maps to is covered. <b>${tot.cov}</b> of ${tot.n} indicators covered${tot.part?', '+tot.part+' partly':''}${tot.none?', '+tot.none+' not evident':''}.</p>
    <table>${cv.map(x=>`<tr><td><b>${esc(x.n)}</b></td><td style="min-width:150px">${bar(x.c,x.c.n)}</td><td class="right small">${x.c.cov}/${x.c.n}</td><td>${x.ps.map(p=>`<button class="pgb ${pgCls(p.c)}" data-pggo="${x.si}:${p.li}" title="${p.c.n?p.c.cov+' of '+p.c.n+' indicators covered':'No indicators in the audit'}">${esc(p.p)}</button>`).join('')}</td></tr>`).join('')}</table>
    <div style="margin-top:8px" class="noprint"><button class="btn sm ghost" data-pggo="">Open the ${esc(pgName())}</button></div></div>`;}
function pgGo(v){S.tab='skills';SK.view='prog';if(v){SK.pg=v;const [si,li]=v.split(':').map(Number);const ls=pgIdx().lv[si][li];const a=pgAuditLevels().find(l=>ls.includes(l));SK.level=a||ls[0]||SK.level;}render();
  const d=document.getElementById(v?'pgdet':'tab-skills');if(d)d.scrollIntoView({block:'start'});}
function pgReportRows(){if(!R||!pgOn())return [];return pgCover(pgAuditLevels()).map(x=>[x.n,x.ps.map(p=>p.p).join(', '),x.c.cov,x.c.part,x.c.none,x.c.n,x.ps.filter(p=>p.c.n&&!p.c.cov&&!p.c.part).map(p=>p.p).join(', ')]);}
function pgReportHtml(){const rs=pgReportRows();if(!rs.length)return '';
  return `<h2>${esc(pgName())} coverage</h2><p>Progression levels aligned to ${esc(levelLabel())}. An indicator counts as covered when a content description it maps to is covered.</p><table><tr><th>Sub-element</th><th>Progression levels</th><th>Indicators covered</th><th>Partly</th><th>Not evident</th><th>No evidence at</th></tr>${rs.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${r[2]}/${r[5]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${esc(r[6])}</td></tr>`).join('')}</table>`;}
function pgReportDocx(h2){const rs=pgReportRows();if(!rs.length)return '';const w=[3600,2600,1700,1200,1400,3800];
  return h2(pgName()+' coverage')+para(run('Progression levels aligned to '+levelLabel()+'. An indicator counts as covered when a content description it maps to is covered.',{sz:18}))+
    table(w,rs.map(r=>tr([cell(para(run(r[0],{b:1,sz:18})),{w:w[0]}),cell(para(run(r[1],{sz:18})),{w:w[1]}),cell(para(run(r[2]+' / '+r[5],{b:1,sz:18,c:TXT.cov})),{w:w[2],fill:COL.cov}),cell(para(run(String(r[3]),{sz:18,c:TXT.part})),{w:w[3],fill:COL.part}),cell(para(run(String(r[4]),{sz:18,c:TXT.none})),{w:w[4],fill:COL.none}),cell(para(run(r[6]||'–',{sz:18})),{w:w[5]})])),['Sub-element','Progression levels','Indicators covered','Partly','Not evident','No evidence at']);}

// ---------- downloads: the progression for the chosen levels (with audit status after an audit) ----------
function pgRows(levels){const P=PROG(),I=pgIdx();const out=[];pgInScope(levels).forEach(([si,li])=>{const s=P.subs[si],L=s.lv[li];
  L.g.forEach((g,gi)=>g.i.forEach((t,ii)=>{const x=I.ind[si][li][gi][ii];out.push({si,li,sub:s.n,p:L.p,curr:pgLvName(si,li),h:g.h||'',t:numStrip(t).replace(/\s*\(e\.g\.[^)]*\)/,''),eg:(t.match(/\(e\.g\.[^)]*\)/)||[''])[0].replace(/^\(e\.g\.\s*|\)$/g,''),cds:x.cds,weak:x.weak,st:pgIndStatus(x)});}));});return out;}
const pgFile=()=>((SUBJ.key==='maths'?'Numeracy':'Literacy')+'-progression_'+skScopeLabel()).replace(/[–—]/g,'-').replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-');
async function buildProgXlsx(levels){levels=levels||skScopeLevels();const rows=pgRows(levels);const withSt=!!R;
  const head=['Sub-element','Progression level','Curriculum levels','Heading','Indicator','Examples','Content descriptions'].concat(withSt?['Audit status','Covered by']:[]).concat(['When we teach it','Notes']);
  const widths=[24,10,16,26,60,34,26].concat(withSt?[16,26]:[]).concat([18,30]);
  const col=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
  const stS={cov:4,part:5,none:6,na:7};
  const c=(r,i,t,s)=>`<c r="${col(i)}${r}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${xe(t)}</t></is></c>`;
  const xr=[`<row r="1" ht="24" customHeight="1">${head.map((h,i)=>c(1,i,h,1)).join('')}</row>`];let r=1;
  rows.forEach(x=>{r++;const cov=withSt&&R?x.cds.filter(cd=>{const y=R.rows.find(z=>z.cd.code===cd);return y&&y.status==='cov';}).join(', '):'';
    const v=[x.sub,x.p,x.curr,x.h,x.t,x.eg,x.cds.join(', ')+(x.weak?' (closest match)':'')].concat(withSt?[x.st?STATUS[x.st]:x.cds.length?'Content descriptions at other levels':'No content description matched',cov]:[]).concat(['','']);
    xr.push(`<row r="${r}">${v.map((t,i)=>c(r,i,t,withSt&&i===7&&x.st?stS[x.st]:i<2?3:2)).join('')}</row>`);});
  const L=col(head.length-1);const nm=pgName();
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${xr.join('')}</sheetData><autoFilter ref="A1:${L}${Math.max(r,2)}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  const fill=h=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${h}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf=(font,fillId)=>`<xf numFmtId="0" fontId="${font}" fillId="${fillId}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`;
  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="10"/><name val="Calibri"/></font></fonts><fills count="8"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill(bcol('main'))}${fill('EAF3FA')}${fill(COL.cov)}${fill(COL.part)}${fill(COL.none)}${fill(COL.na)}</fills><borders count="2"><border/><border><left style="thin"><color rgb="FFD9E1EC"/></left><right style="thin"><color rgb="FFD9E1EC"/></right><top style="thin"><color rgb="FFD9E1EC"/></top><bottom style="thin"><color rgb="FFD9E1EC"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(1,2)}${xf(0,0)}${xf(2,3)}${xf(2,4)}${xf(2,5)}${xf(2,6)}${xf(2,7)}</cellXfs></styleSheet>`;
  const zip=new JSZip();
  zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
  zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  zip.file('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nm}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${nm}'!$A$1:$${L}$${Math.max(r,2)}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${nm}'!$1:$1</definedName></definedNames></workbook>`);
  zip.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  zip.file('xl/styles.xml',styles);zip.file('xl/worksheets/sheet1.xml',sheet);
  return zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6},mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}
function pgGroups(levels){const rows=pgRows(levels);const by=[];rows.forEach(x=>{let s=by.find(b=>b.si===x.si);if(!s)by.push(s={si:x.si,n:x.sub,ps:[]});let p=s.ps.find(q=>q.li===x.li);if(!p)s.ps.push(p={li:x.li,p:x.p,curr:x.curr,rows:[]});p.rows.push(x);});return by;}
async function buildProgDocx(){const NV=bcol('main'),CR=bcol('accent');const date=new Date().toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'});let body='';
  body+=para(run(pgName(),{b:1,sz:36,c:NV}),{after:40});
  body+=para(run([schoolName(),skScopeLabel(),'Victorian Curriculum 2.0',date].filter(Boolean).join('  ·  '),{sz:18,c:'5D5A70'}),{after:80});
  body+=para(run('Each sub-element in progression levels aligned to the curriculum levels, with the content descriptions each indicator maps to'+(R?' and its status in the audit (covered when a content description it maps to is covered)':'')+'. Use the level before to check what should already be in place. Source: '+PROG().src+'. Content descriptions are matched by level, strand and wording: a guide, not VCAA’s own mapping.',{sz:17,c:'5D5A70'}),{after:120});
  pgGroups(skScopeLevels()).forEach(s=>{body+=para(run(s.n,{b:1,sz:28,c:NV}),{before:200,after:60,keep:1});
    s.ps.forEach(p=>{body+=para(run(p.p,{b:1,sz:22,c:CR})+run('  '+p.curr,{sz:18,c:'5D5A70'}),{before:100,after:40,keep:1});let h='';
      p.rows.forEach(x=>{if(x.h&&x.h!==h){body+=para(run(x.h,{b:1,sz:18,c:NV}),{before:40,after:20,keep:1});h=x.h;}
        body+=para(run('•  '+x.t,{sz:18})+(x.eg?run(' (e.g. '+x.eg+')',{sz:16,c:'5D5A70'}):'')+(x.cds.length?run('   '+x.cds.join(', ')+(x.weak?' (closest match)':''),{sz:15,c:'5D5A70'}):'')+(x.st?run('   '+STATUS[x.st],{b:1,sz:15,c:TXT[x.st]}):''),{after:20});});});});
  body+=para(run(PROG().src+'. © VCAA, licensed CC BY-NC.',{sz:15,c:'5D5A70',i:1}),{before:200});
  return packDocx(body,false);}
function progHtml(){let out='';pgGroups(skScopeLevels()).forEach(s=>{out+=`<h2>${esc(s.n)}</h2>`+s.ps.map(p=>{let h='';return `<div class="vg"><p><b>${esc(p.p)}</b> <span class="mu">${esc(p.curr)}</span></p><ul>${p.rows.map(x=>{const hh=x.h&&x.h!==h?(h=x.h,`</ul><p class="mu"><b>${esc(x.h)}</b></p><ul>`):'';return hh+`<li>${esc(x.t)}${x.eg?` <span class="mu">(e.g. ${esc(x.eg)})</span>`:''} <span class="mu">${esc(x.cds.join(', '))}</span>${x.st?' '+tag(x.st):''}</li>`;}).join('')}</ul></div>`;}).join('');});
  const date=new Date().toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'});
  return `<div class="pr"><h1>${esc(pgName())}</h1><div>${esc([schoolName(),skScopeLabel(),'Victorian Curriculum 2.0',date].filter(Boolean).join(' · '))}</div>${out}<p style="font-size:10px;color:#5d5a70">${esc(PROG().src)}. © VCAA, licensed CC BY-NC.</p></div>`;}
function pgBind(){
  $$('[data-pg]').forEach(b=>b.onclick=e=>{e.stopPropagation();SK.view='prog';SK.pg=b.dataset.pg;render();const d=document.getElementById('pgdet');if(d)d.scrollIntoView({block:'start',behavior:'smooth'});});
  $$('[data-pggo]').forEach(b=>b.onclick=()=>pgGo(b.dataset.pggo));
  const runDl=(fn,ext)=>async()=>{try{await deliver(await fn(),pgFile()+ext);}catch(err){console.error(err);toast('Couldn’t build the file.');}};
  if($('#pgXlsx'))$('#pgXlsx').onclick=runDl(()=>buildProgXlsx(),'.xlsx');
  if($('#pgDocx'))$('#pgDocx').onclick=runDl(buildProgDocx,'.docx');
  if($('#pgPrint'))$('#pgPrint').onclick=()=>{$('#printArea').innerHTML=progHtml();window.print();};
  if($('#skPg'))$('#skPg').onclick=()=>{SK.view=SK.view==='prog'?'cards':'prog';render();};
}
