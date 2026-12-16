import {
  siAngular,
  siDocker,
  siDotnet,
  siGit,
  siGithub,
  siInstagram,
  siJavascript,
  siMongodb,
  siMysql,
  siNodedotjs,
  siPostgresql,
  siReact,
  siRuby,
  siRubyonrails,
  siSpring,
  siTypescript,
} from "simple-icons";

const LINE = {
  java: `
    <path d="M7 9h8.5v5.2a3.2 3.2 0 0 1-3.2 3.2h-2.1A3.2 3.2 0 0 1 7 14.2V9z"/>
    <path d="M15.5 10.6h1.2a1.8 1.8 0 1 1 0 3.6h-1.2"/>
    <path d="M9 6.2v2.1M12 5.2v2.1M15 6.2v2.1"/>`,
  csharp: `
    <path d="M9 4.5 7.2 19.5M15.2 4.5 13.4 19.5"/>
    <path d="M4.5 9.2h15M3.8 14.8h15"/>`,
  linkedin: `
    <rect x="3.5" y="3.5" width="17" height="17" rx="3"/>
    <path d="M8 10.8V17M8 7.6v.2"/>
    <path d="M12 17v-3.2a2.1 2.1 0 0 1 4.2 0V17"/>`,
  email: `
    <rect x="3" y="6" width="18" height="12.5" rx="2"/>
    <path d="m4 7.5 8 6.2 8-6.2"/>`,
};

const BRAND = {
  "Spring Boot": siSpring,
  ".NET": siDotnet,
  Ruby: siRuby,
  "Ruby on Rails": siRubyonrails,
  JavaScript: siJavascript,
  TypeScript: siTypescript,
  React: siReact,
  Angular: siAngular,
  PostgreSQL: siPostgresql,
  MySQL: siMysql,
  MongoDB: siMongodb,
  Docker: siDocker,
  Git: siGit,
  "Node.js": siNodedotjs,
  GitHub: siGithub,
  github: siGithub,
  Instagram: siInstagram,
  instagram: siInstagram,
};

const ALIASES = {
  Java: "java",
  "C#": "csharp",
  LinkedIn: "linkedin",
  Email: "email",
};

function fallback() {
  return `
    <circle cx="12" cy="12" r="8"/>
    <path d="M12 8.2v4.2"/>
    <path d="M12 15.6h.01"/>`;
}

export function iconMarkup(name, x, y, size, color) {
  const key = ALIASES[name] ?? name;
  const brand = BRAND[key];
  const scale = size / 24;
  if (brand) {
    return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${color}"><path d="${brand.path}"/></g>`;
  }
  const strokes = LINE[key] ?? fallback();
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${strokes}</g>`;
}
