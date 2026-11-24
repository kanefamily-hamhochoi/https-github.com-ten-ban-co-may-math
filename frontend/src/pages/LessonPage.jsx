import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import MathText from '../components/MathText';
import Figure from '../components/figures/Figure';
import { CHAPTERS, getChapter } from '../content';

/** Ví dụ có lời giải hiện dần từng bước, để con tự nghĩ trước khi xem bước tiếp theo. */
function ExampleCard({ example, index }) {
  const [shown, setShown] = useState(0);
  const total = example.steps.length;
  const done = shown >= total;
  return (
    <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4" data-testid="example-card">
      <div className="text-xs font-bold uppercase tracking-wide text-amber-700 mb-1">Ví dụ {index + 1}</div>
      <MathText as="p" className="font-semibold text-slate-800 leading-relaxed">{example.problem}</MathText>
      {example.figure && <Figure figure={example.figure} />}
      <ol className="mt-2 space-y-1.5">
        {example.steps.slice(0, shown).map((step, i) => (
          <li key={i} className="flex gap-2 text-sm text-slate-700 leading-relaxed">
            <span className="shrink-0 w-6 h-6 rounded-full bg-sky-500 text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
            <MathText className="pt-0.5">{step}</MathText>
          </li>
        ))}
      </ol>
      {done ? (
        <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-900">
          <span className="font-bold">Đáp số: </span>
          <MathText>{example.answer}</MathText>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setShown(shown + 1)} className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold">
            {shown === 0 ? 'Xem bước 1' : `Xem bước ${shown + 1}`}
          </button>
          <button type="button" onClick={() => setShown(total)} className="px-4 py-2 rounded-2xl bg-white border border-sky-200 text-sky-700 text-sm font-semibold">
            Xem toàn bộ lời giải
          </button>
        </div>
      )}
    </div>
  );
}

export default function LessonPage() {
  const { chapterId } = useParams();
  const chapter = getChapter(chapterId);
  if (!chapter) {
    return (
      <div className="p-6 text-center">
        <p>Không tìm thấy chương này.</p>
        <Link to="/hoc" className="text-sky-600 font-semibold">← Về danh sách chương</Link>
      </div>
    );
  }
  const idx = CHAPTERS.findIndex((c) => c.id === chapter.id);
  const prev = CHAPTERS[idx - 1];
  const next = CHAPTERS[idx + 1];

  return (
    <div className="min-h-screen bg-[#F0F8FF] text-slate-800 p-4 sm:p-6 max-w-3xl mx-auto">
      <header className="flex items-center gap-3 mb-4">
        <Link to="/hoc" className="px-3 py-1.5 rounded-xl bg-white border border-sky-100 text-sky-700 text-sm font-semibold hover:bg-sky-50">
          ← Các chương
        </Link>
      </header>
      <h1 className="text-2xl font-extrabold">
        <span aria-hidden="true">{chapter.icon} </span>
        {chapter.title}
      </h1>
      <p className="text-sm text-slate-600 mt-1 mb-4">{chapter.intro}</p>

      {chapter.sections.map((section) => (
        <section key={section.title} className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100 mb-5">
          <h2 className="text-lg font-bold text-sky-800 mb-2">{section.title}</h2>
          <div className="space-y-2">
            {section.explain.map((p, i) => (
              <MathText key={i} as="p" className="text-sm sm:text-base leading-relaxed text-slate-700">{p}</MathText>
            ))}
          </div>
          {section.figure && <Figure figure={section.figure} />}
          {section.examples.map((ex, i) => <ExampleCard key={i} example={ex} index={i} />)}
        </section>
      ))}

      <div className="bg-white rounded-3xl p-5 shadow-sm border border-amber-200 text-center mb-5">
        <p className="font-semibold text-slate-700">Con đã đọc xong bài rồi! Mình cùng làm bài tập nhé ✏️</p>
        <Link to={`/hoc/${chapter.id}/luyen-tap`} className="inline-block mt-3 px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-bold">
          Làm bài tập thực hành ({chapter.exercises.length} bài)
        </Link>
      </div>

      <nav className="flex justify-between gap-2 text-sm font-semibold">
        {prev ? <Link to={`/hoc/${prev.id}`} className="text-sky-700">← {prev.title.split(':')[0]}</Link> : <span />}
        {next ? <Link to={`/hoc/${next.id}`} className="text-sky-700">{next.title.split(':')[0]} →</Link> : <span />}
      </nav>
    </div>
  );
}
