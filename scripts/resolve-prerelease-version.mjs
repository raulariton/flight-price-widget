import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { incrementPrereleaseVersion, parseVersion } from "./versioning.mjs";

const component = process.argv[2];
const manifestPath =
  component === "backend"
    ? "backend/package.json"
    : component === "frontend"
      ? "frontend/pubspec.yaml"
      : undefined;

if (!manifestPath) {
  throw new Error(
    "Usage: node scripts/resolve-prerelease-version.mjs <backend|frontend>",
  );
}

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function readVersion(content) {
  if (component === "backend") {
    return JSON.parse(content).version;
  }
  return /^version:\s*([^\s#]+)/m.exec(content)?.[1];
}

function readAtCommit(commit) {
  return readVersion(git(["show", `${commit}:${manifestPath}`]));
}

const currentVersion = readVersion(readFileSync(manifestPath, "utf8"));
const allowStable = process.env.ALLOW_STABLE_VERSION === "true";
if (allowStable && !parseVersion(currentVersion).prerelease) {
  console.log(currentVersion.split("+")[0]);
  process.exit(0);
}

const mergeBase = git(["merge-base", "origin/main", "HEAD"]);
const componentCommits = git([
  "rev-list",
  "--first-parent",
  "--reverse",
  `${mergeBase}..HEAD`,
  "--",
  component,
])
  .split(/\r?\n/)
  .filter(Boolean);

const anchorIndex = componentCommits.findIndex((commit) => {
  const version = readAtCommit(commit);
  return version && parseVersion(version).prerelease;
});

if (anchorIndex === -1) {
  throw new Error(
    `Set a prerelease version ending in a number (for example 1.1.0-dev.0) in ${manifestPath} in the first development commit.`,
  );
}

const anchorCommit = componentCommits[anchorIndex];
const anchorVersion = readAtCommit(anchorCommit);
if (currentVersion !== anchorVersion) {
  throw new Error(
    `${manifestPath} changed after its initial development prerelease. Keep the manifest version fixed on development branches; the artifact version is derived from component commits.`,
  );
}

const componentCommitsSinceAnchor = git([
  "log",
  "--first-parent",
  "--format=%H",
  `${anchorCommit}^..HEAD`,
  "--",
  component,
])
  .split(/\r?\n/)
  .filter(Boolean);

if (componentCommitsSinceAnchor.length === 0) {
  throw new Error(`Could not count ${component} commits since its prerelease.`);
}

console.log(
  incrementPrereleaseVersion(
    anchorVersion,
    componentCommitsSinceAnchor.length - 1,
  ),
);
