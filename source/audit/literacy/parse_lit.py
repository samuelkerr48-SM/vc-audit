import docx,json,re
from docx.oxml.ns import qn
d=docx.Document('lit.docx')
M='{http://schemas.openxmlformats.org/officeDocument/2006/math}'
def ptext(p):
    out=''
    for el in p._p.iter():
        if el.tag==qn('w:t'): out+=el.text or ''
        elif el.tag==qn('w:tab'): out+=' '
        elif el.tag==M+'f':  # fraction: num/den
            num=''.join(t.text or '' for t in el.find(M+'num').iter(M+'t')); den=''.join(t.text or '' for t in el.find(M+'den').iter(M+'t'))
            out+=(' ' if out and out[-1].isdigit() else '')+f'{num}/{den}'
        elif el.tag==M+'t':
            # skip if inside a fraction already handled
            anc=el.getparent(); skip=False
            while anc is not None:
                if anc.tag==M+'f': skip=True;break
                anc=anc.getparent()
            if not skip: out+=el.text or ''
    return re.sub(r'\s+',' ',out).strip()
def isbullet(p):
    pPr=p._p.pPr
    return pPr is not None and pPr.numPr is not None or (p.style is not None and 'List' in p.style.name)
SUBS=[]
for t in d.tables[4:]:
    name=re.sub(r'^\d*[A-Z]+(?=[A-Z][a-z])','',t.rows[0].cells[0].text.strip())  # "2BAdditive strategies"
    levels=[]
    for r in t.rows[2:]:
        lab=[ptext(p) for p in r.cells[0].paragraphs if ptext(p)]
        if not lab or not re.match(r'P\d+',lab[0]):continue
        P=lab[0];curr=' '.join(lab[1:])
        groups=[];cur=None
        for p in r.cells[1].paragraphs:
            tx=ptext(p)
            if not tx:continue
            if tx[0].islower() or tx[0].isdigit() or len(tx)>80 or 'e.g.' in tx:
                if cur is None: cur={'h':'','i':[]};groups.append(cur)
                cur['i'].append(tx)
            else:
                cur={'h':tx,'i':[]};groups.append(cur)
        levels.append({'p':P,'curr':curr,'g':groups})
    if name.startswith('Levels (') and SUBS:
        prev=SUBS[-1]['levels']
        for l in levels:
            if prev and prev[-1]['p']==l['p']: prev[-1]['g']+=l['g']
            else: prev.append(l)
        continue
    # a level split over two rows
    merged=[]
    for l in levels:
        if merged and merged[-1]['p']==l['p']: merged[-1]['g']+=l['g']
        else: merged.append(l)
    SUBS.append({'name':name.strip(),'levels':merged})
for s in SUBS:
    print(s['name'],len(s['levels']),[ (l['p'],l['curr'],len(l['g']),sum(len(g['i']) for g in l['g'])) for l in s['levels']][:12])
json.dump(SUBS,open('litsubs.json','w'),ensure_ascii=False,indent=0)
