import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildAbout,
  buildFooter,
  buildHeader,
  buildLanguages,
  buildLink,
  buildProject,
  buildProjectsHeading,
  buildStack,
  buildStats,
  buildStreak,
} from "./lib/cards.mjs";
import { loadGitHubData } from "./lib/data.mjs";
import { fontFace } from "./lib/font.mjs";
import { portraitLevels } from "./lib/portrait.mjs";
import { assertSvg, motion, svgDocument } from "./lib/svg.mjs";
import { esc, themes } from "./lib/theme.mjs";

const profileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const repoRoot = path.resolve(profileDir, "..");
const cardsDir = path.join(profileDir, "cards");

const config = JSON.parse(await readFile(path.join(profileDir, "config.json"), "utf8"));
if ([...config.name].length > 8) {
  console.warn(`"${config.name}" is longer than 8 letters. The header grid may clip it.`);
}

const data = await loadGitHubData(profileDir);
const levels = await portraitLevels(profileDir, config.portrait);

function cardsFor(theme) {
  return [
    buildHeader(theme, config, levels),
    buildAbout(theme, config),
    buildStack(theme, config),
    buildStats(theme, data),
    buildLanguages(theme, data),
    buildStreak(theme, data),
    buildProjectsHeading(theme),
    ...config.projects.map((project, index) => buildProject(theme, project, index)),
    ...config.links.map((link, index) => buildLink(theme, link, index, config.links.length)),
    buildFooter(theme),
  ];
}

function rowsOf(cards) {
  const rows = [];
  let index = 0;
  while (index < cards.length) {
    const layout = cards[index].layout;
    if (layout === "full") {
      rows.push([cards[index]]);
      index += 1;
      continue;
    }
    const row = [];
    while (index < cards.length && cards[index].layout === layout) row.push(cards[index++]);
    if (layout === "half") {
      for (let cursor = 0; cursor < row.length; cursor += 2) rows.push(row.slice(cursor, cursor + 2));
    } else {
      rows.push(row);
    }
  }
  return rows;
}

function widthFor(row) {
  if (row[0].layout === "full") return "100%";
  if (row[0].layout === "half") return "49%";
  if (row.length >= 4) return "23%";
  if (row.length === 3) return "32%";
  if (row.length === 2) return "49%";
  return "100%";
}

function picture(card, versions, width) {
  const alt = esc(card.title);
  const href = card.href ? esc(card.href) : "";
  const image = `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${card.file}-dark.svg?v=${versions.dark}" />
  <img src="profile/cards/${card.file}-light.svg?v=${versions.light}" width="${width}" alt="${alt}" />
</picture>`;
  return href ? `<a href="${href}">\n${image}\n</a>` : image;
}

await mkdir(cardsDir, { recursive: true });

const versions = {};
const lightCards = cardsFor(themes.light);

for (const theme of [themes.light, themes.dark]) {
  for (const card of cardsFor(theme)) {
    const scope = `c-${card.file}`;
    const svg = svgDocument({
      width: card.width ?? 1280,
      height: card.height ?? 420,
      theme,
      css: motion(scope, card.seconds ?? 12, card.drawLength),
      body: card.body,
      title: card.title,
      fontCss: await fontFace(`${card.strings.join("")} `),
      scope,
    });
    assertSvg(`${card.file}-${theme.id}`, svg);
    await writeFile(path.join(cardsDir, `${card.file}-${theme.id}.svg`), svg);
    versions[card.file] ??= {};
    versions[card.file][theme.id] = createHash("sha1").update(svg).digest("hex").slice(0, 8);
  }
}

const readme = `${rowsOf(lightCards)
  .map((row) => {
    const width = widthFor(row);
    return `<p>\n${row.map((card) => picture(card, versions[card.file], width)).join("\n")}\n</p>`;
  })
  .join("\n\n")}\n`;

await writeFile(path.join(repoRoot, "README.md"), readme);

const previewRows = rowsOf(lightCards)
  .map((row) => {
    const width = widthFor(row);
    const frames = ["dark", "light"]
      .map((mode) => {
        const images = row
          .map((card) => {
            const img = `<img class="card" style="width:${width}" src="profile/cards/${card.file}-${mode}.svg?v=${versions[card.file][mode]}" alt="${esc(card.title)}" />`;
            return card.href ? `<a href="${esc(card.href)}">${img}</a>` : img;
          })
          .join("");
        return `<div class="row">${images}</div>`;
      });
    return frames;
  });

const darkBlocks = previewRows.map((frames) => frames[0]).join("\n");
const lightBlocks = previewRows.map((frames) => frames[1]).join("\n");

const preview = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Profile card preview</title>
  <style>
    body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; }
    section { padding: 28px 16px 64px; }
    section.dark { background: #0d1117; color: #e6edf3; }
    section.light { background: #ffffff; color: #1f2328; }
    .col { width: min(936px, 100%); margin: 0 auto; }
    h1 { font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; margin: 0 0 8px; }
    p.note { margin: 0 0 20px; font-size: 13px; opacity: 0.75; }
    .row { display: flex; justify-content: space-between; align-items: flex-start; margin: 0 0 8px; }
    .row a { display: block; line-height: 0; }
    img.card { display: block; height: auto; flex: 0 0 auto; }
  </style>
</head>
<body>
  <section class="dark">
    <div class="col">
      <h1>Dark</h1>
      <p class="note">GitHub profile width, 936px. ${data.sample ? "Sample data." : "Live GitHub data."}</p>
      ${darkBlocks}
    </div>
  </section>
  <section class="light">
    <div class="col">
      <h1>Light</h1>
      <p class="note">The same cards for GitHub light mode.</p>
      ${lightBlocks}
    </div>
  </section>
</body>
</html>
`;

await writeFile(path.join(repoRoot, "preview.html"), preview);

const count = Object.keys(versions).length;
console.log(
  `Rendered ${count} cards in light and dark${data.sample ? " with sample data" : ""}.`,
);
console.log("Preview: preview.html");
