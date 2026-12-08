/* 듀오백 3D 스튜디오 — 제안용 샘플 데이터
 * 가격·상품번호·사진: duoback.co.kr 의자/책상 카테고리 (2026-12-08 기준)
 * 3D 형상·치수·포인트 문구: 제품 사진을 참고한 제안용 샘플 (실측 아님)
 */
window.DB_IMG = 'https://ecimg.cafe24img.com/pg2137b07932786048/duoback2025/web/product/medium/';
window.DB_URL = 'https://duoback.co.kr/product/detail.html?product_no=';
window.PRICE_DATE = '12.08';

(function () {
  /* ---------- 공통 색상 프리셋 ---------- */
  const BLACK = { frame: '#2a2b2d', back: '#2a2c2f', seat: '#27292c', base: '#2c2d2f', arm: '#2a2b2d', armpad: '#1f2022' };

  /* ---------- 공통 포인트 ---------- */
  const P = {
    head: { at: 'headrest', t: '높이·각도 조절 헤드레스트', d: '목과 머리를 받쳐 장시간 착석 시 상체 피로를 줄여줍니다.' },
    lumbar: { at: 'lumbar', t: '요추 지지 서포트', d: '허리 곡선을 따라 받쳐 바른 자세를 유지하도록 돕습니다.' },
    arm: { at: 'arm', t: '높이 조절 팔걸이', d: '책상 높이에 맞춰 팔걸이를 올리고 내릴 수 있습니다.' },
    mech: { at: 'mech', t: '틸팅 · 높이 조절 레버', d: '레버 하나로 좌판 높이와 등판 기울기를 조절합니다.' },
    caster: { at: 'caster', t: '저소음 우레탄 캐스터', d: '바닥 긁힘과 소음을 줄인 부드러운 바퀴.' },
    mesh: { at: 'back', t: '통기성 메쉬 등판', d: '열과 습기가 빠져 오래 앉아도 쾌적합니다.' },
    dual: { at: 'dualback', t: '듀얼 등판 (DUOBACK)', d: '좌우 등판이 척추를 피해 따로 움직이며 등을 감싸 받쳐줍니다.' },
    top: { at: 'top', t: 'E0 등급 친환경 상판', d: '포름알데히드 방출을 최소화한 친환경 등급 상판.' },
    leg: { at: 'leg', t: '슬림 스틸 프레임', d: '가늘지만 단단한 스틸 다리로 공간을 가볍게 보여줍니다.' },
    foot: { at: 'foot', t: '수평 조절 발', d: '바닥이 고르지 않아도 흔들림 없이 맞출 수 있습니다.' }
  };

  const chair = (o) => Object.assign({ kind: 'chair', seatW: 0.5, seatD: 0.48, seatH: 0.47, base: 'star', arms: 't', headrest: null }, o);

  window.PRODUCTS = [
    /* ===================== 의자 ===================== */
    {
      id: 'q1', cat: 'chair', sub: '메쉬의자', collection: 'Q SERIES', code: 'Q1',
      name: '듀오백 Q1 메쉬 사무용 컴퓨터 책상 의자',
      tags: ['메쉬', '헤드레스트', '내일출발'],
      orig: 288000, price: 198000, best: 178000, img: '20261117/281d73e9a425c4580f1d94b278dbce63.jpg', pno: 13177,
      options: [
        { name: '그레이', sw: '#585866', c: { frame: '#e6e5e0', back: '#555564', seat: '#555563', head: '#99989d', base: '#e6e5e0', arm: '#e6e5e0', armpad: '#e6e5e0' } },
        { name: '블랙', sw: '#2a2c2f', c: BLACK }
      ],
      spec: chair({ family: 'q', seatW: 0.51, seatD: 0.465, seatH: 0.49, back: { type: 'mesh', w: 0.435, h: 0.69, bend: 0.045, lumbar: true }, headrest: 'cushion', headW: 0.226, headH: 0.133, headGap: 0.019 }),
      points: [P.head, P.mesh, P.lumbar, { at: 'arm', t: '고정형 일체형 팔걸이', d: '좌면에서 200mm 높이의 팔받침과 곡선 지지대가 하나로 이어지는 구조입니다.' }, P.mech, P.caster],
      feats: ['메쉬 등판 + 쿠션 좌판', '높이 조절 헤드레스트', '요추 지지 서포트', '틸팅 메커니즘']
    },
    {
      id: 'brp200mn', cat: 'chair', sub: '메쉬의자', collection: 'BRAVO PREMIUM', code: 'BRP-200MN',
      name: '듀오백 브라보 프리미엄 올 메쉬 BRP-200MN 컴퓨터 책상 공부 의자',
      tags: ['올메쉬', '프리미엄', '내일출발'],
      orig: 619000, price: 504000, best: 444000, img: '20261117/41b7d281d03cde83493a1a13f1086bcd.jpg', pno: 13631,
      options: [
        { name: '라이트 그레이', sw: '#c8cbce', c: { frame: '#c6cac7', back: '#b9bdbb', seat: '#b4b8b5', base: '#c6cac7', arm: '#c6cac7', armpad: '#b4b8b5' } },
        { name: '블랙', sw: '#2a2c2f', c: BLACK }
      ],
      spec: chair({ family: 'bravo', seatType: 'mesh', seatW: 0.51, seatD: 0.49, back: { type: 'mesh', w: 0.47, h: 0.54, bend: 0.035, lumbar: true }, headrest: 'mesh', headW: 0.255, headH: 0.17, headGap: 0.035 }),
      points: [P.head, P.mesh, P.lumbar, P.arm, P.mech, P.caster],
      feats: ['등판·헤드 올 메쉬', '프리미엄 등판 프레임', '요추 지지 서포트', '높이 조절 팔걸이']
    },
    {
      id: 'q1airo', cat: 'chair', sub: '메쉬의자', collection: 'Q SERIES', code: 'Q1 AIRO',
      name: '듀오백 Q1 Airo 메쉬 사무용 컴퓨터 책상 의자',
      tags: ['메쉬', '헤드레스트', '화이트 프레임'],
      orig: 385000, price: 289000, best: 269000, img: '20261117/6464d710b42263a85b12010cf8f4d886.jpg', pno: 13253,
      options: [
        { name: '네이비', sw: '#39425c', c: { frame: '#f1f1f1', back: '#39425c', seat: '#c2c6cc', base: '#ececec', arm: '#f1f1f1', armpad: '#e2e3e5', head: '#88858a' } },
        { name: '차콜', sw: '#45484d', c: { frame: '#f1f1f1', back: '#45484d', seat: '#b9bcc1', base: '#ececec', arm: '#f1f1f1', armpad: '#e2e3e5', head: '#88858a' } }
      ],
      spec: chair({ family: 'q', seatType: 'mesh', seatW: 0.49, seatD: 0.46, back: { type: 'mesh', w: 0.44, h: 0.55, bend: 0.045, lumbar: true }, headrest: 'cushion', headW: 0.235, headH: 0.115 }),
      points: [P.head, P.mesh, P.lumbar, P.arm, P.mech],
      feats: ['투톤 화이트 프레임', '메쉬 등판', '높이 조절 헤드레스트', '요추 지지 서포트']
    },
    {
      id: 'bre200c', cat: 'chair', sub: '메쉬의자', collection: 'BRAVO EDGE', code: 'BRE-200C',
      name: '듀오백 브라보 엣지 BRE-200C 메쉬 컴퓨터 책상 의자 일반베이스',
      tags: ['메쉬', '헤드레스트', '블랙'],
      orig: 459000, price: 359000, best: 289000, img: '20261117/ca650c24cd7001b451f1e75d1afa0c2a.jpg', pno: 20222,
      options: [{ name: '블랙', sw: '#1f2022', c: { frame: '#232425', back: '#1f2022', seat: '#2a2b2d', base: '#262728', arm: '#2a2b2d', armpad: '#1b1c1d' } }],
      spec: chair({ family: 'bravo', back: { type: 'mesh', w: 0.47, h: 0.54, bend: 0.035, lumbar: true }, headrest: 'cushion', headW: 0.235, headH: 0.135 }),
      points: [P.head, P.mesh, P.lumbar, P.arm, P.caster],
      feats: ['블랙 메쉬 등판', '쿠션 헤드레스트', '쿠션 좌판', '일반 베이스']
    },
    {
      id: 'd2500g', cat: 'chair', sub: '듀얼백', collection: 'DUOBACK CLASSIC', code: 'D2500G-DAS',
      name: '듀오백 D2500G-DAS 사무용 컴퓨터 책상 의자',
      tags: ['듀얼백', '쿠션 헤드레스트', '내일출발'],
      orig: 379800, price: 306000, best: 276000, img: 'shop1_eabe377f6a9531e4369a01e3bdb28d19.jpg', pno: 12768,
      options: [
        { name: '차콜', sw: '#3a3e45', c: { frame: '#2c2d2f', back: '#3a3e45', seat: '#363a40', base: '#2c2d2f', arm: '#2c2d2f', armpad: '#1f2022' } },
        { name: '그레이', sw: '#7b8088', c: { frame: '#2c2d2f', back: '#7b8088', seat: '#6f747b', base: '#2c2d2f', arm: '#2c2d2f', armpad: '#1f2022' } }
      ],
      spec: chair({ family: 'classic', seatW: 0.5, seatD: 0.47, backOffset: 0.045, back: { type: 'dual', pw: 0.205, ph: 0.385 }, headrest: 'cushion', headW: 0.255, headH: 0.125, headGap: 0.065 }),
      points: [P.dual, { at: 'headrest', t: '쿠션 헤드레스트', d: '하나로 이어진 가로형 목받침이 머리를 받쳐줍니다.' }, P.arm, P.mech, P.caster],
      feats: ['듀오백 시그니처 듀얼 등판', '일체형 쿠션 헤드레스트', '틸팅 메커니즘', '높이 조절 팔걸이']
    },
    {
      id: 'd043w', cat: 'chair', sub: '듀얼백', collection: 'DUOBACK STUDY', code: 'D-043W PLUS',
      name: '듀오백 D-043W PLUS 플러스 대학생 책상 독서실 의자',
      tags: ['듀얼백', '썰매형 베이스', '학생'],
      orig: 179000, price: 145000, best: 135000, img: 'shop1_bff33bd556a666cb9020ea4c760a8c44.jpg', pno: 13239,
      options: [
        { name: '그레이', sw: '#8a8f96', c: { frame: '#c9ccd0', back: '#8a8f96', seat: '#8a8f96', base: '#d0d3d6' } },
        { name: '차콜', sw: '#4a4e55', c: { frame: '#c9ccd0', back: '#4a4e55', seat: '#4a4e55', base: '#d0d3d6' } }
      ],
      spec: chair({ family: 'study', seatW: 0.45, seatD: 0.44, seatH: 0.45, base: 'sled', arms: null, back: { type: 'dual', pw: 0.18, ph: 0.34 } }),
      points: [P.dual, { at: 'base', t: '썰매형 스틸 베이스', d: '바퀴 없이 바닥에 안정적으로 고정돼 공부 집중에 좋습니다.' }, { at: 'seat', t: '도톰한 쿠션 좌판', d: '오래 앉아도 엉덩이 압력을 고르게 분산합니다.' }],
      feats: ['듀얼 등판', '썰매형(바퀴 없는) 베이스', '독서실·스터디용', '컴팩트한 크기']
    },
    {
      id: 'd300', cat: 'chair', sub: '메쉬의자', collection: 'ERGOBACK', code: 'D300',
      name: '듀오백 에르고백 D300 사무용 풀메쉬 프리미엄 하이엔드 의자',
      tags: ['하이엔드', '풀메쉬', '무료시공'],
      orig: 1490000, price: 980000, best: 882000, img: '20261116/aca5318ff6c8aeb413ed4e7029d59701.jpg', pno: 11486,
      options: [
        { name: '블랙', sw: '#232426', c: { frame: '#1e1f21', back: '#2a2b2e', seat: '#2a2b2d', base: '#b9bcc0', arm: '#1e1f21', armpad: '#1a1b1c', lumbar: '#1e1f21' } },
        { name: '화이트', sw: '#e4e5e6', c: { frame: '#ececec', back: '#cfd1d3', seat: '#d6d8da', base: '#d9dbdd', arm: '#ececec', armpad: '#d8dadc', lumbar: '#ececec' } }
      ],
      spec: chair({ family: 'ergo', seatType: 'mesh', seatW: 0.51, seatD: 0.49, metalBase: true, back: { type: 'ergo' }, headrest: null }),
      points: [P.mesh, { at: 'lumbar', t: '좌우 독립 메쉬 요추 지지부', d: '상부 등판 아래 좌우로 나뉜 메쉬 패널이 허리를 받칩니다.' }, { at: 'arm', t: '조절형 팔걸이', d: '좌판 양옆의 독립 팔걸이로 팔을 지지합니다.' }, { at: 'base', t: '알루미늄 베이스', d: '금속 5발 베이스로 하부를 지지합니다.' }],
      feats: ['풀메쉬 하이엔드', '독립 요추 서포트', '알루미늄 베이스', '무료 설치 시공']
    },
    {
      id: 'tone', cat: 'chair', sub: '메쉬의자', collection: 'T SERIES', code: 'T-ONE',
      name: '듀오백 T-ONE 메쉬 몰입형 집중력 학생 공부 의자',
      tags: ['학생', '메쉬', '내일출발'],
      orig: 198000, price: 178000, best: null, img: '20260727/7070c335f995a23b658d9826fc34f5fd.jpg', pno: 20221,
      options: [
        { name: '그레이·베이지', sw: '#7d8187', c: { frame: '#e7dfd2', back: '#7d8187', seat: '#6f7378', base: '#e7dfd2', arm: '#e7dfd2', armpad: '#ddd3c4' } },
        { name: '그레이·화이트', sw: '#a3a7ac', c: { frame: '#f1f1f1', back: '#8f9399', seat: '#7f8389', base: '#eeeeee', arm: '#f1f1f1', armpad: '#e5e5e5' } }
      ],
      spec: chair({ family: 'tone', seatW: 0.47, seatD: 0.44, arms: 'curved', back: { type: 'mesh', w: 0.43, h: 0.49, bend: 0.04, lumbar: true } }),
      points: [{ at: 'back', t: '몰입형 메쉬 등판', d: '메쉬 등판과 후면 타원 프레임으로 등을 받칩니다.' }, { at: 'arm', t: '곡선형 팔걸이', d: '좌판 아래에서 이어지는 곡선 지지대와 팔 패드.' }, P.mech],
      feats: ['학생용 몰입형 설계', '후면 타원 지지 프레임', '메쉬 등판', '쿠션 좌판']
    },
    {
      id: 'd922', cat: 'chair', sub: '좌식의자', collection: 'ONDOL', code: 'D922',
      name: '온돌 D922 패브릭 폴딩형(접이식) 좌식의자',
      tags: ['좌식', '폴딩', '패브릭'],
      orig: 124000, price: 78000, best: 70000, img: 'shop1_6bbbdd5361e4e0dcbca287f34ded72b5.jpg', pno: 13272,
      options: [
        { name: '그레이', sw: '#6d7176', c: { seat: '#6d7176', back: '#6d7176', frame: '#e4e3de' } },
        { name: '베이지', sw: '#cbbfae', c: { seat: '#cbbfae', back: '#cbbfae', frame: '#e4e3de' } }
      ],
      spec: { kind: 'chair', family: 'ondol', floor: true, back: { type: 'dual' } },
      points: [{ at: 'back', t: '단계별 등판 각도 조절', d: '바닥 생활 자세에 맞춰 등판 각도를 바꿀 수 있습니다.' }, { at: 'hinge', t: '폴딩(접이식) 구조', d: '사용하지 않을 때 납작하게 접어 보관합니다.' }, { at: 'seat', t: '도톰한 패브릭 쿠션', d: '바닥 냉기를 막아주는 두툼한 좌방석.' }],
      feats: ['접이식 좌식의자', '등판 각도 조절', '패브릭 커버']
    },

    /* ===================== 책상 ===================== */
    {
      id: 'lm1-1200', cat: 'desk', sub: '모션데스크', collection: 'LIGHT OFFICE', code: 'LM1 1200',
      name: '듀오백 라이트오피스 1200×600 모션데스크 LM1 (E0상판, 무료시공)',
      tags: ['모션데스크', 'E0 상판', '무료시공'],
      orig: 559000, price: 339000, best: 289000, img: '20260813/cf61d5ba3d640415d7859ee88235a7bb.jpg', pno: 20249,
      options: [
        { name: '오크 · 화이트', sw: '#d9c3a0', c: { top: '#d3b993', wood: true, frame: '#efefef' } },
        { name: '오크 · 블랙', sw: '#8f7a5c', c: { top: '#d3b993', wood: true, frame: '#2a2a2b' } },
        { name: '화이트 · 화이트', sw: '#f1f1ef', c: { top: '#f2f2f0', frame: '#efefef' } }
      ],
      spec: { kind: 'desk', type: 'motion', W: 1.2, D: 0.6, H: 0.72, Hmin: 0.62, Hmax: 1.27 },
      points: [P.top, { at: 'column', t: '전동 승강 컬럼', d: '모터로 부드럽게 오르내려 앉고 서는 자세를 자유롭게 바꿉니다.' }, { at: 'control', t: '높이 메모리 컨트롤러', d: '자주 쓰는 높이를 저장해 버튼 한 번으로 이동합니다.' }, P.foot],
      feats: ['전동 높이 조절', 'E0 등급 상판', '높이 메모리 컨트롤러', '무료 설치 시공']
    },
    {
      id: 'lm1-1600', cat: 'desk', sub: '모션데스크', collection: 'LIGHT OFFICE', code: 'LM1 1600',
      name: '듀오백 라이트오피스 1600×600 모션데스크 LM1 (E0상판, 무료시공)',
      tags: ['모션데스크', '와이드', '무료시공'],
      orig: 619000, price: 379000, best: 329000, img: '20260813/6bd51a6d1381323863141a532436b339.jpg', pno: 20251,
      options: [
        { name: '오크 · 화이트', sw: '#d9c3a0', c: { top: '#d3b993', wood: true, frame: '#efefef' } },
        { name: '오크 · 블랙', sw: '#8f7a5c', c: { top: '#d3b993', wood: true, frame: '#2a2a2b' } },
        { name: '화이트 · 화이트', sw: '#f1f1ef', c: { top: '#f2f2f0', frame: '#efefef' } }
      ],
      spec: { kind: 'desk', type: 'motion', W: 1.6, D: 0.6, H: 0.72, Hmin: 0.62, Hmax: 1.27 },
      points: [P.top, { at: 'column', t: '전동 승강 컬럼', d: '모터로 부드럽게 오르내려 앉고 서는 자세를 자유롭게 바꿉니다.' }, { at: 'control', t: '높이 메모리 컨트롤러', d: '자주 쓰는 높이를 저장해 버튼 한 번으로 이동합니다.' }, P.foot],
      feats: ['1600 와이드 상판', '전동 높이 조절', 'E0 등급 상판', '무료 설치 시공']
    },
    {
      id: 'dc014', cat: 'desk', sub: '컴퓨터책상', collection: 'LIGHT OFFICE', code: 'DC014',
      name: '듀오백 라이트오피스 1400×700 컴퓨터 피시방 게이밍 책상 DC014',
      tags: ['컴퓨터책상', '게이밍', '1400'],
      orig: 239000, price: 189000, best: 169000, img: 'shop1_aed7d84e59b869d64deee82f629b7e76.jpg', pno: 13010,
      options: [
        { name: '오크 · 화이트', sw: '#d9c3a0', c: { top: '#d3b993', wood: true, frame: '#efefef' } },
        { name: '화이트 · 화이트', sw: '#f1f1ef', c: { top: '#f2f2f0', frame: '#efefef' } }
      ],
      spec: { kind: 'desk', type: 'fixed', W: 1.4, D: 0.7, H: 0.73, tray: true },
      points: [P.top, P.leg, { at: 'tray', t: '케이블 정리 트레이', d: '멀티탭과 선을 상판 아래로 깔끔하게 숨깁니다.' }, P.foot],
      feats: ['1400×700 넓은 상판', '슬림 스틸 프레임', '케이블 정리 트레이']
    },
    {
      id: 'db014', cat: 'desk', sub: '일자형책상', collection: 'LIGHT OFFICE', code: 'DB014',
      name: '듀오백 라이트오피스 1400×800 학생 서재 공부 일자형 책상 DB014',
      tags: ['일자형', '서재', '1400×800'],
      orig: 229000, price: 179000, best: 159000, img: 'shop1_4640a4d6750480a3536e0bc573fc53f5.jpg', pno: 13017,
      options: [
        { name: '오크 · 화이트', sw: '#d9c3a0', c: { top: '#d3b993', wood: true, frame: '#efefef' } },
        { name: '화이트 · 화이트', sw: '#f1f1ef', c: { top: '#f2f2f0', frame: '#efefef' } }
      ],
      spec: { kind: 'desk', type: 'fixed', W: 1.4, D: 0.8, H: 0.73 },
      points: [P.top, P.leg, P.foot],
      feats: ['깊은 800 상판', '슬림 스틸 프레임', '서재·공부용']
    },
    {
      id: 'db112', cat: 'desk', sub: '일자형책상', collection: 'LIGHT OFFICE', code: 'DB112',
      name: '듀오백 라이트오피스 1200×600 학생 독서실 공부 스터디카페 일자형 책상 DB112',
      tags: ['일자형', '학생', '1200×600'],
      orig: 183000, price: 134000, best: 114000, img: '20260708/7a448f52c899f55646e42e089c90b3ca.jpg', pno: 13015,
      options: [
        { name: '오크 · 화이트', sw: '#d9c3a0', c: { top: '#d3b993', wood: true, frame: '#efefef' } },
        { name: '화이트 · 화이트', sw: '#f1f1ef', c: { top: '#f2f2f0', frame: '#efefef' } }
      ],
      spec: { kind: 'desk', type: 'fixed', W: 1.2, D: 0.6, H: 0.73 },
      points: [P.top, P.leg, P.foot],
      feats: ['컴팩트 1200×600', '슬림 스틸 프레임', '스터디카페·독서실']
    },
    {
      id: 'ls1', cat: 'desk', sub: '사이드테이블', collection: 'LIGHT OFFICE', code: 'LS1',
      name: '듀오백 라이트오피스 와이드 사이드테이블 LS1 높이조절 90도 각도조절',
      tags: ['사이드테이블', '각도조절', '내일출발'],
      orig: 139000, price: 99000, best: 94000, img: '20260724/5535bae264eeb909d389f1a4045f3678.jpg', pno: 20218,
      options: [
        { name: '화이트', sw: '#f1f1ef', c: { top: '#f2f2f0', frame: '#ededed' } },
        { name: '오크 · 화이트', sw: '#d9c3a0', c: { top: '#d3b993', wood: true, frame: '#ededed' } }
      ],
      spec: { kind: 'desk', type: 'side', W: 0.8, D: 0.4, H: 0.74, tilt: 0.32 },
      points: [{ at: 'top', t: '분할형 각도 조절 상판', d: '큰 상판만 기울이고 작은 보조 상판은 수평으로 사용합니다.' }, { at: 'column', t: '높이 조절 지지대', d: '양쪽 지지대와 조절 손잡이로 상판 높이를 맞춥니다.' }, { at: 'foot', t: '낮은 고정형 다리', d: '길고 납작한 두 다리가 바닥에서 상판을 지지합니다.' }],
      feats: ['분할 상판', '상판 각도·높이 조절', '소파·침대 사이드용', '고정형 다리']
    }
  ];
  // Both the product studio and photo review use this same fitted Q1 spec.
  const q1 = window.PRODUCTS.find(p => p.id === 'q1');
  if (window.Q1_FIT) q1.spec = { ...q1.spec, ...window.Q1_FIT.spec,
    back: { ...q1.spec.back, ...window.Q1_FIT.spec.back } };
})();
