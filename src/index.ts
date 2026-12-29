/**
 * arabic-slug-js — zero-dependency Arabic / mixed-text URL slugs.
 *
 * Converts Arabic (and mixed Arabic/Latin) text into a URL-safe slug by
 * transliterating Arabic letters to Latin, dropping diacritics (tashkeel)
 * and tatweel, and normalising Arabic-Indic digits to Western digits.
 * Optionally keeps the Arabic letters as-is (`preserveArabic`) for
 * human-readable Arabic URLs.
 */

export interface ArabicSlugOptions {
  /** Text to slugify if the input yields an empty slug. */
  fallback?: string;
  /**
   * String placed between words. Must not contain letters or digits.
   * Use `""` to join words directly.
   * @default "-"
   */
  separator?: string;
  /**
   * Lowercase Latin letters in the result. Arabic has no case, so this
   * only affects mixed Latin text.
   * @default true
   */
  lowercase?: boolean;
  /**
   * Maximum length of the returned slug. Truncation prefers a word
   * boundary and never leaves a trailing separator; a single word longer
   * than the limit is hard-cut. `0` returns `""`.
   */
  maxLength?: number;
  /**
   * Keep Arabic letters instead of transliterating them. Diacritics and
   * tatweel are still removed and Arabic-Indic digits are still converted
   * to Western digits.
   * @default false
   */
  preserveArabic?: boolean;
  /**
   * Custom string replacements applied before built-in transliteration,
   * matched longest-key-first in a single pass. Takes precedence over
   * both default transliteration and `preserveArabic`.
   */
  replacements?: Record<string, string>;
  /**
   * Drop filler words before transliteration: `true` uses the built-in
   * Arabic and English list ({@link DEFAULT_STOPWORDS}), or pass your own
   * words. Matching ignores case, diacritics, tatweel and the alef and yeh
   * spellings (أ إ آ ٱ match ا, ى matches ي). If every word is a stopword,
   * none is dropped, so the slug never ends up empty because of this option.
   * @default false
   */
  stopwords?: boolean | readonly string[];
}

/**
 * The built-in stopwords used by `stopwords: true`: common Arabic
 * prepositions, conjunctions and particles, and common English ones.
 */
export const DEFAULT_STOPWORDS: readonly string[] = Object.freeze([
  // Arabic
  "في", "من", "إلى", "على", "عن", "مع", "و", "أو", "ثم", "أن", "إن",
  "هذا", "هذه", "ذلك", "تلك", "الذي", "التي", "كل", "قد", "لا", "ما",
  "هل", "حتى", "بين", "عند", "منذ", "لكن", "بل", "كما",
  // English
  "a", "an", "the", "and", "or", "of", "in", "on", "at", "to", "for",
  "with", "by", "from", "is", "are", "as", "into",
]);

/** Arabic letters -> Latin transliteration (unvocalised, slug-oriented). */
const ARABIC_MAP: Readonly<Record<string, string>> = {
  "\u0627": "a", // ا
  "\u0623": "a", // أ
  "\u0625": "i", // إ
  "\u0622": "a", // آ
  "\u0671": "a", // ٱ
  "\u0628": "b", // ب
  "\u062A": "t", // ت
  "\u062B": "th", // ث
  "\u062C": "j", // ج
  "\u062D": "h", // ح
  "\u062E": "kh", // خ
  "\u062F": "d", // د
  "\u0630": "dh", // ذ
  "\u0631": "r", // ر
  "\u0632": "z", // ز
  "\u0633": "s", // س
  "\u0634": "sh", // ش
  "\u0635": "s", // ص
  "\u0636": "d", // ض
  "\u0637": "t", // ط
  "\u0638": "z", // ظ
  "\u0639": "a", // ع
  "\u063A": "gh", // غ
  "\u0641": "f", // ف
  "\u0642": "q", // ق
  "\u0643": "k", // ك
  "\u0644": "l", // ل
  "\u0645": "m", // م
  "\u0646": "n", // ن
  "\u0647": "h", // ه
  "\u0648": "w", // و
  "\u064A": "y", // ي
  "\u0629": "a", // ة
  "\u0649": "a", // ى
  "\u0626": "y", // ئ
  "\u0624": "w", // ؤ
  "\u0621": "", // ء
  // Common Persian / Urdu / Kurdish letters
  "\u067E": "p", // پ
  "\u0686": "ch", // چ
  "\u0698": "zh", // ژ
  "\u06AF": "g", // گ
  "\u06A9": "k", // ک
  "\u06CC": "y", // ی
  "\u06D2": "e", // ے
  "\u06BE": "h", // ھ
  "\u06C1": "h", // ہ
  "\u06C3": "a", // ۃ
  "\u0679": "t", // ٹ
  "\u0688": "d", // ڈ
  "\u0691": "r", // ڑ
  "\u06BA": "n", // ں
  "\u06A4": "v", // ڤ
  "\u06AD": "ng", // ڭ
  "\u06C6": "o", // ۆ
  "\u06C7": "u", // ۇ
  "\u06D0": "e", // ې
  "\u06D5": "a", // ە
};

/**
 * Short-vowel diacritics. They are not kept as marks; when the input is
 * vocalised they contribute their vowel sound, so مُحَمَّد -> "muhammad"
 * instead of "mhmd". Unvocalised text is unaffected.
 */
const VOWEL_MAP: Readonly<Record<string, string>> = {
  "\u064B": "an", // ً fathatan
  "\u064C": "un", // ٌ dammatan
  "\u064D": "in", // ٍ kasratan
  "\u064E": "a", // َ fatha
  "\u064F": "u", // ُ damma
  "\u0650": "i", // ِ kasra
  "\u0670": "a", // ٰ superscript alef
};

const SHADDA = "\u0651"; // ّ doubles the previous consonant
const TATWEEL = "\u0640"; // ـ

/** Latin letters NFKD does not decompose into ASCII. */
const LATIN_MAP: Readonly<Record<string, string>> = {
  ß: "ss",
  æ: "ae",
  Æ: "Ae",
  œ: "oe",
  Œ: "Oe",
  ø: "o",
  Ø: "O",
  đ: "d",
  Đ: "D",
  ł: "l",
  Ł: "L",
  þ: "th",
  Þ: "Th",
  ð: "d",
  Ð: "D",
};

function assertString(value: unknown, name: string): asserts value is string {
  if (typeof value !== "string") {
    throw new TypeError(`${name} must be a string, got ${typeof value}`);
  }
}

/** Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits -> 0-9. */
function convertDigits(text: string): string {
  return text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const code = ch.charCodeAt(0);
    const zero = code <= 0x0669 ? 0x0660 : 0x06f0;
    return String(code - zero);
  });
}

function isArabicMark(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x064b && code <= 0x065f) || // tanwin, harakat, shadda, hamza marks
    code === 0x0670 || // superscript alef
    (code >= 0x06d6 && code <= 0x06ed) // Quranic annotation marks
  );
}

/**
 * Transliterate Arabic letters to Latin, keeping spaces, punctuation and
 * Latin text untouched. Diacritics are dropped (short vowels contribute
 * their sound, shadda doubles the previous consonant), tatweel is removed
 * and Arabic-Indic digits become Western digits.
 *
 * @example
 * transliterateArabic("مُحَمَّد في القاهرة ٢٠٢٦");
 * // "muhammad fy alqahra 2026"
 */
export function transliterateArabic(input: string): string {
  assertString(input, "input");
  const text = convertDigits(input.normalize("NFC"));
  let out = "";
  let lastConsonant = "";
  let prevChar = "";
  // A short vowel is held back one step: in مُحَمَّد the fatha is encoded
  // before the shadda but pronounced after the doubled consonant (mma).
  let pendingVowel = "";
  let shaddaApplied = false;
  // مرحبًا / كِتَاب / فِي: after a short vowel (or fathatan) the matching
  // long-vowel carrier letter is silent, so fatha+alef is "a", not "aa".
  let skipNextCarrier = "";

  const flushVowel = (): void => {
    out += pendingVowel;
    pendingVowel = "";
  };

  for (const ch of text) {
    if (ch === TATWEEL) {
      // elongation only; keep state so a following shadda still works
    } else if (ch === SHADDA) {
      if (!shaddaApplied) out += lastConsonant;
      shaddaApplied = true;
      flushVowel();
    } else if (ch in VOWEL_MAP) {
      flushVowel();
      if (prevChar === "\u0629") {
        // ةَ / ةً are pronounced "ta" / "tan", and ة already emitted "a"
        pendingVowel = `t${VOWEL_MAP[ch]}`;
      } else if (
        ch === "\u064B" &&
        (prevChar === "\u0627" || prevChar === "\u0649")
      ) {
        // كتاباً (alef before fathatan): the alef already supplies the "a"
        pendingVowel = "n";
      } else {
        pendingVowel = VOWEL_MAP[ch];
      }
      skipNextCarrier =
        ch === "\u064B" || ch === "\u064E"
          ? "\u0627\u0649" // alef / alef maksura
          : ch === "\u064F"
            ? "\u0648" // waw after damma
            : ch === "\u0650"
              ? "\u064A" // yeh after kasra
              : "";
    } else if (isArabicMark(ch)) {
      // sukun and remaining marks: dropped
      flushVowel();
    } else if (ch in ARABIC_MAP) {
      if (skipNextCarrier.includes(ch)) {
        skipNextCarrier = "";
      } else {
        flushVowel();
        const mapped = ARABIC_MAP[ch];
        out += mapped;
        lastConsonant = mapped;
        shaddaApplied = false;
        skipNextCarrier = "";
      }
    } else {
      flushVowel();
      out += ch;
      skipNextCarrier = "";
      if (!/[a-zA-Z0-9]/.test(ch)) lastConsonant = "";
    }
    prevChar = ch;
  }
  flushVowel();
  return out;
}

/** Remove diacritics/tatweel but keep Arabic letters (preserveArabic path). */
function stripArabicMarks(input: string): string {
  let out = "";
  for (const ch of input.normalize("NFC")) {
    if (ch !== TATWEEL && !isArabicMark(ch)) out += ch;
  }
  return convertDigits(out);
}

/** Fold a word for stopword matching: case, marks, tatweel and alef/yeh spellings. */
function foldWord(word: string): string {
  let out = "";
  for (const ch of word.normalize("NFC")) {
    if (ch !== TATWEEL && !isArabicMark(ch)) out += ch;
  }
  return out
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Words for stopword matching: letters, marks and digits, with inner apostrophes (don't). */
const WORD_PATTERN = /[\p{L}\p{M}\p{N}]+(?:['\u2019][\p{L}\p{M}\p{N}]+)*/gu;

function removeStopwords(text: string, stopwords: true | readonly string[]): string {
  const list = stopwords === true ? DEFAULT_STOPWORDS : stopwords;
  const folded = new Set<string>();
  for (const word of list) {
    if (typeof word !== "string" || word.trim() === "") {
      throw new TypeError("stopwords entries must be non-empty strings");
    }
    folded.add(foldWord(word.trim()));
  }
  const words = text.match(WORD_PATTERN) ?? [];
  // Keep the text as it is when nothing would be left.
  if (words.length === 0 || words.every((w) => folded.has(foldWord(w)))) return text;
  return text.replace(WORD_PATTERN, (w) => (folded.has(foldWord(w)) ? " " : w));
}

/** café -> cafe, straße -> strasse; Arabic characters are left alone. */
function stripLatinAccents(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0x0600 && code <= 0x06ff) {
      out += ch;
    } else if (ch in LATIN_MAP) {
      out += LATIN_MAP[ch];
    } else {
      out += ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    }
  }
  return out;
}

function truncate(slug: string, maxLength: number, separator: string): string {
  if (slug.length <= maxLength) return slug;
  let cut = slug.slice(0, maxLength);
  const endsAtBoundary =
    separator !== "" && (slug[maxLength] === separator || cut.endsWith(separator));
  if (separator !== "" && !endsAtBoundary) {
    const idx = cut.lastIndexOf(separator);
    if (idx > 0) cut = cut.slice(0, idx);
  }
  while (separator !== "" && cut.endsWith(separator)) {
    cut = cut.slice(0, -separator.length);
  }
  return cut;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function applyReplacements(
  text: string,
  replacements: Record<string, string>,
): string {
  if (!isPlainRecord(replacements)) {
    throw new TypeError(
      "replacements must be a plain object mapping strings to strings",
    );
  }
  const entries = Object.entries(replacements);
  const lookup = new Map<string, string>();
  const keys: string[] = [];
  for (const [key, value] of entries) {
    if (key.length === 0) {
      throw new TypeError("replacements keys must be non-empty strings");
    }
    if (typeof value !== "string") {
      throw new TypeError(
        `replacements[${JSON.stringify(key)}] must be a string, got ${typeof value}`,
      );
    }
    lookup.set(key, value);
    keys.push(key);
  }
  if (keys.length === 0) return text;
  keys.sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
    "g",
  );
  return text.replace(pattern, (match) => lookup.get(match) ?? match);
}

/**
 * Convert Arabic or mixed Arabic/Latin text into a URL-safe slug.
 *
 * @example
 * arabicSlug("مرحبا بالعالم");               // "mrhba-balaalm"
 * arabicSlug("القاهرة ٢٠٢٦");                // "alqahra-2026"
 * arabicSlug("Hello مرحبا World");            // "hello-mrhba-world"
 * arabicSlug("مرحبا بالعالم", { preserveArabic: true }); // "مرحبا-بالعالم"
 * arabicSlug("مرحبا بالعالم", { separator: "_" });       // "mrhba_balaalm"
 * arabicSlug("مرحبا بالعالم", { maxLength: 8 });         // "mrhba"
 * arabicSlug("رحلة إلى القاهرة", { stopwords: true });   // "rhla-alqahra"
 */
export function arabicSlug(input: string, options: ArabicSlugOptions = {}): string {
  assertString(input, "input");
  if (options === null || typeof options !== "object") {
    throw new TypeError("options must be an object");
  }

  const {
    separator = "-",
    lowercase = true,
    maxLength,
    preserveArabic = false,
    replacements,
    stopwords = false,
  } = options;

  if (typeof separator !== "string") {
    throw new TypeError(`separator must be a string, got ${typeof separator}`);
  }
  if (/[a-zA-Z0-9\u0600-\u06FF]/.test(separator)) {
    throw new TypeError("separator must not contain letters or digits");
  }
  if (typeof lowercase !== "boolean") {
    throw new TypeError(`lowercase must be a boolean, got ${typeof lowercase}`);
  }
  if (typeof preserveArabic !== "boolean") {
    throw new TypeError(
      `preserveArabic must be a boolean, got ${typeof preserveArabic}`,
    );
  }
  if (
    maxLength !== undefined &&
    (!Number.isInteger(maxLength) || maxLength < 0)
  ) {
    throw new RangeError("maxLength must be a non-negative integer");
  }

  if (options.fallback !== undefined) assertString(options.fallback, "fallback");
  if (typeof stopwords !== "boolean" && !Array.isArray(stopwords)) {
    throw new TypeError("stopwords must be a boolean or an array of strings");
  }

  // Stopwords are matched on the original words, before replacements and transliteration.
  const words =
    stopwords === false ? input : removeStopwords(input, stopwords);
  const source =
    replacements !== undefined ? applyReplacements(words, replacements) : words;

  let text = preserveArabic
    ? stripArabicMarks(source)
    : transliterateArabic(source);
  text = text.replace(/&/g, preserveArabic ? " و " : " and ");
  text = text.replace(/['\u2018\u2019`\u00B4]/g, ""); // don't -> dont
  text = stripLatinAccents(text);
  if (lowercase) text = text.toLowerCase();

  const tokenPattern = preserveArabic
    ? /[a-zA-Z0-9\u0621-\u064A\u066E-\u06D3]+/g
    : /[a-zA-Z0-9]+/g;
  const tokens = text.match(tokenPattern) ?? [];
  const slug = tokens.join(separator);

  const result = maxLength === undefined ? slug : truncate(slug, maxLength, separator);
  return result === "" && options.fallback !== undefined
    ? arabicSlug(options.fallback, { ...options, fallback: undefined })
    : result;
}

/**
 * Return `base` if it is free, otherwise append `-2`, `-3`, ... until it is.
 * Comparison with `existing` ignores case.
 *
 * @throws TypeError if `base` is empty, or an argument is invalid.
 * @example
 * makeUniqueSlug("my-post", ["My-Post", "my-post-2"]); // "my-post-3"
 */
export function makeUniqueSlug(
  base: string,
  existing: Iterable<string>,
  options: Pick<ArabicSlugOptions, "separator"> = {},
): string {
  assertString(base, "base");
  if (base === "") {
    throw new TypeError("base must not be empty");
  }
  // A plain string is iterable too, but passing one is almost certainly a mistake.
  if (
    typeof existing !== "object" ||
    existing === null ||
    typeof existing[Symbol.iterator] !== "function"
  ) {
    throw new TypeError("existing must be an iterable of strings");
  }
  if (options === null || typeof options !== "object") {
    throw new TypeError("options must be an object");
  }
  const { separator = "-" } = options;
  assertString(separator, "separator");
  if (/[a-zA-Z0-9\u0600-\u06FF]/.test(separator)) {
    throw new TypeError("separator must not contain letters or digits");
  }

  const taken = new Set<string>();
  for (const slug of existing) {
    assertString(slug, "existing entry");
    taken.add(slug.toLowerCase());
  }

  let candidate = base;
  for (let n = 2; taken.has(candidate.toLowerCase()); n++) {
    candidate = `${base}${separator}${n}`;
  }
  return candidate;
}

/** Alias for {@link arabicSlug}. */
export const slugifyArabic = arabicSlug;

export default arabicSlug;
