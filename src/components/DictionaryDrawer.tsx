import React, { useEffect, useState } from 'react';
import { BookmarkCheck, BookmarkPlus, BookOpen, Search, Trash2, Volume2, X } from 'lucide-react';
import { DictionaryResult, SavedWordRecord } from '../types';
import { apiPost, playTtsAudio, prefetchTtsClips } from '../utils/audio';

interface DictionaryDrawerProps {
  open: boolean;
  initialQuery?: string;
  initialContext?: string;
  savedWords: SavedWordRecord[];
  onClose: () => void;
  onSaveWord: (entry: Omit<SavedWordRecord, 'id'>) => Promise<void>;
  onDeleteWord: (id: string) => Promise<void>;
}

export const DictionaryDrawer: React.FC<DictionaryDrawerProps> = ({
  open,
  initialQuery = '',
  initialContext = '',
  savedWords,
  onClose,
  onSaveWord,
  onDeleteWord,
}) => {
  const [tab, setTab] = useState<'lookup' | 'notebook'>('lookup');
  const [notebookFilter, setNotebookFilter] = useState<'all' | 'vocab' | 'dialogue'>('all');
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState<DictionaryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSavedDialogueLine = (item: SavedWordRecord) =>
    (item.partOfSpeech || '').toLowerCase().includes('câu thoại mẫu');

  const savedDialogueCount = savedWords.filter(isSavedDialogueLine).length;
  const savedVocabCount = savedWords.length - savedDialogueCount;
  const filteredNotebookItems = savedWords.filter((item) => {
    if (notebookFilter === 'dialogue') return isSavedDialogueLine(item);
    if (notebookFilter === 'vocab') return !isSavedDialogueLine(item);
    return true;
  });

  const runLookup = async (wordToSearch: string, ctx = '') => {
    if (!wordToSearch.trim()) return;
    setTab('lookup');
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiPost<DictionaryResult>('/api/ai/dictionary', {
        query: wordToSearch.trim(),
        contextSentence: ctx,
      });
      setResult(res);
      void prefetchTtsClips([res.word, res.exampleEn].filter(Boolean), { expressive: false });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tra cứu từ điển.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialQuery) {
      setQuery(initialQuery);
      runLookup(initialQuery, initialContext);
    }
  }, [open, initialQuery, initialContext]);

  useEffect(() => {
    if (!open || tab !== 'notebook' || savedWords.length === 0) return;
    const controller = new AbortController();
    void prefetchTtsClips(
      savedWords.slice(0, 12).map((w) => w.word),
      { expressive: false, batchSize: 6, signal: controller.signal },
    );
    return () => controller.abort();
  }, [open, tab, savedWords]);

  if (!open) return null;

  const isAlreadySaved =
    result && savedWords.some((w) => w.word.toLowerCase() === result.word.toLowerCase());

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 dark:bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-[#0F172A] border-l border-slate-200 dark:border-slate-700 h-full flex flex-col shadow-2xl">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
            <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            Từ Điển Nhanh & Sổ Tay Chunk
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-4 flex items-center gap-1">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg w-full">
            <button
              type="button"
              onClick={() => setTab('lookup')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === 'lookup'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Tra cứu tức thì
            </button>
            <button
              type="button"
              onClick={() => setTab('notebook')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === 'notebook'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Sổ tay đã lưu ({savedWords.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'lookup' ? (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runLookup(query);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Nhập từ hoặc cụm từ tiếng Anh..."
                  className="flex-1 bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="p-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {loading && <div className="text-xs text-sky-700 dark:text-sky-300">Đang tra cứu phiên âm và ngữ cảnh...</div>}
              {errorMsg && <div className="text-xs text-rose-600 dark:text-rose-300">{errorMsg}</div>}

              {result && !loading && (
                <div className="bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xl font-semibold text-slate-900 dark:text-slate-50">{result.word}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="font-mono text-sky-700 dark:text-sky-300">{result.ipa}</span> · {result.partOfSpeech}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => playTtsAudio(result.word, { expressive: false })}
                      className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-sky-700 dark:text-sky-300 cursor-pointer"
                      title="Nghe phát âm"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Nghĩa tiếng Việt</div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{result.meaningVi}</div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Lưu ý cách dùng</div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{result.nuanceVi}</p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Cụm từ đi kèm (Collocations)</div>
                    <div className="flex flex-wrap gap-1.5">
                      {result.collocations.map((c) => (
                        <span
                          key={c}
                          className="text-xs font-mono text-sky-700 dark:text-sky-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-1 text-xs">
                    <div className="text-slate-900 dark:text-slate-100 font-medium">"{result.exampleEn}"</div>
                    <div className="text-slate-500 dark:text-slate-400">{result.exampleVi}</div>
                  </div>

                  <button
                    type="button"
                    disabled={!!isAlreadySaved}
                    onClick={() =>
                      onSaveWord({
                        word: result.word,
                        ipa: result.ipa,
                        partOfSpeech: result.partOfSpeech,
                        meaningVi: result.meaningVi,
                        exampleEn: result.exampleEn,
                        exampleVi: result.exampleVi,
                      })
                    }
                    className="w-full px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-medium rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isAlreadySaved ? (
                      <>
                        <BookmarkCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Đã có trong sổ tay
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        Lưu vào sổ tay ôn tập
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              {savedWords.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all' as const, label: `Tất cả (${savedWords.length})` },
                    { id: 'vocab' as const, label: `Từ vựng (${savedVocabCount})` },
                    { id: 'dialogue' as const, label: `Câu thoại mẫu (${savedDialogueCount})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setNotebookFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        notebookFilter === f.id
                          ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              {filteredNotebookItems.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                  {savedWords.length === 0
                    ? 'Sổ tay chưa có mục nào. Hãy tra từ, lưu từ vựng hoặc lưu câu thoại mẫu khi học & nhập vai AI!'
                    : notebookFilter === 'dialogue'
                      ? 'Bạn chưa lưu câu thoại mẫu nào. Hãy bấm nút "Lưu câu thoại" trong phần Hội thoại mẫu hoặc AI Roleplay.'
                      : 'Chưa có từ vựng nào trong bộ lọc này.'}
                </div>
              ) : (
                filteredNotebookItems.map((item) => {
                  const isDialogue = isSavedDialogueLine(item);
                  return (
                    <div key={item.id} className="bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          {isDialogue && (
                            <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                              Câu thoại mẫu
                            </span>
                          )}
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                            {item.word}
                          </div>
                          {(item.ipa || item.partOfSpeech) && (
                            <div className="text-[11px] font-mono text-sky-700 dark:text-sky-300">
                              {item.ipa} {item.partOfSpeech ? `· ${item.partOfSpeech}` : ''}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => playTtsAudio(item.word, { expressive: isDialogue })}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-300 cursor-pointer"
                            title="Nghe phát âm"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteWord(item.id)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            title="Xóa khỏi sổ tay"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200">{item.meaningVi}</div>
                      {item.exampleEn && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isDialogue ? `Ngữ cảnh: ${item.exampleEn}` : `"${item.exampleEn}"`}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
