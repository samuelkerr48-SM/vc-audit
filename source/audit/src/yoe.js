// Year overview builder: the document reader and unit finder from the Curriculum Area Map Creator (engine.js), kept in its own scope.
window.YOE=(function(){
const LVNAME=l=>l==='F'?'Foundation':'Level '+l;
function lvKey(x){x=String(x).toUpperCase().replace(/^0+(?=\d)/,'');return x==='FOUNDATION'||x==='PREP'||x==='F'||x==='0'?'F':x;}
const LV_RE=/\b(?:Level|Lvl|Year|Yr|Grade|Gr|L|Y)\s?-?\s?(10A|10|0?[1-9])(?![\d])|\b(Foundation|Prep)\b/i;
function levelIn(t){const m=String(t||'').match(LV_RE);if(!m)return null;return lvKey(m[1]||m[2]);}
const codeLevel=c=>{const cd=SUBJ.cdBy[c];return cd?String(cd.level):null;};
function fixCodes(text){return String(text).replace(/VC(?=[ME](?:F|10A|\d{1,2})[A-Z]{1,3}\d{2})/g,'VC2');}
// codes, including codes typed together without a space (VC2M3N01VC2M3N02)
function codesIn(text){text=fixCodes(text);const out=[];for(const m of String(text).matchAll(/VC2[ME](?:F|10A|\d{1,2})[A-Z]{1,3}\d{2}/g))if(SUBJ.cdBy[m[0]]&&!out.includes(m[0]))out.push(m[0]);return out;}
const CAM_CODE=/VC2[A-Z]{1,4}(?:F|10A|\d{1,2})[A-Z]{1,3}\d{2}/g;

// ---------- reading files into blocks ----------
// A block is a grid (a table or a worksheet: rows of {c, t}) or text (lines, some marked as headings).
const W_NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const kids=(n,name)=>{const out=[];for(let c=n.firstChild;c;c=c.nextSibling)if(c.nodeType===1&&(!name||c.localName===name))out.push(c);return out;};
const desc=(n,name)=>[...n.getElementsByTagNameNS?n.getElementsByTagNameNS(W_NS,name):[]];
function wText(p){let t='';const walk=n=>{for(let c=n.firstChild;c;c=c.nextSibling){if(c.nodeType!==1)continue;
  if(c.localName==='t')t+=c.textContent;else if(c.localName==='tab')t+=' ';else if(c.localName==='br'||c.localName==='cr')t+='\n';
  else if(c.localName==='delText'||c.localName==='instrText')continue;else walk(c);}};walk(p);return t;}
function wStyle(p){const pr=kids(p,'pPr')[0];if(!pr)return '';const st=kids(pr,'pStyle')[0];return st?(st.getAttributeNS(W_NS,'val')||st.getAttribute('w:val')||''):'';}
async function readDocx(buf){
  const zip=await JSZip.loadAsync(buf);const f=zip.file('word/document.xml');if(!f)throw new Error('This Word file has no document body.');
  const xml=new DOMParser().parseFromString(await f.async('string'),'application/xml');
  const body=xml.getElementsByTagNameNS(W_NS,'body')[0];const blocks=[];let lines=[];let tn=0;
  const flush=()=>{if(lines.length){blocks.push({type:'text',lines});lines=[];}};
  const cellText=tc=>desc(tc,'p').map(wText).map(s=>s.trim()).filter(Boolean).join('\n');
  const grid=tbl=>{const rows=[];let lastHead='';
    kids(tbl,'tr').forEach(tr=>{let g=0;const pr=kids(tr,'trPr')[0];if(pr){const gb=kids(pr,'gridBefore')[0];if(gb)g=+(gb.getAttributeNS(W_NS,'val')||0);}
      const tcs=[];const coll=n=>kids(n).forEach(c=>{if(c.localName==='tc')tcs.push(c);else if(c.localName==='sdt'||c.localName==='sdtContent'||c.localName==='customXml')coll(c);});coll(tr);
      const row=[];tcs.forEach(tc=>{const p=kids(tc,'tcPr')[0];let span=1,vm=null;
        if(p){const gs=kids(p,'gridSpan')[0];if(gs)span=+(gs.getAttributeNS(W_NS,'val')||1);const v=kids(p,'vMerge')[0];if(v)vm=v.getAttributeNS(W_NS,'val')||'continue';}
        // nested tables are read as text of the cell
        const t=vm==='continue'?'':cellText(tc);if(t)row.push({c:g,t,span});g+=span;});
      rows.push(row);});
    return rows;};
  const walk=node=>kids(node).forEach(ch=>{
    if(ch.localName==='p'){const t=wText(ch).replace(/\s+/g,' ').trim();if(!t)return;const st=wStyle(ch);
      const h=/^(Title)$/i.test(st)?1:(/^Heading\s?(\d)$/i.exec(st)||[])[1];lines.push({t,h:h?+h:0});}
    else if(ch.localName==='tbl'){flush();tn++;blocks.push({type:'grid',name:'Table '+tn,rows:grid(ch)});}
    else if(ch.localName==='sdt'||ch.localName==='sdtContent'||ch.localName==='customXml')walk(ch);});
  walk(body);flush();return blocks;
}
function colIdx(ref){const m=/^([A-Z]+)/.exec(ref||'');if(!m)return -1;let n=0;for(const ch of m[1])n=n*26+ch.charCodeAt(0)-64;return n-1;}
function colName(i){let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;}
async function readXlsx(buf){
  const zip=await JSZip.loadAsync(buf);
  const xml=async n=>{const f=zip.file(n);return f?new DOMParser().parseFromString(await f.async('string'),'application/xml'):null;};
  const tx=el=>[...el.getElementsByTagName('t')].map(t=>t.textContent).join('');
  const ss=await xml('xl/sharedStrings.xml');const strings=ss?[...ss.getElementsByTagName('si')].map(tx):[];
  const wb=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');const target={};
  if(rels)[...rels.getElementsByTagName('Relationship')].forEach(r=>{target[r.getAttribute('Id')]=r.getAttribute('Target');});
  const sheets=wb?[...wb.getElementsByTagName('sheet')].map(sh=>{const id=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
    let t=target[id]||'';t=t.replace(/^\/?(xl\/)?/,'xl/');return {name:sh.getAttribute('name'),path:t,hidden:/hidden/.test(sh.getAttribute('state')||'')};}):[];
  const blocks=[];
  for(const sh of sheets){if(sh.hidden)continue;const doc=await xml(sh.path);if(!doc)continue;const rows=[];
    [...doc.getElementsByTagName('row')].forEach(r=>{const ri=(+r.getAttribute('r')||rows.length+1)-1;const row=[];
      [...r.getElementsByTagName('c')].forEach((c,k)=>{const t=c.getAttribute('t'),v=c.getElementsByTagName('v')[0];let s='';
        if(t==='s')s=v?strings[+v.textContent]||'':'';else if(t==='inlineStr'){const is=c.getElementsByTagName('is')[0];s=is?tx(is):'';}else if(t==='b'||t==='e')s='';else s=v?v.textContent:'';
        s=String(s).replace(/\r/g,'').trim();if(/^\d+\.0+$/.test(s))s=s.replace(/\.0+$/,'');
        if(s)row.push({c:c.getAttribute('r')?colIdx(c.getAttribute('r')):k,t:s,span:1});});
      rows[ri]=row;});
    for(let i=0;i<rows.length;i++)if(!rows[i])rows[i]=[];
    // merged cells: note the span so a unit across weeks is one unit
    [...doc.getElementsByTagName('mergeCell')].forEach(m=>{const [a,b]=(m.getAttribute('ref')||'').split(':');if(!b)return;
      const r0=+a.replace(/[A-Z]+/,'')-1,c0=colIdx(a),c1=colIdx(b);const cell=(rows[r0]||[]).find(x=>x.c===c0);if(cell)cell.span=c1-c0+1;});
    if(rows.some(r=>r.length))blocks.push({type:'grid',name:sh.name,rows});}
  return blocks;
}
async function readPptx(buf){
  const zip=await JSZip.loadAsync(buf);
  const names=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]);
  const lines=[];const dec=t=>t.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");
  for(const n of names){const x=await zip.file(n).async('string');
    const paras=x.split(/<\/a:p>/).map(p=>(p.match(/<a:t>([^<]*)<\/a:t>/g)||[]).map(t=>t.replace(/<\/?a:t>/g,'')).join('')).map(dec).filter(t=>t.trim());
    paras.forEach((t,i)=>lines.push({t:t.trim(),h:i===0?2:0}));}
  return [{type:'text',lines}];
}
async function readPdf(buf){
  const lib=await initPdf();const doc=await lib.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise;const lines=[];
  for(let p=1;p<=doc.numPages;p++){const page=await doc.getPage(p);const tc=await page.getTextContent();let last=null,cur='',big=0;
    const push=()=>{const t=cur.replace(/\s+/g,' ').trim();if(t)lines.push({t,h:big>=14&&t.length<90?2:0});cur='';big=0;};
    tc.items.forEach(it=>{const y=Math.round(it.transform[5]);if(last!==null&&Math.abs(y-last)>3)push();
      cur+=(cur&&!/\s$/.test(cur)&&!/^\s/.test(it.str)?' ':'')+it.str;big=Math.max(big,Math.abs(it.transform[0]));last=y;if(it.hasEOL){push();last=null;}});push();}
  return [{type:'text',lines}];
}
function readText(str){return [{type:'text',lines:str.replace(/\r/g,'').split('\n').map(t=>t.trim()).filter(Boolean).map(t=>({t,h:0}))}];}
function readCsv(text){const rows=[];text.replace(/\r/g,'').split('\n').forEach(line=>{const cells=[];let cur='',q=false;
  for(let i=0;i<line.length;i++){const ch=line[i];if(q){if(ch==='"'&&line[i+1]==='"'){cur+='"';i++;}else if(ch==='"')q=false;else cur+=ch;}else if(ch==='"')q=true;else if(ch===','){cells.push(cur);cur='';}else cur+=ch;}
  cells.push(cur);rows.push(cells.map((t,c)=>({c,t:t.trim(),span:1})).filter(x=>x.t));});return [{type:'grid',name:'CSV',rows}];}
async function readAny(name,buf){
  const ext=(name.split('.').pop()||'').toLowerCase();
  if(ext==='docx'||ext==='docm'||ext==='dotx')return {kind:'Word',blocks:await readDocx(buf)};
  if(ext==='xlsx'||ext==='xlsm')return {kind:'Excel',blocks:await readXlsx(buf)};
  if(ext==='pptx')return {kind:'PowerPoint',blocks:await readPptx(buf)};
  if(ext==='pdf')return {kind:'PDF',blocks:await readPdf(buf)};
  if(ext==='csv')return {kind:'CSV',blocks:readCsv(new TextDecoder().decode(buf))};
  if(ext==='txt'||ext==='md')return {kind:'Text',blocks:readText(new TextDecoder().decode(buf))};
  if(ext==='doc')throw new Error('Older .doc files can’t be read. Open it in Word and use File › Save As › Word Document (.docx).');
  if(ext==='xls')throw new Error('Older .xls files can’t be read. Open it in Excel and use File › Save As › Excel Workbook (.xlsx).');
  throw new Error('Unsupported file type (.'+ext+'). Use Word, Excel, PowerPoint, PDF or text.');
}

// ---------- finding the units ----------
const UNIT_HDR=/^(teaching and learning units?|unit(s)?( (title|name|of work|focus))?|topics?|titles?|focus|learning focus|(learning )?sequences?|themes?|big ideas?|inquir(y|ies)|text study|area of study|concepts?|content( focus)?|strand focus|sub-?strand)\b/i;
const TIME_CELL=/^(w(ee)?ks?\.?\s*\d{1,2}(\s*[-–]\s*\d{1,2})?|\d{1,2}|term\s*[1-4]|t[1-4]|semester\s*[12]|sem\s*[12])$/i;
const TIME_HDR=/^(term|semester|sem|weeks?|wk|when|timing|time|duration|length|date)s?\b/i;
const LEVEL_HDR=/^(year|level|grade|yr|class)( levels?)?\b/i;
const CODE_HDR=/(content descriptions?|codes?|vc2|curriculum( links?| focus)?|descriptors?|achievement standard)/i;
const EVENT=/\b(camp|naplan|excursion|incursion|holidays?|carnival|swimming|sports? day|athletics|pupil[- ]free|curriculum day|public holiday|reports?( due| writing)?|parent[- ]teacher|interviews|transition|graduation|book week|concert|school event|calendar|pyjama day|breakfast|revision|consolidation)\b|beginning[- ]of[- ]year assessment|^assessment( week)?$/i;
const NOT_UNIT=/^(n\/?a|tbc|tba|-+|–|—|\?|x|y|yes|no|nil|none|holidays?|break|revision|consolidation|review)$/i;
function rowText(r){return r.map(x=>x.t).join(' | ');}
function semOf(t){t=String(t||'');let m=t.match(/\bsem(?:ester)?\s*([12])\b/i);if(m)return {sem:+m[1]};
  m=t.match(/\b(?:term|t)\s*([1-4])\b/i);if(m)return {term:+m[1],sem:+m[1]<=2?1:2};return null;}
// first line of a cell, trimmed to a unit-name length
function unitName(t){let s=String(t).split('\n').map(x=>x.trim()).filter(Boolean)[0]||'';s=s.replace(/\s*\|\s*/g,' ').replace(/\s+/g,' ').replace(CAM_CODE,'').replace(/[\s,;:–-]+$/,'').trim();
  if(s.length>90){const cut=s.slice(0,90);s=cut.slice(0,Math.max(cut.lastIndexOf(' '),40))+'…';}return s;}
function isTimeLabel(t){return TIME_CELL.test(String(t).trim())||/^(term|semester)\s*[1-4]\b/i.test(String(t).trim());}

// Decide how a grid holds its units, and read them out.
// rows:  a header row names the columns, and each row below is a unit (or a unit continues over several rows)
// cells: the header row is a run of weeks or terms, and each filled cell below is a unit (a curriculum area plan)
function gridLayout(rows){
  const filled=rows.map((r,i)=>({i,r})).filter(x=>x.r.length);if(!filled.length)return null;
  let best=null;
  for(const {i,r} of filled.slice(0,8)){
    const time=r.filter(x=>isTimeLabel(x.t));
    if(time.length>=3)return {mode:'cells',head:i,firstTime:Math.min(...time.map(x=>x.c))};
    // levels across the top (Foundation | Year 1 | Year 2 …), terms or weeks down the side
    const lvs=r.filter(x=>x.t.length<30&&levelIn(x.t)&&!UNIT_HDR.test(x.t));
    if(lvs.length>=2&&new Set(lvs.map(x=>levelIn(x.t))).size>=2)return {mode:'cells',head:i,firstTime:Math.min(...lvs.map(x=>x.c))};
    const uc=r.find(x=>UNIT_HDR.test(x.t)&&x.t.length<40);
    if(uc&&r.length>=2&&!best)best={mode:'rows',head:i,unitCol:uc.c,cols:r};
  }
  if(best)return best;
  // no header to go by: the column with the most unit-like cells (short text, not codes, not numbers)
  const cnt={};filled.forEach(({r})=>r.forEach(x=>{const t=x.t.trim();if(t.length>=3&&t.length<=80&&!/^\d+([.,]\d+)?$/.test(t)&&!(t.match(CAM_CODE)||[]).length&&!isTimeLabel(t))cnt[x.c]=(cnt[x.c]||0)+1;}));
  const col=Object.entries(cnt).sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];
  if(!col||col[1]<2)return null;
  return {mode:'rows',head:-1,unitCol:+col[0],cols:[]};
}
function unitsFromGrid(block,ctx){
  const rows=block.rows;const L=gridLayout(rows);if(!L)return [];
  const out=[];let level=levelIn(block.name)||ctx.level||null,when=semOf(block.name);
  const push=(name,text,lv,w,where)=>{name=unitName(name);if(!name||NOT_UNIT.test(name)||name.length<3)return null;
    const u={name,text:[text],level:lv,sem:w?w.sem:null,term:w?w.term:null,where,event:EVENT.test(name)};out.push(u);return u;};
  const labelOf=r=>r.filter(x=>x.c<L.firstTime).map(x=>x.t).join(' ');
  const bandRows=L.mode==='cells'?rows.map((r,i)=>i).filter(i=>i>L.head&&rows[i].some(x=>x.c<L.firstTime&&/^units?( titles?| names?)?$/i.test(x.t.trim()))):[];
  if(bandRows.length){
    // A plan in bands: a "Unit" row names the units across the weeks, and the rows under it (a level's lesson plans,
    // its content descriptors, assessment) fill in each unit, column by column, until the next "Unit" row or a gap.
    // A row's level comes from its label ("Year 1 Victorian Lesson Plans"); an unlabelled row keeps the one above.
    bandRows.forEach((ur,b)=>{
      const lab=labelOf(rows[ur]);const lv0=levelIn(lab);if(lv0)level=lv0;const w0=semOf(lab);if(w0)when=w0;
      const cells=rows[ur].filter(x=>x.c>=L.firstTime).sort((a,b)=>a.c-b.c);
      const units=cells.map((x,k)=>({x,from:x.c,to:Math.max(x.c+x.span-1,(cells[k+1]?cells[k+1].c:1e4)-1),by:{}}));
      let sub=null,gap=0;const end=b+1<bandRows.length?bandRows[b+1]:rows.length;
      for(let i=ur+1;i<end;i++){const r=rows[i];if(!r.length){if(++gap>=2)break;continue;}gap=0;
        const l=labelOf(r);if(l){const lv=levelIn(l);if(lv)sub=lv;const w=semOf(l);if(w)when=w;}
        r.filter(x=>x.c>=L.firstTime).forEach(x=>{const u=units.find(u=>x.c>=u.from&&x.c<=u.to);if(!u)return;
          const k=sub||level||'?';(u.by[k]=u.by[k]||[]).push((l?l.replace(/\s+/g,' ')+': ':'')+x.t);});}
      units.forEach(u=>{const name=unitName(u.x.t);if(!name||NOT_UNIT.test(name))return;
        const lvs=Object.keys(u.by);const codes=lvs.flatMap(k=>codesIn(u.by[k].join(' ')));
        const ev=EVENT.test(name)&&!codes.length;
        (lvs.length?lvs:[level||'?']).forEach(k=>{
          // codes for another level in this level's row are noted, not counted here
          const own=k==='?'?null:k;const txt=u.by[k]||[];const stray=codesIn(txt.join(' ')).filter(c=>own&&codeLevel(c)!==own);
          out.push({name,text:['Unit: '+u.x.t,...txt],level:own,sem:when?when.sem:null,term:when?when.term:null,where:block.name+' › '+unitName(lab||'Unit'),event:ev,stray});});});
    });
    return out;
  }
  if(L.mode==='cells'){
    // columns before the first week/term column label the row: the level, the semester or term
    const header=rows[L.head];const colHead={};header.forEach(x=>{colHead[x.c]=x.t;});
    let cur=null;
    for(let i=L.head+1;i<rows.length;i++){const r=rows[i];if(!r.length)continue;
      const lab=r.filter(x=>x.c<L.firstTime).map(x=>x.t).join(' ');
      if(lab){const lv=levelIn(lab);if(lv)level=lv;const w=semOf(lab);if(w)when=w;}
      // a header row repeated below (Week | 1 | 2 …)
      if(r.filter(x=>x.c>=L.firstTime&&isTimeLabel(x.t)).length>=3)continue;
      cur=null;
      r.filter(x=>x.c>=L.firstTime).forEach(x=>{
        const ch=colHead[x.c]||'';const w=semOf(ch)||when;const lvc=ch.length<30?levelIn(ch):null;
        const prev=out[out.length-1];
        // the same text again in the next column (copied across, not merged): one unit
        if(prev&&prev._row===i&&prev._raw===x.t){prev._span+=x.span;return;}
        // the same unit carried on from the row above (weeks down the side): one unit
        const up=out.find(o=>o._col===x.c&&o._row===i-1&&o._raw===x.t);if(up){up._row=i;return;}
        const u=push(x.t,x.t,lvc||level,w,block.name+(lab?' › '+unitName(lab):''));if(u){u._row=i;u._raw=x.t;u._span=x.span;u._col=x.c;}});
    }
  }else{
    const H={};(L.cols||[]).forEach(x=>{H[x.c]=x.t;});
    const timeCol=(L.cols||[]).find(x=>TIME_HDR.test(x.t)&&x.c!==L.unitCol),lvCol=(L.cols||[]).find(x=>LEVEL_HDR.test(x.t)&&x.c!==L.unitCol);
    let cur=null;
    for(let i=L.head+1;i<rows.length;i++){const r=rows[i];if(!r.length)continue;
      const all=rowText(r);
      // a row that is only a label: "Term 2", "Level 4", "Semester 1"
      if(r.length===1&&r[0].t.length<50){const lv=levelIn(r[0].t),w=semOf(r[0].t);if(lv||w){if(lv)level=lv;if(w)when=w;cur=null;continue;}}
      // a header row repeated below
      if(r.some(x=>x.c===L.unitCol&&UNIT_HDR.test(x.t)&&x.t.length<40)){cur=null;continue;}
      const nameCell=r.find(x=>x.c===L.unitCol);
      const lv=lvCol?levelIn((r.find(x=>x.c===lvCol.c)||{}).t):null;const w=timeCol?semOf((r.find(x=>x.c===timeCol.c)||{}).t||''):null;
      // the evidence: each cell with its column heading, so "Content descriptions: VC2M3N01" keeps its meaning
      const text=r.map(x=>(H[x.c]&&x.c!==L.unitCol&&!TIME_HDR.test(H[x.c])?H[x.c]+': ':'')+x.t).join(' | ');
      if(!nameCell){if(cur)cur.text.push(text);continue;}
      const rl=levelIn(r.filter(x=>x.c<L.unitCol).map(x=>x.t).join(' '));
      const rw=semOf(r.filter(x=>x.c<L.unitCol).map(x=>x.t).join(' '));
      if(rl)level=rl;if(rw)when=rw;
      // the same unit over several rows (a row per week): one unit
      const prev=out[out.length-1];
      if(prev&&cur===prev&&unitName(nameCell.t)===prev.name&&(lv||level)===prev.level){prev.text.push(text);continue;}
      cur=push(nameCell.t,text,lv||level,w||when,block.name);if(!cur)continue;
    }
  }
  out.forEach(u=>{delete u._raw;});
  return out;
}
// Sections under headings in a text block: "Unit 3: Fractions", "Term 2 Weeks 1–4: …", or Word headings
const SECTION=/^(unit|topic|sequence|teaching and learning unit|module)\s*[\d.]+\b|^(term\s*[1-4]\s*[,:–-]?\s*)?w(ee)?ks?\s*\d{1,2}\s*[-–]\s*\d{1,2}\b|^term\s*[1-4]\s*[:–-]/i;
function unitsFromText(block,ctx){
  const lines=block.lines;const heads=lines.map((l,i)=>({i,l})).filter(({l})=>(l.h>=1&&l.h<=3&&l.t.length<100)||(SECTION.test(l.t)&&l.t.length<100));
  const out=[];let level=ctx.level||null,when=null;
  heads.forEach((h,k)=>{const end=k+1<heads.length?heads[k+1].i:lines.length;const body=lines.slice(h.i+1,end).map(l=>l.t);
    const lv=levelIn(h.l.t);if(lv)level=lv;const w=semOf(h.l.t);if(w)when=w;
    if(!body.length&&!SECTION.test(h.l.t))return;   // a heading with nothing under it is a label, not a unit
    out.push({name:unitName(h.l.t.replace(/^(unit|topic|sequence|module)\s*([\d.]+)\s*[:.–-]?\s*/i,(m,a,b)=>'Unit '+b+': ').replace(/:\s*$/,'')),text:[h.l.t,...body],level,sem:when?when.sem:null,term:when?when.term:null,where:'heading',event:false});});
  return out;
}
// What kind of document is this? An overview (many short units) or a unit plan (one unit, lots of detail)?
const OVERVIEW_NAME=/overview|scope( and|\s*&)?\s*sequence|\bs\s*&\s*s\b|curriculum area plan|\bCAP\b|year(ly)? plan|annual plan|term plan|whole[- ]school|program(me)?\b|planner/i;
const UNITPLAN_NAME=/unit plan|teaching and learning unit|\bTLU\b|lesson|sequence of lessons|work ?sample|assessment task/i;
function titleOf(blocks,file){const t=blocks.flatMap(b=>b.type==='text'?b.lines:[]).find(l=>l.h&&l.t.length>3&&l.t.length<100);
  return t?t.t:file.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').replace(/^\d+[-_ ]*[a-f0-9]{6,}[-_ ]*/i,'');}
function findUnits(doc){
  const lvFile=levelIn(doc.name.replace(/[_.]+/g,' '));
  const ctx={level:lvFile};
  let units=[];doc.blocks.forEach(b=>{const u=b.type==='grid'?unitsFromGrid(b,ctx):unitsFromText(b,ctx);units.push(...u);});
  const words=s=>s.join(' ').split(/\s+/).filter(Boolean).length;
  const allWords=doc.blocks.reduce((n,b)=>n+(b.type==='grid'?b.rows.reduce((k,r)=>k+words(r.map(x=>x.t)),0):words(b.lines.map(l=>l.t))),0);
  units.forEach(u=>{if(u.event&&codesIn(u.text.join(' ')).length)u.event=false;});
  // things worth telling the teacher: codes typed without the 2, codes in another level's row
  const notes=[];const all=units.flatMap(u=>u.text).join(' ');
  const typos=[...new Set((all.match(/\bVC[ME](?:F|10A|\d{1,2})[A-Z]{1,3}\d{2}\b/g)||[]))];
  if(typos.length)notes.push(typos.join(', ')+(typos.length>1?' were':' was')+' read as '+typos.map(t=>t.replace(/^VC/,'VC2')).join(', ')+'.');
  const stray=units.filter(u=>u.stray&&u.stray.length);
  if(stray.length)notes.push(stray.map(u=>u.stray.join(', ')+' in '+LVNAME(u.level)+' “'+u.name+'”').join('; ')+': '+(stray.reduce((n,u)=>n+u.stray.length,0)>1?'these codes are':'this code is')+' for another level, so '+(stray.reduce((n,u)=>n+u.stray.length,0)>1?'they aren’t':'it isn’t')+' ticked there.');
  const real=units.filter(u=>!u.event);
  const avg=real.length?real.reduce((n,u)=>n+words(u.text),0)/real.length:0;
  let mode;
  if(OVERVIEW_NAME.test(doc.name)&&real.length>=2)mode='split';
  else if(UNITPLAN_NAME.test(doc.name)&&!OVERVIEW_NAME.test(doc.name))mode='whole';
  else mode=real.length>=3&&avg<120?'split':real.length>=2&&avg<60?'split':'whole';
  const whole={name:unitName(titleOf(doc.blocks,doc.name)),text:doc.blocks.flatMap(b=>b.type==='grid'?b.rows.map(rowText):b.lines.map(l=>l.t)),level:lvFile,sem:null,term:null,where:'whole file',event:false};
  const w=semOf(doc.name);if(w){whole.sem=w.sem;whole.term=w.term;}
  return {mode,split:units,whole,words:allWords,notes};
}

return {readAny,findUnits,unitsFromGrid,unitsFromText,levelIn,lvKey,semOf,codesIn,fixCodes,isTimeLabel,unitName,EVENT};
})();
