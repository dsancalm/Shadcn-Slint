import { createHighlighter } from "shiki";
import { readFileSync } from "node:fs";
import path from "node:path";

const slint = JSON.parse(readFileSync(path.join(process.cwd(), "src/lib/slint.tmLanguage.json"), "utf8"));

const highlighter = await createHighlighter({
  themes: ["github-light", "github-dark-default"],
  langs: [slint, "bash", "json", "rust", "toml", "powershell"],
});

/** Dual-theme HTML: light colours inline, dark ones in --shiki-dark. */
export function highlight(code, lang = "slint") {
  return highlighter.codeToHtml(code.replace(/\n$/, ""), {
    lang,
    themes: { light: "github-light", dark: "github-dark-default" },
    defaultColor: "light",
    // github-light's keyword red is 4.38:1 on the light code background; GitHub's newer red passes AA.
    colorReplacements: { "github-light": { "#d73a49": "#cf222e" } },
  });
}
