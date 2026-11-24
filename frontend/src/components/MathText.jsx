import React from 'react';

/**
 * Hiển thị chữ có công thức đơn giản: [[a/b]] -> phân số xếp chồng (tử trên, mẫu dưới),
 * **chữ** -> in đậm. Ví dụ: "x = [[1/2]] − [[3/4]]".
 */
const TOKEN = /(\[\[[^\]]+?\/[^\]]+?\]\]|\*\*[^*]+\*\*)/g;

function Fraction({ num, den }) {
  return (
    <span className="inline-flex flex-col items-center align-middle mx-0.5 leading-none text-[0.95em]">
      <span className="px-0.5 pb-[1px]">{num}</span>
      <span className="w-full border-t border-current" />
      <span className="px-0.5 pt-[1px]">{den}</span>
    </span>
  );
}

export function renderMath(text) {
  if (!text) return null;
  return String(text)
    .split(TOKEN)
    .filter((part) => part !== '')
    .map((part, i) => {
      if (part.startsWith('[[') && part.endsWith(']]')) {
        const inner = part.slice(2, -2);
        const slash = inner.indexOf('/');
        return <Fraction key={i} num={inner.slice(0, slash)} den={inner.slice(slash + 1)} />;
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
}

export default function MathText({ children, as: Tag = 'span', className = '' }) {
  return <Tag className={className}>{renderMath(children)}</Tag>;
}
