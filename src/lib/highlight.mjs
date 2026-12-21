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
  });
}
