import React, { useRef } from 'react';

export default function CameraPicker({ onSelectImage, disabled = false }) {
  const fileInputRef = useRef(null);

  const handleButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files && event.target.files[0];
    if (file && onSelectImage) {
      onSelectImage(file);
    }
    // Reset để chọn lại đúng ảnh vừa xoá vẫn kích hoạt sự kiện change.
    event.target.value = '';
  };

  return (
    <div className="inline-flex items-center">
      <input
        ref={fileInputRef}
        data-testid="camera-file-input"
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled}
      />
      <button
        type="button"
        data-testid="camera-picker-button"
        onClick={handleButtonClick}
        disabled={disabled}
        title="Chọn hoặc chụp ảnh đề bài / giấy nháp"
        className="flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-800 font-semibold text-sm transition-colors disabled:opacity-50 whitespace-nowrap"
      >
        <span role="img" aria-label="Ảnh">📷</span>
        <span>Gửi ảnh</span>
      </button>
    </div>
  );
}
