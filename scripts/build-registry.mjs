// Publishes the slintcn registry under public/ so the site can serve
// `npx slintcn add https://<site>/r/<name>.json` (shadcn-style remote install).
// Uses the package's own `slintcn build`, so the JSON shape matches its CLI.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "public");
rmSync(path.join(out, "r"), { recursive: true, force: true });
execFileSync(process.execPath, [path.join("node_modules", "slintcn", "bin", "slintcn.mjs"), "build", "-o", out], { stdio: "inherit" });
