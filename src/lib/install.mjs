import { absoluteUrl } from "./url.mjs";

/** Shell loop that downloads registry files into ui/, skipping the ones already there. */
export function curlInstall(paths) {
  return `base=${absoluteUrl("r/files")}
for f in ${paths.join(" \\\n         ")}; do
  [ -e "ui/$f" ] || curl -fsSL --create-dirs -o "ui/$f" "$base/$f"
done`;
}
