import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ChatBubble from '../components/ChatBubble';
import CameraPicker from '../components/CameraPicker';
import { useChat } from '../hooks/useChat';

const MODE_TITLES = {
  ask_homework: 'Hỏi bài tập',
  review: 'Ôn bài',
  quick_quiz: 'Kiểm tra nhanh',
  grade_draft: 'Chữa bài',
};

export default function ChatRoom() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedMode = searchParams.get('mode');
  const mode = MODE_TITLES[requestedMode] ? requestedMode : 'ask_homework';
  const modeTitle = MODE_TITLES[mode];

  const {
    messages,
    inputText,
    setInputText,
    selectedImage,
    setSelectedImage,
    loading,
    reportResult,
    sessionEnded,
    initSession,
    handleSendMessage,
    endSessionAndReport,
  } = useChat(1);

  useEffect(() => {
    initSession(mode);
  }, [initSession, mode]);

  // Mở từ nút "Hỏi Cô Mây" ở bài tập: điền sẵn đề bài để con chỉ cần bấm Gửi.
  const prefill = searchParams.get('q');
  useEffect(() => {
    if (prefill) setInputText(prefill);
  }, [prefill, setInputText]);

  const onFormSubmit = (e) => {
    e.preventDefault();
    handleSendMessage();
  };

  const inputDisabled = loading || sessionEnded;

  return (
    <div className="flex flex-col h-screen max-w-3xl mx-auto bg-[#F0F8FF]">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-3 bg-white border-b border-sky-100 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 text-sm font-semibold hover:bg-sky-100"
          >
            ← Bảng điều khiển
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-800">
              ☁️ Cô Mây • {modeTitle}
            </h1>
            <p className="text-xs text-slate-500">Gia sư Socratic Toán 7</p>
          </div>
        </div>

        <button
          type="button"
          data-testid="end-session-button"
          onClick={endSessionAndReport}
          disabled={inputDisabled}
          className="px-3.5 py-2 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
        >
          Kết thúc buổi học
        </button>
      </header>

      {/* Report banner: chỉ báo "đã gửi" khi server xác nhận Telegram gửi thành công */}
      {reportResult && (
        <div
          data-testid="report-banner"
          className={`m-4 p-4 rounded-2xl border text-sm whitespace-pre-line ${
            reportResult.telegram_sent
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="font-bold mb-1">
            {reportResult.telegram_sent
              ? '✅ Đã gửi báo cáo buổi học cho Phụ huynh qua Telegram:'
              : '📋 Buổi học đã kết thúc. Báo cáo chưa gửi được cho Phụ huynh, con nhờ bố mẹ xem trực tiếp nhé:'}
          </div>
          {reportResult.report_text}
        </div>
      )}

      {/* Messages Window */}
      <main className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((msg) => (
          <ChatBubble
            key={msg.id}
            role={msg.role}
            content={msg.content}
            imagePreview={msg.imagePreview}
            imageUrl={msg.image_url}
          />
        ))}
        {loading && (
          <div className="text-xs text-sky-600 italic px-2">
            Cô Mây đang xem bài của con...
          </div>
        )}
      </main>

      {/* Selected Draft Image Preview */}
      {selectedImage && (
        <div className="px-4 py-2 bg-sky-50 border-t border-sky-100 flex items-center justify-between text-xs text-sky-800">
          <span>📎 Đã đính kèm ảnh nháp: <strong>{selectedImage.name}</strong></span>
          <button
            type="button"
            onClick={() => setSelectedImage(null)}
            className="text-rose-600 font-bold hover:underline"
          >
            Xoá ảnh
          </button>
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={onFormSubmit}
        className="p-3 bg-white border-t border-sky-100 flex items-center gap-2"
      >
        <CameraPicker onSelectImage={setSelectedImage} disabled={inputDisabled} />
        <input
          type="text"
          name="message"
          data-testid="chat-text-input"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={sessionEnded}
          placeholder={sessionEnded ? 'Buổi học đã kết thúc' : 'Nhập câu trả lời hoặc câu hỏi cho Cô Mây...'}
          className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-50 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 disabled:opacity-60"
        />
        <button
          type="submit"
          data-testid="chat-send-button"
          disabled={inputDisabled}
          className="px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm transition-colors disabled:opacity-50"
        >
          Gửi
        </button>
      </form>
    </div>
  );
}
