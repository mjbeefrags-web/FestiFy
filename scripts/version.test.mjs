import assert from "node:assert/strict";
import { test } from "node:test";
import { bumped, nextRelease } from "./version.mjs";

test("an ordinary push is the next small number after what is out", () => {
  assert.equal(nextRelease("3.5.0", ["v3.4.0", "v3.5.0"]), "3.5.1");
  assert.equal(nextRelease("3.5.0", ["v3.5.9", "v3.5.10", "v3.5.0"]), "3.5.11"); // the files stay at 3.5.0: nothing is written back
});
test("a bigger number written in the files wins", () => {
  assert.equal(nextRelease("3.6.0", ["v3.5.12"]), "3.6.0");
  assert.equal(nextRelease("4.0.0", ["v3.9.9"]), "4.0.0");
});
test("tags that aren't versions don't count, and the very first release is what the files say", () => {
  assert.equal(nextRelease("1.0.0", []), "1.0.0");
  assert.equal(nextRelease("3.5.0", ["v3.5.0", "nightly", "v9-beta", ""]), "3.5.1");
});
test("choosing a bigger number", () => {
  assert.equal(bumped("3.5.4", "patch"), "3.5.5");
  assert.equal(bumped("3.5.4", "minor"), "3.6.0");
  assert.equal(bumped("3.5.4", "major"), "4.0.0");
  assert.equal(bumped("3.5.4", "3.9.0"), "3.9.0");
  assert.throws(() => bumped("3.5.4", "huge"));
});
