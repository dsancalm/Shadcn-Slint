// Prepares the next release: writes its notes to the file given as argument and
// prints `tag=<version>` for GITHUB_OUTPUT. Prints nothing if no feat, fix or
// breaking change has touched a component since the last release. Needs the
// whole git history and its tags.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { registryIndex } from "../src/lib/registry.mjs";
import { nextVersion, releaseNotes, titlesFrom } from "../src/lib/release.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

const last = git("tag", "--merged", "HEAD", "--sort=-v:refname").split("\n").find((t) => /^v\d+\.\d+\.\d+$/.test(t));
const titles = titlesFrom(git("log", "--first-parent", "--format=%s%x1f%b%x1e", last ? `${last}..HEAD` : "HEAD", "--", ":(glob)registry/**/*.slint"));

const version = nextVersion(last, titles);

if (version) {
  writeFileSync(process.argv[2], releaseNotes({ last, version, titles, slintVersion: registryIndex.slintVersion }));
  console.log(`tag=${version}`);
}
