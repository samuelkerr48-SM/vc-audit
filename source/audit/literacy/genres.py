# Unit-level writing genres for the VLP English sequences, from the overview documents' genre focus and assessment columns,
# with the reviewed corrections. Output: unit list and the corrected genre table.
import json,re,sys
sys.path.insert(0,'.')
from xref import K,PROG,term,T as TABLE
S=json.load(open('enref.json'));GF2=json.load(open('genf2.json'))
LV=['F','1','2','3','4','5','6','7','8','9','10']
clean=lambda a:re.sub(r'\s*\|\s*(English Text Study (Lesson )?Plans|Resource|English text Study Lesson Plans)\s*\|\s*Arc','',a or '').strip()
# Matches that the keyword rules get wrong (unit title start -> genre): drop / add
DROP={('3','Old Possum'):['Description'],('9','Short stories'):[],('6','The lost thing'):[],('8','Comparative poetry'):['Poetry'],
      ('9','Fake News'):[],('10','Racism'):[]}
ADD={('6','The lost thing'):['Comparative text response'],('6','Sister heart'):['Text response and analysis'],
     ('9','Short stories'):['Text response and analysis'],('8','Comparative poetry'):['Comparative text response'],
     ('9','Fake News'):['Argument analysis'],('10','Storytelling'):['Creative nonfiction','Comparative text response'],
     ('10','Animal Farm'):['Allegory','Eulogy'],('7','Persuasion in advertising'):['Comparative text response'],
     ('5','Blueback'):['Letter'],('3','The mess'):[]}
# Literacy skills sequences that explicitly teach a genre's structure or language (the † cells)
LS={('5',2):'Discussion text',('6',1):'Factorial explanation',('6',2):'Autobiographical recount'}
units=[]
for q in S:
    if q['kind']=='Phonics Plus':continue
    lv=q['lv'];t=term(q)
    focus=(q.get('genre') or GF2.get(lv+'|'+q['title'],'')).replace('•','').strip();focus=re.sub(r'\s+',' ',focus)
    assess=re.sub(r'\s+',' ',clean(q.get('assess','')))
    gs=[]
    if q['kind']=='Text study':
        for g,rx in K.items():
            if re.search(rx,focus+' || '+assess,re.I):gs.append(g)
        for (l,n),d in DROP.items():
            if l==lv and q['title'].startswith(n):gs=[g for g in gs if g not in d]
        for (l,n),a in ADD.items():
            if l==lv and q['title'].startswith(n):gs+= [g for g in a if g not in gs]
    else:
        g=LS.get((lv,t))
        if g:gs=[g];focus='Literacy skills: '+next(x for x in q['goals'] if re.search(g.split()[0].lower()[:6],x.lower()))
    if not gs:continue
    opt=bool(re.match(r'(Narrative|Persuasive) writing – Levels',q['title']))
    units.append({'lv':lv,'t':t,'kind':q['kind'],'title':re.sub(r'\s*\(\d+ lessons?\)','',q['title']),'focus':focus,'assess':assess,'g':gs,'opt':opt,'codes':q['codes']})
# corrected table from the units (core program only)
NEW={g:{} for g in TABLE}
for u in units:
    if u['opt'] or not u['t']:continue
    for g in u['g']:NEW[g][u['lv']]=''.join(sorted(set(NEW[g].get(u['lv'],'')+str(u['t']))))
if __name__=='__main__':
    for g in TABLE:
        for lv in LV:
            a=TABLE[g].get(lv,'');b=NEW[g].get(lv,'')
            if a!=b:print(f'{g:32} L{lv:3} table {a or "-":5} -> {b or "-"}')
    json.dump({'units':units,'table':NEW},open('genres.json','w'),ensure_ascii=False,indent=1)
    print(len(units),'units')
