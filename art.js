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
const SKIN = { k1: '#fcdfcf', k2: '#fad7b7' }, SHADE = { k1: '#eebda6', k2: '#eab48e' };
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
// 캐리커처 얼굴. 눈은 style.css의 blink로 깜빡임
const HAIR = '#262022', SHINE = '#574a4d';
const ALMOND = 'M-15 2C-9-7 5-9 14 4 7 10-8 10-15 2z';
// 쌍꺼풀 없는 갸름한 눈. d가 -1이면 좌우를 뒤집음(눈빛의 하이라이트는 같은 쪽)
const eye = (id, x, y, d, tilt) => `<g transform="translate(${x} ${y}) scale(${d} 1) rotate(${tilt})"><clipPath id="${id}"><path d="${ALMOND}"/></clipPath><path d="${ALMOND}" fill="#fff"/><g clip-path="url(#${id})"><circle cy="1" r="9.6" fill="#33211c"/></g><circle cx="${3 * d}" cy="-1.5" r="2.7" fill="#fff"/><path d="M-16 2C-10-8 5-10 15 4" fill="none" stroke="#2a1d1b" stroke-width="3.2" stroke-linecap="round"/></g>`;
const lines = (d, c = SHINE, w = 2.4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const FACE = {
  // 귀 뒤로 넘긴 긴 머리, 넓은 이마, 옅은 아치 눈썹, 도톰하고 작은 입술
  k1: `<path d="M42 118C33 109 21 114 23 131c1 14 9 25 20 26zM158 118c9-9 21-4 19 13-1 14-9 25-20 26z" fill="#f6c6b0"/>${lines('M31 126q6 2 6 12M169 126q-6 2-6 12', '#dd9f88')}
    <path d="M38 108C38 62 66 40 101 40s61 22 61 68c4 30 1 50-13 66-13 15-30 21-49 21s-36-6-49-21c-14-16-17-36-13-66z" fill="#fcdfcf"/>
    <ellipse cx="59" cy="155" rx="15" ry="11" fill="#fab4aa" opacity=".8"/><ellipse cx="141" cy="155" rx="15" ry="11" fill="#fab4aa" opacity=".8"/>
    ${lines('M54 106q15-12 32-5M146 106q-15-12-32-5', '#8b716a', 4.6)}
    <g class="eyes">${eye('ey1', 71, 129, 1, 1)}${eye('ey2', 129, 129, -1, 1)}</g>
    ${lines('M94 150q-4 5 1 6M106 150q4 5-1 6', '#dc9f8a', 2.6)}
    <path d="M87 172c5-5 9-6 13-3 4-3 8-2 13 3-5 10-21 10-26 0z" fill="#f5aca6"/>${lines('M84 171q16 7 32 0', '#c07068', 2.6)}
    <path d="M107 12C58 6 27 44 25 112c0 9 5 14 12 12 6-11 9-22 14-32 10-20 28-31 56-37 18 7 27 18 33 35 4 13 7 24 15 34 8 2 12-4 12-13C172 42 148 8 107 12z" fill="${HAIR}"/>
    ${lines('M106 15q2 16 1 38', '#a98f88', 2)}${lines('M97 23C68 29 47 52 39 90M101 34C77 40 59 54 49 80M119 23c22 8 37 34 42 68M118 35c13 7 22 21 28 38')}
    ${lines('M133 72q12 15 15 36', HAIR, 1.8)}`,
  // 옆으로 나온 귀, 이마 잔머리, 안쪽이 진한 일자 눈썹, 야무지게 다문 입
  k2: `<path d="M42 112C31 97 8 100 9 124c1 21 16 38 34 37zM158 112c10-14 32-11 31 12-1 21-16 38-32 37z" fill="#f4bd99"/>${lines('M19 120q14-2 15 21M179 120q-13-2-14 21', '#d69670', 3)}
    <path d="M36 112c0-36 28-56 64-56s64 20 64 56c4 28 0 48-13 63-13 15-31 21-51 21s-38-6-51-21c-13-15-17-35-13-63z" fill="#fad7b7"/>
    <ellipse cx="57" cy="160" rx="16" ry="12" fill="#f8ab8d" opacity=".75"/><ellipse cx="143" cy="160" rx="16" ry="12" fill="#f8ab8d" opacity=".75"/>
    <path d="M52 115c11-8 23-10 36-5l1 6c-13-4-25-4-37-1zM148 115c-11-8-23-10-36-5l-1 6c13-4 25-4 37-1z" fill="#75594d" stroke="#75594d" stroke-width="1.5" stroke-linejoin="round"/>
    <g class="eyes">${eye('ey3', 72, 134, 1, 5)}${eye('ey4', 128, 134, -1, 5)}</g>
    ${lines('M93 153q-5 6 1 7M107 153q5 6-1 7', '#cc8a64', 2.8)}
    ${lines('M81 176q18 9 38-2', '#a34b46', 3.4)}${lines('M92 184q8 3 15-1', '#e8958a', 3)}
    <path d="M100 8C58 6 27 32 24 82c-1 18 2 33 9 42l8-3c0-15 7-28 19-37 13-9 29-9 40-22 11 13 27 13 40 22 12 9 19 22 19 37l8 3c7-9 10-24 9-42C173 32 142 6 100 8z" fill="${HAIR}"/>
    ${lines('M100 34v24', '#a98f88', 2)}${lines('M92 20C62 26 42 48 36 86M95 34C74 40 56 54 46 80M108 20c30 6 50 28 56 66M105 34c21 6 39 20 49 46')}
    ${lines('M90 64q-4 7-10 9M110 64q4 7 10 9M97 63q-1 5-5 9M103 63q1 5 5 9', HAIR, 1.8)}${lines('M27 66q-6 0-8-4M25 88q-5 2-8 0M173 66q6 0 8-4M175 88q5 2 8 0', HAIR, 2.2)}`
};
const FIGS = {
  // 분홍 드레스와 별 요술봉
  k1: { hair: `<path d="M100 10C48 10 27 54 25 100 23 140 7 162 6 194c0 30 26 44 60 43h68c34 1 60-13 60-43-1-32-17-54-19-94C173 54 152 10 100 10z" fill="${HAIR}"/>${lines('M26 150C22 172 16 184 19 208M38 160c-4 22-6 40 0 62M174 150c4 22 10 34 7 58M162 160c4 22 6 40 0 62')}`, shoes: shoes('#b93a6e'), neck: neck('k1'), bodice: bodice('#e0568b', '#b93a6e') + bow(100, 254, '#fff'),
    skirt: skirt('#e0568b', '#b93a6e', '#ffd9e6') + gem(100, 278, '#e0568b') + gem(92, 300, '#e0568b') + gem(110, 304, '#e0568b'),
    armL: limb('M64 236L46 262', SKIN.k1, 12),
    armR: limb('M136 236L160 250', SKIN.k1, 12) + '<path d="M156 270L170 226" stroke="#c98a00" stroke-width="5" stroke-linecap="round"/><path transform="translate(173 214)" d="M0-17l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff" stroke="#c98a00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="161" cy="252" r="7" fill="' + SKIN.k1 + '"/>',
    puffs: puff(64, '#e0568b', '#ffc2d8') + puff(136, '#e0568b', '#ffc2d8'), tiara: tiara(13, '#e0568b') },
  // 하늘색 드레스
  k2: { hair: `<path d="M150 150C176 160 190 178 188 204c-1 16-8 26-18 32 0-12-6-20-14-28-10-12-16-34-6-58z" fill="${HAIR}"/>${lines('M166 172c10 10 14 24 10 42')}<g transform="translate(163 170) rotate(35) scale(.8)"><path d="M0 0C-8-16-26-18-27-9c-1 6-1 12 0 18 1 9 19 7 27-9zM0 0C8-16 26-18 27-9c1 6 1 12 0 18-1 9-19 7-27-9z" fill="#3d8fe0"/><rect x="-6" y="-7" width="12" height="14" rx="5" fill="#fff"/></g>`, shoes: shoes('#2369b8'), neck: neck('k2'), bodice: bodice('#3d8fe0', '#2369b8') + bow(100, 254, '#ffd9e6'),
    skirt: skirt('#3d8fe0', '#2369b8', '#dceeff') + '<g fill="#fff" stroke="#3d8fe0" stroke-width="1.5"><circle cx="100" cy="278" r="4"/><circle cx="90" cy="300" r="4"/><circle cx="111" cy="304" r="4"/></g>',
    armL: limb('M64 236L44 258', SKIN.k2, 12), armR: limb('M136 236L156 258', SKIN.k2, 12),
    puffs: puff(64, '#3d8fe0', '#cfe6ff') + puff(136, '#3d8fe0', '#cfe6ff'), tiara: tiara(10, '#3d8fe0') }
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
