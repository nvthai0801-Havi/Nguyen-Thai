import { VoiceAccent, VoiceGender } from '../types';

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return getLocalDateKey(dt);
}

export function formatTimeDisplay(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function playCompletionChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxCtor) return;
    const ctx = new AudioCtxCtor();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const playTone = (freq: number, startOffset: number, duration: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Crisp two-note "ting!" chime (C6 -> G6)
    playTone(1046.5, 0, 0.18, 0.16);
    playTone(1567.98, 0.08, 0.34, 0.14);

    window.setTimeout(() => {
      if (ctx.state !== 'closed') {
        ctx.close().catch(() => {});
      }
    }, 650);
  } catch {
    // Ignore audio context restriction errors
  }
}

export async function apiPost<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Yêu cầu thất bại (${res.status})`);
  }
  return data as T;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioResolve: (() => void) | null = null;
let activeTtsAbort: AbortController | null = null;
let activeSpeechTimer: ReturnType<typeof setInterval> | null = null;
let activeKeepAliveTimer: ReturnType<typeof setInterval> | null = null;
let activeSpeakDelayTimer: ReturnType<typeof setTimeout> | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let lastSpeechCancelMs = 0;
const ttsCache = new Map<string, string>();

export function stopActiveAudio() {
  if (activeTtsAbort) {
    activeTtsAbort.abort();
    activeTtsAbort = null;
  }
  if (activeSpeakDelayTimer) {
    clearTimeout(activeSpeakDelayTimer);
    activeSpeakDelayTimer = null;
  }
  if (activeSpeechTimer) {
    clearInterval(activeSpeechTimer);
    activeSpeechTimer = null;
  }
  if (activeKeepAliveTimer) {
    clearInterval(activeKeepAliveTimer);
    activeKeepAliveTimer = null;
  }
  activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        lastSpeechCancelMs = Date.now();
      }
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
  if (activeAudioEl) {
    activeAudioEl.ontimeupdate = null;
    activeAudioEl.onended = null;
    activeAudioEl.onerror = null;
    activeAudioEl.pause();
    activeAudioEl.src = '';
    activeAudioEl = null;
  }
  if (activeAudioResolve) {
    const resolve = activeAudioResolve;
    activeAudioResolve = null;
    resolve();
  }
}

export function pauseActiveAudio(): 'audio' | 'none' {
  if (activeAudioEl && !activeAudioEl.paused && !activeAudioEl.ended) {
    try {
      activeAudioEl.pause();
      return 'audio';
    } catch {
      return 'none';
    }
  }
  return 'none';
}

export async function resumeActiveAudio(playbackRate?: number): Promise<boolean> {
  if (activeAudioEl && activeAudioEl.paused && !activeAudioEl.ended) {
    try {
      if (typeof playbackRate === 'number') {
        activeAudioEl.playbackRate = playbackRate;
      }
      await activeAudioEl.play();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

const VOICE_PREFS_KEY = 'suaspeak_voice_prefs';
const LEGACY_VOICE_PREFS_KEY = 'echospeak_voice_prefs';

export function getVoicePreferences(): { accent: VoiceAccent; gender: VoiceGender; expressive: boolean } {
  try {
    const raw = localStorage.getItem(VOICE_PREFS_KEY) || localStorage.getItem(LEGACY_VOICE_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        accent: parsed.accent === 'UK' ? 'UK' : 'US',
        gender: parsed.gender === 'male' ? 'male' : 'female',
        expressive: parsed.expressive !== false,
      };
    }
  } catch {
    // Ignore storage access errors
  }
  return { accent: 'US', gender: 'female', expressive: true };
}

export function setVoicePreferences(prefs: { accent?: VoiceAccent; gender?: VoiceGender; expressive?: boolean }) {
  const current = getVoicePreferences();
  const next = {
    accent: prefs.accent ?? current.accent,
    gender: prefs.gender ?? current.gender,
    expressive: prefs.expressive ?? current.expressive,
  };
  try {
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage access errors
  }
  return next;
}

export function getVoiceConfig(
  accent: VoiceAccent = 'US',
  gender: VoiceGender = 'female',
  expressive = true,
): {
  voiceName: string;
  style: string;
} {
  if (accent === 'UK') {
    if (gender === 'male') {
      return {
        voiceName: 'Charon',
        style: expressive
          ? 'Warm, articulate British (UK English) male speaker with genuine conversational warmth, natural pauses, and expressive native intonation'
          : 'Clear, steady standard British Received Pronunciation (UK English) male speaker with crisp articulation',
      };
    }
    return {
      voiceName: 'Zephyr',
      style: expressive
        ? 'Warm, expressive British (UK English) female speaker with friendly presence, lively natural cadence, and authentic emotional tone'
        : 'Clear, steady standard British Received Pronunciation (UK English) female speaker with crisp articulation',
    };
  }

  if (gender === 'male') {
    return {
      voiceName: 'Puck',
      style: expressive
        ? 'Warm, charismatic American (US English) male speaker with relaxed conversational rhythm, genuine emotion, and natural vocal nuance'
        : 'Clear, steady standard General American (US English) male speaker with crisp articulation',
    };
  }
  return {
    voiceName: 'Kore',
    style: expressive
      ? 'Warm, empathetic American (US English) female speaker with natural human phrasing, lively emotional inflection, and friendly presence'
      : 'Clear, steady standard General American (US English) female speaker with crisp articulation',
  };
}

function speakWithBrowserSpeech(
  text: string,
  options: {
    accent: VoiceAccent;
    gender: VoiceGender;
    playbackRate: number;
    onProgress?: (ratio: number) => void;
    onEnd?: () => void;
  },
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      reject(new Error('Trình duyệt chưa hỗ trợ phát giọng đọc dự phòng.'));
      return;
    }

    const synth = window.speechSynthesis;
    const wasBusy = synth.speaking || synth.pending;
    if (wasBusy) {
      lastSpeechCancelMs = Date.now();
      try {
        synth.cancel();
      } catch {
        // Ignore cancel error
      }
    }

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = options.accent === 'UK' ? 'en-GB' : 'en-US';
    utterance.lang = targetLang;
    utterance.rate = Math.max(0.5, Math.min(1.5, options.playbackRate));
    utterance.pitch = options.gender === 'female' ? 1.06 : 0.94;

    const voices = synth.getVoices();
    if (voices.length > 0) {
      const langPrefix = targetLang.toLowerCase();
      const femaleHints = ['female', 'samantha', 'victoria', 'karen', 'serena', 'zira', 'aria', 'jenny', 'libby', 'sonia', 'google us english', 'google uk english female'];
      const maleHints = ['male', 'daniel', 'alex', 'david', 'mark', 'guy', 'ryan', 'arthur', 'oliver', 'george', 'google uk english male'];
      const preferredHints = options.gender === 'female' ? femaleHints : maleHints;

      const exactLangVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
      const anyEnglishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
      const pool = exactLangVoices.length > 0 ? exactLangVoices : anyEnglishVoices;
      const scored = [...pool].sort((a, b) => {
        const scoreVoice = (v: SpeechSynthesisVoice) => {
          const name = v.name.toLowerCase();
          let s = 0;
          if (name.includes('natural') || name.includes('neural') || name.includes('online')) s += 4;
          if (name.includes('google')) s += 2;
          if (preferredHints.some((hint) => name.includes(hint))) s += 3;
          return s;
        };
        return scoreVoice(b) - scoreVoice(a);
      });
      const matched = scored[0];
      if (matched) {
        utterance.voice = matched;
      }
    }

    const wordCount = Math.max(1, text.trim().split(/\s+/).length);
    const estimatedMs = Math.max(1200, (wordCount * 420) / Math.max(0.5, options.playbackRate));
    const startedAt = Date.now();
    let settled = false;

    const clearSpeechTimers = () => {
      if (activeSpeakDelayTimer) {
        clearTimeout(activeSpeakDelayTimer);
        activeSpeakDelayTimer = null;
      }
      if (activeSpeechTimer) {
        clearInterval(activeSpeechTimer);
        activeSpeechTimer = null;
      }
      if (activeKeepAliveTimer) {
        clearInterval(activeKeepAliveTimer);
        activeKeepAliveTimer = null;
      }
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
    };

    const resolveHandler = () => {
      if (settled) return;
      settled = true;
      clearSpeechTimers();
      resolve();
    };
    activeAudioResolve = resolveHandler;
    activeUtterance = utterance;

    if (options.onProgress) {
      activeSpeechTimer = setInterval(() => {
        if (settled) return;
        const ratio = Math.min(0.95, (Date.now() - startedAt) / estimatedMs);
        options.onProgress?.(ratio);
      }, 90);
    }

    // Chromium workaround: keep speechSynthesis from pausing/stalling mid-sentence on longer clips
    activeKeepAliveTimer = setInterval(() => {
      if (settled) return;
      try {
        if (synth.speaking && !synth.paused) {
          synth.pause();
          synth.resume();
        }
      } catch {
        // Ignore keepalive errors
      }
    }, 10000);

    utterance.onend = () => {
      if (settled) return;
      settled = true;
      clearSpeechTimers();
      options.onProgress?.(1);
      options.onEnd?.();
      if (activeAudioResolve === resolveHandler) {
        activeAudioResolve = null;
      }
      resolve();
    };

    utterance.onerror = () => {
      if (settled) return;
      settled = true;
      clearSpeechTimers();
      if (activeAudioResolve === resolveHandler) {
        activeAudioResolve = null;
      }
      resolve();
    };

    const msSinceCancel = Date.now() - lastSpeechCancelMs;
    const delayMs = msSinceCancel < 75 ? Math.max(20, 75 - msSinceCancel) : 0;
    const triggerSpeak = () => {
      if (settled || activeUtterance !== utterance) return;
      try {
        if (synth.paused) synth.resume();
        synth.speak(utterance);
      } catch {
        utterance.onerror?.(new Event('error') as SpeechSynthesisErrorEvent);
      }
    };

    if (delayMs > 0) {
      activeSpeakDelayTimer = setTimeout(() => {
        activeSpeakDelayTimer = null;
        triggerSpeak();
      }, delayMs);
    } else {
      triggerSpeak();
    }
  });
}

export async function playTtsAudio(
  text: string,
  options?: {
    accent?: VoiceAccent;
    gender?: VoiceGender;
    voiceName?: string;
    style?: string;
    emotion?: string;
    expressive?: boolean;
    playbackRate?: number;
    onProgress?: (ratio: number) => void;
    onEnd?: () => void;
  },
): Promise<void> {
  stopActiveAudio();
  const defaults = getVoicePreferences();
  const accent = options?.accent ?? defaults.accent;
  const gender = options?.gender ?? defaults.gender;
  const expressive = options?.expressive ?? defaults.expressive;
  const playbackRate = options?.playbackRate ?? 1.0;
  const resolved = getVoiceConfig(accent, gender, expressive);
  const voiceName = options?.voiceName || resolved.voiceName;
  const style = options?.style || resolved.style;
  const emotion = options?.emotion;
  const language = accent === 'UK' ? 'en-GB' : 'en-US';
  const cacheKey = `${accent}:${gender}:${voiceName}:${expressive ? 'exp' : 'std'}:${style}:${emotion || ''}:${text}`;

  let audioBase64 = ttsCache.get(cacheKey);
  let shouldUseBrowserSpeech = false;

  if (!audioBase64) {
    const controller = new AbortController();
    activeTtsAbort = controller;
    try {
      const fetchRes = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceName, style, emotion, expressive, language }),
        signal: controller.signal,
      });
      const data = await fetchRes.json().catch(() => ({}));
      if (!fetchRes.ok || data.useBrowserTts || !data.audioBase64) {
        shouldUseBrowserSpeech = true;
      } else {
        audioBase64 = data.audioBase64 as string;
        if (ttsCache.size > 150) {
          const firstKey = ttsCache.keys().next().value;
          if (firstKey) ttsCache.delete(firstKey);
        }
        ttsCache.set(cacheKey, audioBase64);
      }
    } catch {
      if (controller.signal.aborted) {
        return;
      }
      shouldUseBrowserSpeech = true;
    } finally {
      if (activeTtsAbort === controller) {
        activeTtsAbort = null;
      }
    }
  }

  if (shouldUseBrowserSpeech || !audioBase64) {
    return speakWithBrowserSpeech(text, {
      accent,
      gender,
      playbackRate,
      onProgress: options?.onProgress,
      onEnd: options?.onEnd,
    });
  }

  return new Promise((resolve, reject) => {
    const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
    audio.playbackRate = playbackRate;
    activeAudioEl = audio;
    activeAudioResolve = resolve;

    audio.ontimeupdate = () => {
      if (audio.duration > 0 && options?.onProgress) {
        options.onProgress(Math.min(1, audio.currentTime / audio.duration));
      }
    };

    audio.onended = () => {
      options?.onProgress?.(1);
      options?.onEnd?.();
      if (activeAudioEl === audio) activeAudioEl = null;
      if (activeAudioResolve === resolve) activeAudioResolve = null;
      resolve();
    };

    audio.onerror = () => {
      if (activeAudioEl === audio) activeAudioEl = null;
      if (activeAudioResolve === resolve) activeAudioResolve = null;
      speakWithBrowserSpeech(text, {
        accent,
        gender,
        playbackRate,
        onProgress: options?.onProgress,
        onEnd: options?.onEnd,
      }).then(resolve, reject);
    };

    audio.play().catch(() => {
      if (activeAudioEl === audio) activeAudioEl = null;
      if (activeAudioResolve === resolve) activeAudioResolve = null;
      speakWithBrowserSpeech(text, {
        accent,
        gender,
        playbackRate,
        onProgress: options?.onProgress,
        onEnd: options?.onEnd,
      }).then(resolve, reject);
    });
  });
}

export interface RecordingSession {
  stop: () => Promise<{
    audioBase64: string;
    mimeType: string;
    audioUrl: string;
    transcript: string;
    durationMs: number;
  }>;
  cancel: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results?: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

let activeRecordingSession: RecordingSession | null = null;

export function cancelActiveMicRecording(): void {
  if (!activeRecordingSession) return;
  const current = activeRecordingSession;
  activeRecordingSession = null;
  try {
    current.cancel();
  } catch {
    // Ignore cleanup errors
  }
}

export async function startMicRecording(
  onLevel?: (level: number) => void,
  options?: { onTranscript?: (text: string) => void; lang?: string },
): Promise<RecordingSession> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Trình duyệt không hỗ trợ thu âm micro.');
  }

  cancelActiveMicRecording();

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : MediaRecorder.isTypeSupported('audio/webm')
      ? 'audio/webm'
      : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

  let recorder: MediaRecorder;
  try {
    recorder = mimeType
      ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
      : new MediaRecorder(stream);
  } catch {
    recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  }
  const chunks: BlobPart[] = [];
  const startedAtMs = Date.now();

  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  // Optional parallel Web Speech API recognition for live transcript & speech-hint resilience
  let finalTranscript = '';
  let interimTranscript = '';
  let recognition: SpeechRecognitionLike | null = null;
  let recognitionEndedResolve: (() => void) | null = null;

  try {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRecCtor) {
      const rec = new SpeechRecCtor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = options?.lang || 'en-US';
      rec.onresult = (ev) => {
        if (!ev.results) return;
        let nextFinal = '';
        let nextInterim = '';
        for (let i = 0; i < ev.results.length; i += 1) {
          const res = ev.results[i];
          const textPart = res?.[0]?.transcript || '';
          if (res?.isFinal) {
            nextFinal += `${textPart} `;
          } else {
            nextInterim += `${textPart} `;
          }
        }
        finalTranscript = nextFinal.trim();
        interimTranscript = nextInterim.trim();
        const combined = `${finalTranscript} ${interimTranscript}`.trim();
        if (combined) {
          options?.onTranscript?.(combined);
        }
      };
      rec.onerror = () => {
        // Silent fallback: MediaRecorder audio still works even if browser Speech API fails
      };
      rec.onend = () => {
        if (recognitionEndedResolve) {
          const resolveFn = recognitionEndedResolve;
          recognitionEndedResolve = null;
          resolveFn();
        }
      };
      rec.start();
      recognition = rec;
    }
  } catch {
    recognition = null;
  }

  let rafId = 0;
  let audioCtx: AudioContext | null = null;
  if (onLevel) {
    try {
      audioCtx = new AudioContext();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const val = (dataArray[i] - 128) / 128;
          sum += val * val;
        }
        const rms = Math.sqrt(sum / dataArray.length);
        onLevel(Math.min(1, rms * 4.5));
        rafId = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Ignore analyser error; recording still works
    }
  }

  const cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    stream.getTracks().forEach((t) => t.stop());
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
    onLevel?.(0);
  };

  recorder.start(150);

  const session: RecordingSession = {
    stop: () =>
      new Promise((resolve, reject) => {
        if (activeRecordingSession === session) {
          activeRecordingSession = null;
        }
        const flushRecognition = () =>
          new Promise<void>((resDone) => {
            if (!recognition) {
              resDone();
              return;
            }
            const timer = setTimeout(() => {
              recognitionEndedResolve = null;
              resDone();
            }, 220);
            recognitionEndedResolve = () => {
              clearTimeout(timer);
              resDone();
            };
            try {
              recognition.stop();
            } catch {
              clearTimeout(timer);
              resDone();
            }
          });

        recorder.onstop = async () => {
          await flushRecognition();
          cleanup();
          try {
            const resolvedMime = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
            const blob = new Blob(chunks, { type: resolvedMime });
            const audioUrl = URL.createObjectURL(blob);
            const transcript = `${finalTranscript} ${interimTranscript}`.trim();
            const durationMs = Math.max(0, Date.now() - startedAtMs);
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = String(reader.result || '');
              const base64 = result.includes(',') ? result.split(',')[1] : result;
              resolve({
                audioBase64: base64,
                mimeType: resolvedMime,
                audioUrl,
                transcript,
                durationMs,
              });
            };
            reader.onerror = () => {
              URL.revokeObjectURL(audioUrl);
              reject(new Error('Không thể đọc dữ liệu ghi âm.'));
            };
            reader.readAsDataURL(blob);
          } catch (err) {
            reject(err);
          }
        };
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          flushRecognition().then(() => {
            cleanup();
            resolve({
              audioBase64: '',
              mimeType: 'audio/webm',
              audioUrl: '',
              transcript: `${finalTranscript} ${interimTranscript}`.trim(),
              durationMs: Math.max(0, Date.now() - startedAtMs),
            });
          });
        }
      }),
    cancel: () => {
      if (activeRecordingSession === session) {
        activeRecordingSession = null;
      }
      if (recognition) {
        try {
          recognition.abort();
        } catch {
          // Ignore abort error
        }
      }
      if (recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
      }
      cleanup();
    },
  };

  activeRecordingSession = session;
  return session;
}

export function parseMediaUrl(url: string): { sourceType: 'youtube' | 'spotify' | 'custom'; embedId: string } {
  const clean = url.trim();
  // YouTube patterns
  const ytMatch = clean.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  );
  if (ytMatch?.[1]) {
    return { sourceType: 'youtube', embedId: ytMatch[1] };
  }

  // Spotify patterns (track, episode, show, playlist)
  const spMatch = clean.match(/open\.spotify\.com\/(track|episode|show|playlist)\/([a-zA-Z0-9]+)/);
  if (spMatch?.[1] && spMatch?.[2]) {
    return { sourceType: 'spotify', embedId: `${spMatch[1]}/${spMatch[2]}` };
  }

  return { sourceType: 'custom', embedId: '' };
}
