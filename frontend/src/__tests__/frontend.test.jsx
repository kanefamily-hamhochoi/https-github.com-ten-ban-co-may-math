import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import Dashboard from '../pages/Dashboard';
import ChatRoom from '../pages/ChatRoom';
import ParentPage from '../pages/ParentPage';
import CameraPicker from '../components/CameraPicker';
import ChatBubble from '../components/ChatBubble';
import PinGate from '../components/PinGate';
import {
  fetchDashboard,
  fetchHomeworks,
  fetchParentOverview,
  createHomework,
  startChatSession,
  fetchAuthStatus,
  checkPin,
  getStoredPin,
  storePin,
} from '../services/api';

vi.mock('../services/api', () => ({
  fetchDashboard: vi.fn().mockResolvedValue({
    user_id: 1,
    student_name: 'Minh Anh',
    grade: 7,
    chapters_progress: [
      {
        id: 1,
        chapter_name: 'Chương I: Số hữu tỉ',
        semester: 1,
        progress_percent: 40,
        sessions_count: 2,
        sessions_target: 5,
        completed: false,
      },
    ],
    unresolved_mistakes: [
      {
        id: 1,
        user_id: 1,
        chapter_id: 1,
        chapter_name: 'Chương I: Số hữu tỉ',
        error_description: 'Con hay nhầm dấu khi nhân hai số âm.',
        resolved: false,
      },
    ],
  }),
  fetchHomeworks: vi.fn().mockResolvedValue([
    {
      id: 10,
      title: 'Bài tập cuối tuần',
      instruction: 'Làm bài 3 trang 18',
      image_data_url: null,
      completed: false,
      created_at: '2026-11-27T10:00:00Z',
    },
  ]),
  toggleHomeworkComplete: vi.fn().mockResolvedValue({ id: 10, completed: true }),
  fetchParentOverview: vi.fn().mockResolvedValue({
    user_id: 1,
    student_name: 'Minh Anh',
    grade: 7,
    telegram_configured: true,
    summary: {
      total_sessions: 3,
      total_minutes: 45,
      total_practice_attempts: 2,
      practice_correct: 8,
      practice_total: 10,
      unresolved_mistakes_count: 1,
      resolved_mistakes_count: 2,
      pending_homework_count: 1,
    },
    sessions: [
      {
        id: 1,
        topic: 'Hỏi bài tập',
        start_time: '2026-11-27T09:00:00Z',
        end_time: '2026-11-27T09:15:00Z',
        duration_minutes: 15,
        student_turns: 4,
        messages_count: 9,
        ended: true,
      },
    ],
    practice_attempts: [],
    mistakes: [],
    homeworks: [],
  }),
  fetchParentSessionDetail: vi.fn().mockResolvedValue({ id: 1, messages: [] }),
  toggleMistakeResolved: vi.fn().mockResolvedValue({ id: 1, resolved: true }),
  createHomework: vi.fn().mockResolvedValue({
    id: 11,
    title: 'Đề mới',
    instruction: 'Tính 1/2 + 1/3',
    image_data_url: null,
    completed: false,
    created_at: '2026-11-27T11:00:00Z',
  }),
  deleteHomework: vi.fn().mockResolvedValue({ deleted: true, id: 11 }),
  sendTelegramTest: vi.fn().mockResolvedValue({ sent: true, reason: null }),
  startChatSession: vi.fn().mockResolvedValue({
    session_id: 1,
    session_token: 'tok',
    welcome_message: 'Chào con!',
  }),
  sendChatMessage: vi.fn(),
  triggerParentReport: vi.fn(),
  fetchAuthStatus: vi.fn(),
  checkPin: vi.fn(),
  getStoredPin: vi.fn(() => ''),
  storePin: vi.fn(),
}));

describe('PinGate - mã PIN gia đình', () => {
  it('Không yêu cầu PIN thì vào thẳng ứng dụng', async () => {
    fetchAuthStatus.mockResolvedValueOnce({ pin_required: false });
    render(<PinGate><div>Nội dung app</div></PinGate>);
    expect(await screen.findByText('Nội dung app')).toBeInTheDocument();
  });

  it('Yêu cầu PIN: sai thì báo lỗi, đúng thì lưu PIN và mở app', async () => {
    fetchAuthStatus.mockResolvedValueOnce({ pin_required: true });
    checkPin
      .mockRejectedValueOnce({ response: { data: { detail: 'Cần mã PIN gia đình.' } } })
      .mockResolvedValueOnce(true);
    render(<PinGate><div>Nội dung app</div></PinGate>);

    const input = await screen.findByLabelText('Mã PIN gia đình');
    fireEvent.change(input, { target: { value: '0000' } });
    fireEvent.click(screen.getByText('Mở ứng dụng'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cần mã PIN gia đình.');
    expect(screen.queryByText('Nội dung app')).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: '2468' } });
    fireEvent.click(screen.getByText('Mở ứng dụng'));
    expect(await screen.findByText('Nội dung app')).toBeInTheDocument();
    expect(storePin).toHaveBeenCalledWith('2468');
  });

  it('Đã lưu PIN đúng trên máy thì không hỏi lại', async () => {
    fetchAuthStatus.mockResolvedValueOnce({ pin_required: true });
    getStoredPin.mockReturnValueOnce('2468');
    checkPin.mockResolvedValueOnce(true);
    render(<PinGate><div>Nội dung app</div></PinGate>);
    expect(await screen.findByText('Nội dung app')).toBeInTheDocument();
    expect(checkPin).toHaveBeenCalledWith('2468');
  });
});

describe('Gia Sư Toán 7 - Cô Mây Frontend Component Tests', () => {
  it('1. Đảm bảo màn hình Dashboard render đúng 4 nút menu chính và Sổ lỗi sai hôm nay', async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Dashboard studentName="Minh Anh" userId={1} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(fetchDashboard).toHaveBeenCalledWith(1);
    });

    // Kiểm tra lời chào Header
    expect(screen.getByText(/Xin chào Minh Anh, Hôm nay con muốn học gì\?/i)).toBeInTheDocument();

    // Kiểm tra đúng 4 nút Menu
    expect(screen.getByTestId('menu-card-1')).toHaveTextContent('Hỏi bài tập');
    expect(screen.getByTestId('menu-card-2')).toHaveTextContent('Ôn bài');
    expect(screen.getByTestId('menu-card-3')).toHaveTextContent('Kiểm tra nhanh');
    expect(screen.getByTestId('menu-card-4')).toHaveTextContent('Chữa bài');

    // Kiểm tra widget Sổ lỗi sai hôm nay
    expect(screen.getByText(/📒 Sổ lỗi sai hôm nay/i)).toBeInTheDocument();
    expect(screen.getByText(/Con hay nhầm dấu khi nhân hai số âm\./i)).toBeInTheDocument();

    // Tiến độ hiển thị số buổi thật, không phải phần trăm bịa.
    expect(screen.getByTestId('chapter-sessions-1')).toHaveTextContent('2/5 buổi');

    // Nút vào Góc Phụ huynh và mục Bài bố mẹ giao đều hiển thị.
    expect(screen.getByTestId('parent-portal-link')).toHaveTextContent('Phụ huynh');
    expect(await screen.findByTestId('assigned-homework-section')).toHaveTextContent('Bài tập cuối tuần');
  });

  it('2. Đảm bảo component CameraPicker kích hoạt đúng event và bắt được file ảnh giấy nháp', () => {
    const handleSelectImage = vi.fn();
    render(<CameraPicker onSelectImage={handleSelectImage} />);

    const fileInput = screen.getByTestId('camera-file-input');
    const pickerButton = screen.getByTestId('camera-picker-button');

    // Kiểm tra nút bấm kích hoạt click vào input file ẩn
    const inputClickSpy = vi.spyOn(fileInput, 'click');
    fireEvent.click(pickerButton);
    expect(inputClickSpy).toHaveBeenCalledTimes(1);

    // Giả lập người dùng chụp/chọn file ảnh giấy nháp
    const mockDraftFile = new File(['dummy_image_bytes'], 'nhap_so_huu_ti.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(fileInput, {
      target: { files: [mockDraftFile] },
    });

    expect(handleSelectImage).toHaveBeenCalledTimes(1);
    expect(handleSelectImage).toHaveBeenCalledWith(mockDraftFile);
  });

  it('2b. CameraPicker reset input sau khi chọn để chọn lại đúng ảnh đó vẫn hoạt động', () => {
    const handleSelectImage = vi.fn();
    render(<CameraPicker onSelectImage={handleSelectImage} />);
    const fileInput = screen.getByTestId('camera-file-input');
    const file = new File(['x'], 'nhap.png', { type: 'image/png' });

    const valueSetter = vi.fn();
    Object.defineProperty(fileInput, 'value', { set: valueSetter, get: () => '', configurable: true });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(handleSelectImage).toHaveBeenCalledWith(file);
    expect(valueSetter).toHaveBeenCalledWith('');
  });

  it('3. Đảm bảo ChatBubble phân biệt hiển thị tin nhắn Cô Mây và Học sinh', () => {
    render(
      <div>
        <ChatBubble role="model" content="Chào con! Con hãy nêu quy tắc chuyển vế nhé." />
        <ChatBubble role="user" content="Dạ khi chuyển vế một số hạng thì phải đổi dấu số hạng đó ạ!" />
      </div>
    );

    expect(screen.getByTestId('chat-bubble-model')).toHaveTextContent('☁️ Cô Mây');
    expect(screen.getByTestId('chat-bubble-user')).toHaveTextContent('🧑‍🎓 Con');
  });

  it('4. ChatRoom cho phép dán ảnh (Ctrl+V) trực tiếp vào khung chat', async () => {
    render(
      <MemoryRouter initialEntries={['/chat?mode=ask_homework']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ChatRoom />
      </MemoryRouter>
    );

    await waitFor(() => expect(startChatSession).toHaveBeenCalled());
    const input = screen.getByTestId('chat-text-input');
    const pastedImg = new File(['pngbytes'], 'de_bai.png', { type: 'image/png' });

    fireEvent.paste(input, {
      clipboardData: {
        items: [{ kind: 'file', type: 'image/png', getAsFile: () => pastedImg }],
        files: [pastedImg],
      },
    });

    expect(await screen.findByTestId('selected-image-preview')).toHaveTextContent('de_bai.png');
  });

  it('5. ParentPage hiển thị kết quả học tập và cho phép phụ huynh giao bài mới', async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ParentPage userId={1} />
      </MemoryRouter>
    );

    await waitFor(() => expect(fetchParentOverview).toHaveBeenCalledWith(1));
    expect(await screen.findByTestId('parent-total-sessions')).toHaveTextContent('3');
    expect(screen.getByTestId('parent-practice-rate')).toHaveTextContent('80%');

    // Chuyển sang tab Giao bài cho con và giao 1 bài mới
    fireEvent.click(screen.getByTestId('parent-tab-homework'));
    const textarea = await screen.findByTestId('homework-instruction-input');
    fireEvent.change(textarea, { target: { value: 'Tính 1/2 + 1/3' } });
    fireEvent.click(screen.getByTestId('homework-submit-button'));

    await waitFor(() => {
      expect(createHomework).toHaveBeenCalledWith(
        expect.objectContaining({ instruction: 'Tính 1/2 + 1/3', userId: 1 })
      );
    });
  });
});
