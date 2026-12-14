import type { DifficultyMode, GraphicsQuality, Language, WorldItemKind, ZoneId } from './types';

export interface LocalizationBundle {
  intro: {
    presents: string;
    skipHint: string;
    advisoryBadge: string;
    advisoryTitle: string;
    advisoryBody: string;
    advisoryHeadphones: string;
    advisorySkipHint: string;
  };
  orientation: {
    title: string;
    subtitle: string;
  };
  menu: {
    archiveTag: string;
    fastestEscape: string;
    headphones: string;
    audioOn: string;
    audioOff: string;
    mainTitle: string;
    subTitleTag: string;
    tagline: string;
    portraitHint: string;
    continueGame: string;
    savedProgress: (genLit: number, total: number, timeStr: string) => string;
    newGame: string;
    difficulty: string;
    difficultyLabels: Record<DifficultyMode, string>;
    graphics: string;
    graphicsLabels: Record<GraphicsQuality, string>;
    guide: string;
    normalObjective: string;
    nightmareObjective: string;
    touchOn: string;
    touchOff: string;
  };
  guide: {
    kicker: string;
    title: string;
    close: string;
    zeroHudWarning: string;
    story: string;
    pcTitle: string;
    pcControls: [string, string][];
    mobileTitle: string;
    mobileControls: [string, string][];
    touchToggleLabel: string;
    enabled: string;
    disabled: string;
  };
  pause: {
    headerTitle: string;
    title: string;
    keysLabel: string;
    sensitivityLabel: string;
    audioOn: string;
    audioOff: string;
    touchLabel: string;
    resume: string;
    restart: string;
    mainMenu: string;
  };
  gameover: {
    tag: string;
    title: string;
    killedByEel: string;
    killedByNurse: string;
    killedByShark: string;
    survivalTime: string;
    keysCollected: string;
    retry: string;
    menu: string;
  };
  victory: {
    tag: string;
    title: string;
    subtitle: string;
    escapeTime: string;
    bestTime: string;
    playAgain: string;
    menu: string;
  };
  hud: {
    tapPrefix: string;
    clickPrefix: string;
    rotateLandscape: string;
    emptySlot: string;
    itemNames: {
      flashlight: string;
      battery: string;
      key: string;
      masterKey: string;
      bottle: string;
      eraser: string;
      flare: string;
    };
  };
  mobile: {
    bag: string;
    map: string;
    throw: string;
    flare: string;
    on: string;
    off: string;
    crouch: string;
    hide: string;
  };
  prompts: {
    checkReception: string;
    noFlashlight: string;
    batteryEmptyReload: string;
    batteryDepleted: string;
    findFlashlightFirst: string;
    noSpareBatteries: string;
    flashlightFull: string;
    batteryReloaded: string;
    flashlightAcquired: string;
    batteryAcquired: string;
    allKeysFound: string;
    keyProgress: (collected: number, total: number) => string;
    masterKeyAcquired: string;
    generatorLit: (lit: number, total: number) => string;
    allGeneratorsLit: string;
    gateReady: string;
    flareAcquired: (count: number) => string;
    flareThrown: string;
    flareRepelled: string;
    noFlares: string;
    throwableAcquired: (kind: 'bottle' | 'eraser') => string;
    noThrowables: string;
    curfewAlert: string;
    curfewEnded: string;
    mapHint: string;
    zoneNames: Record<ZoneId, string>;
    activateGeneratorPrompt: (index: number) => string;
    generatorAlreadyOn: string;
    openMainGatePrompt: string;
    elevatorLocked: (remainingGen: number, hasKey?: boolean) => string;
    interactLabels: Record<WorldItemKind, string>;
  };
}

export const I18N: Record<Language, LocalizationBundle> = {
  vi: {
    intro: {
      presents: 'TRÂN TRỌNG GIỚI THIỆU',
      skipHint: 'NHẤP HOẶC NHẤN SPACE ĐỂ BỎ QUA',
      advisoryBadge: '18+',
      advisoryTitle: 'KHUYẾN CÁO 18+ • NỘI DUNG BẠO LỰC & KINH DỊ',
      advisoryBody:
        'Trò chơi có chứa hình ảnh bạo lực, máu me rùng rợn, yếu tố kinh dị tâm lý nặng và âm thanh giật mình cường độ cao. Không dành cho người dưới 18 tuổi, người yếu tim hoặc nhạy cảm với ánh sáng nhấp nháy.',
      advisoryHeadphones: 'ĐEO TAI NGHE & TẮT ĐÈN PHÒNG ĐỂ CÓ TRẢI NGHIỆM TỐT NHẤT',
      advisorySkipHint: 'NHẤP HOẶC NHẤN SPACE ĐỂ TIẾP TỤC',
    },
    orientation: {
      title: 'BẮT BUỘC XOAY NGANG MÀN HÌNH',
      subtitle: 'Vui lòng xoay ngang thiết bị sang chế độ Landscape để tiếp tục trải nghiệm.',
    },
    menu: {
      archiveTag: 'HỒ SƠ BỆNH ÁN #1998 // QUẦN THỂ BỎ HOANG 300M',
      fastestEscape: 'KỶ LỤC THOÁT HIỂM',
      headphones: 'KHUYÊN DÙNG TAI NGHE ĐỂ TRẢI NGHIỆM TỐT NHẤT',
      audioOn: 'ÂM THANH: BẬT',
      audioOff: 'ÂM THANH: TẮT',
      mainTitle: 'KHU BỆNH ÁN BỎ HOANG',
      subTitleTag: 'THE SLITHERING WARD • THẾ GIỚI MỞ',
      tagline: 'GIỮ IM LẶNG • ĐỪNG NHÌN XUỐNG ĐẤT',
      portraitHint: 'Xoay ngang điện thoại để có góc nhìn rộng nhất',
      continueGame: 'TIẾP TỤC',
      savedProgress: (genLit, total, timeStr) =>
        `MÁY PHÁT ${genLit}/${total} • ${timeStr}`,
      newGame: 'CHƠI MỚI',
      difficulty: 'ĐỘ KHÓ',
      difficultyLabels: {
        normal: 'BÌNH THƯỜNG',
        nightmare: 'ÁC MỘNG',
      },
      graphics: 'ĐỒ HỌA',
      graphicsLabels: {
        performance: 'MƯỢT (MOBILE)',
        balanced: 'CÂN BẰNG',
        ultra: 'SIÊU THỰC (UE5)',
      },
      guide: 'HƯỚNG DẪN SINH TỒN',
      normalObjective:
        'BẬT 3 MÁY PHÁT ĐIỆN & TÌM CHÌA KHÓA TỔNG QUA 4 KHU VỰC ĐỂ MỞ CỔNG CHÍNH.',
      nightmareObjective:
        'ÁC MỘNG: 3 THỰC THỂ SĂN ĐỘC LẬP • GIỜ GIỚI NGHIÊM KHẮC NGHIỆT • PIN CẠN NHANH.',
      touchOn: 'CẢM ỨNG: BẬT',
      touchOff: 'CẢM ỨNG: TẮT',
    },
    guide: {
      kicker: 'CẨM NANG SINH TỒN // 4 KHU VỰC MỞ',
      title: 'HƯỚNG DẪN SINH TỒN',
      close: 'ĐÃ HIỂU',
      zeroHudWarning:
        'KHÔNG HUD HỖ TRỢ — DÙNG BẢN ĐỒ GIẤY [M] & ĐÈN PIN ĐỂ TỰ ĐỊNH VỊ TRONG ĐÊM',
      story:
        'Khu bệnh viện dã chiến bị niêm phong từ 1998 gồm 4 khu thông nhau: Bệnh Viện Trung Tâm (Nữ Y Tá), Hầm Ngập Nước & Nhà Xác (Cá Mập Trắng Đỏ), Sân Thông & Bãi Xe Cứu Thương 115 (Lươn Khổng Lồ), và Cổng Chính phía Nam. Hãy bật 3 Máy Phát Điện, tìm Chìa Khóa Tổng và ném Pháo Sáng Đỏ để sống sót qua Giờ Giới Nghiêm.',
      pcTitle: 'ĐIỀU KHIỂN PC',
      pcControls: [
        ['W A S D', 'Di chuyển tự do 4 khu vực'],
        ['Chuột / Shift', 'Xoay 360° / Chạy nước rút'],
        ['M', 'Giơ Bản Đồ Giấy vẽ tay'],
        ['E / Nhấp trái', 'Nhặt đồ / Bật Máy Phát / Mở Cổng'],
        ['F / 1', 'Bật tắt Đèn Pin (soi Bản Đồ)'],
        ['G / Chuột phải', 'Ném Chai / Giẻ đánh lạc hướng'],
        ['R / 5', 'Ném Pháo Sáng Đỏ (xua quái 6s)'],
        ['C / Ctrl / Q-E', 'Ngồi thấp (chui Xe 115) / Nghiêng'],
        ['Tab / 2', 'Mở Túi Đồ / Thay Pin'],
      ],
      mobileTitle: 'ĐIỀU KHIỂN CẢM ỨNG',
      mobileControls: [
        ['Nửa trái màn hình', 'Joystick di chuyển & chạy'],
        ['Nửa phải màn hình', 'Vuốt nhìn 360° thuần túy'],
        ['Nút Bản Đồ', 'Giơ / hạ Bản Đồ Giấy'],
        ['Nút Tay / Dùng', 'Nhặt đồ / Bật Máy Phát / Mở Cổng'],
        ['Nút Pháo Sáng', 'Ném Pháo Sáng Đỏ xua Cá Mập & Lươn'],
        ['Nút Ngồi (góc phải)', 'Cúi thấp trốn vào Xe Cứu Thương'],
      ],
      touchToggleLabel: 'CHẾ ĐỘ CẢM ỨNG',
      enabled: 'BẬT',
      disabled: 'TẮT',
    },
    pause: {
      headerTitle: 'TẠM DỪNG · TỰ ĐỘNG LƯU',
      title: 'TẠM DỪNG',
      keysLabel: 'MÁY PHÁT ĐIỆN',
      sensitivityLabel: 'ĐỘ NHẠY XOAY GÓC NHÌN',
      audioOn: 'ÂM THANH: BẬT',
      audioOff: 'ÂM THANH: TẮT',
      touchLabel: 'CẢM ỨNG',
      resume: 'TIẾP TỤC',
      restart: 'CHƠI LẠI',
      mainMenu: 'MÀN HÌNH CHÍNH',
    },
    gameover: {
      tag: 'MẤT TÍN HIỆU SINH TỒN',
      title: 'ĐÃ TỬ NẠN',
      killedByEel: 'BỊ LƯƠN KHỔNG LỒ ĐẦU NGƯỜI NUỐT CHỬNG TRONG MÀN SƯƠNG.',
      killedByNurse: 'BỊ NỮ Y TÁ VẶN VẸO ĐOẠT MẠNG BẰNG CƯA XƯƠNG.',
      killedByShark: 'BỊ CÁ MẬP TRẮNG ĐỎ XÉ XÁC DƯỚI LÀN NƯỚC ĐEN.',
      survivalTime: 'THỜI GIAN SỐNG',
      keysCollected: 'MÁY PHÁT ĐÃ BẬT',
      retry: 'THỬ LẠI',
      menu: 'MÀN HÌNH CHÍNH',
    },
    victory: {
      tag: 'CỔNG CHÍNH ĐÃ MỞ',
      title: 'ĐÃ THOÁT HIỂM',
      subtitle: 'Cánh cổng sắt khu bệnh viện mở tung vào màn sương đêm. Bạn đã sống sót.',
      escapeTime: 'THỜI GIAN THOÁT',
      bestTime: 'KỶ LỤC NHANH NHẤT',
      playAgain: 'CHƠI LẠI',
      menu: 'MÀN HÌNH CHÍNH',
    },
    hud: {
      tapPrefix: 'CHẠM',
      clickPrefix: 'E / NHẤP',
      rotateLandscape: 'Xoay ngang máy để chơi mượt hơn',
      emptySlot: 'TRỐNG',
      itemNames: {
        flashlight: 'ĐÈN PIN',
        battery: 'PIN DỰ PHÒNG',
        key: 'CHÌA TỔNG',
        masterKey: 'CHÌA TỔNG',
        bottle: 'CHAI THỦY TINH',
        eraser: 'GIẺ LAU BẢNG',
        flare: 'PHÁO SÁNG ĐỎ',
      },
    },
    mobile: {
      bag: 'TÚI',
      map: 'BẢN ĐỒ',
      throw: 'NÉM',
      flare: 'PHÁO',
      on: 'BẬT',
      off: 'TẮT',
      crouch: 'Ngồi xuống',
      hide: 'Đứng dậy',
    },
    prompts: {
      checkReception: 'Lấy đèn pin trên bàn tiếp đón. Bật 3 máy phát & tìm Chìa Khóa Tổng...',
      noFlashlight: 'Chưa có đèn pin! Hãy kiểm tra bàn tiếp đón.',
      batteryEmptyReload: 'Hết pin! Bấm [2] hoặc mở Túi để thay pin mới.',
      batteryDepleted: 'Đèn pin đã cạn sạch pin...',
      findFlashlightFirst: 'Cần tìm Đèn Pin trước!',
      noSpareBatteries: 'Không còn pin dự phòng!',
      flashlightFull: 'Pin đèn vẫn gần đầy.',
      batteryReloaded: 'Đã lắp pin dự phòng!',
      flashlightAcquired: 'Đã lấy Đèn Pin — bấm [F] bật/tắt (dùng soi Bản Đồ [M]).',
      batteryAcquired: 'Đã nhặt Pin Dự Phòng (+1). Bấm [2] để thay.',
      allKeysFound: 'ĐÃ TÌM THẤY CHÌA KHÓA TỔNG CỔNG CHÍNH!',
      keyProgress: (c, t) => `MÁY PHÁT ĐIỆN HOẠT ĐỘNG (${c}/${t})`,
      masterKeyAcquired: 'ĐÃ NHẶT CHÌA KHÓA TỔNG CỔNG CHÍNH!',
      generatorLit: (lit, total) => `MÁY PHÁT ĐIỆN ĐÃ CHẠY (${lit}/${total})!`,
      allGeneratorsLit: 'CẢ 3 MÁY PHÁT ĐÃ SÁNG! Hãy mang Chìa Khóa Tổng ra CỔNG CHÍNH phía Nam!',
      gateReady: 'ĐỦ ĐIỆN & CHÌA KHÓA! Tiến về CỔNG CHÍNH phía Nam để thoát ra!',
      flareAcquired: (count) =>
        `Đã nhặt Pháo Sáng Đỏ (x${count}). Bấm [R] hoặc [5] để ném xua Cá Mập & Lươn.`,
      flareThrown: 'Đã châm Pháo Sáng Đỏ!',
      flareRepelled: 'Ánh pháo sáng đỏ làm quái vật hoảng loạn tháo chạy!',
      noFlares: 'Không còn Pháo Sáng Đỏ!',
      throwableAcquired: (kind) =>
        kind === 'bottle'
          ? 'Đã nhặt Chai Thủy Tinh. Bấm [G] / Chuột Phải để ném dụ.'
          : 'Đã nhặt Giẻ Lau Bảng. Bấm [G] / Chuột Phải để ném dụ.',
      noThrowables: 'Không còn chai hay giẻ để ném!',
      curfewAlert: 'LOA PA: ĐÃ ĐẾN GIỜ GIỚI NGHIÊM — CHUI NGAY VÀO XE CỨU THƯƠNG HOẶC TỦ!',
      curfewEnded: 'LOA PA: ĐỢT TUẦN TRA GIỜ GIỚI NGHIÊM TẠM LẮNG XUỐNG.',
      mapHint: 'Bản đồ giấy [M] — bật đèn pin [F] để nhìn rõ hơn.',
      zoneNames: {
        hospital: 'BỆNH VIỆN TRUNG TÂM',
        culvert: 'HẦM NGẬP NƯỚC & NHÀ XÁC',
        courtyard: 'SÂN THÔNG & BÃI XE 115',
        gate: 'TRẠM ĐIỆN & CỔNG CHÍNH',
      },
      activateGeneratorPrompt: (idx) => `Khởi động Máy Phát Điện #${idx}`,
      generatorAlreadyOn: 'Máy phát điện này đã hoạt động ổn định.',
      openMainGatePrompt: 'Mở Cổng Chính Thoát Khỏi Khu Bệnh Án!',
      elevatorLocked: (remGen, hasKey = false) =>
        `Cổng Chính Khóa · Cần ${remGen} máy phát${hasKey ? '' : ' + Chìa Khóa Tổng'}`,
      interactLabels: {
        flashlight: 'Lấy Đèn Pin',
        battery: 'Nhặt Pin Dự Phòng',
        key: 'Nhặt Chìa Khóa',
        master_key: 'Lấy Chìa Khóa Tổng Cổng Chính',
        flare: 'Nhặt Pháo Sáng Đỏ',
        bottle: 'Nhặt Chai Thủy Tinh',
        eraser: 'Nhặt Giẻ Lau Bảng',
      },
    },
  },
  en: {
    intro: {
      presents: 'PRESENTS',
      skipHint: 'CLICK OR PRESS SPACE TO SKIP',
      advisoryBadge: '18+',
      advisoryTitle: 'MATURE 18+ • EXTREME HORROR & VIOLENCE ADVISORY',
      advisoryBody:
        'This game contains graphic violence, disturbing gore, intense psychological horror, and high-volume sudden audio scares. Not suitable for players under 18, individuals with heart conditions, or sensitivity to flashing lights.',
      advisoryHeadphones: 'WEAR HEADPHONES & TURN OFF ROOM LIGHTS FOR THE BEST EXPERIENCE',
      advisorySkipHint: 'CLICK OR PRESS SPACE TO CONTINUE',
    },
    orientation: {
      title: 'LANDSCAPE ORIENTATION REQUIRED',
      subtitle: 'Please rotate your device horizontally to Landscape mode to continue.',
    },
    menu: {
      archiveTag: 'CASE FILE #1998 // 300M SEALED MEDICAL COMPOUND',
      fastestEscape: 'FASTEST ESCAPE',
      headphones: 'HEADPHONES STRONGLY RECOMMENDED',
      audioOn: 'AUDIO: ON',
      audioOff: 'AUDIO: OFF',
      mainTitle: 'THE SLITHERING WARD',
      subTitleTag: 'KHU BỆNH ÁN BỎ HOANG • OPEN COMPOUND',
      tagline: 'STAY QUIET • DO NOT LOOK DOWN',
      portraitHint: 'Rotate to landscape for the widest field of view',
      continueGame: 'CONTINUE',
      savedProgress: (genLit, total, timeStr) =>
        `GENERATORS ${genLit}/${total} • ${timeStr}`,
      newGame: 'NEW GAME',
      difficulty: 'DIFFICULTY',
      difficultyLabels: {
        normal: 'NORMAL',
        nightmare: 'NIGHTMARE',
      },
      graphics: 'GRAPHICS',
      graphicsLabels: {
        performance: 'SMOOTH (MOBILE)',
        balanced: 'BALANCED',
        ultra: 'ULTRA (UE5)',
      },
      guide: 'SURVIVAL GUIDE',
      normalObjective:
        'POWER 3 GENERATORS & FIND THE GATE MASTER KEY ACROSS 4 ZONES TO ESCAPE.',
      nightmareObjective:
        'NIGHTMARE: INDEPENDENT HUNTERS • HARSH CURFEW SWEEPS • FAST DRAIN.',
      touchOn: 'TOUCH: ON',
      touchOff: 'TOUCH: OFF',
    },
    guide: {
      kicker: 'FIELD SURVIVAL MANUAL // 4 OPEN ZONES',
      title: 'SURVIVAL GUIDE',
      close: 'UNDERSTOOD',
      zeroHudWarning:
        'ZERO HUD — RAISE THE HANDHELD PAPER MAP [M] WITH YOUR FLASHLIGHT TO NAVIGATE',
      story:
        'A 300m sealed medical complex connects 4 explorable zones: Central Hospital (Twisted Nurse), Flooded Culvert & Morgue (Crimson Shark), Misty Pine Courtyard & Ambulance 115 Lot (Giant Eel), and South Main Gate Watchtower. Start 3 Generators, find the Gate Master Key, and throw Red Flares to survive Curfew.',
      pcTitle: 'PC CONTROLS',
      pcControls: [
        ['W A S D', 'Explore all 4 compound zones'],
        ['Mouse / Shift', '360° look / Sprint'],
        ['M', 'Raise handheld Paper Map'],
        ['E / Left-Click', 'Pick up / Start Generator / Open Gate'],
        ['F / 1', 'Flashlight toggle (lights Paper Map)'],
        ['G / Right-Click', 'Throw Bottle / Eraser distraction'],
        ['R / 5', 'Throw Red Flare (repels monsters 6s)'],
        ['C / Ctrl / Q-E', 'Crouch inside Ambulances / Lean'],
        ['Tab / 2', 'Open Bag / Swap Battery'],
      ],
      mobileTitle: 'TOUCH CONTROLS',
      mobileControls: [
        ['Left Screen Drag', 'Move & Sprint Joystick'],
        ['Right Screen Drag', 'Pure 360° Camera Look'],
        ['Map Button', 'Raise / Lower Paper Map'],
        ['Hand / Use Button', 'Pick up / Start Generator / Open Gate'],
        ['Flare Button', 'Throw Red Flare to repel Shark & Eel'],
        ['Bottom-Right Btn', 'Crouch inside Ambulance 115 bays'],
      ],
      touchToggleLabel: 'TOUCH MODE',
      enabled: 'ON',
      disabled: 'OFF',
    },
    pause: {
      headerTitle: 'PAUSED · AUTO-SAVED',
      title: 'PAUSED',
      keysLabel: 'POWER GENERATORS',
      sensitivityLabel: 'LOOK SENSITIVITY',
      audioOn: 'AUDIO: ON',
      audioOff: 'AUDIO: OFF',
      touchLabel: 'TOUCH',
      resume: 'RESUME',
      restart: 'RESTART',
      mainMenu: 'MAIN MENU',
    },
    gameover: {
      tag: 'SIGNAL LOST',
      title: 'TERMINATED',
      killedByEel: 'DEVOURED BY THE GIANT HUMAN-HEADED EEL IN THE MIST.',
      killedByNurse: 'TAKEN BY THE TWISTED NURSE IN THE DARK.',
      killedByShark: 'MAULED BY THE CRIMSON GREAT WHITE SHARK.',
      survivalTime: 'SURVIVAL TIME',
      keysCollected: 'GENERATORS ONLINE',
      retry: 'TRY AGAIN',
      menu: 'MAIN MENU',
    },
    victory: {
      tag: 'MAIN GATE UNLOCKED',
      title: 'ESCAPED',
      subtitle: 'The heavy iron compound gates swing wide into the night mist. You survived.',
      escapeTime: 'ESCAPE TIME',
      bestTime: 'BEST RECORD',
      playAgain: 'PLAY AGAIN',
      menu: 'MAIN MENU',
    },
    hud: {
      tapPrefix: 'TAP',
      clickPrefix: 'E / CLICK',
      rotateLandscape: 'Rotate landscape for wider view',
      emptySlot: 'EMPTY',
      itemNames: {
        flashlight: 'FLASHLIGHT',
        battery: 'BATTERY',
        key: 'MASTER KEY',
        masterKey: 'MASTER KEY',
        bottle: 'GLASS BOTTLE',
        eraser: 'ERASER',
        flare: 'RED FLARE',
      },
    },
    mobile: {
      bag: 'BAG',
      map: 'MAP',
      throw: 'THROW',
      flare: 'FLARE',
      on: 'ON',
      off: 'OFF',
      crouch: 'Crouch',
      hide: 'Stand',
    },
    prompts: {
      checkReception: 'Grab the flashlight on the desk. Power 3 generators & find the Master Key...',
      noFlashlight: 'No flashlight yet! Check the reception desk.',
      batteryEmptyReload: 'Battery dead! Press [2] or open Bag to reload.',
      batteryDepleted: 'Flashlight battery is completely dead...',
      findFlashlightFirst: 'Find the Flashlight first!',
      noSpareBatteries: 'No spare batteries remaining!',
      flashlightFull: 'Battery is nearly full.',
      batteryReloaded: 'Loaded spare battery!',
      flashlightAcquired: 'Flashlight acquired — [F] toggles beam (illuminates Map [M]).',
      batteryAcquired: 'Picked up Spare Battery (+1). Press [2] to swap.',
      allKeysFound: 'ACQUIRED THE GATE MASTER KEY!',
      keyProgress: (c, t) => `GENERATORS ONLINE (${c}/${t})`,
      masterKeyAcquired: 'ACQUIRED THE GATE MASTER KEY!',
      generatorLit: (lit, total) => `GENERATOR STARTED (${lit}/${total})!`,
      allGeneratorsLit: 'ALL 3 GENERATORS ONLINE! Bring the Master Key to the South Main Gate!',
      gateReady: 'POWER & MASTER KEY READY! Head to the South Main Gate to escape!',
      flareAcquired: (count) =>
        `Picked up Red Flare (x${count}). Press [R] or [5] to repel Shark & Eel.`,
      flareThrown: 'Red Emergency Flare ignited!',
      flareRepelled: 'The blinding crimson flare drove the creature back!',
      noFlares: 'No Red Flares left!',
      throwableAcquired: (kind) =>
        kind === 'bottle'
          ? 'Picked up Glass Bottle. Press [G] / Right-Click to throw.'
          : 'Picked up Chalk Eraser. Press [G] / Right-Click to throw.',
      noThrowables: 'No distraction items to throw!',
      curfewAlert: 'PA ALERT: CURFEW IN EFFECT — HIDE IN AMBULANCE 115 OR LOCKERS NOW!',
      curfewEnded: 'PA ALERT: CURFEW PATROL SUBSIDING.',
      mapHint: 'Paper Map [M] — turn on flashlight [F] to inspect clearly.',
      zoneNames: {
        hospital: 'CENTRAL HOSPITAL',
        culvert: 'FLOODED CULVERT & MORGUE',
        courtyard: 'PINE COURTYARD & AMBULANCES',
        gate: 'SUBSTATION & MAIN GATE',
      },
      activateGeneratorPrompt: (idx) => `Start Power Generator #${idx}`,
      generatorAlreadyOn: 'This generator is already running.',
      openMainGatePrompt: 'Unlock Main Compound Gate & Escape!',
      elevatorLocked: (remGen, hasKey = false) =>
        `Main Gate Locked · Need ${remGen} generator(s)${hasKey ? '' : ' + Master Key'}`,
      interactLabels: {
        flashlight: 'Take Flashlight',
        battery: 'Take Spare Battery',
        key: 'Take Key',
        master_key: 'Take Gate Master Key',
        flare: 'Take Red Flare',
        bottle: 'Take Glass Bottle',
        eraser: 'Take Chalk Eraser',
      },
    },
  },
};
