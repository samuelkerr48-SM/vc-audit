# Writing genre focus for each F-2 text study sequence, from the tables in the F-2 overview PDF.
import pdfplumber,json,re
seqs=[q for q in json.load(open('enref.json')) if q['lv'] in ('F','1','2') and q['kind']=='Text study']
norm=lambda t:re.sub(r'[^a-z0-9]','',(t or '').lower())
out={};cur=None
with pdfplumber.open('ovf2.pdf') as pdf:
    for i,p in enumerate(pdf.pages):
        t=p.extract_text() or ''
        if 'Writing genre' not in t:continue
        m=re.search(r'Level (F|1|2) – Text',t);lv=m.group(1) if m else lv
        for tb in p.extract_tables():
            for r in tb:
                if len(r)<4:continue
                c0=norm(r[0])
                if c0.startswith('sequencetitle'):continue
                hit=None
                if len(c0)>=5:
                    for q in seqs:
                        if q['lv']==lv and norm(q['title']).startswith(c0[:30]):hit=q['title'];break
                if hit:cur=(lv,hit);out.setdefault(cur,[])
                if cur and r[2] and norm(r[2])!='focus':out[cur].append(r[2].replace('\n',' '))
res={}
for q in seqs:
    g=' '.join(out.get((q['lv'],q['title']),[]))
    g=re.sub(r'\s+',' ',g).strip();res[q['lv']+'|'+q['title']]=g
    print(q['lv'],'|',q['title'][:45],'|',g)
json.dump(res,open('genf2.json','w'),ensure_ascii=False,indent=0)
