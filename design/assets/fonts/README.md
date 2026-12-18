# Offline sleep typography

These unmodified Google Fonts web font files are bundled for Atelier's sleep clock, quotes, and font preview menus. They do not change the main interface's typeface, and the installed app does not contact Google Fonts.

Original families: **Manrope**, **Outfit**, **Sora**, **Newsreader**, **Fraunces**, and **Cormorant Garamond**. Each has normal-style variable WOFF2 subsets for Latin and Latin Extended. Other characters fall back to the existing local system fonts. `skin/sleep-typography.css` retains the subsets' original Unicode ranges and weight ranges.

Each family is distributed under the **SIL Open Font License 1.1**, included in its corresponding `*-OFL.txt`. The font files themselves are unchanged. The license copyright notices and reserved-name terms remain in those files.

`manifest.json` records the official Google Fonts CSS request, versioned font-download URL, upstream `google/fonts` directory, license source, retrieval timestamp, size, and SHA-256 hashes for every asset. Binary font files total 552,784 bytes.

Sources: [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope), [Outfit](https://github.com/google/fonts/tree/main/ofl/outfit), [Sora](https://github.com/google/fonts/tree/main/ofl/sora), [Newsreader](https://github.com/google/fonts/tree/main/ofl/newsreader), [Fraunces](https://github.com/google/fonts/tree/main/ofl/fraunces), [Cormorant Garamond](https://github.com/google/fonts/tree/main/ofl/cormorantgaramond).

Still uses Manrope and Editorial uses Newsreader when **Face default** is selected. Explicit saved clock or quote font choices remain unchanged. **Match clock** follows the selected clock's resolved family.

Six additional offline families: **Space Grotesk**, **Atkinson Hyperlegible**, **IBM Plex Mono**, **Bodoni Moda**, **Alegreya**, and **Bebas Neue**. Their unmodified Latin/Latin Extended WOFF2 files and SIL OFL 1.1 licenses are bundled; manifest.json records upstream sources, byte sizes and SHA-256 fingerprints. The added font binaries total 239,920 bytes.
