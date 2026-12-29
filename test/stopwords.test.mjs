import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { describe, test } from "node:test";

import { arabicSlug, DEFAULT_STOPWORDS } from "../dist/esm/index.js";

// Fabricated titles only.
describe("arabicSlug: stopwords", () => {
  test("is off by default", () => {
    assert.equal(arabicSlug("رحلة إلى القاهرة"), "rhla-ila-alqahra");
    assert.equal(arabicSlug("رحلة إلى القاهرة", { stopwords: false }), "rhla-ila-alqahra");
  });

  test("true drops built-in Arabic and English filler words", () => {
    assert.equal(arabicSlug("رحلة إلى القاهرة", { stopwords: true }), "rhla-alqahra");
    assert.equal(arabicSlug("أخبار من مصر في عام ٢٠٢٦", { stopwords: true }), "akhbar-msr-aam-2026");
    assert.equal(arabicSlug("The Best of Cairo and Giza", { stopwords: true }), "best-cairo-giza");
    assert.equal(arabicSlug("Hello مرحبا in the world", { stopwords: true }), "hello-mrhba-world");
  });

  test("matches the original words before transliteration", () => {
    // في transliterates to "fy", which is not a stopword itself.
    assert.equal(arabicSlug("رحلة في مصر", { stopwords: true }), "rhla-msr");
    assert.equal(arabicSlug("fy msr", { stopwords: true }), "fy-msr");
    // A whole word only: والقاهرة keeps its attached و.
    assert.equal(arabicSlug("الجيزة والقاهرة", { stopwords: true }), "aljyza-walqahra");
  });

  test("ignores case, diacritics, tatweel and alef/yeh spellings", () => {
    assert.equal(arabicSlug("THE Cairo GUIDE", { stopwords: true }), "cairo-guide");
    assert.equal(arabicSlug("مُحَمَّد فِي القاهرة", { stopwords: true }), "muhammad-alqahra");
    assert.equal(arabicSlug("رحلة فـــي مصر", { stopwords: true }), "rhla-msr");
    assert.equal(arabicSlug("رحلة الى القاهرة", { stopwords: true }), "rhla-alqahra");
    assert.equal(arabicSlug("رحلة فى مصر", { stopwords: true }), "rhla-msr");
    assert.equal(arabicSlug("Café de Paris", { stopwords: ["CAFE", "de"] }), "paris");
  });

  test("accepts a custom list, which replaces the built-in one", () => {
    assert.equal(arabicSlug("أخبار اليوم في مصر", { stopwords: ["اليوم"] }), "akhbar-fy-msr");
    assert.equal(arabicSlug("The Best of Cairo", { stopwords: ["best"] }), "the-of-cairo");
    assert.equal(arabicSlug("don't stop now", { stopwords: ["don't"] }), "stop-now");
    assert.equal(arabicSlug("Cairo guide", { stopwords: [] }), "cairo-guide");
  });

  test("never empties the slug: keeps every word when all are stopwords", () => {
    assert.equal(arabicSlug("في من", { stopwords: true }), "fy-mn");
    assert.equal(arabicSlug("The", { stopwords: true }), "the");
    assert.equal(arabicSlug("!!!", { stopwords: true }), "");
    assert.equal(arabicSlug("!!!", { stopwords: true, fallback: "Untitled Post" }), "untitled-post");
  });

  test("works with the other options", () => {
    assert.equal(arabicSlug("رحلة إلى القاهرة", { stopwords: true, preserveArabic: true }), "رحلة-القاهرة");
    assert.equal(arabicSlug("The Best of Cairo", { stopwords: true, separator: "_", lowercase: false }), "Best_Cairo");
    assert.equal(arabicSlug("The Best of Cairo Guide", { stopwords: true, maxLength: 10 }), "best-cairo");
    assert.equal(arabicSlug("مدرسة في القاهرة", { stopwords: true, replacements: { مدرسة: "school" } }), "school-alqahra");
  });

  test("rejects invalid values", () => {
    for (const stopwords of ["yes", 1, null, {}, new Set(["the"])]) {
      assert.throws(() => arabicSlug("The Cairo", { stopwords }), TypeError);
    }
    for (const stopwords of [[1], [""], ["  "], ["the", null]]) {
      assert.throws(() => arabicSlug("The Cairo", { stopwords }), /stopwords entries must be non-empty strings/);
    }
  });

  test("exports the built-in list, frozen", () => {
    assert.ok(DEFAULT_STOPWORDS.includes("في"));
    assert.ok(DEFAULT_STOPWORDS.includes("the"));
    assert.ok(Object.isFrozen(DEFAULT_STOPWORDS));
  });

  test("CommonJS build has the option", () => {
    const require = createRequire(import.meta.url);
    const cjs = require("../dist/cjs/index.js");
    assert.equal(cjs.arabicSlug("رحلة إلى القاهرة", { stopwords: true }), "rhla-alqahra");
    assert.ok(Array.isArray(cjs.DEFAULT_STOPWORDS));
  });
});
