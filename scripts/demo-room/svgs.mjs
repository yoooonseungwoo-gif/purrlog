// 데모 방 그림 (SVG): 방마다 벽·바닥 1000×2400. 위쪽 1/3(0~800)이 높은 벽, 아래쪽 방은 800~2400.
// 숫자는 src/features/room/room-layout.ts의 방 설정과 맞춘다 (아래쪽 방 기준 y → px = 800 + 1600y).
const W = 1000;
const H = 2400;
const FLOOR = 1925; // by(0.703)
const LINE = '#6B5646';
const px = (y) => 800 + 1600 * y;

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;

/** 창문 (설정 좌표) → 구멍 path와 창틀 */
function windowParts(win, { curtain } = {}) {
  const x = win.x * W, y = px(win.y), w = win.w * W, h = 1600 * win.h;
  const hole = `M${x} ${y}h${w}v${h}h${-w}Z`;
  const frame = `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#FFFFFF" stroke-width="16"/>
    <rect x="${x - 8}" y="${y - 8}" width="${w + 16}" height="${h + 16}" fill="none" stroke="${LINE}" stroke-width="5"/>
    <path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}" stroke="#FFFFFF" stroke-width="12"/>
    <rect x="${x - w * 0.1}" y="${y + h}" width="${w * 1.2}" height="32" rx="6" fill="#FFFFFF" stroke="${LINE}" stroke-width="5"/>
    ${
      curtain
        ? `<path d="M${x - 40} ${y - 30} Q${x - 10} ${y + h * 0.5} ${x - 50} ${y + h + 20} L${x - 90} ${y + h + 20} Q${x - 60} ${y + h * 0.5} ${x - 90} ${y - 30}Z" fill="${curtain}" stroke="${LINE}" stroke-width="5"/>
           <path d="M${x + w + 40} ${y - 30} Q${x + w + 10} ${y + h * 0.5} ${x + w + 50} ${y + h + 20} L${x + w + 90} ${y + h + 20} Q${x + w + 60} ${y + h * 0.5} ${x + w + 90} ${y - 30}Z" fill="${curtain}" stroke="${LINE}" stroke-width="5"/>
           <rect x="${x - 110}" y="${y - 44}" width="${w + 220}" height="16" rx="8" fill="#B98252" stroke="${LINE}" stroke-width="4"/>`
        : ''
    }`;
  return { hole, frame };
}

/** 벽: 창문 자리는 투명 (뒤로 하늘이 보인다), 바닥 부분도 투명 */
function wall({ color, deco, lower, win, curtain }) {
  const { hole, frame } = windowParts(win, { curtain });
  const wallPath = `M0 0H${W}V${FLOOR}H0Z ${hole}`;
  return svg(`
    <defs><clipPath id="w"><path d="${wallPath}" clip-rule="evenodd"/></clipPath></defs>
    <g clip-path="url(#w)">
      <rect width="${W}" height="${FLOOR}" fill="${color}"/>
      ${deco}
      ${lower ?? ''}
    </g>
    <!-- 천장 몰딩 -->
    <rect x="0" y="0" width="${W}" height="46" fill="#FFFFFF" opacity="0.85"/>
    <path d="M0 46H${W}" stroke="${LINE}" stroke-width="5" opacity="0.6"/>
    <!-- 걸레받이 -->
    <rect x="0" y="${FLOOR - 34}" width="${W}" height="34" fill="#FFFFFF"/>
    <path d="M0 ${FLOOR - 34}H${W}" stroke="${LINE}" stroke-width="4" opacity="0.6"/>
    ${frame}
  `);
}

/** 원근 나무 바닥: 판자 줄이 화면 아래로 갈수록 벌어진다 */
function woodFloor({ base, seam, light, plank = 90 }) {
  const k = 1.7; // 아래쪽이 위쪽보다 이만큼 넓다
  const lines = [];
  for (let xt = -600; xt <= 1600; xt += plank) {
    const xb = 500 + (xt - 500) * k;
    lines.push(`<path d="M${xt} ${FLOOR}L${xb} ${H}" stroke="${seam}" stroke-width="4"/>`);
  }
  // 판자 이음매: 줄마다 엇갈리게
  const rows = [0.12, 0.28, 0.47, 0.7, 0.98];
  let j = 0;
  for (let xt = -600; xt < 1600; xt += plank, j++) {
    for (let r = 0; r < rows.length; r++) {
      if ((j + r) % 3) continue;
      const t = rows[r];
      const y = FLOOR + (H - FLOOR) * t;
      const s = 1 + (k - 1) * t;
      const x0 = 500 + (xt - 500) * s, x1 = 500 + (xt + plank - 500) * s;
      lines.push(`<path d="M${x0} ${y}L${x1} ${y}" stroke="${seam}" stroke-width="4"/>`);
    }
  }
  return svg(`
    <rect x="0" y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="${base}"/>
    <path d="M150 ${FLOOR + 140}L850 ${FLOOR + 140}L950 ${H - 40}L50 ${H - 40}Z" fill="${light}" opacity="0.35"/>
    ${lines.join('')}
    <rect x="0" y="${FLOOR}" width="${W}" height="16" fill="#000000" opacity="0.08"/>
  `);
}

/** 원근 체크무늬 타일 바닥 */
function tileFloor({ a, b, seam }) {
  const k = 1.7, n = 6, cell = 125;
  const rowY = (i) => FLOOR + (H - FLOOR) * Math.pow(i / n, 1.25);
  const xAt = (xt, y) => 500 + (xt - 500) * (1 + (k - 1) * ((y - FLOOR) / (H - FLOOR)));
  const quads = [];
  for (let i = 0; i < n; i++) {
    const y0 = rowY(i), y1 = rowY(i + 1);
    for (let c = -6; c < 14; c++) {
      const xt0 = c * cell, xt1 = (c + 1) * cell;
      const fill = (i + c) % 2 === 0 ? a : b;
      quads.push(
        `<path d="M${xAt(xt0, y0)} ${y0}L${xAt(xt1, y0)} ${y0}L${xAt(xt1, y1)} ${y1}L${xAt(xt0, y1)} ${y1}Z" fill="${fill}" stroke="${seam}" stroke-width="3"/>`,
      );
    }
  }
  return svg(`
    <rect x="0" y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="${a}"/>
    ${quads.join('')}
    <rect x="0" y="${FLOOR}" width="${W}" height="16" fill="#000000" opacity="0.08"/>
  `);
}

// ── 방마다 ──

const stars = Array.from({ length: 70 }, (_, i) => {
  const x = (i * 137) % 1000, y = 90 + ((i * 263) % 1780);
  return `<path d="M${x} ${y - 10}L${x + 3} ${y - 3}L${x + 10} ${y}L${x + 3} ${y + 3}L${x} ${y + 10}L${x - 3} ${y + 3}L${x - 10} ${y}L${x - 3} ${y - 3}Z" fill="#D9C6E6"/>`;
}).join('');

const stripes = Array.from({ length: 10 }, (_, i) => `<rect x="${i * 100 + 50}" y="0" width="50" height="${FLOOR}" fill="#EFDFC8" opacity="0.6"/>`).join('');

const tilesBand = (() => {
  const top = 1500, size = 70, out = [];
  for (let y = top; y < FLOOR; y += size) for (let x = 0; x < 1000; x += size)
    out.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#FAFAF5" stroke="#CFDCCB" stroke-width="3"/>`);
  return `<rect x="0" y="${top - 14}" width="1000" height="14" fill="#BFD3B8"/>${out.join('')}`;
})();

const wainscot = `
  <rect x="0" y="1520" width="1000" height="${FLOOR - 1520}" fill="#EAD7BC"/>
  <path d="M0 1520H1000" stroke="${LINE}" stroke-width="4" opacity="0.5"/>
  ${[30, 280, 530, 780].map((x) => `<rect x="${x}" y="1570" width="190" height="290" rx="10" fill="none" stroke="#CDB696" stroke-width="5"/>`).join('')}`;

export const SVGS = {
  room_bedroom_wall: wall({
    color: '#EFE4F0',
    deco: stars,
    win: { x: 0.3, y: 0.297, w: 0.22, h: 0.172 },
    curtain: '#E9B8C8',
  }),
  room_bedroom_floor: woodFloor({ base: '#D6B08A', seam: '#B48A60', light: '#F2D9B8', plank: 80 }),
  room_living_wall: wall({
    color: '#F6E9D7',
    deco: stripes,
    lower: wainscot,
    win: { x: 0.6, y: 0.266, w: 0.3, h: 0.234 },
  }),
  room_living_floor: woodFloor({ base: '#D9B48A', seam: '#B98E62', light: '#F5DDB9', plank: 100 }),
  room_kitchen_wall: wall({
    color: '#E3EEDF',
    deco: '',
    lower: tilesBand,
    win: { x: 0.12, y: 0.281, w: 0.26, h: 0.188 },
  }),
  room_kitchen_floor: tileFloor({ a: '#E8DCC8', b: '#C9B79C', seam: '#A99478' }),
};
