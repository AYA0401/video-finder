// 영상 묶음 — «여러 영상을 링크 하나로» 의 규칙은 여기 한 곳에만 있다.
//   만드는 쪽: index.html (선생님이 담아서 보냄) · 여는 쪽: m/index.html (학생이 봄)
//
// 링크 모양:  …/video-finder/m/?v=<영상 번호 앞 4글자를 이어 붙인 것>&t=<묶음 이름>&n=<개수>
//   · 서버가 없어서 고른 목록을 링크 안에 담는다. 카톡방에서 길어 보이지 않게 앞 4글자만 쓴다.
//   · 앞 4글자가 겹치는 영상이 섞이면 그때만 11글자를 다 쓴다(?i=).
//   · 나중에 올린 영상과 겹치게 되면 먼저 올린 쪽이 맞다 — 만들 때는 겹치지 않았으니까.
//   · 끝을 숫자(n)로 맺는다. 번호가 «-» 나 «_» 로 끝나면 카톡이 그 글자를 링크에서 빼먹을 수 있다.
//   ⚠️ 이미 카톡으로 보낸 링크가 계속 열려야 하므로 이 모양은 바꾸지 말고 더하기만 한다.
const 묶음 = (() => {
  const 앞 = 4, 최대 = 50, 이름길이 = 40;

  const 시간 = (초) => { const m = Math.floor(초 / 60), s = 초 % 60, h = Math.floor(m / 60); return h ? `${h}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`; };
  const 학년뽑기 = (t) => { const m = t.match(/^\[([^\]]+)\]/); return m ? m[1].replace(/\s/g, '') || '기타' : '기타'; };

  // 이름을 안 적으면 쓰는 이름
  const 기본이름 = (영상들) => {
    const 학년 = new Set(영상들.map((v) => 학년뽑기(v.t)));
    const 하나 = 학년.size === 1 ? [...학년][0] : '';
    return 하나 && 하나 !== '기타' ? `${하나} 복습 영상` : '복습 영상 모음';
  };

  // 한글 한 글자가 9글자(%EB%B3%B5)로 늘어나지 않게 2.7글자로 줄여 적는다
  const 이름접기 = (글) => {
    let 이진 = '';
    for (let i = 0; i < 글.length; i++) { const c = 글.charCodeAt(i); 이진 += String.fromCharCode(c >> 8, c & 255); }
    return btoa(이진).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const 이름펴기 = (글) => {
    try {
      const 이진 = atob(글.replace(/-/g, '+').replace(/_/g, '/'));
      let 결과 = '';
      for (let i = 0; i + 1 < 이진.length; i += 2) 결과 += String.fromCharCode((이진.charCodeAt(i) << 8) | 이진.charCodeAt(i + 1));
      return 결과.trim().slice(0, 이름길이);
    } catch { return ''; }
  };

  // 고른 영상들 → 주소 뒤에 붙일 글 (전체 = 찾기 목록에 있는 모든 영상)
  function 만들기(고른, 전체, 이름) {
    const 셈 = {};
    for (const v of 전체) { const p = v.i.slice(0, 앞); 셈[p] = (셈[p] || 0) + 1; }
    const 겹침 = 고른.some((v) => 셈[v.i.slice(0, 앞)] > 1);
    const 글 = (이름 || '').trim().slice(0, 이름길이);
    return '?' + (겹침 ? 'i=' + 고른.map((v) => v.i).join('') : 'v=' + 고른.map((v) => v.i.slice(0, 앞)).join('')) +
      (글 && 글 !== 기본이름(고른) ? '&t=' + 이름접기(글) : '') + '&n=' + 고른.length;
  }

  // 주소 뒤의 글 → { 이름, 영상들, 빠진 }  (빠진 = 링크엔 있는데 목록에 없는 개수)
  function 풀기(주소글, 전체) {
    const p = new URLSearchParams(주소글);
    const 다 = p.get('i') || '', 줄인 = p.get('v') || '';
    const 폭 = 다 ? 11 : 앞, 글 = 다 || 줄인;
    const 조각들 = (글.match(new RegExp(`[\\w-]{${폭}}`, 'g')) || []).slice(0, 최대);
    const 영상들 = [];
    for (const 조각 of 조각들) {
      const 후보 = 전체.filter((v) => v.i.startsWith(조각)).sort((a, b) => (a.u > b.u ? 1 : a.u < b.u ? -1 : 0));
      if (후보[0] && !영상들.includes(후보[0])) 영상들.push(후보[0]);
    }
    const 개수 = Math.min(Number(p.get('n')) || 조각들.length, 최대);
    return { 이름: 이름펴기(p.get('t') || '') || 기본이름(영상들), 영상들, 빠진: Math.max(0, 개수 - 영상들.length) };
  }

  // 학생 화면용 제목: «[고1/공통수학1] 매쓰디렉터_'곱셈공식' 쉬운 암기 | 실제과외 풀영상»
  //   → 책 «매쓰디렉터» · 제목 «'곱셈공식' 쉬운 암기»
  function 제목나누기(t) {
    const 몸 = t.replace(/^\[[^\]]*\]\s*/, '').replace(/(\s*[|｜])+\s*(무편집\s*)?실제과외 풀영상\s*$/, '').trim();
    const 클립 = 몸.match(/^(.*?)\s*\[(개념|문제)\]\s*(.+)$/);
    if (클립) return { 책: [클립[1], 클립[2]].filter(Boolean).join(' · '), 제목: 클립[3] };
    const 풀 = 몸.match(/^([^_|]{1,20})_\s*(.+)$/);
    if (풀) return { 책: 풀[1].trim(), 제목: 풀[2].replace(/_/g, ' ') };
    return { 책: '', 제목: 몸 || t };
  }

  // 영상 설명의 «⏱️ 타임라인» 줄(예: «7:21 92번 · 몫이 주어졌을 때») → [[초, 글], …]. 영상 길이를 넘는 줄은 잘못 적힌 것이라 뺀다
  const 목차뽑기 = (v) => {
    const 줄들 = [];
    for (const 줄 of (v.d || '').split('\n')) {
      const m = 줄.match(/^\s*((?:\d{1,2}:)?\d{1,2}:\d{2})\s+(.+?)\s*$/); if (!m) continue;
      const 초 = m[1].split(':').reduce((a, b) => a * 60 + Number(b), 0);
      if (!v.l || 초 < v.l) 줄들.push([초, m[2]]);
    }
    return 줄들;
  };

  // 정리하기.cjs 가 붙인 것 읽기 — 단원 번호들(없으면 [0]) · 단원 이름 · 교재들 · 종류
  const 단원들 = (v) => (v.n ? [].concat(v.n) : [0]);
  const 단원이름 = (v, 과정표, n = 단원들(v)[0]) => (n && 과정표 && 과정표[v.e] ? 과정표[v.e].단원[n - 1] || '' : '');
  // 여러 단원에 걸친 풀영상의 목차 줄마다 몇 단원인지 «11122» → [[1],[1],[1],[2],[2]] (한 단원짜리 영상에는 없다)
  const 줄단원들 = (v) => (String(v.m || '').match(/\(\d+\)|\d/g) || []).map((x) => [...x.replace(/[()]/g, '')].map(Number));
  // 묶음 안에서 영상마다 어느 단원 제목 아래에 둘까 — 1·2단원에 걸친 영상이 2단원 영상들 사이에 있으면 2단원으로 본다
  const 묶음단원 = (영상들) => {
    const 셈 = {}; for (const v of 영상들) for (const n of 단원들(v)) 셈[v.e + '|' + n] = (셈[v.e + '|' + n] || 0) + 1;
    return 영상들.map((v) => 단원들(v).reduce((a, n) => (셈[v.e + '|' + n] > 셈[v.e + '|' + a] ? n : a)));
  };
  const 책들 = (v) => (v.b ? v.b.split('&') : []);
  const 종류이름 = { 풀: '풀영상', 개: '개념', 문: '문제' };

  return { 최대, 이름길이, 시간, 학년뽑기, 기본이름, 만들기, 풀기, 제목나누기, 목차뽑기, 단원들, 단원이름, 줄단원들, 묶음단원, 책들, 종류이름 };
})();
if (typeof module !== 'undefined') module.exports = 묶음;
