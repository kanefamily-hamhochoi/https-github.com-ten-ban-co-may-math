import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import MathText from '../components/MathText';
import Figure from '../components/figures/Figure';
import { getChapter } from '../content';
import { isCorrectNumber } from '../utils/answer';
import { savePractice } from '../services/api';

/** Bỏ cú pháp [[a/b]] và **đậm** để gửi đề bài sang khung chat với Cô Mây. */
export function toPlainText(text) {
  return String(text || '')
    .replace(/\[\[([^\]]+?)\/([^\]]+?)\]\]/g, '$1/$2')
    .replace(/\*\*([^*]+)\*\*/g, '$1');
}

const MAX_TRIES = 2;

export default function PracticePage() {
  const { chapterId } = useParams();
  const navigate = useNavigate();
  const chapter = getChapter(chapterId);

  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [input, setInput] = useState('');
  const [choice, setChoice] = useState(null);
  const [status, setStatus] = useState('answering'); // answering | wrong | correct | revealed
  const [results, setResults] = useState([]);
  const [summary, setSummary] = useState(null);

  if (!chapter) {
    return (
      <div className="p-6 text-center">
        <p>Không tìm thấy chương này.</p>
        <Link to="/hoc" className="text-sky-600 font-semibold">← Về danh sách chương</Link>
      </div>
    );
  }

  const exercises = chapter.exercises;
  const ex = exercises[index];
  const finished = summary !== null;

  const askCoMay = (exercise) => {
    const q = `Cô ơi, con chưa hiểu bài này: ${toPlainText(exercise.q)}`;
    navigate(`/chat?mode=ask_homework&q=${encodeURIComponent(q)}`);
  };

  const record = (correct) => {
    setResults((prev) => [...prev, { exercise_id: ex.id, correct, firstTry: correct && tries === 0, skill: ex.skill || '' }]);
  };

  const checkAnswer = (e) => {
    e.preventDefault();
    if (status !== 'answering' && status !== 'wrong') return;
    if (ex.answer.type === 'choice' ? choice === null : !input.trim()) return;
    const correct = ex.answer.type === 'choice'
      ? choice === ex.answer.correct
      : isCorrectNumber(input, ex.answer.value);

    if (correct) {
      setStatus('correct');
      record(true);
    } else if (tries + 1 >= MAX_TRIES) {
      setStatus('revealed');
      record(false);
    } else {
      setTries(tries + 1);
      setStatus('wrong');
    }
  };

  const finish = async (allResults) => {
    const correctCount = allResults.filter((r) => r.correct).length;
    const toReview = [...new Set(allResults.filter((r) => !r.correct).map((r) => r.skill).filter(Boolean))];
    let saved = true;
    try {
      await savePractice(chapter.id, allResults.map(({ exercise_id, correct, skill }) => ({ exercise_id, correct, skill })));
    } catch {
      saved = false;
    }
    setSummary({ correctCount, total: allResults.length, stars: allResults.filter((r) => r.firstTry).length, toReview, saved });
  };

  const goNext = () => {
    if (index + 1 >= exercises.length) {
      finish(results);
      return;
    }
    setIndex(index + 1);
    setTries(0);
    setInput('');
    setChoice(null);
    setStatus('answering');
  };

  const restart = () => {
    setIndex(0); setTries(0); setInput(''); setChoice(null); setStatus('answering'); setResults([]); setSummary(null);
  };

  return (
    <div className="min-h-screen bg-[#F0F8FF] text-slate-800 p-4 sm:p-6 max-w-2xl mx-auto">
      <header className="flex items-center justify-between gap-3 mb-4">
        <Link to={`/hoc/${chapter.id}`} className="px-3 py-1.5 rounded-xl bg-white border border-sky-100 text-sky-700 text-sm font-semibold hover:bg-sky-50">
          ← Xem lại bài học
        </Link>
        {!finished && <span className="text-sm font-bold text-sky-700" data-testid="practice-progress">Câu {index + 1}/{exercises.length}</span>}
      </header>
      <h1 className="text-lg font-extrabold mb-3">✏️ Luyện tập: {chapter.title}</h1>

      {finished ? (
        <section className="bg-white rounded-3xl p-6 shadow-sm border border-sky-100 text-center" data-testid="practice-summary">
          <div className="text-5xl mb-2" aria-hidden="true">{summary.correctCount === summary.total ? '🏆' : summary.correctCount * 2 >= summary.total ? '🌟' : '💪'}</div>
          <p className="text-xl font-extrabold">Con làm đúng {summary.correctCount}/{summary.total} câu</p>
          <p className="text-sm text-slate-500 mt-1">⭐ Đúng ngay lần đầu: {summary.stars} câu</p>
          {summary.toReview.length > 0 ? (
            <div className="text-left mt-4 rounded-2xl bg-amber-50 border border-amber-200 p-4">
              <p className="font-bold text-amber-900 mb-1">📒 Đã ghi vào Sổ lỗi sai để con ôn lại:</p>
              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                {summary.toReview.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
          ) : (
            <p className="mt-4 text-emerald-700 font-semibold">Tuyệt vời! Con đã nắm chắc chương này 🎉</p>
          )}
          {!summary.saved && <p className="mt-3 text-xs text-rose-600">Chưa lưu được kết quả lên máy chủ (mất kết nối). Con vẫn có thể làm lại.</p>}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={restart} className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold">Làm lại</button>
            <Link to={`/hoc/${chapter.id}`} className="px-4 py-2 rounded-2xl bg-white border border-sky-200 text-sky-700 font-semibold">Xem lại bài học</Link>
            <Link to="/" className="px-4 py-2 rounded-2xl bg-white border border-sky-200 text-sky-700 font-semibold">Bảng điều khiển</Link>
          </div>
        </section>
      ) : (
        <form onSubmit={checkAnswer} className="bg-white rounded-3xl p-5 shadow-sm border border-sky-100" data-testid="practice-question">
          <MathText as="p" className="text-base sm:text-lg font-semibold leading-relaxed">{ex.q}</MathText>
          {ex.figure && <Figure figure={ex.figure} />}

          {ex.answer.type === 'choice' ? (
            <div className="mt-3 grid gap-2">
              {ex.answer.options.map((opt, i) => {
                const picked = choice === i;
                const isAnswer = status === 'correct' || status === 'revealed' ? i === ex.answer.correct : false;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={status === 'correct' || status === 'revealed'}
                    onClick={() => setChoice(i)}
                    className={`text-left px-4 py-2.5 rounded-2xl border-2 transition-colors ${
                      isAnswer ? 'border-emerald-400 bg-emerald-50' : picked ? 'border-sky-400 bg-sky-50' : 'border-slate-200 hover:border-sky-200'
                    }`}
                  >
                    <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span>
                    <MathText>{opt}</MathText>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-2">
              <label htmlFor="practice-answer" className="text-sm font-semibold text-slate-600 shrink-0">Đáp án:</label>
              <input
                id="practice-answer"
                name="answer"
                type="text"
                inputMode="text"
                autoComplete="off"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={status === 'correct' || status === 'revealed'}
                placeholder="Ví dụ: -1/4 hoặc 0,5"
                className="flex-1 min-w-0 px-4 py-2.5 rounded-2xl bg-slate-50 border border-sky-200 focus:outline-none focus:border-sky-400"
              />
              {ex.unit && <span className="text-sm text-slate-500 shrink-0">{ex.unit}</span>}
            </div>
          )}

          {status === 'wrong' && (
            <div className="mt-3 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm" role="status">
              <p className="font-bold text-amber-900">Chưa đúng rồi, con thử lại nhé! 💡 Gợi ý:</p>
              <MathText as="p" className="text-slate-700 mt-1">{ex.hint}</MathText>
            </div>
          )}
          {status === 'correct' && (
            <div className="mt-3 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm" role="status">
              <p className="font-bold text-emerald-800">{tries === 0 ? 'Chính xác! ⭐ Con giỏi quá!' : 'Đúng rồi! Con đã tự sửa được 👏'}</p>
            </div>
          )}
          {(status === 'correct' || status === 'revealed') && (
            <div className={`mt-3 rounded-2xl px-4 py-3 text-sm ${status === 'revealed' ? 'bg-rose-50 border border-rose-200' : 'bg-slate-50 border border-slate-200'}`} data-testid="practice-solution">
              {status === 'revealed' && <p className="font-bold text-rose-800 mb-1">Mình cùng xem lời giải nhé:</p>}
              <ol className="space-y-1">
                {ex.solution.map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-bold text-sky-700">B{i + 1}.</span>
                    <MathText>{s}</MathText>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {status === 'correct' || status === 'revealed' ? (
              <button type="button" onClick={goNext} className="px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold">
                {index + 1 >= exercises.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
              </button>
            ) : (
              <button type="submit" className="px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold">Kiểm tra</button>
            )}
            <button type="button" onClick={() => askCoMay(ex)} className="px-4 py-2.5 rounded-2xl bg-white border border-sky-200 text-sky-700 font-semibold">
              ☁️ Hỏi Cô Mây
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
