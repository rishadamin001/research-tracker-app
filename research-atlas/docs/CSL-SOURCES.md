# Citation formatting sources

Research Atlas uses Citeproc JS and the [Citation Style Language (CSL) project](https://citationstyles.org/) for offline citation formatting. The formatter takes separate family and given names when the source supplies them. A name supplied as a literal stays a literal. For numeric styles, supply records in citation order. A style such as APA may sort the bibliography separately.

Reference Manager previews one standalone citation cluster and its bibliography. The plain version omits typography. The rich clipboard version preserves italics, bold, subscripts and superscripts, with a paragraph per entry. Links stay plain text. Check hanging indents and spacing in the destination document. A locator appears only if the chosen style renders it. Narrative previews use the processor's composite mode for supported author–date records. Review wording in context.

The processor starts a new citation history for each preview. Note history, numbering and name or year disambiguation may change in a complete manuscript. These previews do not update any document. The separate Manuscript Studio bibliography preview still uses its own three styles and plain-text output. Review missing details against the publisher's record before submission.

## Citeproc JS

Copyright (c) Frank Bennett. citeproc-js implements the Citation Style Language. [Citation Style Language](https://citationstyles.org/)

Atlas uses the unmodified `citeproc` npm package at `2.4.63` under the Common Public Attribution License 1.0 (CPAL). The package's published source header offers CPAL and AGPLv3 alternatives. The npm registry license field uses a different AGPL version label. Atlas uses the CPAL option. [Upstream source revision](https://github.com/Juris-M/citeproc-js/tree/73bc1b44bc7d54d0bfec4e070fd27f5efe024ff9) · [Exact npm source package](https://registry.npmjs.org/citeproc/-/citeproc-2.4.63.tgz) · [CPAL license and attribution notice](../src/assets/csl/CITEPROC-CPAL.txt)

The license's Exhibit B requires visible credit in the interface that uses the formatter. Keep the Frank Bennett credit, the phrase above, and the Citation Style Language link available where bibliographies are generated. Keep this notice and access to the exact library source with distributed builds.

## CSL styles and locale

The [CSL styles](https://github.com/citation-style-language/styles#licensing) and [CSL locale](https://github.com/citation-style-language/locales#licensing) are shared under [Creative Commons Attribution-ShareAlike 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The unmodified XML includes its individual author, contributor, translator and rights notices. It is stored line by line in [sources.json](../src/assets/csl/sources.json) for shared assets and [reference-styles.json](../src/assets/csl/reference-styles.json) for Reference Manager.

All nine styles are independent, with no parent required. Each canonical CSL ID is `http://www.zotero.org/styles/` followed by the filename without `.csl`. The files below are pinned to the linked revisions, including the US English (`en-US`) locale used throughout. The checksums cover the original XML bytes, including any final line break.

| Label | Pinned upstream file | SHA-256 of XML |
| --- | --- | --- |
| APA 7 | [APA Style 7th edition](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/apa.csl) | `3917def5fc951b104d64216c3373096042368b9704ba269ca83c14ebaba889fc` |
| IEEE | [IEEE Reference Guide version 11.29.2023](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/ieee.csl) | `b4c7619fc16c45a31e4cc3271eab94ffe83192d3b4c7fc729470a3b459448de3` |
| Vancouver | [NLM/Vancouver Citing Medicine, citation-sequence](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/nlm-citation-sequence.csl) | `492f7935df42054b33d515f7275122f419780df990ea35925dcbbff0fecf1137` |
| MLA 9 | [MLA Handbook, in-text citations](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/modern-language-association.csl) | `e1432698ef28938d044b06bd45ddcc57d6b974cec25f71007075646a11f99484` |
| Chicago Author-Date | [Chicago Manual of Style, 18th edition](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/chicago-author-date.csl) | `002fade78d7e4fe9d42936a16b43a8066b097013f6255df40b1bfba6631eff9b` |
| Chicago Notes and Bibliography | [Chicago Manual of Style, 18th edition](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/chicago-notes-bibliography.csl) | `4b6be4bceaf8f3c31b49331c9f9e38c977f666d6ab80e19a2ac8482c7511abeb` |
| Harvard | [Cite Them Right, 12th edition](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/harvard-cite-them-right.csl) | `0ca3d2c7c881cd98cdd81098b5349f5921edf430498aa9a5a41918621cf7cc45` |
| AMA | [AMA Manual of Style, 11th edition](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/american-medical-association.csl) | `d70f843d93c2b1e8c59c0e26e2396bea4ed99fb4a1aac69b6dddc249a10fadf7` |
| ACS | [ACS Guide, 2026 revision](https://github.com/citation-style-language/styles/blob/bcae404e9f8130cc2b94b0749d53514212a15a4a/american-chemical-society.csl) | `6dac0308d4c0e2b462ef4c7607b970fda9be9a730784c93568e6e3cc8639bce6` |
| US English | [CSL en-US locale](https://github.com/citation-style-language/locales/blob/14940e56f7c783e4173cafbd92e0f5856f2caa14/locales-en-US.xml) | `ac864c7c21166b4390d82c31792cdc509400727fa0060b43d8aa17e07f9cb079` |

## Fixture references

The unit tests compare the APA 7 and IEEE journal-article patterns on synthetic records with known metadata. The Vancouver test uses NLM's standard journal example and checks the pinned style's numeric prefix and typographic page-range dash. The fixtures cover representative journal entries, order, missing data, and literal names. [APA reference examples](https://apastyle.apa.org/style-grammar-guidelines/references/examples/journal-article-references) · [IEEE Reference Guide](https://journals.ieeeauthorcenter.ieee.org/create-your-ieee-journal-article/create-the-text-of-your-article/ieee-editorial-style-manual/) · [NLM sample references](https://www.nlm.nih.gov/bsd/uniform_requirements.html)

The NLM journal example also travels through the app's Crossref parser, a saved citation, a restored portable backup, and the same data conversion used by the bibliography preview. This fixture checks that those steps preserve the author initials, journal abbreviation, date, volume, issue, and pagination. [NLM journal guidance](https://www.ncbi.nlm.nih.gov/books/NBK7282/)
