// Version and notes of a release, from the titles of the pull requests merged since the last one.
import { repo } from "./url.mjs";

const TITLE = /^(\w+)(?:\([^)]*\))?(!)?: (.+)$/;
const TYPES = ["feat", "fix", "docs", "refactor", "test", "ci", "chore"];

/** Pull request titles (with their number) from `git log --first-parent --format=%s%x1f%b%x1e`. */
export function titlesFrom(log) {
  return log.split("\x1e").map((c) => c.trim()).filter(Boolean).map((commit) => {
    const [subject, body = ""] = commit.split("\x1f");
    // A merge commit has the title in its body; a squash or a direct push, in its subject.
    const pr = subject.match(/^Merge pull request #(\d+) /)?.[1];
    const title = pr && body.trim().split("\n")[0];
    return title ? `${title} (#${pr})` : subject;
  });
}

const parse = (title) => {
  const [, word, breaking, text] = title.match(TITLE) ?? [];
  if (breaking) return { text, group: "breaking" };
  const type = word?.toLowerCase();
  // Known types only: «Tema: color de tema» is a title, not a type.
  if (!TYPES.includes(type)) return { text: title, group: "other" };
  return { text, group: type === "feat" || type === "fix" ? type : "other" };
};

/** The version after `last` (a tag, or undefined before the first release). In 0.x a breaking change bumps the minor. Undefined if nothing is breaking, feat or fix: those changes wait for the next version. */
export function nextVersion(last, titles) {
  if (!last) return "v0.1.0";
  const [major, minor, patch] = last.slice(1).split(".").map(Number);
  const groups = new Set(titles.map((t) => parse(t).group));
  if (groups.has("breaking") && major > 0) return `v${major + 1}.0.0`;
  if (groups.has("breaking") || groups.has("feat")) return `v${major}.${minor + 1}.0`;
  if (groups.has("fix")) return `v${major}.${minor}.${patch + 1}`;
}

const HEADINGS = { breaking: "Cambios que rompen", feat: "Novedades", fix: "Arreglos", other: "Otros cambios" };

/** The release notes, in Markdown. */
export function releaseNotes({ last, version, titles, slintVersion }) {
  const entries = titles.map(parse);
  const sections = Object.entries(HEADINGS).flatMap(([group, heading]) => {
    const lines = entries.filter((e) => e.group === group).map((e) => `- ${e.text}`);
    return lines.length ? [`## ${heading}\n\n${lines.join("\n")}`] : [];
  });
  return [
    `Descarga \`shadcn-slint.zip\` y copia su carpeta \`ui/\` en tu proyecto. Necesita Slint ${slintVersion}. Si has modificado algún componente, compáralo antes de sobrescribirlo.`,
    ...sections,
    ...(last ? [`[Todos los cambios en el código](${repo}/compare/${last}...${version})`] : []),
  ].join("\n\n") + "\n";
}
