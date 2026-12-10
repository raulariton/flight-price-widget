import test from "node:test";
import assert from "node:assert/strict";
import {
  incrementPrereleaseVersion,
  nextFlutterVersion,
  nextStableVersion,
} from "./versioning.mjs";

test("patch releases increment only the patch and Flutter build numbers", () => {
  assert.equal(nextStableVersion("0.4.2", "patch"), "0.4.3");
  assert.equal(nextFlutterVersion("1.0.2+14", "patch"), "1.0.3+15");
});

test("minor releases increment the minor and reset the patch", () => {
  assert.equal(nextStableVersion("0.4.2", "minor"), "0.5.0");
  assert.equal(nextFlutterVersion("1.4.2+14", "minor"), "1.5.0+15");
});

test("prerelease sequence increments by component commit count", () => {
  assert.equal(incrementPrereleaseVersion("1.2.0-beta.3+8", 0), "1.2.0-beta.3");
  assert.equal(incrementPrereleaseVersion("1.2.0-beta.3+8", 2), "1.2.0-beta.5");
});

test("rejects prerelease versions without a numeric sequence", () => {
  assert.throws(
    () => incrementPrereleaseVersion("1.2.0-beta", 1),
    /must end in a numeric sequence/,
  );
});
