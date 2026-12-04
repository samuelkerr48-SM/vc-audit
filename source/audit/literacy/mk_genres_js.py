import json,re
from genres import units,NEW,TABLE
DESC={'Text response and analysis':'Respond to a text, from a sentence to an essay.','Narrative and creative writing':'Tell a story or reimagine a scene.',
'Opinion and persuasive writing':'Give reasons for a view, in print or in a speech.','Informative writing and reports':'Organise facts about a topic.',
'Poetry':'Compose a poem or verse, including free verse.','Retell':'Tell familiar events again in sequence.','Description':'Use detail to bring a person, place or scene to life.',
'Dialogue':'Write a conversation between characters.','Letter':'Write to a particular reader for a purpose.','Invitation':'Invite a reader to an event and give the details.',
'Diary or journal entry':'Record events and thoughts from one viewpoint.','Reflection and commentary':'Explore a personal response or explain writing choices.',
'Memoir':'Recall a significant experience from one’s life.','Autobiographical recount':'Retell events from the writer’s own life.',
'Creative nonfiction':'Use storytelling techniques to tell a true story.','News article or report':'Report an event for a public audience.',
'Discussion text':'Examine different views on an issue.','Factorial explanation':'Explain how several causes lead to one outcome.',
'Hybrid text':'Combine features from more than one text type.','Comparative text response':'Compare how two texts present ideas.',
'Argument analysis':'Explain how a writer or speaker persuades an audience.','Expository essay':'Develop and explain an idea using evidence.',
'Allegory':'Use a story to convey a second, symbolic meaning.','Eulogy':'Write a tribute to someone who has died.'}
G=list(TABLE)
U=[[u['lv'],u['t'] or 0,u['kind'],u['title'],u['focus'],u['assess'],[G.index(g) for g in u['g']],1 if u['opt'] else 0,' '.join(u['codes'])] for u in units]
CH=[]
for g in G:
    for lv in ['F','1','2','3','4','5','6','7','8','9','10']:
        a=TABLE[g].get(lv,'');b=NEW[g].get(lv,'')
        if a!=b:CH.append([g,lv,a,b])
WG={'src':'VLP English curriculum coverage and suggested learning programs (Foundation–2, 3–6, 7–10), State of Victoria (Department of Education), 2026, CC BY 4.0. Genres from each sequence’s writing genre focus and assessment tasks.',
    'genres':[[g,DESC[g]] for g in G],'units':U,'changes':CH}
open('/home/claude/au/src/genres.js','w').write('// VLP English writing genres, by sequence (built by source/audit/literacy/mk_genres_js.py)\nconst WG='+json.dumps(WG,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(U),CH)
