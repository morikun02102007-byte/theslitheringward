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
    coopMode: string;
    difficulty: string;
    difficultyLabels: Record<DifficultyMode, string>;
    graphics: string;
    graphicsLabels: Record<GraphicsQuality, string>;
    rayTracing: string;
    rayTracingLabels: Record<'on' | 'off', string>;
    rayTracingTooltip: string;
    guide: string;
    normalObjective: string;
    nightmareObjective: string;
    touchOn: string;
    touchOff: string;
  };
  coop: {
    lobbyTitle: string;
    subtitle: string;
    hostTitle: string;
    joinTitle: string;
    roomCodeLabel: string;
    generateCode: string;
    copyCode: string;
    copied: string;
    enterCode: string;
    joinButton: string;
    leaveButton: string;
    playerListTitle: string;
    playerCount: (cur: number, max: number) => string;
    readyStatus: string;
    notReadyStatus: string;
    hostTag: string;
    startGame: string;
    waitingForHost: string;
    voiceChatToggle: string;
    voiceChatOn: string;
    voiceChatOff: string;
    voiceChatDesc: string;
    downedAlert: (name: string) => string;
    revivingPrompt: string;
    revivedNotice: string;
    youAreDowned: string;
    allDownedMessage: string;
    connectionError: string;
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
    brainRemaining: string;
    itemsFound: string;
    creditsLine: string;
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
      map: string;
      sedative: string;
      bottle: string;
      eraser: string;
      flare: string;
    };
  };
  inventory: {
    title: string;
    subtitle: string;
    emptyState: string;
    closeHint: string;
    closeBtn: string;
    brainTitle: string;
    brainIntegrityLabel: string;
    brainStates: {
      stable: string;
      uneasy: string;
      shrinking: string;
      critical: string;
    };
    brainHint: string;
    actions: {
      equip: string;
      toggleOn: string;
      toggleOff: string;
      use: string;
      throw: string;
      holdMap: string;
    };
    descriptions: {
      flashlight: string;
      battery: string;
      masterKey: string;
      map: string;
      sedative: string;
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
    mapAcquired: string;
    needMapFirst: string;
    sedativeAcquired: (count: number) => string;
    sedativeUsed: string;
    noSedatives: string;
    sedativeNotNeeded: string;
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
    openDoorPrompt: string;
    closeDoorPrompt: string;
    openMainGatePrompt: string;
    escapeSprintNow: string;
    elevatorLocked: (remainingGen: number, hasKey?: boolean) => string;
    reviveTeammatePrompt: string;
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
      coopMode: 'CHƠI CÙNG BẠN BÈ (CO-OP 2–4 NGƯỜI)',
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
      rayTracing: 'RAY TRACING',
      rayTracingLabels: {
        on: 'BẬT',
        off: 'TẮT',
      },
      rayTracingTooltip:
        'Bật phản chiếu thời gian thực & đổ bóng siêu nét (Khuyên dùng cho PC cấu hình mạnh).',
      guide: 'HƯỚNG DẪN SINH TỒN',
      normalObjective:
        'BẬT 3 MÁY PHÁT ĐIỆN & TÌM CHÌA KHÓA TỔNG QUA 4 KHU VỰC ĐỂ MỞ CỔNG CHÍNH.',
      nightmareObjective:
        'ÁC MỘNG: 3 THỰC THỂ SĂN ĐỘC LẬP • GIỜ GIỚI NGHIÊM KHẮC NGHIỆT • PIN CẠN NHANH.',
      touchOn: 'CẢM ỨNG: BẬT',
      touchOff: 'CẢM ỨNG: TẮT',
    },
    coop: {
      lobbyTitle: 'PHÒNG CHỜ CO-OP TRỰC TUYẾN',
      subtitle: 'KẾT NỐI SERVERLESS WEBRTC (PEERJS) • 2–4 NGƯỜI CHƠI TRÊN VERCEL',
      hostTitle: 'TẠO PHÒNG MỚI',
      joinTitle: 'VÀO PHÒNG BẠN BÈ',
      roomCodeLabel: 'MÃ PHÒNG',
      generateCode: 'TẠO MÃ MỚI',
      copyCode: 'CHÉP MÃ',
      copied: 'ĐÃ CHÉP!',
      enterCode: 'Nhập mã phòng (VD: BENH-84)',
      joinButton: 'VÀO PHÒNG NGAY',
      leaveButton: 'RỜI PHÒNG',
      playerListTitle: 'ĐỒNG ĐỘI SINH TỒN',
      playerCount: (cur, max) => `${cur}/${max} Người chơi`,
      readyStatus: 'SẴN SÀNG',
      notReadyStatus: 'ĐANG CHỜ',
      hostTag: 'CHỦ PHÒNG',
      startGame: 'BẮT ĐẦU VÀO KHU BỆNH ÁN',
      waitingForHost: 'Đang đợi chủ phòng bấm bắt đầu...',
      voiceChatToggle: 'MIC / TRÒ CHUYỆN GẦN',
      voiceChatOn: 'MIC: BẬT',
      voiceChatOff: 'MIC: TẮT',
      voiceChatDesc:
        'Âm thanh 3D không gian Three.js — Giọng nói nhỏ dần theo khoảng cách và bị tường chặn lại.',
      downedAlert: (name) => `${name} ĐÃ BỊ THƯƠNG NẶNG! CHẠY ĐẾN CỨU NGAY!`,
      revivingPrompt: 'CỨU ĐỒNG ĐỘI (GIỮ E / CHẠM)',
      revivedNotice: 'ĐÃ HỒI SINH ĐỒNG ĐỘI THÀNH CÔNG!',
      youAreDowned: 'BẠN ĐANG BỊ THƯƠNG NẶNG! BÒ TRỐN VÀ CHỜ ĐỒNG ĐỘI ĐẾN CỨU!',
      allDownedMessage: 'TẤT CẢ ĐỒNG ĐỘI ĐÃ GỤC NGÃ TRƯỚC CÁC THỰC THỂ...',
      connectionError: 'Không thể kết nối tới phòng. Vui lòng kiểm tra mã phòng.',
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
      brainRemaining: 'TOÀN VẸN NÃO BỘ',
      itemsFound: 'VẬT PHẨM ĐÃ NHẶT',
      creditsLine: 'WebGLBros Studio • The Slithering Ward',
      playAgain: 'CHƠI LẠI',
      menu: 'MÀN HÌNH CHÍNH',
    },
    hud: {
      tapPrefix: 'CHẠM',
      clickPrefix: 'E / NHẤP',
      rotateLandscape: 'Xoay ngang máy để chơi mượt hơn',
      emptySlot: 'TRỐNG',
      itemNames: {
        flashlight: 'ĐÈN PIN CŨ',
        battery: 'PIN KIỀM',
        key: 'CHÌA KHÓA THOÁT HIỂM',
        masterKey: 'CHÌA KHÓA THOÁT HIỂM',
        map: 'BẢN ĐỒ GIẤY',
        sedative: 'THUỐC AN THẦN',
        bottle: 'CHAI THỦY TINH',
        eraser: 'GIẺ LAU BẢNG',
        flare: 'PHÁO SÁNG',
      },
    },
    inventory: {
      title: 'TÚI ĐỒ CÁ NHÂN',
      subtitle: 'HỒ SƠ KHÁM NGHIỆM TÂM THẦN // PHÒNG TỐI',
      emptyState: 'TRỐNG RỖNG — HÃY TÌM KIẾM VẬT PHẨM TRONG BÓNG TỐI...',
      closeHint: '[TAB / I] HOẶC CHẠM ĐỂ ĐÓNG',
      closeBtn: 'ĐÓNG',
      brainTitle: 'TRẠNG THÁI NÃO BỘ',
      brainIntegrityLabel: 'TOÀN VẸN THẦN KINH',
      brainStates: {
        stable: 'ỔN ĐỊNH',
        uneasy: 'HOANG TƯỞNG NHẸ',
        shrinking: 'TEO NÃO CẤP',
        critical: 'SUY SỤP TÂM THẦN',
      },
      brainHint: 'Tìm Thuốc An Thần hoặc đứng dưới ánh đèn ấm để phục hồi não bộ.',
      actions: {
        equip: 'TRANG BỊ / CẦM TRÊN TAY',
        toggleOn: 'TRANG BỊ / BẬT ĐÈN',
        toggleOff: 'CẦM TRÊN TAY / TẮT ĐÈN',
        use: 'SỬ DỤNG',
        throw: 'NÉM',
        holdMap: 'TRANG BỊ / CẦM TRÊN TAY',
      },
      descriptions: {
        flashlight: 'Đèn pin kim loại gỉ sét. Nguồn sáng duy nhất soi đường và làm dịu cơn hoảng loạn.',
        battery: 'Pin kiềm dự phòng giúp sạc lại +65% dung lượng cho Đèn Pin Cũ.',
        masterKey: 'Chìa khóa thép nặng mở khóa Cổng Chính sau khi bật đủ 3 Máy Phát Điện.',
        map: 'Bản đồ vẽ tay sơ đồ 4 khu vực bệnh viện. Cần bật đèn pin để soi rõ trong đêm.',
        sedative: 'Lọ thuốc an thần bệnh viện. Uống ngay để đảo ngược quá trình teo não (+45%).',
        bottle: 'Chai thủy tinh rỗng. Ném xuống sàn tạo tiếng vỡ đánh lạc hướng quái vật.',
        eraser: 'Giẻ lau bảng cũ. Ném đi để tạo âm thanh thu hút sự chú ý.',
        flare: 'Pháo sáng đỏ khẩn cấp. Tỏa ánh sáng chói lòa xua đuổi Cá Mập Đỏ & Lươn trong 6 giây.',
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
      checkReception: 'Kiểm tra bàn tiếp đón lấy Đèn Pin & Bản Đồ. Bật 3 máy phát để thoát...',
      noFlashlight: 'Chưa có đèn pin! Hãy kiểm tra bàn tiếp đón.',
      batteryEmptyReload: 'Hết pin! Mở Túi Đồ [Tab / I] hoặc bấm [2] để lắp pin mới.',
      batteryDepleted: 'Đèn pin đã cạn sạch pin...',
      findFlashlightFirst: 'Cần tìm Đèn Pin Cũ trước!',
      noSpareBatteries: 'Không còn Pin Kiềm dự phòng!',
      flashlightFull: 'Pin đèn vẫn gần đầy.',
      batteryReloaded: 'Đã lắp Pin Kiềm (+65%)!',
      flashlightAcquired: 'Đã nhặt Đèn Pin Cũ — bấm [F] bật/tắt hoặc mở Túi [Tab / I].',
      batteryAcquired: 'Đã nhặt Pin Kiềm (+1).',
      allKeysFound: 'ĐÃ TÌM THẤY CHÌA KHÓA THOÁT HIỂM!',
      keyProgress: (c, t) => `MÁY PHÁT ĐIỆN HOẠT ĐỘNG (${c}/${t})`,
      masterKeyAcquired: 'ĐÃ NHẶT CHÌA KHÓA THOÁT HIỂM CỔNG CHÍNH!',
      mapAcquired: 'Đã nhặt Bản Đồ Giấy — bấm [M] hoặc mở Túi [Tab / I] để xem.',
      needMapFirst: 'Chưa có Bản Đồ Giấy! Hãy tìm trên bàn tiếp đón.',
      sedativeAcquired: (count) =>
        `Đã nhặt Thuốc An Thần (x${count}). Mở Túi [Tab / I] để uống khi não bộ suy kiệt.`,
      sedativeUsed: 'Đã uống Thuốc An Thần — cơn ảo giác dịu lại (+45% Não Bộ).',
      noSedatives: 'Không còn Thuốc An Thần!',
      sedativeNotNeeded: 'Trạng thái não bộ vẫn đang ổn định.',
      generatorLit: (lit, total) => `MÁY PHÁT ĐIỆN ĐÃ CHẠY (${lit}/${total})!`,
      allGeneratorsLit: 'CẢ 3 MÁY PHÁT ĐÃ SÁNG! Hãy mang Chìa Khóa ra CỔNG CHÍNH phía Nam!',
      gateReady: 'ĐỦ ĐIỆN & CHÌA KHÓA! Tiến về CỔNG CHÍNH phía Nam để thoát ra!',
      flareAcquired: (count) =>
        `Đã nhặt Pháo Sáng (x${count}). Bấm [R] hoặc mở Túi để ném xua Cá Mập & Lươn.`,
      flareThrown: 'Đã châm Pháo Sáng Đỏ!',
      flareRepelled: 'Ánh pháo sáng đỏ làm quái vật hoảng loạn tháo chạy!',
      noFlares: 'Không còn Pháo Sáng!',
      throwableAcquired: (kind) =>
        kind === 'bottle'
          ? 'Đã nhặt Chai Thủy Tinh. Bấm [G] / Chuột Phải hoặc mở Túi để ném.'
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
      openDoorPrompt: 'Mở cửa',
      closeDoorPrompt: 'Đóng cửa',
      openMainGatePrompt: 'Mở Cổng Chính Thoát Khỏi Khu Bệnh Án!',
      escapeSprintNow: 'CỔNG ĐÃ MỞ — CHẠY THẲNG RA NGOÀI NGAY!',
      elevatorLocked: (remGen, hasKey = false) =>
        `Cổng Chính Khóa · Cần ${remGen} máy phát${hasKey ? '' : ' + Chìa Khóa'}`,
      reviveTeammatePrompt: 'Cứu Đồng Đội (Giữ E)',
      interactLabels: {
        flashlight: 'Lấy Đèn Pin Cũ',
        battery: 'Nhặt Pin Kiềm',
        key: 'Nhặt Chìa Khóa',
        master_key: 'Lấy Chìa Khóa Thoát Hiểm',
        map: 'Lấy Bản Đồ Giấy',
        sedative: 'Nhặt Thuốc An Thần',
        flare: 'Nhặt Pháo Sáng',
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
      coopMode: 'PLAY WITH FRIENDS (2–4 CO-OP)',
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
      rayTracing: 'RAY TRACING',
      rayTracingLabels: {
        on: 'ON',
        off: 'OFF',
      },
      rayTracingTooltip:
        'Enable real-time planar reflections & ultra-crisp shadows (Recommended for high-end PC).',
      guide: 'SURVIVAL GUIDE',
      normalObjective:
        'POWER 3 GENERATORS & FIND THE GATE MASTER KEY ACROSS 4 ZONES TO ESCAPE.',
      nightmareObjective:
        'NIGHTMARE: INDEPENDENT HUNTERS • HARSH CURFEW SWEEPS • FAST DRAIN.',
      touchOn: 'TOUCH: ON',
      touchOff: 'TOUCH: OFF',
    },
    coop: {
      lobbyTitle: 'ONLINE CO-OP LOBBY',
      subtitle: 'SERVERLESS WEBRTC (PEERJS) • 2–4 PLAYERS COMPATIBLE ON VERCEL',
      hostTitle: 'HOST NEW ROOM',
      joinTitle: 'JOIN FRIEND ROOM',
      roomCodeLabel: 'ROOM CODE',
      generateCode: 'NEW CODE',
      copyCode: 'COPY',
      copied: 'COPIED!',
      enterCode: 'Enter room code (e.g. BENH-84)',
      joinButton: 'JOIN ROOM NOW',
      leaveButton: 'LEAVE ROOM',
      playerListTitle: 'SURVIVOR SQUAD',
      playerCount: (cur, max) => `${cur}/${max} Players`,
      readyStatus: 'READY',
      notReadyStatus: 'WAITING',
      hostTag: 'HOST',
      startGame: 'ENTER THE WARD',
      waitingForHost: 'Waiting for host to launch...',
      voiceChatToggle: 'PROXIMITY VOICE CHAT',
      voiceChatOn: 'MIC: ON',
      voiceChatOff: 'MIC: OFF',
      voiceChatDesc:
        'Three.js 3D spatial audio — voices attenuate with distance and muffle behind closed walls.',
      downedAlert: (name) => `${name} HAS BEEN DOWNED! RUSH TO REVIVE THEM!`,
      revivingPrompt: 'REVIVE TEAMMATE (HOLD E / TAP)',
      revivedNotice: 'TEAMMATE REVIVED SUCCESSFULLY!',
      youAreDowned: 'YOU ARE CRITICALLY INJURED! CRAWL TO COVER AND AWAIT RESCUE!',
      allDownedMessage: 'ALL SQUAD MEMBERS HAVE FALLEN TO THE ENTITIES...',
      connectionError: 'Could not connect to room. Please check the room code.',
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
      brainRemaining: 'BRAIN INTEGRITY',
      itemsFound: 'ITEMS COLLECTED',
      creditsLine: 'WebGLBros Studio • The Slithering Ward',
      playAgain: 'PLAY AGAIN',
      menu: 'MAIN MENU',
    },
    hud: {
      tapPrefix: 'TAP',
      clickPrefix: 'E / CLICK',
      rotateLandscape: 'Rotate landscape for wider view',
      emptySlot: 'EMPTY',
      itemNames: {
        flashlight: 'OLD FLASHLIGHT',
        battery: 'ALKALINE BATTERY',
        key: 'ESCAPE MASTER KEY',
        masterKey: 'ESCAPE MASTER KEY',
        map: 'PAPER MAP',
        sedative: 'TRANQUILIZER',
        bottle: 'GLASS BOTTLE',
        eraser: 'CHALK ERASER',
        flare: 'RED FLARE',
      },
    },
    inventory: {
      title: 'PERSONAL INVENTORY',
      subtitle: 'PSYCHIATRIC EXAMINATION TABLE // DARKROOM',
      emptyState: 'EMPTY — SEARCH FOR SUPPLIES IN THE DARK...',
      closeHint: '[TAB / I] OR TAP TO CLOSE',
      closeBtn: 'CLOSE',
      brainTitle: 'BRAIN INTEGRITY',
      brainIntegrityLabel: 'CEREBRAL STABILITY',
      brainStates: {
        stable: 'STABLE',
        uneasy: 'MILD PARANOIA',
        shrinking: 'ACUTE ATROPHY',
        critical: 'PSYCHOTIC COLLAPSE',
      },
      brainHint: 'Use Tranquilizer Pills or stand near warm light pools to recover.',
      actions: {
        equip: 'EQUIP / HOLD',
        toggleOn: 'EQUIP / TURN ON',
        toggleOff: 'HOLD / TURN OFF',
        use: 'USE',
        throw: 'THROW',
        holdMap: 'EQUIP / HOLD',
      },
      descriptions: {
        flashlight: 'Rusted metal torch. Essential for illuminating dark corridors and calming panic.',
        battery: 'Spare alkaline cells that restore +65% charge to your Old Flashlight.',
        masterKey: 'Heavy compound master key required to unlock the South Main Gate.',
        map: 'Hand-drawn 300m compound map. Turn on your flashlight to inspect details.',
        sedative: 'Hospital tranquilizer bottle. Swallowing reverses brain atrophy (+45%).',
        bottle: 'Empty glass bottle. Throw onto hard floors to lure monsters away.',
        eraser: 'Old chalk eraser. Creates a soft distraction thud on impact.',
        flare: 'Emergency crimson flare. Blinds and repels the Shark and Eel for 6 seconds.',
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
      checkReception: 'Grab the flashlight and paper map on the desk. Power 3 generators...',
      noFlashlight: 'No flashlight yet! Check the reception desk.',
      batteryEmptyReload: 'Battery dead! Open Inventory [Tab / I] or press [2] to reload.',
      batteryDepleted: 'Flashlight battery is completely dead...',
      findFlashlightFirst: 'Find the Old Flashlight first!',
      noSpareBatteries: 'No spare alkaline batteries remaining!',
      flashlightFull: 'Battery is nearly full.',
      batteryReloaded: 'Loaded Alkaline Battery (+65%)!',
      flashlightAcquired: 'Old Flashlight acquired — [F] toggles beam or open Bag [Tab / I].',
      batteryAcquired: 'Picked up Alkaline Battery (+1).',
      allKeysFound: 'ACQUIRED THE ESCAPE MASTER KEY!',
      keyProgress: (c, t) => `GENERATORS ONLINE (${c}/${t})`,
      masterKeyAcquired: 'ACQUIRED THE GATE MASTER KEY!',
      mapAcquired: 'Picked up Paper Map — press [M] or open Bag [Tab / I] to inspect.',
      needMapFirst: 'No Paper Map yet! Check the reception desk.',
      sedativeAcquired: (count) =>
        `Picked up Tranquilizer (x${count}). Open Bag [Tab / I] to reverse brain shrinkage.`,
      sedativeUsed: 'Swallowed Tranquilizer — hallucinations fade (+45% Brain Integrity).',
      noSedatives: 'No Tranquilizer bottles remaining!',
      sedativeNotNeeded: 'Brain integrity is already stable.',
      generatorLit: (lit, total) => `GENERATOR STARTED (${lit}/${total})!`,
      allGeneratorsLit: 'ALL 3 GENERATORS ONLINE! Bring the Master Key to the South Main Gate!',
      gateReady: 'POWER & MASTER KEY READY! Head to the South Main Gate to escape!',
      flareAcquired: (count) =>
        `Picked up Red Flare (x${count}). Press [R] or open Bag to repel Shark & Eel.`,
      flareThrown: 'Red Emergency Flare ignited!',
      flareRepelled: 'The blinding crimson flare drove the creature back!',
      noFlares: 'No Red Flares left!',
      throwableAcquired: (kind) =>
        kind === 'bottle'
          ? 'Picked up Glass Bottle. Press [G] / Right-Click or open Bag to throw.'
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
      openDoorPrompt: 'Open Door',
      closeDoorPrompt: 'Close Door',
      openMainGatePrompt: 'Unlock Main Compound Gate & Escape!',
      escapeSprintNow: 'GATE OPEN — SPRINT THROUGH THE MAIN GATE NOW!',
      elevatorLocked: (remGen, hasKey = false) =>
        `Main Gate Locked · Need ${remGen} generator(s)${hasKey ? '' : ' + Master Key'}`,
      reviveTeammatePrompt: 'Revive Teammate (Hold E)',
      interactLabels: {
        flashlight: 'Take Old Flashlight',
        battery: 'Take Alkaline Battery',
        key: 'Take Key',
        master_key: 'Take Escape Master Key',
        map: 'Take Paper Map',
        sedative: 'Take Tranquilizer Pills',
        flare: 'Take Red Flare',
        bottle: 'Take Glass Bottle',
        eraser: 'Take Chalk Eraser',
      },
    },
  },
};
