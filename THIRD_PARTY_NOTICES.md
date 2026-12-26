# Third-party components

Banyan TextLab bundles the components below in `vendor/` so that it runs offline and on GitHub Pages. The licence shown is taken from the header inside the bundled file unless marked otherwise. Before a public release, the full licence text of each component should be added to a `licenses/` folder, as most of these licences require the copyright notice and licence text to accompany redistributed copies.

| Component | File | Version | Licence | Basis |
|---|---|---|---|---|
| Plotly.js | vendor/plotly-2.35.2.min.js | 2.35.2 | MIT | File header (the header refers to a `plotly.min.js.LICENSE.txt` that is not bundled and should be added) |
| Papa Parse | vendor/papaparse.min.js | 5.4.1 | MIT | File header |
| JSZip | vendor/jszip.min.js | 3.10.1 | MIT or GPLv3 (dual); includes pako (MIT and Zlib) | File header |
| jsPDF | vendor/jspdf.umd.min.js | see file | MIT | File header |
| svg2pdf.js | vendor/svg2pdf.umd.min.js | see file | MIT | File header |
| wordcloud2.js | vendor/wordcloud2.js | see file | MIT | File header |
| vis-network | vendor/vis-network.min.js | 9.1.9 | Apache 2.0 or MIT (dual) | File header |
| SheetJS Community Edition | vendor/xlsx.full.min.js | 0.18.5 (reported by `XLSX.version`) | Apache 2.0 | Not stated in the header; to be confirmed against the SheetJS repository |
| docx | vendor/docx.umd.js | not stated in the bundle | MIT | Not stated in the header; to be confirmed against the docx repository |
| Inter, Fraunces | vendor/fonts/ | variable | SIL Open Font Licence 1.1 | Comment in css/fonts.css |
| JetBrains Mono | vendor/fonts/ | 400 | SIL Open Font Licence 1.1 | To be confirmed; OFL text should be added |
| World map topology | vendor/world_110m.json | 110m | Derived from Natural Earth (public domain) | Origin to be confirmed |
| Country regional classification | data/geo_regions.json | retrieved 26 Dec 2026 | UN M49 codes via the lukes/ISO-3166-Countries-with-Regional-Codes compilation | Licence of the compilation to be confirmed |
| Country region and income groups | data/geo_regions.json | World Bank API v2, retrieved 26 Dec 2026 | World Bank terms of use | To be confirmed against the World Bank data licence |
| AFINN sentiment lexicon | data/afinn.json | see file | To be confirmed before release | Lexicon licence differs between AFINN releases |
| Demo corpus | data/demo_openalex.json | retrieved 2026 | OpenAlex metadata (CC0) | OpenAlex data licence |

Journal style presets describe publishers' published author guidelines as checked in December 2026. Publisher and journal names are used descriptively; no endorsement is implied.
