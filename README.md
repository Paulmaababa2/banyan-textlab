# Banyan TextLab

A browser-based text-mining and bibliometrics workbench for research in any discipline. All processing happens locally in the browser. Nothing is uploaded to a server.

## Supported inputs
- Scopus CSV, Lens CSV, Dimensions CSV, and generic CSV/TSV (column headers are recognised automatically)
- Web of Science plain text (savedrecs.txt) and tab-delimited files
- RIS (Zotero, Mendeley, EndNote, IEEE, Scopus), BibTeX, PubMed/MEDLINE (.nbib)
- OpenAlex, Crossref and Europe PMC JSON; Excel (.xlsx); plain text (one document per line or paragraph)
- Live fetch from the OpenAlex, Crossref and Europe PMC APIs
- Several files can be merged in one session. Duplicates are removed by DOI or normalised title.

## Analysis modules
Data checker; dashboard (h/g-index, CAGR, collaboration); word frequency (word cloud, Zipf, TF-IDF); keyword stemming (Scopus-style export); topic modelling (LDA with collapsed Gibbs sampling, LDAvis relevance, UMass coherence, perplexity, K suggestion; NMF; inter-topic distance map); document map (k-means++ with PCA); Scattertext (scaled F-score) with KWIC; lexicon sentiment (AFINN-165 with negation handling); KWIC concordance; co-occurrence networks (association strength, Jaccard, cosine, inclusion, equivalence; Louvain clustering; PageRank; VOSviewer, GEXF and CSV export); association rules (apriori with support, confidence, lift and conviction, shown as a bidirected network); Callon thematic map; three-field Sankey plot; Kleinberg burst detection; term trends; sunburst, treemap and icicle charts; Lotka, Bradford and impact indicators; country collaboration (SCP/MCP); export of the dataset and an auto-generated methods paragraph.

### Modules added in version 2 (after Biblioshiny, VOSviewer, CiteSpace, Voyant, KH Coder and AntConc)
- Citation analysis: co-citation (Small, 1973), bibliographic coupling (Kessler, 1963), historiograph of local citations (Garfield, 2004), Reference Publication Year Spectroscopy with deviation from the 5-year median (Marx et al., 2014). Cited OpenAlex works are resolved to year, author and source on demand.
- Science mapping: overlay visualisation by average publication year and density view (VOSviewer style), timeline view (CiteSpace style), network centrality (degree, strength, Brandes betweenness, closeness, harmonic, eigenvector, clustering) and modularity.
- Biblioshiny-style analyses: thematic evolution (Cobo et al., 2011) as a Sankey diagram with thematic maps for each period, conceptual structure (correspondence analysis, classical MDS, k-means and Ward dendrogram), source and author dynamics, world map with collaboration links, and logistic life-cycle modelling with forecast.
- Corpus linguistics: collocates (MI, t-score, logDice, Dice, G²), keyness (log-likelihood G², log ratio, %DIFF, χ², BIC) with a volcano plot, dispersion (Juilland's D, Gries' DP) with a streamgraph and bubblelines, term correlations, word tree.
- KH Coder-style coding: Boolean coding rules (OR, AND, NOT, phrases, wildcards), cross-tabulation with χ² and adjusted standardised residuals, and Jaccard co-occurrence of codes.
- Keyword extraction (RAKE, YAKE, TF-IDF), readability (Flesch Reading Ease, Flesch–Kincaid Grade, Gunning Fog, SMOG, Coleman–Liau, ARI; English only), document similarity (TF-IDF cosine) and near-duplicate detection (MinHash LSH).

## Research workspaces and submission pack (version 3)
Three separate workspaces sit at the top of the navigation. Each opens with a step-by-step guide, shows key indicators, numbered APA 7 tables with notes, figures and the formulas used.
- Bibliometrics: main information, document types, annual production, authors, sources with Bradford zones, countries (SCP/MCP), affiliations, most cited documents (citations per year and normalised citation score), author and index keywords, languages.
- Scientometrics: growth (AGR, RGR, doubling time, CAGR), authorship pattern, collaboration (DC, CI, CC, MCC) by year, Lotka's law (Pao least squares with the Kolmogorov–Smirnov test), Bradford zones and multiplier, impact (TP, TC, CPP, h, g, i10, m, Gini, top 10% threshold, FWCI when supplied by OpenAlex, Price index when references are dated), citation classes, author, source and country impact (MNCS, RCI), Activity Index heat map, institutions.
- Webometrics: open-access status and its trend, open-access citation advantage (Mann–Whitney U on raw and normalised citations), web hosts, top-level domains, DOI registrants and live Wikipedia citations. Link-based indicators (inlinks, Web Impact Factor) cannot be computed from open data and are not offered.
- "Download submission pack" builds a ZIP containing a Word file (APA tables, method paragraphs, 300 dpi figures, references), an Excel workbook (contents, every table, calculation sheets and methods), TIFF and PDF figures at the selected journal preset, and a README.
- Normalised scores (NCS, MNCS, RCI) are relative to the imported data set. MCC uses A = N, as in the worked example of Savanur and Srikanth (2010). Countries use full counting.

## Fetching data
Upload Scopus, Web of Science, Dimensions, Lens, PubMed, RIS, BibTeX, CSV or Excel exports, or fetch from OpenAlex, Crossref or Europe PMC. OpenAlex now limits free use without a key to a small daily budget per network; a free OpenAlex API key can be entered on the Import page (it is kept only in the browser) and allows paging through large result sets. Crossref and Europe PMC need no key. Scopus requires an institutional API key, so Scopus data should be exported from Scopus and uploaded.

## Robustness and audit (version 3.1)
- Files are decoded automatically as UTF-8, UTF-16 or Windows-1252, so accented characters in Excel-saved CSV files are preserved. Empty, header-only and binary files are rejected with a clear message.
- Exports round-trip without loss: the Scopus-compatible CSV and Excel workbook now include the References column, the RIS export keeps citation counts (N1 Cited By), document type, language and publisher, and the JSON export re-imports with every field. Cells longer than Excel's 32,767-character limit are truncated and marked.
- World maps use a bundled map file, so no request is made to a map server.

## Version 3.2 additions
- Interface fonts (Inter and JetBrains Mono, SIL Open Font Licence) are bundled with the tool, so loading the page contacts no third-party server.
- A Result order option fetches the most cited records first from Europe PMC and Crossref. Records are re-sorted locally on the returned citation counts, because Europe PMC ranks on an index-time count that can differ slightly from the live value.
- The Scopus-compatible CSV and Excel exports carry an OpenAlex ID column, which is restored on re-import, so historiograph links survive a CSV round trip.
- The interface is checked with axe-core (WCAG 2 A and AA) and fits a 390 px phone screen.

## Publication-quality export
Every chart has a figure toolbar and a "Publication export" dialog.
- Presets follow the publishers' artwork guidelines as checked in December 2026: Elsevier (90, 140 or 190 mm; 300/500/1000 dpi; text of at least 7 pt), IEEE (88.9 or 182 mm; at least 300 dpi, 600 dpi for line art), Wiley (80–180 mm; 300–600 dpi), PLOS (13.2 cm text column, up to 19.05 cm; 300–600 dpi; TIFF or EPS; Arial or Times 8–12 pt), and a custom preset.
- Formats: TIFF (LZW, resolution tags written), PNG and JPEG with embedded dpi, vector PDF and SVG with exact millimetre sizes, EPS (Level 2 with an embedded raster), and the data behind each figure as CSV or Excel.
- Options: RGB or greyscale, journal axis style, font and point size, colour-blind-safe and journal-inspired palettes (NPG, AAAS, NEJM, Lancet, JAMA, BMJ, JCO, Frontiers, D3, Observable), panel labels, and a compliance checklist. "All figures" saves every figure on a page as one ZIP.
- Networks can be exported as vector figures. Word clouds are exported at 600 dpi as TIFF and PNG. Tables are exported to Word (APA-style three-line table), LaTeX (booktabs) or Markdown.
- Always check the target journal's current guide before submission. Fonts are taken from the fonts installed on the user's system.

## Usage
Open `index.html` through any static web server, for example `python3 -m http.server`. Then import data or load the demo set (600 OpenAlex records on information literacy). Use the settings drawer to set the normalisation (lemma, Porter stem or none), stop-word lists, a thesaurus and filters. Plots can be exported in the publication formats listed below, and tables as CSV, Excel, Word, LaTeX or Markdown.

## Performance (tested)
A 6,000-record Scopus file (9.5 MB) loads in about 1.3 s. Each view renders in under 0.6 s, and LDA on 6,000 documents takes about 4.8 s in a Web Worker. With 29,972 records, every version 2 view renders in 0.4 to 7.4 s. Nineteen algorithm checks against NumPy/SciPy (correspondence analysis, four linkage methods, Pearson, G², χ², centrality, dispersion, logistic fit, readability and RPYS) agree.

## Acknowledgement
Banyan TextLab was inspired by Coconut Libtool v1.1.0 (Santosa, Lamba, George, Tang & Wei, 2024; https://doi.org/10.5281/zenodo.13251207) and the accompanying paper (https://doi.org/10.48550/arXiv.2406.05949).

## Libraries
Plotly.js, PapaParse, SheetJS, vis-network, wordcloud2.js, JSZip, jsPDF, svg2pdf.js, docx, and the AFINN-165 lexicon.

## Version 4.0

- **Reliable fetching from open APIs.** If the chosen source fails (network block, rate limit, OpenAlex daily budget), the remaining sources are tried automatically (OpenAlex, Crossref, Europe PMC). Records already retrieved are kept when a later page fails or the retrieval is cancelled. A live status log lists every step and the exact reason for any failure.
- **Query translation.** Scopus (TITLE-ABS-KEY, PUBYEAR, LIMIT-TO), Web of Science (TS=, TI=) and PubMed ([tiab], [mh]) syntax is converted to plain keywords before it is sent.
- **Cancel** button on the progress overlay; partial results are retained.
- **Clear data** (top bar and current-dataset bar) with a confirmation dialog and an optional reset of pre-processing settings and coding rules. **Refresh view** recalculates the current view.
- **Redesign.** Editorial look with a warm paper palette, deep banyan green, ochre and terracotta accents, Fraunces serif headings (self-hosted), hand-drawn banyan illustration and logo, and a new default "Banyan" chart palette. Dark theme retained. No third-party hosts are contacted except the chosen open APIs.

## Version 4.1

The vibrant interface of version 3 (gradient sidebar and hero, coloured card bars and KPI tiles, Vibrant default chart palette) has been restored at the user's request. All version 4.0 functions are retained: automatic fallback between open APIs, query translation, status log, Cancel, Clear data and Refresh view. The earth-tone palette remains available as "Banyan (earth tones)".

## Version 4.2

- New logo, favicon and banner artwork: the banyan network-tree drawing (canopy of connected nodes, aerial roots reaching into lines of text) in the vibrant palette.
- Blank-area fix: the sidebar is now pinned to the full window height on desktop; Plotly's off-screen export helpers and the closed settings drawer can no longer lengthen or widen the page.

## Version 4.3

- Only the content pane scrolls, so the page always ends exactly where its content ends (no empty area below or to the right). Notifications can be dismissed with a click and at most three are shown.

## Version 5.0 (26 December 2026): journal styles

- **One-click journal styles (top bar and the new “Journal styles & checker” page).** Fifteen styles: APA 7, Elsevier, Springer, Nature Portfolio, Science (AAAS), Cell Press, Wiley, Taylor & Francis, Emerald, IEEE, PLOS, MDPI, ACS, Frontiers and Chicago. Each sets the figure standard (column width, resolution, font, text size, file formats, axis theme and panel-label case) and the matching table house style in one step.
- **Fifteen figure presets** (eleven new: Springer, Nature, Science, Cell Press, ACS, Frontiers, MDPI, Taylor & Francis, Emerald, APA 7, plus the existing Elsevier, IEEE, Wiley, PLOS and Custom), each citing the guideline used. Where a publisher does not state a value, the preset says so.
- **Ten table house styles** for Word, LaTeX and Markdown: APA 7 (bold number, italic title-case title, *Note.*), Chicago, Elsevier/Cell, Springer, Nature (“Table 1 | Title”), IEEE (“TABLE I”, centred small capitals), Emerald (Roman numerals, “Source(s): Authors’ own work”), Taylor & Francis, PLOS/MDPI/ACS (“Table 1. Title.”) and Frontiers (“TABLE 1 | Title”). Tables are numbered consecutively.
- **New figure themes:** Nature clean (0.5 pt hairlines, short ticks), Minimal (horizontal guide lines), Black-and-white frame (theme_bw), alongside Classic, Grid and Boxed. All journal themes use power-of-ten exponents (×10ⁿ) and point decimals. Minimum line weights (Science, Cell Press: 0.5 pt) are enforced.
- **Exact pixel geometry:** raster size is now computed directly from millimetres and dpi (for example, 84 mm at 600 dpi = 1,984 px).
- **Colour-vision and print safety check:** every figure's colours are simulated for protanopia, deuteranopia and tritanopia (Machado et al., 2009) and scored by CIE76 ΔE, and lightness gaps are checked for black-and-white print. The results appear in the compliance panel and as a palette ranking.
- **New palettes:** Paul Tol bright, vibrant, muted and high contrast (values from tol-colors 2.2.0), IBM Design and Tableau 10.
- **Validation:** audit/audit_h.py, 52/52 checks (settings, TIFF pixel size and dpi tag, Word caption text, bold and font for all 15 styles; colour-vision maths against the colorspacious library).

## Accuracy testing and reproducibility (v5.1)

Three layers of testing are included so that results can be checked by any reader of a paper that used the tool.

1. **In-app self-test** (Output > Accuracy self-test). The 39 scientometric indicators are recomputed on a separate copy of the bundled 600-record demo corpus and compared with reference values computed independently in Python. Repeat-run determinism, record-order invariance (per-record scores matched by stable record index, not by title), colour-vision simulation against the colorspacious library and figure pixel geometry are also checked. The user's loaded data and settings are not changed. The result table can be exported for a supplementary file.
2. **Command line**: `node tests/run_tests.mjs` (Node 18 or later, no dependencies). The script exits with code 1 if any check fails.
3. **Independent recomputation**: `python3 tests/reference/independent_check.py` (NumPy, SciPy) recomputes every reference value from `tests/reference/demo_raw_fields.json` without running the application. `--write` regenerates the reference file and should be used only after a deliberate, documented change of method.

Tolerances are relative, |app value − reference| ≤ tol × max(1, |reference|), with tol = 1e-6 for indicators and 1e-5 for p-values. A negative control (deliberately altered formula and reference values) was confirmed to fail.

What the tests do not cover: parsing quality of every export format and edge case (for example comma-containing single author names in Scopus files), approximate algorithms such as LDA and network layouts, and the comparability of corpus-normalised scores (NCS, MNCS, RCI) with database field benchmarks. These should be reported as limitations where relevant.

## Maps and regions (v5.2)

The view "Maps & regions" (Bibliometrics group) produces publication-ready world and regional maps.

* Map types: classed choropleth, proportional symbols with a true-scale size key, choropleth with symbols, international collaboration flows, and regional aggregates.
* Groupings: country, UN M49 region, UN M49 sub-region, World Bank region and World Bank income group.
* Area focus: the world, 5 UN M49 regions, 10 sub-regions and 7 World Bank regions.
* Indicators: publications (full counting), fractional count, share of output, citations, citations per paper, h-index, international collaboration share and number of partner countries.
* Classification: Fisher-Jenks natural breaks, quantile, equal and logarithmic intervals, 2 to 9 classes, shown as a discrete legend with a "No data" class.
* Projections: nine, with the equal-area Equal Earth projection as the default; Greys ramp for black-and-white print.
* Exports through the shared figure engine (TIFF, PNG, SVG, PDF at the selected journal width and resolution), plus country, region and unmatched-string tables.

Countries are matched by ISO code or a curated alias list rather than by name matching in the plotting library, so code and spelling variants are not lost. A document is counted once per region even when several countries of that region appear in it. Small states that are absent from the 110m geometry are drawn as dots.

Data sources: UN M49 classification (lukes/ISO-3166-Countries-with-Regional-Codes compilation); World Bank API v2 country list (region and income group); Natural Earth 110m geometry. All were retrieved on 26 December 2026 and are stored in `data/geo_regions.json`.

Known limitations: the 110m geometry is coarse; France is drawn with French Guiana; flow lines can wrap at the projection edge; labels may crowd in small European countries. Boundaries do not imply any official endorsement, and a disclaimer is printed on every map.

Verification: regional and country aggregates were reproduced independently in Python for all five groupings with no mismatches, and the Jenks breaks matched the `jenkspy` package in 120 of 120 test cases.

## Statistical audit (v5.3)

All statistical routines are cross-checked against SciPy, NetworkX, scikit-learn and statsmodels by `python3 tests/stats_crosscheck.py` (42 checks on 30 randomised inputs). Version 5.3 corrected the chi-square tail probability for very small p-values, eigenvector centrality on bipartite graphs, k-means restarts (50 starts), PageRank convergence and seeded betweenness sampling. It added Benjamini-Hochberg q values (correlations, keyness, coding tests), Holm-adjusted p-values (correlations), Spearman's rho, and Cochran expected-count checks for chi-square tables. Keyness follows the Rayson and Garside (2000) two-cell log-likelihood.

## Publishing on GitHub

A step-by-step drag-and-drop guide is given in `HOSTING_ON_GITHUB.md`.


1. Create a repository and upload the contents of this folder (keep `.nojekyll` and `.github/`).
2. Settings > Pages > Build and deployment > Deploy from a branch > `main` / root. The app uses only relative paths, so it works under a project sub-path such as `https://<user>.github.io/<repository>/`.
3. The workflow in `.github/workflows/tests.yml` runs both test suites on every push and pull request.
4. Add a `LICENSE` file of your choice for the application code and the full licence texts listed in `THIRD_PARTY_NOTICES.md`.
5. For citation in papers, archive a tagged release on Zenodo to obtain a DOI and add a `CITATION.cff` with the authors' names and ORCID iDs.
