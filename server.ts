import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Modality, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

// Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Live API (BidiGenerateContent) requires v1beta as well.
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function getAiClient(apiVersion?: string): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sendAiError(res: Response, err: unknown, fallbackMessage: string) {
  console.error('[AI Route Error]', err);
  const message = err instanceof Error ? err.message : fallbackMessage;
  if (message.includes('API_KEY') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return res.status(403).json({ error: 'API key chưa hợp lệ hoặc thiếu quyền truy cập. Vui lòng kiểm tra trong Settings > Secrets.' });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({ error: 'Hệ thống đang tạm quá tải lượt gọi AI. Vui lòng thử lại sau vài giây.' });
  }
  if (message.includes('503') || message.includes('UNAVAILABLE') || message.includes('high demand')) {
    return res.status(503).json({ error: 'Máy chủ AI đang có lượng truy cập cao tạm thời. Vui lòng bấm thử lại sau vài giây.' });
  }
  if (message.toLowerCase().includes('timeout')) {
    return res.status(504).json({ error: 'AI đang phản hồi chậm tạm thời. Vui lòng bấm thử lại sau vài giây.' });
  }
  return res.status(500).json({ error: message || fallbackMessage });
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Strip markdown fences or leading/trailing prose if the model included any
    const cleaned = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      return JSON.parse(cleaned) as T;
    } catch {
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        try {
          return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
        } catch {
          return fallback;
        }
      }
      return fallback;
    }
  }
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' && val.trim() ? val.trim() : fallback;
  return s.length > maxLen ? `${s.slice(0, maxLen - 1).trimEnd()}…` : s;
}

const YOUTUBE_ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
]);

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)));
}

function normalizeYoutubeVideoUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl.trim());
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !YOUTUBE_ALLOWED_HOSTS.has(u.hostname.toLowerCase())) {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

function extractYoutubeVideoId(rawUrl: string): string | null {
  const input = rawUrl.trim();
  if (!input) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
  try {
    const withProto = input.startsWith('http') ? input : `https://${input}`;
    const u = new URL(withProto);
    const host = u.hostname.toLowerCase();
    if (!YOUTUBE_ALLOWED_HOSTS.has(host)) return null;
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const vParam = u.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
    const pathMatch = u.pathname.match(/\/(?:shorts|embed|live|v)\/([a-zA-Z0-9_-]{11})/);
    if (pathMatch) return pathMatch[1];
    return null;
  } catch {
    return null;
  }
}

function normalizeYoutubeChannelInput(raw: string): { channelId?: string; pageUrl?: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^UC[a-zA-Z0-9_-]{18,}$/.test(trimmed)) {
    return { channelId: trimmed };
  }

  if (/^@[a-zA-Z0-9_.-]{2,}$/.test(trimmed)) {
    return { pageUrl: `https://www.youtube.com/${trimmed}/videos` };
  }

  try {
    const withProto = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    if (!YOUTUBE_ALLOWED_HOSTS.has(u.hostname.toLowerCase())) {
      return null;
    }
    const channelMatch = u.pathname.match(/\/channel\/(UC[a-zA-Z0-9_-]{18,})/);
    if (channelMatch) {
      return { channelId: channelMatch[1] };
    }
    const handleMatch = u.pathname.match(/^\/(@[a-zA-Z0-9_.-]{2,}|c\/[a-zA-Z0-9_.-]+|user\/[a-zA-Z0-9_.-]+)/);
    if (handleMatch) {
      return { pageUrl: `https://www.youtube.com/${handleMatch[1]}/videos` };
    }
    return { pageUrl: `https://www.youtube.com${u.pathname}` };
  } catch {
    return null;
  }
}

async function fetchYoutubeVideoMetadata(rawUrl: string): Promise<{ title: string; authorName: string } | null> {
  const safeUrl = normalizeYoutubeVideoUrl(rawUrl);
  if (!safeUrl) return null;
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(safeUrl)}&format=json`;
    const resp = await fetch(oembedUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SuaSpeak/1.0)' },
      signal: AbortSignal.timeout(6000),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { title?: unknown; author_name?: unknown };
    return {
      title: clampStr(data.title, 180, ''),
      authorName: clampStr(data.author_name, 100, ''),
    };
  } catch {
    return null;
  }
}

interface RawCaptionSegment {
  startSec: number;
  endSec: number;
  text: string;
}

function cleanCaptionSnippet(raw: string): string {
  return decodeXmlEntities(raw)
    .replace(/\[(?:music|applause|laughter|cheering|sound|inaudible)[^\]]*\]/gi, ' ')
    .replace(/♪+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mergeCaptionSegmentsIntoSentences(segments: RawCaptionSegment[]): RawCaptionSegment[] {
  const merged: RawCaptionSegment[] = [];
  let bufText = '';
  let bufStart = 0;
  let bufEnd = 0;

  const flush = () => {
    const clean = bufText.replace(/\s+/g, ' ').trim();
    if (clean && /[a-zA-Z0-9]/.test(clean)) {
      merged.push({
        startSec: Number(Math.max(0, bufStart).toFixed(1)),
        endSec: Number(Math.max(bufStart + 0.8, bufEnd).toFixed(1)),
        text: clean,
      });
    }
    bufText = '';
  };

  for (const seg of segments) {
    const snippet = cleanCaptionSnippet(seg.text);
    if (!snippet) continue;

    if (!bufText) {
      bufText = snippet;
      bufStart = seg.startSec;
      bufEnd = seg.endSec;
    } else {
      const gap = seg.startSec - bufEnd;
      const wordCount = bufText.split(/\s+/).length;
      const span = bufEnd - bufStart;
      const endsWithPunctuation = /[.!?]["']?$/.test(bufText);

      if (endsWithPunctuation || gap > 1.3 || (span >= 7 && wordCount >= 12) || wordCount >= 24) {
        flush();
        bufText = snippet;
        bufStart = seg.startSec;
        bufEnd = seg.endSec;
      } else {
        bufText = `${bufText} ${snippet}`;
        bufEnd = Math.max(bufEnd, seg.endSec);
      }
    }

    if (/[.!?]["']?$/.test(bufText) && bufText.split(/\s+/).length >= 4) {
      flush();
    }
  }
  flush();

  return merged;
}

async function fetchYoutubeTimedTextCaptions(videoId: string): Promise<RawCaptionSegment[]> {
  try {
    const watchResp = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=en`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!watchResp.ok) return [];
    const html = await watchResp.text();

    const tracksMatch = html.match(/"captionTracks":(\[[\s\S]*?\])\s*,\s*"(?:audioTracks|translationLanguages|defaultAudioTrackIndex)/);
    if (!tracksMatch) return [];

    let tracks: Array<{ baseUrl?: string; languageCode?: string; kind?: string; vssId?: string }> = [];
    try {
      tracks = JSON.parse(tracksMatch[1]);
    } catch {
      return [];
    }
    if (!Array.isArray(tracks) || tracks.length === 0) return [];

    const englishTracks = tracks.filter((t) =>
      typeof t.languageCode === 'string' && t.languageCode.toLowerCase().startsWith('en'),
    );
    const chosen =
      englishTracks.find((t) => t.kind !== 'asr' && t.languageCode?.toLowerCase() === 'en') ||
      englishTracks.find((t) => t.kind !== 'asr') ||
      englishTracks[0];
    if (!chosen?.baseUrl) return [];

    const baseUrl = chosen.baseUrl.replace(/\\u0026/g, '&');
    const json3Url = baseUrl.includes('fmt=') ? baseUrl.replace(/fmt=[^&]+/, 'fmt=json3') : `${baseUrl}&fmt=json3`;

    const capResp = await fetch(json3Url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SuaSpeak/1.0)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!capResp.ok) return [];
    const capBody = await capResp.text();

    const rawSegments: RawCaptionSegment[] = [];
    if (capBody.trim().startsWith('{')) {
      const json = safeJsonParse<{
        events?: Array<{ tStartMs?: number; dDurationMs?: number; segs?: Array<{ utf8?: string }> }>;
      } | null>(capBody, null);
      if (json?.events) {
        for (const ev of json.events) {
          if (!Array.isArray(ev.segs)) continue;
          const text = ev.segs.map((s) => s.utf8 || '').join('');
          if (!text.trim()) continue;
          const startSec = Number(ev.tStartMs || 0) / 1000;
          const durSec = Math.max(0.6, Number(ev.dDurationMs || 2500) / 1000);
          rawSegments.push({ startSec, endSec: startSec + durSec, text });
        }
      }
    } else {
      const xmlRegex = /<text\s+start="([^"]+)"(?:\s+dur="([^"]+)")?[^>]*>([\s\S]*?)<\/text>/g;
      let m: RegExpExecArray | null;
      while ((m = xmlRegex.exec(capBody)) !== null) {
        const startSec = Number(m[1] || 0);
        const durSec = Math.max(0.6, Number(m[2] || 2.5));
        const text = m[3] || '';
        if (text.trim()) {
          rawSegments.push({ startSec, endSec: startSec + durSec, text });
        }
      }
    }

    return mergeCaptionSegmentsIntoSentences(rawSegments);
  } catch {
    return [];
  }
}

interface YoutubeChannelVideoItem {
  videoId: string;
  title: string;
  url: string;
  thumbnail: string;
  descriptionSnippet: string;
}

async function fetchYoutubeChannelVideos(rawInput: string): Promise<{
  channelId: string;
  channelTitle: string;
  videos: YoutubeChannelVideoItem[];
}> {
  const target = normalizeYoutubeChannelInput(rawInput);
  if (!target) {
    throw new Error('Link hoặc handle kênh YouTube chưa hợp lệ (VD: @DailyEnglishStories27 hoặc youtube.com/@...).');
  }

  let channelId = target.channelId || '';
  if (!channelId && target.pageUrl) {
    const htmlResp = await fetch(target.pageUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!htmlResp.ok) {
      throw new Error(`Không thể truy cập trang kênh YouTube (HTTP ${htmlResp.status}).`);
    }
    const html = await htmlResp.text();
    const idMatch =
      html.match(/"channelId":"(UC[a-zA-Z0-9_-]{18,})"/) ||
      html.match(/itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{18,})"/) ||
      html.match(/"externalId":"(UC[a-zA-Z0-9_-]{18,})"/);
    if (!idMatch) {
      throw new Error('Không tìm thấy mã kênh YouTube (channelId). Vui lòng kiểm tra lại link kênh.');
    }
    channelId = idMatch[1];
  }

  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const rssResp = await fetch(rssUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SuaSpeak/1.0)' },
    signal: AbortSignal.timeout(8000),
  });
  if (!rssResp.ok) {
    throw new Error(`Không thể đọc danh sách video của kênh (HTTP ${rssResp.status}).`);
  }
  const xml = await rssResp.text();

  const headerTitleMatch = xml.match(/<feed[\s\S]*?<title>([\s\S]*?)<\/title>/);
  const channelTitle = decodeXmlEntities(headerTitleMatch?.[1]?.trim() || 'YouTube English Channel');

  const videos: YoutubeChannelVideoItem[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(xml)) !== null && videos.length < 15) {
    const block = match[1];
    const vidMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const descMatch = block.match(/<media:description>([\s\S]*?)<\/media:description>/);
    const videoId = vidMatch?.[1]?.trim() || '';
    const title = decodeXmlEntities(titleMatch?.[1]?.trim() || '');
    if (!videoId || !title) continue;
    const rawDesc = decodeXmlEntities(descMatch?.[1]?.trim() || '').replace(/\s+/g, ' ');
    videos.push({
      videoId,
      title,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      descriptionSnippet: clampStr(rawDesc, 160, ''),
    });
  }

  if (videos.length === 0) {
    throw new Error('Kênh này chưa có video công khai trong nguồn dữ liệu YouTube.');
  }

  return { channelId, channelTitle, videos };
}

function isRetryableAiError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed') ||
    msg.includes('timeout') ||
    msg.includes('500') ||
    msg.includes('internal')
  );
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`AI request timeout after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  options: { allowLiteFallback?: boolean; timeoutMs?: number; maxAttempts?: number } = {},
) {
  const { allowLiteFallback = true, timeoutMs, maxAttempts } = options;
  const primaryModel = String(params.model || 'gemini-4-hydrogen');
  const effectiveTimeout = timeoutMs ?? (allowLiteFallback && primaryModel === 'gemini-4-hydrogen' ? 15000 : 24000);
  const effectiveAttempts = maxAttempts ?? (allowLiteFallback && primaryModel === 'gemini-4-hydrogen' ? 1 : 2);
  let lastErr: unknown;

  for (let attempt = 0; attempt < effectiveAttempts; attempt += 1) {
    const start = Date.now();
    try {
      return await withTimeout(ai.models.generateContent(params), effectiveTimeout);
    } catch (err) {
      lastErr = err;
      if (!isRetryableAiError(err)) throw err;
      const errMsg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
      // When primary is gemini-4-hydrogen and hits 429/503, fail over immediately to gemini-3.5-flash-lite.
      // When primary is gemini-3.5-flash-lite, retry with backoff first since flash-lite has higher quota.
      if (
        allowLiteFallback &&
        primaryModel === 'gemini-4-hydrogen' &&
        (errMsg.includes('429') || errMsg.includes('resource_exhausted') || errMsg.includes('503') || errMsg.includes('unavailable'))
      ) {
        break;
      }
      const elapsed = Date.now() - start;
      if (elapsed >= effectiveTimeout - 2000) break;
      if (attempt < effectiveAttempts - 1) {
        await sleep(900 * (attempt + 1) + Math.floor(Math.random() * 400));
      }
    }
  }

  // Bidirectional failover between gemini-4-hydrogen <-> gemini-3.5-flash-lite on transient 503/429/timeout spikes
  if (allowLiteFallback && isRetryableAiError(lastErr)) {
    const alternateModel = primaryModel === 'gemini-4-hydrogen' ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';
    const nextConfig = params.config ? { ...params.config } : {};
    if (alternateModel === 'gemini-3.5-flash-lite') {
      if ('thinkingConfig' in nextConfig) {
        delete (nextConfig as Record<string, unknown>).thinkingConfig;
      }
    } else {
      (nextConfig as Record<string, unknown>).thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }
    const fallbackDelays = alternateModel === 'gemini-3.5-flash-lite' ? [0, 750] : [0];
    for (let i = 0; i < fallbackDelays.length; i += 1) {
      if (fallbackDelays[i] > 0) {
        await sleep(fallbackDelays[i] + Math.floor(Math.random() * 250));
      }
      try {
        return await withTimeout(
          ai.models.generateContent({
            ...params,
            model: alternateModel,
            config: nextConfig,
          }),
          Math.max(28000, effectiveTimeout),
        );
      } catch (fallbackErr) {
        const fbMsg = (fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr || '')).toLowerCase();
        // Don't mask a transient 503 on flash-lite with gemini-4-hydrogen's daily 429 quota limit
        if (!(alternateModel === 'gemini-4-hydrogen' && (fbMsg.includes('429') || fbMsg.includes('resource_exhausted')))) {
          lastErr = fallbackErr;
        }
        if (!isRetryableAiError(fallbackErr)) throw fallbackErr;
      }
    }
  }

  throw lastErr;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '18mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  type YoutubeShadowingPayload = {
    lessonTitle: string;
    channelName: string;
    lines: Array<{ startSec: number; endSec: number; en: string; vi: string; ipa: string }>;
  };
  const dailyChunkCache = new Map<string, Record<string, unknown>>();
  const structuredLessonCache = new Map<string, Record<string, unknown>>();
  const youtubeShadowingCache = new Map<string, YoutubeShadowingPayload>();
  const inFlightYoutubeSyncs = new Map<string, Promise<YoutubeShadowingPayload>>();

  // 1. Daily Chunk Sentence by Topic & Level (A1-C1)
  app.post('/api/ai/daily-chunk', async (req: Request, res: Response) => {
    try {
      const {
        topic = 'Đi làm (Workplace)',
        level = 'B1',
        dateKey = '',
        forceNew = false,
        avoidSentence = '',
      } = req.body ?? {};
      const cacheKey = `${String(dateKey)}::${String(topic)}::${String(level)}`;
      if (!forceNew && dailyChunkCache.has(cacheKey)) {
        return res.json(dailyChunkCache.get(cacheKey));
      }

      const ai = getAiClient();
      const avoidClause =
        typeof avoidSentence === 'string' && avoidSentence.trim()
          ? `\nIMPORTANT: Do NOT repeat or paraphrase this previous sentence: "${avoidSentence.trim().slice(0, 200)}". Pick a completely different everyday scenario and different chunks.`
          : '';

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Generate 1 practical, natural, high-frequency spoken English sentence for Vietnamese learners on date "${dateKey}" about topic "${topic}" at CEFR level "${level}".
The sentence MUST contain 1 to 3 real-world spoken lexical chunks / collocations / phrasal expressions that native speakers actually use daily (appropriate for ${level}).${avoidClause}
Provide accurate IPA, natural Vietnamese translation, breakdown of each chunk with literal/practical Vietnamese explanation and when to use it, plus 1 concise pronunciation coaching tip in Vietnamese.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are an expert bilingual English-Vietnamese communication coach. Output crisp, authentic spoken English and clear Vietnamese explanations. Never output markdown wrappers outside JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sentenceEn: { type: Type.STRING },
              sentenceVi: { type: Type.STRING },
              ipa: { type: Type.STRING },
              contextNoteVi: { type: Type.STRING },
              pronunciationTipVi: { type: Type.STRING },
              chunks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    meaningVi: { type: Type.STRING },
                    usageNoteVi: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                    exampleVi: { type: Type.STRING },
                  },
                  required: ['phrase', 'meaningVi', 'usageNoteVi', 'exampleEn', 'exampleVi'],
                },
              },
            },
            required: ['sentenceEn', 'sentenceVi', 'ipa', 'contextNoteVi', 'pronunciationTipVi', 'chunks'],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (!parsed || typeof parsed.sentenceEn !== 'string' || !parsed.sentenceEn.trim()) {
        return res.status(502).json({ error: 'Không thể phân tích câu Chunk từ AI.' });
      }
      const resultPayload = {
        sentenceEn: clampStr(parsed.sentenceEn, 500),
        sentenceVi: clampStr(parsed.sentenceVi, 600),
        ipa: clampStr(parsed.ipa, 400),
        contextNoteVi: clampStr(parsed.contextNoteVi, 600),
        pronunciationTipVi: clampStr(parsed.pronunciationTipVi, 600),
        chunks: Array.isArray(parsed.chunks) ? parsed.chunks : [],
      };
      if (dailyChunkCache.size >= 150) {
        const oldestKey = dailyChunkCache.keys().next().value;
        if (oldestKey) dailyChunkCache.delete(oldestKey);
      }
      dailyChunkCache.set(cacheKey, resultPayload);
      res.json(resultPayload);
    } catch (err) {
      sendAiError(res, err, 'Không thể tạo câu tiếng Anh hôm nay.');
    }
  });

  // 2. Generate Custom Real-World Scenario (A1-C1)
  app.post('/api/ai/generate-scenario', async (req: Request, res: Response) => {
    try {
      const { topic, level = 'B1', category = 'Custom' } = req.body ?? {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập chủ đề tình huống.' });
      }
      const ai = getAiClient();
      const targetLineCounts: Record<string, number> = {
        A1: 6,
        A2: 10,
        B1: 15,
        B2: 20,
        C1: 25,
      };
      const lineCount = targetLineCounts[String(level)] ?? 15;

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Create a realistic 2-stage English speaking scenario for a Vietnamese learner about "${topic.trim()}" at CEFR level "${level}".
Difficulty & length calibration:
- A1 (6 lines): very short, high-frequency everyday survival sentences, simple present/can/want, clear slow structure.
- A2 (10 lines): practical everyday exchanges, past/future basics, polite requests and daily collocations.
- B1 (15 lines): natural workplace/daily phrasing, moderate clauses, phrasal verbs, practical lexical chunks.
- B2 (20 lines): nuanced professional/social communication, negotiation, clear argumentation, idiomatic phrasing.
- C1 (25 lines): executive, persuasive, diplomatic, or technical depth with sophisticated natural collocations.

Provide EXACTLY ${lineCount} shadowingLines forming a natural, realistic two-person dialogue from start to finish with high practical real-world value, plus clear userRole and aiRole for the follow-up roleplay, AND:
- studyVocabulary (5 to 6 key vocabulary words/collocations appearing in or directly useful for this dialogue, with word, ipa, partOfSpeech, meaningVi, exampleEn).
- studyPhrases (4 to 5 reusable real-world sentence patterns/chunks from this situation, with phrase, meaningVi, usageNoteVi, exampleEn).
Keep descriptionVi concise (under 240 characters), ipa concise (key words or sentence), and focusPhoneme 1 crisp tip.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You are an expert English curriculum designer for Vietnamese learners. Output valid compact JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              titleVi: { type: Type.STRING },
              category: { type: Type.STRING },
              level: { type: Type.STRING },
              descriptionVi: { type: Type.STRING },
              userRole: { type: Type.STRING },
              aiRole: { type: Type.STRING },
              openingAiLine: { type: Type.STRING },
              openingAiLineVi: { type: Type.STRING },
              shadowingLines: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    speaker: { type: Type.STRING },
                    en: { type: Type.STRING },
                    vi: { type: Type.STRING },
                    ipa: { type: Type.STRING },
                    focusPhoneme: { type: Type.STRING },
                  },
                  required: ['speaker', 'en', 'vi', 'ipa', 'focusPhoneme'],
                },
              },
              studyVocabulary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    ipa: { type: Type.STRING },
                    partOfSpeech: { type: Type.STRING },
                    meaningVi: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                  },
                  required: ['word', 'ipa', 'meaningVi'],
                },
              },
              studyPhrases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    meaningVi: { type: Type.STRING },
                    usageNoteVi: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                  },
                  required: ['phrase', 'meaningVi', 'usageNoteVi'],
                },
              },
            },
            required: [
              'title',
              'titleVi',
              'category',
              'level',
              'descriptionVi',
              'userRole',
              'aiRole',
              'openingAiLine',
              'openingAiLineVi',
              'shadowingLines',
              'studyVocabulary',
              'studyPhrases',
            ],
          },
        },
      }, { timeoutMs: 24000 });

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (!parsed || !Array.isArray(parsed.shadowingLines) || parsed.shadowingLines.length === 0) {
        return res.status(502).json({ error: 'Không thể tạo kịch bản tình huống từ AI.' });
      }

      const rawLines = parsed.shadowingLines as Array<Record<string, unknown>>;
      const cleanLines = rawLines.slice(0, 30).map((l, idx) => ({
        speaker: clampStr(l.speaker, 40, idx % 2 === 0 ? 'Speaker A' : 'Speaker B'),
        en: clampStr(l.en, 400, 'Hello!'),
        vi: clampStr(l.vi, 400, 'Xin chào!'),
        ipa: clampStr(l.ipa, 240, '/həˈləʊ/'),
        focusPhoneme: clampStr(l.focusPhoneme, 200, 'Luyện nhấn trọng âm và âm cuối rõ.'),
      }));

      const rawVocab = Array.isArray(parsed.studyVocabulary) ? (parsed.studyVocabulary as Array<Record<string, unknown>>) : [];
      const cleanVocab = rawVocab.slice(0, 12).map((v) => ({
        word: clampStr(v.word, 80, 'phrase'),
        ipa: clampStr(v.ipa, 100, ''),
        partOfSpeech: clampStr(v.partOfSpeech, 40, 'phrase'),
        meaningVi: clampStr(v.meaningVi, 220, ''),
        exampleEn: clampStr(v.exampleEn, 260, ''),
      })).filter((v) => v.meaningVi);

      const rawPhrases = Array.isArray(parsed.studyPhrases) ? (parsed.studyPhrases as Array<Record<string, unknown>>) : [];
      const cleanPhrases = rawPhrases.slice(0, 10).map((p) => ({
        phrase: clampStr(p.phrase, 160, ''),
        meaningVi: clampStr(p.meaningVi, 240, ''),
        usageNoteVi: clampStr(p.usageNoteVi, 260, ''),
        exampleEn: clampStr(p.exampleEn, 260, ''),
      })).filter((p) => p.phrase && p.meaningVi);

      res.json({
        title: clampStr(parsed.title, 135, topic.trim()),
        titleVi: clampStr(parsed.titleVi, 135, topic.trim()),
        category: clampStr(parsed.category || category, 58, String(category || 'Custom')),
        level,
        descriptionVi: clampStr(parsed.descriptionVi, 560, `Tình huống thực tế về ${topic.trim()}`),
        userRole: clampStr(parsed.userRole, 95, 'Learner'),
        aiRole: clampStr(parsed.aiRole, 95, 'Partner'),
        openingAiLine: clampStr(parsed.openingAiLine, 480, cleanLines[0]?.en || 'Hello, how can I help you today?'),
        openingAiLineVi: clampStr(parsed.openingAiLineVi, 480, cleanLines[0]?.vi || 'Xin chào, tôi có thể giúp gì cho bạn?'),
        shadowingLines: cleanLines,
        studyVocabulary: cleanVocab,
        studyPhrases: cleanPhrases,
      });
    } catch (err) {
      sendAiError(res, err, 'Lỗi tạo tình huống bằng AI.');
    }
  });

  // 3. Generate Custom Reflex Topic Pack (Listening + Topic Q&A + Contextual Sentence Building)
  app.post('/api/ai/generate-reflex-topic', async (req: Request, res: Response) => {
    try {
      const { topic, level = 'B1' } = req.body ?? {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập chủ đề phản xạ.' });
      }
      const ai = getAiClient();

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Create a complete 3-part English communication reflex pack for the specific topic "${topic.trim()}" calibrated strictly to CEFR level "${level}":
1. listeningItems (4 items):
   - spokenEn: Realistic spoken English audio sentence tailored to CEFR "${level}".
   - promptEn: Concise English comprehension question about spokenEn.
   - promptVi: Exact natural Vietnamese translation of promptEn.
   - choicesEn: Array of exactly 3 realistic multiple-choice options in natural English (calibrated to CEFR "${level}").
   - choices: Array of exactly 3 accurate Vietnamese translations corresponding 1-to-1 with choicesEn at indices 0, 1, 2.
   - correctIndex: Integer 0..2.
   - explanationVi: Concise explanation in Vietnamese citing the key phrase in spokenEn.
2. qaPrompts (3 items): Engaging real-world conversational questions on this topic (questionEn, questionVi, targetChunks array of 2-3 useful phrases for answering).
3. sentenceTasks (3 items): Specific micro-situations in Vietnamese (situationVi) with required/suggested target words or chunks (targetChunks array) and a natural sampleEn answer.
Keep contextVi concise (under 240 characters).`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You design structured English reflex training modules for Vietnamese learners. Return compact valid JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              titleVi: { type: Type.STRING },
              contextVi: { type: Type.STRING },
              listeningItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    spokenEn: { type: Type.STRING },
                    promptEn: { type: Type.STRING },
                    promptVi: { type: Type.STRING },
                    choicesEn: { type: Type.ARRAY, items: { type: Type.STRING } },
                    choices: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanationVi: { type: Type.STRING },
                  },
                  required: ['spokenEn', 'promptEn', 'promptVi', 'choicesEn', 'choices', 'correctIndex', 'explanationVi'],
                },
              },
              qaPrompts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionEn: { type: Type.STRING },
                    questionVi: { type: Type.STRING },
                    targetChunks: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['questionEn', 'questionVi', 'targetChunks'],
                },
              },
              sentenceTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    situationVi: { type: Type.STRING },
                    targetChunks: { type: Type.ARRAY, items: { type: Type.STRING } },
                    grammarFocusVi: { type: Type.STRING },
                    sampleEn: { type: Type.STRING },
                  },
                  required: ['situationVi', 'targetChunks', 'grammarFocusVi', 'sampleEn'],
                },
              },
            },
            required: ['title', 'titleVi', 'contextVi', 'listeningItems', 'qaPrompts', 'sentenceTasks'],
          },
        },
      }, { timeoutMs: 24000 });

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (
        !parsed ||
        !Array.isArray(parsed.listeningItems) ||
        parsed.listeningItems.length === 0 ||
        !Array.isArray(parsed.qaPrompts) ||
        parsed.qaPrompts.length === 0 ||
        !Array.isArray(parsed.sentenceTasks) ||
        parsed.sentenceTasks.length === 0
      ) {
        return res.status(502).json({ error: 'Không thể tạo bộ bài tập phản xạ.' });
      }
      const cleanListeningItems = parsed.listeningItems.slice(0, 10).map((raw) => {
        const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        const rawChoices = Array.isArray(item.choices)
          ? item.choices.slice(0, 4).map((c) => clampStr(c, 220, ''))
          : [];
        const rawChoicesEn = Array.isArray(item.choicesEn)
          ? item.choicesEn.slice(0, 4).map((c) => clampStr(c, 220, ''))
          : [];
        const maxLen = Math.max(rawChoices.length, rawChoicesEn.length, 3);
        const choices = Array.from({ length: Math.min(maxLen, 3) }, (_, idx) =>
          rawChoices[idx] || rawChoicesEn[idx] || `Lựa chọn ${idx + 1}`,
        );
        const choicesEn = rawChoicesEn.length > 0
          ? Array.from({ length: choices.length }, (_, idx) => rawChoicesEn[idx] || choices[idx])
          : undefined;
        const idxNum = typeof item.correctIndex === 'number' ? Math.floor(item.correctIndex) : 0;
        const correctIndex = idxNum >= 0 && idxNum < choices.length ? idxNum : 0;
        return {
          spokenEn: clampStr(item.spokenEn, 320, ''),
          promptEn: clampStr(item.promptEn, 240, '') || undefined,
          promptVi: clampStr(item.promptVi, 240, 'Chọn đáp án đúng với nội dung vừa nghe.'),
          ...(choicesEn ? { choicesEn } : {}),
          choices,
          correctIndex,
          explanationVi: clampStr(item.explanationVi, 360, ''),
        };
      });

      res.json({
        title: clampStr(parsed.title, 135, topic.trim()),
        titleVi: clampStr(parsed.titleVi, 135, topic.trim()),
        contextVi: clampStr(parsed.contextVi, 560, `Chủ đề phản xạ thực tế: ${topic.trim()}`),
        listeningItems: cleanListeningItems,
        qaPrompts: parsed.qaPrompts.slice(0, 10),
        sentenceTasks: parsed.sentenceTasks.slice(0, 10),
      });
    } catch (err) {
      sendAiError(res, err, 'Lỗi tạo chủ đề phản xạ bằng AI.');
    }
  });

  function splitIpaSymbols(rawIpa: string): string[] {
    const cleaned = rawIpa.replace(/[\/\[\]ˈˌ.\s]/g, '').trim();
    if (!cleaned) return [];
    const tokens: string[] = [];
    const multiChar = [
      'tʃ', 'dʒ', 'eɪ', 'aɪ', 'ɔɪ', 'aʊ', 'oʊ', 'əʊ', 'ɪə', 'eə', 'ʊə',
      'iː', 'uː', 'ɑː', 'ɔː', 'ɜː', 'ɜr', 'ɑr', 'ɔr', 'ər',
    ];
    let i = 0;
    while (i < cleaned.length) {
      const two = cleaned.slice(i, i + 2);
      if (multiChar.includes(two)) {
        tokens.push(two);
        i += 2;
        continue;
      }
      const ch = cleaned[i];
      if (i + 1 < cleaned.length && cleaned[i + 1] === 'ː') {
        tokens.push(`${ch}ː`);
        i += 2;
        continue;
      }
      tokens.push(ch);
      i += 1;
    }
    return tokens;
  }

  function parsePhonemeMap(
    phonemeMapRaw: unknown,
    ipa: string,
    wordStr: string,
    wordStatus: 'good' | 'wrong' | 'missing',
  ): Array<{ symbol: string; status: 'correct' | 'wrong' | 'missing' }> {
    const fallbackStatus: 'correct' | 'wrong' | 'missing' =
      wordStatus === 'missing' ? 'missing' : wordStatus === 'wrong' ? 'wrong' : 'correct';

    if (typeof phonemeMapRaw === 'string' && phonemeMapRaw.trim()) {
      const parsed = phonemeMapRaw
        .split(/[,\s]+/)
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry) => {
          const eqIdx = entry.lastIndexOf('=');
          if (eqIdx <= 0) {
            return { symbol: entry, status: fallbackStatus };
          }
          const symbol = entry.slice(0, eqIdx).trim();
          const code = entry.slice(eqIdx + 1).trim();
          if (!symbol) return null;
          const status: 'correct' | 'wrong' | 'missing' =
            wordStatus === 'missing' || code === '-' || code === 'm' || code === 'missing'
              ? 'missing'
              : code === '0' || code === 'x' || code === 'w' || code === 'wrong'
                ? 'wrong'
                : 'correct';
          return { symbol, status };
        })
        .filter((p): p is { symbol: string; status: 'correct' | 'wrong' | 'missing' } => Boolean(p && p.symbol));

      if (parsed.length > 0) {
        return parsed;
      }
    }

    return splitIpaSymbols(ipa || wordStr).map((sym) => ({
      symbol: sym,
      status: fallbackStatus,
    }));
  }

  // 4. Pronunciation Evaluation (Fast Multimodal IPA Phoneme Grading)
  app.post('/api/ai/pronunciation', async (req: Request, res: Response) => {
    try {
      const {
        targetText,
        targetIpa = '',
        audioBase64,
        mimeType = 'audio/webm',
        spokenTextFallback,
        level = 'B1',
      } = req.body ?? {};
      if (!targetText) {
        return res.status(400).json({ error: 'Thiếu câu mẫu cần chấm phát âm.' });
      }
      const ai = getAiClient();

      const hasAudio = typeof audioBase64 === 'string' && audioBase64.trim().length > 64;
      const speechHint = typeof spokenTextFallback === 'string' ? spokenTextFallback.trim() : '';
      if (!hasAudio && !speechHint) {
        return res.status(400).json({ error: 'Chưa thu được giọng nói. Vui lòng nói gần micro và thử lại.' });
      }

      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (hasAudio) {
        parts.push({
          inlineData: {
            mimeType,
            data: audioBase64,
          },
        });
      }

      const ipaHint = typeof targetIpa === 'string' && targetIpa.trim() ? `\nReference IPA: ${targetIpa.trim()}` : '';
      const speechHintClause = speechHint
        ? `\nBrowser live speech-recognition transcript hint (use only to disambiguate faint audio; prioritize what you directly hear in the audio): "${speechHint}"`
        : '';
      const instructionPrompt = hasAudio
        ? `Grade the learner's English audio against target sentence (CEFR ${level}):
Target: "${targetText}"${ipaHint}${speechHintClause}
1. Transcribe strictly what you hear as heardText (if audio has speech, transcribe it; only return "" if completely silent).
2. For EVERY word in Target (in exact order), evaluate:
   - status: "good" | "wrong" | "missing" ("missing" if skipped/inaudible)
   - ipa: standard IPA (e.g. "/wɜːrkt/")
   - spokenIpa: learner's IPA if wrong/missing ("" if good)
   - phonemeMap: compact comma-separated IPA phonemes with status code: "=1" (correct), "=0" (wrong), "=-" (missing/omitted), e.g. "w=1,ɜːr=1,k=0,t=-".
   - tipVi: ultra-short Vietnamese fix ONLY if status !== "good" ("" if good).
3. Keep summaryVi (1-2 short Vietnamese sentences) and phoneticFixesVi (1 concise tip) brief.`
        : `Learner practiced "${targetText}" via recognized speech "${speechHint}" (CEFR ${level}). Evaluate word/IPA accuracy, phonemeMap ("sym=1|0|-"), heardText, and brief Vietnamese tips.`;

      parts.push({ text: instructionPrompt });

      const requestConfig = {
        systemInstruction:
          'Fast, strict English IPA pronunciation scorer for Vietnamese learners. Output ultra-compact JSON. For phonemeMap use "sym=1" (correct), "sym=0" (wrong), "sym=-" (missing) separated by commas. Keep tipVi "" for good words.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            ipaAccuracyPercent: { type: Type.INTEGER },
            fluencyScore: { type: Type.INTEGER },
            intonationScore: { type: Type.INTEGER },
            heardText: { type: Type.STRING },
            summaryVi: { type: Type.STRING },
            phoneticFixesVi: { type: Type.STRING },
            words: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  status: { type: Type.STRING },
                  ipa: { type: Type.STRING },
                  spokenIpa: { type: Type.STRING },
                  phonemeMap: { type: Type.STRING },
                  tipVi: { type: Type.STRING },
                },
                required: ['word', 'status', 'ipa', 'spokenIpa', 'phonemeMap', 'tipVi'],
              },
            },
          },
          required: [
            'score',
            'ipaAccuracyPercent',
            'fluencyScore',
            'intonationScore',
            'heardText',
            'summaryVi',
            'phoneticFixesVi',
            'words',
          ],
        },
      };

      const callFastPronunciation = async () => {
        const attempts: Array<{ model: string; delayMs: number; timeoutMs: number; thinkingLow?: boolean }> = [
          { model: 'gemini-3.5-flash-lite', delayMs: 0, timeoutMs: 20000 },
          { model: 'gemini-4-hydrogen', delayMs: 0, timeoutMs: 18000, thinkingLow: true },
          { model: 'gemini-3.5-flash-lite', delayMs: 550, timeoutMs: 22000 },
        ];
        let lastErr: unknown;
        for (const step of attempts) {
          if (step.delayMs > 0) await sleep(step.delayMs);
          try {
            return await withTimeout(
              ai.models.generateContent({
                model: step.model,
                contents: { parts },
                config: step.thinkingLow
                  ? { ...requestConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : requestConfig,
              }),
              step.timeoutMs,
            );
          } catch (err) {
            lastErr = err;
            if (!isRetryableAiError(err)) throw err;
          }
        }
        throw lastErr;
      };

      const response = await callFastPronunciation();

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể phân tích kết quả phát âm.' });
      }

      const rawWords = Array.isArray(parsed.words) ? (parsed.words as Array<Record<string, unknown>>) : [];
      let totalPhonemes = 0;
      let correctPhonemes = 0;

      const normalizedWords = rawWords.map((w) => {
        const wordStr = typeof w.word === 'string' ? w.word : '';
        const rawStatus = typeof w.status === 'string' ? w.status.toLowerCase() : 'good';
        const status: 'good' | 'wrong' | 'missing' =
          rawStatus === 'missing'
            ? 'missing'
            : rawStatus === 'wrong' || rawStatus === 'needs_work'
              ? 'wrong'
              : 'good';
        const ipa = typeof w.ipa === 'string' ? w.ipa.trim() : '';
        const spokenIpa = typeof w.spokenIpa === 'string' ? w.spokenIpa.trim() : '';
        const tipVi = typeof w.tipVi === 'string' ? w.tipVi.trim() : '';

        const phonemes = parsePhonemeMap(w.phonemeMap, ipa, wordStr, status);

        for (const p of phonemes) {
          totalPhonemes += 1;
          if (p.status === 'correct') correctPhonemes += 1;
        }

        return {
          word: wordStr,
          status,
          ipa,
          spokenIpa,
          tipVi,
          phonemes,
        };
      });

      const computedIpaPct = totalPhonemes > 0 ? Math.round((correctPhonemes / totalPhonemes) * 100) : null;
      const aiIpaPct =
        typeof parsed.ipaAccuracyPercent === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.ipaAccuracyPercent)))
          : null;
      const baseScore = typeof parsed.score === 'number' ? Math.max(0, Math.min(100, Math.round(parsed.score))) : 0;
      const ipaAccuracyPercent = computedIpaPct ?? aiIpaPct ?? baseScore;

      res.json({
        score: baseScore || ipaAccuracyPercent,
        ipaAccuracyPercent,
        fluencyScore: typeof parsed.fluencyScore === 'number' ? parsed.fluencyScore : 0,
        intonationScore: typeof parsed.intonationScore === 'number' ? parsed.intonationScore : 0,
        heardText: typeof parsed.heardText === 'string' ? parsed.heardText : '',
        summaryVi: typeof parsed.summaryVi === 'string' ? parsed.summaryVi : '',
        phoneticFixesVi: typeof parsed.phoneticFixesVi === 'string' ? parsed.phoneticFixesVi : '',
        words: normalizedWords,
      });
    } catch (err) {
      sendAiError(res, err, 'Lỗi phân tích phát âm.');
    }
  });

  // 5a. Roleplay Stage 2A Dialogue Q&A Opener (In-character opening grounded in Stage 1 sample dialogue)
  app.post('/api/ai/roleplay/dialogue-opener', async (req: Request, res: Response) => {
    try {
      const {
        scenarioTitle,
        level = 'B1',
        userRole,
        aiRole,
        languageMode = 'bilingual',
        sampleDialogue = [],
      } = req.body ?? {};

      const dialogueLines = Array.isArray(sampleDialogue)
        ? sampleDialogue
            .slice(0, 18)
            .map((l: { speaker?: string; en?: string }, idx: number) => `${idx + 1}. ${l.speaker || 'Speaker'}: ${l.en || ''}`)
            .filter((s: string) => s.trim().length > 4)
            .join('\n')
        : '';

      if (!dialogueLines) {
        return res.json({
          aiReplyEn: `Hi! Before we improvise freely, what stood out to you most from our conversation just now?`,
          aiReplyVi: `Chào bạn! Trước khi tự do nhập vai, điều gì trong đoạn hội thoại vừa rồi khiến bạn chú ý nhất?`,
          suggestedUserHintEn: `I noticed the part where we discussed the main details—could you clarify that?`,
          aiVoiceStyle: 'Warm, friendly, genuinely curious, conversational with natural pacing',
        });
      }

      const ai = getAiClient();
      const modeNote =
        languageMode === 'english_only'
          ? 'Language mode is ENGLISH ONLY: write aiReplyVi in simple English or brief paraphrase.'
          : 'Provide natural Vietnamese translation in aiReplyVi.';

      const promptText = `You are playing "${aiRole}" talking directly in character to "${userRole}" in scenario "${scenarioTitle}" (Level ${level}).
You both just went through this Stage 1 sample dialogue:
${dialogueLines}

Start STEP 2A (In-Character Q&A about the Sample Dialogue):
- Stay 100% in character as ${aiRole}.
- Greet ${userRole} naturally and ask 1 specific, engaging question in English directly about what happened, what was decided, or a key detail/expression from the sample dialogue above, AND invite them to ask you any question about it too.
- Keep it concise (1-2 sentences) matching CEFR ${level}.
- ${modeNote}
- Also write "suggestedUserHintEn" (a natural 1-sentence sample reply/question for ${userRole}) and "aiVoiceStyle" (a vivid 8-14 word English vocal direction describing the authentic human emotion and tone for speaking aiReplyEn).`;

      const config = {
        systemInstruction: 'Return compact valid JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            aiReplyEn: { type: Type.STRING },
            aiReplyVi: { type: Type.STRING },
            suggestedUserHintEn: { type: Type.STRING },
            aiVoiceStyle: { type: Type.STRING },
          },
          required: ['aiReplyEn', 'aiReplyVi', 'suggestedUserHintEn', 'aiVoiceStyle'],
        },
      };

      const attempts: Array<{ model: string; timeoutMs: number; thinkingLow?: boolean }> = [
        { model: 'gemini-3.5-flash-lite', timeoutMs: 14000 },
        { model: 'gemini-4-hydrogen', timeoutMs: 16000, thinkingLow: true },
      ];
      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastErr: unknown;
      for (const step of attempts) {
        try {
          response = await withTimeout(
            ai.models.generateContent({
              model: step.model,
              contents: promptText,
              config: step.thinkingLow ? { ...config, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : config,
            }),
            step.timeoutMs,
          );
          break;
        } catch (err) {
          lastErr = err;
          if (!isRetryableAiError(err)) throw err;
        }
      }
      if (!response) throw lastErr;

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (!parsed || typeof parsed.aiReplyEn !== 'string' || !parsed.aiReplyEn.trim()) {
        return res.json({
          aiReplyEn: `Speaking of our conversation just now, what do you think about how we handled the main point? Feel free to ask me anything about it too!`,
          aiReplyVi: `Nhắc lại cuộc trò chuyện vừa rồi, bạn nghĩ sao về cách chúng ta xử lý vấn đề chính? Cứ thoải mái hỏi mình thêm nhé!`,
          suggestedUserHintEn: `I thought it went well, though could you remind me why that part mattered?`,
          aiVoiceStyle: 'Warm, conversational, genuinely curious with natural rhythm',
        });
      }
      return res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Không thể khởi tạo phần hỏi đáp hội thoại mẫu.');
    }
  });

  // 5b. Roleplay Turn (Audio or Text -> Transcribe + Coaching + In-Character Reply + Emotional Voice Direction)
  app.post('/api/ai/roleplay/turn', async (req: Request, res: Response) => {
    try {
      const {
        scenarioTitle,
        level = 'B1',
        userRole,
        aiRole,
        history = [],
        audioBase64,
        mimeType = 'audio/webm',
        userText,
        spokenTextFallback,
        languageMode = 'bilingual',
        roleplayPhase = 'free_roleplay',
        sampleDialogue = [],
        dialogueQaTurnsCount = 0,
        expectedUserLine = '',
        expectedUserLineVi = '',
      } = req.body ?? {};

      const hasAudio = typeof audioBase64 === 'string' && audioBase64.trim().length > 64;
      const speechHint = typeof spokenTextFallback === 'string' ? spokenTextFallback.trim() : '';
      const typedText = typeof userText === 'string' ? userText.trim() : '';

      if (!hasAudio && !typedText && !speechHint) {
        return res.status(400).json({ error: 'Chưa thu được giọng nói hoặc câu trả lời. Vui lòng nói gần micro hơn hoặc nhập câu.' });
      }
      const ai = getAiClient();

      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (hasAudio) {
        parts.push({ inlineData: { mimeType, data: audioBase64 } });
      }

      const historySummary = Array.isArray(history)
        ? history.map((m: { speaker: string; text: string }) => `${m.speaker}: ${m.text}`).join('\n')
        : '';

      const sampleDialogueSummary = Array.isArray(sampleDialogue)
        ? sampleDialogue
            .slice(0, 24)
            .map((l: { speaker?: string; en?: string }, idx: number) => `${idx + 1}. ${l.speaker || 'Speaker'}: ${l.en || ''}`)
            .filter((s: string) => s.trim().length > 4)
            .join('\n')
        : '';

      const modeNote =
        languageMode === 'english_only'
          ? 'Language mode is ENGLISH ONLY: write coachingVi in crisp simple English so the learner stays immersed, keep betterAlternativeEn natural, and respond strictly in English.'
          : 'Evaluate their turn concisely in Vietnamese (coachingVi), provide Vietnamese translation (aiReplyVi), and suggest a slightly more natural alternative (betterAlternativeEn).';

      const userTurnInstruction = hasAudio
        ? `Transcribe what the user just said in the audio as userTranscript${speechHint ? ` (browser speech recognition hint: "${speechHint}" — trust the audio first, use hint if faint)` : ''}. Never return an empty userTranscript if speech is audible.`
        : `The user just said/typed: "${typedText || speechHint}". Use this as userTranscript.`;

      const cleanExpectedLine = typeof expectedUserLine === 'string' ? expectedUserLine.trim() : '';
      const cleanExpectedLineVi = typeof expectedUserLineVi === 'string' ? expectedUserLineVi.trim() : '';

      const phaseInstruction =
        roleplayPhase === 'dialogue_qa' && cleanExpectedLine
          ? `CURRENT PHASE — STEP 2A: SCRIPTED CHARACTER ROLEPLAY USING THE SAMPLE DIALOGUE:
Full Sample Dialogue:
${sampleDialogueSummary}

Target character line that ${userRole} was supposed to say in this turn:
"${cleanExpectedLine}"${cleanExpectedLineVi ? ` (Meaning: ${cleanExpectedLineVi})` : ''}

Rules for Step 2A (Character Script Roleplay):
- Stay in character as ${aiRole} interacting with ${userRole}.
- Compare the user's spoken/typed response against the target character line "${cleanExpectedLine}" (accept natural minor phrasing variants if meaning and tone fit ${userRole}, and gently point out missed key words or pronunciation/grammar issues in coachingVi).
- Set "betterAlternativeEn" to the exact sample dialogue line "${cleanExpectedLine}" (or a polished version if the user paraphrased cleanly).
- Keep "aiReplyEn" as a very brief natural reaction (max 1 short sentence) matching the character ${aiRole} (the client UI will automatically play the exact next scripted character line from the sample dialogue).
- Set readyForFreeRoleplay: false.`
          : roleplayPhase === 'dialogue_qa' && sampleDialogueSummary
            ? `CURRENT PHASE — STEP 2A: IN-CHARACTER SAMPLE DIALOGUE ROLEPLAY:
Reference Stage 1 Sample Dialogue:
${sampleDialogueSummary}

Rules for Step 2A:
- Stay 100% in character as ${aiRole} talking with ${userRole} following the sample dialogue flow above.
- If they have already completed ${Number(dialogueQaTurnsCount) + 1} >= 2 solid exchanges, invite them toward free roleplay & set readyForFreeRoleplay: true.`
            : `${sampleDialogueSummary ? `Background Sample Dialogue already practiced:\n${sampleDialogueSummary}\n\n` : ''}CURRENT PHASE — STEP 2B: OPEN-ENDED AI ROLEPLAY & LIVE Q&A:
- Continue seamlessly in character as ${aiRole} in a lively, realistic back-and-forth Q&A and roleplay beyond the sample script.
- React with authentic human emotion, answer ${userRole}'s questions thoroughly yet concisely, and keep the conversation moving naturally. Set readyForFreeRoleplay: false.`;

      parts.push({
        text: `Roleplay scenario: "${scenarioTitle}" (Level ${level}).
User role: ${userRole}. Your AI role: ${aiRole}.
${phaseInstruction}

Conversation so far:
${historySummary || '(Start of conversation)'}

${userTurnInstruction}
${modeNote} Respond naturally in-character as ${aiRole} matching CEFR ${level}.
Also include:
- "turnScore": integer from 0 to 100 evaluating naturalness, clarity, and relevance of the user's turn.
- "aiVoiceStyle": 8-14 English words describing the specific human emotion, warmth, and vocal delivery for speaking aiReplyEn (e.g., "Warm, empathetic, genuinely pleased with natural conversational pauses").
- "readyForFreeRoleplay": boolean.`,
      });

      const roleplayConfig = {
        systemInstruction:
          'You stay naturally in character with authentic human emotion while providing concise micro-coaching for the user turn.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            userTranscript: { type: Type.STRING },
            turnScore: { type: Type.INTEGER, description: 'Score on a 0-100 scale' },
            coachingVi: { type: Type.STRING },
            betterAlternativeEn: { type: Type.STRING },
            aiReplyEn: { type: Type.STRING },
            aiReplyVi: { type: Type.STRING },
            suggestedUserHintEn: { type: Type.STRING },
            aiVoiceStyle: { type: Type.STRING },
            readyForFreeRoleplay: { type: Type.BOOLEAN },
          },
          required: [
            'userTranscript',
            'turnScore',
            'coachingVi',
            'betterAlternativeEn',
            'aiReplyEn',
            'aiReplyVi',
            'suggestedUserHintEn',
            'aiVoiceStyle',
            'readyForFreeRoleplay',
          ],
        },
      };

      const callRoleplayTurn = async () => {
        const attempts: Array<{ model: string; delayMs: number; timeoutMs: number; thinkingLow?: boolean }> = [
          { model: 'gemini-3.5-flash-lite', delayMs: 0, timeoutMs: 20000 },
          { model: 'gemini-4-hydrogen', delayMs: 0, timeoutMs: 18000, thinkingLow: true },
          { model: 'gemini-3.5-flash-lite', delayMs: 550, timeoutMs: 22000 },
        ];
        let lastErr: unknown;
        for (const step of attempts) {
          if (step.delayMs > 0) await sleep(step.delayMs);
          try {
            return await withTimeout(
              ai.models.generateContent({
                model: step.model,
                contents: { parts },
                config: step.thinkingLow
                  ? { ...roleplayConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : roleplayConfig,
              }),
              step.timeoutMs,
            );
          } catch (err) {
            lastErr = err;
            if (!isRetryableAiError(err)) throw err;
          }
        }
        throw lastErr;
      };

      const response = await callRoleplayTurn();

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể xử lý lượt nhập vai.' });
      }
      if (typeof parsed.userTranscript !== 'string' || !parsed.userTranscript.trim()) {
        parsed.userTranscript = typedText || speechHint || '';
      }
      if (typeof parsed.aiVoiceStyle !== 'string' || !parsed.aiVoiceStyle.trim()) {
        parsed.aiVoiceStyle = 'Warm, expressive, natural human conversation with authentic inflection';
      }
      res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Lỗi xử lý hội thoại nhập vai.');
    }
  });

  // 6. Roleplay Final Communication Rubric Evaluation
  app.post('/api/ai/roleplay/evaluate', async (req: Request, res: Response) => {
    try {
      const { scenarioTitle, level = 'B1', userRole, turns = [] } = req.body ?? {};
      const ai = getAiClient();

      const transcriptText = Array.isArray(turns)
        ? turns.map((t: { speaker: string; text: string }) => `${t.speaker}: ${t.text}`).join('\n')
        : '';

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Evaluate the learner's overall English communication performance in roleplay "${scenarioTitle}" (Level ${level}, user played ${userRole}):
${transcriptText}

Score 0-100 across: overallScore, pronunciation, fluency, vocabulary, grammar.
Provide clear bilingual Vietnamese feedback: strengthsVi, improvementsVi, nextGoalVi, AND extract up to 4 concrete mistakes from the learner's turns as "mistakes" ({ userSentence, correctionEn, explanationVi, category: "grammar" | "vocabulary" | "pronunciation" }). If the learner made zero errors, suggest 1 subtle native-level upgrade.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You are an encouraging yet rigorous English communication assessor for Vietnamese learners.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: { type: Type.INTEGER },
              pronunciation: { type: Type.INTEGER },
              fluency: { type: Type.INTEGER },
              vocabulary: { type: Type.INTEGER },
              grammar: { type: Type.INTEGER },
              summaryVi: { type: Type.STRING },
              strengthsVi: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvementsVi: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextGoalVi: { type: Type.STRING },
              mistakes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    userSentence: { type: Type.STRING },
                    correctionEn: { type: Type.STRING },
                    explanationVi: { type: Type.STRING },
                    category: { type: Type.STRING },
                  },
                  required: ['userSentence', 'correctionEn', 'explanationVi', 'category'],
                },
              },
            },
            required: [
              'overallScore',
              'pronunciation',
              'fluency',
              'vocabulary',
              'grammar',
              'summaryVi',
              'strengthsVi',
              'improvementsVi',
              'nextGoalVi',
              'mistakes',
            ],
          },
        },
      }, { timeoutMs: 24000 });

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể chấm điểm tổng kết hội thoại.' });
      }
      res.json({
        overallScore: typeof parsed.overallScore === 'number' ? parsed.overallScore : 75,
        pronunciation: typeof parsed.pronunciation === 'number' ? parsed.pronunciation : 75,
        fluency: typeof parsed.fluency === 'number' ? parsed.fluency : 75,
        vocabulary: typeof parsed.vocabulary === 'number' ? parsed.vocabulary : 75,
        grammar: typeof parsed.grammar === 'number' ? parsed.grammar : 75,
        summaryVi: typeof parsed.summaryVi === 'string' ? parsed.summaryVi : '',
        strengthsVi: Array.isArray(parsed.strengthsVi) ? parsed.strengthsVi : [],
        improvementsVi: Array.isArray(parsed.improvementsVi) ? parsed.improvementsVi : [],
        nextGoalVi: typeof parsed.nextGoalVi === 'string' ? parsed.nextGoalVi : '',
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      });
    } catch (err) {
      sendAiError(res, err, 'Lỗi chấm điểm hội thoại.');
    }
  });

  // 6b. Generate Complete Structured Lesson (Flow 2: Intro -> Vocab -> Expressions -> Dialogue -> Quiz -> Roleplay)
  app.post('/api/ai/generate-lesson', async (req: Request, res: Response) => {
    try {
      const {
        categoryId,
        categoryTitleVi,
        topicId,
        titleEn,
        titleVi,
        summaryVi,
        level = 'B1',
      } = req.body ?? {};
      if (!titleEn || !topicId) {
        return res.status(400).json({ error: 'Thiếu thông tin chủ đề bài học.' });
      }

      const lessonKey = `${String(topicId)}_${String(level)}`;
      if (structuredLessonCache.has(lessonKey)) {
        return res.json(structuredLessonCache.get(lessonKey));
      }

      const ai = getAiClient();

      const LESSON_SPECS: Record<
        string,
        {
          dialogueLines: number;
          vocabCount: number;
          exprCount: number;
          quizCount: number;
          depthGuide: string;
        }
      > = {
        A1: {
          dialogueLines: 10,
          vocabCount: 6,
          exprCount: 5,
          quizCount: 5,
          depthGuide:
            'Beginner practical survival English: short, natural everyday sentences (6-12 words per turn), high-frequency daily words, clear polite questions & answers.',
        },
        A2: {
          dialogueLines: 14,
          vocabCount: 6,
          exprCount: 5,
          quizCount: 5,
          depthGuide:
            'Elementary real-world communication: natural back-and-forth exchanges (8-14 words per turn) with clarifying follow-up questions and practical resolution.',
        },
        B1: {
          dialogueLines: 16,
          vocabCount: 7,
          exprCount: 6,
          quizCount: 5,
          depthGuide:
            'Intermediate everyday & workplace communication: realistic turns (10-17 words per turn) using practical phrasal verbs, common collocations, and polite requests.',
        },
        B2: {
          dialogueLines: 18,
          vocabCount: 8,
          exprCount: 6,
          quizCount: 6,
          depthGuide:
            'Upper-intermediate professional/real-life fluency: detailed realistic exchanges (12-20 words per turn) with natural hedging, clarification, and practical native chunks.',
        },
        C1: {
          dialogueLines: 20,
          vocabCount: 8,
          exprCount: 7,
          quizCount: 6,
          depthGuide:
            'Advanced real-world mastery: authentic nuanced exchanges (14-24 words per turn) featuring diplomatic framing, persuasive negotiation, and idiomatic chunks.',
        },
      };

      const spec = LESSON_SPECS[String(level)] || LESSON_SPECS.B1;
      const topicDesc = `"${titleEn}" (${titleVi || ''}) in category "${categoryTitleVi || categoryId || 'General'}" at CEFR level "${level}"`;
      const contextLine = summaryVi || 'Real-life practical communication scenario.';

      // Single consolidated AI request halves quota consumption and minimizes rate-limit/503 failure surface.
      const response = await generateWithRetry(
        ai,
        {
          model: 'gemini-4-hydrogen',
          contents: `Generate a complete, practical structured English lesson for Vietnamese learners on ${topicDesc}.
Context brief: ${contextLine}

Strict requirements:
1. Real-world applicability ONLY: authentic modern spoken English used in real-life daily, service, or workplace situations—never stiff textbook English.
2. introVi: 2 crisp Vietnamese sentences explaining the situation and why it matters.
3. objectivesVi: 3 concrete practical learning outcomes in Vietnamese.
4. vocabulary: EXACTLY ${spec.vocabCount} practical words/collocations essential for this situation (word, ipa, partOfSpeech, meaningVi, exampleEn, exampleVi).
5. expressions: EXACTLY ${spec.exprCount} high-utility spoken chunks native speakers say in this situation (phrase, meaningVi, usageNoteVi, exampleEn).
6. dialogue: EXACTLY ${spec.dialogueLines} alternating lines (${spec.depthGuide}). Keep ipa concise (key words/chunks) and focusPhoneme 1 short Vietnamese tip.
7. userRole, aiRole, openingAiLine, openingAiLineVi for the follow-up AI roleplay.
8. quiz: EXACTLY ${spec.quizCount} practical multiple-choice questions testing vocabulary/expressions from this lesson (questionVi, questionEn, 3 choices, correctIndex 0..2, explanationVi).`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction:
              'You are an expert bilingual English-Vietnamese curriculum architect. Output compact valid JSON matching the exact schema.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                introVi: { type: Type.STRING },
                objectivesVi: { type: Type.ARRAY, items: { type: Type.STRING } },
                vocabulary: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      word: { type: Type.STRING },
                      ipa: { type: Type.STRING },
                      partOfSpeech: { type: Type.STRING },
                      meaningVi: { type: Type.STRING },
                      exampleEn: { type: Type.STRING },
                      exampleVi: { type: Type.STRING },
                    },
                    required: ['word', 'ipa', 'partOfSpeech', 'meaningVi', 'exampleEn', 'exampleVi'],
                  },
                },
                expressions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phrase: { type: Type.STRING },
                      meaningVi: { type: Type.STRING },
                      usageNoteVi: { type: Type.STRING },
                      exampleEn: { type: Type.STRING },
                    },
                    required: ['phrase', 'meaningVi', 'usageNoteVi', 'exampleEn'],
                  },
                },
                dialogue: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      speaker: { type: Type.STRING },
                      en: { type: Type.STRING },
                      vi: { type: Type.STRING },
                      ipa: { type: Type.STRING },
                      focusPhoneme: { type: Type.STRING },
                    },
                    required: ['speaker', 'en', 'vi', 'ipa', 'focusPhoneme'],
                  },
                },
                userRole: { type: Type.STRING },
                aiRole: { type: Type.STRING },
                openingAiLine: { type: Type.STRING },
                openingAiLineVi: { type: Type.STRING },
                quiz: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      questionVi: { type: Type.STRING },
                      questionEn: { type: Type.STRING },
                      choices: { type: Type.ARRAY, items: { type: Type.STRING } },
                      correctIndex: { type: Type.INTEGER },
                      explanationVi: { type: Type.STRING },
                    },
                    required: ['questionVi', 'questionEn', 'choices', 'correctIndex', 'explanationVi'],
                  },
                },
              },
              required: [
                'introVi',
                'objectivesVi',
                'vocabulary',
                'expressions',
                'dialogue',
                'userRole',
                'aiRole',
                'openingAiLine',
                'openingAiLineVi',
                'quiz',
              ],
            },
          },
        },
        { allowLiteFallback: true, maxAttempts: 1, timeoutMs: 24000 },
      );

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (
        !parsed ||
        !Array.isArray(parsed.dialogue) ||
        parsed.dialogue.length === 0 ||
        !Array.isArray(parsed.vocabulary) ||
        !Array.isArray(parsed.expressions) ||
        !Array.isArray(parsed.quiz)
      ) {
        return res.status(502).json({ error: 'Không thể biên soạn bài học từ AI. Vui lòng thử lại.' });
      }

      const lessonPayload = {
        lessonKey,
        categoryId,
        topicId,
        titleEn,
        titleVi: titleVi || titleEn,
        level,
        ...parsed,
      };
      if (structuredLessonCache.size >= 100) {
        const oldestKey = structuredLessonCache.keys().next().value;
        if (oldestKey) structuredLessonCache.delete(oldestKey);
      }
      structuredLessonCache.set(lessonKey, lessonPayload);
      res.json(lessonPayload);
    } catch (err) {
      sendAiError(res, err, 'Lỗi tạo bài học theo chủ đề.');
    }
  });

  // 6c. Placement Test Speaking Mini-Check
  app.post('/api/ai/placement-speaking', async (req: Request, res: Response) => {
    try {
      const { promptEn, audioBase64, mimeType = 'audio/webm', textFallback } = req.body ?? {};
      if (!audioBase64 && !textFallback) {
        return res.status(400).json({ error: 'Thiếu câu trả lời phần nói.' });
      }
      const ai = getAiClient();
      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (audioBase64) {
        parts.push({ inlineData: { mimeType, data: audioBase64 } });
      }
      parts.push({
        text: `Assess this learner's English speaking sample for placement estimation.
Prompt: "${promptEn}"
${audioBase64 ? 'Listen to audio and transcribe it as transcript.' : `Text response: "${textFallback}"`}
Estimate CEFR level ("A1" | "A2" | "B1" | "B2" | "C1"), score (0-100), and provide brief feedbackVi in Vietnamese.`,
      });

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You estimate CEFR speaking level fairly and encouragingly for Vietnamese learners.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcript: { type: Type.STRING },
              estimatedLevel: { type: Type.STRING },
              score: { type: Type.INTEGER },
              feedbackVi: { type: Type.STRING },
            },
            required: ['transcript', 'estimatedLevel', 'score', 'feedbackVi'],
          },
        },
      });

      const parsed = safeJsonParse(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể đánh giá phần nói.' });
      }
      res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Lỗi đánh giá phần nói Placement Test.');
    }
  });

  // 7. Expressive & Fast Gemini Text-to-Speech + Live Native Audio Expressive Engine + Persistent Disk Cache
  const ttsAudioCache = new Map<string, string>();
  const ttsInflightMap = new Map<string, Promise<string | null>>();
  const ttsLiteCallMs: number[] = [];
  const ttsExpCallMs: number[] = [];
  let ttsLiteCooldownUntilMs = 0;
  let ttsExpCooldownUntilMs = 0;
  let activeInteractiveTtsCount = 0;

  let ttsDiskCacheDir = path.join(process.cwd(), '.tts-audio-cache');
  try {
    fs.mkdirSync(ttsDiskCacheDir, { recursive: true });
    const probePath = path.join(ttsDiskCacheDir, '.write-probe');
    fs.writeFileSync(probePath, 'ok');
    fs.unlinkSync(probePath);
  } catch {
    ttsDiskCacheDir = path.join(os.tmpdir(), 'suaspeak-tts-cache-v3');
    try {
      fs.mkdirSync(ttsDiskCacheDir, { recursive: true });
    } catch {
      // Ignore disk cache mkdir errors
    }
  }

  function getTtsDiskFilePath(cacheKey: string): string {
    const hash = crypto.createHash('sha1').update(cacheKey).digest('hex');
    return path.join(ttsDiskCacheDir, `${hash}.b64`);
  }

  function hasTtsCacheSync(cacheKey: string): boolean {
    if (ttsAudioCache.has(cacheKey)) return true;
    try {
      return fs.existsSync(getTtsDiskFilePath(cacheKey));
    } catch {
      return false;
    }
  }

  function readTtsCache(cacheKey: string): string | null {
    const mem = ttsAudioCache.get(cacheKey);
    if (mem) {
      ttsAudioCache.delete(cacheKey);
      ttsAudioCache.set(cacheKey, mem);
      return mem;
    }
    try {
      const fp = getTtsDiskFilePath(cacheKey);
      if (fs.existsSync(fp)) {
        const diskData = fs.readFileSync(fp, 'utf8').trim();
        if (diskData) {
          if (ttsAudioCache.size >= 800) {
            const oldestKey = ttsAudioCache.keys().next().value;
            if (oldestKey) ttsAudioCache.delete(oldestKey);
          }
          ttsAudioCache.set(cacheKey, diskData);
          return diskData;
        }
      }
    } catch {
      // Ignore disk cache read errors
    }
    return null;
  }

  function writeTtsCache(cacheKey: string, base64Audio: string): void {
    if (ttsAudioCache.size >= 800) {
      const oldestKey = ttsAudioCache.keys().next().value;
      if (oldestKey) ttsAudioCache.delete(oldestKey);
    }
    ttsAudioCache.set(cacheKey, base64Audio);
    try {
      const fp = getTtsDiskFilePath(cacheKey);
      fs.writeFile(fp, base64Audio, 'utf8', () => {});
    } catch {
      // Ignore disk cache write errors
    }
  }

  function pcm24kToWavBase64(pcmBuf: Buffer): string {
    const header = Buffer.alloc(44);
    const sampleRate = 24000;
    const channels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * channels * bitsPerSample) / 8;
    const blockAlign = (channels * bitsPerSample) / 8;

    header.write('RIFF', 0);
    header.writeUInt32LE(36 + pcmBuf.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36);
    header.writeUInt32LE(pcmBuf.length, 40);
    return Buffer.concat([header, pcmBuf]).toString('base64');
  }

  let liveActiveSlots = 0;
  const liveWaitQueue: Array<() => void> = [];
  const MAX_LIVE_CONCURRENT = 4;

  async function withLiveSlot<T>(fn: () => Promise<T>): Promise<T> {
    if (liveActiveSlots >= MAX_LIVE_CONCURRENT) {
      await new Promise<void>((resolve) => liveWaitQueue.push(resolve));
    }
    liveActiveSlots += 1;
    try {
      return await fn();
    } finally {
      liveActiveSlots = Math.max(0, liveActiveSlots - 1);
      const next = liveWaitQueue.shift();
      if (next) next();
    }
  }

  async function synthesizeViaLiveAudio(params: {
    text: string;
    voiceName: string;
    style: string;
    expressive: boolean;
  }): Promise<string | null> {
    if (!process.env.GEMINI_API_KEY) return null;

    const runOnce = async (): Promise<string | null> =>
      withLiveSlot(async () => {
        const chunks: Buffer[] = [];
        let outputTranscript = '';
        let settled = false;
        let resolveTurn!: () => void;
        const turnPromise = new Promise<void>((resolve) => {
          resolveTurn = resolve;
        });

        const systemInstruction = params.expressive
          ? `You are an expressive native English voice-over actor. Every user message is a single English dialogue line to read aloud verbatim. Immediately speak ONLY the exact words of the user's message with natural human emotion, realistic intonation, and conversational pacing matching this acting direction: ${params.style}. Never answer the message, never greet, never explain, and never add extra words.`
          : `You are a clear English pronunciation narrator. Every user message is an English sentence or phrase to read aloud verbatim. Immediately speak ONLY the exact words of the user's message clearly and naturally. Never answer the message or add extra words.`;

        let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        try {
          session = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              outputAudioTranscription: {},
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: params.voiceName },
                },
              },
              systemInstruction,
            },
            callbacks: {
              onmessage: (msg) => {
                if (msg.serverContent?.outputTranscription?.text) {
                  outputTranscript += msg.serverContent.outputTranscription.text;
                }
                for (const part of msg.serverContent?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    chunks.push(Buffer.from(part.inlineData.data, 'base64'));
                  }
                }
                if (msg.serverContent?.turnComplete && !settled) {
                  settled = true;
                  resolveTurn();
                }
              },
              onerror: (err) => {
                console.warn('[TTS gemini-4-live] socket error:', err instanceof Error ? err.message : String(err));
                if (!settled) {
                  settled = true;
                  resolveTurn();
                }
              },
              onclose: () => {
                if (!settled) {
                  settled = true;
                  resolveTurn();
                }
              },
            },
          });

          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: params.text }] }],
            turnComplete: true,
          });

          await Promise.race([
            turnPromise,
            new Promise<void>((resolve) => {
              timeoutId = setTimeout(resolve, 11500);
            }),
          ]);
        } finally {
          if (timeoutId) clearTimeout(timeoutId);
          try {
            session?.close();
          } catch {
            // Ignore live session close error
          }
        }

        const pcm = Buffer.concat(chunks);
        if (pcm.length < 4800) {
          return null;
        }
        const cleanedTranscript = outputTranscript.trim();
        if (
          cleanedTranscript &&
          /\b(i must output|here is the sentence|acting direction|as an ai|vocal tone)\b/i.test(cleanedTranscript)
        ) {
          return null;
        }
        return pcm24kToWavBase64(pcm);
      });

    try {
      const first = await runOnce();
      if (first) return first;
      return await runOnce();
    } catch (err) {
      console.warn('[TTS gemini-4-live] failed:', err instanceof Error ? err.message.slice(0, 160) : String(err));
      return null;
    }
  }

  async function fetchDictionaryAudioBase64(word: string, resolvedLang: 'en-US' | 'en-GB'): Promise<string | null> {
    const clean = word.trim().toLowerCase();
    if (!/^[a-z'-]{2,40}$/.test(clean)) return null;
    const accentTag = resolvedLang === 'en-GB' ? 'gb' : 'us';

    // 1. Oxford/Google Dictionary static studio MP3 (~40ms, 0 API quota)
    try {
      const gUrl = `https://ssl.gstatic.com/dictionary/static/sounds/20200429/${encodeURIComponent(clean)}--_${accentTag}_1.mp3`;
      const gResp = await fetch(gUrl, { signal: AbortSignal.timeout(2200) });
      if (gResp.ok) {
        const buf = Buffer.from(await gResp.arrayBuffer());
        if (buf.length > 400) {
          return buf.toString('base64');
        }
      }
    } catch {
      // Fall through to dictionaryapi.dev
    }

    // 2. Free Dictionary API fallback (~45ms, 0 API quota)
    try {
      const dResp = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`, {
        signal: AbortSignal.timeout(2400),
      });
      if (dResp.ok) {
        const entries = (await dResp.json()) as Array<{ phonetics?: Array<{ audio?: string }> }>;
        const urls = (Array.isArray(entries) ? entries : [])
          .flatMap((e) => (Array.isArray(e.phonetics) ? e.phonetics : []))
          .map((p) => (typeof p?.audio === 'string' ? p.audio.trim() : ''))
          .filter((u) => u.startsWith('http'));
        const preferred =
          urls.find((u) => u.toLowerCase().includes(`-${accentTag}.mp3`)) ||
          urls.find((u) => u.toLowerCase().includes('-us.mp3')) ||
          urls[0];
        if (preferred) {
          const mp3Resp = await fetch(preferred, { signal: AbortSignal.timeout(2400) });
          if (mp3Resp.ok) {
            const buf = Buffer.from(await mp3Resp.arrayBuffer());
            if (buf.length > 400) {
              return buf.toString('base64');
            }
          }
        }
      }
    } catch {
      // Ignore dictionary lookup errors
    }

    return null;
  }

  function parseCooldownMs(err: unknown): number {
    const msg = err instanceof Error ? err.message : String(err || '');
    if (msg.includes('per day') || /\d+h\d+m/i.test(msg)) {
      return 60 * 60 * 1000;
    }
    const retryMatch = msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
    return retryMatch ? Math.min(120000, Math.max(8000, Math.ceil(Number(retryMatch[1])) * 1000)) : 20000;
  }

  function inferExpressiveDeliveryCue(text: string): string {
    const lower = text.trim().toLowerCase();
    const cues: string[] = [];
    if (text.includes('!')) {
      cues.push('genuine enthusiasm, bright smile in the voice, and lively emotional energy');
    }
    if (text.includes('?')) {
      cues.push('authentic conversational curiosity with a natural rising question inflection');
    }
    if (/\b(sorry|apologize|apologies|afraid|unfortunately|excuse me|pardon|worry|problem)\b/.test(lower)) {
      cues.push('sincere, gentle, empathetic warmth');
    } else if (/\b(welcome|hi|hello|good morning|good afternoon|great|awesome|wonderful|love|glad|happy|pleasure|thank)\b/.test(lower)) {
      cues.push('warm, friendly, welcoming expression');
    }
    if (/^(well,|oh,|actually,|hmm|you know|sure,|of course|alright|okay)/.test(lower)) {
      cues.push('natural conversational beat and relaxed human phrasing');
    }
    return cues.length > 0
      ? cues.join('; ')
      : 'warm conversational flow, natural pauses between clauses, and expressive human intonation';
  }

  function buildDeterministicTtsParams(params: {
    text: string;
    voiceName?: string;
    style?: string;
    emotion?: string;
    expressive?: boolean;
    language?: string;
  }) {
    const cleanText = params.text.trim().slice(0, 1400);
    const resolvedLang: 'en-US' | 'en-GB' = params.language === 'en-GB' ? 'en-GB' : 'en-US';
    const resolvedVoice = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].includes(String(params.voiceName))
      ? String(params.voiceName)
      : 'Kore';
    const expressive = params.expressive !== false;
    const isSingleVocabWord = /^[a-zA-Z'-]{2,40}$/.test(cleanText);
    const baseStyle =
      typeof params.style === 'string' && params.style.trim()
        ? params.style.trim()
        : expressive
          ? 'Warm, engaging, genuinely human native speaker in real-life dialogue'
          : 'Clear, natural native English pronunciation, crisp and pleasant';
    const emotionCue =
      typeof params.emotion === 'string' && params.emotion.trim() ? `, conveying ${params.emotion.trim()}` : '';
    const expressiveCue = expressive ? inferExpressiveDeliveryCue(cleanText) : '';
    const effectiveStyle = !expressive
      ? `${baseStyle}${emotionCue}`
      : `${baseStyle}${emotionCue}. Perform with ${expressiveCue}. Express real human feeling, subtle breath and micro-pauses, varied pitch contour, and lively conversational rhythm—never flat, monotone, or robotic.`;

    const cacheKey = isSingleVocabWord && !expressive
      ? `v3:dict:${resolvedLang}:${cleanText.toLowerCase()}`
      : `v3:${resolvedVoice}:${resolvedLang}:${expressive ? 'exp' : 'std'}:${cleanText}`;

    return { cleanText, resolvedLang, resolvedVoice, expressive, isSingleVocabWord, effectiveStyle, cacheKey };
  }

  async function synthesizeTtsAudio(params: {
    text: string;
    voiceName?: string;
    style?: string;
    emotion?: string;
    expressive?: boolean;
    language?: string;
    allowAi?: boolean;
    isInteractive?: boolean;
  }): Promise<{ audioBase64: string | null; mimeType?: string; useBrowserTts?: boolean }> {
    const resolved = buildDeterministicTtsParams(params);
    if (!resolved.cleanText) return { audioBase64: null, useBrowserTts: true };

    const { cleanText, resolvedLang, resolvedVoice, expressive, isSingleVocabWord, effectiveStyle, cacheKey } = resolved;
    const allowAi = params.allowAi !== false;

    const cached = readTtsCache(cacheKey);
    if (cached) {
      return { audioBase64: cached, mimeType: cached.startsWith('UklGR') ? 'audio/wav' : 'audio/mpeg' };
    }

    const existingInflight = ttsInflightMap.get(cacheKey);
    if (existingInflight) {
      const joined = await existingInflight;
      return joined
        ? { audioBase64: joined, mimeType: joined.startsWith('UklGR') ? 'audio/wav' : 'audio/mpeg' }
        : { audioBase64: null, useBrowserTts: true };
    }

    const runPromise = (async (): Promise<string | null> => {
      if (params.isInteractive) activeInteractiveTtsCount += 1;
      try {
        // Fast studio dictionary MP3 path for single English vocabulary words (~45ms, zero AI quota!)
        if (!expressive && isSingleVocabWord) {
          const dictB64 = await fetchDictionaryAudioBase64(cleanText, resolvedLang);
          if (dictB64) {
            writeTtsCache(cacheKey, dictB64);
            return dictB64;
          }
        }

        if (!allowAi || !process.env.GEMINI_API_KEY) {
          return null;
        }

        const now = Date.now();
        while (ttsLiteCallMs.length > 0 && now - ttsLiteCallMs[0] > 62000) ttsLiteCallMs.shift();
        while (ttsExpCallMs.length > 0 && now - ttsExpCallMs[0] > 62000) ttsExpCallMs.shift();

        const candidateModels: string[] = [];
        if (expressive) {
          if (now >= ttsExpCooldownUntilMs && ttsExpCallMs.length < 36) candidateModels.push('gemini-3.8-flash-tts');
          if (now >= ttsLiteCooldownUntilMs && ttsLiteCallMs.length < 60) candidateModels.push('gemini-3.8-flash-lite-tts');
        } else {
          if (now >= ttsLiteCooldownUntilMs && ttsLiteCallMs.length < 60) candidateModels.push('gemini-3.8-flash-lite-tts');
          if (now >= ttsExpCooldownUntilMs && ttsExpCallMs.length < 36) candidateModels.push('gemini-3.8-flash-tts');
        }

        let base64Audio: string | undefined;
        for (const ttsModel of candidateModels) {
          const callStart = Date.now();
          if (ttsModel === 'gemini-3.8-flash-lite-tts') ttsLiteCallMs.push(callStart);
          else ttsExpCallMs.push(callStart);

          const timeoutMs = ttsModel === 'gemini-3.8-flash-lite-tts' ? 7500 : 6500;

          try {
            const interaction = await withTimeout(
              audioAi.interactions.create({
                model: ttsModel,
                input: [
                  {
                    type: 'text',
                    text: cleanText,
                    annotations: [
                      {
                        type: 'speech_metadata',
                        style: effectiveStyle,
                      },
                    ],
                  },
                ],
                response_format: { type: 'audio' },
                generation_config: {
                  speech_config: [
                    {
                      language: resolvedLang,
                      voice: resolvedVoice,
                    },
                  ],
                },
                store: false,
              }),
              timeoutMs,
            );
            base64Audio = interaction.output_audio?.data;
            if (base64Audio) break;
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err || '');
            const isRateLimit = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
            const isTimeout = msg.toLowerCase().includes('timeout');
            console.warn(`[TTS ${ttsModel}] fallback triggered:`, msg.slice(0, 180));
            if (isRateLimit) {
              const cooldownMs = parseCooldownMs(err);
              if (ttsModel === 'gemini-3.8-flash-lite-tts') {
                ttsLiteCooldownUntilMs = Date.now() + cooldownMs;
              } else {
                ttsExpCooldownUntilMs = Date.now() + cooldownMs;
              }
            } else if (isTimeout) {
              // @google/genai SDK retries 429 internally for ~32s before rejecting; cool down model immediately so gemini-4-live takes over with 0ms wait
              const timeoutCooldownMs = 15 * 60 * 1000;
              if (ttsModel === 'gemini-3.8-flash-lite-tts') {
                ttsLiteCooldownUntilMs = Date.now() + timeoutCooldownMs;
              } else {
                ttsExpCooldownUntilMs = Date.now() + timeoutCooldownMs;
              }
            }
          }
        }

        // High-naturalness Gemini 4 Live Audio expressive synthesizer (immune to 10-RPD flash-tts free tier cap!)
        if (!base64Audio) {
          const liveWavB64 = await synthesizeViaLiveAudio({
            text: cleanText,
            voiceName: resolvedVoice,
            style: effectiveStyle,
            expressive,
          });
          if (liveWavB64) {
            base64Audio = liveWavB64;
          }
        }

        if (!base64Audio) {
          return null;
        }

        writeTtsCache(cacheKey, base64Audio);
        return base64Audio;
      } finally {
        if (params.isInteractive) {
          activeInteractiveTtsCount = Math.max(0, activeInteractiveTtsCount - 1);
        }
      }
    })();

    ttsInflightMap.set(cacheKey, runPromise);
    try {
      const audioBase64 = await runPromise;
      return audioBase64
        ? { audioBase64, mimeType: audioBase64.startsWith('UklGR') ? 'audio/wav' : 'audio/mpeg' }
        : { audioBase64: null, useBrowserTts: true };
    } finally {
      if (ttsInflightMap.get(cacheKey) === runPromise) {
        ttsInflightMap.delete(cacheKey);
      }
    }
  }

  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    try {
      const { text, voiceName = 'Kore', style, emotion, expressive = true, language = 'en-US' } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Thiếu văn bản để đọc.' });
      }

      const result = await synthesizeTtsAudio({
        text,
        voiceName,
        style,
        emotion,
        expressive,
        language,
        allowAi: true,
        isInteractive: true,
      });
      if (!result.audioBase64) {
        return res.json({ audioBase64: null, useBrowserTts: true });
      }
      return res.json({ audioBase64: result.audioBase64, mimeType: result.mimeType || 'audio/wav' });
    } catch (err) {
      sendAiError(res, err, 'Lỗi tạo giọng đọc mẫu.');
    }
  });

  app.post('/api/ai/tts/batch', async (req: Request, res: Response) => {
    try {
      const allowAi = req.body?.allowAi === true;
      type BatchTtsItem = {
        id?: string;
        text: string;
        voiceName?: string;
        style?: string;
        emotion?: string;
        expressive?: boolean;
        language?: string;
      };
      const rawItems: unknown[] = Array.isArray(req.body?.items) ? req.body.items : [];
      const items: BatchTtsItem[] = rawItems
        .filter((it: unknown): it is BatchTtsItem =>
          Boolean(it && typeof it === 'object' && typeof (it as { text?: unknown }).text === 'string' && (it as { text: string }).text.trim()),
        )
        .slice(0, 24);

      if (items.length === 0) {
        return res.json({ results: [] });
      }

      const results: Array<{ id: string; text: string; audioBase64: string | null }> = new Array(items.length);
      let cursor = 0;
      const hasExpressiveItems = items.some((it) => it.expressive === true);
      const concurrency = Math.min(hasExpressiveItems ? 4 : 6, items.length);

      const workers = Array.from({ length: concurrency }, async () => {
        while (cursor < items.length) {
          const idx = cursor;
          cursor += 1;
          const item = items[idx];
          try {
            const synth = await synthesizeTtsAudio({
              text: item.text,
              voiceName: item.voiceName,
              style: item.style,
              emotion: item.emotion,
              expressive: item.expressive ?? false,
              language: item.language,
              allowAi,
              isInteractive: true,
            });
            results[idx] = {
              id: typeof item.id === 'string' ? item.id : item.text,
              text: item.text,
              audioBase64: synth.audioBase64,
            };
          } catch {
            results[idx] = {
              id: typeof item.id === 'string' ? item.id : item.text,
              text: item.text,
              audioBase64: null,
            };
          }
        }
      });

      await Promise.all(workers);
      return res.json({ results });
    } catch (err) {
      sendAiError(res, err, 'Lỗi chuẩn bị sẵn giọng đọc.');
    }
  });

  // 7b. Background Sample-Lesson Expressive Audio Sync Worker & Status Endpoints
  type SampleSyncTask = {
    text: string;
    voiceName: string;
    language: 'en-US' | 'en-GB';
    expressive: boolean;
    style: string;
    cacheKey: string;
    lessonTitle: string;
    group: 'scenarios' | 'topics' | 'shadowing';
  };

  let cachedSampleCatalog: SampleSyncTask[] | null = null;
  const sampleSyncState: {
    running: boolean;
    scope: string;
    currentTitle: string;
    lastSyncedAt: number | null;
    lastError: string | null;
  } = {
    running: false,
    scope: 'scenarios',
    currentTitle: '',
    lastSyncedAt: null,
    lastError: null,
  };

  function inferVoiceForLine(speaker: string | undefined, idx: number): string {
    const s = (speaker || '').toLowerCase();
    if (/(^|\b)(mark|john|david|alex|tom|kevin|brian|michael|peter|daniel|ryan|sam|james|robert|waiter|driver|officer|boss|manager|engineer)\b/.test(s)) {
      return 'Puck';
    }
    if (/(^|\b)(emma|sarah|anna|lisa|maria|claire|lucy|vanessa|emily|sophia|rachel|waitress|barista|receptionist|cashier|nurse)\b/.test(s)) {
      return 'Kore';
    }
    return idx % 2 === 0 ? 'Kore' : 'Puck';
  }

  async function loadSampleSyncCatalog(): Promise<SampleSyncTask[]> {
    if (cachedSampleCatalog) return cachedSampleCatalog;
    const tasks: SampleSyncTask[] = [];
    const seenKeys = new Set<string>();

    const pushLine = (
      text: string,
      speaker: string | undefined,
      idx: number,
      lessonTitle: string,
      group: 'scenarios' | 'topics' | 'shadowing',
    ) => {
      const clean = (text || '').trim();
      if (!clean) return;
      const voiceName = inferVoiceForLine(speaker, idx);
      const style = `Warm, expressive native speaker acting naturally as ${speaker || 'Speaker'} in "${lessonTitle}"`;
      const resolved = buildDeterministicTtsParams({
        text: clean,
        voiceName,
        style,
        expressive: true,
        language: 'en-US',
      });
      if (seenKeys.has(resolved.cacheKey)) return;
      seenKeys.add(resolved.cacheKey);
      tasks.push({
        text: resolved.cleanText,
        voiceName: resolved.resolvedVoice,
        language: resolved.resolvedLang,
        expressive: true,
        style,
        cacheKey: resolved.cacheKey,
        lessonTitle,
        group,
      });
    };

    try {
      const [{ PRESET_SCENARIOS, PRESET_SHADOWING_LESSONS }, { ALL_STANDARD_TOPIC_LESSONS }, { CURATED_STRUCTURED_LESSONS }] =
        await Promise.all([
          import('./src/data/presets'),
          import('./src/data/lessons/index'),
          import('./src/data/curriculum'),
        ]);

      for (const sc of PRESET_SCENARIOS) {
        for (let i = 0; i < (sc.shadowingLines || []).length; i += 1) {
          const ln = sc.shadowingLines[i];
          pushLine(ln.en, ln.speaker, i, sc.titleVi || sc.title, 'scenarios');
        }
      }

      for (const lesson of Object.values(CURATED_STRUCTURED_LESSONS)) {
        for (let i = 0; i < (lesson.dialogue || []).length; i += 1) {
          const ln = lesson.dialogue[i];
          pushLine(ln.en, ln.speaker, i, lesson.titleVi || lesson.titleEn, 'topics');
        }
      }

      for (const [topicId, topicLevels] of Object.entries(ALL_STANDARD_TOPIC_LESSONS)) {
        for (const [lvl, lesson] of Object.entries(topicLevels)) {
          for (let i = 0; i < (lesson.dialogue || []).length; i += 1) {
            const ln = lesson.dialogue[i];
            pushLine(ln.en, ln.speaker, i, `${topicId} (${lvl})`, 'topics');
          }
        }
      }

      for (const sh of PRESET_SHADOWING_LESSONS) {
        for (let i = 0; i < (sh.lines || []).length; i += 1) {
          const ln = sh.lines[i];
          pushLine(ln.en, undefined, i, sh.title, 'shadowing');
        }
      }
    } catch (err) {
      console.warn('[TTS Sample Sync] catalog load skipped:', err instanceof Error ? err.message : String(err));
    }

    cachedSampleCatalog = tasks;
    return tasks;
  }

  async function computeSampleSyncProgress(scope = 'all') {
    const catalog = await loadSampleSyncCatalog();
    const scoped =
      scope === 'scenarios' || scope === 'topics' || scope === 'shadowing'
        ? catalog.filter((t) => t.group === scope)
        : catalog;
    let synced = 0;
    for (const item of scoped) {
      if (hasTtsCacheSync(item.cacheKey)) synced += 1;
    }
    const scenariosTotal = catalog.filter((t) => t.group === 'scenarios');
    const scenariosSynced = scenariosTotal.filter((t) => hasTtsCacheSync(t.cacheKey)).length;
    const topicsTotal = catalog.filter((t) => t.group === 'topics');
    const topicsSynced = topicsTotal.filter((t) => hasTtsCacheSync(t.cacheKey)).length;
    return {
      running: sampleSyncState.running,
      scope: sampleSyncState.scope,
      currentTitle: sampleSyncState.currentTitle,
      total: scoped.length,
      synced,
      pending: Math.max(0, scoped.length - synced),
      scenarios: { total: scenariosTotal.length, synced: scenariosSynced },
      topics: { total: topicsTotal.length, synced: topicsSynced },
      lastSyncedAt: sampleSyncState.lastSyncedAt,
      lastError: sampleSyncState.lastError,
    };
  }

  async function runSampleBackgroundSync(scope: 'scenarios' | 'topics' | 'shadowing' | 'all' = 'scenarios', limit?: number) {
    if (!process.env.GEMINI_API_KEY || sampleSyncState.running) return;
    sampleSyncState.running = true;
    sampleSyncState.scope = scope;
    sampleSyncState.lastError = null;

    try {
      const catalog = await loadSampleSyncCatalog();
      const targetList =
        scope === 'all' ? catalog : catalog.filter((item) => item.group === scope);
      const pending = targetList.filter((item) => !hasTtsCacheSync(item.cacheKey));
      const queue = typeof limit === 'number' && limit > 0 ? pending.slice(0, limit) : pending;

      let cursor = 0;
      const workerCount = 2;
      const workers = Array.from({ length: workerCount }, async () => {
        while (cursor < queue.length) {
          while (activeInteractiveTtsCount > 0) {
            await new Promise((r) => setTimeout(r, 400));
          }
          const idx = cursor;
          cursor += 1;
          const task = queue[idx];
          if (!task || hasTtsCacheSync(task.cacheKey)) continue;
          sampleSyncState.currentTitle = task.lessonTitle;
          try {
            await synthesizeTtsAudio({
              text: task.text,
              voiceName: task.voiceName,
              style: task.style,
              expressive: task.expressive,
              language: task.language,
              allowAi: true,
              isInteractive: false,
            });
            sampleSyncState.lastSyncedAt = Date.now();
          } catch (err) {
            sampleSyncState.lastError = err instanceof Error ? err.message.slice(0, 140) : 'Sync error';
            await new Promise((r) => setTimeout(r, 1500));
          }
          await new Promise((r) => setTimeout(r, 220));
        }
      });

      await Promise.all(workers);
    } finally {
      sampleSyncState.running = false;
      sampleSyncState.currentTitle = '';
    }
  }

  app.get('/api/ai/tts/sync-status', async (req: Request, res: Response) => {
    try {
      const scope = typeof req.query.scope === 'string' ? req.query.scope : 'all';
      const status = await computeSampleSyncProgress(scope);
      res.json(status);
    } catch (err) {
      sendAiError(res, err, 'Không thể kiểm tra tiến độ đồng bộ giọng mẫu.');
    }
  });

  app.post('/api/ai/tts/sync-samples', async (req: Request, res: Response) => {
    try {
      const rawScope = req.body?.scope;
      const scope: 'scenarios' | 'topics' | 'shadowing' | 'all' =
        rawScope === 'topics' || rawScope === 'shadowing' || rawScope === 'all' ? rawScope : 'scenarios';
      const limit = typeof req.body?.limit === 'number' ? req.body.limit : undefined;
      if (!sampleSyncState.running) {
        void runSampleBackgroundSync(scope, limit);
      }
      const status = await computeSampleSyncProgress(scope);
      res.json(status);
    } catch (err) {
      sendAiError(res, err, 'Không thể bắt đầu đồng bộ giọng mẫu.');
    }
  });

  // 8. YouTube / Spotify Shadowing Script & Synced Subtitles Builder
  app.post('/api/ai/shadowing-script', async (req: Request, res: Response) => {
    try {
      const {
        title,
        sourceType = 'youtube',
        sourceUrl = '',
        rawText = '',
        level = 'B1',
        videoDurationSec = 0,
        forceRefresh = false,
      } = req.body ?? {};
      const ai = getAiClient();

      const youtubeVideoId =
        sourceType === 'youtube' && typeof sourceUrl === 'string' && sourceUrl.trim()
          ? extractYoutubeVideoId(sourceUrl)
          : null;

      if (sourceType === 'youtube' && !rawText.trim() && !youtubeVideoId) {
        return res.status(400).json({
          error: 'Link YouTube chưa đúng định dạng video (VD: youtube.com/watch?v=... hoặc youtu.be/...).',
        });
      }

      if (!rawText.trim() && youtubeVideoId && !forceRefresh && youtubeShadowingCache.has(youtubeVideoId)) {
        const cached = youtubeShadowingCache.get(youtubeVideoId)!;
        return res.json(cached);
      }

      if (!rawText.trim() && youtubeVideoId && !forceRefresh && inFlightYoutubeSyncs.has(youtubeVideoId)) {
        const sharedPayload = await inFlightYoutubeSyncs.get(youtubeVideoId)!;
        return res.json(sharedPayload);
      }

      const buildShadowingPayload = async (): Promise<YoutubeShadowingPayload> => {
        let fetchedMeta: { title: string; authorName: string } | null = null;
        if (sourceType === 'youtube' && typeof sourceUrl === 'string' && sourceUrl.trim()) {
          fetchedMeta = await fetchYoutubeVideoMetadata(sourceUrl);
        }

      const genericPlaceholderTitles = new Set(['youtube english lesson', 'spotify english podcast', 'custom media lesson', '']);
      const rawTitleStr = typeof title === 'string' ? title.trim() : '';
      const resolvedTitle =
        (!genericPlaceholderTitles.has(rawTitleStr.toLowerCase()) ? rawTitleStr : '') ||
        fetchedMeta?.title ||
        rawTitleStr ||
        'Daily Spoken English';
      const channelHint = fetchedMeta?.authorName ? ` from YouTube channel "${fetchedMeta.authorName}"` : '';

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          lessonTitle: { type: Type.STRING },
          lines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                startSec: { type: Type.NUMBER },
                endSec: { type: Type.NUMBER },
                en: { type: Type.STRING },
                vi: { type: Type.STRING },
                ipa: { type: Type.STRING },
              },
              required: ['startSec', 'endSec', 'en', 'vi', 'ipa'],
            },
          },
        },
        required: ['lessonTitle', 'lines'],
      };

      let normalizedLines: Array<{ startSec: number; endSec: number; en: string; vi: string; ipa: string }> = [];
      let resolvedLessonTitle = resolvedTitle;

      const enrichWithViAndIpa = async (
        segments: Array<{ startSec: number; endSec: number; text: string }>,
      ): Promise<Array<{ startSec: number; endSec: number; en: string; vi: string; ipa: string }>> => {
        if (segments.length === 0) return [];
        const chunkSize = 25;
        const batches: Array<Array<{ startSec: number; endSec: number; text: string }>> = [];
        for (let i = 0; i < segments.length; i += chunkSize) {
          batches.push(segments.slice(i, i + chunkSize));
        }

        const translateSchema = {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  idx: { type: Type.INTEGER },
                  vi: { type: Type.STRING },
                  ipa: { type: Type.STRING },
                },
                required: ['idx', 'vi', 'ipa'],
              },
            },
          },
          required: ['items'],
        };

        const runTranslateBatch = async (
          batchItems: Array<{ globalIdx: number; text: string }>,
          modelName: string,
        ) => {
          const listText = batchItems.map((c, idx) => `${idx}: ${c.text}`).join('\n');
          const trResp = await generateWithRetry(
            ai,
            {
              model: modelName,
              contents: `Provide natural Vietnamese translation ("vi") and accurate IPA ("ipa") for each numbered English sentence from "${resolvedTitle}" (CEFR ${level}). Keep idx matching 0..${batchItems.length - 1}:\n${listText}`,
              config: {
                ...(modelName === 'gemini-4-hydrogen' ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
                systemInstruction:
                  'You are a fast bilingual English-Vietnamese subtitle translator & IPA transcriber. Return compact valid JSON matching every idx.',
                responseMimeType: 'application/json',
                responseSchema: translateSchema,
                maxOutputTokens: 16384,
              },
            },
            { allowLiteFallback: true, maxAttempts: 2, timeoutMs: 32000 },
          );
          const trParsed = safeJsonParse<{ items?: Array<{ idx: number; vi: string; ipa: string }> } | null>(
            trResp.text,
            null,
          );
          const mapped = new Map<number, { vi: string; ipa: string }>();
          for (const item of trParsed?.items || []) {
            const target = batchItems[item.idx];
            if (target) {
              mapped.set(target.globalIdx, {
                vi: clampStr(item.vi || '', 420, ''),
                ipa: clampStr(item.ipa || '', 320, ''),
              });
            }
          }
          return mapped;
        };

        const enrichedByGlobalIdx = new Map<number, { vi: string; ipa: string }>();
        let nextBatchIdx = 0;
        const workerCount = Math.min(3, batches.length);
        await Promise.all(
          Array.from({ length: workerCount }, async () => {
            while (nextBatchIdx < batches.length) {
              const currentIdx = nextBatchIdx++;
              const batch = batches[currentIdx];
              const indexed = batch.map((c, localIdx) => ({
                globalIdx: currentIdx * chunkSize + localIdx,
                text: c.text,
              }));
              try {
                const resMap = await runTranslateBatch(indexed, 'gemini-3.5-flash-lite');
                resMap.forEach((v, k) => enrichedByGlobalIdx.set(k, v));
              } catch {
                // Handled by missing-item fallback pass below
              }
            }
          }),
        );

        // Retry any missing lines in smaller batches so no line is left untranslated
        const missingItems = segments
          .map((c, globalIdx) => ({ globalIdx, text: c.text }))
          .filter((item) => !enrichedByGlobalIdx.get(item.globalIdx)?.vi);

        for (let i = 0; i < missingItems.length; i += 12) {
          const sub = missingItems.slice(i, i + 12);
          try {
            const resMap = await runTranslateBatch(sub, 'gemini-3.5-flash-lite');
            resMap.forEach((v, k) => enrichedByGlobalIdx.set(k, v));
          } catch {
            // Keep English fallback if translation still fails
          }
        }

        return segments.map((cap, globalIdx) => {
          const trItem = enrichedByGlobalIdx.get(globalIdx);
          return {
            startSec: cap.startSec,
            endSec: cap.endSec,
            en: clampStr(cap.text, 320, cap.text),
            vi: clampStr(trItem?.vi || '', 420, ''),
            ipa: clampStr(trItem?.ipa || '', 320, ''),
          };
        });
      };

      // Strategy A: Try extracting REAL full-video YouTube timedtext captions first (zero sentence limits)
      if (!rawText.trim() && youtubeVideoId) {
        const ytCaptions = await fetchYoutubeTimedTextCaptions(youtubeVideoId);
        if (ytCaptions.length >= 3) {
          normalizedLines = await enrichWithViAndIpa(ytCaptions);
        }
      }

      // Strategy B: Full-video Gemini transcription + continuation windows, pasted transcript, or generated script
      if (normalizedLines.length === 0) {
        if (!rawText.trim() && youtubeVideoId) {
          const verbatimWindowSchema = {
            type: Type.OBJECT,
            properties: {
              lessonTitle: { type: Type.STRING },
              reachedVideoEnd: { type: Type.BOOLEAN },
              lines: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    startSec: { type: Type.NUMBER },
                    endSec: { type: Type.NUMBER },
                    en: { type: Type.STRING },
                  },
                  required: ['startSec', 'endSec', 'en'],
                },
              },
            },
            required: ['lines'],
          };

          const cleanWindowItems = (
            winItems: Array<{ startSec?: number; endSec?: number; en?: string }>,
            winStart: number,
          ): Array<{ startSec: number; endSec: number; text: string }> => {
            return winItems
              .map((item) => {
                const en = clampStr(item.en, 320, '');
                if (!en) return null;
                let start = Math.max(0, Number(item.startSec) || 0);
                if (winStart > 0 && start < winStart) {
                  start += winStart;
                }
                start = Math.max(winStart, start);
                const endRaw = Number(item.endSec);
                let end = Number.isFinite(endRaw) ? endRaw : start + 2.5;
                if (winStart > 0 && end < winStart) {
                  end += winStart;
                }
                if (end <= start + 0.3) {
                  end = start + Math.max(2.0, Math.min(8, en.split(/\s+/).length * 0.45 + 0.8));
                }
                return {
                  startSec: Number(start.toFixed(1)),
                  endSec: Number(end.toFixed(1)),
                  text: en,
                };
              })
              .filter((x): x is { startSec: number; endSec: number; text: string } => Boolean(x));
          };

          const appendDedupedLines = (
            target: Array<{ startSec: number; endSec: number; text: string }>,
            incoming: Array<{ startSec: number; endSec: number; text: string }>,
          ) => {
            for (const c of incoming) {
              const last = target[target.length - 1];
              if (
                last &&
                (c.text.toLowerCase() === last.text.toLowerCase() ||
                  (c.startSec < last.endSec - 0.5 && c.text.toLowerCase().includes(last.text.toLowerCase())))
              ) {
                continue;
              }
              target.push(c);
            }
          };

          const rawVideoLines: Array<{ startSec: number; endSec: number; text: string }> = [];
          const knownDuration = Math.max(0, Number(videoDurationSec) || 0);
          let lastTranscriptionErr: unknown = null;

          // Step B1: Single full-video pass (handles up to ~12 min / 250+ sentences cleanly in 1 request)
          try {
            const fullResp = await generateWithRetry(
              ai,
              {
                model: 'gemini-3.5-flash-lite',
                contents: [
                  {
                    role: 'user',
                    parts: [
                      {
                        fileData: {
                          fileUri: `https://www.youtube.com/watch?v=${youtubeVideoId}`,
                        },
                      },
                      {
                        text: `Transcribe EVERY SINGLE spoken English sentence verbatim from 0:00 until the VERY END of this YouTube video ("${resolvedTitle}"${channelHint}${
                          knownDuration > 0 ? `, duration ~${Math.round(knownDuration)}s` : ''
                        }) without omitting, summarizing, or capping the number of sentences.

RULES:
1. "en" MUST be exact verbatim spoken English words.
2. "startSec" and "endSec" MUST be timestamps in seconds from the start of the video.
3. Set "reachedVideoEnd" to true ONLY if your final line reaches the very end of all speech in the video.`,
                      },
                    ],
                  },
                ],
                config: {
                  systemInstruction:
                    'You are a strict verbatim English video transcriber. Extract every spoken sentence across the entire video with accurate timestamps and zero omissions.',
                  responseMimeType: 'application/json',
                  responseSchema: verbatimWindowSchema,
                  maxOutputTokens: 65536,
                },
              },
              { allowLiteFallback: true, maxAttempts: 3, timeoutMs: 85000 },
            );

            const fullParsed = safeJsonParse<{
              lessonTitle?: string;
              reachedVideoEnd?: boolean;
              lines?: Array<{ startSec?: number; endSec?: number; en?: string }>;
            } | null>(fullResp.text, null);

            if (fullParsed?.lessonTitle) {
              resolvedLessonTitle = clampStr(fullParsed.lessonTitle, 155, resolvedTitle);
            }
            const fullCleaned = cleanWindowItems(Array.isArray(fullParsed?.lines) ? fullParsed.lines : [], 0);
            appendDedupedLines(rawVideoLines, fullCleaned);
          } catch (err) {
            lastTranscriptionErr = err;
          }

          // Step B2: Windowed continuation if initial pass had 0 lines OR didn't reach the end of a long video
          const windowSec = 240;
          const maxContinuationWindows = 10;
          let winStart =
            rawVideoLines.length > 0 ? Math.max(0, Math.floor(rawVideoLines[rawVideoLines.length - 1].endSec) - 2) : 0;

          const needsContinuation = () => {
            if (rawVideoLines.length === 0) return true;
            const lastEnd = rawVideoLines[rawVideoLines.length - 1]?.endSec ?? 0;
            if (knownDuration > 0) {
              return lastEnd < knownDuration - 25;
            }
            // If duration unknown and pass 1 returned lines >= 180s, verify whether more speech follows
            return winStart === Math.max(0, Math.floor(lastEnd) - 2) && lastEnd >= 180;
          };

          if (needsContinuation()) {
            for (let w = 0; w < maxContinuationWindows; w += 1) {
              if (knownDuration > 0 && winStart >= knownDuration - 10) break;
              const winEnd = winStart + windowSec;
              try {
                const winResp = await generateWithRetry(
                  ai,
                  {
                    model: 'gemini-3.5-flash-lite',
                    contents: [
                      {
                        role: 'user',
                        parts: [
                          {
                            fileData: {
                              fileUri: `https://www.youtube.com/watch?v=${youtubeVideoId}`,
                            },
                            videoMetadata: {
                              startOffset: `${winStart}s`,
                              endOffset: `${winEnd}s`,
                            },
                          },
                          {
                            text: `Listen carefully to the clip from ${winStart}s to ${winEnd}s of "${resolvedTitle}"${channelHint}.
Transcribe EVERY SINGLE spoken English sentence verbatim from ${winStart}s to ${winEnd}s without omitting, summarizing, or capping lines.

RULES:
1. "en" MUST be exact verbatim spoken English words.
2. "startSec" and "endSec" MUST be timestamps in seconds matching the video (${winStart}..${winEnd}).
3. If the video has already ended before ${winStart}s or there is no new speech left, return {"lines": [], "reachedVideoEnd": true}.
4. Set "reachedVideoEnd" to true ONLY if the video itself finishes inside this clip.`,
                          },
                        ],
                      },
                    ],
                    config: {
                      systemInstruction:
                        'You are a strict verbatim English video transcriber. Extract every spoken sentence in the requested clip with accurate timestamps and zero omissions.',
                      responseMimeType: 'application/json',
                      responseSchema: verbatimWindowSchema,
                      maxOutputTokens: 65536,
                    },
                  },
                  { allowLiteFallback: true, maxAttempts: 3, timeoutMs: 65000 },
                );

                const winParsed = safeJsonParse<{
                  lessonTitle?: string;
                  reachedVideoEnd?: boolean;
                  lines?: Array<{ startSec?: number; endSec?: number; en?: string }>;
                } | null>(winResp.text, null);

                if (rawVideoLines.length === 0 && winParsed?.lessonTitle) {
                  resolvedLessonTitle = clampStr(winParsed.lessonTitle, 155, resolvedTitle);
                }

                const cleaned = cleanWindowItems(Array.isArray(winParsed?.lines) ? winParsed.lines : [], winStart);
                const prevCount = rawVideoLines.length;
                appendDedupedLines(rawVideoLines, cleaned);
                const addedNewLines = rawVideoLines.length > prevCount;

                if (cleaned.length === 0 || !addedNewLines) break;
                const maxSegEnd = cleaned[cleaned.length - 1]?.endSec ?? winStart;
                if (winParsed?.reachedVideoEnd && maxSegEnd < winEnd - 25) {
                  break;
                }
                winStart = Math.max(winEnd - 2, Math.floor(maxSegEnd) - 1);
              } catch (err) {
                lastTranscriptionErr = err;
                if (rawVideoLines.length > 0) break;
                throw lastTranscriptionErr;
              }
            }
          }

          if (rawVideoLines.length === 0) {
            if (lastTranscriptionErr) throw lastTranscriptionErr;
            throw Object.assign(new Error('Không thể trích xuất phụ đề chuẩn từ video này.'), { statusCode: 502 });
          }

          normalizedLines = await enrichWithViAndIpa(rawVideoLines);
        } else {
          const response = rawText.trim()
            ? await generateWithRetry(ai, {
                model: 'gemini-3.5-flash-lite',
                contents: `Take this pasted transcript/lyrics and structure ALL meaningful sentences into clean shadowing & dictation lines without truncating or dropping lines, with sequential timestamps (startSec, endSec in seconds, realistic speaking duration), accurate IPA, and natural Vietnamese translation:
Title: "${resolvedTitle}"${channelHint} (${sourceType}, Level ${level})
Transcript:
${rawText.slice(0, 50000)}`,
                config: {
                  systemInstruction:
                    'You structure authentic English shadowing and dictation scripts with clean timing, IPA, and Vietnamese translations. Keep all English sentences faithful to the input transcript without omitting lines.',
                  responseMimeType: 'application/json',
                  responseSchema,
                  maxOutputTokens: 65536,
                },
              })
            : await generateWithRetry(ai, {
                model: 'gemini-3.5-flash-lite',
                contents: `Generate a realistic, practical 14-line English spoken dialogue or story segment for Shadowing & Dictation practice based on this ${sourceType} audio:
Title / Topic: "${resolvedTitle}" (CEFR level ${level}).
Include sequential timestamps (startSec, endSec starting from 0, ~4-7s per line), accurate IPA, and natural Vietnamese translation.`,
                config: {
                  systemInstruction:
                    'You structure authentic English shadowing and dictation scripts with clean timing, IPA, and Vietnamese translations.',
                  responseMimeType: 'application/json',
                  responseSchema,
                },
              });

          const parsed = safeJsonParse<{ lessonTitle?: string; lines?: unknown[] } | null>(response.text, null);
          if (!parsed || !Array.isArray(parsed.lines) || parsed.lines.length === 0) {
            throw Object.assign(new Error('Không thể trích xuất phụ đề chuẩn từ video này.'), { statusCode: 502 });
          }

          resolvedLessonTitle = clampStr(parsed.lessonTitle || resolvedTitle, 155, resolvedTitle);

          normalizedLines = parsed.lines
            .map((item) => {
              const raw = item as Record<string, unknown>;
              const en = clampStr(raw.en, 320, '');
              if (!en) return null;
              const vi = clampStr(raw.vi, 420, en);
              const ipa = clampStr(raw.ipa, 320, '');
              const start = Math.max(0, Number(raw.startSec) || 0);
              const endRaw = Number(raw.endSec);
              const fallbackDur = Math.max(2.2, Math.min(8, en.split(/\s+/).length * 0.45 + 1));
              const end = Number.isFinite(endRaw) && endRaw > start + 0.4 ? endRaw : start + fallbackDur;
              return {
                startSec: Number(start.toFixed(1)),
                endSec: Number(end.toFixed(1)),
                en,
                vi,
                ipa,
              };
            })
            .filter((x): x is { startSec: number; endSec: number; en: string; vi: string; ipa: string } => Boolean(x));
        }
      }

      for (let i = 1; i < normalizedLines.length; i += 1) {
        if (normalizedLines[i].startSec < normalizedLines[i - 1].startSec) {
          normalizedLines[i].startSec = normalizedLines[i - 1].endSec;
        }
        if (normalizedLines[i - 1].endSec > normalizedLines[i].startSec) {
          normalizedLines[i - 1].endSec = normalizedLines[i].startSec;
        }
        if (normalizedLines[i].endSec <= normalizedLines[i].startSec + 0.3) {
          normalizedLines[i].endSec = Number((normalizedLines[i].startSec + 2.5).toFixed(1));
        }
      }

      if (normalizedLines.length === 0) {
        throw Object.assign(new Error('Video không có lời thoại tiếng Anh rõ ràng để tạo phụ đề.'), { statusCode: 502 });
      }

      const payload: YoutubeShadowingPayload = {
        lessonTitle: resolvedLessonTitle,
        channelName: fetchedMeta?.authorName || '',
        lines: normalizedLines,
      };

      if (!rawText.trim() && youtubeVideoId) {
        if (youtubeShadowingCache.size >= 120) {
          const oldest = youtubeShadowingCache.keys().next().value;
          if (oldest) youtubeShadowingCache.delete(oldest);
        }
        youtubeShadowingCache.set(youtubeVideoId, payload);
      }

      return payload;
      };

      if (!rawText.trim() && youtubeVideoId && !forceRefresh) {
        const pendingSync = buildShadowingPayload().finally(() => {
          if (inFlightYoutubeSyncs.get(youtubeVideoId) === pendingSync) {
            inFlightYoutubeSyncs.delete(youtubeVideoId);
          }
        });
        inFlightYoutubeSyncs.set(youtubeVideoId, pendingSync);
        const payload = await pendingSync;
        return res.json(payload);
      }

      const payload = await buildShadowingPayload();
      return res.json(payload);
    } catch (err) {
      if (err && typeof err === 'object' && 'statusCode' in err && (err as { statusCode?: number }).statusCode === 502) {
        return res.status(502).json({
          error: err instanceof Error ? err.message : 'Không thể trích xuất phụ đề chuẩn từ video này.',
        });
      }
      sendAiError(res, err, 'Lỗi xử lý phụ đề Media Shadowing.');
    }
  });

  // 8d. End-of-lesson Shadowing Evaluation (Score + Strengths + Points to Improve)
  app.post('/api/ai/shadowing-evaluate', async (req: Request, res: Response) => {
    try {
      const {
        lessonTitle = 'Shadowing Lesson',
        level = 'B1',
        totalLines = 0,
        practicedCount = 0,
        lineEvaluations = [],
      } = req.body ?? {};

      const practicedArr = Array.isArray(lineEvaluations) ? lineEvaluations : [];
      if (practicedArr.length === 0) {
        return res.status(400).json({ error: 'Bạn hãy thu âm luyện ít nhất 1 câu trong bài trước khi chấm tổng kết.' });
      }

      const ai = getAiClient();
      const totalSafe = Math.max(1, Number(totalLines) || practicedArr.length);
      const practicedSafe = Math.min(totalSafe, Math.max(practicedArr.length, Number(practicedCount) || 0));
      const completionPercent = Math.round((practicedSafe / totalSafe) * 100);
      const avgPron = Math.round(
        practicedArr.reduce((acc: number, x: { score?: number }) => acc + (Number(x.score) || 0), 0) /
          practicedArr.length,
      );
      const lowLines = practicedArr
        .filter((x: { score?: number }) => (Number(x.score) || 0) < 80)
        .slice(0, 6)
        .map((x: { index?: number }) => Number(x.index ?? 0));

      const summaryPreview = practicedArr
        .slice(0, 15)
        .map(
          (x: { index?: number; en?: string; score?: number; missingWords?: string[]; feedbackVi?: string }) =>
            `Câu #${Number(x.index ?? 0) + 1} (${Number(x.score) || 0}đ): "${x.en || ''}" | Từ sai/thiếu: ${
              Array.isArray(x.missingWords) && x.missingWords.length ? x.missingWords.join(', ') : 'không'
            }`,
        )
        .join('\n');

      const response = await generateWithRetry(
        ai,
        {
          model: 'gemini-3.5-flash-lite',
          contents: `Evaluate a Vietnamese learner who just finished a Shadowing session:
Lesson: "${lessonTitle}" (CEFR ${level})
Practiced lines: ${practicedSafe}/${totalSafe} (${completionPercent}%), Average pronunciation score: ${avgPron}/100.
Recorded lines summary:
${summaryPreview}

Return JSON evaluation in encouraging, practical Vietnamese:
- overallScore: integer 0..100 (weighted by pronunciation quality and completion)
- summaryVi: 2 concise sentences summarizing overall Shadowing fluency & rhythm
- strengthsVi: 2 specific strengths observed
- improvementsVi: 2 to 3 concrete pronunciation/linking/intonation improvements to practice next`,
          config: {
            systemInstruction:
              'You are a supportive English Shadowing pronunciation coach for Vietnamese learners. Output crisp valid JSON only.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallScore: { type: Type.INTEGER },
                summaryVi: { type: Type.STRING },
                strengthsVi: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvementsVi: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['overallScore', 'summaryVi', 'strengthsVi', 'improvementsVi'],
            },
          },
        },
        { allowLiteFallback: true, maxAttempts: 2, timeoutMs: 24000 },
      );

      const parsed = safeJsonParse<{
        overallScore?: number;
        summaryVi?: string;
        strengthsVi?: string[];
        improvementsVi?: string[];
      } | null>(response.text, null);

      if (!parsed) {
        return res.status(502).json({ error: 'Không thể tổng hợp đánh giá bài Shadowing.' });
      }

      res.json({
        overallScore: Math.max(0, Math.min(100, Math.round(Number(parsed.overallScore) || avgPron))),
        completionPercent,
        practicedCount: practicedSafe,
        totalLines: totalSafe,
        pronunciationAvg: avgPron,
        summaryVi: parsed.summaryVi || 'Bạn đã hoàn thành tốt phiên luyện Shadowing.',
        strengthsVi: Array.isArray(parsed.strengthsVi) ? parsed.strengthsVi : [],
        improvementsVi: Array.isArray(parsed.improvementsVi) ? parsed.improvementsVi : [],
        recommendedRetryIndices: lowLines,
      });
    } catch (err) {
      sendAiError(res, err, 'Lỗi chấm điểm tổng kết bài Shadowing.');
    }
  });

  // 8e. Dictation Submission & AI Evaluation (% Self-Completed + Score + Improvements)
  app.post('/api/ai/dictation-evaluate', async (req: Request, res: Response) => {
    try {
      const {
        lessonTitle = 'Dictation Lesson',
        level = 'B1',
        totalSentences = 0,
        completedSentences = 0,
        selfCompletedPercent = 0,
        avgAccuracy = 0,
        sentenceDetails = [],
      } = req.body ?? {};

      const detailsArr = Array.isArray(sentenceDetails) ? sentenceDetails : [];
      if (detailsArr.length === 0) {
        return res.status(400).json({ error: 'Bạn hãy nghe chép ít nhất 1 câu trước khi nộp bài.' });
      }

      const ai = getAiClient();
      const totalSafe = Math.max(1, Number(totalSentences) || detailsArr.length);
      const completedSafe = Math.min(totalSafe, Math.max(0, Number(completedSentences) || 0));
      const selfSafe = Math.max(0, Math.min(100, Math.round(Number(selfCompletedPercent) || 0)));
      const accSafe = Math.max(0, Math.min(100, Math.round(Number(avgAccuracy) || 0)));

      const prioritizedDetails = [
        ...detailsArr.filter(
          (d: { accuracy?: number; hintedWords?: number; revealedAnswer?: boolean }) =>
            (Number(d.accuracy) || 0) < 100 || (Number(d.hintedWords) || 0) > 0 || Boolean(d.revealedAnswer),
        ),
        ...detailsArr.filter(
          (d: { accuracy?: number; hintedWords?: number; revealedAnswer?: boolean }) =>
            (Number(d.accuracy) || 0) === 100 && !(Number(d.hintedWords) || 0) && !d.revealedAnswer,
        ),
      ].slice(0, 25);

      const detailsPreview = prioritizedDetails
        .map(
          (d: {
            index?: number;
            targetEn?: string;
            userText?: string;
            accuracy?: number;
            hintedWords?: number;
            revealedAnswer?: boolean;
          }) =>
            `#${Number(d.index ?? 0) + 1} (${Number(d.accuracy) || 0}% | gợi ý ${Number(d.hintedWords) || 0} từ | xem đáp án: ${
              d.revealedAnswer ? 'có' : 'không'
            }): Mẫu="${d.targetEn || ''}" | Bạn gõ="${d.userText || ''}"`,
        )
        .join('\n');

      const response = await generateWithRetry(
        ai,
        {
          model: 'gemini-3.5-flash-lite',
          contents: `Evaluate this completed English Dictation submission from a Vietnamese learner:
Lesson: "${lessonTitle}" (CEFR ${level})
Completed sentences: ${completedSafe}/${totalSafe}
Independent self-completion rate (without hint/reveal): ${selfSafe}%
Average accuracy on attempted lines: ${accSafe}%
Sentence details:
${detailsPreview}

Return JSON assessment in clear Vietnamese:
- score: integer 0..100 reflecting true listening & independent typing mastery
- summaryVi: 2 clear sentences assessing how much they completed independently (${selfSafe}%) and listening accuracy
- commonWeaknessesVi: 2 to 3 specific listening/spelling issues observed (e.g. ending sounds -s/-ed, weak forms, contractions, missed function words)
- improvementPlanVi: 2 concrete tips for their next dictation practice`,
          config: {
            systemInstruction:
              'You are an insightful English listening & dictation coach for Vietnamese learners. Output crisp valid JSON only.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.INTEGER },
                summaryVi: { type: Type.STRING },
                commonWeaknessesVi: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvementPlanVi: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['score', 'summaryVi', 'commonWeaknessesVi', 'improvementPlanVi'],
            },
          },
        },
        { allowLiteFallback: true, maxAttempts: 2, timeoutMs: 24000 },
      );

      const parsed = safeJsonParse<{
        score?: number;
        summaryVi?: string;
        commonWeaknessesVi?: string[];
        improvementPlanVi?: string[];
      } | null>(response.text, null);

      if (!parsed) {
        return res.status(502).json({ error: 'Không thể chấm bài nộp Dictation.' });
      }

      res.json({
        score: Math.max(0, Math.min(100, Math.round(Number(parsed.score) || Math.round((selfSafe + accSafe) / 2)))),
        selfCompletedPercent: selfSafe,
        accuracyPercent: accSafe,
        completedSentences: completedSafe,
        totalSentences: totalSafe,
        summaryVi: parsed.summaryVi || `Bạn đã tự hoàn thành độc lập ${selfSafe}% bài nghe chép.`,
        commonWeaknessesVi: Array.isArray(parsed.commonWeaknessesVi) ? parsed.commonWeaknessesVi : [],
        improvementPlanVi: Array.isArray(parsed.improvementPlanVi) ? parsed.improvementPlanVi : [],
      });
    } catch (err) {
      sendAiError(res, err, 'Lỗi chấm bài Dictation với AI.');
    }
  });

  // 8b. Shadowing & Dictation Lesson AI Q&A Tutor
  app.post('/api/ai/shadowing-qa', async (req: Request, res: Response) => {
    try {
      const {
        lessonTitle,
        level = 'B1',
        transcriptLines = [],
        question = '',
        history = [],
        audioBase64,
        mimeType = 'audio/webm',
      } = req.body ?? {};

      if (!question && !audioBase64) {
        return res.status(400).json({ error: 'Vui lòng nhập hoặc nói câu hỏi về bài học.' });
      }

      const ai = getAiClient();
      const transcriptStr = Array.isArray(transcriptLines)
        ? transcriptLines
            .slice(0, 250)
            .map((l: { en?: string; vi?: string }, i: number) => `${i + 1}. "${l.en || ''}" (${l.vi || ''})`)
            .join('\n')
        : '';

      const historyStr = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role: string; text: string }) => `${h.role === 'ai' ? 'Tutor' : 'Learner'}: ${h.text}`)
            .join('\n')
        : '';

      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (audioBase64) {
        parts.push({ inlineData: { mimeType, data: audioBase64 } });
      }

      parts.push({
        text: `You are coaching a Vietnamese learner studying this Shadowing & Dictation English lesson:
Lesson: "${lessonTitle || 'English Lesson'}" (CEFR ${level})
Transcript:
${transcriptStr}

Recent Q&A conversation:
${historyStr}

${
  audioBase64
    ? 'Listen to the learner spoken question (in Vietnamese or English), transcribe it as userQuestionTranscript, and answer clearly.'
    : `Learner question: "${question}" (use this exact text as userQuestionTranscript).`
}

Respond in clear, encouraging Vietnamese with concrete English examples from/extending the lesson:
- answerVi: thorough yet concise explanation directly addressing the learner's question (vocabulary nuance, grammar structure, connected speech/linking, or practical usage).
- keyTakeawaysVi: 2 to 3 crisp bullet takeaways in Vietnamese.
- exampleEn: 1 practical real-world English sentence applying the point discussed.
- exampleVi: Vietnamese translation of exampleEn.
- suggestedFollowUpQuestions: 2 short follow-up questions in Vietnamese the learner might want to ask next about this lesson.`,
      });

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a patient, insightful bilingual English-Vietnamese coach specializing in shadowing, listening dictation, connected speech, and practical vocabulary nuance.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              userQuestionTranscript: { type: Type.STRING },
              answerVi: { type: Type.STRING },
              keyTakeawaysVi: { type: Type.ARRAY, items: { type: Type.STRING } },
              exampleEn: { type: Type.STRING },
              exampleVi: { type: Type.STRING },
              suggestedFollowUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'userQuestionTranscript',
              'answerVi',
              'keyTakeawaysVi',
              'exampleEn',
              'exampleVi',
              'suggestedFollowUpQuestions',
            ],
          },
        },
      }, { timeoutMs: 24000 });

      const parsed = safeJsonParse(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể phân tích câu hỏi về bài học.' });
      }
      res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Lỗi hỏi đáp AI về bài học Shadowing.');
    }
  });

  // 8c. Fetch Live YouTube Channel Videos (@handle or channel URL -> RSS list)
  app.post('/api/youtube/channel-videos', async (req: Request, res: Response) => {
    try {
      const { channelUrlOrHandle } = req.body ?? {};
      if (!channelUrlOrHandle || typeof channelUrlOrHandle !== 'string') {
        return res.status(400).json({ error: 'Vui lòng nhập link kênh YouTube hoặc @handle.' });
      }
      const result = await fetchYoutubeChannelVideos(channelUrlOrHandle);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tải danh sách video từ kênh YouTube.';
      res.status(400).json({ error: msg });
    }
  });

  // 9. Reflex Topic Q&A Turn
  app.post('/api/ai/topic-qa', async (req: Request, res: Response) => {
    try {
      const {
        topicTitle,
        level = 'B1',
        currentQuestionEn,
        history = [],
        audioBase64,
        mimeType = 'audio/webm',
        userText,
      } = req.body ?? {};

      if (!audioBase64 && !userText) {
        return res.status(400).json({ error: 'Vui lòng nói hoặc nhập câu trả lời của bạn.' });
      }
      const ai = getAiClient();

      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (audioBase64) {
        parts.push({ inlineData: { mimeType, data: audioBase64 } });
      }

      const historyStr = Array.isArray(history)
        ? history.map((h: { role: string; text: string }) => `${h.role}: ${h.text}`).join('\n')
        : '';

      parts.push({
        text: `Topic Q&A reflex practice on "${topicTitle}" (Level ${level}).
Question asked: "${currentQuestionEn}"
Recent history:
${historyStr}
${audioBase64 ? 'Transcribe the learner audio as userTranscript.' : `Learner answered: "${userText}". Use as userTranscript.`}
Evaluate their answer (score 0-100), give quick bilingual coaching on pronunciation/fluency/word choice, suggest 1 natural upgraded response, and ask a natural engaging follow-up question on the same topic.`,
      });

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You are a supportive English speaking partner helping Vietnamese learners build fast conversational reflexes.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              userTranscript: { type: Type.STRING },
              score: { type: Type.INTEGER },
              feedbackVi: { type: Type.STRING },
              upgradedAnswerEn: { type: Type.STRING },
              followUpQuestionEn: { type: Type.STRING },
              followUpQuestionVi: { type: Type.STRING },
            },
            required: ['userTranscript', 'score', 'feedbackVi', 'upgradedAnswerEn', 'followUpQuestionEn', 'followUpQuestionVi'],
          },
        },
      }, { timeoutMs: 24000 });

      const parsed = safeJsonParse(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể xử lý phản hồi hỏi đáp.' });
      }
      res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Lỗi xử lý AI Hỏi đáp.');
    }
  });

  // 10. Contextual Sentence Building Check
  app.post('/api/ai/sentence-check', async (req: Request, res: Response) => {
    try {
      const { situationVi, targetChunks = [], level = 'B1', userSentence, audioBase64, mimeType = 'audio/webm' } =
        req.body ?? {};
      if (!userSentence && !audioBase64) {
        return res.status(400).json({ error: 'Vui lòng nhập hoặc nói câu tiếng Anh của bạn.' });
      }
      const ai = getAiClient();

      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (audioBase64) {
        parts.push({ inlineData: { mimeType, data: audioBase64 } });
      }
      parts.push({
        text: `Evaluate this contextual English sentence building attempt (CEFR ${level}):
Situation (Vietnamese): "${situationVi}"
Target chunks/words: ${JSON.stringify(targetChunks)}
${audioBase64 ? 'Transcribe spoken audio into submittedSentence, then evaluate both context/grammar and spoken clarity.' : `Submitted sentence: "${userSentence}"`}
Give score (0-100), isNatural (boolean), grammarAndContextVi (detailed Vietnamese explanation), correctedEn (fixed/polished version), and nativeAlternativeEn (how a native speaker says it naturally).`,
      });

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You are an expert English grammar and contextual phrasing tutor for Vietnamese learners.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              submittedSentence: { type: Type.STRING },
              score: { type: Type.INTEGER },
              isNatural: { type: Type.BOOLEAN },
              grammarAndContextVi: { type: Type.STRING },
              correctedEn: { type: Type.STRING },
              nativeAlternativeEn: { type: Type.STRING },
            },
            required: [
              'submittedSentence',
              'score',
              'isNatural',
              'grammarAndContextVi',
              'correctedEn',
              'nativeAlternativeEn',
            ],
          },
        },
      });

      const parsed = safeJsonParse(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể kiểm tra câu đã đặt.' });
      }
      res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Lỗi kiểm tra câu theo tình huống.');
    }
  });

  // 11. Quick Dictionary & Chunk Lookup
  app.post('/api/ai/dictionary', async (req: Request, res: Response) => {
    try {
      const { query, contextSentence = '' } = req.body ?? {};
      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập từ hoặc cụm từ cần tra cứu.' });
      }
      const ai = getAiClient();

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Look up English word or conversational chunk: "${query.trim()}"${
          contextSentence ? ` in context: "${contextSentence}"` : ''
        }.
Return IPA, partOfSpeech, clear Vietnamese meaning (meaningVi), usage nuance for Vietnamese speakers (nuanceVi), 3 common collocations, and 1 natural exampleEn + exampleVi.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You are a concise, accurate bilingual English-Vietnamese learner dictionary.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              ipa: { type: Type.STRING },
              partOfSpeech: { type: Type.STRING },
              meaningVi: { type: Type.STRING },
              nuanceVi: { type: Type.STRING },
              collocations: { type: Type.ARRAY, items: { type: Type.STRING } },
              exampleEn: { type: Type.STRING },
              exampleVi: { type: Type.STRING },
            },
            required: ['word', 'ipa', 'partOfSpeech', 'meaningVi', 'nuanceVi', 'collocations', 'exampleEn', 'exampleVi'],
          },
        },
      });

      const parsed = safeJsonParse(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể tra cứu từ điển.' });
      }
      res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Lỗi tra cứu từ điển.');
    }
  });

  // 12. Scenario Study Guide (Vocabulary + Key Sentence Patterns)
  app.post('/api/ai/scenario-study-guide', async (req: Request, res: Response) => {
    try {
      const { title, level = 'B1', lines = [] } = req.body ?? {};
      if (!title || typeof title !== 'string') {
        return res.status(400).json({ error: 'Thiếu tiêu đề tình huống.' });
      }
      const ai = getAiClient();
      const linesPreview = Array.isArray(lines)
        ? lines.slice(0, 20).map((l: { en?: string }, idx: number) => `${idx + 1}. ${l.en || ''}`).join('\n')
        : '';

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Extract practical study materials for a Vietnamese English learner studying this CEFR ${level} roleplay scenario: "${title}".
Dialogue lines:
${linesPreview}

Return:
- studyVocabulary: 6 high-utility words or collocations from this scenario (word, ipa, partOfSpeech, meaningVi, exampleEn).
- studyPhrases: 5 reusable spoken sentence patterns from this scenario (phrase, meaningVi, usageNoteVi, exampleEn).`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You are an expert English curriculum coach for Vietnamese learners. Return compact valid JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              studyVocabulary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    ipa: { type: Type.STRING },
                    partOfSpeech: { type: Type.STRING },
                    meaningVi: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                  },
                  required: ['word', 'ipa', 'partOfSpeech', 'meaningVi', 'exampleEn'],
                },
              },
              studyPhrases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    meaningVi: { type: Type.STRING },
                    usageNoteVi: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                  },
                  required: ['phrase', 'meaningVi', 'usageNoteVi', 'exampleEn'],
                },
              },
            },
            required: ['studyVocabulary', 'studyPhrases'],
          },
        },
      }, { timeoutMs: 24000 });

      const parsed = safeJsonParse(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể tạo danh sách từ & mẫu câu cần học.' });
      }
      res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Lỗi tạo từ vựng và mẫu câu gợi ý.');
    }
  });

  // 13. Translation & Sentence Building Evaluation (Text or Spoken Audio)
  app.post('/api/ai/translation-evaluate', async (req: Request, res: Response) => {
    try {
      const {
        mode = 'vi_to_en',
        level = 'B1',
        topicTitleVi = '',
        sourceVi = '',
        targetEn = '',
        pattern = '',
        keywords = [],
        sampleQuestionEn = '',
        sampleQuestionVi = '',
        userText = '',
        spokenTextFallback = '',
        audioBase64,
        mimeType = 'audio/webm',
      } = req.body ?? {};

      const effectiveText = (typeof userText === 'string' && userText.trim()) || (typeof spokenTextFallback === 'string' && spokenTextFallback.trim()) || '';
      if (!effectiveText && !audioBase64) {
        return res.status(400).json({ error: 'Vui lòng nhập hoặc nói câu trả lời của bạn.' });
      }
      const ai = getAiClient();

      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (audioBase64) {
        parts.push({ inlineData: { mimeType, data: audioBase64 } });
      }

      const modeInstructions =
        mode === 'en_to_vi'
          ? `Mode: English->Vietnamese (CEFR ${level}).
EN: "${targetEn}"
Ref VI: "${sourceVi}"`
          : mode === 'sentence_build'
            ? `Mode: Compose English Question (CEFR ${level}, Topic "${topicTitleVi}").
Sample Q: "${sampleQuestionEn || targetEn}"
Pattern: "${pattern}" | Cues: ${JSON.stringify(keywords)}
Check grammar/inversion/politeness & topic fit (do NOT penalize new questions differing from Sample Q; correctedText & nativeAlternativeEn must end with "?").`
            : `Mode: Vietnamese->English (CEFR ${level}).
VI: "${sourceVi}" | Pattern: "${pattern}"
Ref EN: "${targetEn}"`;

      parts.push({
        text: `${modeInstructions}
${
  audioBase64
    ? `Transcribe learner speech into userAnswerText${effectiveText ? ` (browser speech hint: "${effectiveText}")` : ''} and evaluate.`
    : `Learner answer: "${effectiveText}" (echo as userAnswerText).`
}
Return compact JSON: userAnswerText, score (0-100), isAccurate (score>=75), naturalnessScore (0-100), feedbackVi (concise Vietnamese), correctedText, nativeAlternativeEn, grammarNoteVi.`,
      });

      const response = await generateWithRetry(
        ai,
        {
          model: 'gemini-3.5-flash-lite',
          contents: { parts },
          config: {
            systemInstruction:
              'You are a fast, helpful bilingual English-Vietnamese translation & sentence-building coach. Keep feedback concise and accurate.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                userAnswerText: { type: Type.STRING },
                score: { type: Type.INTEGER },
                isAccurate: { type: Type.BOOLEAN },
                naturalnessScore: { type: Type.INTEGER },
                feedbackVi: { type: Type.STRING },
                correctedText: { type: Type.STRING },
                nativeAlternativeEn: { type: Type.STRING },
                grammarNoteVi: { type: Type.STRING },
              },
              required: [
                'userAnswerText',
                'score',
                'isAccurate',
                'naturalnessScore',
                'feedbackVi',
                'correctedText',
                'nativeAlternativeEn',
                'grammarNoteVi',
              ],
            },
          },
        },
        { allowLiteFallback: true, maxAttempts: 2, timeoutMs: 24000 },
      );

      const parsed = safeJsonParse(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Không thể chấm bài dịch và đặt câu.' });
      }
      res.json(parsed);
    } catch (err) {
      sendAiError(res, err, 'Lỗi chấm bài luyện dịch & đặt câu.');
    }
  });

  // 14. Vocabulary Contextual Question Generator (Mode 3: Use Word to Answer AI Question)
  app.post('/api/ai/vocab-question', async (req: Request, res: Response) => {
    try {
      const {
        word = '',
        partOfSpeech = '',
        meaningVi = '',
        topicTitleVi = '',
        exampleEn = '',
        level = 'B1',
      } = req.body ?? {};

      if (!word || typeof word !== 'string' || !word.trim()) {
        return res.status(400).json({ error: 'Thiếu từ vựng mục tiêu để tạo câu hỏi.' });
      }

      const ai = getAiClient();
      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Create ONE natural, realistic conversational or workplace question in English for a Vietnamese learner (CEFR ${level}) so they can practice answering using the target vocabulary item "${word.trim()}" (${partOfSpeech}, meaning: "${meaningVi}", topic: "${topicTitleVi}").
Reference example: "${exampleEn}".

Requirements:
1. "questionEn": 1 engaging open-ended question (1-2 sentences max) suited to CEFR ${level} where using "${word.trim()}" in the answer feels completely natural.
2. "questionVi": Clear, natural Vietnamese translation of the question.
3. "usageHintVi": 1 concise Vietnamese coaching tip showing how to weave "${word.trim()}" (or its natural form) into the answer accurately.
4. "starterPhrases": 2 short, practical English sentence starters (4-8 words each) helping the learner start their reply.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a practical bilingual English-Vietnamese vocabulary speaking coach. Return concise valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              targetWord: { type: Type.STRING },
              questionEn: { type: Type.STRING },
              questionVi: { type: Type.STRING },
              usageHintVi: { type: Type.STRING },
              starterPhrases: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['targetWord', 'questionEn', 'questionVi', 'usageHintVi', 'starterPhrases'],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (!parsed || typeof parsed.questionEn !== 'string') {
        return res.status(502).json({ error: 'Không thể tạo câu hỏi luyện dùng từ.' });
      }
      res.json({
        targetWord: clampStr(parsed.targetWord || word, 120, word),
        questionEn: clampStr(parsed.questionEn, 400, ''),
        questionVi: clampStr(parsed.questionVi, 450, ''),
        usageHintVi: clampStr(parsed.usageHintVi, 400, ''),
        starterPhrases: Array.isArray(parsed.starterPhrases) ? parsed.starterPhrases.slice(0, 3) : [],
      });
    } catch (err) {
      sendAiError(res, err, 'Lỗi tạo câu hỏi dùng từ với AI.');
    }
  });

  // 15. Vocabulary Usage Evaluation + Calibrated A1-C1 Sample Answers
  app.post('/api/ai/vocab-evaluate', async (req: Request, res: Response) => {
    try {
      const {
        targetWord = '',
        partOfSpeech = '',
        meaningVi = '',
        questionEn = '',
        userText = '',
        spokenTextFallback = '',
        audioBase64,
        mimeType = 'audio/webm',
        level = 'B1',
      } = req.body ?? {};

      const effectiveText =
        (typeof userText === 'string' && userText.trim()) ||
        (typeof spokenTextFallback === 'string' && spokenTextFallback.trim()) ||
        '';
      const hasAudio = typeof audioBase64 === 'string' && audioBase64.trim().length > 64;

      if (!targetWord || !questionEn) {
        return res.status(400).json({ error: 'Thiếu từ vựng mục tiêu hoặc câu hỏi.' });
      }
      if (!effectiveText && !hasAudio) {
        return res.status(400).json({ error: 'Vui lòng nói hoặc nhập câu trả lời của bạn.' });
      }

      const ai = getAiClient();
      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (hasAudio) {
        parts.push({ inlineData: { mimeType, data: audioBase64 } });
      }

      parts.push({
        text: `Target vocabulary item: "${targetWord}" (${partOfSpeech}, Vietnamese meaning: "${meaningVi}").
Question asked: "${questionEn}"
Learner target level: CEFR ${level}.
${
  hasAudio
    ? `Transcribe the learner's spoken audio faithfully into userAnswerText${effectiveText ? ` (browser speech hint: "${effectiveText}")` : ''}, then evaluate.`
    : `Learner answer: "${effectiveText}" (echo cleanly as userAnswerText).`
}

Evaluate carefully and return compact JSON:
1. userAnswerText: what the learner said/typed.
2. score: 0-100 based on answering the question, grammar accuracy, natural collocation, and accurate use of "${targetWord}" (or valid inflected form).
3. usedTargetWord: boolean (true only if the learner actually used "${targetWord}" or a valid inflected form meaningfully).
4. feedbackVi: 2-3 clear Vietnamese sentences praising what worked and explaining any grammar/collocation/usage mistake directly.
5. correctedEn: the learner's own answer corrected and polished into natural English using "${targetWord}".
6. levelSamples: EXACTLY 5 items, one for EACH CEFR level in order ["A1", "A2", "B1", "B2", "C1"], showing how to answer THIS EXACT question naturally using "${targetWord}" at each level:
   - A1: short, simple direct sentence (7-11 words).
   - A2: clear everyday sentence with a simple reason or detail (10-14 words).
   - B1: natural practical sentence with useful collocations (12-18 words).
   - B2: fluent workplace/conversational response with strong nuance (15-22 words).
   - C1: sophisticated, diplomatic or idiomatic executive phrasing (18-26 words).
   Each item has: { level, answerEn, answerVi, focusNoteVi } where focusNoteVi explains in 1 short Vietnamese line what structure/chunk makes that level effective.`,
      });

      const response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are an encouraging, precise bilingual English-Vietnamese speaking & vocabulary tutor. Output valid JSON matching the exact schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              userAnswerText: { type: Type.STRING },
              score: { type: Type.INTEGER },
              usedTargetWord: { type: Type.BOOLEAN },
              feedbackVi: { type: Type.STRING },
              correctedEn: { type: Type.STRING },
              levelSamples: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    level: { type: Type.STRING },
                    answerEn: { type: Type.STRING },
                    answerVi: { type: Type.STRING },
                    focusNoteVi: { type: Type.STRING },
                  },
                  required: ['level', 'answerEn', 'answerVi', 'focusNoteVi'],
                },
              },
            },
            required: ['userAnswerText', 'score', 'usedTargetWord', 'feedbackVi', 'correctedEn', 'levelSamples'],
          },
        },
      }, { timeoutMs: 24000 });

      const parsed = safeJsonParse<Record<string, unknown> | null>(response.text, null);
      if (!parsed || !Array.isArray(parsed.levelSamples)) {
        return res.status(502).json({ error: 'Không thể chấm câu và tạo câu mẫu theo cấp độ.' });
      }

      const levelOrder = ['A1', 'A2', 'B1', 'B2', 'C1'];
      const seenLevels = new Set<string>();
      const normalizedSamples = (parsed.levelSamples as Array<Record<string, unknown>>)
        .map((s, idx) => ({
          level: levelOrder.includes(String(s.level)) ? String(s.level) : levelOrder[Math.min(idx, 4)],
          answerEn: clampStr(s.answerEn, 320, ''),
          answerVi: clampStr(s.answerVi, 360, ''),
          focusNoteVi: clampStr(s.focusNoteVi, 260, ''),
        }))
        .filter((s) => {
          if (!s.answerEn || seenLevels.has(s.level)) return false;
          seenLevels.add(s.level);
          return true;
        });

      res.json({
        userAnswerText: clampStr(parsed.userAnswerText || effectiveText, 400, effectiveText),
        score: typeof parsed.score === 'number' ? Math.max(0, Math.min(100, Math.round(parsed.score))) : 75,
        usedTargetWord: Boolean(parsed.usedTargetWord),
        feedbackVi: clampStr(parsed.feedbackVi, 600, ''),
        correctedEn: clampStr(parsed.correctedEn, 320, ''),
        levelSamples: normalizedSamples,
      });
    } catch (err) {
      sendAiError(res, err, 'Lỗi chấm câu trả lời dùng từ với AI.');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SuaSpeak server running on http://0.0.0.0:${PORT}`);
    // Gently pre-sync sample scenario & core topic dialogues into persistent disk cache in background
    setTimeout(() => {
      void runSampleBackgroundSync('scenarios', 180).then(() => runSampleBackgroundSync('topics', 180));
    }, 3500);
  });
}

startServer();
