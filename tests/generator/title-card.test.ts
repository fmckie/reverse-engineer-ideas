import { describe, it, expect, afterEach } from 'vitest';
import {
  wrapText,
  buildSvg,
  escapeXml,
  generateTitleCard,
} from '../../src/generator/title-card.js';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

describe('escapeXml', () => {
  it('escapes ampersands', () => {
    expect(escapeXml('A & B')).toBe('A &amp; B');
  });

  it('escapes angle brackets', () => {
    expect(escapeXml('a < b > c')).toBe('a &lt; b &gt; c');
  });

  it('escapes quotes', () => {
    expect(escapeXml('say "hello"')).toBe('say &quot;hello&quot;');
  });

  it('escapes apostrophes', () => {
    expect(escapeXml("it's")).toBe('it&apos;s');
  });

  it('handles multiple special characters together', () => {
    expect(escapeXml('A & B < C > "D"')).toBe('A &amp; B &lt; C &gt; &quot;D&quot;');
  });

  it('returns plain text unchanged', () => {
    expect(escapeXml('Hello World')).toBe('Hello World');
  });
});

describe('wrapText', () => {
  it('returns a single line for short text', () => {
    const result = wrapText('Hello World', 25);
    expect(result).toEqual(['Hello World']);
  });

  it('wraps long text into multiple lines', () => {
    const result = wrapText('OpenAI releases a brand new model that beats everything', 25);
    expect(result.length).toBeGreaterThan(1);
    for (const line of result) {
      expect(line.length).toBeLessThanOrEqual(30); // some tolerance for single long words
    }
  });

  it('handles very long words by breaking at maxChars boundary', () => {
    const longWord = 'A'.repeat(50);
    const result = wrapText(longWord, 20);
    expect(result.length).toBe(3);
    expect(result[0]).toBe('A'.repeat(20));
    expect(result[1]).toBe('A'.repeat(20));
    expect(result[2]).toBe('A'.repeat(10));
  });

  it('handles very long words mixed with normal words', () => {
    const result = wrapText('Supercalifragilisticexpialidocious is great', 10);
    expect(result.length).toBeGreaterThanOrEqual(3);
    // The long word should be broken into chunks of 10
    expect(result[0]).toBe('Supercalif');
    expect(result[1]).toBe('ragilistic');
  });

  it('handles empty string', () => {
    const result = wrapText('', 25);
    expect(result).toEqual([]);
  });

  it('handles whitespace-only string', () => {
    const result = wrapText('   ', 25);
    expect(result).toEqual([]);
  });

  it('handles single-word headline', () => {
    const result = wrapText('Breaking', 25);
    expect(result).toEqual(['Breaking']);
  });
});

describe('buildSvg', () => {
  it('returns a valid SVG string containing headline and source', () => {
    const svg = buildSvg({
      headline: 'Test Headline',
      source: 'testuser',
      date: 'Mar 14, 2026',
      outputPath: '/tmp/test.png',
      lines: ['Test Headline'],
    });

    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
    expect(svg).toContain('Test Headline');
    expect(svg).toContain('via @testuser');
    expect(svg).toContain('Mar 14, 2026');
    expect(svg).toContain('AI NEWS');
    expect(svg).toContain('Swipe for video');
  });

  it('includes gradient definitions', () => {
    const svg = buildSvg({
      headline: 'Test',
      source: 'user',
      date: '2026',
      outputPath: '/tmp/test.png',
      lines: ['Test'],
    });

    expect(svg).toContain('<defs>');
    expect(svg).toContain('linearGradient');
    expect(svg).toContain('accentGrad');
    expect(svg).toContain('bgGrad');
  });

  it('includes multiple tspan elements for wrapped text', () => {
    const svg = buildSvg({
      headline: 'Multi line headline',
      source: 'user',
      date: 'Mar 14, 2026',
      outputPath: '/tmp/test.png',
      lines: ['Multi line', 'headline'],
    });

    const tspanCount = (svg.match(/<tspan/g) || []).length;
    // 2 headline tspans + 1 source tspan for the X icon
    expect(tspanCount).toBeGreaterThanOrEqual(2);
  });

  it('uses custom dimensions and colors', () => {
    const svg = buildSvg({
      headline: 'Custom',
      source: 'src',
      date: '2026',
      outputPath: '/tmp/test.png',
      width: 800,
      height: 1000,
      bgColor: '#111111',
      accentColor: '#ff0000',
      lines: ['Custom'],
    });

    expect(svg).toContain('width="800"');
    expect(svg).toContain('height="1000"');
    expect(svg).toContain('#111111');
    expect(svg).toContain('#ff0000');
  });

  it('escapes special XML characters in content', () => {
    const svg = buildSvg({
      headline: 'A & B < C > "D"',
      source: 'user&co',
      date: '2026',
      outputPath: '/tmp/test.png',
      lines: ['A & B < C'],
    });

    expect(svg).toContain('A &amp; B &lt; C');
    expect(svg).toContain('user&amp;co');
    expect(svg).not.toContain('& B');
    expect(svg).not.toContain('< C');
  });

  it('respects custom fontSize and lineHeight', () => {
    const svg = buildSvg({
      headline: 'Big',
      source: 'src',
      date: '2026',
      outputPath: '/tmp/test.png',
      lines: ['Big'],
      fontSize: 68,
      lineHeight: 84,
    });

    expect(svg).toContain('font-size="68"');
  });
});

describe('generateTitleCard', () => {
  let tmpDir: string;

  afterEach(() => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('creates a valid PNG file with correct dimensions', async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'titlecard-'));
    const outputPath = path.join(tmpDir, 'title.png');

    const result = await generateTitleCard({
      headline: 'AI Breakthrough Changes Everything We Know',
      source: 'OpenAI',
      date: 'Mar 14, 2026',
      outputPath,
    });

    expect(result).toBe(outputPath);

    // Verify file exists
    expect(fs.existsSync(outputPath)).toBe(true);

    // Verify PNG magic bytes: 137 80 78 71 13 10 26 10
    const header = Buffer.alloc(8);
    const fd = fs.openSync(outputPath, 'r');
    fs.readSync(fd, header, 0, 8, 0);
    fs.closeSync(fd);
    expect([...header]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);

    // Verify dimensions with sharp metadata
    const metadata = await sharp(outputPath).metadata();
    expect(metadata.width).toBe(1080);
    expect(metadata.height).toBe(1350);
    expect(metadata.format).toBe('png');
  });

  it('uses adaptive font sizing for short headlines', async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'titlecard-'));
    const outputPath = path.join(tmpDir, 'short.png');

    await generateTitleCard({
      headline: 'GPT-5 is Here',
      source: 'OpenAI',
      date: 'Mar 14, 2026',
      outputPath,
    });

    const metadata = await sharp(outputPath).metadata();
    expect(metadata.width).toBe(1080);
    expect(metadata.height).toBe(1350);
  });

  it('uses adaptive font sizing for long headlines', async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'titlecard-'));
    const outputPath = path.join(tmpDir, 'long.png');

    await generateTitleCard({
      headline:
        'OpenAI Announces Revolutionary New Language Model That Surpasses All Previous Benchmarks In Every Category Including Reasoning Math And Code',
      source: 'OpenAI',
      date: 'Mar 14, 2026',
      outputPath,
    });

    const metadata = await sharp(outputPath).metadata();
    expect(metadata.width).toBe(1080);
    expect(metadata.height).toBe(1350);
  });

  it('respects custom dimensions', async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'titlecard-'));
    const outputPath = path.join(tmpDir, 'custom.png');

    await generateTitleCard({
      headline: 'Custom Size',
      source: 'test',
      date: '2026',
      outputPath,
      width: 800,
      height: 1000,
    });

    const metadata = await sharp(outputPath).metadata();
    expect(metadata.width).toBe(800);
    expect(metadata.height).toBe(1000);
  });
});
