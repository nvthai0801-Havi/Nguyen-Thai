import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  History,
  LogIn,
  LogOut,
  Trash2,
  Trophy,
  Volume2,
} from 'lucide-react';
import {
  LeaderboardEntryData,
  MistakeReviewRecord,
  PracticeSessionRecord,
  UserProfileData,
} from '../types';
import { playTtsAudio } from '../utils/audio';
import { FeatureCardArtwork } from './MascotIllustrations';

interface ProgressHistoryLeaderboardViewProps {
  isAuthenticated: boolean;
  userProfile: UserProfileData | null;
  leaderboard: LeaderboardEntryData[];
  sessions: PracticeSessionRecord[];
  mistakes: MistakeReviewRecord[];
  dueReviewCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateReminder: (enabled: boolean, time: string, dailyGoalMinutes: number) => Promise<void>;
  onTestNotification: () => void;
  onRetryScenario: (scenarioId: string) => void;
  onToggleMistakeReviewed: (id: string, reviewed: boolean) => Promise<void>;
  onDeleteMistake: (id: string) => Promise<void>;
}

export const ProgressHistoryLeaderboardView: React.FC<ProgressHistoryLeaderboardViewProps> = ({
  isAuthenticated,
  userProfile,
  leaderboard,
  sessions,
  mistakes,
  dueReviewCount,
  onSignIn,
  onSignOut,
  onUpdateReminder,
  onTestNotification,
  onRetryScenario,
  onToggleMistakeReviewed,
  onDeleteMistake,
}) => {
  const [subView, setSubView] = useState<'leaderboard' | 'history' | 'mistakes' | 'reminders'>('leaderboard');
  const [mistakeFilter, setMistakeFilter] = useState<'pending' | 'all'>('pending');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [reminderEnabled, setReminderEnabled] = useState(userProfile?.reminderEnabled ?? false);
  const [reminderTime, setReminderTime] = useState(userProfile?.reminderTime ?? '20:00');
  const [dailyGoal, setDailyGoal] = useState(userProfile?.dailyGoalMinutes ?? 15);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);

  React.useEffect(() => {
    if (userProfile) {
      setReminderEnabled(userProfile.reminderEnabled);
      setReminderTime(userProfile.reminderTime);
      setDailyGoal(userProfile.dailyGoalMinutes);
    }
  }, [userProfile]);

  const handleSaveReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSavedNote(null);
    setReminderError(null);
    try {
      if (reminderEnabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {
          // Ignore Notification permission rejection in embedded frames
        }
      }
      await onUpdateReminder(reminderEnabled, reminderTime, dailyGoal);
      setSavedNote('Đã lưu cài đặt nhắc học hằng ngày.');
    } catch (err) {
      setReminderError(
        err instanceof Error ? err.message : 'Không thể lưu cài đặt nhắc học. Vui lòng thử lại.',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const pendingMistakeCount = mistakes.filter((m) => !m.reviewed).length;
  const visibleMistakes = mistakeFilter === 'pending' ? mistakes.filter((m) => !m.reviewed) : mistakes;

  return (
    <div className="space-y-6">
      <section className="hero-grid-bg rounded-3xl border border-slate-200/80 dark:border-slate-800 px-5 py-6 md:px-8 md:py-7 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-[#FEF9C3] dark:bg-yellow-950/40 border border-amber-200/80 dark:border-amber-800/60 items-center justify-center shrink-0 p-1.5">
              <FeatureCardArtwork variant="leaderboard" />
            </div>
            <div>
              <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
                Cộng đồng, Lịch sử &amp; Kho ôn lỗi sai
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-[#243658] dark:text-slate-50 tracking-tight leading-snug mt-1">
                <span className="inline-block bg-[#FDE047] dark:bg-amber-400 text-[#1E293B] px-2.5 py-0.5 rounded-lg -rotate-1 mr-1.5">
                  Bảng Xếp Hạng
                </span>
                · Lịch Sử · Ôn Lỗi Sai · Nhắc Học
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                Theo dõi điểm XP cộng đồng, xem lại các phiên luyện nói đã qua, ôn tập câu sai và đặt lịch nhắc học hằng ngày.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#243658] dark:text-slate-200 text-xs font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                Đăng xuất ({userProfile?.displayName || 'Tài khoản'})
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-xl inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                Đăng nhập Google để lưu &amp; xếp hạng
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSubView('leaderboard')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
            subView === 'leaderboard'
              ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          Bảng xếp hạng
        </button>
        <button
          type="button"
          onClick={() => setSubView('history')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
            subView === 'history'
              ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          Lịch sử hội thoại ({sessions.length})
        </button>
        <button
          type="button"
          onClick={() => setSubView('mistakes')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
            subView === 'mistakes'
              ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Ôn lỗi sai ({pendingMistakeCount})
        </button>
        <button
          type="button"
          onClick={() => setSubView('reminders')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
            subView === 'reminders'
              ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          Nhắc học mỗi ngày
        </button>
      </div>

      {/* LEADERBOARD VIEW */}
      {subView === 'leaderboard' && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Bảng Xếp Hạng Người Học Thực Tế</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Xếp hạng theo tổng XP tích lũy từ Bài học 8 danh mục, Nhập vai AI, Phản xạ 3 buổi và Câu Chunk mỗi ngày.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">{leaderboard.length} thành viên</span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Chưa có dữ liệu xếp hạng. Hãy đăng nhập Google và hoàn thành bài luyện đầu tiên để ghi danh!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3 font-medium">Hạng</th>
                    <th className="px-5 py-3 font-medium">Người học</th>
                    <th className="px-5 py-3 font-medium text-right">Chuỗi ngày</th>
                    <th className="px-5 py-3 font-medium text-right">Điểm TB</th>
                    <th className="px-5 py-3 font-medium text-right">Tình huống</th>
                    <th className="px-5 py-3 font-medium text-right">Tổng XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {leaderboard.map((entry, idx) => {
                    const isMe = userProfile?.uid === entry.uid;
                    return (
                      <tr key={entry.uid} className={isMe ? 'bg-sky-50 dark:bg-sky-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}>
                        <td className="px-5 py-3.5 font-mono tabular-nums text-slate-600 dark:text-slate-300">#{idx + 1}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-semibold text-sky-700 dark:text-sky-300">
                              {entry.avatarInitials}
                            </div>
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {entry.displayName} {isMe && <span className="text-xs text-sky-700 dark:text-sky-300">(Bạn)</span>}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-amber-600 dark:text-amber-300">
                          <span className="inline-flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5" />
                            {entry.streak}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {entry.avgScore}%
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {entry.scenariosCompleted}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-300">
                          {entry.xp}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* HISTORY VIEW */}
      {subView === 'history' && (
        <div className="space-y-4">
          {!isAuthenticated && (
            <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl p-5 flex items-center justify-between gap-4">
              <div className="text-sm text-slate-600 dark:text-slate-300">
                Đăng nhập Google để lưu vĩnh viễn lịch sử hội thoại trên đám mây và ôn tập mọi lúc.
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg whitespace-nowrap cursor-pointer"
              >
                Đăng nhập Google
              </button>
            </div>
          )}

          {sessions.length === 0 ? (
            <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Bạn chưa có phiên hội thoại nào được lưu. Hoàn thành một bài Nhập vai AI ở mục AI Roleplay hoặc Bài học để xem lại bản ghi tại đây!
            </div>
          ) : (
            sessions.map((ses) => {
              const expanded = expandedSessionId === ses.id;
              return (
                <div key={ses.id} className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono text-sky-700 dark:text-sky-300">{ses.level}</span> ·{' '}
                        {new Date(ses.createdAtMs).toLocaleString('vi-VN')} ·{' '}
                        <span className="font-mono tabular-nums">{ses.turns.length} lượt thoại</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{ses.scenarioTitle}</h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                        {ses.overallScore}/100
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedSessionId(expanded ? null : ses.id)}
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {expanded ? 'Thu gọn' : 'Xem lại & Ôn'}
                        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80 space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                          <span className="text-slate-500 dark:text-slate-400">Phát âm:</span>{' '}
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{ses.pronunciationScore}%</span>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                          <span className="text-slate-500 dark:text-slate-400">Trôi chảy:</span>{' '}
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{ses.fluencyScore}%</span>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                          <span className="text-slate-500 dark:text-slate-400">Từ vựng:</span>{' '}
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{ses.vocabularyScore}%</span>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                          <span className="text-slate-500 dark:text-slate-400">Ngữ pháp:</span>{' '}
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{ses.grammarScore}%</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ses.summaryVi}</p>

                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {ses.turns.map((t, i) => (
                          <div key={i} className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-xs space-y-1">
                            <div className="font-medium text-sky-700 dark:text-sky-300">
                              {t.roleName} {t.turnScore !== undefined ? `(${t.turnScore}/100)` : ''}
                            </div>
                            <div className="text-slate-900 dark:text-slate-100">{t.text}</div>
                            {t.coachingVi && <div className="text-amber-700 dark:text-amber-300">Góp ý: {t.coachingVi}</div>}
                            {t.betterAlternativeEn && (
                              <div className="text-emerald-700 dark:text-emerald-300">Gợi ý hay hơn: "{t.betterAlternativeEn}"</div>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onRetryScenario(ses.scenarioId)}
                          className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg cursor-pointer"
                        >
                          Luyện lại tình huống này
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* REVIEW MISTAKES VIEW (Flow 2 & Flow 3 Saved Mistakes) */}
      {subView === 'mistakes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 shadow-xs">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Kho Ôn Lỗi Sai (Quiz & AI Roleplay)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tổng hợp câu chưa đạt từ Quiz (&lt; 70%) và lỗi đã lưu từ bảng chấm điểm AI Roleplay để bạn nghe lại và sửa triệt để.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setMistakeFilter('pending')}
                className={`px-3 py-1 rounded cursor-pointer ${
                  mistakeFilter === 'pending'
                    ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Cần ôn ({pendingMistakeCount})
              </button>
              <button
                type="button"
                onClick={() => setMistakeFilter('all')}
                className={`px-3 py-1 rounded cursor-pointer ${
                  mistakeFilter === 'all'
                    ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Tất cả ({mistakes.length})
              </button>
            </div>
          </div>

          {visibleMistakes.length === 0 ? (
            <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {mistakes.length === 0
                ? 'Chưa có lỗi sai nào được lưu. Khi hoàn thành AI Roleplay, hãy bấm "Lưu lỗi sai vào Review" để tích lũy tại đây.'
                : 'Tuyệt vời! Bạn đã khắc phục toàn bộ lỗi sai trong danh sách cần ôn.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleMistakes.map((m) => (
                <div
                  key={m.id}
                  className={`bg-white dark:bg-[#1E293B] border rounded-xl p-5 space-y-3 shadow-xs ${
                    m.reviewed ? 'border-emerald-300 dark:border-emerald-700/50 opacity-85' : 'border-slate-200 dark:border-slate-700/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      <span className="font-mono uppercase text-sky-700 dark:text-sky-300">{m.category}</span> · {m.sourceTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => playTtsAudio(m.correctionEn)}
                      className="text-sky-700 dark:text-sky-300 hover:text-sky-800 dark:hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Nghe mẫu
                    </button>
                  </div>

                  <div className="space-y-1.5 text-xs bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
                    <div className="text-rose-600 dark:text-rose-300">Câu cũ / lựa chọn sai: "{m.userSentence}"</div>
                    <div className="text-emerald-700 dark:text-emerald-300 font-medium text-sm">Đáp án chuẩn: "{m.correctionEn}"</div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{m.explanationVi}</p>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleMistakeReviewed(m.id, !m.reviewed)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                        m.reviewed
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-500 dark:hover:text-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {m.reviewed ? 'Đã khắc phục (Mở lại)' : 'Đánh dấu đã khắc phục'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteMistake(m.id)}
                      className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Xóa khỏi danh sách"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DAILY REMINDERS VIEW */}
      {subView === 'reminders' && (
        <form
          onSubmit={handleSaveReminder}
          className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 max-w-2xl space-y-5 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <BellRing className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Thông Báo Nhắc Học Mỗi Ngày & Nhắc Ôn 3 Buổi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Kết hợp thông báo trình duyệt đúng giờ bạn chọn cùng thẻ nhắc trong ứng dụng khi có {dueReviewCount} chủ đề đến hạn ôn lại.
              </p>
            </div>
          </div>

          <label className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">Bật nhắc nhở học mỗi ngày</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Trình duyệt sẽ gửi thông báo khi đến giờ luyện tập hoặc có chủ đề cần ôn lại.
              </div>
            </div>
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              className="w-5 h-5 accent-sky-600 dark:accent-sky-500"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-700 dark:text-slate-300 font-medium">Khung giờ nhắc mỗi ngày</span>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-700 dark:text-slate-300 font-medium">Mục tiêu mỗi ngày (phút)</span>
              <input
                type="number"
                min={5}
                max={240}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value) || 15)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          {savedNote && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedNote}</span>
            </div>
          )}

          {reminderError && (
            <div className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-300">
              <span>{reminderError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg cursor-pointer disabled:opacity-50"
            >
              {savingSettings ? 'Đang lưu...' : 'Lưu cài đặt nhắc học'}
            </button>
            <button
              type="button"
              onClick={onTestNotification}
              className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-sm font-medium rounded-lg cursor-pointer"
            >
              Gửi thử thông báo ngay
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
