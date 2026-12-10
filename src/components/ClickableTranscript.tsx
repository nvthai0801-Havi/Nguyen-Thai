import React from 'react';

interface ClickableTranscriptProps {
  text: string;
  highlightPhrases?: string[];
  progressRatio?: number; // 0..1 when audio is playing
  isPlaying?: boolean;
  onWordClick: (word: string, contextSentence: string) => void;
  className?: string;
}

export const ClickableTranscript: React.FC<ClickableTranscriptProps> = ({
  text,
  highlightPhrases = [],
  progressRatio = 0,
  isPlaying = false,
  onWordClick,
  className = 'text-xl leading-relaxed font-medium text-slate-900 dark:text-slate-100',
}) => {
  const tokens = text.split(/(\s+)/);
  const wordTokens = tokens.filter((t) => t.trim().length > 0);
  const totalWords = wordTokens.length;
  const activeWordIndex = isPlaying ? Math.floor(progressRatio * totalWords) : -1;

  const lowerText = text.toLowerCase();
  const highlightRanges: Array<[number, number]> = [];
  for (const phrase of highlightPhrases) {
    const clean = phrase.trim().toLowerCase();
    if (!clean) continue;
    let startIdx = 0;
    while (startIdx < lowerText.length) {
      const found = lowerText.indexOf(clean, startIdx);
      if (found === -1) break;
      highlightRanges.push([found, found + clean.length]);
      startIdx = found + clean.length;
    }
  }

  let charCursor = 0;
  let wordCounter = -1;

  return (
    <p className={className}>
      {tokens.map((tok, i) => {
        const start = charCursor;
        const end = start + tok.length;
        charCursor = end;

        if (!tok.trim()) {
          return <span key={i}>{tok}</span>;
        }

        wordCounter += 1;
        const isCurrentAudioWord = isPlaying && wordCounter <= activeWordIndex;
        const isInChunk = highlightRanges.some(([rs, re]) => start < re && end > rs);
        const cleanLookup = tok.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '');

        return (
          <button
            key={i}
            type="button"
            onClick={() => cleanLookup && onWordClick(cleanLookup, text)}
            title="Bấm để tra từ điển nhanh"
            className={`inline text-left rounded px-0.5 transition-colors duration-150 cursor-pointer hover:bg-sky-500/15 hover:text-sky-700 dark:hover:bg-sky-500/20 dark:hover:text-sky-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-500 dark:focus-visible:ring-sky-400 ${
              isCurrentAudioWord
                ? 'bg-sky-500/20 text-sky-800 dark:bg-sky-500/25 dark:text-sky-200'
                : isInChunk
                  ? 'text-sky-700 dark:text-sky-300 underline decoration-sky-500/70 dark:decoration-sky-400/70 decoration-2 underline-offset-4'
                  : ''
            }`}
          >
            {tok}
          </button>
        );
      })}
    </p>
  );
};
