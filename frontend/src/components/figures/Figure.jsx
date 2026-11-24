import React from 'react';
import { parseNumber } from '../../utils/answer';

// Hình minh hoạ vẽ bằng SVG (sắc nét trên mọi màn hình). Góc đo theo kiểu toán học:
// 0° hướng sang phải, tăng ngược chiều kim đồng hồ.

const INK = '#334155';
const SKY = '#0ea5e9';
const AMBER = '#f59e0b';
const ROSE = '#f43f5e';
const GREEN = '#10b981';
const PALETTE = [SKY, AMBER, GREEN, ROSE, '#8b5cf6', '#64748b'];

const rad = (d) => (d * Math.PI) / 180;
const polar = (cx, cy, r, a) => [cx + r * Math.cos(rad(a)), cy - r * Math.sin(rad(a))];

function arcPath(cx, cy, r, a1, a2) {
  const [x1, y1] = polar(cx, cy, r, a1);
  const [x2, y2] = polar(cx, cy, r, a2);
  const sweep = (((a2 - a1) % 360) + 360) % 360;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 0 ${x2} ${y2}`;
}

function Svg({ viewBox, label, children }) {
  return (
    <svg viewBox={viewBox} role="img" aria-label={label} className="w-full h-auto max-w-md mx-auto" fontFamily="inherit">
      {children}
    </svg>
  );
}

function Label({ x, y, children, color = INK, size = 13, anchor = 'middle', weight = 600 }) {
  return (
    <text x={x} y={y} fill={color} fontSize={size} fontWeight={weight} textAnchor={anchor} dominantBaseline="middle">
      {children}
    </text>
  );
}

// ---------- Trục số ----------
function NumberLine({ min = -2, max = 2, den = 1, points = [], caption }) {
  const W = 360, pad = 26, y = 48;
  const x = (v) => pad + ((v - min) / (max - min)) * (W - 2 * pad);
  const ticks = [];
  for (let k = Math.round(min * den); k <= Math.round(max * den); k += 1) {
    const v = k / den;
    const isInt = k % den === 0;
    ticks.push(
      <g key={k}>
        <line x1={x(v)} x2={x(v)} y1={y - (isInt ? 7 : 4)} y2={y + (isInt ? 7 : 4)} stroke={INK} strokeWidth={isInt ? 1.6 : 1} />
        {isInt && <Label x={x(v)} y={y + 20} size={12} weight={500}>{v < 0 ? `−${-v}` : v}</Label>}
      </g>,
    );
  }
  return (
    <Svg viewBox={`0 0 ${W} 80`} label={caption || 'Trục số'}>
      <line x1={pad - 14} x2={W - pad + 14} y1={y} y2={y} stroke={INK} strokeWidth="1.6" />
      <path d={`M ${W - pad + 14} ${y} l -8 -5 v 10 z`} fill={INK} />
      {ticks}
      {points.map((p, i) => {
        const v = typeof p.value === 'number' ? p.value : parseNumber(p.value);
        const color = p.color || PALETTE[(i + 3) % PALETTE.length];
        return (
          <g key={i}>
            <circle cx={x(v)} cy={y} r="5" fill={color} />
            <Label x={x(v)} y={y - 18} color={color}>{p.label}</Label>
          </g>
        );
      })}
    </Svg>
  );
}

// ---------- Góc ----------
function Angles({ variant = 'keBu', angle = 50, values = [], names = {}, caption }) {
  // cy đủ thấp và tia xiên đủ ngắn để chữ ở đầu tia (z, y) không bị cắt khỏi khung hình.
  const cx = 180, cy = 150, R = 140, SLANT = 118;
  const ray = (a, len = SLANT) => polar(cx, cy, len, a);
  const arcs = [];
  const lines = [];
  const rayLabels = [];
  if (variant === 'keBu') {
    lines.push([[cx - R, cy], [cx + R, cy]], [[cx, cy], ray(angle)]);
    arcs.push([0, angle, SKY, values[0]], [angle, 180, AMBER, values[1]]);
    rayLabels.push([[cx + R, cy + 16], names.y || 'y'], [[cx - R, cy + 16], names.x || 'x'], [ray(angle, SLANT + 14), names.z || 'z']);
  } else if (variant === 'doiDinh') {
    lines.push([ray(180, R), ray(0, R)], [ray(180 + angle, 90), ray(angle, 110)]);
    arcs.push([0, angle, SKY, values[0]], [180, 180 + angle, SKY, values[1]], [angle, 180, AMBER, values[2]], [180 + angle, 360, AMBER, values[3]]);
    rayLabels.push([[cx + R, cy + 16], names.x || 'x'], [[cx - R, cy + 16], names.x2 || "x'"], [ray(angle, 124), names.y || 'y'], [ray(180 + angle, 100), names.y2 || "y'"]);
  } else {
    // phanGiac: Oz là tia phân giác của góc xOy
    lines.push([[cx - 60, cy], [cx + R, cy]], [[cx, cy], ray(angle)]);
    arcs.push([0, angle / 2, SKY, values[0]], [angle / 2, angle, GREEN, values[1]]);
    rayLabels.push([[cx + R, cy + 16], names.x || 'x'], [ray(angle, SLANT + 14), names.y || 'y'], [ray(angle / 2, SLANT + 14), names.z || 'z']);
  }
  return (
    <Svg viewBox="0 0 360 200" label={caption || 'Hình minh hoạ góc'}>
      {arcs.map(([a1, a2, color, text], i) => (
        <g key={i}>
          <path d={`${arcPath(cx, cy, 30, a1, a2)}`} stroke={color} strokeWidth="3" fill="none" />
          {text && <Label x={polar(cx, cy, 52, (a1 + a2) / 2)[0]} y={polar(cx, cy, 52, (a1 + a2) / 2)[1]} color={color}>{text}</Label>}
        </g>
      ))}
      {lines.map(([[x1, y1], [x2, y2]], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="2" />
      ))}
      {variant === 'phanGiac' && (
        <line x1={cx} y1={cy} x2={ray(angle / 2)[0]} y2={ray(angle / 2)[1]} stroke={GREEN} strokeWidth="2" strokeDasharray="6 4" />
      )}
      <circle cx={cx} cy={cy} r="3" fill={INK} />
      <Label x={cx - 4} y={cy + 16}>{names.O || 'O'}</Label>
      {rayLabels.map(([[x, y], t], i) => <Label key={i} x={x} y={y}>{t}</Label>)}
    </Svg>
  );
}

// ---------- Hai đường thẳng song song bị cắt bởi một đường thẳng ----------
// Góc tại A và B được đánh số 1 (trên phải), 2 (trên trái), 3 (dưới trái), 4 (dưới phải).
function ParallelLines({ highlight = [], values = {}, caption }) {
  const A = [143.75, 50];
  const B = [211.25, 140];
  const quadrant = { 1: [0, 126.87], 2: [126.87, 180], 3: [180, 306.87], 4: [306.87, 360] };
  const colors = [SKY, AMBER, GREEN, ROSE];
  const point = (name) => (name[0] === 'A' ? A : B);
  return (
    <Svg viewBox="0 0 360 195" label={caption || 'Hai đường thẳng song song a, b bị cắt bởi đường thẳng c'}>
      {highlight.map((name, i) => {
        const [px, py] = point(name);
        const [a1, a2] = quadrant[name[1]];
        const [sx, sy] = polar(px, py, 22, a1);
        const arc = arcPath(px, py, 22, a1, a2).replace(/^M\s+\S+\s+\S+\s+/, '');
        return <path key={name} d={`M ${px} ${py} L ${sx} ${sy} ${arc} Z`} fill={colors[i % 4]} fillOpacity="0.35" />;
      })}
      <line x1="20" y1="50" x2="330" y2="50" stroke={INK} strokeWidth="2" />
      <line x1="20" y1="140" x2="330" y2="140" stroke={INK} strokeWidth="2" />
      <line x1="110" y1="5" x2="245" y2="185" stroke={SKY} strokeWidth="2" />
      <Label x="340" y="50">a</Label>
      <Label x="340" y="140">b</Label>
      <Label x="255" y="185" color={SKY}>c</Label>
      {[['A', A], ['B', B]].map(([n, [px, py]]) => (
        <g key={n}>
          <circle cx={px} cy={py} r="3" fill={INK} />
          {[1, 2, 3, 4].map((q) => {
            const mid = (quadrant[q][0] + quadrant[q][1]) / 2;
            const [lx, ly] = polar(px, py, 24, mid);
            return (
              <Label key={q} x={lx} y={ly} size={12} color={highlight.includes(`${n}${q}`) ? ROSE : '#64748b'}>
                {q}
              </Label>
            );
          })}
          <Label x={px - 50} y={py + (n === 'A' ? -12 : 14)} weight={700}>{n}</Label>
        </g>
      ))}
      {Object.entries(values).map(([name, text]) => {
        const [px, py] = point(name);
        const mid = (quadrant[name[1]][0] + quadrant[name[1]][1]) / 2;
        const [lx, ly] = polar(px, py, 46, mid);
        return <Label key={name} x={lx} y={ly} color={ROSE}>{text}</Label>;
      })}
    </Svg>
  );
}

// ---------- Tam giác ----------
const SHAPES = {
  scalene: [[150, 22], [30, 170], [290, 170]],
  isosceles: [[160, 20], [60, 170], [260, 170]],
  right: [[40, 28], [40, 170], [280, 170]],
  equilateral: [[160, 20], [73, 170], [247, 170]],
};

function TriangleShape({ shape = 'scalene', labels = ['A', 'B', 'C'], angles = {}, sides = {}, ticks = {}, right = null, medians = false, dx = 0, fs = 13 }) {
  const P = SHAPES[shape].map(([x, y]) => [x + dx, y]);
  const G = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
  const mid = (i, j) => [(P[i][0] + P[j][0]) / 2, (P[i][1] + P[j][1]) / 2];
  const unit = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const elems = [];

  Object.entries(sides).forEach(([key, text]) => {
    const [i, j] = key.split('').map(Number);
    const m = mid(i, j);
    const [ux, uy] = unit([m[0] - G[0], m[1] - G[1]]);
    elems.push(<Label key={`s${key}`} x={m[0] + ux * 16} y={m[1] + uy * 16} color={SKY}>{text}</Label>);
  });
  Object.entries(ticks).forEach(([key, n]) => {
    const [i, j] = key.split('').map(Number);
    const m = mid(i, j);
    const [tx, ty] = unit([P[j][0] - P[i][0], P[j][1] - P[i][1]]);
    for (let k = 0; k < n; k += 1) {
      const off = (k - (n - 1) / 2) * 6;
      const cx = m[0] + tx * off, cy = m[1] + ty * off;
      elems.push(<line key={`t${key}${k}`} x1={cx - ty * 6} y1={cy + tx * 6} x2={cx + ty * 6} y2={cy - tx * 6} stroke={ROSE} strokeWidth="2" />);
    }
  });
  Object.entries(angles).forEach(([idx, text]) => {
    const v = P[Number(idx)];
    elems.push(<Label key={`a${idx}`} x={v[0] + (G[0] - v[0]) * 0.3} y={v[1] + (G[1] - v[1]) * 0.3} color={AMBER}>{text}</Label>);
  });
  if (right !== null) {
    const v = P[right];
    const others = [0, 1, 2].filter((k) => k !== right);
    const [ax, ay] = unit([P[others[0]][0] - v[0], P[others[0]][1] - v[1]]);
    const [bx, by] = unit([P[others[1]][0] - v[0], P[others[1]][1] - v[1]]);
    const s = 12;
    elems.push(
      <path key="right" d={`M ${v[0] + ax * s} ${v[1] + ay * s} L ${v[0] + (ax + bx) * s} ${v[1] + (ay + by) * s} L ${v[0] + bx * s} ${v[1] + by * s}`} fill="none" stroke={INK} strokeWidth="1.5" />,
    );
  }
  if (medians) {
    [[0, 1, 2], [1, 0, 2], [2, 0, 1]].forEach(([v, i, j]) => {
      const m = mid(i, j);
      elems.push(<line key={`m${v}`} x1={P[v][0]} y1={P[v][1]} x2={m[0]} y2={m[1]} stroke={GREEN} strokeWidth="1.8" strokeDasharray="5 4" />);
    });
    const M = mid(1, 2);
    elems.push(<Label key="M" x={M[0]} y={M[1] + 14} color={GREEN}>M</Label>);
    elems.push(<circle key="G" cx={G[0]} cy={G[1]} r="4" fill={ROSE} />);
    elems.push(<Label key="Gl" x={G[0] + 13} y={G[1] - 4} color={ROSE}>G</Label>);
  }
  return (
    <g>
      <polygon points={P.map((p) => p.join(',')).join(' ')} fill="#e0f2fe" fillOpacity="0.5" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {elems}
      {P.map((v, i) => {
        const [ux, uy] = unit([v[0] - G[0], v[1] - G[1]]);
        return <Label key={`v${i}`} x={v[0] + ux * (fs + 2)} y={v[1] + uy * (fs + 2)} size={fs} weight={700}>{labels[i]}</Label>;
      })}
    </g>
  );
}

function Triangle({ caption, ...props }) {
  return <Svg viewBox="0 0 320 195" label={caption || 'Hình tam giác'}><TriangleShape {...props} /></Svg>;
}

function TrianglePair({ left, right, caption }) {
  return (
    <svg viewBox="-22 -28 720 236" role="img" aria-label={caption || 'Hai tam giác'} className="w-full h-auto max-w-xl mx-auto">
      {/* Hình rộng gấp đôi nên bị thu nhỏ trên điện thoại: dùng chữ to hơn cho dễ đọc. */}
      <TriangleShape fs={24} {...left} />
      <TriangleShape fs={24} {...right} dx={370} />
    </svg>
  );
}

// ---------- Biểu đồ ----------
function PieChart({ data = [], caption }) {
  const cx = 105, cy = 100, r = 82;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  let start = 90;
  return (
    <Svg viewBox="0 0 360 200" label={caption || 'Biểu đồ hình quạt tròn'}>
      {data.map((d, i) => {
        const sweep = (d.value / total) * 360;
        const end = start - sweep;
        const [x1, y1] = polar(cx, cy, r, start);
        const [x2, y2] = polar(cx, cy, r, end);
        const [lx, ly] = polar(cx, cy, r * 0.62, start - sweep / 2);
        const color = d.color || PALETTE[i % PALETTE.length];
        const path = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x2} ${y2} Z`;
        start = end;
        return (
          <g key={i}>
            <path d={path} fill={color} stroke="#fff" strokeWidth="2" />
            {d.value >= 6 && <Label x={lx} y={ly} color="#fff" size={12}>{`${d.value}%`}</Label>}
            <rect x="210" y={22 + i * 26} width="14" height="14" rx="3" fill={color} />
            <Label x="231" y={29 + i * 26} anchor="start" size={12} weight={500}>{`${d.label} (${d.value}%)`}</Label>
          </g>
        );
      })}
    </Svg>
  );
}

function LineChart({ points = [], yMin = 0, yMax = 10, unit = '', caption }) {
  const x0 = 44, x1 = 340, yTop = 20, yBot = 160;
  const X = (i) => x0 + (points.length === 1 ? 0 : (i * (x1 - x0)) / (points.length - 1));
  const Y = (v) => yBot - ((v - yMin) / (yMax - yMin)) * (yBot - yTop);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(yMin + f * (yMax - yMin)));
  return (
    <Svg viewBox="0 0 360 195" label={caption || 'Biểu đồ đoạn thẳng'}>
      {grid.map((g) => (
        <g key={g}>
          <line x1={x0} x2={x1} y1={Y(g)} y2={Y(g)} stroke="#e2e8f0" />
          <Label x={x0 - 8} y={Y(g)} anchor="end" size={11} weight={500} color="#64748b">{g}</Label>
        </g>
      ))}
      <line x1={x0} x2={x0} y1={yTop - 6} y2={yBot} stroke={INK} />
      <line x1={x0} x2={x1 + 6} y1={yBot} y2={yBot} stroke={INK} />
      {unit && <Label x={x0} y={8} size={11} color="#64748b">{unit}</Label>}
      <polyline points={points.map((p, i) => `${X(i)},${Y(p.y)}`).join(' ')} fill="none" stroke={SKY} strokeWidth="2.5" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={X(i)} cy={Y(p.y)} r="4.5" fill={SKY} />
          <Label x={X(i)} y={Y(p.y) - 13} size={12} color={SKY}>{p.y}</Label>
          <Label x={X(i)} y={yBot + 16} size={12} weight={500}>{p.x}</Label>
        </g>
      ))}
    </Svg>
  );
}

// ---------- Hình khối ----------
function Solid({ variant = 'hop', labels = {}, caption }) {
  const solid = (pts) => pts.map((p) => p.join(',')).join(' ');
  const edge = (a, b, dashed = false) => ({ a, b, dashed });
  const drawEdges = (edges) => edges.map(({ a, b, dashed }, i) => (
    <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth="2" strokeDasharray={dashed ? '6 5' : undefined} />
  ));
  if (variant === 'langTruTamGiac') {
    // Mặt đáy tam giác vuông ở phía trước (F1 là góc vuông), các cạnh bên kéo ra phía sau.
    const F1 = [44, 165], F2 = [154, 165], F3 = [44, 82];
    const back = ([x, y]) => [x + 136, y - 54];
    const [B1, B2, B3] = [back(F1), back(F2), back(F3)];
    return (
      <Svg viewBox="0 0 320 200" label={caption || 'Hình lăng trụ đứng tam giác'}>
        <polygon points={solid([F3, F2, B2, B3])} fill="#bae6fd" fillOpacity="0.55" />
        <polygon points={solid([F1, F2, F3])} fill="#e0f2fe" />
        {drawEdges([
          edge(F1, F2), edge(F2, F3), edge(F3, F1), edge(F2, B2), edge(F3, B3), edge(B2, B3),
          edge(F1, B1, true), edge(B1, B2, true), edge(B1, B3, true),
        ])}
        <path d={`M ${F1[0] + 11} ${F1[1]} V ${F1[1] - 11} H ${F1[0]}`} fill="none" stroke={INK} strokeWidth="1.5" />
        {labels.h && <Label x={(F2[0] + B2[0]) / 2 + 16} y={(F2[1] + B2[1]) / 2 + 14} color={ROSE}>{labels.h}</Label>}
        {labels.a && <Label x={(F1[0] + F2[0]) / 2} y={F1[1] + 14} color={SKY}>{labels.a}</Label>}
        {labels.b && <Label x={F1[0] - 8} y={(F1[1] + F3[1]) / 2} anchor="end" color={SKY}>{labels.b}</Label>}
      </Svg>
    );
  }
  const cube = variant === 'lapPhuong';
  const w = cube ? 120 : 180, h = cube ? 120 : 100;
  const d = cube ? [50, -36] : [60, -40];
  const ox = cube ? 70 : 40, oy = 185 - h - 10;
  const F = [[ox, oy], [ox + w, oy], [ox + w, oy + h], [ox, oy + h]];
  const Bk = F.map(([x, y]) => [x + d[0], y + d[1]]);
  return (
    <Svg viewBox="0 0 320 200" label={caption || (cube ? 'Hình lập phương' : 'Hình hộp chữ nhật')}>
      <polygon points={solid([F[0], Bk[0], Bk[1], F[1]])} fill="#e0f2fe" />
      <polygon points={solid([F[1], Bk[1], Bk[2], F[2]])} fill="#bae6fd" fillOpacity="0.6" />
      <polygon points={solid(F)} fill="#f0f9ff" fillOpacity="0.6" />
      {drawEdges([
        edge(F[0], F[1]), edge(F[1], F[2]), edge(F[2], F[3]), edge(F[3], F[0]),
        edge(F[0], Bk[0]), edge(F[1], Bk[1]), edge(F[2], Bk[2]), edge(Bk[0], Bk[1]), edge(Bk[1], Bk[2]),
        edge(F[3], Bk[3], true), edge(Bk[3], Bk[0], true), edge(Bk[3], Bk[2], true),
      ])}
      {labels.a && <Label x={(F[2][0] + F[3][0]) / 2} y={F[3][1] + 13} color={SKY}>{labels.a}</Label>}
      {labels.b && <Label x={(F[2][0] + Bk[2][0]) / 2 + 18} y={(F[2][1] + Bk[2][1]) / 2 + 6} color={SKY}>{labels.b}</Label>}
      {labels.c && <Label x={F[0][0] - 10} y={(F[0][1] + F[3][1]) / 2} anchor="end" color={ROSE}>{labels.c}</Label>}
    </Svg>
  );
}

// ---------- Xúc xắc ----------
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };

function Dice({ highlight = [], caption }) {
  return (
    <Svg viewBox="0 0 360 70" label={caption || 'Sáu mặt của con xúc xắc'}>
      {[1, 2, 3, 4, 5, 6].map((n, i) => {
        const x = 8 + i * 58;
        const on = highlight.includes(n);
        return (
          <g key={n}>
            <rect x={x} y="8" width="50" height="50" rx="9" fill={on ? '#fef3c7' : '#fff'} stroke={on ? AMBER : INK} strokeWidth={on ? 3 : 1.6} />
            {PIPS[n].map(([c, r], k) => <circle key={k} cx={x + 12 + c * 13} cy={20 + r * 13} r="4.2" fill={on ? '#b45309' : INK} />)}
          </g>
        );
      })}
    </Svg>
  );
}

// ---------- Bảng ----------
function Table({ headers = [], rows = [], caption }) {
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto text-sm border-collapse" aria-label={caption}>
        <thead>
          <tr>{headers.map((h, i) => <th key={i} className="border border-sky-200 bg-sky-50 px-3 py-1.5 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j} className="border border-sky-200 px-3 py-1.5 text-center">{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const FIGURES = {
  numberLine: NumberLine,
  angles: Angles,
  parallel: ParallelLines,
  triangle: Triangle,
  trianglePair: TrianglePair,
  pie: PieChart,
  line: LineChart,
  solid: Solid,
  dice: Dice,
  table: Table,
};

export default function Figure({ figure }) {
  if (!figure) return null;
  const Component = FIGURES[figure.type];
  if (!Component) return null;
  return (
    <figure className="my-3 rounded-2xl bg-white border border-sky-100 p-3" data-testid={`figure-${figure.type}`}>
      <Component {...figure} />
      {figure.caption && <figcaption className="text-xs text-slate-500 text-center mt-1">{figure.caption}</figcaption>}
    </figure>
  );
}
