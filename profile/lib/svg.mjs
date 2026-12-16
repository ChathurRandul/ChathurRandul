import { esc } from "./theme.mjs";

const FONT =
  'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export function square(x, y, size, fill, cls, delay) {
  const radius = Math.max(1, Math.round(size * 0.22));
  const style = delay ? ` style="animation-delay:${delay}ms"` : "";
  const classAttr = cls ? ` class="${cls}"` : "";
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius}" fill="${fill}"${classAttr}${style}/>`;
}

export function text(value, x, y, options = {}) {
  const {
    size = 16,
    fill,
    anchor = "start",
    cls,
    delay,
    opacity,
  } = options;
  const style = delay ? ` style="animation-delay:${delay}ms"` : "";
  const classAttr = cls ? ` class="${cls}"` : "";
  const anchorAttr = anchor === "start" ? "" : ` text-anchor="${anchor}"`;
  const opacityAttr = opacity == null ? "" : ` opacity="${opacity}"`;
  return `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-family="${FONT}"${anchorAttr}${opacityAttr}${classAttr}${style}>${esc(value)}</text>`;
}

export function motion(scope, seconds, drawLength) {
  const draw = drawLength
    ? `
    .${scope} .draw { stroke-dasharray: ${drawLength}; stroke-dashoffset: 0; }
    @keyframes ${scope}-draw {
      0% { stroke-dashoffset: ${drawLength}; }
      18% { stroke-dashoffset: 0; }
      82% { stroke-dashoffset: 0; }
      92%, 100% { stroke-dashoffset: ${drawLength}; }
    }`
    : "";

  return `
    .${scope} .pop,
    .${scope} .fade,
    .${scope} .drop,
    .${scope} .flip { opacity: 1; }
    .${scope} .sweep { opacity: 0; }
    @media (prefers-reduced-motion: no-preference) {
      .${scope} .pop {
        animation: ${scope}-pop ${seconds}s linear infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      .${scope} .fade {
        animation: ${scope}-fade ${seconds}s linear infinite both;
      }
      .${scope} .drop {
        animation: ${scope}-drop ${seconds}s linear infinite both;
        transform-box: fill-box;
        transform-origin: center bottom;
      }
      .${scope} .flip {
        animation: ${scope}-flip ${seconds}s linear infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      .${scope} .sweep {
        animation: ${scope}-sweep ${seconds}s linear infinite both;
      }
      .${scope} .draw {
        animation: ${scope}-draw ${seconds}s linear infinite both;
      }
    }
    @keyframes ${scope}-pop {
      0% { opacity: 0; transform: scale(0.3); }
      6% { opacity: 1; transform: scale(1); }
      82% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.3); }
    }
    @keyframes ${scope}-fade {
      0% { opacity: 0; }
      6% { opacity: 1; }
      82% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    @keyframes ${scope}-drop {
      0% { opacity: 0; transform: translateY(-22px); }
      7% { opacity: 1; transform: translateY(0); }
      82% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(10px); }
    }
    @keyframes ${scope}-flip {
      0% { opacity: 0; transform: perspective(400px) rotateY(90deg); }
      8% { opacity: 1; transform: perspective(400px) rotateY(0deg); }
      82% { opacity: 1; transform: perspective(400px) rotateY(0deg); }
      92%, 100% { opacity: 0; transform: perspective(400px) rotateY(-90deg); }
    }
    @keyframes ${scope}-sweep {
      0%, 32% { opacity: 0; transform: translateX(-180px); }
      40% { opacity: 0.85; }
      54% { opacity: 0; transform: translateX(860px); }
      100% { opacity: 0; transform: translateX(860px); }
    }
    ${draw}
    @media (prefers-reduced-motion: reduce) {
      .${scope} .pop,
      .${scope} .fade,
      .${scope} .drop,
      .${scope} .flip,
      .${scope} .draw {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
      .${scope} .sweep {
        animation: none !important;
        opacity: 0 !important;
      }
    }
  `;
}

export function svgDocument({ width, height, theme, css, body, title, fontCss, scope }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title" class="${scope}">
<title id="title">${esc(title)}</title>
<style>
${fontCss}
${css}
</style>
<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${theme.card}" stroke="${theme.border}" stroke-width="2"/>
${body}
</svg>
`;
}

export function assertSvg(name, source) {
  if (!source.includes("<svg") || !source.includes("</svg>")) {
    throw new Error(`${name} is missing an svg root`);
  }
  if (/<script[\s>]/i.test(source) || /<foreignObject[\s>]/i.test(source)) {
    throw new Error(`${name} contains a tag GitHub will not keep`);
  }
  if (/\shref="https?:/i.test(source)) {
    throw new Error(`${name} points at an outside file`);
  }

  const tags = source.match(/<\/?[\w:-]+(?:\s[^<>]*?)?>/g) ?? [];
  const stack = [];
  for (const tag of tags) {
    if (tag.startsWith("<?") || tag.startsWith("<!")) continue;
    const selfClosing = tag.endsWith("/>");
    const closing = tag.startsWith("</");
    const tagName = tag.replace(/^<\/?/, "").replace(/[\s/>].*$/, "");
    if (closing) {
      const open = stack.pop();
      if (open !== tagName) {
        throw new Error(`${name} closes ${tagName} before ${open ?? "the root"}`);
      }
    } else if (!selfClosing) {
      stack.push(tagName);
    }
  }
  if (stack.length) {
    throw new Error(`${name} leaves ${stack.join(", ")} unclosed`);
  }
}
