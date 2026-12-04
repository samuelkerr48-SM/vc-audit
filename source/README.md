# Source

Built pages: `index.html` (VC Curriculum Audit) and `map-creator/index.html` (Curriculum Area Map Creator).

- `audit/`: `build.py` splices `src/app.js` with `map.js` (/\*MAP\*/), `kw.js` (/\*KW\*/), `plus.js` (/\*PLUS\*/) `vlp.js`, `numprog.js` and `skills.js` (/\*VLP\*/); curriculum data from `build_vcaa.py` (VCAA CSV export, 20-10-2026). `brief/`: How to use guide, Quick Brief and PL deck builders.
- `map-creator/`: `build.py` joins `src/` with assets (JSZip, pdf.js, the curriculum data and `tpl-<subject>.xlsx` templates). `tools/mk_tpl.py` makes a template for any learning area from the Mathematics template; `mk_en_tpl.py` the English one.
- `site/build_site.py "<audit.html>" "<creator.html>" <this repo>` writes both pages, the service worker and the header links.

Large assets (curriculum data, templates, vendor libraries) are not copied here; they are inside the built pages.

- `audit/numeracy/`: `parse.py` reads VCAA's *Numeracy VC2 foundational skill.docx* (14 sub-elements, 461 indicators) into `subs.json`; `map.js` maps each indicator to Mathematics content descriptions (aligned levels, fitting strands, shared key words) and is turned into `src/numprog.js`. `skills.js` is the Skills tab: VLP lesson intentions as skills, Numeracy progression indicators, VCAA elaborations, the Builds on chain (`MATHS_PREV`) and the Skills scope and sequence downloads.
- `audit/literacy/`: English Skills data. `parse_lit.py` reads VCAA's *Literacy VC2 foundational skill.docx* (12 sub-elements); `parse_ov.py` reads the Department's VLP English curriculum overview documents (F–2 PDF, 3–6 and 7–10 docx) into sequences with their learning goals and content description codes; `enmap.js` maps the literacy indicators to English content descriptions (`src/litprog.js`, up to 8 each) and drafts the Builds on links (`src/enprev.js`: closest content descriptions one level down in the same sub-strand, by wording; `ENGLISH_PREV_WEAK` marks fallbacks to check). `src/enref.js` holds the VLP English sequences and goals.
  Writing genres: `genf2.py` reads the F–2 PDF's Writing genre focus column; `xref.py` holds the published A2 Writing genres table and checks it against the overviews; `genres.py` assigns genres to each sequence from its genre focus and assessment tasks (with reviewed corrections) and rebuilds the table by term from the example learning programs; `mk_genres_js.py` writes `src/genres.js` (WG), shown in the Skills tab's Writing genres view.
