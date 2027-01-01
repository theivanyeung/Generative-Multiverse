// Takes a world's own logic straight out of its page, so tests check what players get.
import { readFileSync } from "node:fs";

export function load(world, names) {
  const html = readFileSync(new URL(`../worlds/${world}/index.html`, import.meta.url), "utf8");
  const logic = html.split("/*logic*/")[1]?.split("/*end*/")[0];
  if (!logic) throw new Error(`${world} has no /*logic*/ ... /*end*/ part`);
  return new Function(`${logic};return{${names.join(",")}}`)();
}
