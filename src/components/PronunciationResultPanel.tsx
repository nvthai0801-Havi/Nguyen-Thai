import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  Pause,
  Play,
  Volume2,
  XCircle,
} from 'lucide-react';
import { PronunciationFeedback, PronunciationWord } from '../types';
import { formatTimeDisplay, playTtsAudio, stopActiveAudio } from '../utils/audio';

interface PronunciationResultPanelProps {
  feedback: PronunciationFeedback;
  recordedAudioUrl?: string | null;
  onPlaySample?: () => void;
  onWordLookup?: (word: string) => void;
  compact?: boolean;
}

export const PronunciationResultPanel: React.FC<PronunciationResultPanelProps> = ({
  feedback,
  recordedAudioUrl,
  onPlaySample,
  onWordLookup,
  compact = false,
}) => {
  const words = useMemo(
    () => (Array.isArray(feedback.words) ? feedback.words : []),
    [feedback.words],
  );

  // Compute IPA % reliably from phoneme breakdown or AI score
  const { ipaPercent, correctPhonemeCount, totalPhonemeCount, missingWordCount, wrongWordCount } = useMemo(() => {
    let total = 0;
    let correct = 0;
    let missingW = 0;
    let wrongW = 0;

    for (const w of words) {
      if (w.status === 'missing') missingW += 1;
      else if (w.status === 'wrong' || w.status === 'needs_work') wrongW += 1;

      if (Array.isArray(w.phonemes) && w.phonemes.length > 0) {
        for (const p of w.phonemes) {
          total += 1;
          if (p.status === 'correct') correct += 1;
        }
      }
    }

    const fallbackPct =
      typeof feedback.ipaAccuracyPercent === 'number'
        ? feedback.ipaAccuracyPercent
        : feedback.score ?? 0;

    const pct = total > 0 ? Math.round((correct / total) * 100) : Math.max(0, Math.min(100, Math.round(fallbackPct)));

    return {
      ipaPercent: pct,
      correctPhonemeCount: correct,
      totalPhonemeCount: total,
      missingWordCount: missingW,
      wrongWordCount: wrongW,
    };
  }, [words, feedback.ipaAccuracyPercent, feedback.score]);

  // Selected word for detailed tip (auto-select first wrong/missing word so learner sees fix right away)
  const [selectedWordIdx, setSelectedWordIdx] = useState<number | null>(null);

  useEffect(() => {
    const firstIssueIdx = words.findIndex((w) => w.status !== 'good');
    setSelectedWordIdx(firstIssueIdx >= 0 ? firstIssueIdx : null);
  }, [feedback, words]);

  // User Recording Playback State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingUser, setIsPlayingUser] = useState(false);
  const [userAudioCurrent, setUserAudioCurrent] = useState(0);
  const [userAudioDuration, setUserAudioDuration] = useState(0);

  useEffect(() => {
    setIsPlayingUser(false);
    setUserAudioCurrent(0);
    setUserAudioDuration(0);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }

    if (!recordedAudioUrl) return;

    const audio = new Audio(recordedAudioUrl);
    audioRef.current = audio;

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setUserAudioDuration(audio.duration);
      }
    };
    audio.ontimeupdate = () => {
      setUserAudioCurrent(audio.currentTime || 0);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setUserAudioDuration(audio.duration);
      }
    };
    audio.onended = () => {
      setIsPlayingUser(false);
      setUserAudioCurrent(0);
    };
    audio.onerror = () => {
      setIsPlayingUser(false);
    };

    return () => {
      audio.pause();
      audio.onloadedmetadata = null;
      audio.ontimeupdate = null;
      audio.onended = null;
      audio.onerror = null;
      audio.src = '';
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };
  }, [recordedAudioUrl]);

  const pauseUserAudio = () => {
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setIsPlayingUser(false);
  };

  const handleToggleUserAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlayingUser) {
      audio.pause();
      setIsPlayingUser(false);
    } else {
      stopActiveAudio();
      audio.currentTime = audio.ended ? 0 : audio.currentTime;
      audio
        .play()
        .then(() => setIsPlayingUser(true))
        .catch(() => setIsPlayingUser(false));
    }
  };

  const selectedWord: PronunciationWord | null =
    selectedWordIdx !== null && words[selectedWordIdx] ? words[selectedWordIdx] : null;

  const ipaToneClass =
    ipaPercent >= 80
      ? 'text-emerald-700 dark:text-emerald-300'
      : ipaPercent >= 55
        ? 'text-amber-700 dark:text-amber-300'
        : 'text-rose-600 dark:text-rose-400';
  const ipaBarClass =
    ipaPercent >= 80 ? 'bg-emerald-500 dark:bg-emerald-400' : ipaPercent >= 55 ? 'bg-amber-500 dark:bg-amber-400' : 'bg-rose-500';
  const ipaStateLabel =
    ipaPercent >= 80 ? 'Chuẩn rõ' : ipaPercent >= 55 ? 'Cần chỉnh vài âm' : 'Cần luyện lại';

  return (
    <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-700/80">
      {/* 1. Primary IPA Accuracy % + Secondary Scores */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs text-slate-600 dark:text-slate-400">Độ chuẩn IPA</span>
            <span className={`text-3xl font-semibold font-mono tabular-nums ${ipaToneClass}`}>
              {ipaPercent}%
            </span>
            <span className={`text-xs font-medium inline-flex items-center gap-1 ${ipaToneClass}`}>
              {ipaPercent >= 80 ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5" />
              )}
              {ipaStateLabel}
            </span>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums flex flex-wrap items-center gap-2">
            <span>Tổng {feedback.score}/100</span>
            <span aria-hidden="true">·</span>
            <span>Trôi chảy {feedback.fluencyScore}%</span>
            <span aria-hidden="true">·</span>
            <span>Ngữ điệu {feedback.intonationScore}%</span>
          </div>
        </div>

        <div className="h-2 w-full bg-slate-200 dark:bg-slate-900 border border-slate-300/70 dark:border-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${ipaBarClass}`}
            style={{ width: `${Math.max(2, ipaPercent)}%` }}
          />
        </div>

        {totalPhonemeCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            <span>
              Âm IPA đúng: <strong className="text-emerald-700 dark:text-emerald-300">{correctPhonemeCount}/{totalPhonemeCount}</strong>
            </span>
            {(wrongWordCount > 0 || missingWordCount > 0) && (
              <span className="text-rose-600 dark:text-rose-300">
                {wrongWordCount > 0 ? `${wrongWordCount} từ sai âm` : ''}
                {wrongWordCount > 0 && missingWordCount > 0 ? ' · ' : ''}
                {missingWordCount > 0 ? `${missingWordCount} từ bị thiếu` : ''}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 2. Replay User's Recorded Audio + Compare Sample */}
      {(recordedAudioUrl || onPlaySample) && (
        <div className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2.5">
          {recordedAudioUrl && (
            <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
              <button
                type="button"
                onClick={handleToggleUserAudio}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                  isPlayingUser
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                }`}
              >
                {isPlayingUser ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlayingUser ? 'Đang phát giọng bạn' : 'Nghe lại câu vừa thu'}
              </button>

              <div className="flex-1 min-w-[64px] space-y-1">
                <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-500 dark:bg-sky-400 transition-all duration-100"
                    style={{
                      width: `${
                        userAudioDuration > 0
                          ? Math.min(100, (userAudioCurrent / userAudioDuration) * 100)
                          : isPlayingUser
                            ? 50
                            : 0
                      }%`,
                    }}
                  />
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {formatTimeDisplay(userAudioCurrent)}
                  {userAudioDuration > 0 ? ` / ${formatTimeDisplay(userAudioDuration)}` : ''}
                </div>
              </div>
            </div>
          )}

          {onPlaySample && (
            <button
              type="button"
              onClick={() => {
                pauseUserAudio();
                onPlaySample();
              }}
              className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              Nghe câu mẫu
            </button>
          )}
        </div>
      )}

      {/* 3. Word + Phoneme Color Breakdown (Green = Correct, Red = Wrong / Missing) */}
      {words.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">Chi tiết từng từ & phiên âm IPA (bấm vào từ để xem cách sửa)</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3 h-3" />
                Đúng âm
              </span>
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <XCircle className="w-3 h-3" />
                Sai âm
              </span>
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-300">
                <CircleDashed className="w-3 h-3" />
                Thiếu / bỏ từ
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {words.map((w, idx) => {
              const isGood = w.status === 'good';
              const isMissing = w.status === 'missing';
              const isSelected = selectedWordIdx === idx;
              const phonemes = Array.isArray(w.phonemes) ? w.phonemes : [];

              return (
                <button
                  key={`${w.word}-${idx}`}
                  type="button"
                  onClick={() => setSelectedWordIdx(isSelected ? null : idx)}
                  className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-sky-500 dark:ring-sky-400 border-sky-500 dark:border-sky-400/70 bg-white dark:bg-slate-900'
                      : isGood
                        ? 'bg-emerald-50 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-700/50 hover:border-emerald-500'
                        : isMissing
                          ? 'bg-rose-50 dark:bg-rose-950/35 border-dashed border-rose-400 dark:border-rose-500/70 hover:border-rose-500'
                          : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-600/60 hover:border-rose-500'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {isGood ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : isMissing ? (
                      <CircleDashed className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />
                    ) : (
                      <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <span
                      className={`text-sm font-medium ${
                        isGood
                          ? 'text-emerald-800 dark:text-emerald-200'
                          : isMissing
                            ? 'text-rose-700 dark:text-rose-300 line-through decoration-rose-500/70 dark:decoration-rose-400/70'
                            : 'text-rose-800 dark:text-rose-200'
                      }`}
                    >
                      {w.word}
                    </span>
                  </div>

                  {/* Phoneme-level IPA display */}
                  <div className="font-mono text-xs mt-1 flex items-center flex-wrap gap-0.5">
                    <span className="text-slate-400 dark:text-slate-500">/</span>
                    {phonemes.length > 0 ? (
                      phonemes.map((ph, pIdx) => {
                        const phColor =
                          ph.status === 'correct'
                            ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                            : ph.status === 'missing'
                              ? 'text-rose-600 dark:text-rose-400 font-semibold border-b border-dashed border-rose-500 dark:border-rose-400'
                              : 'text-rose-600 dark:text-rose-400 font-semibold underline decoration-rose-500 dark:decoration-rose-400';
                        return (
                          <span
                            key={pIdx}
                            className={phColor}
                            title={
                              ph.status === 'correct'
                                ? 'Phát âm đúng'
                                : ph.status === 'missing'
                                  ? 'Bị thiếu / nuốt âm này'
                                  : 'Phát âm sai âm này'
                            }
                          >
                            {ph.symbol}
                          </span>
                        );
                      })
                    ) : (
                      <span className={isGood ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}>
                        {(w.ipa || '').replace(/^\/|\/$/g, '') || w.word}
                      </span>
                    )}
                    <span className="text-slate-400 dark:text-slate-500">/</span>
                    {isMissing && (
                      <span className="ml-1 text-[10px] font-sans text-rose-600 dark:text-rose-300">(thiếu)</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Word Phonetic Breakdown */}
          {selectedWord && (
            <div className="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-lg p-3 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">{selectedWord.word}</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-300">Chuẩn: {selectedWord.ipa}</span>
                  {selectedWord.spokenIpa && selectedWord.status !== 'good' && (
                    <span className="font-mono text-rose-600 dark:text-rose-300">Bạn đọc: {selectedWord.spokenIpa}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      pauseUserAudio();
                      playTtsAudio(selectedWord.word).catch(() => {});
                    }}
                    className="px-2 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded text-[11px] text-sky-700 dark:text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    Nghe từ
                  </button>
                  {onWordLookup && (
                    <button
                      type="button"
                      onClick={() => onWordLookup(selectedWord.word)}
                      className="px-2 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Tra nghĩa
                    </button>
                  )}
                </div>
              </div>
              <p className={selectedWord.status === 'good' ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300 leading-relaxed'}>
                {selectedWord.status === 'good'
                  ? 'Từ này bạn phát âm rõ và khớp IPA chuẩn.'
                  : selectedWord.tipVi ||
                    (selectedWord.status === 'missing'
                      ? 'Từ này bị bỏ sót hoặc đọc quá nhỏ, hãy phát âm đủ rõ âm đầu và âm cuối.'
                      : 'Chú ý chỉnh lại các âm tô đỏ trong phiên âm IPA của từ này.')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 4. What AI Heard + Summary */}
      {!compact && (
        <div className="bg-slate-50 dark:bg-slate-900/65 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-xs space-y-1">
          <div className="text-slate-500 dark:text-slate-400">AI nghe được từ giọng bạn:</div>
          <div className="text-slate-900 dark:text-slate-100 italic">
            "{feedback.heardText || '(Không nghe rõ âm thanh — hãy thử nói gần micro hơn)'}"
          </div>
        </div>
      )}

      <div className="space-y-1">
        {feedback.summaryVi && (
          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{feedback.summaryVi}</p>
        )}
        {feedback.phoneticFixesVi && (
          <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">{feedback.phoneticFixesVi}</p>
        )}
      </div>
    </div>
  );
};
