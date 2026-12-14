import { DifficultyMode, GraphicsQuality, Language } from './types';

export interface UiDictionary {
  intro: {
    presents: string;
    skipHint: string;
  };
  menu: {
    archiveTag: string;
    fastestEscape: string;
    headphones: string;
    audioOn: string;
    audioOff: string;
    langToggle: string;
    mainTitle: string;
    subTitleTag: string;
    tagline: string;
    portraitHint: string;
    newGame: string;
    difficulty: string;
    difficultyLabels: Record<DifficultyMode, string>;
    graphics: string;
    graphicsLabels: Record<GraphicsQuality, string>;
    guide: string;
    nightmareObjective: string;
    normalObjective: string;
    touchOn: string;
    touchOff: string;
  };
  guide: {
    kicker: string;
    title: string;
    zeroHudWarning: string;
    story: string;
    pcTitle: string;
    pcControls: [string, string][];
    mobileTitle: string;
    mobileControls: [string, string][];
    touchToggleLabel: string;
    enabled: string;
    disabled: string;
    close: string;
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
      bottle: string;
      eraser: string;
    };
  };
  mobile: {
    bag: string;
    throw: string;
    hide: string;
    crouch: string;
    on: string;
    off: string;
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
    throwableAcquired: (kind: 'bottle' | 'eraser') => string;
    noThrowables: string;
    elevatorLocked: (remaining: number) => string;
    interactLabels: {
      flashlight: string;
      battery: string;
      key: string;
      bottle: string;
      eraser: string;
    };
  };
}

export const I18N: Record<Language, UiDictionary> = {
  vi: {
    intro: {
      presents: 'TRÂN TRỌNG GIỚI THIỆU',
      skipHint: 'NHẤN HOẶC CHẠM ĐỂ BỎ QUA',
    },
    menu: {
      archiveTag: 'BĂNG GHI HÌNH MẬT · KHU BỆNH ÁN 09',
      fastestEscape: 'THOÁT HIỂM NHANH NHẤT',
      headphones: 'KHUYÊN DÙNG TAI NGHE ĐỂ TRẢI NGHIỆM TỐT NHẤT',
      audioOn: 'ÂM THANH: BẬT',
      audioOff: 'ÂM THANH: TẮT',
      langToggle: 'VN / EN',
      mainTitle: 'KHU BỆNH ÁN BỎ HOANG',
      subTitleTag: 'THE SLITHERING WARD',
      tagline: 'GIỮ IM LẶNG • ĐỪNG NHÌN XUỐNG ĐẤT',
      portraitHint: 'NÊN XOAY NGANG MÀN HÌNH ĐỂ ĐIỀU KHIỂN DỄ DÀNG HƠN',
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
      nightmareObjective: 'ÁC MỘNG · PIN KHAN HIẾM · QUÁI VẬT CỰC KỲ HUNG HÃN',
      normalObjective: 'TÌM 5 CHÌA KHÓA & BĂNG GHI ÂM · ĐẾN THANG MÁY PHÍA NAM',
      touchOn: 'CẢM ỨNG: BẬT',
      touchOff: 'CẢM ỨNG: TẮT',
    },
    guide: {
      kicker: 'HỒ SƠ SINH TỒN',
      title: 'KHU BỆNH ÁN BỎ HOANG',
      zeroHudWarning: 'KHÔNG GIAO DIỆN RÁC (ZERO-HUD). HÃY LẮNG NGHE TIẾNG ĐỘNG XUNG QUANH.',
      story:
        'Bạn tỉnh dậy tay không tại Sảnh Lễ Tân. Hãy lục tìm Đèn Pin Cũ trên bàn trực, thu thập đủ 5 Chìa Khóa Thoát Hiểm & Băng Ghi Âm khắp các phòng bệnh, và ném Chai Thủy Tinh hoặc Giẻ Lau Bảng để đánh lạc hướng Lươn Khổng Lồ Đầu Người cùng Y Tá Biến Dạng trước khi thoát ra thang máy phía Nam.',
      pcTitle: 'BÀN PHÍM & CHUỘT (PC)',
      pcControls: [
        ['W A S D', 'Di chuyển'],
        ['SHIFT', 'Chạy nhanh (Thu hút Y tá)'],
        ['C', 'Cúi người / Ẩn nấp sau vật cản'],
        ['F', 'Bật / tắt đèn pin'],
        ['E / CHUỘT TRÁI', 'Nhặt vật phẩm / Nghiêng người Q-E'],
        ['G / CHUỘT PHẢI', 'Ném chai đánh lạc hướng'],
        ['TAB / 1–4', 'Mở túi đồ & Thay pin'],
      ],
      mobileTitle: 'ĐIỀU KHIỂN CẢM ỨNG (MOBILE)',
      mobileControls: [
        ['NGÓN TRÁI', 'Di chuyển & Đẩy sát mép để chạy'],
        ['VUỐT BÊN PHẢI', 'Xoay góc nhìn 360°'],
        ['NÚT CÚI (GÓC PHẢI)', 'Cúi người / Ẩn nấp'],
        ['NÚT ĐÈN PIN', 'Bật / tắt đèn pin'],
        ['VUỐT LÊN TÚI ĐỒ', 'Mở túi đồ & Thay pin'],
        ['GIỮA / MÉP MÀN', 'Nhặt đồ / Nghiêng người nhìn trộm'],
      ],
      touchToggleLabel: 'CẢM ỨNG',
      enabled: 'ĐANG BẬT',
      disabled: 'ĐANG TẮT',
      close: 'ĐÓNG',
    },
    pause: {
      headerTitle: 'KHU BỆNH ÁN BỎ HOANG',
      title: 'TẠM DỪNG',
      keysLabel: 'Chìa khóa đã thu thập',
      sensitivityLabel: 'ĐỘ NHẠY XOAY GÓC NHÌN',
      audioOn: 'ÂM THANH: BẬT',
      audioOff: 'ÂM THANH: TẮT',
      touchLabel: 'CẢM ỨNG',
      resume: 'TIẾP TỤC',
      restart: 'CHƠI LẠI',
      mainMenu: 'VỀ MENU CHÍNH',
    },
    gameover: {
      tag: 'KHU BỆNH ÁN BỎ HOANG · ĐÃ THU HỒI BĂNG GHI HÌNH',
      title: 'BẠN ĐÃ BỊ NUỐT CHỬNG',
      killedByEel:
        'Con Lươn Khổng Lồ Đầu Người đã quấn chặt lấy bạn và kéo vào bóng tối hành lang.',
      killedByNurse:
        'Y Tá Biến Dạng đã kết liễu bạn bằng chiếc cưa xương phẫu thuật trước khi bạn kịp trốn thoát.',
      killedByShark:
        'Cá Mập Trắng Đầu Người Đỏ Thẫm đã trồi lên từ mặt sàn ướt và xé xác bạn trong chớp mắt.',
      survivalTime: 'THỜI GIAN SỐNG SÓT',
      keysCollected: 'CHÌA KHÓA ĐÃ TÌM',
      retry: 'CHƠI LẠI',
      menu: 'VỀ MENU CHÍNH',
    },
    victory: {
      tag: 'KHU BỆNH ÁN BỎ HOANG · XÁC NHẬN THOÁT HIỂM',
      title: 'ĐÃ THOÁT KHỎI KHU BỆNH ÁN',
      subtitle:
        'Đã xác nhận đủ 5 Chìa Khóa Thoát Hiểm & Băng Ghi Âm. Bạn đã sống sót rời khỏi khu bệnh viện bỏ hoang.',
      escapeTime: 'THỜI GIAN THOÁT HIỂM',
      bestTime: 'KỶ LỤC NHANH NHẤT',
      playAgain: 'CHƠI LẠI',
      menu: 'VỀ MENU CHÍNH',
    },
    hud: {
      tapPrefix: 'CHẠM',
      clickPrefix: 'E / NHẤN',
      rotateLandscape: 'Xoay ngang màn hình để quan sát rộng hơn',
      emptySlot: 'TRỐNG',
      itemNames: {
        flashlight: 'Đèn Pin Cũ',
        battery: 'Pin Kiềm',
        key: 'Chìa Khóa Thoát Hiểm',
        bottle: 'Chai Thủy Tinh',
        eraser: 'Giẻ Lau Bảng',
      },
    },
    mobile: {
      bag: 'TÚI ĐỒ',
      throw: 'NÉM',
      hide: 'TRỐN',
      crouch: 'CÚI',
      on: 'BẬT',
      off: 'TẮT',
    },
    prompts: {
      checkReception: 'KIỂM TRA QUẦY LỄ TÂN ĐỂ TÌM ĐÈN PIN',
      noFlashlight: 'CHƯA CÓ ĐÈN PIN — HÃY TÌM TRÊN QUẦY LỄ TÂN',
      batteryEmptyReload: 'HẾT PIN — NHẤN PHÍM 2 ĐỂ THAY PIN KIỀM',
      batteryDepleted: 'ĐÈN PIN ĐÃ CẠN KIỆT PIN',
      findFlashlightFirst: 'HÃY TÌM ĐÈN PIN CŨ TRƯỚC',
      noSpareBatteries: 'KHÔNG CÒN PIN KIỀM DỰ PHÒNG',
      flashlightFull: 'PIN ĐÈN ĐANG ĐẦY',
      batteryReloaded: 'ĐÃ THAY PIN KIỀM MỚI',
      flashlightAcquired: 'ĐÃ NHẶT ĐÈN PIN CŨ — [F] ĐỂ BẬT / TẮT',
      batteryAcquired: 'ĐÃ NHẶT PIN KIỀM — [2] ĐỂ THAY PIN',
      allKeysFound: 'ĐÃ TÌM ĐỦ 5 CHÌA KHÓA — THANG MÁY PHÍA NAM ĐÃ MỞ',
      keyProgress: (collected, total) =>
        `CHÌA KHÓA THOÁT HIỂM & BĂNG GHI ÂM ${collected} / ${total}`,
      throwableAcquired: (kind) =>
        kind === 'bottle'
          ? 'CHAI THỦY TINH — [G / CHUỘT PHẢI] ĐỂ NÉM ĐÁNH LẠC HƯỚNG'
          : 'GIẺ LAU BẢNG — [G / CHUỘT PHẢI] ĐỂ NÉM ĐÁNH LẠC HƯỚNG',
      noThrowables: 'KHÔNG CÓ VẬT PHẨM ĐỂ NÉM',
      elevatorLocked: (remaining) => `THANG MÁY ĐANG KHÓA · CẦN THÊM ${remaining} CHÌA KHÓA`,
      interactLabels: {
        flashlight: 'Đèn Pin Cũ',
        battery: 'Pin Kiềm',
        key: 'Chìa Khóa Thoát Hiểm',
        bottle: 'Chai Thủy Tinh',
        eraser: 'Giẻ Lau Bảng',
      },
    },
  },
  en: {
    intro: {
      presents: 'PRESENTS',
      skipHint: 'CLICK OR TAP TO SKIP',
    },
    menu: {
      archiveTag: 'FOUND FOOTAGE RECORDING · LEVEL WARD 09',
      fastestEscape: 'FASTEST ESCAPE',
      headphones: 'HEADPHONES RECOMMENDED',
      audioOn: 'AUDIO: ON',
      audioOff: 'AUDIO: MUTED',
      langToggle: 'VN / EN',
      mainTitle: 'THE SLITHERING WARD',
      subTitleTag: 'KHU BỆNH ÁN BỎ HOANG',
      tagline: "STAY QUIET • DON'T LOOK DOWN",
      portraitHint: 'LANDSCAPE RECOMMENDED FOR DUAL-THUMB PLAY',
      newGame: 'NEW GAME',
      difficulty: 'DIFFICULTY',
      difficultyLabels: {
        normal: 'NORMAL',
        nightmare: 'NIGHTMARE',
      },
      graphics: 'GRAPHICS',
      graphicsLabels: {
        performance: 'PERFORMANCE',
        balanced: 'BALANCED',
        ultra: 'UE5 ULTRA',
      },
      guide: 'CONTROLS & SURVIVAL GUIDE',
      nightmareObjective: 'NIGHTMARE · SCARCE BATTERIES · HYPER-AGGRESSIVE HUNTERS',
      normalObjective: 'RECOVER 5 KEYS & TAPES · REACH THE SOUTH ELEVATOR',
      touchOn: 'TOUCH: ON',
      touchOff: 'TOUCH: OFF',
    },
    guide: {
      kicker: 'SURVIVAL BRIEFING',
      title: 'THE SLITHERING WARD',
      zeroHudWarning: 'ZERO-HUD EXPERIENCE. LISTEN TO YOUR SURROUNDINGS.',
      story:
        'You awaken empty-handed inside the Reception Lobby. Search the desk for a flashlight, collect 5 Exit Keys & Cassette Tapes across the wards, and throw Glass Bottles or Erasers to lure away the Leviathan Eel and Twisted Nurse before reaching the South Elevator.',
      pcTitle: 'PC KEYBOARD & MOUSE',
      pcControls: [
        ['W A S D', 'Move'],
        ['SHIFT', 'Sprint (Draws Nurse)'],
        ['C', 'Crouch / Hide Behind Cover'],
        ['F', 'Flashlight Toggle'],
        ['E / LEFT CLICK', 'Pick Up / Q-E Peek'],
        ['G / RIGHT CLICK', 'Throw Distraction'],
        ['TAB / 1–4', 'Bag & Battery Reload'],
      ],
      mobileTitle: 'MOBILE TOUCH GESTURES',
      mobileControls: [
        ['LEFT THUMB', 'Move & Outer-Ring Sprint'],
        ['RIGHT DRAG', '360° Camera Look'],
        ['CROUCH BUTTON', 'Crouch / Hide'],
        ['FLASHLIGHT BTN', 'Flashlight Toggle'],
        ['SWIPE UP BAG', 'Inventory & Battery'],
        ['CENTER / EDGES', 'Pick Up / Lean Peek'],
      ],
      touchToggleLabel: 'TOUCH CONTROLS',
      enabled: 'ENABLED',
      disabled: 'OFF',
      close: 'CLOSE',
    },
    pause: {
      headerTitle: 'THE SLITHERING WARD',
      title: 'PAUSED',
      keysLabel: 'Keys & Tapes recovered',
      sensitivityLabel: 'LOOK SENSITIVITY',
      audioOn: 'AUDIO ON',
      audioOff: 'MUTED',
      touchLabel: 'TOUCH',
      resume: 'RESUME',
      restart: 'RESTART',
      mainMenu: 'MAIN MENU',
    },
    gameover: {
      tag: 'THE SLITHERING WARD · TAPE RECOVERED',
      title: 'YOU WERE DEVOURED',
      killedByEel:
        'The Leviathan Eel coiled around you and dragged you into the dark corridor.',
      killedByNurse:
        'The Twisted Nurse silenced you with her surgical bone-saw before you could escape.',
      killedByShark:
        'The Crimson Human-Headed Shark erupted through the wet floor and clamped its jaws shut.',
      survivalTime: 'SURVIVAL TIME',
      keysCollected: 'KEYS COLLECTED',
      retry: 'TRY AGAIN',
      menu: 'MAIN MENU',
    },
    victory: {
      tag: 'THE SLITHERING WARD · ESCAPE CONFIRMED',
      title: 'ESCAPED THE WARD',
      subtitle:
        'All 5 Exit Keys & Tapes verified. You escaped the abandoned hospital wing alive.',
      escapeTime: 'ESCAPE TIME',
      bestTime: 'BEST TIME',
      playAgain: 'PLAY AGAIN',
      menu: 'MAIN MENU',
    },
    hud: {
      tapPrefix: 'TAP',
      clickPrefix: 'E / CLICK',
      rotateLandscape: 'Rotate to landscape for wider view',
      emptySlot: 'NONE',
      itemNames: {
        flashlight: 'Flashlight',
        battery: 'Battery',
        key: 'Exit Key',
        bottle: 'Glass Bottle',
        eraser: 'Eraser',
      },
    },
    mobile: {
      bag: 'BAG',
      throw: 'THROW',
      hide: 'HIDE',
      crouch: 'CROUCH',
      on: 'ON',
      off: 'OFF',
    },
    prompts: {
      checkReception: 'CHECK THE RECEPTION DESK FOR A LIGHT SOURCE',
      noFlashlight: 'NO FLASHLIGHT — SEARCH THE RECEPTION DESK',
      batteryEmptyReload: 'BATTERY EMPTY — PRESS 2 TO RELOAD',
      batteryDepleted: 'BATTERY DEPLETED',
      findFlashlightFirst: 'FIND A FLASHLIGHT FIRST',
      noSpareBatteries: 'NO SPARE BATTERIES',
      flashlightFull: 'FLASHLIGHT ALREADY FULL',
      batteryReloaded: 'BATTERY RELOADED',
      flashlightAcquired: 'FLASHLIGHT ACQUIRED — [F] TO TOGGLE',
      batteryAcquired: 'ALKALINE BATTERIES — [2] TO RELOAD',
      allKeysFound: 'ALL 5 KEYS FOUND — SOUTH ELEVATOR UNLOCKED',
      keyProgress: (collected, total) => `EXIT KEY & TAPE ${collected} / ${total}`,
      throwableAcquired: (kind) =>
        kind === 'bottle'
          ? 'GLASS BOTTLE — [G / RIGHT-CLICK] TO THROW DISTRACTION'
          : 'CHALKBOARD ERASER — [G / RIGHT-CLICK] TO THROW DISTRACTION',
      noThrowables: 'NO THROWABLE ITEMS',
      elevatorLocked: (remaining) => `ELEVATOR LOCKED · ${remaining} KEYS REMAINING`,
      interactLabels: {
        flashlight: 'Flashlight',
        battery: 'Alkaline Battery',
        key: 'Exit Key',
        bottle: 'Glass Bottle',
        eraser: 'Eraser',
      },
    },
  },
};
