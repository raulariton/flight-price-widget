import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import {
  nextFlutterVersion,
  nextStableVersion,
  parseVersion,
} from "./versioning.mjs";

const preMergeBaseSha = process.env.VERSION_BASE_SHA;
const bump = process.env.VERSION_BUMP;
const backendChanged = process.env.BACKEND_CHANGED === "true";
const frontendChanged = process.env.FRONTEND_CHANGED === "true";

if (!preMergeBaseSha || !["patch", "minor"].includes(bump)) {
  throw new Error(
    "VERSION_BASE_SHA and a patch/minor VERSION_BUMP are required.",
  );
}

const latestMainSha = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();

function gitShow(commit, path) {
  return execFileSync("git", ["show", `${commit}:${path}`], {
    encoding: "utf8",
  });
}

function getStableBaseVersion(path, readVersion) {
  const latestMainVersion = readVersion(gitShow(latestMainSha, path));
  if (!latestMainVersion) {
    throw new Error(`Could not find version in ${path} on main.`);
  }
  if (!parseVersion(latestMainVersion).prerelease) {
    return latestMainVersion;
  }

  const preMergeVersion = readVersion(gitShow(preMergeBaseSha, path));
  if (!preMergeVersion || parseVersion(preMergeVersion).prerelease) {
    throw new Error(`Could not find a stable base version for ${path}.`);
  }
  return preMergeVersion;
}

const outputs = [];
const filesToStage = [];

if (backendChanged) {
  const baseVersion = getStableBaseVersion(
    "backend/package.json",
    (content) => JSON.parse(content).version,
  );
  const version = nextStableVersion(baseVersion, bump);
  const currentPackage = JSON.parse(
    readFileSync("backend/package.json", "utf8"),
  );
  currentPackage.version = version;
  writeFileSync(
    "backend/package.json",
    `${JSON.stringify(currentPackage, null, 2)}\n`,
  );

  const lock = JSON.parse(readFileSync("backend/package-lock.json", "utf8"));
  lock.version = version;
  if (!lock.packages?.[""]) {
    throw new Error(
      "backend/package-lock.json is missing its root package entry.",
    );
  }
  lock.packages[""].version = version;
  writeFileSync(
    "backend/package-lock.json",
    `${JSON.stringify(lock, null, 2)}\n`,
  );

  outputs.push(`backend_version=${version}`);
  filesToStage.push("backend/package.json", "backend/package-lock.json");
}

if (frontendChanged) {
  const baseVersion = getStableBaseVersion(
    "frontend/pubspec.yaml",
    (content) => /^version:\s*([^\s#]+)/m.exec(content)?.[1],
  );
  if (!baseVersion) {
    throw new Error(
      "Could not find frontend version in the base pubspec.yaml.",
    );
  }
  const version = nextFlutterVersion(baseVersion, bump);
  const pubspec = readFileSync("frontend/pubspec.yaml", "utf8");
  if (!/^version:\s*[^\r\n]+/m.test(pubspec)) {
    throw new Error("Could not find version in frontend/pubspec.yaml.");
  }
  writeFileSync(
    "frontend/pubspec.yaml",
    pubspec.replace(/^version:\s*[^\r\n]+/m, `version: ${version}`),
  );

  outputs.push(`frontend_version=${version}`);
  filesToStage.push("frontend/pubspec.yaml");
}

if (filesToStage.length === 0) {
  throw new Error("No component versions were selected for release.");
}

appendFileSync(process.env.GITHUB_OUTPUT, `${outputs.join("\n")}\n`);
appendFileSync(
  process.env.GITHUB_OUTPUT,
  `files_to_stage=${filesToStage.join(" ")}\n`,
);
