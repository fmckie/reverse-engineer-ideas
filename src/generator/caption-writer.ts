import OpenAI from 'openai';
import { config } from '../config.js';
import type { TweetSource } from '../types.js';

const SYSTEM_PROMPT =
  'You are a social media content writer for an AI news Instagram account. ' +
  'Write engaging, concise captions for carousel posts about AI news. ' +
  'Include relevant emoji. Keep it under 2000 characters. ' +
  'End with 5-8 relevant hashtags on a new line. ' +
  'Do not use markdown formatting.';

function buildUserPrompt(source: TweetSource): string {
  const parts: string[] = [];
  if (source.headline) parts.push(`Headline: ${source.headline}`);
  if (source.description) parts.push(`Description: ${source.description}`);
  if (source.author) parts.push(`Author: ${source.author}`);
  if (source.authorHandle) parts.push(`Source: @${source.authorHandle} on X`);
  return parts.join('\n');
}

export async function generateCaption(source: TweetSource): Promise<string> {
  if (!config.OPENAI_API_KEY) {
    return generateFallbackCaption(source);
  }

  try {
    const client = new OpenAI({ apiKey: config.OPENAI_API_KEY });

    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(source) },
      ],
    });

    const text = response.choices[0]?.message?.content?.trim();
    if (!text) {
      console.warn('OpenAI returned empty response, using fallback caption');
      return generateFallbackCaption(source);
    }

    return text;
  } catch (error) {
    console.warn('Failed to generate caption via OpenAI, using fallback:', error);
    return generateFallbackCaption(source);
  }
}

export function generateFallbackCaption(source: TweetSource): string {
  const headline = source.headline || 'AI News Update';
  const description = source.description ? source.description.slice(0, 200) : '';
  const handle = source.authorHandle || 'unknown';

  const lines: string[] = [
    `🤖 ${headline}`,
    '',
    ...(description ? [description, ''] : []),
    `📹 via @${handle} on X`,
    '',
    '#AI #ArtificialIntelligence #AINews #TechNews #MachineLearning',
  ];

  return lines.join('\n');
}
