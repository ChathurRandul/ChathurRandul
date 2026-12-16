import { readFile } from "node:fs/promises";
import path from "node:path";
import { hashSeed, mulberry32 } from "./theme.mjs";

function utcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function iso(date) {
  return date.toISOString().slice(0, 10);
}

function paintRun(days, start, length, count) {
  if (start > 0) days[start - 1].count = 0;
  for (let i = 0; i < length; i += 1) days[start + i].count = count + (i % 3);
  const after = start + length;
  if (after < days.length) days[after].count = 0;
}

export function sampleData(today = new Date()) {
  const end = utcDay(today);
  const start = addDays(end, -end.getUTCDay() - 52 * 7);
  const rand = mulberry32(hashSeed("sample-contributions"));
  const days = [];
  let noise = 0;
  for (let cursor = new Date(start); cursor <= end; cursor = addDays(cursor, 1)) {
    const roll = rand();
    let count = roll > 0.62 ? 1 + Math.floor(rand() * 4) : 0;
    if (count > 0) noise += 1;
    else noise = 0;
    if (noise > 3) {
      count = 0;
      noise = 0;
    }
    days.push({ date: iso(cursor), count });
  }

  paintRun(days, Math.max(0, days.length - 80), 16, 2);
  paintRun(days, days.length - 5, 5, 2);

  const languages = [
    { name: "Java", bytes: 46, color: "#b07219" },
    { name: "TypeScript", bytes: 18, color: "#3178c6" },
    { name: "JavaScript", bytes: 16, color: "#f1e05a" },
    { name: "C#", bytes: 12, color: "#178600" },
    { name: "Ruby", bytes: 8, color: "#701516" },
  ];

  return {
    sample: true,
    stats: { commits: 214, pullRequests: 27, issues: 9, stars: 3, repos: 18 },
    languages,
    calendar: { total: days.reduce((sum, day) => sum + day.count, 0), days },
  };
}

export function contributionLevel(days) {
  const positive = days.map((day) => day.count).filter((count) => count > 0).sort((a, b) => a - b);
  if (!positive.length) return () => 0;
  const pick = (ratio) => positive[Math.min(positive.length - 1, Math.floor(ratio * (positive.length - 1)))];
  const cuts = [pick(0.25), pick(0.5), pick(0.75)];
  return (count) => {
    if (count <= 0) return 0;
    if (count <= cuts[0]) return 1;
    if (count <= cuts[1]) return 2;
    if (count <= cuts[2]) return 3;
    return 4;
  };
}

export function streakStats(days) {
  let best = { length: 0, start: null, end: null };
  let run = 0;
  let runStart = null;
  for (const day of days) {
    if (day.count > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run > best.length) best = { length: run, start: runStart, end: day.date };
    } else {
      run = 0;
    }
  }

  let index = days.length - 1;
  if (index >= 0 && days[index].count === 0) index -= 1;
  let current = { length: 0, start: null, end: null };
  if (index >= 0 && days[index].count > 0) {
    const endDate = days[index].date;
    while (index >= 0 && days[index].count > 0) index -= 1;
    const startDate = days[index + 1].date;
    const length = days.filter((day) => day.date >= startDate && day.date <= endDate && day.count > 0).length;
    current = { length, start: startDate, end: endDate };
  }

  const longestDays = new Set();
  if (best.start) {
    for (const day of days) {
      if (day.date >= best.start && day.date <= best.end && day.count > 0) longestDays.add(day.date);
    }
  }
  return { current, longest: best, longestDays };
}

export function languageSquares(languages) {
  const ranked = [...languages].filter((language) => language.bytes > 0).sort((a, b) => b.bytes - a.bytes);
  const top = ranked.slice(0, 5);
  const rest = ranked.slice(5).reduce((sum, language) => sum + language.bytes, 0);
  const items = rest > 0 ? [...top, { name: "Other", bytes: rest, color: "" }] : top;
  const total = items.reduce((sum, language) => sum + language.bytes, 0) || 1;
  const parts = items.map((language) => {
    const exact = (language.bytes / total) * 100;
    return { ...language, squares: Math.floor(exact), fraction: exact - Math.floor(exact) };
  });
  let used = parts.reduce((sum, language) => sum + language.squares, 0);
  const byRemainder = [...parts].sort((a, b) => b.fraction - a.fraction);
  let cursor = 0;
  while (used < 100 && byRemainder.length) {
    byRemainder[cursor % byRemainder.length].squares += 1;
    used += 1;
    cursor += 1;
  }
  return parts.filter((language) => language.squares > 0);
}

export function towerBlocks(value, max, slots = 7) {
  if (value <= 0 || max <= 0) return 0;
  const scaled = Math.round((Math.log10(value + 1) / Math.log10(max + 1)) * slots);
  return Math.max(1, Math.min(slots, scaled));
}

export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatRange(start, end) {
  if (!start || !end) return "No days yet";
  const [sy, sm, sd] = start.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  const left = sy === ey ? `${MONTHS[sm - 1]} ${sd}` : `${MONTHS[sm - 1]} ${sd}, ${sy}`;
  const right = `${MONTHS[em - 1]} ${ed}${sy === ey ? "" : `, ${ey}`}`;
  return `${left} - ${right}`;
}

export async function loadGitHubData(profileDir) {
  try {
    const raw = await readFile(path.join(profileDir, "data", "github.json"), "utf8");
    const data = JSON.parse(raw);
    return { ...data, sample: false };
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return sampleData();
  }
}
