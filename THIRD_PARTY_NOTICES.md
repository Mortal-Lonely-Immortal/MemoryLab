# Third-party notices

See [NOTICE](NOTICE) for bundled components and visual asset credits.
Full acknowledgements, licenses and upstream repository links are maintained in
[README — 致谢与开源项目](README.md#致谢与开源项目).
PyMuPDF/MuPDF is AGPL-3.0; the complete corresponding source is this repository,
including `docs-service/`.


## DeepTutor
- Source: https://github.com/HKUDS/DeepTutor
- Version: 1.7.3
- License: Apache-2.0
- Use: full AI tutor workbench (Chat / Learning / Knowledge / Book / Reading / Notebook / Calendar / Task Board / Research / Visualize); integrated through its own workspace and `/dt-api` / `/dt-ws`; original data is not rewritten.

## OpenUI
- Source: https://github.com/thesysdev/openui
- License: MIT
- Use: UI token / component-model reference for the P5 UI refresh; `openui-app/` keeps an OpenUI + React runtime using `@openuidev/*`.

## diagram-design
- Source: https://github.com/cathrynlavery/diagram-design
- License: MIT (see `skills/diagram-design/LICENSE`)
- Use: default tutor figure planning / rendering specification; bundled copy in `skills/diagram-design/`.

## awesome-design-md
- Source: https://github.com/VoltAgent/awesome-design-md
- License: MIT
- Use: Raycast / Vercel design analyses referenced for the black/white theme surfaces, hairline borders and accent discipline; no files bundled.

## Umi-OCR / RapidOCR
- Umi-OCR source: https://github.com/hiroi-sora/Umi-OCR
- Umi-OCR license: MIT (see `docs/umi-ocr/LICENSE` in the portable distribution)
- RapidOCR source: https://github.com/RapidAI/RapidOCR
- RapidOCR license: Apache-2.0
- Use: bundled offline OCR engine, models and `RapidOCR-json.exe` for scanned-PDF text extraction; driven by the docs service.

## Apache ECharts
- Source: https://github.com/apache/echarts
- License: Apache-2.0
- Use: STATS charts, review heatmap and new-learning heatmap (`p5/vendor/echarts.min.js`).

## KaTeX
- Source: https://github.com/KaTeX/KaTeX
- License: MIT
- Use: math rendering (`p5/vendor/katex/`).

## Mermaid
- Source: https://github.com/mermaid-js/mermaid
- Version: 10.9.5
- License: MIT (see `p5/mermaid.LICENSE`)
- Use: Mermaid diagram rendering when explicitly requested.

## PDF.js
- Source: https://github.com/mozilla/pdf.js
- License: Apache-2.0 (see `p5/vendor/pdfjs/LICENSE`)
- Use: PDF preview (`p5/vendor/pdfjs/`).

## React / Vite
- React source: https://github.com/facebook/react — MIT
- Vite source: https://github.com/vitejs/vite — MIT
- Use: `openui-app/` runtime and build tooling.

## FSRS references
- https://github.com/open-spaced-repetition/fsrs4anki
- https://github.com/open-spaced-repetition/ts-fsrs
- https://github.com/SqueakyRobot/fsrs
- Use: FSRS v4.5 formulas and scheduling documentation references; Memory Lab's scheduler is an original Java implementation (`backend/src/main/java/com/memory/fsrs/FsrsScheduler.java`), not a bundled copy of these projects.

## SQLite
- Source: https://github.com/sqlite/sqlite
- License: Public Domain
- Use: local storage for docs/tutor data, task board and DeepTutor workspace.



## RhineLabUI
- Source: https://github.com/LBEILC/RhineLabUI
- License: MIT
- Use: ArchiveScene / archive composition / card-surface visual reference. The ARCHIVE 3D view reuses the project's Three.js scene logic and GLB; Memory Lab supplies its own card data, labels and detail panel.


## Three.js
- Version: r183 (0.183.0)
- License: MIT
- Use: ARCHIVE 3D rendering, OrbitControls, GLTFLoader.

## RhineLabUI archive-cassette.glb
- Source: https://github.com/LBEILC/RhineLabUI
- License: MIT
- Use: 3D archive case model in the optional ARCHIVE 3D card view.

## Vibe Learning
- Source: https://github.com/Tasihi89/vibe-learning
- License: MIT (see `docs/reference/vibe-learning/LICENSE`)
- Use: tutor output rules adapted from `answer-spec.md` and `docs/learning-science.md`; no code executed or bundled. Reference copies in `docs/reference/vibe-learning/`.

## i-have-adhd
- Source: https://github.com/ayghri/i-have-adhd
- License: MIT (see `docs/reference/i-have-adhd/LICENSE`)
- Use: tutor output rules adapted from `skills/i-have-adhd/SKILL.md`; no code executed or bundled. Reference copies in `docs/reference/i-have-adhd/`.
