import React from 'react';
import { Link } from 'react-router-dom';
import { CHAPTERS } from '../content';

export default function LessonList() {
  return (
    <div className="min-h-screen bg-[#F0F8FF] text-slate-800 p-4 sm:p-6 max-w-4xl mx-auto">
      <header className="flex items-center gap-3 mb-5">
        <Link to="/" className="px-3 py-1.5 rounded-xl bg-white border border-sky-100 text-sky-700 text-sm font-semibold hover:bg-sky-50">
          ← Bảng điều khiển
        </Link>
        <h1 className="text-xl sm:text-2xl font-extrabold">📚 Học bài theo chương</h1>
      </header>
      <p className="text-sm text-slate-600 mb-4">
        Con chọn một chương để đọc phần giải thích có hình minh hoạ và ví dụ giải từng bước, rồi làm bài tập thực hành nhé.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {CHAPTERS.map((ch) => (
          <article key={ch.id} className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100 flex flex-col" data-testid={`chapter-card-${ch.id}`}>
            <div className="flex items-start gap-3">
              <span className="text-3xl leading-none" aria-hidden="true">{ch.icon}</span>
              <div>
                <h2 className="font-bold text-slate-800">{ch.title}</h2>
                <p className="text-sm text-slate-500 mt-1">{ch.intro}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/hoc/${ch.id}`} className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold">
                Học bài
              </Link>
              <Link to={`/hoc/${ch.id}/luyen-tap`} className="px-4 py-2 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-sm font-bold">
                Luyện tập ({ch.exercises.length} bài)
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
