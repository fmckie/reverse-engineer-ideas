import sharp from 'sharp';
import type { TitleCardOptions } from '../types.js';

export function wrapText(text: string, maxCharsPerLine: number): string[] {
  if (!text || text.trim().length === 0) return [];

  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    // Break very long words that exceed maxCharsPerLine
    if (word.length > maxCharsPerLine) {
      if (currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = '';
      }
      let remaining = word;
      while (remaining.length > maxCharsPerLine) {
        lines.push(remaining.slice(0, maxCharsPerLine));
        remaining = remaining.slice(maxCharsPerLine);
      }
      if (remaining.length > 0) {
        currentLine = remaining;
      }
    } else if (currentLine.length === 0) {
      currentLine = word;
    } else if (currentLine.length + 1 + word.length <= maxCharsPerLine) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  return lines;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getAdaptiveFontSize(headline: string): {
  fontSize: number;
  lineHeight: number;
  maxChars: number;
} {
  const len = headline.length;
  if (len < 40) return { fontSize: 68, lineHeight: 84, maxChars: 20 };
  if (len < 80) return { fontSize: 56, lineHeight: 72, maxChars: 25 };
  return { fontSize: 46, lineHeight: 60, maxChars: 30 };
}

export function buildSvg(
  options: TitleCardOptions & { lines: string[]; fontSize?: number; lineHeight?: number },
): string {
  const width = options.width ?? 1080;
  const height = options.height ?? 1350;
  const bgColor = options.bgColor ?? '#0a0a0a';
  const accentColor = options.accentColor ?? '#6366f1';
  const fontSize = options.fontSize ?? 56;
  const lineHeight = options.lineHeight ?? 72;

  const centerY = Math.round(height * 0.45);
  const headlineStartY = centerY - ((options.lines.length - 1) * lineHeight) / 2;

  const tspans = options.lines
    .map((line, i) => {
      const dy = i === 0 ? 0 : lineHeight;
      return `<tspan x="${width / 2}" dy="${dy}">${escapeXml(line)}</tspan>`;
    })
    .join('\n        ');

  const lastLineY = headlineStartY + (options.lines.length - 1) * lineHeight;
  const sourceY = lastLineY + lineHeight + 20;

  const accentGradId = 'accentGrad';
  const bgGradId = 'bgGrad';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs>
    <linearGradient id="${accentGradId}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accentColor}" />
      <stop offset="50%" stop-color="${accentColor}" stop-opacity="0.7" />
      <stop offset="100%" stop-color="${accentColor}" />
    </linearGradient>
    <linearGradient id="${bgGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#111111" />
      <stop offset="100%" stop-color="${bgColor}" />
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${bgColor}" />
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" ry="18" fill="url(#${bgGradId})" stroke="#1a1a1a" stroke-width="1" />

  <!-- Top accent line -->
  <rect x="0" y="0" width="${width}" height="4" fill="url(#${accentGradId})" />

  <!-- Brand icon -->
  <circle cx="72" cy="66" r="16" fill="${accentColor}" opacity="0.15" />
  <text x="72" y="72" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="${accentColor}" text-anchor="middle" dominant-baseline="middle">&#x26A1;</text>
  <text x="100" y="74" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="bold" fill="white" letter-spacing="3">AI NEWS</text>

  <!-- Date -->
  <text x="${width - 60}" y="74" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="#666" text-anchor="end">${escapeXml(options.date)}</text>

  <!-- Header separator -->
  <line x1="60" y1="110" x2="${width - 60}" y2="110" stroke="#1a1a1a" stroke-width="1" />

  <!-- Headline -->
  <text x="${width / 2}" y="${headlineStartY}" font-family="Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="bold" fill="white" text-anchor="middle">
        ${tspans}
  </text>

  <!-- Source attribution -->
  <text x="${width / 2}" y="${sourceY}" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#888" text-anchor="middle"><tspan fill="#555" font-size="22">&#x1D54F;</tspan>  via @${escapeXml(options.source)}</text>

  <!-- Footer separator -->
  <line x1="60" y1="${height - 90}" x2="${width - 60}" y2="${height - 90}" stroke="#1a1a1a" stroke-width="1" />

  <!-- Swipe indicator -->
  <text x="${width - 60}" y="${height - 34}" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="#444" text-anchor="end">Swipe for video &#x2192;</text>

  <!-- Bottom accent line -->
  <rect x="0" y="${height - 4}" width="${width}" height="4" fill="url(#${accentGradId})" />
</svg>`;
}

export async function generateTitleCard(options: TitleCardOptions): Promise<string> {
  const { fontSize, lineHeight, maxChars } = getAdaptiveFontSize(options.headline);
  const lines = wrapText(options.headline, maxChars);
  const svg = buildSvg({ ...options, lines, fontSize, lineHeight });

  await sharp(Buffer.from(svg)).png().toFile(options.outputPath);

  return options.outputPath;
}
