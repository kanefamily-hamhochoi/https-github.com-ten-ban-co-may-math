import React from 'react';

export default function ChatBubble({ role, content, imagePreview, imageUrl }) {
  const isModel = role === 'model';
  const displayImage = imagePreview || imageUrl;

  return (
    <div
      data-testid={`chat-bubble-${role}`}
      className={`flex w-full my-2 ${isModel ? 'justify-start' : 'justify-end'}`}
    >
      <div
        className={`max-w-[82%] sm:max-w-[72%] rounded-3xl px-4 py-3 shadow-sm ${
          isModel
            ? 'bg-white text-slate-800 border border-sky-100 rounded-tl-md'
            : 'bg-sky-500 text-white rounded-tr-md'
        }`}
      >
        <div className="text-xs font-semibold mb-1 opacity-75">
          {isModel ? '☁️ Cô Mây' : '🧑‍🎓 Con'}
        </div>
        {displayImage && (
          <div className="mb-2">
            <img
              src={displayImage}
              alt="Ảnh giấy nháp"
              className="rounded-xl max-h-56 object-contain border border-white/40"
            />
          </div>
        )}
        <p className="text-sm sm:text-base whitespace-pre-line leading-relaxed">
          {content}
        </p>
      </div>
    </div>
  );
}
