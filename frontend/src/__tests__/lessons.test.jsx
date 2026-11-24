import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CHAPTERS } from '../content';
import { parseNumber, isCorrectNumber } from '../utils/answer';
import Figure from '../components/figures/Figure';
import MathText from '../components/MathText';
import LessonPage from '../pages/LessonPage';
import PracticePage, { toPlainText } from '../pages/PracticePage';
import { savePractice } from '../services/api';

vi.mock('../services/api', () => ({
  savePractice: vi.fn().mockResolvedValue({ saved: true }),
}));

describe('Nội dung 10 chương: đáp án được kiểm tra lại bằng phép tính độc lập', () => {
  const allExercises = CHAPTERS.flatMap((c) => c.exercises.map((e) => ({ ...e, chapter: c.id })));

  it('có đủ 10 chương, mỗi chương có phần giải thích, ví dụ và ít nhất 6 bài tập', () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const ch of CHAPTERS) {
      expect(ch.sections.length).toBeGreaterThanOrEqual(2);
      expect(ch.sections.every((s) => s.explain.length > 0)).toBe(true);
      expect(ch.sections.flatMap((s) => s.examples).length).toBeGreaterThanOrEqual(2);
      expect(ch.exercises.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('mã bài tập không trùng và vừa giới hạn của máy chủ', () => {
    const ids = allExercises.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of allExercises) {
      expect(e.id.length).toBeLessThanOrEqual(20);
      expect(e.skill.length).toBeGreaterThan(0);
      expect(e.skill.length).toBeLessThanOrEqual(200);
      expect(e.hint.length).toBeGreaterThan(0);
      expect(e.solution.length).toBeGreaterThan(0);
    }
  });

  it.each(allExercises.filter((e) => e.answer.type === 'number').map((e) => [e.id, e]))(
    'bài %s: đáp án ghi sẵn khớp với phép tính kiểm tra',
    (_id, e) => {
      expect(typeof e.check).toBe('number');
      const value = parseNumber(e.answer.value);
      expect(value).not.toBeNull();
      expect(Math.abs(value - e.check)).toBeLessThan(1e-9);
    },
  );

  it.each(allExercises.filter((e) => e.answer.type === 'choice').map((e) => [e.id, e]))(
    'bài %s: đáp án trắc nghiệm hợp lệ',
    (_id, e) => {
      expect(e.answer.correct).toBeGreaterThanOrEqual(0);
      expect(e.answer.correct).toBeLessThan(e.answer.options.length);
      if (Array.isArray(e.check)) {
        const best = e.check.indexOf(Math.max(...e.check));
        expect(best).toBe(e.answer.correct);
      }
    },
  );

  it('mọi hình minh hoạ trong bài học và bài tập đều vẽ được', () => {
    const figures = CHAPTERS.flatMap((c) => [
      ...c.sections.map((s) => s.figure).filter(Boolean),
      ...c.exercises.map((e) => e.figure).filter(Boolean),
    ]);
    expect(figures.length).toBeGreaterThanOrEqual(15);
    for (const fig of figures) {
      const { container, unmount } = render(<Figure figure={fig} />);
      expect(container.querySelector(`[data-testid="figure-${fig.type}"]`)).not.toBeNull();
      expect(container.innerHTML).not.toContain('NaN');
      unmount();
    }
  });
});

describe('Chấm đáp án con gõ', () => {
  it('chấp nhận phân số, số thập phân dấu phẩy, dấu trừ dài và đơn vị', () => {
    expect(parseNumber('-1/4')).toBe(-0.25);
    expect(parseNumber('−1/4')).toBe(-0.25);
    expect(parseNumber('-0,25')).toBe(-0.25);
    expect(parseNumber(' 60° ')).toBe(60);
    expect(parseNumber('42 nghìn đồng')).toBe(42);
    expect(parseNumber('2/0')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(isCorrectNumber('2/4', '1/2')).toBe(true);
    expect(isCorrectNumber('0,5', '1/2')).toBe(true);
    expect(isCorrectNumber('-5/6', '-5/6')).toBe(true);
    expect(isCorrectNumber('5/6', '-5/6')).toBe(false);
  });
});

describe('Hiển thị bài học', () => {
  it('MathText hiển thị phân số xếp chồng', () => {
    const { container } = render(<MathText>{'x = [[1/2]] + **đậm**'}</MathText>);
    expect(container.textContent).toContain('12');
    expect(container.querySelector('strong').textContent).toBe('đậm');
  });

  it('ví dụ hiện lời giải từng bước khi bấm', () => {
    render(
      <MemoryRouter initialEntries={['/hoc/1']}>
        <Routes><Route path="/hoc/:chapterId" element={<LessonPage />} /></Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('Chương I: Số hữu tỉ')).toBeInTheDocument();
    const card = screen.getAllByTestId('example-card')[0];
    expect(card.querySelectorAll('li').length).toBe(0);
    fireEvent.click(card.querySelector('button'));
    expect(card.querySelectorAll('li').length).toBe(1);
  });
});

describe('Bài tập thực hành', () => {
  beforeEach(() => savePractice.mockClear());

  const renderPractice = () => render(
    <MemoryRouter initialEntries={['/hoc/1/luyen-tap']}>
      <Routes>
        <Route path="/hoc/:chapterId/luyen-tap" element={<PracticePage />} />
        <Route path="/chat" element={<div>CHAT</div>} />
      </Routes>
    </MemoryRouter>,
  );

  it('sai lần 1 hiện gợi ý, sai lần 2 hiện lời giải; làm xong gửi kết quả lên máy chủ', async () => {
    renderPractice();
    const answer = () => screen.getByLabelText('Đáp án:');
    // Câu 1: 1/2 + 1/3 = 5/6 -> trả lời sai hai lần
    fireEvent.change(answer(), { target: { value: '2/5' } });
    fireEvent.click(screen.getByText('Kiểm tra'));
    expect(screen.getByText(/Gợi ý/)).toBeInTheDocument();
    fireEvent.change(answer(), { target: { value: '1/5' } });
    fireEvent.click(screen.getByText('Kiểm tra'));
    expect(screen.getByTestId('practice-solution')).toHaveTextContent('Mình cùng xem lời giải');

    // Các câu còn lại: trả lời đúng
    const chapter = CHAPTERS[0];
    for (let i = 1; i < chapter.exercises.length; i += 1) {
      fireEvent.click(screen.getByText(/Câu tiếp theo/));
      const ex = chapter.exercises[i];
      if (ex.answer.type === 'choice') {
        fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent.startsWith(String.fromCharCode(65 + ex.answer.correct))));
      } else {
        fireEvent.change(answer(), { target: { value: ex.answer.value } });
      }
      fireEvent.click(screen.getByText('Kiểm tra'));
      expect(screen.getByText(/Chính xác/)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByText('Xem kết quả'));

    await waitFor(() => expect(screen.getByTestId('practice-summary')).toBeInTheDocument());
    expect(screen.getByText(`Con làm đúng ${chapter.exercises.length - 1}/${chapter.exercises.length} câu`)).toBeInTheDocument();
    expect(savePractice).toHaveBeenCalledTimes(1);
    const [chapterId, results] = savePractice.mock.calls[0];
    expect(chapterId).toBe(1);
    expect(results[0]).toEqual({ exercise_id: 'c1e1', correct: false, skill: chapter.exercises[0].skill });
    expect(results.filter((r) => r.correct).length).toBe(chapter.exercises.length - 1);
  });

  it('nút "Hỏi Cô Mây" mở khung chat với đề bài', () => {
    expect(toPlainText('Tính: [[1/2]] + **[[1/3]]**')).toBe('Tính: 1/2 + 1/3');
    renderPractice();
    fireEvent.click(screen.getByText('☁️ Hỏi Cô Mây'));
    expect(screen.getByText('CHAT')).toBeInTheDocument();
  });
});
