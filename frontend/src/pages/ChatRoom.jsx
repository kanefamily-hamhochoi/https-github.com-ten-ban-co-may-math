import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import ChatBubble from '../components/ChatBubble';
import CameraPicker from '../components/CameraPicker';
import { useChat } from '../hooks/useChat';
import { toggleHomeworkComplete } from '../services/api';
import { dataUrlToFile, ensureNamedImageFile, extractImageFromClipboard } from '../utils/image';

const MODE_TITLES = {
  ask_homework: 'Hỏi bài tập',
  review: 'Ôn bài',
  quick_quiz: 'Kiểm tra nhanh',
  grade_draft: 'Chữa bài',
};

export default function ChatRoom() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const requestedMode = searchParams.get('mode');
  const mode = MODE_TITLES[requestedMode] ? requestedMode : 'ask_homework';
  const modeTitle = MODE_TITLES[mode];

  const [isDragging, setIsDragging] = useState(false);
  const [activeHomework, setActiveHomework] = useState(() => location.state?.homework || null);
  const [homeworkDone, setHomeworkDone] = useState(false);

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

  // Mở từ mục "Bài bố mẹ giao" trên Dashboard: điền sẵn đề bài và đính kèm ảnh (nếu có).
  useEffect(() => {
    const hw = location.state?.homework;
    if (!hw) return;
    setActiveHomework(hw);
    setHomeworkDone(Boolean(hw.completed));
    if (hw.instruction) {
      setInputText(hw.instruction);
    } else if (hw.title) {
      setInputText(`Cô Mây hướng dẫn con làm bài này nhé: ${hw.title}`);
    }
    if (hw.image_data_url) {
      const file = dataUrlToFile(hw.image_data_url, `bai-tap-${hw.id}`);
      if (file) setSelectedImage(file);
    }
  }, [location.state, setInputText, setSelectedImage]);

  const previewUrl = useMemo(() => {
    if (!selectedImage || typeof URL === 'undefined' || !URL.createObjectURL) return null;
    return URL.createObjectURL(selectedImage);
  }, [selectedImage]);

  useEffect(() => {
    return () => {
      if (previewUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const inputDisabled = loading || sessionEnded;

  const onFormSubmit = (e) => {
    e.preventDefault();
    handleSendMessage();
  };

  const handlePaste = (e) => {
    if (inputDisabled) return;
    const imgFile = extractImageFromClipboard(e.clipboardData);
    if (imgFile) {
      e.preventDefault();
      setSelectedImage(imgFile);
    }
  };

  const handleDragOver = (e) => {
    if (inputDisabled) return;
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (inputDisabled) return;
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    const img = files.find((f) => f.type && f.type.startsWith('image/'));
    if (img) {
      setSelectedImage(ensureNamedImageFile(img));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!inputDisabled) handleSendMessage();
    }
  };

  const handleMarkHomeworkDone = async () => {
    if (!activeHomework || homeworkDone) return;
    try {
      await toggleHomeworkComplete(activeHomework.id);
      setHomeworkDone(true);
    } catch {
      // Giữ nguyên nếu lỗi mạng
    }
  };

  return (
    <div
      className={`flex flex-col h-screen max-w-3xl mx-auto bg-[#F0F8FF] relative ${
        isDragging ? 'ring-4 ring-sky-400 ring-inset' : ''
      }`}
      onPaste={handlePaste}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-20 bg-sky-500/15 backdrop-blur-[1px] flex items-center justify-center">
          <div className="bg-white px-6 py-4 rounded-3xl shadow-lg border-2 border-dashed border-sky-400 text-sky-800 font-bold text-base">
            📥 Thả ảnh đề bài hoặc giấy nháp vào đây
          </div>
        </div>
      )}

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

      {/* Assigned Homework Banner */}
      {activeHomework && (
        <div className="mx-4 mt-3 px-4 py-2.5 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="text-indigo-900">
            <span className="font-bold">📌 Bài bố mẹ giao: </span>
            <span>{activeHomework.title}</span>
          </div>
          <button
            type="button"
            onClick={handleMarkHomeworkDone}
            disabled={homeworkDone}
            className={`px-3 py-1 rounded-xl font-bold whitespace-nowrap transition-colors ${
              homeworkDone
                ? 'bg-emerald-100 text-emerald-800 cursor-default'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {homeworkDone ? '✅ Đã làm xong' : 'Đánh dấu xong'}
          </button>
        </div>
      )}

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

      {/* Selected / Pasted Image Preview */}
      {selectedImage && (
        <div
          data-testid="selected-image-preview"
          className="px-4 py-2 bg-sky-50 border-t border-sky-100 flex items-center justify-between gap-3 text-xs text-sky-800"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Xem trước ảnh đính kèm"
                className="w-12 h-12 rounded-xl object-cover border border-sky-200 bg-white shrink-0"
              />
            )}
            <span className="truncate">
              📎 Đã đính kèm ảnh: <strong>{selectedImage.name}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedImage(null)}
            className="text-rose-600 font-bold hover:underline shrink-0"
          >
            Xoá ảnh
          </button>
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={onFormSubmit}
        className="p-3 bg-white border-t border-sky-100 flex items-end gap-2"
      >
        <CameraPicker onSelectImage={setSelectedImage} disabled={inputDisabled} />
        <textarea
          rows={1}
          name="message"
          data-testid="chat-text-input"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          disabled={sessionEnded}
          placeholder={
            sessionEnded
              ? 'Buổi học đã kết thúc'
              : 'Nhập đề bài, dán chữ hoặc dán ảnh (Ctrl+V) cho Cô Mây...'
          }
          className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-50 border border-sky-200 text-sm focus:outline-none focus:border-sky-400 disabled:opacity-60 resize-none max-h-32 overflow-y-auto"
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
