import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createHomework,
  deleteHomework,
  fetchParentOverview,
  fetchParentSessionDetail,
  sendTelegramTest,
  toggleHomeworkComplete,
  toggleMistakeResolved,
} from '../services/api';
import { ensureNamedImageFile, extractImageFromClipboard } from '../utils/image';

function formatDateTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function ParentPage({ userId = 1 }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('sessions');

  // Chi tiết hội thoại buổi học đang chọn
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [sessionDetail, setSessionDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Form giao bài cho con
  const [hwTitle, setHwTitle] = useState('');
  const [hwInstruction, setHwInstruction] = useState('');
  const [hwImage, setHwImage] = useState(null);
  const [hwSubmitting, setHwSubmitting] = useState(false);
  const [hwMessage, setHwMessage] = useState('');
  const hwFileRef = useRef(null);

  // Kiểm tra Telegram
  const [tgStatus, setTgStatus] = useState(null);
  const [tgTesting, setTgTesting] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchParentOverview(userId);
      setOverview(data);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Không tải được dữ liệu kết quả học tập.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const hwPreviewUrl = useMemo(() => {
    if (!hwImage || typeof URL === 'undefined' || !URL.createObjectURL) return null;
    return URL.createObjectURL(hwImage);
  }, [hwImage]);

  useEffect(() => {
    return () => {
      if (hwPreviewUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        URL.revokeObjectURL(hwPreviewUrl);
      }
    };
  }, [hwPreviewUrl]);

  const handleOpenSession = async (sessionId) => {
    if (selectedSessionId === sessionId) {
      setSelectedSessionId(null);
      setSessionDetail(null);
      return;
    }
    setSelectedSessionId(sessionId);
    setDetailLoading(true);
    try {
      const detail = await fetchParentSessionDetail(sessionId);
      setSessionDetail(detail);
    } catch {
      setSessionDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleMistake = async (mistakeId) => {
    try {
      const updated = await toggleMistakeResolved(mistakeId);
      setOverview((prev) => {
        if (!prev) return prev;
        const mistakes = prev.mistakes.map((m) =>
          m.id === mistakeId ? { ...m, resolved: updated.resolved } : m
        );
        const unresolved = mistakes.filter((m) => !m.resolved).length;
        const resolved = mistakes.length - unresolved;
        return {
          ...prev,
          mistakes,
          summary: {
            ...prev.summary,
            unresolved_mistakes_count: unresolved,
            resolved_mistakes_count: resolved,
          },
        };
      });
    } catch {
      // Bỏ qua nếu lỗi mạng
    }
  };

  const handleHwPaste = (e) => {
    const img = extractImageFromClipboard(e.clipboardData);
    if (img) {
      e.preventDefault();
      setHwImage(img);
    }
  };

  const handleHwFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) setHwImage(ensureNamedImageFile(file));
    e.target.value = '';
  };

  const handleCreateHomework = async (e) => {
    e.preventDefault();
    if (!hwInstruction.trim() && !hwImage) {
      setHwMessage('Vui lòng nhập nội dung đề bài hoặc chọn/dán ảnh bài tập.');
      return;
    }
    setHwSubmitting(true);
    setHwMessage('');
    try {
      const created = await createHomework({
        title: hwTitle,
        instruction: hwInstruction,
        imageFile: hwImage,
        userId,
      });
      setHwTitle('');
      setHwInstruction('');
      setHwImage(null);
      setHwMessage('✅ Đã giao bài cho con! Bài sẽ hiện ngay trên màn hình chính.');
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              homeworks: [created, ...prev.homeworks],
              summary: {
                ...prev.summary,
                pending_homework_count: prev.summary.pending_homework_count + 1,
              },
            }
          : prev
      );
    } catch (err) {
      setHwMessage(err?.response?.data?.detail || 'Không giao được bài, vui lòng thử lại.');
    } finally {
      setHwSubmitting(false);
    }
  };

  const handleToggleHomework = async (homeworkId) => {
    try {
      const updated = await toggleHomeworkComplete(homeworkId);
      setOverview((prev) => {
        if (!prev) return prev;
        const homeworks = prev.homeworks.map((h) => (h.id === homeworkId ? updated : h));
        return {
          ...prev,
          homeworks,
          summary: {
            ...prev.summary,
            pending_homework_count: homeworks.filter((h) => !h.completed).length,
          },
        };
      });
    } catch {
      // ignore
    }
  };

  const handleDeleteHomework = async (homeworkId) => {
    try {
      await deleteHomework(homeworkId);
      setOverview((prev) => {
        if (!prev) return prev;
        const homeworks = prev.homeworks.filter((h) => h.id !== homeworkId);
        return {
          ...prev,
          homeworks,
          summary: {
            ...prev.summary,
            pending_homework_count: homeworks.filter((h) => !h.completed).length,
          },
        };
      });
    } catch {
      // ignore
    }
  };

  const handleTelegramTest = async () => {
    setTgTesting(true);
    setTgStatus(null);
    try {
      const res = await sendTelegramTest();
      setTgStatus(res);
    } catch (err) {
      setTgStatus({
        sent: false,
        reason: err?.response?.data?.detail || 'Không gửi được yêu cầu kiểm tra Telegram.',
      });
    } finally {
      setTgTesting(false);
    }
  };

  const summary = overview?.summary;
  const practiceRate =
    summary && summary.practice_total > 0
      ? Math.round((summary.practice_correct * 100) / summary.practice_total)
      : null;

  return (
    <div className="min-h-screen bg-[#F0F8FF] text-slate-800 p-4 sm:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <header className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="inline-block text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 px-3 py-1 rounded-full mb-2"
          >
            ← Quay lại màn hình của con
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-800">
            👨‍👩‍👧 Góc Phụ huynh • {overview?.student_name || 'Toán 7'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Xem kết quả học tập, lịch sử hội thoại với Cô Mây và giao bài tập cho con
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTelegramTest}
            disabled={tgTesting}
            className="px-3.5 py-2 rounded-2xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold border border-sky-200 disabled:opacity-50"
          >
            {tgTesting ? 'Đang gửi thử...' : '📨 Thử báo cáo Telegram'}
          </button>
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold disabled:opacity-50"
          >
            ↻ Làm mới
          </button>
        </div>
      </header>

      {tgStatus && (
        <div
          className={`mb-5 p-3.5 rounded-2xl border text-sm ${
            tgStatus.sent
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {tgStatus.sent
            ? '✅ Đã gửi tin nhắn thử tới Telegram của phụ huynh thành công!'
            : `⚠️ Chưa gửi được Telegram: ${tgStatus.reason || 'Lỗi không xác định'}`}
        </div>
      )}

      {loading && !overview && (
        <div className="bg-white rounded-3xl p-8 text-center text-slate-500 shadow-sm border border-sky-100">
          Đang tải kết quả học tập...
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 mb-5 text-sm">
          {error}
        </div>
      )}

      {overview && (
        <>
          {/* Summary Cards */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6" aria-label="Tổng quan kết quả">
            <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-sm">
              <div className="text-xs text-slate-500 font-semibold">Buổi học Cô Mây</div>
              <div className="text-2xl font-extrabold text-sky-600 mt-1" data-testid="parent-total-sessions">
                {summary.total_sessions}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{summary.total_minutes} phút tổng cộng</div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-sm">
              <div className="text-xs text-slate-500 font-semibold">Luyện tập theo chương</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1" data-testid="parent-practice-rate">
                {practiceRate !== null ? `${practiceRate}%` : '—'}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {summary.total_practice_attempts} lượt ({summary.practice_correct}/{summary.practice_total} câu)
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-sm">
              <div className="text-xs text-slate-500 font-semibold">Sổ lỗi sai</div>
              <div className="text-2xl font-extrabold text-amber-600 mt-1">
                {summary.unresolved_mistakes_count}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                cần lưu ý · {summary.resolved_mistakes_count} đã sửa
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-sm">
              <div className="text-xs text-slate-500 font-semibold">Bài bố mẹ giao</div>
              <div className="text-2xl font-extrabold text-indigo-600 mt-1">
                {summary.pending_homework_count}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">bài đang chờ con làm</div>
            </div>
          </section>

          {/* Tabs */}
          <nav className="flex flex-wrap gap-2 mb-5" aria-label="Mục Góc Phụ huynh">
            {[
              { id: 'sessions', label: `💬 Lịch sử buổi học (${overview.sessions.length})` },
              { id: 'practice', label: `📝 Kết quả luyện tập (${overview.practice_attempts.length})` },
              { id: 'mistakes', label: `📒 Sổ lỗi sai (${overview.mistakes.length})` },
              { id: 'homework', label: `📌 Giao bài cho con (${summary.pending_homework_count})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`parent-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-2xl text-sm font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-sky-100 hover:bg-sky-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Tab 1: Lịch sử buổi học */}
          {activeTab === 'sessions' && (
            <section className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100 space-y-3">
              <h2 className="text-lg font-bold text-slate-800">Lịch sử buổi học cùng Cô Mây</h2>
              {overview.sessions.length === 0 ? (
                <p className="text-sm text-slate-500">Chưa có buổi học nào được ghi nhận.</p>
              ) : (
                <ul className="space-y-3">
                  {overview.sessions.map((s) => {
                    const isOpen = selectedSessionId === s.id;
                    return (
                      <li key={s.id} className="rounded-2xl border border-sky-100 bg-sky-50/40 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleOpenSession(s.id)}
                          className="w-full text-left p-4 flex flex-wrap items-center justify-between gap-2 hover:bg-sky-50 transition-colors"
                        >
                          <div>
                            <div className="font-bold text-slate-800">
                              {s.topic}{' '}
                              <span
                                className={`ml-1 text-xs px-2 py-0.5 rounded-full font-semibold ${
                                  s.ended
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {s.ended ? 'Đã kết thúc' : 'Đang học'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              {formatDateTime(s.start_time)} • {s.duration_minutes} phút • {s.student_turns} lượt con hỏi
                            </div>
                          </div>
                          <span className="text-xs font-bold text-sky-700">
                            {isOpen ? 'Ẩn hội thoại ▲' : 'Xem hội thoại ▼'}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 border-t border-sky-100 bg-white space-y-2 max-h-96 overflow-y-auto">
                            {detailLoading && (
                              <p className="text-xs text-slate-500 italic">Đang tải nội dung buổi học...</p>
                            )}
                            {!detailLoading && sessionDetail && sessionDetail.messages.length === 0 && (
                              <p className="text-xs text-slate-500">Không có tin nhắn nào.</p>
                            )}
                            {!detailLoading &&
                              sessionDetail?.messages.map((m) => (
                                <div
                                  key={m.id}
                                  className={`p-3 rounded-2xl text-sm whitespace-pre-wrap ${
                                    m.role === 'user'
                                      ? 'bg-sky-50 border border-sky-100 text-slate-800 ml-6'
                                      : 'bg-slate-50 border border-slate-100 text-slate-700 mr-6'
                                  }`}
                                >
                                  <div className="text-[11px] font-bold text-slate-500 mb-1">
                                    {m.role === 'user' ? '🧑‍🎓 Con' : '☁️ Cô Mây'} • {formatDateTime(m.created_at)}
                                  </div>
                                  {m.content}
                                </div>
                              ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* Tab 2: Kết quả luyện tập theo chương */}
          {activeTab === 'practice' && (
            <section className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100 space-y-3">
              <h2 className="text-lg font-bold text-slate-800">Kết quả làm bài tập theo chương</h2>
              {overview.practice_attempts.length === 0 ? (
                <p className="text-sm text-slate-500">Con chưa hoàn thành lượt luyện tập nào trong mục Học bài theo chương.</p>
              ) : (
                <ul className="space-y-2.5">
                  {overview.practice_attempts.map((a) => {
                    const pct = a.total > 0 ? Math.round((a.correct_count * 100) / a.total) : 0;
                    return (
                      <li
                        key={a.id}
                        className="p-3.5 rounded-2xl border border-sky-100 bg-sky-50/40 flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <div className="font-bold text-slate-800">{a.chapter_name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{formatDateTime(a.created_at)}</div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full font-bold text-xs ${
                            pct >= 80
                              ? 'bg-emerald-100 text-emerald-800'
                              : pct >= 50
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          Đúng {a.correct_count}/{a.total} ({pct}%)
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* Tab 3: Sổ lỗi sai */}
          {activeTab === 'mistakes' && (
            <section className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100 space-y-3">
              <h2 className="text-lg font-bold text-slate-800">Toàn bộ Sổ lỗi sai</h2>
              {overview.mistakes.length === 0 ? (
                <p className="text-sm text-slate-500">Chưa có lỗi sai nào được ghi nhận.</p>
              ) : (
                <ul className="space-y-2.5">
                  {overview.mistakes.map((m) => (
                    <li
                      key={m.id}
                      className={`p-3.5 rounded-2xl border text-sm flex flex-wrap items-start justify-between gap-3 ${
                        m.resolved
                          ? 'bg-slate-50 border-slate-200 text-slate-500'
                          : 'bg-amber-50/70 border-amber-200 text-slate-800'
                      }`}
                    >
                      <div className="flex-1 min-w-[200px]">
                        <div className="font-bold text-xs uppercase tracking-wide mb-1">
                          {m.resolved ? '✅ Đã khắc phục • ' : '⚠️ Cần lưu ý • '}
                          {m.chapter_name}
                        </div>
                        <div className={m.resolved ? 'line-through' : ''}>{m.error_description}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleMistake(m.id)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 shrink-0"
                      >
                        {m.resolved ? 'Mở lại' : 'Đánh dấu đã sửa'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Tab 4: Giao bài cho con */}
          {activeTab === 'homework' && (
            <section className="space-y-5">
              <form
                onSubmit={handleCreateHomework}
                onPaste={handleHwPaste}
                className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100 space-y-3"
              >
                <h2 className="text-lg font-bold text-slate-800">📌 Giao bài tập mới cho con</h2>
                <p className="text-xs text-slate-500">
                  Bố mẹ có thể nhập đề bài, chọn ảnh từ máy/điện thoại, hoặc <strong>dán ảnh trực tiếp (Ctrl+V)</strong> vào khung này. Bài giao sẽ hiện ngay trên trang chủ để con bấm làm cùng Cô Mây.
                </p>

                <input
                  type="text"
                  value={hwTitle}
                  onChange={(e) => setHwTitle(e.target.value)}
                  placeholder="Tiêu đề ngắn (tuỳ chọn, vd: Bài tập về nhà thứ 6)"
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-sky-200 text-sm focus:outline-none focus:border-sky-400"
                />

                <textarea
                  rows={3}
                  data-testid="homework-instruction-input"
                  value={hwInstruction}
                  onChange={(e) => setHwInstruction(e.target.value)}
                  placeholder="Nhập hoặc dán nội dung đề bài / lời dặn cho con... (hoặc nhấn Ctrl+V để dán ảnh đề bài)"
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-sky-200 text-sm focus:outline-none focus:border-sky-400"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      ref={hwFileRef}
                      data-testid="homework-file-input"
                      type="file"
                      accept="image/*"
                      onChange={handleHwFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => hwFileRef.current?.click()}
                      className="px-3.5 py-2 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-800 text-xs font-bold"
                    >
                      🖼️ Chọn ảnh đề bài
                    </button>
                    {hwImage && (
                      <button
                        type="button"
                        onClick={() => setHwImage(null)}
                        className="text-xs font-bold text-rose-600 hover:underline"
                      >
                        Xoá ảnh ({hwImage.name})
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    data-testid="homework-submit-button"
                    disabled={hwSubmitting}
                    className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm disabled:opacity-50"
                  >
                    {hwSubmitting ? 'Đang giao bài...' : 'Giao bài cho con'}
                  </button>
                </div>

                {hwPreviewUrl && (
                  <div className="pt-2">
                    <img
                      src={hwPreviewUrl}
                      alt="Xem trước ảnh bài tập"
                      className="max-h-56 rounded-2xl border border-sky-200 object-contain bg-slate-50"
                    />
                  </div>
                )}

                {hwMessage && <p className="text-sm font-semibold text-sky-800">{hwMessage}</p>}
              </form>

              <div className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100 space-y-3">
                <h3 className="text-base font-bold text-slate-800">Danh sách bài đã giao</h3>
                {overview.homeworks.length === 0 ? (
                  <p className="text-sm text-slate-500">Chưa có bài tập nào được giao.</p>
                ) : (
                  <ul className="space-y-3">
                    {overview.homeworks.map((hw) => (
                      <li
                        key={hw.id}
                        className={`p-4 rounded-2xl border text-sm space-y-2 ${
                          hw.completed
                            ? 'bg-slate-50 border-slate-200 text-slate-500'
                            : 'bg-indigo-50/50 border-indigo-200 text-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="font-bold">
                              {hw.completed ? '✅ ' : '📌 '}
                              {hw.title}
                            </div>
                            <div className="text-xs text-slate-500">{formatDateTime(hw.created_at)}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleHomework(hw.id)}
                              className="px-3 py-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                            >
                              {hw.completed ? 'Mở lại' : 'Đánh dấu xong'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteHomework(hw.id)}
                              className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700"
                            >
                              Xoá
                            </button>
                          </div>
                        </div>
                        {hw.instruction && (
                          <p className="whitespace-pre-wrap text-slate-700">{hw.instruction}</p>
                        )}
                        {hw.image_data_url && (
                          <img
                            src={hw.image_data_url}
                            alt={hw.title}
                            className="max-h-56 rounded-xl border border-indigo-100 object-contain bg-white"
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
