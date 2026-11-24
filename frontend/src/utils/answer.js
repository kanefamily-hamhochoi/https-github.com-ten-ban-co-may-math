// Đọc và so sánh đáp án số do con gõ: chấp nhận số nguyên, phân số, số thập phân
// (dấu phẩy kiểu Việt Nam hoặc dấu chấm), dấu trừ dài (−), và bỏ qua đơn vị thường gặp.

const UNITS = /(°|độ|cm³|cm²|cm|m³|m²|nghìn đồng|nghìn|đồng|đ|kg|km|%)/gi;

function toNumber(part) {
  if (!/^-?\d+(?:[.,]\d+)?$/.test(part)) return null;
  return Number(part.replace(',', '.'));
}

/** Trả về giá trị số của chuỗi đáp án, hoặc null nếu không đọc được. */
export function parseNumber(input) {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  let s = String(input)
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(UNITS, '')
    .replace(/\s+/g, '');
  if (!s) return null;
  if (s.startsWith('+')) s = s.slice(1);

  const fraction = s.match(/^(-?)\(?(-?[\d.,]+)\)?\/\(?(-?[\d.,]+)\)?$/);
  if (fraction) {
    const num = toNumber(fraction[2]);
    const den = toNumber(fraction[3]);
    if (num === null || den === null || den === 0) return null;
    const value = num / den;
    return fraction[1] === '-' ? -value : value;
  }
  return toNumber(s);
}

/** So sánh đáp án con gõ với đáp án đúng (chuỗi như "-1/4" hoặc số). */
export function isCorrectNumber(input, expected) {
  const a = parseNumber(input);
  const b = parseNumber(expected);
  if (a === null || b === null) return false;
  return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
}
