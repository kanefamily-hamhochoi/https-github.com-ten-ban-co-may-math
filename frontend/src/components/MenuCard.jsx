import React from 'react';

export default function MenuCard({ id, title, subtitle, icon, onClick }) {
  return (
    <button
      type="button"
      data-testid={`menu-card-${id}`}
      onClick={onClick}
      className="flex flex-col items-start justify-between p-5 bg-white rounded-3xl shadow-sm border-2 border-sky-100 hover:border-sky-300 hover:bg-sky-50/40 active:scale-[0.99] transition-all text-left w-full"
    >
      <div className="flex items-center justify-between w-full mb-3">
        <span className="text-3xl" role="img" aria-label={title}>
          {icon}
        </span>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-sky-100 text-sky-700">
          Chế độ {id}
        </span>
      </div>
      <div>
        <h3 className="text-lg font-bold text-slate-800">{title}</h3>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
    </button>
  );
}
