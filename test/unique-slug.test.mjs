import assert from "node:assert/strict";
import { test } from "node:test";

import { makeUniqueSlug } from "../dist/esm/index.js";

test("returns base when it is free", () => {
  assert.equal(makeUniqueSlug("demo-post", []), "demo-post");
});

test("appends the next free number", () => {
  assert.equal(makeUniqueSlug("demo-post", ["demo-post"]), "demo-post-2");
  assert.equal(makeUniqueSlug("demo-post", new Set(["demo-post", "demo-post-2"])), "demo-post-3");
});

test("ignores the casing of existing entries", () => {
  assert.equal(makeUniqueSlug("demo-post", ["Demo-Post", "DEMO-POST-2"]), "demo-post-3");
});

test("respects a custom separator", () => {
  assert.equal(makeUniqueSlug("demo_post", ["demo_post"], { separator: "_" }), "demo_post_2");
});

test("rejects invalid input", () => {
  assert.throws(() => makeUniqueSlug("", []), TypeError);
  assert.throws(() => makeUniqueSlug(5, []), TypeError);
  assert.throws(() => makeUniqueSlug("demo", "demo"), TypeError);
  assert.throws(() => makeUniqueSlug("demo", null), TypeError);
  assert.throws(() => makeUniqueSlug("demo", [5]), TypeError);
  assert.throws(() => makeUniqueSlug("demo", [], null), TypeError);
  assert.throws(() => makeUniqueSlug("demo", [], { separator: "x" }), TypeError);
  assert.throws(() => makeUniqueSlug("demo", [], { separator: "م" }), TypeError);
});
