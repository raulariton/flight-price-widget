import { execFileSync } from "node:child_process";
import { readFileSync, appendFileSync } from "node:fs";

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
let changedFiles;

if (process.env.GITHUB_EVENT_NAME === "workflow_dispatch") {
  const inputs = event.inputs ?? {};
  const output = process.env.GITHUB_OUTPUT;
  appendFileSync(
    output,
    `backend=${String(inputs.force_backend) === "true"}\nfrontend=${String(inputs.force_frontend) === "true"}\n`,
  );
  process.exit(0);
}

let base = event.before;
let baseExists = false;
if (base && !/^0+$/.test(base)) {
  try {
    execFileSync("git", ["cat-file", "-e", `${base}^{commit}`], {
      stdio: "ignore",
    });
    baseExists = true;
  } catch {
    baseExists = false;
  }
}
if (!baseExists) {
  base = execFileSync("git", ["merge-base", "origin/main", "HEAD"], {
    encoding: "utf8",
  }).trim();
}

changedFiles = execFileSync("git", ["diff", "--name-only", base, "HEAD"], {
  encoding: "utf8",
})
  .split(/\r?\n/)
  .filter(Boolean);

appendFileSync(
  process.env.GITHUB_OUTPUT,
  `backend=${changedFiles.some((file) => file.startsWith("backend/"))}\nfrontend=${changedFiles.some((file) => file.startsWith("frontend/"))}\n`,
);
