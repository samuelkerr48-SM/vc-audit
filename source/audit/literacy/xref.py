# Cross-reference the VLP Writing genres table (A2 PDF) against the English curriculum overview documents.
import json,re
S=json.load(open('enref.json'));GF2=json.load(open('genf2.json'))
LV=['F','1','2','3','4','5','6','7','8','9','10']
# --- the genre table, as published (level -> terms); '†' = Literacy skills teaches the structure
T={
'Text response and analysis':{'F':'1234','1':'1234','2':'1234','3':'123','4':'24','5':'1','6':'4','7':'134','8':'123','9':'123','10':'234'},
'Narrative and creative writing':{'F':'4','1':'124','2':'1','3':'3','5':'4','6':'1','7':'2','8':'3','9':'4','10':'34'},
'Opinion and persuasive writing':{'F':'4','1':'12','2':'24','3':'12','4':'1','5':'1','8':'4','9':'1','10':'1'},
'Informative writing and reports':{'1':'4','2':'13','3':'2','4':'2','5':'3'},
'Poetry':{'F':'3','1':'4','2':'2','3':'3','4':'4','6':'2'},
'Retell':{'1':'3','2':'4'},
'Description':{'3':'1','4':'3','5':'24'},
'Dialogue':{'F':'4'},
'Letter':{'1':'1','2':'4','5':'1'},
'Invitation':{'1':'1'},
'Diary or journal entry':{'3':'12','4':'3','5':'2','6':'1'},
'Reflection and commentary':{'2':'4','3':'1','4':'4','7':'24','9':'4','10':'4'},
'Memoir':{'2':'2'},
'Autobiographical recount':{'6':'2'},
'Creative nonfiction':{'10':'4'},
'News article or report':{'3':'34','6':'3'},
'Discussion text':{'5':'2'},
'Factorial explanation':{'6':'1'},
'Hybrid text':{'2':'3'},
'Comparative text response':{'7':'1','8':'2','9':'4'},
'Argument analysis':{'8':'4','9':'1','10':'1'},
'Expository essay':{'8':'2'},
'Allegory':{'10':'3'},
'Eulogy':{'10':'3'},
}
# --- example learning program terms (from the overview documents)
PROG={
'F':{1:['Starting school','Our class is a family','School for puppies','Nursery rhymes'],2:['Fairytales 1','Fairytales 2','Purlka','Owl and Star'],3:['What do you call','Out and about','Tongue twisters'],4:['Kookoo','Super Snake','The perfect leaf','Digger digs','I NEED a parrot']},
'1':{1:['The boy who tried','Edward the emu','Elmer','Can you teach','Fly'],2:['Fables','Honestly','The three billy','Three little wolves'],3:['Jeannie Baker author study 1','Jeannie Baker author study 2','Family'],4:['Alison Lester author study 1','Alison Lester author study 2','South with','Stardiving']},
'2':{1:['The world’s most','Bob Graham author study 1','Bob Graham author study 2','Bob Graham author study 3'],2:['Fantastic Mr Fox','Remembering','The swing','Respect','Chalk boy'],3:['Eagle, crow','Swifty','Little bird','The bush birds'],4:['Definitely no ducks','This is not my home','Spoon','Jessica']},
'3':{1:['Brindabella','Wongutha'],2:['Strangers on Country','The mess'],3:['The elephant','Old Possum'],4:['The sugarcane']},
'4':{1:['The tale of Despereaux'],2:['Greek myths','Ancient Greece'],3:['Wonder'],4:['Always was','This is home']},
'5':{1:['Blueback'],2:['Music for tigers'],3:['Bindi'],4:['The blue cat']},
'6':{1:['Skellig'],2:['Sister heart'],3:['How to bee'],4:['The lost thing']},
'7':{1:['Persuasion in advertising'],2:['Tales from the Inner City'],3:['Tiger daughter'],4:['Song lyrics']},
'8':{1:['Hunt for the Wilderpeople'],2:['Comparative poetry'],3:['King of shadows'],4:['Analysing argument']},
'9':{1:['Fake News'],2:['Becoming Kirrali'],3:['Romeo and Juliet'],4:['Short stories']},
'10':{1:['Racism in Australia'],2:['Photograph 51'],3:['Animal Farm'],4:['Storytelling']},
}
def term(q):
    m=re.search(r'Term (\d)',q['title'])
    if m:return int(m.group(1))
    for t,names in PROG.get(q['lv'],{}).items():
        if any(q['title'].lower().startswith(n.lower()) for n in names):return t
    return None
K={
'Text response and analysis':r'text response|analytical|character analysis|peter paragraph|p-ete|paragraph outline in response|analytical paragraph|film and text',
'Narrative and creative writing':r'narrative|imaginative|creative text response|creative writing|creative response|short story',
'Opinion and persuasive writing':r'opinion|persuasive|exposition|ted talk|letter to the editor|courtroom defence|persuasive speech',
'Informative writing and reports':r'information report|informative|factual|(?<!news )\breport\b',
'Poetry':r'poetry|poem|free verse|rhyming couplet|tongue twister|stanza',
'Retell':r'retell',
'Description':r'descriptive|description',
'Dialogue':r'dialogue',
'Letter':r'letter',
'Invitation':r'invitation',
'Diary or journal entry':r'diary|journal',
'Reflection and commentary':r'reflection|reflective|reflecting',
'Memoir':r'memoir',
'Autobiographical recount':r'autobiograph',
'Creative nonfiction':r'creative non-?fiction|true story',
'News article or report':r'newspaper|news report|news article',
'Discussion text':r'discussion text',
'Factorial explanation':r'factorial',
'Hybrid text':r'hybrid',
'Comparative text response':r'comparative|compare and contrast|comparing two',
'Argument analysis':r'argument analysis|analysing argument|analysing argument|argument texts',
'Expository essay':r'expository',
'Allegory':r'allegor',
'Eulogy':r'eulog',
}
rows=[]  # (genre, lv, term, title, kind, source, snippet)
for q in S:
    if q['kind']=='Phonics Plus':continue
    t=term(q);lv=q['lv']
    gen=q.get('genre') or GF2.get(lv+'|'+q['title'],'')
    fields=[('genre focus',gen),('assessment',re.sub(r'\|[^|]*\|\s*Arc','',q.get('assess',''))),('goals',' ## '.join(q['goals']))]
    for g,rx in K.items():
        for src,txt in fields:
            m=re.search(rx,txt,re.I)
            if m:
                a=max(0,m.start()-50);rows.append((g,lv,t,q['title'],q['kind'],src,txt[a:m.end()+60].replace('\n',' ')));break
json.dump({'table':T,'rows':rows},open('xref.json','w'),ensure_ascii=False,indent=0)
if __name__=='__main__':
    # compare
    strong=('genre focus','assessment')
    out=[]
    for g in T:
        for lv in LV:
            tab=set(T[g].get(lv,''))
            ev=[r for r in rows if r[0]==g and r[1]==lv]
            st={str(r[2]) for r in ev if r[5] in strong};wk={str(r[2]) for r in ev if r[5]=='goals'}
            for x in sorted(tab|st|wk):
                status='ok' if x in tab and x in st else 'table only, goals mention' if x in tab and x in wk else 'table only' if x in tab else 'not in table (genre/assessment)' if x in st else 'not in table (goals only)'
                if status!='ok':out.append((g,lv,x,status,[(r[3],r[4],r[5],r[6]) for r in ev if str(r[2])==x]))
    for o in out:
        print(f"{o[0]} | L{o[1]} T{o[2]} | {o[3]}")
        for e in o[4][:3]:print('     ',e[0][:40],'|',e[1],'|',e[2],'|',e[3][:150])
    print(len(out))
    