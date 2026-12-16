import { createHash } from "node:crypto";
import { iconMarkup } from "./icons.mjs";
import { nameGrid } from "./pixel.mjs";
import { square, text } from "./svg.mjs";
import { hashSeed, mulberry32 } from "./theme.mjs";
import {
  contributionLevel,
  formatNumber,
  formatRange,
  languageSquares,
  streakStats,
  towerBlocks,
} from "./data.mjs";

function hash7(value) {
  return createHash("sha1").update(value).digest("hex").slice(0, 7);
}

function wrap(value, maxChars) {
  const words = value.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function card(file, layout, title, strings, body, extras = {}) {
  return { file, layout, title, strings, body, ...extras };
}

function sampleLabel(theme, width, delay = 200) {
  return text("Sample data", width - 24, 28, {
    size: 12,
    fill: theme.secondary,
    anchor: "end",
    cls: "fade",
    delay,
  });
}

export function buildHeader(theme, config, levels) {
  const parts = [];
  const cell = 8;
  const gap = 2;
  const stride = cell + gap;
  const grid = 40 * stride - gap;
  const originX = 28;
  const originY = Math.round((420 - grid) / 2);
  levels.forEach((level, index) => {
    const x = index % 40;
    const y = Math.floor(index / 40);
    parts.push(
      square(
        originX + x * stride,
        originY + y * stride,
        cell,
        theme.face[level],
        "pop",
        (x + y) * 8,
      ),
    );
  });

  const pixel = 16;
  const pixelGap = 3;
  const pixelStride = pixel + pixelGap;
  const glyphs = nameGrid(config.name);
  const nameWidth = glyphs.cols * pixelStride - pixelGap;
  const nameHeight = glyphs.rows * pixelStride - pixelGap;
  const nameX = 1280 - 28 - nameWidth;
  const blockHeight = nameHeight + 36 + 20 + 26 + 16;
  const nameY = originY + Math.round((grid - blockHeight) / 2);
  const rand = mulberry32(hashSeed(config.name));

  for (let y = 0; y < glyphs.rows; y += 1) {
    for (let x = 0; x < glyphs.cols; x += 1) {
      const lit = glyphs.on.has(`${x},${y}`);
      const shade = lit ? 1 + Math.floor(rand() * 2) : Math.floor(rand() * 3);
      parts.push(
        square(nameX + x * pixelStride, nameY + y * pixelStride, pixel, theme.squares[shade], "pop", (x + y * 2) * 6),
      );
      if (lit) {
        parts.push(
          square(
            nameX + x * pixelStride,
            nameY + y * pixelStride,
            pixel,
            theme.squares[4],
            "pop",
            1100 + x * 26,
          ),
        );
      }
    }
  }

  const sweepX = nameX - 20;
  parts.push(`<defs><linearGradient id="sweep" x1="0" x2="1">
    <stop offset="0" stop-color="${theme.text}" stop-opacity="0"/>
    <stop offset="0.5" stop-color="${theme.text}" stop-opacity="0.45"/>
    <stop offset="1" stop-color="${theme.text}" stop-opacity="0"/>
  </linearGradient></defs>`);
  parts.push(
    `<rect class="sweep" x="${sweepX}" y="${nameY - 8}" width="150" height="${nameHeight + 16}" fill="url(#sweep)"/>`,
  );

  const roleY = nameY + nameHeight + 36 + 16;
  parts.push(text(config.role, nameX, roleY, { size: 20, fill: theme.text, cls: "fade", delay: 2300 }));
  parts.push(
    text(config.location, nameX, roleY + 30, { size: 16, fill: theme.secondary, cls: "fade", delay: 2500 }),
  );

  return card(
    "header",
    "full",
    `${config.name}, ${config.role}, ${config.location}`,
    [config.name, config.role, config.location],
    parts.join(""),
    { seconds: 14 },
  );
}

export function buildAbout(theme, config) {
  const row = 64;
  const top = 36;
  const height = top + config.about.length * row + 20;
  const spineX = 52;
  const firstY = top + 28;
  const lastY = firstY + (config.about.length - 1) * row;
  const parts = [
    `<line class="draw" x1="${spineX}" y1="${firstY}" x2="${spineX}" y2="${lastY}" stroke="${theme.accent}" stroke-width="2" stroke-linecap="round"/>`,
  ];
  const strings = ["git log --graph", "(HEAD -> main)"];

  config.about.forEach((entry, index) => {
    const y = firstY + index * row;
    const digest = hash7(`${entry.date} ${entry.message}`);
    const delay = 280 + index * 220;
    strings.push(digest, entry.message, entry.date, "(HEAD -> main)");
    parts.push(`<circle cx="${spineX}" cy="${y}" r="8" fill="${theme.card}"/>`);
    parts.push(
      `<circle class="pop" cx="${spineX}" cy="${y}" r="5" fill="${theme.accent}" style="animation-delay:${delay}ms"/>`,
    );
    parts.push(text(digest, 84, y + 5, { size: 16, fill: theme.accent, cls: "fade", delay }));
    let messageX = 168;
    parts.push(text(entry.message, messageX, y + 5, { size: 16, fill: theme.text, cls: "fade", delay: delay + 40 }));
    if (index === 0) {
      const refX = messageX + Math.round(entry.message.length * 9.7) + 16;
      parts.push(text("(HEAD -> main)", refX, y + 5, { size: 15, fill: theme.accent, cls: "fade", delay: delay + 80 }));
    }
    parts.push(
      text(entry.date, 1252, y + 5, {
        size: 14,
        fill: theme.secondary,
        anchor: "end",
        cls: "fade",
        delay: delay + 60,
      }),
    );
  });

  return card("about", "full", config.about.map((entry) => entry.message).join(". "), strings, parts.join(""), {
    seconds: 12,
    height,
    drawLength: Math.max(1, lastY - firstY),
  });
}

export function buildStack(theme, config) {
  const columns = 8;
  const tile = 136;
  const gap = 14;
  const rows = Math.ceil(config.stack.length / columns);
  const gridWidth = columns * tile + (columns - 1) * gap;
  const originX = Math.round((1280 - gridWidth) / 2);
  const originY = 32;
  const height = originY + rows * tile + (rows - 1) * gap + 32;
  const parts = [];

  config.stack.forEach((name, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = originX + column * (tile + gap);
    const y = originY + row * (tile + gap);
    const delay = index * 80;
    parts.push(`<g class="flip" style="animation-delay:${delay}ms">`);
    parts.push(
      `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="2"/>`,
    );
    parts.push(iconMarkup(name, x + (tile - 42) / 2, y + 28, 42, theme.text));
    parts.push(text(name, x + tile / 2, y + tile - 24, { size: 13, fill: theme.text, anchor: "middle" }));
    parts.push(`</g>`);
  });

  return card("stack", "full", `Tools: ${config.stack.join(", ")}`, config.stack, parts.join(""), {
    seconds: 11,
    height,
  });
}

export function buildStats(theme, data) {
  const width = 630;
  const height = 400;
  const stats = [
    ["Commits", data.stats.commits],
    ["PRs", data.stats.pullRequests],
    ["Issues", data.stats.issues],
    ["Stars", data.stats.stars],
    ["Repos", data.stats.repos],
  ];
  const max = Math.max(...stats.map(([, value]) => value), 1);
  const slot = 110;
  const block = 20;
  const blockGap = 4;
  const originX = Math.round((width - stats.length * slot) / 2);
  const floor = 318;
  const parts = [
    text("Activity", 28, 40, { size: 18, fill: theme.text, cls: "fade", delay: 80 }),
    text("Commits, pull requests and issues are the past year.", 28, 378, {
      size: 12,
      fill: theme.secondary,
      cls: "fade",
      delay: 160,
    }),
  ];
  const strings = ["Activity", "Commits, pull requests and issues are the past year.", "Sample data"];

  stats.forEach(([label, value], index) => {
    const count = towerBlocks(value, max);
    const x = originX + index * slot + Math.round((slot - block) / 2);
    strings.push(label, formatNumber(value));
    for (let level = 0; level < count; level += 1) {
      const y = floor - (level + 1) * block - level * blockGap;
      const shade = 2 + Math.min(2, Math.floor((level / Math.max(1, count - 1)) * 2));
      parts.push(square(x, y, block, theme.squares[shade], "drop", index * 90 + level * 70));
    }
    const top = floor - count * block - Math.max(0, count - 1) * blockGap;
    parts.push(
      text(formatNumber(value), x + block / 2, Math.max(78, top - 12), {
        size: 18,
        fill: theme.text,
        anchor: "middle",
        cls: "fade",
        delay: index * 90 + count * 70,
      }),
    );
    parts.push(
      text(label, x + block / 2, 348, {
        size: 13,
        fill: theme.secondary,
        anchor: "middle",
        cls: "fade",
        delay: 200 + index * 40,
      }),
    );
  });
  if (data.sample) parts.push(sampleLabel(theme, width));

  const summary = stats.map(([label, value]) => `${formatNumber(value)} ${label}`).join(", ");
  return card("stats", "half", data.sample ? `${summary}. Sample data.` : summary, strings, parts.join(""), {
    seconds: 12,
    width,
    height,
  });
}

export function buildLanguages(theme, data) {
  const width = 630;
  const height = 400;
  const shares = languageSquares(data.languages);
  const cell = 22;
  const gap = 4;
  const stride = cell + gap;
  const originX = 28;
  const originY = 78;
  const parts = [text("Languages", 28, 42, { size: 18, fill: theme.text, cls: "fade", delay: 60 })];
  const strings = ["Languages", "Sample data", "Other"];
  const ink = theme.face.slice(1);
  const colorOf = (languageIndex) => {
    const slot =
      shares.length === 1
        ? ink.length - 1
        : ink.length - 1 - Math.round((languageIndex / (shares.length - 1)) * (ink.length - 1));
    return ink[slot];
  };
  let index = 0;
  shares.forEach((language, languageIndex) => {
    const fill = colorOf(languageIndex);
    for (let n = 0; n < language.squares; n += 1) {
      const x = originX + (index % 10) * stride;
      const y = originY + Math.floor(index / 10) * stride;
      parts.push(square(x, y, cell, fill, "pop", index * 12));
      index += 1;
    }
    strings.push(language.name, `${language.squares}%`);
  });

  const legendX = 330;
  const legendTop = originY + 8;
  shares.forEach((language, languageIndex) => {
    const y = legendTop + languageIndex * 36;
    parts.push(square(legendX, y, 14, colorOf(languageIndex), "pop", 200 + languageIndex * 80));
    parts.push(
      text(`${language.name}  ${language.squares}%`, legendX + 24, y + 12, {
        size: 14,
        fill: theme.text,
        cls: "fade",
        delay: 240 + languageIndex * 80,
      }),
    );
  });
  if (data.sample) parts.push(sampleLabel(theme, width));

  const summary = shares.map((language) => `${language.name} ${language.squares}%`).join(", ");
  return card("languages", "half", data.sample ? `${summary}. Sample data.` : summary, strings, parts.join(""), {
    seconds: 13,
    width,
    height,
  });
}

export function buildStreak(theme, data) {
  const width = 1280;
  const height = 300;
  const weeks = [];
  for (let index = 0; index < data.calendar.days.length; index += 7) {
    weeks.push(data.calendar.days.slice(index, index + 7));
  }
  const cell = 12;
  const gap = 3;
  const stride = cell + gap;
  const labelWidth = 36;
  const originX = 28 + labelWidth;
  const originY = 96;
  const levelOf = contributionLevel(data.calendar.days);
  const { current, longest, longestDays } = streakStats(data.calendar.days);
  const parts = [];
  const strings = [
    "Contributions",
    formatNumber(data.calendar.total),
    "total",
    "current streak",
    "longest streak",
    "Sample data",
    formatRange(current.start, current.end),
    formatRange(longest.start, longest.end),
    `${current.length} days`,
    `${longest.length} days`,
  ];

  ["Mon", "Wed", "Fri"].forEach((label, index) => {
    const row = [1, 3, 5][index];
    parts.push(
      text(label, 28, originY + row * stride + 10, { size: 11, fill: theme.secondary, cls: "fade", delay: 40 }),
    );
    strings.push(label);
  });

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let previousMonth = -1;
  let lastLabelX = -100;
  weeks.forEach((week, weekIndex) => {
    const first = week.find(Boolean);
    if (!first) return;
    const month = Number(first.date.slice(5, 7)) - 1;
    const x = originX + weekIndex * stride;
    if (month !== previousMonth && x - lastLabelX > 32) {
      parts.push(text(months[month], x, originY - 12, { size: 12, fill: theme.secondary, cls: "fade", delay: weekIndex * 8 }));
      strings.push(months[month]);
      lastLabelX = x;
    }
    previousMonth = month;
  });

  let streakOrder = 0;
  weeks.forEach((week, weekIndex) => {
    week.forEach((day, dayIndex) => {
      if (!day) return;
      const x = originX + weekIndex * stride;
      const y = originY + dayIndex * stride;
      const level = levelOf(day.count);
      parts.push(square(x, y, cell, theme.squares[level], "pop", weekIndex * 10 + dayIndex));
      if (longestDays.has(day.date)) {
        parts.push(square(x, y, cell, theme.hot, "pop", 1600 + streakOrder * 45));
        streakOrder += 1;
      }
    });
  });

  const panelX = originX + weeks.length * stride + 48;
  const blocks = [
    [formatNumber(data.calendar.total), "contributions", ""],
    [`${current.length} ${current.length === 1 ? "day" : "days"}`, "current streak", formatRange(current.start, current.end)],
    [`${longest.length} ${longest.length === 1 ? "day" : "days"}`, "longest streak", formatRange(longest.start, longest.end)],
  ];
  blocks.forEach(([value, label, range], index) => {
    const y = 78 + index * 72;
    parts.push(text(value, panelX, y, { size: 26, fill: theme.text, cls: "fade", delay: 400 + index * 160 }));
    parts.push(text(label, panelX, y + 20, { size: 13, fill: theme.secondary, cls: "fade", delay: 460 + index * 160 }));
    if (range) {
      parts.push(text(range, panelX, y + 38, { size: 12, fill: theme.secondary, cls: "fade", delay: 520 + index * 160 }));
    }
  });
  if (data.sample) parts.push(sampleLabel(theme, width, 120));

  const title = `${formatNumber(data.calendar.total)} contributions. Current streak ${current.length} days. Longest streak ${longest.length} days.`;
  return card("streak", "full", data.sample ? `${title} Sample data.` : title, strings, parts.join(""), {
    seconds: 14,
    width,
    height,
  });
}

export function buildProjectsHeading(theme) {
  const body = [
    square(28, 26, 14, theme.squares[4], "pop", 40),
    text("Projects", 54, 39, { size: 20, fill: theme.text, cls: "fade", delay: 120 }),
  ].join("");
  return card("projects", "full", "Projects", ["Projects"], body, { seconds: 10, height: 68 });
}

export function buildProject(theme, project, index) {
  const width = 630;
  const height = 220;
  const lines = wrap(project.description, 52);
  const parts = [
    text(project.name, 28, 52, { size: 20, fill: theme.text, cls: "fade", delay: 80 }),
  ];
  lines.forEach((line, lineIndex) => {
    parts.push(
      text(line, 28, 88 + lineIndex * 24, {
        size: 15,
        fill: theme.secondary,
        cls: "fade",
        delay: 180 + lineIndex * 60,
      }),
    );
  });
  parts.push(square(28, 156, 12, project.languageColor, "pop", 320));
  parts.push(text(project.language, 48, 167, { size: 14, fill: theme.text, cls: "fade", delay: 340 }));

  let chipX = 28;
  project.tags.forEach((tag, tagIndex) => {
    const chipWidth = Math.round(tag.length * 8 + 20);
    const y = 184;
    const delay = 420 + tagIndex * 70;
    parts.push(
      `<rect class="pop" x="${chipX}" y="${y}" width="${chipWidth}" height="22" rx="6" fill="none" stroke="${theme.border}" stroke-width="1.5" style="animation-delay:${delay}ms"/>`,
    );
    parts.push(text(tag, chipX + 10, y + 15, { size: 12, fill: theme.secondary, cls: "fade", delay }));
    chipX += chipWidth + 8;
  });

  const strings = [project.name, project.description, project.language, ...project.tags];
  return card(
    `project-${index + 1}`,
    "half",
    `${project.name}. ${project.description}`,
    strings,
    parts.join(""),
    { seconds: 11, width, height, href: project.url },
  );
}

export function buildLink(theme, link, index, total) {
  const width = 320;
  const height = 96;
  const parts = [
    iconMarkup(link.icon, 28, 34, 28, theme.text),
    text(link.label, 72, 56, { size: 18, fill: theme.text, cls: "fade", delay: 160 }),
  ];
  for (let n = 0; n < 10; n += 1) {
    parts.push(square(24 + n * 16, 74, 8, theme.squares[n < 3 ? 2 : 4], "pop", n * 40));
  }
  const iconGroup = `<g class="flip" style="animation-delay:${index * 30}ms">${parts[0]}</g>`;
  const body = [iconGroup, ...parts.slice(1)].join("");
  return card(`link-${index + 1}`, "link", link.label, [link.label], body, {
    seconds: 10,
    width,
    height,
    href: link.url,
    linkCount: total,
  });
}

export function buildFooter(theme) {
  const width = 1280;
  const height = 160;
  const count = 36;
  const cell = 14;
  const gap = 4;
  const stride = cell + gap;
  const barWidth = count * stride - gap;
  const originX = Math.round((width - barWidth) / 2);
  const parts = [
    text("git push origin main", width / 2, 48, {
      size: 18,
      fill: theme.text,
      anchor: "middle",
      cls: "fade",
      delay: 80,
    }),
  ];
  for (let index = 0; index < count; index += 1) {
    const shade = index < count - 4 ? 3 : 4;
    parts.push(square(originX + index * stride, 70, cell, theme.squares[shade], "pop", 200 + index * 28));
  }
  parts.push(
    text("Everything up-to-date", width / 2, 124, {
      size: 16,
      fill: theme.accent,
      anchor: "middle",
      cls: "fade",
      delay: 1400,
    }),
  );
  return card(
    "footer",
    "full",
    "git push origin main. Everything up-to-date.",
    ["git push origin main", "Everything up-to-date"],
    parts.join(""),
    { seconds: 12, width, height },
  );
}
