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

  // ── 사람이 쓰는 가구 ──
  // 1.5 : 1
  bed: s(600, 400, `
    <rect x="20" y="60" width="90" height="320" rx="16" fill="#B98252"/>
    <rect x="80" y="200" width="500" height="120" rx="24" fill="#FFFDF6"/>
    <path d="M220 190 Q400 160 580 200 L580 300 Q400 330 220 300Z" fill="#9DB4D3"/>
    <path d="M260 240 Q400 220 560 245" fill="none" stroke-width="5" opacity="0.5"/>
    <rect x="110" y="160" width="120" height="70" rx="30" fill="#FFFFFF"/>
    <rect x="80" y="310" width="500" height="40" rx="10" fill="#8C5A33"/>
    <rect x="96" y="345" width="26" height="40" rx="6" fill="#6E4527"/>
    <rect x="540" y="345" width="26" height="40" rx="6" fill="#6E4527"/>
  `),
  // 1.8 : 1
  sofa: s(540, 300, `
    <rect x="60" y="40" width="420" height="150" rx="40" fill="#7FA7A0"/>
    <rect x="20" y="120" width="90" height="140" rx="36" fill="#6F968F"/>
    <rect x="430" y="120" width="90" height="140" rx="36" fill="#6F968F"/>
    <rect x="90" y="160" width="360" height="90" rx="24" fill="#8DB5AE"/>
    <path d="M270 165 L270 245" stroke-width="5"/>
    <rect x="300" y="90" width="90" height="70" rx="18" fill="#F6C94B" stroke-width="6"/>
    <rect x="70" y="250" width="22" height="34" rx="6" fill="#6E4527"/>
    <rect x="448" y="250" width="22" height="34" rx="6" fill="#6E4527"/>
  `),
  // 1 : 1, 낮은 장 위의 텔레비전
  tv: s(400, 400, `
    <rect x="40" y="30" width="320" height="210" rx="18" fill="#3B3F4A"/>
    <rect x="62" y="52" width="276" height="166" rx="8" fill="#8FB7D9" stroke-width="5"/>
    <path d="M90 190 Q160 120 220 170 Q270 140 320 180" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="8"/>
    <rect x="180" y="240" width="40" height="40" fill="#3B3F4A"/>
    <rect x="20" y="280" width="360" height="100" rx="12" fill="#B98252"/>
    <path d="M200 280 V380" stroke-width="5"/>
    <circle cx="170" cy="330" r="7" fill="${L}"/><circle cx="230" cy="330" r="7" fill="${L}"/>
  `),
  // 1 : 1.6
  bookshelf: s(300, 480, `
    <rect x="20" y="20" width="260" height="440" rx="12" fill="#B98252"/>
    <rect x="42" y="42" width="216" height="396" fill="#8C5A33" stroke-width="5"/>
    <path d="M42 170 H258 M42 300 H258" stroke-width="8"/>
    <rect x="56" y="80" width="26" height="88" fill="#E5677D" stroke-width="5"/>
    <rect x="86" y="96" width="24" height="72" fill="#F6C94B" stroke-width="5"/>
    <rect x="114" y="74" width="30" height="94" fill="#7FB77E" stroke-width="5"/>
    <rect x="186" y="110" width="60" height="58" rx="8" fill="#9DB4D3" stroke-width="5"/>
    <rect x="60" y="226" width="80" height="72" rx="6" fill="#E8D3B0" stroke-width="5"/>
    <rect x="160" y="210" width="26" height="88" fill="#A88BC7" stroke-width="5"/>
    <rect x="190" y="220" width="26" height="78" fill="#F2A7B5" stroke-width="5"/>
    <rect x="56" y="350" width="24" height="80" fill="#9DB4D3" stroke-width="5"/>
    <rect x="84" y="340" width="28" height="90" fill="#E5677D" stroke-width="5"/>
    <circle cx="200" cy="400" r="30" fill="#7FB77E" stroke-width="5"/>
  `),
  // 1 : 3
  floor_lamp: s(160, 480, `
    <path d="M30 110 L52 20 L108 20 L130 110Z" fill="#F6C94B"/>
    <rect x="74" y="110" width="12" height="330" fill="#8A8F98"/>
    <ellipse cx="80" cy="452" rx="60" ry="18" fill="#6B7079"/>
  `),
  // 1 : 1 (벽에 거는 시계)
  wall_clock: s(300, 300, `
    <circle cx="150" cy="150" r="128" fill="#FFFDF6"/>
    <circle cx="150" cy="150" r="128" fill="none" stroke="#C08A5B" stroke-width="18"/>
    <circle cx="150" cy="150" r="138" fill="none"/>
    ${[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2; return `<path d="M${150 + Math.cos(a) * 95} ${150 + Math.sin(a) * 95} L${150 + Math.cos(a) * 110} ${150 + Math.sin(a) * 110}" stroke-width="8"/>`; }).join('')}
    <path d="M150 150 L150 80 M150 150 L200 170" stroke-width="10"/>
    <circle cx="150" cy="150" r="10" fill="${L}"/>
  `),
  // 3 : 4 (벽에 붙이는 포스터: 생선 그림)
  poster: s(300, 400, `
    <rect x="20" y="20" width="260" height="360" rx="6" fill="#FCEFD8"/>
    <path d="M70 200 Q150 120 220 200 Q150 280 70 200Z" fill="#9DB4D3"/>
    <path d="M220 200 L260 160 L260 240Z" fill="#9DB4D3"/>
    <circle cx="110" cy="190" r="9" fill="${L}"/>
    <path d="M150 170 Q165 200 150 230" fill="none" stroke-width="5"/>
    <rect x="60" y="300" width="180" height="16" rx="8" fill="#E5677D" stroke-width="5"/>
    <circle cx="150" cy="30" r="10" fill="#E5677D" stroke-width="5"/>
  `),
  // 1 : 1.9
  fridge: s(260, 494, `
    <rect x="20" y="20" width="220" height="454" rx="24" fill="#E8EEF2"/>
    <path d="M20 180 H240" stroke-width="7"/>
    <rect x="196" y="70" width="14" height="70" rx="7" fill="#AEB7C1" stroke-width="5"/>
    <rect x="196" y="220" width="14" height="110" rx="7" fill="#AEB7C1" stroke-width="5"/>
    <circle cx="80" cy="80" r="16" fill="#E5677D" stroke-width="5"/>
    <rect x="60" y="230" width="60" height="70" rx="4" fill="#FFFDF6" stroke-width="5"/>
    <path d="M70 250 H110 M70 268 H100" stroke-width="4"/>
  `),
  // 1.4 : 1, 식탁과 의자 둘
  dining_table: s(420, 300, `
    <path d="M60 60 L60 270 M60 150 L110 150 L110 270" fill="none" stroke-width="10"/>
    <rect x="40" y="40" width="40" height="120" rx="12" fill="#C08A5B"/>
    <path d="M360 60 L360 270 M360 150 L310 150 L310 270" fill="none" stroke-width="10"/>
    <rect x="340" y="40" width="40" height="120" rx="12" fill="#C08A5B"/>
    <rect x="90" y="120" width="240" height="30" rx="8" fill="#B98252"/>
    <path d="M90 128 Q210 100 330 128" fill="#FFFDF6" stroke-width="5"/>
    <rect x="120" y="150" width="18" height="130" fill="#9C6B45"/>
    <rect x="282" y="150" width="18" height="130" fill="#9C6B45"/>
    <path d="M190 118 Q210 70 230 118" fill="#F2A7B5" stroke-width="5"/>
  `),
};
