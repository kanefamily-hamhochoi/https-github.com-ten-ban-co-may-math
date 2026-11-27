import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MenuCard from '../components/MenuCard';
import { fetchDashboard, fetchHomeworks, toggleHomeworkComplete } from '../services/api';

const FOUR_MODES = [
  {
    id: 1,
    title: 'Hỏi bài tập',
    subtitle: 'Gửi đề bài hoặc ảnh chụp bài đang bí để Cô Mây gợi ý từng bước',
    icon: '💡',
    mode: 'ask_homework',
  },
  {
    id: 2,
    title: 'Ôn bài',
    subtitle: 'Tóm tắt trọng tâm lý thuyết Toán 7 Kết nối tri thức',
    icon: '📖',
    mode: 'review',
  },
  {
    id: 3,
    title: 'Kiểm tra nhanh',
    subtitle: 'Thử thách 3-5 câu hỏi ngắn rèn phản xạ nhanh',
    icon: '⚡',
    mode: 'quick_quiz',
  },
  {
    id: 4,
    title: 'Chữa bài',
    subtitle: 'Chụp ảnh giấy nháp để Cô Mây đọc chữ và tìm lỗi sai',
    icon: '📝',
    mode: 'grade_draft',
  },
];

const DEFAULT_CHAPTERS = [
  { id: 1, chapter_name: 'Chương I: Số hữu tỉ', semester: 1, progress_percent: 0 },
  { id: 2, chapter_name: 'Chương II: Số thực', semester: 1, progress_percent: 0 },
  { id: 3, chapter_name: 'Chương III: Góc và đường thẳng song song', semester: 1, progress_percent: 0 },
  { id: 4, chapter_name: 'Chương IV: Tam giác bằng nhau', semester: 1, progress_percent: 0 },
  { id: 5, chapter_name: 'Chương V: Thu thập và biểu diễn dữ liệu', semester: 1, progress_percent: 0 },
  { id: 6, chapter_name: 'Chương VI: Tỉ lệ thức và đại lượng tỉ lệ', semester: 2, progress_percent: 0 },
  { id: 7, chapter_name: 'Chương VII: Biểu thức đại số và đa thức một biến', semester: 2, progress_percent: 0 },
  { id: 8, chapter_name: 'Chương VIII: Làm quen với biến cố và xác suất của biến cố', semester: 2, progress_percent: 0 },
  { id: 9, chapter_name: 'Chương IX: Quan hệ giữa các yếu tố trong một tam giác', semester: 2, progress_percent: 0 },
  { id: 10, chapter_name: 'Chương X: Một số hình khối trong thực tiễn', semester: 2, progress_percent: 0 },
];

export default function Dashboard({ studentName = 'Bảo Ngọc', userId = 1 }) {
  const navigate = useNavigate();
  const [name, setName] = useState(studentName);
  const [chapters, setChapters] = useState(DEFAULT_CHAPTERS);
  const [mistakes, setMistakes] = useState([]);
  const [homeworks, setHomeworks] = useState([]);

  useEffect(() => {
    let mounted = true;
    fetchDashboard(userId)
      .then((data) => {
        if (!mounted || !data) return;
        if (data.student_name) setName(data.student_name);
        if (Array.isArray(data.chapters_progress) && data.chapters_progress.length > 0) {
          setChapters(data.chapters_progress);
        }
        if (Array.isArray(data.unresolved_mistakes)) {
          setMistakes(data.unresolved_mistakes);
        }
      })
      .catch(() => {
        // Giữ dữ liệu mặc định nếu chưa bật server
      });
    fetchHomeworks(false, userId)
      .then((list) => {
        if (mounted && Array.isArray(list)) setHomeworks(list);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [userId]);

  const handleSelectMode = (modeObj) => {
    navigate(`/chat?mode=${modeObj.mode}&title=${encodeURIComponent(modeObj.title)}`);
  };

  const handleStartHomework = (hw) => {
    navigate('/chat?mode=ask_homework', { state: { homework: hw } });
  };

  const handleCompleteHomework = async (hwId) => {
    try {
      await toggleHomeworkComplete(hwId);
      setHomeworks((prev) => prev.filter((h) => h.id !== hwId));
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F8FF] text-slate-800 p-4 sm:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <header className="bg-white rounded-3xl p-6 shadow-sm border border-sky-100 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-3 py-1 rounded-full">
            Toán 7 • Kết nối tri thức
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mt-2">
            Xin chào {name}, Hôm nay con muốn học gì?
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Cô Mây luôn ở đây để đồng hành cùng con qua từng bước giải toán ☁️
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/phu-huynh"
            data-testid="parent-portal-link"
            className="px-4 py-2.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-sm font-bold border border-indigo-200 transition-colors whitespace-nowrap"
          >
            👨‍👩‍👧 Phụ huynh
          </Link>
          <div className="hidden sm:flex w-14 h-14 rounded-2xl bg-sky-100 items-center justify-center text-3xl">
            ☁️
          </div>
        </div>
      </header>

      {/* Bài tập bố mẹ giao (nếu có) */}
      {homeworks.length > 0 && (
        <section
          aria-label="Bài bố mẹ giao"
          data-testid="assigned-homework-section"
          className="mb-6 bg-white rounded-3xl p-5 shadow-sm border-2 border-indigo-200 space-y-3"
        >
          <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
            <span>📌 Bài bố mẹ giao</span>
            <span className="text-xs bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full font-semibold">
              {homeworks.length} bài
            </span>
          </h2>
          <ul className="space-y-3">
            {homeworks.map((hw) => (
              <li
                key={hw.id}
                className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {hw.image_data_url && (
                    <img
                      src={hw.image_data_url}
                      alt={hw.title}
                      className="w-14 h-14 rounded-xl object-cover border border-indigo-200 bg-white shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 text-sm">{hw.title}</div>
                    {hw.instruction && (
                      <div className="text-xs text-slate-600 line-clamp-2 mt-0.5">{hw.instruction}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartHomework(hw)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    Làm cùng Cô Mây →
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompleteHomework(hw.id)}
                    className="px-3 py-2 rounded-xl bg-white border border-indigo-200 hover:bg-emerald-50 text-emerald-700 text-xs font-bold"
                  >
                    ✅ Xong
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Học bài theo chương: giải thích + ví dụ từng bước + bài tập thực hành */}
      <Link
        to="/hoc"
        data-testid="lessons-entry"
        className="mb-6 flex items-center gap-4 p-5 rounded-3xl bg-gradient-to-r from-sky-500 to-sky-400 text-white shadow-sm hover:from-sky-600 hover:to-sky-500 transition-colors"
      >
        <span className="text-4xl" aria-hidden="true">📚</span>
        <span>
          <span className="block text-lg font-extrabold">Học bài theo chương</span>
          <span className="block text-sm text-sky-50">Giải thích dễ hiểu có hình minh hoạ, ví dụ giải từng bước và bài tập thực hành cho 10 chương</span>
        </span>
      </Link>

      {/* 4 Menu Buttons */}
      <section aria-label="Menu chế độ học" className="mb-8">
        <h2 className="text-lg font-bold text-slate-700 mb-3">Chọn chế độ học cùng Cô Mây</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FOUR_MODES.map((item) => (
            <MenuCard
              key={item.id}
              id={item.id}
              title={item.title}
              subtitle={item.subtitle}
              icon={item.icon}
              onClick={() => handleSelectMode(item)}
            />
          ))}
        </div>
      </section>

      {/* Bottom Widgets: Sổ lỗi sai hôm nay & Tiến độ 10 chương */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Widget 1: Sổ lỗi sai hôm nay */}
        <section className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100">
          <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
            <span>📒 Sổ lỗi sai hôm nay</span>
            <span className="text-xs bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full font-semibold">
              {mistakes.length} cần lưu ý
            </span>
          </h2>
          {mistakes.length === 0 ? (
            <p className="text-sm text-slate-500">Tuyệt vời! Hôm nay con chưa có lỗi sai nào chưa khắc phục.</p>
          ) : (
            <ul className="space-y-3">
              {mistakes.map((m) => (
                <li
                  key={m.id}
                  className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/70 text-sm"
                >
                  <div className="font-semibold text-amber-900">{m.chapter_name || `Chương ${m.chapter_id}`}</div>
                  <div className="text-slate-700 mt-1">{m.error_description}</div>
                  <Link to={`/hoc/${m.chapter_id}`} className="inline-block mt-2 text-xs font-bold text-sky-700 hover:underline">
                    📚 Ôn lại chương này →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Widget 2: Tiến độ 10 chương học */}
        <section className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100">
          <h2 className="text-lg font-bold text-slate-800 mb-1">
            📊 Tiến độ 10 chương học (Kết nối tri thức)
          </h2>
          <p className="text-xs text-slate-500 mb-3">
            Số buổi con đã luyện mỗi chương. Đủ {chapters[0]?.sessions_target ?? 5} buổi và không còn lỗi sai là hoàn thành chương.
          </p>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {chapters.map((ch) => (
              <Link key={ch.id} to={`/hoc/${ch.id}`} className="block text-sm rounded-xl -mx-1 px-1 py-0.5 hover:bg-sky-50">
                <div className="flex justify-between gap-2 font-medium text-slate-700 mb-1">
                  <span>{ch.chapter_name}</span>
                  <span className="text-sky-600 font-bold whitespace-nowrap" data-testid={`chapter-sessions-${ch.id}`}>
                    {ch.completed ? '✅ ' : ''}
                    {ch.sessions_count ?? 0}/{ch.sessions_target ?? 5} buổi
                  </span>
                </div>
                <div className="w-full h-2.5 bg-sky-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-500 rounded-full transition-all"
                    style={{ width: `${ch.progress_percent}%` }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
