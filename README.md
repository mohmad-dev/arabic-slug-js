# arabic-slug-js

[![npm version](https://img.shields.io/npm/v/%40mohmad-dev%2Farabic-slug-js)](https://www.npmjs.com/package/@mohmad-dev/arabic-slug-js) [![npm downloads](https://img.shields.io/npm/dm/%40mohmad-dev%2Farabic-slug-js)](https://www.npmjs.com/package/@mohmad-dev/arabic-slug-js) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

English | [العربية](README.ar.md) 

Zero-dependency TypeScript/JavaScript library that converts Arabic and
mixed Arabic/Latin text into URL-safe slugs.

Most slug libraries either drop Arabic characters entirely or leave them
percent-encoded. `arabic-slug-js` transliterates Arabic letters to Latin,
removes diacritics (tashkeel) and tatweel, converts Arabic-Indic digits
(٠١٢٣) to Western digits, and can optionally keep the Arabic letters for
human-readable Arabic URLs.

## Install

```bash
npm install @mohmad-dev/arabic-slug-js
```

Requires Node.js 18+ (or any modern browser/bundler). Ships ESM, CommonJS
and TypeScript types. No runtime dependencies.

## Usage

```ts
import { arabicSlug } from "@mohmad-dev/arabic-slug-js";

arabicSlug("مرحبا بالعالم");
// "mrhba-balaalm"

arabicSlug("القاهرة ٢٠٢٦");
// "alqahra-2026"

arabicSlug("Hello مرحبا World");
// "hello-mrhba-world"

arabicSlug("مُحَمَّد");
// "muhammad"  (vocalised input keeps its short vowels; shadda doubles)

arabicSlug("Café Über");
// "cafe-uber"
```

CommonJS works too:

```js
const { arabicSlug } = require("@mohmad-dev/arabic-slug-js");
```

## Unique slugs

`makeUniqueSlug(base, existing, options?)` returns `base` if it is free,
otherwise it appends `-2`, `-3`, and so on. Matching ignores case. Pass
`{ separator }` to use something other than `-`. An empty `base` throws, so
give titles with no letters or digits a fallback:

```js
import { arabicSlug, makeUniqueSlug } from "@mohmad-dev/arabic-slug-js";

const taken = new Set(["my-first-post"]); // slugs already saved in your CMS
const base = arabicSlug("My First Post") || "post";
const slug = makeUniqueSlug(base, taken);

console.log(slug); // "my-first-post-2"
taken.add(slug);
```

## Options

```ts
arabicSlug(input, {
  separator: "-",      // between words; "" joins words directly
  lowercase: true,     // lowercase Latin letters
  maxLength: 60,       // truncate at a word boundary when possible
  preserveArabic: false,
  replacements: {},    // custom string map applied before transliteration
  fallback: "post", // slugified when the input produces an empty slug
  stopwords: false,  // true, or your own list of words to drop
});
```

| Option           | Type                     | Default | Description                                                                          |
| ---------------- | ------------------------ | ------- | ------------------------------------------------------------------------------------ |
| `separator`      | `string`                 | `"-"`   | Placed between words. Must not contain letters or digits.                            |
| `lowercase`      | `boolean`                | `true`  | Lowercase Latin letters (Arabic has no case).                                        |
| `maxLength`      | `number`                 | —       | Maximum slug length. Prefers a word boundary, never ends with a separator.           |
| `preserveArabic` | `boolean`                | `false` | Keep Arabic letters instead of transliterating them.                                 |
| `replacements`   | `Record<string, string>` | —       | Custom replacements applied before built-in rules, longest-key-first in one pass.    |
| `fallback` | `string` | — | Used when the slug is empty; slugified with the same options. If omitted, the result stays empty. |
| `stopwords` | `boolean \| string[]` | `false` | Drop filler words: `true` uses the built-in Arabic and English list, or give your own words. See [Stopwords](#stopwords). |

```ts
arabicSlug("مرحبا بالعالم", { separator: "_" });
// "mrhba_balaalm"

arabicSlug("Hello مرحبا", { lowercase: false });
// "Hello-mrhba"

arabicSlug("مرحبا بالعالم", { maxLength: 8 });
// "mrhba"

arabicSlug("مرحبا بالعالم!", { preserveArabic: true });
// "مرحبا-بالعالم"

arabicSlug("!!!", { fallback: "Untitled Post" });
// "untitled-post"
```

With `preserveArabic`, diacritics and tatweel are still removed and
Arabic-Indic digits are still converted, so the result is a clean,
readable Arabic slug.

```ts
arabicSlug("مدرسة القاهرة ٢٠٢٦ & C++", {
  replacements: { مدرسة: "school", "C++": "cpp", "&": "plus" },
  preserveArabic: true,
});
// "school-القاهرة-2026-plus-cpp"
```

`replacements` runs **before** built-in transliteration and mark stripping
(longest-key-first, single-pass), so it takes precedence over both
default transliteration (including `&` → `"and"`/`"و"`) and `preserveArabic`
while leaving unmatched Arabic text to follow `preserveArabic`.

### Stopwords

Long titles make long slugs. `stopwords: true` drops common filler words, using
the built-in list exported as `DEFAULT_STOPWORDS` (Arabic words such as في، من،
إلى، على، و and English words such as the, of, and, in). Pass an array to use
your own words instead.

```ts
import { arabicSlug } from "@mohmad-dev/arabic-slug-js";

arabicSlug("رحلة إلى القاهرة", { stopwords: true });
// "rhla-alqahra"

arabicSlug("The Best of Cairo", { stopwords: true });
// "best-cairo"

arabicSlug("أخبار اليوم في مصر", { stopwords: ["اليوم"] });
// "akhbar-fy-msr"

arabicSlug("في من", { stopwords: true });
// "fy-mn" (every word is a stopword, so none is dropped)
```

- Words are matched on the original text, before `replacements` and
  transliteration, and only as whole words: in والقاهرة the attached و stays.
- Matching ignores case, diacritics and tatweel, and treats أ إ آ ٱ as ا and
  ى as ي, so فِي، فـي and فى all match في.
- If every word of the input is a stopword, none is dropped, so this option
  never makes the slug empty on its own. `fallback` still applies when the
  input has no letters or digits at all.

## `transliterateArabic`

If you only need the transliteration step (spaces and punctuation kept):

```ts
import { transliterateArabic } from "@mohmad-dev/arabic-slug-js";

transliterateArabic("مُحَمَّد في القاهرة ٢٠٢٦!");
// "muhammad fy alqahra 2026!"
```

`slugifyArabic` is exported as an alias of `arabicSlug`, which is also the
default export.

## How transliteration works

- Each Arabic letter maps to a fixed Latin spelling (`ش` → `sh`,
  `خ` → `kh`, `ة` → `a`, `ع` → `a`, …), including common Persian/Urdu
  letters (`پ` → `p`, `چ` → `ch`, `گ` → `g`).
- Diacritics are dropped. If the text is vocalised, short vowels
  contribute their sound and shadda doubles the consonant, so
  `مُحَمَّد` becomes `muhammad` instead of `mhmd`.
- Arabic-Indic (`٠-٩`) and Extended Arabic-Indic (`۰-۹`) digits become
  `0-9`.
- Latin accents are stripped (`café` → `cafe`), `&` becomes `and`,
  apostrophes are removed (`don't` → `dont`), and every run of other
  punctuation/whitespace collapses into one separator.

### Limitations

Transliteration is letter-by-letter, not phonetic: unvocalised Arabic
does not write short vowels, so `محمد` becomes `mhmd`, and the definite
article is not assimilated (`الشمس` → `alshms`, not `ash-shams`). This
keeps slugs stable and predictable for titles, product names and blog
posts, which is what the library is built for.

## Development

```bash
npm install
npm test       # builds ESM + CJS, then runs node:test suites
npm run build  # tsc -> dist/esm + dist/cjs
npm run typecheck
```

## Real-world integration: product URLs (Next.js)

```ts
import { arabicSlug, makeUniqueSlug } from "@mohmad-dev/arabic-slug-js";

// When a merchant creates a product with an Arabic title:
const slug = arabicSlug("أفضل مطعم في القاهرة 2026");
// "afdl-mtam-fy-alqahra-2026" — safe for URLs, sitemaps and canonical tags

// Guarantee uniqueness against slugs already in your database:
const unique = makeUniqueSlug(slug, existingSlugs);
```

## Related packages

Part of a small stack of zero-dependency libraries for Arabic/Egyptian apps:

- [`@mohmad-dev/egypt-id-js`](https://www.npmjs.com/package/@mohmad-dev/egypt-id-js) — Egyptian national ID parsing and validation
- [`@mohmad-dev/eg-phone-js`](https://www.npmjs.com/package/@mohmad-dev/eg-phone-js) — Egyptian mobile validation, formatting and operator detection
- [`@mohmad-dev/arabic-money-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-money-js) — Arabic money formatting/parsing with exact minor units
- [`@mohmad-dev/arabic-slug-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-slug-js) — Arabic text to URL-safe slugs
- [`@mohmad-dev/arabic-amount-words-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-amount-words-js) — Arabic number words and tafqeet (تفقيط) for invoices/cheques
- [`@mohmad-dev/arabic-kit`](https://www.npmjs.com/package/@mohmad-dev/arabic-kit) — one install for the whole stack (subpath imports)
- [`@mohmad-dev/arabic-helpers-js`](https://www.npmjs.com/package/@mohmad-dev/arabic-helpers-js) — Arabic dates, digits, text and phone helpers

## License

[MIT](LICENSE) © Mohamed Ahmed Marai Omar
