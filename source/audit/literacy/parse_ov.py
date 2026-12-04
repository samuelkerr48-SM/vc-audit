# The Department's "Curriculum coverage and suggested level learning programs" (English VLPs): each sequence with its
# learning goals and content descriptions, F–2 (PDF), 3–6 and 7–10 (Word).
import docx,re,json,subprocess
from docx.table import Table
from docx.text.paragraph import Paragraph
CODE=re.compile(r'\bVC2?E(?:F|\d{1,2})(?:LA|LE|LY)\d{2}\b|\bVC2EF\dA\d{2}\b')
def codes(t):
    out=[]
    for c in CODE.findall(t):
        c=c.replace('VCE','VC2E').replace('VC2EF1A','VC2E1LA')   # 'VCEFLY13', 'VC2EF1A07' typos in the source
        out.append(c)
    return list(dict.fromkeys(out))
SEQ=[]
GENRE=re.compile(r'^(narrative|opinion|persuasive|letter writing|dialogue|factual|sentence-level text response|informal letter|poetry|retell|reflection|memoir|hybrid text|information report|invitation|writing from a character.s perspective|rhyming couplets|abca poem|imaginative|persuasive text|persuasive writing)\b[^.]{0,60}$',re.I)
def add(lv,kind,title,goals,cds,genre='',assess=''):
    title=re.sub(r'\s+',' ',title).strip(' /');title=re.sub(r'^Sequence title Sequence learning goals( Writing genre focus)?( Assessment)?( Vocabulary)?( Content)?( descriptions)?\s*','',title).strip()
    goals=[re.sub(r'\s+',' ',g).strip(' •') for g in goals if g.strip(' •')]
    goals=[g for g in goals if not GENRE.match(g)]
    SEQ.append({'lv':lv,'kind':kind,'title':title,'goals':goals,'codes':cds,'genre':re.sub(r'\s+',' ',genre).strip(),'assess':re.sub(r'\s+',' ',assess).strip()})
for f in ['ov5.docx','ov4.docx']:
    d=docx.Document(f);head=''
    for el in d.element.body.iterchildren():
        tag=el.tag.split('}')[1]
        if tag=='p':
            p=Paragraph(el,d)
            if p.style.name.startswith('Heading') and p.text.strip():head=p.text.strip()
        elif tag=='tbl':
            m=re.match(r'Level (\d+) – (Literacy skills|Text|Overview)',head)
            if not m:continue
            t=Table(el,d);h=[c.text.strip().lower() for c in t.rows[0].cells]
            if 'goals' not in ' '.join(h):continue
            lv=m.group(1);kind='Literacy skills' if m.group(2)=='Literacy skills' else 'Text study'
            ci=lambda k:next(i for i,x in enumerate(h) if k in x)
            for r in t.rows[1:]:
                c=r.cells;title=c[0].text
                if not title.strip():continue
                goals=[p.text for p in c[ci('goals')].paragraphs if p.text.strip()]
                g=c[ci('genre')].text if any('genre' in x for x in h) else ''
                a=c[ci('assessment')].text if any('assessment' in x for x in h) else ''
                add(lv,kind,title,goals,codes(c[ci('content')].text),g,a)
# F–2 from the PDF: sections "Level F – Literacy skills" / "Level 1 – Text"; a sequence ends with its content descriptions
txt=subprocess.run(['pdftotext','-raw','ovf2.pdf','-'],capture_output=True,text=True).stdout
lines=[l.strip() for l in txt.split('\n')]
sec=None;cur=None;mode=None
def flush():
    global cur
    if cur and cur['codes']:add(cur['lv'],cur['kind'],cur['title'],cur['goals'],cur['codes'])
    cur=None
ex=[]
for l in lines:
    if '•' in l and not l.startswith('•'):
        a,b=l.split('•',1);ex+=[a.strip(),'•'+b]
    else: ex.append(l)
lines=ex
i=0
while i<len(lines):
    l=lines[i]
    m=re.match(r'^Level (F|Foundation|\d) – (Literacy skills|Text study|Text|Phonics Plus)\s*$',l)
    if m:flush();sec=(m.group(1).replace('Foundation','F'),'Literacy skills' if m.group(2)=='Literacy skills' else 'Phonics Plus' if m.group(2)=='Phonics Plus' else 'Text study');i+=1;continue
    if re.match(r'^Level (F|\d) – Example learning program',l) or l.startswith('Levels Foundation'):flush();sec=None
    if not sec or not l or re.match(r'^(OFFICIAL|\d+|Sequence title|Sequence learning goals|Writing genre focus|Assessment|Vocabulary|Content|descriptions|Term|Sets|Content descriptions)$',l):i+=1;continue
    if sec[1]=='Phonics Plus':
        if l.startswith('•'):
            cur=cur or {'lv':sec[0],'kind':'Phonics Plus','title':'Phonics Plus sets','goals':[],'codes':[]};cur['goals'].append(l)
        elif CODE.search(l) and cur:cur['codes']+= [c for c in codes(l) if c not in cur['codes']]
        i+=1;continue
    cs=codes(l)
    if cs and cur:
        cur['codes']+=[c for c in cs if c not in cur['codes']];cur['incodes']=True;i+=1;continue
    if re.match(r'^(Language|Literature|Literacy)$',l) and cur:cur['incodes']=True;i+=1;continue
    if cur and cur.get('incodes'):flush()
    if l.startswith('•'):
        if cur is None:cur={'lv':sec[0],'kind':sec[1],'title':'','goals':[],'codes':[]}
        if not cur.get('ingoals') and cur['goals']==[]:cur['ingoals']=True
        if cur.get('stop'):i+=1;continue
        cur['goals'].append(l)
    elif cur is None or (not cur['goals']):
        if cur is None:cur={'lv':sec[0],'kind':sec[1],'title':'','goals':[],'codes':[]}
        cur['title']+=' '+l
    elif (l[0].islower() or re.search(r'\b(of|the|a|an|and|to|in|for|on|with|by|about|how|sensory|Alison|Macquarie)$',cur['goals'][-1])) and not cur.get('stop'):cur['goals'][-1]+=' '+l
    else:cur['stop']=True
    i+=1
flush()
json.dump(SEQ,open('enref.json','w'),ensure_ascii=False,indent=0)
from collections import Counter
print(len(SEQ),Counter((s['lv'],s['kind']) for s in SEQ))
for s in SEQ:
    if s['lv'] in('F','3','7') : print(s['lv'],s['kind'],'|',s['title'][:50],'|',len(s['goals']),s['goals'][:1],'|',' '.join(c[-4:] for c in s['codes']))
