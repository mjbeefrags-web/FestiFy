const assert = require("node:assert/strict");
const test = require("node:test");
const { Streak, afterFailedLoad, afterGraphicsCrash, afterPageCrash, isSafe, sleptThrough } = require("../src/recovery.js");

test("one crash reloads the page", () => {
  assert.equal(afterPageCrash({ repeated: false, safe: false }), "reload");
  assert.equal(afterPageCrash({ repeated: false, safe: true }), "reload");
});

test("crash after crash turns the graphics card off, and then says so instead of looping", () => {
  assert.equal(afterPageCrash({ repeated: true, safe: false }), "safe");
  assert.equal(afterPageCrash({ repeated: true, safe: true }), "explain");
  assert.equal(afterGraphicsCrash({ repeated: false, safe: false }), "nothing");
  assert.equal(afterGraphicsCrash({ repeated: true, safe: false }), "safe");
  assert.equal(afterGraphicsCrash({ repeated: true, safe: true }), "nothing");
});

test("only crashes close together count as a streak", () => {
  const close = new Streak(3, 1000);
  assert.deepEqual([0, 100, 200].map((t) => close.hit(t)), [false, false, true]);
  const apart = new Streak(3, 1000);
  assert.deepEqual([0, 5000, 10000, 15000].map((t) => apart.hit(t)), [false, false, false, false]);
});

test("a computer going to sleep isn't a fault", () => {
  assert.equal(afterFailedLoad(-331), "later"); // ERR_NETWORK_IO_SUSPENDED
  assert.equal(afterFailedLoad(-3), "ignore");
  assert.equal(afterFailedLoad(-102), "retry"); // ERR_CONNECTION_REFUSED
  assert.equal(sleptThrough(0, 8000, 8100), false);
  assert.equal(sleptThrough(0, 8000, 6 * 3600 * 1000), true);
});

test("a new version tries the graphics card again", () => {
  assert.equal(isSafe("3.8.1", "3.8.1"), true);
  assert.equal(isSafe("3.8.1", "3.9.0"), false);
  assert.equal(isSafe(null, "3.8.1"), false);
});
