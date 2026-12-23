// 그림: 활동 아이콘, 동물 캐릭터, 표정, 동그란 생활계획표
const CATS = {
  study:{n:'문제집 풀기',c:'#2f7de1',g:'learn',p:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'},
  hw:{n:'숙제하기',c:'#4b5fd6',g:'learn',p:'M6 3h12v18H6zM9 8h6M9 14l2 2 4-4'},
  read:{n:'독서',c:'#8a5a2b',g:'learn',p:'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14'},
  eng:{n:'영어',c:'#0a8fa3',g:'learn',p:'M4 4h16v12h-8l-4 4v-4H4zM9.5 13l2.5-6 2.5 6M10.3 11h3.4'},
  music:{n:'악기',c:'#a63fc4',g:'learn',p:'M9 18V5l10-2v13M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z'},
  art:{n:'그리기',c:'#e0568b',g:'learn',p:'M12 3a9 9 0 100 18c2 0 2-1.5 1.5-2.5-.6-1.4.3-2.5 1.7-2.5H18a3 3 0 003-3c0-5.5-4-10-9-10zM8 9v.1M12 7v.1M16 9v.1M7 13v.1'},
  academy:{n:'학원',c:'#56657a',g:'learn',p:'M6 10a6 6 0 0112 0v11H6zM9 4V3h6v1M9 14h6v4H9z'},
  sport:{n:'운동',c:'#e8590c',g:'move',p:'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12'},
  out:{n:'나들이',c:'#2f8f3e',g:'move',p:'M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5'},
  tidy:{n:'방 정리',c:'#7a8f1c',g:'move',p:'M3 6v14M3 16h18v4M3 13h12a6 6 0 016 3M6 13v-3h5v3'},
  chore:{n:'집안일',c:'#b7791f',g:'move',p:'M4 11l8-7 8 7v9H4zM10 20v-6h4v6'},
  meal:{n:'밥 먹기',c:'#d9831f',g:'life',p:'M4 3v5a3 3 0 006 0V3M7 3v18M18 21V3c-2 2-3.5 5-3.5 9H18'},
  wash:{n:'씻기·준비',c:'#1b9bd1',g:'life',p:'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z'},
  play:{n:'놀이',c:'#e2a400',g:'fun',p:'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM8 14c1 2.5 7 2.5 8 0M9 9v.5M15 9v.5'},
  media:{n:'게임·영상',c:'#d63b3b',g:'fun',p:'M7 7h10a4 4 0 014 4v3a4 4 0 01-7 2h-4a4 4 0 01-7-2v-3a4 4 0 014-4zM8 10v4M6 12h4M15 11v.1M18 13v.1'},
  rest:{n:'쉬기',c:'#5b9a8b',g:'fun',p:'M5 9h11v6a4 4 0 01-4 4H9a4 4 0 01-4-4zM16 11h2a2 2 0 010 4h-2M8 3v3M12 3v3'},
  etc:{n:'다른 일',c:'#77706a',g:'life',p:'M12 3l2.7 5.8 6.3.7-4.7 4.2 1.3 6.3-5.6-3.2L6.4 20l1.3-6.3L3 9.5l6.3-.7z'}
};
const UI = {
  book:'M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12M9 8h6', heart:'M12 20S4 15 4 9a4 4 0 018-1.5a4 4 0 018 1.5c0 6-8 11-8 11z',
  lock:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', check:'M5 13l4.5 4.5L19 7', cam:'M4 8h4l1.5-3h5L16 8h4v11H4zM15.5 13a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0z',
  left:'M15 5l-7 7 7 7', right:'M9 5l7 7-7 7', x:'M6 6l12 12M18 6L6 18', plus:'M12 5v14M5 12h14', minus:'M5 12h14',
  day:'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM12 6v6l4 3', flag:'M6 21V4h12l-3 4 3 4H6', gift:'M4 10h16v11H4zM3 7h18v3H3zM12 7v14M12 7c-5 0-5-4-3-4s3 4 3 4 1-4 3-4 2 4-3 4',
  inbox:'M4 13l3-9h10l3 9v7H4zM4 13h5l1 3h4l1-3h5', kids:'M12 8a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0zM2.5 20c0-7 12-7 12 0M16 5a3.3 3.3 0 010 6.5M18 14c2.5.7 3.5 3 3.5 6',
  set:'M4 7h10M18 7h2M4 17h2M10 17h10M18 7a2 2 0 11-4 0 2 2 0 014 0zM10 17a2 2 0 11-4 0 2 2 0 014 0z', copy:'M8 8h12v12H8zM16 8V4H4v12h4'
};
const svgPath = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const icon = n => svgPath(UI[n]);
const cat = k => CATS[k] || CATS.etc;
const catTile = k => `<span class="tile" style="--c:${cat(k).c}">${svgPath(cat(k).p)}</span>`;

const EYES = '<circle cx="38" cy="54" r="4.5" fill="#2b2430"/><circle cx="62" cy="54" r="4.5" fill="#2b2430"/><circle cx="39.5" cy="52.5" r="1.5" fill="#fff"/><circle cx="63.5" cy="52.5" r="1.5" fill="#fff"/><ellipse cx="29" cy="65" rx="6" ry="4" fill="#ff9d9d" opacity=".75"/><ellipse cx="71" cy="65" rx="6" ry="4" fill="#ff9d9d" opacity=".75"/>';
const MOUTH = '<path d="M50 63v3m0 0c-1 5-8 5-9 1m9-1c1 5 8 5 9 1" fill="none" stroke="#2b2430" stroke-width="2.5" stroke-linecap="round"/>';
const ANIMALS = {
  rabbit:['토끼','<ellipse cx="35" cy="22" rx="10" ry="22" fill="#fff"/><ellipse cx="65" cy="22" rx="10" ry="22" fill="#fff"/><ellipse cx="35" cy="22" rx="4.5" ry="15" fill="#ffb9c6"/><ellipse cx="65" cy="22" rx="4.5" ry="15" fill="#ffb9c6"/><ellipse cx="50" cy="60" rx="36" ry="32" fill="#fff"/><path d="M18 74a36 32 0 0064 0 40 26 0 01-64 0z" fill="#e6e3ee"/>'+EYES+'<ellipse cx="50" cy="61" rx="4" ry="3" fill="#ff8fa3"/>'+MOUTH],
  cat:['고양이','<path d="M17 46L20 12l24 16zM83 46L80 12 56 28z" fill="#ffc14d"/><path d="M24 34l1-12 10 8zM76 34l-1-12-10 8z" fill="#ff9d9d"/><ellipse cx="50" cy="58" rx="37" ry="33" fill="#ffc14d"/><path d="M50 25v12M41 27l2 9M59 27l-2 9" stroke="#e08c1a" stroke-width="5" stroke-linecap="round"/><path d="M17 72a37 33 0 0066 0 42 26 0 01-66 0z" fill="#f0a62e"/>'+EYES+'<ellipse cx="50" cy="61" rx="4" ry="3" fill="#c4553f"/>'+MOUTH],
  bear:['곰','<circle cx="22" cy="28" r="14" fill="#a9744a"/><circle cx="78" cy="28" r="14" fill="#a9744a"/><circle cx="22" cy="28" r="7" fill="#e3b58c"/><circle cx="78" cy="28" r="7" fill="#e3b58c"/><ellipse cx="50" cy="57" rx="38" ry="34" fill="#a9744a"/><ellipse cx="50" cy="68" rx="17" ry="13" fill="#f0d3b4"/>'+EYES+'<ellipse cx="50" cy="61" rx="5" ry="3.5" fill="#4a2c1a"/>'+MOUTH],
  penguin:['펭귄','<ellipse cx="50" cy="52" rx="39" ry="41" fill="#33415c"/><path d="M50 36c-8-11-29-6-28 17 1 20 15 33 28 33s27-13 28-33c1-23-20-28-28-17z" fill="#fff"/>'+EYES+'<path d="M42 61h16l-8 9z" fill="#ffa726"/>']
};
const animal = (k, cls = '') => `<svg class="animal ${cls}" viewBox="0 0 100 100" aria-hidden="true">${(ANIMALS[k] || ANIMALS.rabbit)[1]}</svg>`;
const MOODS = { great:['최고','M30 56c6 20 34 20 40 0z'], good:['좋아','M32 60c6 11 30 11 36 0'], soso:['그냥','M35 65h30'], tired:['힘들어','M34 70c6-9 26-9 32 0'] };
const mood = k => `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#ffd43b"/><circle cx="36" cy="42" r="5" fill="#2b2430"/><circle cx="64" cy="42" r="5" fill="#2b2430"/><path d="${(MOODS[k] || MOODS.good)[1]}" fill="${k === 'great' ? '#2b2430' : 'none'}" stroke="#2b2430" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// 24시간 원그래프. 위쪽이 밤 12시, 아래쪽이 낮 12시. 완료한 칸은 진하게 칠해짐.
function clock(items, kid, o = {}) {
  const C = 160, pt = (m, r) => { const a = m / 720 * Math.PI; return [(C + r * Math.sin(a)).toFixed(1), (C - r * Math.cos(a)).toFixed(1)]; };
  const wedge = (s, e, r1 = 124, r0 = 46) => { const big = e - s > 720 ? 1 : 0; return `M${pt(s, r0)}L${pt(s, r1)}A${r1} ${r1} 0 ${big} 1 ${pt(e, r1)}L${pt(e, r0)}A${r0} ${r0} 0 ${big} 0 ${pt(s, r0)}Z`; };
  let s = `<svg class="clock" viewBox="0 0 320 320" role="img" aria-label="하루 생활계획표"><circle cx="160" cy="160" r="152" fill="#fff"/><circle cx="160" cy="160" r="124" fill="#f3f0ea"/>`;
  for (let h = 0; h < 24; h++) {
    const big = h % 3 === 0, [x1, y1] = pt(h * 60, 124), [x2, y2] = pt(h * 60, big ? 130 : 128);
    s += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#8a8378" stroke-width="1.5"/>`;
    if (big) { const [x, y] = pt(h * 60, 140); s += `<text x="${x}" y="${y}" class="hr">${h === 0 ? '밤 12' : h === 12 ? '낮 12' : h > 12 ? h - 12 : h}</text>`; }
  }
  const wake = kid.wake, bed = kid.bed, end = wake + 1440, night = bed < wake ? bed + 1440 : bed;
  s += `<path d="${wedge(night, end)}" fill="#2a3a63"/>`;
  const [mx, my] = pt((night + end) / 2, 88);
  s += `<path transform="translate(${mx} ${my})" d="M4 -13a13 13 0 108 20A11 11 0 014 -13z" fill="#ffe08a"/>`;
  for (const it of items) {
    const c = cat(it.cat), full = o.paint ? it.done : true, mid = it.start + it.len / 2, [x, y] = pt(mid, it.len >= 80 ? 92 : 100);
    s += `<g ${o.act ? `data-a="${o.act}" data-v="${it.id}"` : ''} class="wedge"><path d="${wedge(it.start, it.start + it.len)}" fill="${c.c}" fill-opacity="${full ? 1 : .24}" stroke="#fff" stroke-width="2.5"/>`;
    if (it.len >= 30) { const z = it.len >= 80 ? 24 : it.len >= 50 ? 19 : 12; s += `<svg x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}" viewBox="0 0 24 24"><path d="${c.p}" fill="none" stroke="${full ? '#fff' : c.c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
    s += '</g>';
  }
  if (o.now != null) { const [x, y] = pt(o.now, 126), [a, b] = pt(o.now, 46); s += `<path d="M${a} ${b}L${x} ${y}" stroke="#1d1a26" stroke-width="3.5" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="6" fill="#1d1a26"/>`; }
  s += `<circle cx="160" cy="160" r="44" fill="#fff"/><text x="160" y="${o.sub ? 154 : 160}" class="big">${esc(o.mid || '')}</text>${o.sub ? `<text x="160" y="178" class="sub">${esc(o.sub)}</text>` : ''}</svg>`;
  return s;
}

// 첫 화면 인물: 얼굴과 몸 모두 그림. 아이 순서(k1, k2)와 짝을 이룸
const SKIN = { k1: '#fbdcc6', k2: '#fbdabd' }, SHADE = { k1: '#eab79c', k2: '#eab48d' };
const limb = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const neck = k => `<path d="M83 186h34v22q0 12 12 14v8H71v-8q12-2 12-14z" fill="${SKIN[k]}"/><path d="M83 186h34v16q-17 13-34 0z" fill="${SHADE[k]}"/>`;
const gem = (x, y, c, r = 4) => `<path d="M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}z" fill="${c}"/>`;
const tiara = (y, c) => `<g transform="translate(100 ${y})"><path d="M-36 9Q0-7 36 9L33-9 20-3 14-19 6-7 0-27-6-7-14-19-20-3-33-9z" fill="#ffe066" stroke="#c98a00" stroke-width="2.5" stroke-linejoin="round"/>${gem(0, -9, c, 5)}<circle cx="-18" cy="0" r="2.6" fill="#fff"/><circle cx="18" cy="0" r="2.6" fill="#fff"/><circle cy="-28" r="3.5" fill="#fff" stroke="#c98a00" stroke-width="1.5"/></g>`;
// 공주 드레스: 치마(기본 c, 어두운 면 d, 앞자락 panel)와 상의. 춤출 때 따로 움직이도록 나눔
const skirt = (c, d, panel) => `<path d="M82 250C64 272 42 296 28 322q8 11 18 2 9 12 18 3 9 11 18 3 9 10 18 1 9 9 18-1 9 8 18-3 9 9 18-3 10 9 18-2C158 296 136 272 118 250z" fill="${c}"/>
  <path d="M118 252c18 20 40 44 54 70q-8 11-18 2-9 12-18 3-4-40-24-75z" fill="${d}"/>
  <path d="M91 254C78 278 70 302 66 326q8 11 16 4 9 10 18 1 9 9 18-1 8 7 16-4-4-24-25-72z" fill="${panel}"/>
  <path d="M91 254C78 278 70 302 66 326M109 254c13 24 21 48 25 72" fill="none" stroke="#ffd43b" stroke-width="3" stroke-linecap="round"/>`;
const bodice = (c, d) => `<path d="M76 217q24 19 48 0l7 6-11 32q-20 8-40 0L69 223z" fill="${c}"/><path d="M124 217l7 6-11 32q-5 2-10 3 6-18 3-35 6-2 11-6z" fill="${d}"/>
  <path d="M76 217q24 19 48 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M80 254q20 8 40 0" fill="none" stroke="#ffd43b" stroke-width="6" stroke-linecap="round"/>`;
const shoes = c => `<path class="footL" d="M72 334q2-12 14-12 9 0 9 12z" fill="${c}"/><path class="footR" d="M105 334q0-12 9-12 12 0 14 12z" fill="${c}"/>`;
const puff = (x, c, l) => `<circle cx="${x}" cy="229" r="14" fill="${c}"/><path d="M${x - 8} 224q4-6 10-5" fill="none" stroke="${l}" stroke-width="4" stroke-linecap="round"/>`;
const bow = (x, y, c) => `<path d="M${x} ${y}l-12-7v14zM${x} ${y}l12-7v14z" fill="${c}"/><circle cx="${x}" cy="${y}" r="4" fill="#ffd43b"/>`;
// 캐릭터 얼굴. 눈은 style.css의 blink로 깜빡임
const eye = (x, iris) => `<ellipse cx="${x}" cy="134" rx="11.5" ry="14.5" fill="#2b1d1a"/><ellipse cx="${x}" cy="139" rx="8" ry="8" fill="${iris}"/><circle cx="${x + 4}" cy="128" r="4.6" fill="#fff"/><circle cx="${x - 4}" cy="140" r="2.2" fill="#fff"/>`;
const lash = (x, d) => `<path d="M${x - 13 * d} 124q${11 * d}-12 ${25 * d}-1" fill="none" stroke="#2b1d1a" stroke-width="4" stroke-linecap="round"/>`;
const blush = c => `<ellipse cx="53" cy="157" rx="11" ry="7" fill="${c}"/><ellipse cx="147" cy="157" rx="11" ry="7" fill="${c}"/>`;
const HAIR = '#2a2024', SHINE = '#5a464b';
const FACE = {
  // 가운데 가르마를 탄 긴 생머리
  k1: `<path d="M100 60C140 60 160 92 160 128c0 38-26 66-60 66s-60-28-60-66c0-36 20-68 60-68z" fill="#fbdcc6"/>
    ${blush('#f7a8a3')}<g class="eyes">${eye(75, '#7a4a35')}${eye(125, '#7a4a35')}${lash(75, -1)}${lash(125, 1)}</g>
    <path d="M65 108q9-6 19-3M135 108q-9-6-19-3" fill="none" stroke="#4a373a" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M97 151q3 2 6 0" fill="none" stroke="#dd9f86" stroke-width="3" stroke-linecap="round"/><path d="M87 165q13 13 26 0" fill="none" stroke="#b8433f" stroke-width="4" stroke-linecap="round"/>
    <path d="M101 24C52 20 24 58 24 112c0 38 3 66 7 88 8 6 17 5 23 0-9-32-13-62-6-88C70 104 92 84 101 56c9 28 31 48 51 56 7 26 3 56-6 88 6 5 15 6 23 0 4-22 7-50 7-88C176 58 150 20 101 24z" fill="${HAIR}"/>
    <path d="M44 88c5-19 17-33 34-40M156 88c-4-15-11-26-22-34" fill="none" stroke="${SHINE}" stroke-width="6" stroke-linecap="round"/>`,
  // 뒤로 깔끔하게 묶은 머리와 드러난 귀
  k2: `<circle cx="37" cy="134" r="15" fill="#f8d3b4"/><circle cx="163" cy="134" r="15" fill="#f8d3b4"/><path d="M33 128q9 4 5 13M167 128q-9 4-5 13" fill="none" stroke="#dfa27f" stroke-width="3" stroke-linecap="round"/>
    <path d="M100 46C144 46 161 88 161 130c0 38-27 64-61 64s-61-26-61-64C39 88 56 46 100 46z" fill="#fbdabd"/>
    ${blush('#f9a58f')}<g class="eyes">${eye(75, '#6b3f2a')}${eye(125, '#6b3f2a')}${lash(75, -1)}${lash(125, 1)}</g>
    <path d="M64 109q10-7 20-2M136 109q-10-7-20-2" fill="none" stroke="#4a373a" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M97 151q3 2 6 0" fill="none" stroke="#dd9a78" stroke-width="3" stroke-linecap="round"/><path d="M84 162h32q-2 19-16 19t-16-19z" fill="#a8322f" stroke="#a8322f" stroke-width="3" stroke-linejoin="round"/><path d="M91 175q9-7 18 0-4 5-9 5t-9-5z" fill="#ff8f8a"/>
    <path d="M100 24C54 24 32 62 35 124c6-2 9-8 10-16 6-24 26-40 55-42 29 2 49 18 55 42 1 8 4 14 10 16 3-62-19-100-65-100z" fill="${HAIR}"/>
    <path d="M56 76c8-15 19-24 34-28M144 76c-5-10-11-17-20-22" fill="none" stroke="${SHINE}" stroke-width="6" stroke-linecap="round"/>`
};
const FIGS = {
  // 분홍 드레스와 별 요술봉
  k1: { hair: `<path d="M30 110C24 160 26 206 34 236q12 9 26 4h80q14 5 26-4c8-30 10-76 4-126z" fill="${HAIR}"/><path d="M46 200q0 18 4 32M154 200q0 18-4 32" stroke="${SHINE}" stroke-width="4" stroke-linecap="round" fill="none"/>`, shoes: shoes('#b93a6e'), neck: neck('k1'), bodice: bodice('#e0568b', '#b93a6e') + bow(100, 254, '#fff'),
    skirt: skirt('#e0568b', '#b93a6e', '#ffd9e6') + gem(100, 278, '#e0568b') + gem(92, 300, '#e0568b') + gem(110, 304, '#e0568b'),
    armL: limb('M64 236L46 262', SKIN.k1, 12),
    armR: limb('M136 236L160 250', SKIN.k1, 12) + '<path d="M156 270L170 226" stroke="#c98a00" stroke-width="5" stroke-linecap="round"/><path transform="translate(173 214)" d="M0-17l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff" stroke="#c98a00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="161" cy="252" r="7" fill="' + SKIN.k1 + '"/>',
    puffs: puff(64, '#e0568b', '#ffc2d8') + puff(136, '#e0568b', '#ffc2d8'), tiara: tiara(25, '#e0568b') },
  // 하늘색 드레스
  k2: { hair: `<path d="M140 70C184 58 204 96 192 140c-5 20-14 30-24 34 5-22 2-46-10-62z" fill="${HAIR}"/><path d="M176 92c9 12 11 28 6 44" stroke="${SHINE}" stroke-width="5" stroke-linecap="round" fill="none"/><g transform="translate(168 82) rotate(38)"><path d="M0 0C-8-16-26-18-27-9c-1 6-1 12 0 18 1 9 19 7 27-9zM0 0C8-16 26-18 27-9c1 6 1 12 0 18-1 9-19 7-27-9z" fill="#3d8fe0"/><path d="M-8 0q-7-3-13-3M8 0q7-3 13-3" stroke="#2369b8" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="-6" y="-7" width="12" height="14" rx="5" fill="#ffd43b"/></g>`, shoes: shoes('#2369b8'), neck: neck('k2'), bodice: bodice('#3d8fe0', '#2369b8') + bow(100, 254, '#ffd9e6'),
    skirt: skirt('#3d8fe0', '#2369b8', '#dceeff') + '<g fill="#fff" stroke="#3d8fe0" stroke-width="1.5"><circle cx="100" cy="278" r="4"/><circle cx="90" cy="300" r="4"/><circle cx="111" cy="304" r="4"/></g>',
    armL: limb('M64 236L44 258', SKIN.k2, 12), armR: limb('M136 236L156 258', SKIN.k2, 12),
    puffs: puff(64, '#3d8fe0', '#cfe6ff') + puff(136, '#3d8fe0', '#cfe6ff'), tiara: tiara(25, '#3d8fe0') }
};
const note = (cls, x, y, c) => `<g class="note1 ${cls}"><path transform="translate(${x} ${y})" d="M0 0V-20l12-4V-4" fill="none" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="${x - 4}" cy="${y}" r="5" fill="${c}"/><circle cx="${x + 8}" cy="${y - 4}" r="5" fill="${c}"/></g>`;
// 첫 화면에서 춤추는 공주. 움직임은 style.css의 '춤' 부분
const figure = k => {
  const f = FIGS[k.id]; if (!f) return animal(k.animal);
  return `<svg class="figure ${k.id}" viewBox="0 0 200 340" aria-hidden="true"><ellipse class="shade" cx="100" cy="335" rx="62" ry="6" fill="#e0a800"/>
    ${note('a', 14, 60, '#1d1a26')}${note('b', 186, 70, '#d3412a')}
    <g class="hop">${f.shoes}<g class="sway"><g class="head">${f.hair}</g>${f.neck}<g class="head">${FACE[k.id]}</g>
    <g class="skirt">${f.skirt}</g>${f.bodice}<g class="armL">${f.armL}</g><g class="armR">${f.armR}</g>${f.puffs}<g class="head">${f.tiara}</g></g></g></svg>`;
};
