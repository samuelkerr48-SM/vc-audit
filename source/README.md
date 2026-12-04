# Source

Built pages: `index.html` (VC Curriculum Audit) and `map-creator/index.html` (Curriculum Area Map Creator).

- `audit/`: `build.py` splices `src/app.js` with `map.js` (/\*MAP\*/), `kw.js` (/\*KW\*/), `plus.js` (/\*PLUS\*/) `vlp.js`, `numprog.js` and `skills.js` (/\*VLP\*/); curriculum data from `build_vcaa.py` (VCAA CSV export, 20-10-2026). `brief/`: How to use guide, Quick Brief and PL deck builders.
- `map-creator/`: `build.py` joins `src/` with assets (JSZip, pdf.js, the curriculum data and `tpl-<subject>.xlsx` templates). `tools/mk_tpl.py` makes a template for any learning area from the Mathematics template; `mk_en_tpl.py` the English one.
- `site/build_site.py "<audit.html>" "<creator.html>" <this repo>` writes both pages, the service worker and the header links.

Large assets (curriculum data, templates, vendor libraries) are not copied here; they are inside the built pages.

- `audit/numeracy/`: `parse.py` reads VCAA's *Numeracy VC2 foundational skill.docx* (14 sub-elements, 461 indicators) into `subs.json`; `map.js` maps each indicator to Mathematics content descriptions (aligned levels, fitting strands, shared key words) and is turned into `src/numprog.js`. `skills.js` is the Skills tab: VLP lesson intentions as skills, Numeracy progression indicators, VCAA elaborations, the Builds on chain (`MATHS_PREV`) and the Skills scope and sequence downloads.
