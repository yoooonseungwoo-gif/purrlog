// 데모 가구 그림 (SVG). 고양이 그림처럼 진한 갈색 테두리 + 단색 면.
const L = '#3B2A22';
const sw = 8;
const s = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g stroke="${L}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

export const SVGS = {
  // 2.15 : 1
  cushion: s(516, 240, `
    <path d="M40 150 Q30 80 110 70 Q258 40 406 70 Q486 80 476 150 Q486 215 406 210 Q258 230 110 210 Q30 215 40 150Z" fill="#F2A7B5"/>
    <path d="M70 120 Q150 95 250 100" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="10"/>
    <path d="M150 150 L170 160 M258 140 L258 160 M360 150 L345 162" stroke-width="6"/>
    <circle cx="160" cy="155" r="6" fill="${L}"/><circle cx="258" cy="150" r="6" fill="${L}"/><circle cx="356" cy="155" r="6" fill="${L}"/>
  `),
  // 1 : 1.74
  plant: s(300, 522, `
    <path d="M150 330 Q140 230 150 150" fill="none"/>
    <path d="M150 300 Q60 280 40 190 Q110 180 150 260Z" fill="#7FB77E"/>
    <path d="M150 270 Q240 250 262 150 Q180 150 150 230Z" fill="#6FA56E"/>
    <path d="M150 200 Q90 150 105 40 Q170 80 160 190Z" fill="#8CC48A"/>
    <path d="M152 180 Q190 110 250 80 Q240 160 160 210Z" fill="#7FB77E"/>
    <path d="M90 330 L210 330 L196 505 L104 505Z" fill="#D9825B"/>
    <rect x="76" y="318" width="148" height="40" rx="10" fill="#E39B76"/>
  `),
  // 3.2 : 1 (바닥에 깔린 러그: 위에서 비스듬히 본 타원)
  rug: s(640, 200, `
    <ellipse cx="320" cy="100" rx="300" ry="86" fill="#C9A27E"/>
    <ellipse cx="320" cy="100" rx="240" ry="62" fill="#E3C4A0" stroke-width="6"/>
    <ellipse cx="320" cy="100" rx="150" ry="36" fill="#C98B6B" stroke-width="6"/>
    <path d="M200 100 h0 M260 100 h0 M380 100 h0 M440 100 h0" stroke-width="14"/>
  `),
  // 1 : 1.04
  picture_frame: s(400, 416, `
    <rect x="20" y="20" width="360" height="376" rx="14" fill="#B98252"/>
    <rect x="60" y="60" width="280" height="296" rx="6" fill="#CFE3F2"/>
    <circle cx="270" cy="120" r="30" fill="#F6C94B" stroke-width="6"/>
    <path d="M60 300 Q140 230 200 280 Q260 240 340 290 L340 356 L60 356Z" fill="#9FCB8E" stroke-width="6"/>
    <path d="M150 250 L140 205 L165 228 L190 205 L182 250 Q166 270 150 250Z" fill="#3B2A22" stroke-width="4"/>
  `),
  // 1 : 2.06
  scratcher: s(260, 536, `
    <rect x="20" y="470" width="220" height="50" rx="12" fill="#B98252"/>
    <rect x="80" y="90" width="100" height="385" fill="#E2C48E"/>
    ${Array.from({ length: 11 }, (_, i) => `<path d="M80 ${120 + i * 33} L180 ${108 + i * 33}" stroke-width="5"/>`).join('')}
    <rect x="40" y="60" width="180" height="40" rx="12" fill="#D8B26E"/>
    <path d="M210 100 L210 190" stroke-width="5" fill="none"/>
    <circle cx="210" cy="208" r="20" fill="#E5677D" stroke-width="6"/>
  `),
  // 1.12 : 1
  cat_cave: s(448, 400, `
    <path d="M40 370 Q30 120 224 70 Q418 120 408 370Z" fill="#A88BC7"/>
    <path d="M120 100 L110 30 L175 78Z" fill="#A88BC7"/>
    <path d="M328 100 L338 30 L273 78Z" fill="#A88BC7"/>
    <path d="M140 370 Q140 220 224 210 Q308 220 308 370Z" fill="#4A3A5C"/>
    <path d="M70 250 Q90 160 150 130" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="12"/>
    <rect x="20" y="360" width="408" height="26" rx="12" fill="#8E72B0"/>
  `),
  // 1 : 1.58, 맨 위 판 윗면 = 높이의 8%
  small_cat_tower: s(340, 537, `
    <rect x="20" y="480" width="300" height="44" rx="12" fill="#8C5A33"/>
    <rect x="130" y="70" width="80" height="420" fill="#E2C48E"/>
    ${Array.from({ length: 12 }, (_, i) => `<path d="M130 ${100 + i * 32} L210 ${90 + i * 32}" stroke-width="5"/>`).join('')}
    <rect x="40" y="43" width="260" height="42" rx="12" fill="#B98252"/>
    <path d="M60 46 Q170 20 280 46" fill="#F2A7B5" stroke-width="6"/>
    <rect x="200" y="270" width="110" height="30" rx="10" fill="#B98252"/>
  `),
  // 1 : 1.99, 맨 위 판 윗면 = 높이의 6%
  big_cat_tower: s(300, 597, `
    <rect x="10" y="540" width="280" height="44" rx="12" fill="#6E4527"/>
    <rect x="50" y="300" width="50" height="250" fill="#E2C48E"/>
    <rect x="200" y="60" width="50" height="490" fill="#E2C48E"/>
    ${Array.from({ length: 7 }, (_, i) => `<path d="M50 ${320 + i * 32} L100 ${312 + i * 32}" stroke-width="5"/>`).join('')}
    ${Array.from({ length: 14 }, (_, i) => `<path d="M200 ${110 + i * 32} L250 ${102 + i * 32}" stroke-width="5"/>`).join('')}
    <rect x="20" y="190" width="170" height="130" rx="14" fill="#8C5A33"/>
    <circle cx="105" cy="262" r="38" fill="#3B2A22" stroke-width="6"/>
    <rect x="130" y="36" width="160" height="40" rx="12" fill="#8C5A33"/>
    <path d="M148 39 Q210 18 272 39" fill="#F2A7B5" stroke-width="6"/>
    <rect x="10" y="420" width="120" height="28" rx="10" fill="#8C5A33"/>
  `),
  // 판 + 받침 (늘여서 그린다)
  wall_shelf: s(500, 150, `
    <rect x="12" y="12" width="476" height="44" rx="10" fill="#C08A5B"/>
    <path d="M90 56 L90 130 L150 56Z" fill="#9C6B45"/>
    <path d="M410 56 L410 130 L350 56Z" fill="#9C6B45"/>
  `),
  // 캣워크: 판 위에 폭신한 깔개
  cat_walk: s(600, 150, `
    <rect x="12" y="26" width="576" height="38" rx="10" fill="#9C6B45"/>
    <path d="M40 30 Q300 4 560 30" fill="#E8D3B0" stroke-width="6"/>
    <path d="M110 64 L110 136 L170 64Z" fill="#7A5234"/>
    <path d="M490 64 L490 136 L430 64Z" fill="#7A5234"/>
  `),
};
