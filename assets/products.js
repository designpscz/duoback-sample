/* 듀오백 3D 스튜디오 — 제안용 샘플 데이터
 * 가격·상품번호·사진: duoback.co.kr 의자/책상 카테고리 (2026-12-08 기준)
 * 포인트·특징 문구, dims 치수: duoback.co.kr 각 상품 상세페이지 소개 내용
 * 3D 형상: 제품 사진·GLB를 참고한 제안용 샘플 (실측 아님)
 */
window.DB_IMG = 'https://ecimg.cafe24img.com/pg2137b07932786048/duoback2025/web/product/medium/';
window.DB_URL = 'https://www.duoback.co.kr/product/detail.html';
window.PRICE_DATE = '12.08';

(function () {
  /* ---------- 공통 색상 프리셋 ---------- */
  const BLACK = { frame: '#2a2b2d', back: '#2a2c2f', seat: '#27292c', base: '#2c2d2f', arm: '#2a2b2d', armpad: '#1f2022' };
  // Q1 블랙 GLB를 화이트 프레임(Q1W)으로: 등판 테두리·팔걸이·베이스·헤드레스트 지지대는 화이트,
  // 메쉬 등판은 그레이, 헤드레스트는 밝은 회색. 메커니즘·가스실린더·캐스터는 블랙 그대로.
  const Q1_WHITE = {
    recolor: { 'Q1 black | physical open-knit back fabric': '#55555f', 'Q1 black | satin headrest upholstery': '#99989d',
      'Q1 headrest | end-panel lockstitch': '#c1bec5', 'Q1 headrest | end-panel welt': '#8b898f', 'Q1 headrest | folded leather edge': '#99989d', 'Black lockstitch and welt': '#85828a' },
    parts: [[['Back | flat rear perimeter frame', 'Left | integrated J armrest', 'Right | integrated J armrest',
      'Star base |', 'Headrest | slim cranked', 'Headrest | rear slide guide', 'Headrest | top slide-guide', 'Headrest | horizontal pitch pivot'], '#e6e5e0']]
  };
  const Q1_BLUE_SEAT = { 'Q1 black | graphite woven seat fabric': '#2f6db0' };

  // 조절 기능 버튼 그림 (24×24 SVG 내용)
  const UPDOWN = '<path d="M18.5 4v16M16 6.5 18.5 4 21 6.5m-5 11 2.5 2.5 2.5-2.5"/>';
  const ICON = {
    blocker: '<path d="M3 12h12m-12 4h12m-1-4v4"/>' + UPDOWN,
    headY: '<rect x="2.5" y="7.5" width="11" height="9" rx="3.5"/>' + UPDOWN,
    headA: '<rect x="4.5" y="8" width="7" height="12.5" rx="3.5" transform="rotate(20 8 14)"/><path d="M12 3.5a9.5 9.5 0 0 1 8.5 9M18 10.5l2.5 2.5 2-3"/>',
    tilt: '<path d="M14.5 3.5 12 15.5 2.5 14M7.5 15v5.5m-3.5 0h7M18 5a12 12 0 0 1 1.8 8.5M17.3 11.3l2.4 2.4 2.3-2.6"/>',
    backY: '<rect x="2.5" y="4.5" width="4.8" height="15" rx="2.4"/><rect x="9" y="4.5" width="4.8" height="15" rx="2.4"/>' + UPDOWN,
    backW: '<rect x="6.6" y="4.5" width="4.4" height="15" rx="2.2"/><rect x="13" y="4.5" width="4.4" height="15" rx="2.2"/><path d="M4 9.5 1.5 12 4 14.5m16-5 2.5 2.5-2.5 2.5"/>',
    door: '<path d="M7.5 5.5h9v12.5h-9zM7.5 5.5l-5-2V20l5-2M16.5 5.5l5-2V20l-5-2M7.5 11.7h9"/>',
    armY: '<path d="M2.5 8h11.5M9.5 8 8 20"/>' + UPDOWN,
    seatZ: '<rect x="3" y="5" width="18" height="6.5" rx="3.2"/><path d="M4 17.5h16M6.5 15 4 17.5 6.5 20m11-5 2.5 2.5-2.5 2.5"/>'
  };

  const chair = (o) => Object.assign({ kind: 'chair', seatW: 0.5, seatD: 0.48, seatH: 0.47, base: 'star', arms: 't', headrest: null }, o);
  function studyChairColors(upholstery, piping) {
    const frame = '#e9eae7';
    return {
      frame, base: frame, back: upholstery, seat: upholstery,
      recolor: {
        'Muted blue-grey | satin upholstery': upholstery,
        'Tone-on-tone upholstery piping': piping,
        'Warm ivory | powder-coated steel': frame
      }
    };
  }

  window.PRODUCTS = [
    /* ===================== 의자 ===================== */
    {
      id: 'q1', cat: 'chair', sub: '메쉬의자', collection: 'Q SERIES', code: 'Q1',
      name: '듀오백 Q1 메쉬 사무용 컴퓨터 책상 의자',
      tags: ['메쉬', '헤드레스트', '내일출발'],
      orig: 288000, price: 198000, best: 178000, img: '20261117/281d73e9a425c4580f1d94b278dbce63.jpg', pno: 13177, categoryNo: 412,
      detail: 'detail/q1/index.html', // 샘플 상세페이지 (있는 제품만 「샘플 상세페이지 보기」 버튼이 나온다)
      // 구매 옵션: 프레임 색상(화이트/블랙) × 좌판 색상(블랙/블루). 상세페이지 COLOR의 Q1W-블랙·Q1W-블루·Q1-블랙·Q1-블루.
      // 화이트 프레임은 그레이 메쉬 등판 + 밝은 회색 헤드레스트, 블랙 프레임은 블랙 메쉬 등판.
      // 3D는 블랙 GLB 하나를 쓰고, 옵션별로 GLB 재질(recolor)·부품(parts) 색만 바꾼다.
      // 나머지 c 값(frame·back…)은 GLB를 못 불러와 코드 모델로 그릴 때만 쓰인다.
      options: [
        { name: '화이트 프레임 · 블랙 좌판', sw: '#585866', c: { frame: '#e6e5e0', back: '#555564', seat: '#555563', head: '#99989d', base: '#e6e5e0', arm: '#e6e5e0', armpad: '#e6e5e0', ...Q1_WHITE } },
        { name: '화이트 프레임 · 블루 좌판', sw: '#2f6db0', c: { frame: '#e6e5e0', back: '#555564', seat: '#2f6db0', head: '#99989d', base: '#e6e5e0', arm: '#e6e5e0', armpad: '#e6e5e0', ...Q1_WHITE, recolor: { ...Q1_WHITE.recolor, ...Q1_BLUE_SEAT } } },
        { name: '블랙 프레임 · 블랙 좌판', sw: '#2a2c2f', c: { ...BLACK, seat: '#2d2f3a' } },
        { name: '블랙 프레임 · 블루 좌판', sw: '#3a85c6', c: { ...BLACK, seat: '#3a85c6', recolor: Q1_BLUE_SEAT } }
      ],
      dims: { W: 665, D: 542, H: [1150, 1210], note: '제공 도면 기준 · 좌판 폭 487 · 좌면 높이 420 / 480 mm' },
      // 3D: Q1 블랙 GLB (Draco 압축, 단위 m). 로드 실패 시 아래 chair() 값으로 코드 모델을 그린다.
      spec: { ...chair({ family: 'q', seatW: 0.51, seatD: 0.465, seatH: 0.49, back: { type: 'mesh', w: 0.435, h: 0.69, bend: 0.045, lumbar: true }, headrest: 'cushion', headW: 0.226, headH: 0.133, headGap: 0.019 }),
        glb: 'assets/models/q1-black.glb', glbScale: 1,
        // 등판 아래 받침 봉은 테두리에 붙지 않고 떠 있고 실제 제품 사진에도 없어서 뺀다.
        glbHide: ['Back | lower support bow'],
        // 포인트 위치: [부품 이름, 부품 박스 안 비율(x,y,z), 바깥 방향]
        glbAnchors: {
          headrest: ['Headrest | sculpted black front and wrapped sides', [0.5, 0.55, 1], [0, 0.2, 1]],
          back: ['Back | real open-knit fabric mesh', [0.5, 0.62, 1], [0, 0, 1]],
          mech: ['Synchro tilt | ribbed sleeve 31', [0.5, 0.5, 1], [0.5, 0.1, 0.8]],
          arm: ['Right | integrated J armrest', [0.5, 1, 0.45], [0.6, 0.8, 0.4]],
          caster: ['Caster 1 | urethane runner 1', [0.5, 0.5, 1], [0.2, 0.2, 1]]
        },
        // 조절 기능(rig): 상세페이지의 헤드레스트 상/하 50mm · 각도 70도, 싱크로나이즈 틸트(등판 18도 · 좌판 7도).
        // groups: 같이 움직이는 부품 묶음 (부품 이름 앞부분으로 고른다). 먼저 적은 묶음이 먼저 가져간다.
        //   pivot: 회전축 위치(m 또는 부품 이름), slide: 밀리는 방향([x, y, z] 또는 세로축을 따를 부품 이름), parent: 얹혀 있는 묶음, anchors: 따라가는 포인트
        // controls: 슬라이더. moves(값)는 묶음별 움직임 — 회전 묶음은 도(+는 뒤로 젖힘), slide 묶음은 m. default 값이 모델에 만들어진 자세다.
        //   icon: 전체 화면 버튼의 그림(24×24 SVG 내용)
        //   follow: 크게 움직이므로, 포인트를 확대해 보는 중이면 카메라가 따라간다.
        rig: {
          groups: {
            back: { pivot: [0, 0.355, -0.05], anchors: ['back'],
              parts: ['Back |', 'Headrest | rear slide guide', 'Headrest | top slide-guide', 'Left | rear back-to-tilt', 'Right | rear back-to-tilt', 'Left | silver', 'Right | silver'] },
            neck: { parent: 'back', slide: 'Headrest | rear slide guide', parts: ['Headrest | slim cranked'] },
            head: { parent: 'neck', pivot: 'Headrest | horizontal pitch pivot', parts: ['Headrest |'], anchors: ['headrest'] },
            seat: { pivot: [0, 0.36, 0.03], anchors: ['mech', 'arm'],
              parts: ['Seat |', 'Left |', 'Right |', 'Rear underside', 'Height adjustment', 'Tilt resistance', 'Synchro tilt | angled', 'Synchro tilt | flattened', 'Synchro tilt | paddle', 'Synchro tilt | ribbed', 'Synchro tilt | stamped'] }
          },
          controls: [
            { key: 'headY', label: '헤드레스트 높이', icon: ICON.headY, min: 0, max: 50, default: 0, out: (v) => `${v} mm`, moves: (v) => ({ neck: v / 1000 }) },
            { key: 'headA', label: '헤드레스트 각도', icon: ICON.headA, min: 0, max: 70, default: 20, out: (v) => `${v}°`, moves: (v) => ({ head: v - 20 }) },
            { key: 'tilt', label: '싱크로나이즈 틸트', icon: ICON.tilt, min: 0, max: 18, default: 0, follow: true, out: (v) => `등판 ${v}° · 좌판 ${Math.round(v * 7 / 18)}°`, moves: (v) => ({ back: v, seat: v * 7 / 18 }) }
          ]
        } },
      points: [
        { at: 'headrest', t: '인조가죽 소재의 2D 헤드레스트', d: '체형에 따라 헤드레스트를 원하는 위치로 조정할 수 있습니다. 상/하 최대 50mm, 각도 최대 70도까지 조절됩니다.', zoom: { th: 50, ph: 82, w: 0.28, h: 0.24 } },
        { at: 'back', t: '더블 라셀 메쉬 등판', d: '오래 앉아 있어도 쾌적함을 유지해주는 메쉬 소재의 등판으로, 2겹으로 직조돼 통기성과 내구성을 동시에 만족합니다.', zoom: { th: 10, ph: 85, w: 0.46, h: 0.5 } },
        { at: 'mech', t: '강도 조절로 자연스러운 싱크로나이즈 틸트', d: '강도 조절로 자연스럽게 텐션을 맞출 수 있는 틸트로, 좌판 각도 7도, 등판 각도 최대 18도까지 기울어집니다. (틸트 강도 조절 레버 · 틸트 각도 고정 레버)', zoom: { th: 35, ph: 88, w: 0.42, h: 0.27, dx: -0.075, dy: 0.02 } },
        { at: 'arm', t: '안정된 자세유지를 위한 고정형 팔걸이', d: '흔들림 없는 고정된 팔걸이가 오랜 시간 작업에도 편안함을 제공합니다.', zoom: { th: 40, ph: 65, w: 0.3, h: 0.28 } },
        { at: 'caster', t: '2중구조 저소음 우레탄 캐스터', d: '3mm 우레탄 처리한 2중 구조 바퀴로 이동 시 소음이 적고 바닥 긁힘을 내지 않습니다.', zoom: { th: 35, ph: 75, w: 0.14, h: 0.12, dx: -0.01, dy: 0.01 } }
      ],
      feats: ['2D 헤드레스트 (높낮이·각도)', '더블 라셀 메쉬 등판', '싱크로나이즈 틸트', '고정형 팔걸이', '우레탄 캐스터']
    },
    {
      id: 'd2500g', cat: 'chair', sub: '듀얼백', collection: 'DUOBACK CLASSIC', code: 'D2500G-DAS',
      name: '듀오백 D2500G-DAS 사무용 컴퓨터 책상 의자',
      tags: ['듀얼백', '쿠션 헤드레스트', '내일출발'],
      orig: 379800, price: 306000, best: 276000, img: 'shop1_eabe377f6a9531e4369a01e3bdb28d19.jpg', pno: 12767, categoryNo: 412,
      options: [
        // 공식 색상: 블랙 / 딥블루 (프레임·팔걸이·베이스·인조가죽 헤드레스트는 둘 다 블랙)
        { name: '블랙', sw: '#2a2a2a', c: { frame: '#2c2d2f', back: '#41424c', seat: '#41424b', head: '#33343a', base: '#2c2d2f', arm: '#3a3b3e', armpad: '#2a2b2d' } },
        { name: '딥블루', sw: '#2b3d60', c: { frame: '#2c2d2f', back: '#3c4d6d', seat: '#394967', head: '#33343a', base: '#2c2d2f', arm: '#3a3b3e', armpad: '#2a2b2d' } }
      ],
      spec: chair({ family: 'classic', seatW: 0.5, seatD: 0.47, backOffset: 0.045, back: { type: 'dual', pw: 0.205, ph: 0.385 }, headrest: 'cushion', headW: 0.255, headH: 0.147, headGap: 0.054,
        // 조절 기능(형식은 Q1의 rig 설명 참고): 상세페이지의 헤드레스트 72mm, 등받이 상/하 20mm · 좌/우 80mm(양쪽 합계),
        // 틸트 등판 16도 · 좌판 3.5도, 팔걸이 70mm, 좌판 깊이 60mm. 헤드레스트는 젖힌 만큼 더 기울어진다(플렉시블 헤드레스트).
        rig: {
          groups: {
            halfL: { parent: 'dual', slide: [-1, 0, 0], parts: ['D2500 back half x-'], anchors: ['dualback'] },
            halfR: { parent: 'dual', slide: [1, 0, 0], parts: ['D2500 back half x+'] },
            dual: { parent: 'recline', slide: [0, 1, 0], parts: ['D2500 dual back and adjuster'] },
            head: { parent: 'neck', pivot: 'D2500 headrest hinge', parts: ['D2500 flexible head cushion'], anchors: ['headrest'] },
            neck: { parent: 'recline', slide: [0, 0.971, -0.239], parts: ['D2500 curved headrest spine', 'D2500 headrest hinge'] },
            recline: { pivot: [0, 0.365, -0.055], parts: ['D2500 bent rear load support', 'D2500 headrest socket', 'D2500 headrest rail'] },
            armL: { parent: 'seat', slide: [-0.05, 0.97, 0.235], parts: ['D2500 arm slider x-'] },
            armR: { parent: 'seat', slide: [0.05, 0.97, 0.235], parts: ['D2500 arm slider x+'], anchors: ['arm'] },
            cushion: { parent: 'seat', slide: [0, 0, 1], parts: ['D2500 seat cushion', 'D2500 seat backing pan'], anchors: ['seat', 'seatfront'] },
            seat: { pivot: [0, 0.375, -0.03], parts: ['D2500 longitudinal slide plate', 'D2500 seat slide guide', 'D2500 arm-to-pan flange', 'D2500 tapered arm upright'] }
          },
          controls: [
            { key: 'headY', label: '헤드레스트 높이', icon: ICON.headY, min: 0, max: 72, default: 0, follow: true, out: (v) => `${v} mm`, moves: (v) => ({ neck: v / 1000 }) },
            { key: 'backY', label: '등받이 높이', icon: ICON.backY, min: 0, max: 20, default: 0, out: (v) => `${v} mm`, moves: (v) => ({ dual: v / 1000 }) },
            { key: 'backW', label: '등받이 좌우 폭', icon: ICON.backW, min: 0, max: 80, default: 0, out: (v) => `${v} mm`, moves: (v) => ({ halfL: v / 2000, halfR: v / 2000 }) },
            { key: 'tilt', label: '셀프 텐션 틸트', icon: ICON.tilt, min: 0, max: 16, default: 0, follow: true, out: (v) => `등판 ${v}° · 좌판 ${+(v * 3.5 / 16).toFixed(1)}°`, moves: (v) => ({ recline: v, seat: v * 3.5 / 16, head: v }) },
            { key: 'armY', label: '팔걸이 높이', icon: ICON.armY, min: 0, max: 70, default: 0, out: (v) => `${v} mm`, moves: (v) => ({ armL: v / 1000, armR: v / 1000 }) },
            { key: 'seatZ', label: '좌판 깊이', icon: ICON.seatZ, min: 0, max: 60, default: 0, out: (v) => `${v} mm`, moves: (v) => ({ cushion: v / 1000 }) }
          ]
        } }),
      points: [
        { at: 'headrest', t: '자유롭고 유연하게 반응하는 플렉시블 헤드레스트', d: '기둥 앞면의 조절 버튼을 눌러 헤드레스트 높이를 최대 72mm 조절할 수 있습니다. 기댔을 때 자연스럽게 기울어 머리를 지지합니다.', zoom: { th: 8, ph: 85, w: 0.3, h: 0.25, dx: -0.045, dy: -0.055 } },
        { at: 'dualback', t: '듀오백 기술의 결정체 3D 듀오백 서포터', d: '체형에 따라 등받이 위치를 조절할 수 있습니다. 상/하 최대 20mm, 좌/우 최대 80mm까지 조절됩니다.', zoom: { th: 10, ph: 85, w: 0.42, h: 0.47, dx: 0.11 } },
        { at: 'mech', t: '조작이 필요없는 셀프 텐션 틸트', d: '체중에 비례하여 별도의 조작 없이도 틸팅 강도가 자동으로 조절되며, 틸팅 각도는 3단계로 고정할 수 있습니다.', zoom: { th: 55, ph: 91, w: 0.36, h: 0.2, dx: -0.13, dy: 0.02 } },
        { at: 'arm', t: '안정된 자세유지를 위한 팔걸이 높이조절', d: '체형에 맞춰 팔걸이 높낮이를 최대 70mm까지 조절해 손목과 어깨의 부담을 최소화합니다.', zoom: { th: 45, ph: 83, w: 0.27, h: 0.28, dy: -0.07 } },
        { at: 'seatfront', t: '체형에 따라 맞춤 좌판 앞, 뒤 깊이 조절', d: '좌판을 앞뒤로 움직여 체형에 맞게 깊이를 설정합니다. 좌판 깊이는 최대 60mm 조절됩니다.', zoom: { th: 55, ph: 80, w: 0.5, h: 0.24, dx: 0.12 } },
        { at: 'seat', t: '보다 크고 두툼한 고탄성 스폰지 좌판', d: '75mm 두께의 크고 두툼한 스펀지 좌판이 허벅지 끝까지 감싸주어 편안한 착석감을 제공합니다.', zoom: { th: 0, ph: 45, w: 0.52, h: 0.4, dx: -0.1 } },
        { at: 'caster', t: '2중구조 저소음 우레탄 캐스터', d: '3mm 우레탄 처리한 2중 구조 바퀴로 이동 시 소음이 적고 바닥 긁힘을 내지 않습니다.', zoom: { th: 45, ph: 75, w: 0.16, h: 0.13 } }
      ],
      feats: ['플렉시블 2D 헤드레스트', '3D 듀오백 서포터', '셀프 텐션 틸트', '조절형 팔걸이', '좌판 슬라이드', '고탄성 스폰지 좌판', '우레탄 캐스터']
    },
    {
      id: 'd043w', cat: 'chair', sub: '듀얼백', collection: 'DUOBACK STUDY', code: 'D-043W PLUS',
      name: '듀오백 D-043W PLUS 플러스 대학생 책상 독서실 의자',
      tags: ['듀얼백', '썰매형 베이스', '학생'],
      orig: 179000, price: 145000, best: 135000, img: 'shop1_bff33bd556a666cb9020ea4c760a8c44.jpg', pno: 13239, categoryNo: 487,
      // 공식 상세페이지 치수 (mm)
      dims: { W: 540, D: 538, H: 812, note: '공식 상세페이지 기준' },
      options: [
        // 공식 색상: 마린블루 / 카라멜브라운 / 버블그레이 (인조가죽, 화이트 프레임)
        { name: '마린블루', sw: '#5ab5ca', c: studyChairColors('#5ab5ca', '#438f9f') },
        { name: '카라멜브라운', sw: '#d6793c', c: studyChairColors('#d6793c', '#ad5e31') },
        { name: '버블그레이', sw: '#959ea1', c: studyChairColors('#959ea1', '#747d80') }
      ],
      spec: chair({
        family: 'study', seatW: 0.45, seatD: 0.44, seatH: 0.45, base: 'sled', arms: null,
        back: { type: 'dual', pw: 0.18, ph: 0.34 },
        glb: 'assets/models/split-back-chair.glb', glbScale: 0.1,
        glbAnchors: {
          seat: ['Waterfall_seat_|_upholstered_cushion', [0.36, 1, 0.57], [0, 1, 0.5]],
          seatfront: ['Waterfall_seat_|_upholstered_cushion', [0.63, 0.45, 1], [0, 0.1, 1]],
          dualback: ['Left_|_sculpted_back_cushion', [0.45, 0.60, 0.91], [0, 0, 1]],
          base: ['Right_|_bent_sled_tube001', [0.93, 0.06, 0.72], [1, 0.2, 0.4]],
          cover: ['Right_|_sculpted_back_cushion', [0.58, 0.36, 0.96], [0.2, 0, 1]]
        }
      }),
      points: [
        { at: 'seat', t: '두툼해진 쿠션으로 편안함을 더하다', d: '하이팩 좌판에서 쿠션형 좌판으로 디자인을 변경하여 좌판의 편의성과 기능성을 넓혔습니다.', zoom: { th: 20, ph: 50, w: 0.46, h: 0.4 } },
        { at: 'seatfront', t: '간편한 좌판교체로 실용성을 더하다', d: '탈부착이 가능한 좌판으로 손쉽게 청소하고 관리할 수 있습니다.', zoom: { th: 0, ph: 75, w: 0.46, h: 0.2 } },
        { at: 'dualback', t: '인간의 몸을 고려한 3D 듀오백 서포터', d: '두 개의 분리된 등받이가 등과 허리에 밀착되어 작은 움직임까지 놓치지 않고 척추에 가해지는 압력을 줄여주어, 바른 자세를 유지할 수 있도록 도와줍니다.', zoom: { th: 0, ph: 85, w: 0.42, h: 0.36, dx: 0.1 } },
        { at: 'base', t: '인간공학 디자인 고강도 프레임', d: '강성이 뛰어난 스틸 프레임으로 간결하게 설계된 하부 프레임 구조로, 장시간 사용 시에도 녹이 발생하지 않고 광택이 유지되도록 도장 마감했습니다.', zoom: { th: 50, ph: 75, w: 0.4, h: 0.3, dx: -0.1, dy: 0.05 } },
        { at: 'cover', t: '튼튼하고 오염에 강한 인조가죽', d: '오염에 강하고 내구성이 높아 관리가 편리합니다.', zoom: { th: -15, ph: 85, w: 0.22, h: 0.2 } }
      ],
      feats: ['3D 듀오백 서포터', '두툼한 좌판 쿠션', '탈부착 좌판', '고강도 화이트 프레임', '인조가죽']
    },

    /* ===================== 책상 ===================== */
    {
      id: 'db114', cat: 'desk', sub: '일자형책상', collection: 'LIGHT OFFICE', code: 'DB114',
      name: '듀오백 라이트오피스 1400x600 독서실 학생 공부 집중력 대학생 스터디카페 일자형 책상 DB114',
      tags: ['일자형', '학생', '1400×600'],
      // medium 폴더에는 이 사진이 없어서 big 폴더 사진을 쓴다. 최대혜택가 = 2만원 쿠폰 적용가.
      orig: 194000, price: 154000, best: 134000, img: '../big/shop1_32db00910a7ba7e65237ce120f113193.jpg', pno: 13014, categoryNo: 408,
      // 공식 상세페이지 치수 (mm)
      dims: { W: 1400, D: 600, H: 720, note: '공식 상세페이지 기준' },
      // 구매 옵션(상판/다리 색상): 화이트/화이트, 라이트우드/화이트.
      // 화이트 상판은 GLB 상판 윗면 재질만 흰색으로 바꾸고, 옆면 마감은 그대로 둔다.
      options: [
        { name: '화이트 · 화이트', sw: '#f1f1ef', c: { replace: { '상판 원목': '#f2f2f0' } } },
        { name: '라이트우드 · 화이트', sw: '#e6d3b3', c: {} }
      ],
      // 3D: DESK-1400 GLB (단위 ×0.1 = m, 약 140×60×72 cm). 로드 실패 시 W·D·H로 코드 모델을 그린다.
      spec: { kind: 'desk', type: 'fixed', W: 1.4, D: 0.6, H: 0.72,
        glb: 'assets/models/desk-1400.glb', glbScale: 0.1,
        glbAnchors: {
          corner: ['상판_1', [0.99, 1, 0.97], [0.6, 0.6, 1]],
          top: ['상판_1', [0.3, 1, 0.6], [0, 1, 0.35]],
          edge: ['상판_1', [0.62, 0.5, 1], [0, 0, 1]],
          top2: ['상판_1', [0.78, 1, 0.22], [0, 1, 0.2]],
          frame: ['다리_1', [0.5, 0.88, 1], [0, 0, 1]],
          leg: ['다리_3', [1, 0.5, 1], [1, 0, 0.8]],
          foot: ['다리_받침_1', [0.5, 0.5, 1], [-0.2, 0.4, 1]]
        } },
      points: [
        { at: 'corner', t: '독보적인 라운드', d: '라운드 디자인은 부드러운 시각처리로 눈의 피로를 덜어주며, 다칠 위험이 있는 아이가 있더라도 라운드 형태로 안전합니다.', zoom: { th: 35, ph: 50, w: 0.3, h: 0.2, dx: -0.1 } },
        { at: 'top', t: '오염과 스크래치에 강한 LPM 마감', d: '필기구, 생활오염, 음식물 등 다양한 오염에도 간단한 물청소만으로 깔끔히 닦이며 얼룩이 지지 않습니다.', zoom: { th: 0, ph: 45, w: 0.7, h: 0.4 } },
        { at: 'edge', t: 'E0등급 자재와 ABS 엣지 친환경적 마감', d: '새집증후군의 주범인 포름알데히드 방출량이 현저히 낮은 E0등급의 친환경 자재로 냄새 없이 안심하고 사용할 수 있습니다.', zoom: { th: 10, ph: 75, w: 0.3, h: 0.12 } },
        { at: 'top2', t: '견고한 내구성', d: '상판 두께가 두꺼울수록 내구성이 뛰어나며, 23mm 상판을 2mm 두께의 ABS 엣지로 마감했습니다. 안전하중 45kg까지 권장합니다. (하중 테스트 85kg 완료)', zoom: { th: 20, ph: 60, w: 0.7, h: 0.4, dx: -0.1 } },
        { at: 'foot', t: '편리한 수평 조절 글라이더', d: '바닥면이 고르지 않을 때 수평 조절 글라이더로 간편하게 높이를 조절해(최대 1.5cm) 수평을 맞춰주면 흔들리지 않습니다.', zoom: { th: -20, ph: 75, w: 0.14, h: 0.12, dy: 0.02 } },
        { at: 'frame', t: '안정감있는 내구도', d: 'Y자 프레임으로 모니터암 사용이 가능하며, 상판의 휘어짐과 흔들림을 보완하고 내구성이 좋아 장기간 사용할 수 있습니다.', zoom: { th: -25, ph: 88, w: 0.35, h: 0.3, dx: 0.05 } },
        { at: 'leg', t: '튼튼한 철제다리', d: '기존 다리보다 두께를 더 두껍게(두께 2mm, 지름 Ø34) 변경하여 흔들림을 최소화했습니다.', zoom: { th: 40, ph: 85, w: 0.3, h: 0.5 } }
      ],
      feats: ['라운드 디자인', 'LPM 마감 · E0 등급 자재', '23mm 상판 (안전하중 45kg)', '수평 조절 글라이더', 'Y자 프레임 (모니터암 가능)']
    },
    {
      id: 'ronco-single-slim', cat: 'desk', sub: '전동 모션데스크', collection: 'RONCO', code: '롱코 모션데스크',
      name: '롱코 싱글슬림 전동 모션데스크 1000 / 1200 / 1400',
      tags: ['전동 높이조절', '싱글모터', '액세서리 3종'],
      orig: 150000, price: 90000, best: 87300, pno: 20232, categoryNo: 419,
      img: '../big/20260804/7077aab25a004b088c2b2fa16a1d436a.jpg',
      referencePhoto: 'images/ronco-single-slim-reference.png',
      options: [
        { name: '화이트 상판 · 화이트 프레임', sw: '#f1f0ec', c: { top: '#eeede9', frame: '#e7e8e4' } },
        { name: '월넛 상판 · 블랙 프레임', sw: '#796250', c: { top: '#76604f', frame: '#29292b', wood: true } }
      ],
      dims: { D: 600, H: [720, 1180], note: '가로·깊이는 상판 기준 · 상판 두께 15 mm' },
      spec: { kind: 'desk', type: 'motion', family: 'ronco', W: 1.2, D: 0.6, H: 0.94, Hmin: 0.72, Hmax: 1.18,
        frameWidths: { 1000: 860, 1200: 860, 1400: 1065 } },
      points: [
        { at: 'top', t: '15 mm 라운드 상판', d: '가로 1000·1200·1400 mm 중에서 선택할 수 있습니다. 깊이는 모두 600 mm입니다.', zoom: { th: 0, ph: 50, w: 1, h: 0.5, dx: 0.1 } },
        { at: 'control', t: '전동 높이 조작 패널', d: '오른쪽 앞 조작 패널로 높이를 조절합니다. 오른쪽 프레임 아래에 구동 모터가 있습니다.', zoom: { th: 15, ph: 85, w: 0.2, h: 0.1 } },
        { at: 'column', t: '2단 승강 기둥', d: '안쪽 기둥이 바깥쪽 기둥에서 늘어나며 720~1180 mm 범위에서 높이가 바뀝니다.', zoom: { th: 20, ph: 88, w: 0.25, h: 0.4 } },
        { at: 'cup', t: '회전식 컵홀더', d: '상판 아래에 고정하며, 회전시켜 상판 밑으로 넣거나 꺼낼 수 있습니다.', zoom: { th: -20, ph: 75, w: 0.2, h: 0.16 } },
        { at: 'clip', t: '선정리 클립', d: '클립 덮개를 열고 홈 사이에 케이블을 끼워 정리할 수 있습니다.', zoom: { th: 180, ph: 95, w: 0.2, h: 0.14 } },
        { at: 'hook', t: '탈부착 가방걸이', d: '좌우 프레임에 옮겨 달아 가방이나 헤드폰을 걸 수 있습니다.', zoom: { th: 15, ph: 90, w: 0.16, h: 0.18 } }
      ],
      feats: ['싱글모터 전동 높이조절', '720~1180 mm 높이 범위', '15 mm 라운드 상판', '컵홀더 · 선정리 클립 · 가방걸이']
    },
    {
      id: 'ls1', cat: 'desk', sub: '사이드테이블', collection: 'LIGHT OFFICE', code: 'LS1',
      name: '듀오백 라이트오피스 와이드 사이드테이블 LS1 높이조절 90도 각도조절',
      tags: ['사이드테이블', '각도조절', '내일출발'],
      orig: 139000, price: 99000, best: 94000, img: '20260724/5535bae264eeb909d389f1a4045f3678.jpg', pno: 20218, categoryNo: 448,
      // 공식 상세페이지 치수 (mm)
      dims: { W: 700, D: 400, H: [670, 1070], note: '공식 규격표 기준 · 시뮬레이션은 작동 안내 범위 적용' },
      // 구매 옵션 색상: 화이트 한 가지. 3D는 GLB의 아이보리 화이트 재질을 그대로 쓴다.
      // (c.top·c.frame은 GLB를 못 불러와 코드 모델로 그릴 때만 쓰인다)
      options: [
        { name: '화이트', sw: '#ebe4d5', c: { top: '#ebe4d6', frame: '#e1dacb' } }
      ],
      // 3D: SIDE-TABLE-700 GLB (단위 ×0.1 = m, 커피잔·펼친 책 소품 포함). 로드 실패 시 아래 W·D·H로 코드 모델을 그린다.
      spec: { kind: 'desk', type: 'side', W: 0.7, D: 0.4, H: 0.69, Hmin: 0.69, Hmax: 1.05,
        glb: 'assets/models/side-table-700.glb', glbScale: 0.1,
        // 포인트 위치: [부품 이름, 부품 박스 안 비율(x,y,z), 바깥 방향]
        glbAnchors: {
          top: ['왼쪽_기울임_판', [0.5, 0.5, 0.5], [0, 0.55, 0.84]],
          edge: ['오른쪽_고정_판', [0.92, 1, 0.94], [0.5, 0.6, 1]],
          blocker: ['책_받침대', [0.3, 1, 0.5], [0, 0.6, 1]],
          column: ['높이_조절_레버001', [0.7, 0.43, 0.66], [0.7, 0, 1]],
          base: ['오른쪽_발', [0.5, 1, 0.35], [0.4, 1, 0.3]],
          caster: ['왼쪽_발_끝_캡', [0.5, 0.5, 0.5], [-0.3, 0.4, 1]]
        },
        // 각도 시뮬레이션: 상판이 맞닿는 쪽의 회전축을 0~90°로 돌린다. GLB의 초기 각도는 58°다.
        glbTilt: { hinge: '기울임_축', min: 0, max: 90, default: 58, label: '왼쪽 플립업 상판',
          anchors: ['top', 'blocker'] },
        glbLift: { baseHeight: 0.67, column: '기둥_위', columnLength: 0.515,
          parts: ['기울임_축', '경첩_관', '경첩_관001', '경첩_받침쇠', '경첩_받침쇠001',
            '상판_회전축_지지대', '기둥_머리', '높이_조절_레버001', '레버_축', '로고_판', '오른쪽_고정_판',
            '오른쪽_판_밑_가로_레일', '오른쪽_판_밑_가로_레일001', '오른쪽_판_밑_레일', '오른쪽_판_밑_레일001', '커피잔'],
          anchors: ['edge', 'column'] },
        rig: {
          groups: { blocker: { node: '받침대_축', slide: [0, 1, 0], anchors: ['blocker'] } },
          controls: [{ key: 'blocker', label: '블로커', icon: ICON.blocker, default: 1, follow: true,
            toggle: ['내림', '올림'], action: ['블로커 올리기', '블로커 내리기'], moves: (v) => ({ blocker: -0.009 + 0.019 * v }) }]
        } },
      points: [
        { at: 'top', t: '각도 조절 더블 서페이스 상판', d: '왼쪽 상판은 오른쪽 고정 상판과 만나는 쪽의 축을 중심으로 0~90° 기울어집니다. 앞쪽은 내려가고 뒤쪽은 올라오며, 오른쪽 상판은 수평을 유지합니다.', zoom: { th: -10, ph: 65, w: 0.55, h: 0.4 } },
        { at: 'edge', t: '방수처리 마감 & 안전한 라운드 모서리', d: '물이나 음료가 묻어도 쉽게 닦아낼 수 있도록 방수 코팅으로 마감했고, 상판 모서리는 날카롭지 않게 라운드형으로 마감해 오가다 부딪혀도 다칠 위험이 적습니다.', zoom: { th: 30, ph: 55, w: 0.25, h: 0.18, dx: -0.06 } },
        { at: 'blocker', t: '앞쪽 알루미늄 책받침', d: '왼쪽 상판 앞쪽의 블로커를 올리면 책이나 태블릿이 미끄러지는 것을 막아줍니다. 3D 화면에서 블로커를 올리거나 내려 볼 수 있습니다.', zoom: { th: 0, ph: 70, w: 0.4, h: 0.16 } },
        { at: 'column', t: '가스 스프링 높이 조절 레버', d: '오른쪽 고정 상판 바깥쪽 아래에 레버가 달려 있습니다. 레버를 올리면 상판이 올라가고, 레버를 올린 채 상판을 누르면 내려갑니다. 작동 안내 범위는 69~105 cm입니다.', zoom: { th: 35, ph: 85, w: 0.29, h: 0.23, dx: -0.04 } },
        { at: 'base', t: '견고함과 수납력을 모두 갖춘 베이스', d: '스틸 프레임에 I-Beam 구조를 적용해 높이를 최대로 올려도 흔들림이 없고, 플랫한 베이스는 가구 아래로 쏙 들어가 공간을 효율적으로 쓸 수 있습니다. (최대 하중 8kg)', zoom: { th: 30, ph: 60, w: 0.35, h: 0.3 } },
        { at: 'caster', t: '안전하고 깔끔한 히든 캐스터', d: '바퀴가 외부로 노출되지 않는 히든 캐스터로 깔끔하고, 반려동물과 함께 생활하는 공간에서도 안심하고 사용할 수 있습니다.', zoom: { th: -20, ph: 75, w: 0.16, h: 0.12 } }
      ],
      feats: ['각도 조절 더블 서페이스 상판', '방수 마감 · 라운드 모서리', '알루미늄 블로커', '가스 스프링 높이조절', 'I-Beam 스틸 베이스', '히든 캐스터']
    },
    {
      id: 'cf083b2d2', cat: 'desk', sub: '수납책장', label: 'CABINET', collection: 'LIGHT OFFICE', code: 'CF083B2D2',
      name: '듀오백 라이트오피스 CF083B2D2 3단 2도어 거실 서재 수납장 책장 B',
      tags: ['수납책장', '2도어', '무료시공'],
      // medium 폴더에는 이 사진이 없어서 big 폴더 사진을 쓴다.
      orig: 276000, price: 229000, best: null, img: '../big/20260401/698a5623cf08ed3099e51ac1c84100c2.jpg', pno: 13005, categoryNo: 451,
      // 구매 옵션: 책장 색상 화이트 한 가지 × 도어 색상 화이트 / 라이트우드.
      // 화이트 도어는 앞·뒷면만 흰색, 옆 마구리는 원목.
      options: [
        { name: '화이트 도어', sw: '#f3f3f1', c: { faces: { mats: ['Natural maple | left veneer', 'Natural maple | right veneer'], color: '#f3f3f1', axis: 'z' } } },
        { name: '라이트우드 도어', sw: '#e6d3b3', c: {} }
      ],
      // 제품 도면 치수 (mm): 800 × 300 × 1058
      dims: { W: 800, D: 300, H: 1058, note: '제품 도면 기준' },
      // 3D: MAPLE-CABINET GLB (단위 ×0.1 = m, 약 80×30×106 cm). 로드 실패 시 W·D·H 상자로 대체.
      spec: { kind: 'desk', type: 'cabinet', W: 0.8, D: 0.3, H: 1.06,
        glb: 'assets/models/maple-cabinet.glb', glbScale: 0.1,
        // 원본 메이플 텍스처가 사진보다 회색빛이라 따뜻한 톤을 곱한다 (사진 도어 평균 #e5d4b5 기준).
        glbTint: { 'Natural maple': '#ffdfa3' },
        glbAnchors: {
          door: ['Left_flush_maple_slab', [0.45, 0.5, 1], [0, 0, 1]],
          frame: ['Right_front_upright', [0.5, 0.55, 1], [0.7, 0, 1]],
          handle: ['Right_flush_maple_slab', [0.06, 0.8, 1], [0, 0, 1]]
        },
        // 도어 열림·닫힘(형식은 Q1의 rig 설명 참고). turn: 'y'는 세로축 회전이고, 축은 문짝 바깥쪽 뒤 모서리라 열려도 옆판과 겹치지 않는다.
        rig: {
          groups: {
            doorL: { pivot: [-0.3985, 0, 0.132], turn: 'y', parts: ['Left_door_'], anchors: ['door'] },
            doorR: { pivot: [0.3985, 0, 0.132], turn: 'y', parts: ['Right_door_'], anchors: ['handle'] }
          },
          controls: [
            // toggle: 슬라이더 대신 두 상태(0, 1)를 오가는 버튼을 쓴다. toggle은 상태 이름, action은 그 상태에서 누르면 할 일.
            // frame: 열린 문짝까지 화면에 들어오도록 맞춤 크기(배율)와 가운데(앞으로 m)를 옮긴다.
            { key: 'door', label: '도어', icon: ICON.door, toggle: ['닫힘', '열림'], action: ['도어 열기', '도어 닫기'], default: 0,
              frame: (v) => ({ grow: 1 + 0.17 * v, z: 0.15 * v }), moves: (v) => ({ doorL: -105 * v, doorR: 105 * v }) }
          ]
        },
        // 문을 열면 보이는 책 (assets/shelf-books.js). x0~x1: 안쪽 폭, y: 선반 윗면, z: 책등 위치. 책: [두께, 높이, 깊이(mm), 표지, 글자, 제목]
        books: [
          { x0: -0.382, x1: 0.382, y: 0.380, z: 0.094, angle: 9,
            left: [[34, 246, 180, '#26282b', '#e9e6df', 'FORM & LINE'], [38, 252, 185, '#63676a', '#f4f3ef', 'OBJECTS'], [30, 240, 175, '#c9c2b6', '#3a3733', 'PAPER'], [40, 256, 190, '#eeece6', '#2b2c2e', 'LIVING SPACE'], [32, 250, 180, '#1f2124', '#d9c27a', 'ARCHIVE 01'], [36, 244, 180, '#dcd8cf', '#34322f', 'MATERIAL']],
            lean: [[24, 236, 170, '#2a2b2d', '#c8a877', 'SKETCH'], [24, 234, 170, '#b98f5e', '#2a2520', 'WOOD'], [26, 238, 172, '#26272a', '#c8a877', 'NOTES']],
            right: [[40, 222, 175, '#f1efea', '#222326', 'QUIET HOME'], [30, 250, 180, '#232528', '#efece5', 'LIGHT']] },
          { x0: -0.382, x1: 0.382, y: 0.038, z: 0.094,
            left: [[30, 244, 180, '#1f2123', '#f0ede6', 'ATLAS'], [34, 250, 180, '#3a3c3f', '#e3c94f', 'DAILY WORK'], [28, 238, 175, '#232427', '#e3c94f', 'TYPE'], [36, 256, 190, '#c7bfae', '#2d2a26', 'SEASONS'], [32, 252, 185, '#f0eee9', '#2b2c2e', 'COLOUR'], [40, 248, 185, '#e2dfd8', '#333130', 'ROOM NOTES'], [28, 240, 175, '#56635b', '#f5f4f0', 'GARDEN'], [42, 254, 190, '#f3f2ee', '#1e1f21', 'DISCOVERIES'], [34, 246, 180, '#6f7274', '#f2f0ea', 'TRAVEL'], [30, 242, 178, '#1d1f21', '#eeeae2', 'ARCHIVE 02'], [32, 236, 172, '#2b2d30', '#d8d3c8', 'KITCHEN'], [38, 214, 165, '#ebe8e1', '#2f2d2b', 'SMALL ROOMS']],
            angle: 12, lean: [[26, 222, 168, '#b3a58c', '#2a2622', 'CRAFT']] }
        ] },
      // 포인트 문구: duoback.co.kr 상품 상세(product_no=13005) 소개 내용
      points: [
        { at: 'door', t: '프라이빗 도어수납장', d: '도어를 통해 수납된 물건을 프라이빗하게 보관할 수 있고, 수납된 물건이 보이지 않아 깔끔한 분위기를 유지합니다.', zoom: { th: 0, ph: 84, w: 0.95, h: 0.76, dx: 0.2, dock: 'top' } },
        { at: 'frame', t: '개방형 프레임장', d: '4면이 오픈된 개방형 프레임장으로 다양한 공간과 쓰임새에 맞게 제품을 올려두고 나만의 공간을 연출할 수 있습니다.', zoom: { th: 35, ph: 80, w: 0.6, h: 0.7, dx: -0.2 } },
        { at: 'handle', t: '핸들리스 디자인 도어', d: '손잡이가 없는 핸들리스 디자인으로 외관이 깔끔하고 동선에 방해가 되지 않아 사용이 편리합니다.', zoom: { th: 0, ph: 88, w: 0.35, h: 0.3 } }
      ],
      feats: ['프라이빗 도어수납장', '4면 개방형 프레임장', '핸들리스 디자인 도어', 'LPM 마감 · E0 등급 자재', '선반 안전하중 20kg', '무료시공']
    }
  ];
  // Both the product studio and photo review use this same fitted Q1 spec.
  const q1 = window.PRODUCTS.find(p => p.id === 'q1');
  if (window.Q1_FIT) q1.spec = { ...q1.spec, ...window.Q1_FIT.spec,
    back: { ...q1.spec.back, ...window.Q1_FIT.spec.back } };
})();
