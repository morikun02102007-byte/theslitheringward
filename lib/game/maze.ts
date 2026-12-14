import { DifficultyMode, GridCoord, PropCollider, WorldItemKind, WorldPoint } from './types';

export const MAZE_SIZE = 27;
export const CELL_SIZE = 4.2;
export const WALL_HEIGHT = 3.5;
export const PILLAR_HALF = 0.45;

// 0 = open floor, 1 = solid wall, 2 = structural hospital column
export type CellType = 0 | 1 | 2;

export type HospitalPropKind =
  | 'bed'
  | 'desk'
  | 'wheelchair'
  | 'iv_stand'
  | 'curtain'
  | 'locker'
  | 'chair';

export interface HospitalPropPlacement {
  kind: HospitalPropKind;
  x: number;
  z: number;
  rotationY: number;
}

export interface WardSignPlacement {
  x: number;
  z: number;
  rotationY: number;
  signIndex: number;
}

export interface WallPosterPlacement {
  x: number;
  z: number;
  rotationY: number;
  posterIndex: number;
  tilt: number;
}

export interface WorldItemPlacement {
  kind: WorldItemKind;
  x: number;
  y: number;
  z: number;
}

export interface FluorescentPlacement {
  gx: number;
  gz: number;
  isActivePool: boolean;
}

export interface MoonlightWindowPlacement {
  x: number;
  z: number;
  rotY: number;
}

export interface MirrorPlacement {
  x: number;
  z: number;
  rotationY: number;
  nx: number;
  nz: number;
  kind: 'shark' | 'nurse';
}

export interface MazeData {
  size: number;
  grid: CellType[][];
  playerStart: WorldPoint;
  eelStart: WorldPoint;
  nurseStart: WorldPoint;
  sharkStart: WorldPoint;
  worldItems: WorldItemPlacement[];
  exitCell: GridCoord;
  exitWorldPos: WorldPoint;
  exitNormal: WorldPoint;
  fluorescentCells: FluorescentPlacement[];
  moonlightWindows: MoonlightWindowPlacement[];
  pipeSegments: { x: number; z: number; rotY: number }[];
  props: HospitalPropPlacement[];
  wardSigns: WardSignPlacement[];
  wallPosters: WallPosterPlacement[];
  mirrors: MirrorPlacement[];
}

export function gridToWorld(gx: number, gz: number): WorldPoint {
  return {
    x: (gx - MAZE_SIZE / 2 + 0.5) * CELL_SIZE,
    z: (gz - MAZE_SIZE / 2 + 0.5) * CELL_SIZE,
  };
}

export function worldToGrid(x: number, z: number): GridCoord {
  return {
    gx: Math.floor(x / CELL_SIZE + MAZE_SIZE / 2),
    gz: Math.floor(z / CELL_SIZE + MAZE_SIZE / 2),
  };
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function carveRect(
  grid: CellType[][],
  x0: number,
  z0: number,
  x1: number,
  z1: number
): void {
  const size = grid.length;
  for (let gz = Math.max(1, z0); gz <= Math.min(size - 2, z1); gz++) {
    for (let gx = Math.max(1, x0); gx <= Math.min(size - 2, x1); gx++) {
      grid[gz][gx] = 0;
    }
  }
}

function computeBfsDistances(grid: CellType[][], start: GridCoord): number[][] {
  const size = grid.length;
  const dist: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));
  const queue: GridCoord[] = [start];
  dist[start.gz][start.gx] = 0;

  let head = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (head < queue.length) {
    const cur = queue[head++];
    const d = dist[cur.gz][cur.gx];
    for (const [dx, dz] of dirs) {
      const nx = cur.gx + dx;
      const nz = cur.gz + dz;
      if (nx > 0 && nx < size - 1 && nz > 0 && nz < size - 1) {
        if (grid[nz][nx] === 0 && dist[nz][nx] === -1) {
          dist[nz][nx] = d + 1;
          queue.push({ gx: nx, gz: nz });
        }
      }
    }
  }
  return dist;
}

export function generateMaze(totalKeys = 5, difficulty: DifficultyMode = 'normal'): MazeData {
  const size = MAZE_SIZE;
  const grid: CellType[][] = Array.from({ length: size }, () =>
    Array<CellType>(size).fill(1)
  );

  // 1. Long Hospital Hallways (Main Spine + Two Cross Wings + Side Hallways)
  const centerX = 13;
  carveRect(grid, centerX, 2, centerX, 24); // Main central spine hallway
  carveRect(grid, 2, 7, 24, 7); // North cross corridor
  carveRect(grid, 2, 19, 24, 19); // South cross corridor
  carveRect(grid, 4, 2, 4, 24); // West wing hallway
  carveRect(grid, 22, 2, 22, 24); // East wing hallway

  // 2. Reception Lobby (North Center, player spawn area)
  carveRect(grid, 11, 2, 15, 5);

  // 3. Large Patient Wards (flanking the hallways)
  // Ward A (North-West)
  carveRect(grid, 6, 2, 9, 5);
  grid[4][6] = 0;
  grid[6][7] = 0; // Doorway to North cross corridor
  grid[3][5] = 0; // Doorway to West hallway

  // Ward B (North-East)
  carveRect(grid, 17, 2, 20, 5);
  grid[6][18] = 0; // Doorway to North cross corridor
  grid[3][21] = 0; // Doorway to East hallway

  // Central ICU / Examination Ward (Center-West & Center-East)
  carveRect(grid, 6, 9, 11, 13);
  grid[8][8] = 0; // Doorway to North cross corridor
  grid[11][12] = 0; // Doorway to Central spine
  grid[10][5] = 0; // Doorway to West hallway

  carveRect(grid, 15, 9, 20, 13);
  grid[8][18] = 0;
  grid[11][14] = 0;
  grid[10][21] = 0;

  // Examination Rooms (Mid-South)
  carveRect(grid, 6, 15, 10, 17);
  grid[18][8] = 0;
  grid[16][5] = 0;

  carveRect(grid, 16, 15, 20, 17);
  grid[18][18] = 0;
  grid[16][21] = 0;

  // South Isolation Wards
  carveRect(grid, 6, 21, 10, 24);
  grid[20][8] = 0;
  grid[22][5] = 0;
  grid[22][11] = 0;
  grid[22][12] = 0;

  carveRect(grid, 16, 21, 20, 24);
  grid[20][18] = 0;
  grid[22][21] = 0;
  grid[22][14] = 0;
  grid[22][15] = 0;

  // 4. Dead-End Storage Rooms & Half-Open Examination Alcoves along outer flanks
  const storageSpecs = [
    { x0: 1, z0: 3, x1: 2, z1: 4, doorX: 3, doorZ: 4 },
    { x0: 1, z0: 10, x1: 2, z1: 12, doorX: 3, doorZ: 11 },
    { x0: 1, z0: 16, x1: 2, z1: 17, doorX: 3, doorZ: 16 },
    { x0: 1, z0: 21, x1: 2, z1: 23, doorX: 3, doorZ: 22 },
    { x0: 24, z0: 3, x1: 25, z1: 4, doorX: 23, doorZ: 3 },
    { x0: 24, z0: 10, x1: 25, z1: 12, doorX: 23, doorZ: 11 },
    { x0: 24, z0: 15, x1: 25, z1: 17, doorX: 23, doorZ: 16 },
    { x0: 24, z0: 21, x1: 25, z1: 23, doorX: 23, doorZ: 22 },
  ];
  for (const s of storageSpecs) {
    carveRect(grid, s.x0, s.z0, s.x1, s.z1);
    grid[s.doorZ][s.doorX] = 0;
  }

  // Slight procedural run variation
  const optionalBreaches: GridCoord[] = [
    { gx: 11, gz: 4 },
    { gx: 16, gz: 4 },
    { gx: 12, gz: 15 },
    { gx: 14, gz: 15 },
    { gx: 12, gz: 21 },
    { gx: 14, gz: 21 },
  ];
  for (const b of optionalBreaches) {
    if (Math.random() < 0.6) {
      grid[b.gz][b.gx] = 0;
    }
  }

  // Structural columns in the larger lobby
  grid[4][11] = 2;
  grid[4][15] = 2;

  // Player spawns in the Reception Lobby entrance (empty-handed!)
  const startCoord: GridCoord = { gx: 13, gz: 2 };
  grid[startCoord.gz][startCoord.gx] = 0;

  const distFromStart = computeBfsDistances(grid, startCoord);

  // 5. Place Elevator / Emergency Exit Doors at the far end of the main spine hallway
  const exitCell: GridCoord = { gx: centerX, gz: size - 2 };
  grid[exitCell.gz][exitCell.gx] = 0;
  const exitNormal: WorldPoint = { x: 0, z: -1 };
  const exitFloorWorld = gridToWorld(exitCell.gx, exitCell.gz);
  const exitWorldPos: WorldPoint = {
    x: exitFloorWorld.x,
    z: exitFloorWorld.z + CELL_SIZE * 0.48,
  };

  // 6. Populate Hospital Furniture Props + Scavengable Anchor Candidates
  const props: HospitalPropPlacement[] = [];
  const surfaceAnchors: { x: number; y: number; z: number }[] = [];

  // Reception Desk in main lobby — Flashlight spawns right on this desk so player discovers it early!
  const lobbyDeskPos = gridToWorld(13, 4);
  props.push({
    kind: 'desk',
    x: lobbyDeskPos.x,
    z: lobbyDeskPos.z - 0.5,
    rotationY: 0,
  });

  // Nurses' station desk at central cross-wing intersection (13, 13)
  const nursesDeskPos = gridToWorld(12, 13);
  props.push({
    kind: 'desk',
    x: nursesDeskPos.x + 1.2,
    z: nursesDeskPos.z,
    rotationY: Math.PI / 2,
  });
  surfaceAnchors.push({
    x: nursesDeskPos.x + 1.2,
    y: 1.06,
    z: nursesDeskPos.z,
  });

  // Hospital Beds + IV Drip Stands + Privacy Curtains inside Patient Wards
  const bedSpecs: { gx: number; gz: number; rotY: number; hasCurtain: boolean; hasIv: boolean }[] = [
    { gx: 6, gz: 2, rotY: Math.PI / 2, hasCurtain: true, hasIv: true },
    { gx: 9, gz: 2, rotY: -Math.PI / 2, hasCurtain: false, hasIv: true },
    { gx: 17, gz: 2, rotY: Math.PI / 2, hasCurtain: true, hasIv: true },
    { gx: 20, gz: 2, rotY: -Math.PI / 2, hasCurtain: false, hasIv: false },
    { gx: 6, gz: 10, rotY: Math.PI / 2, hasCurtain: true, hasIv: true },
    { gx: 10, gz: 12, rotY: -Math.PI / 2, hasCurtain: true, hasIv: true },
    { gx: 16, gz: 10, rotY: Math.PI / 2, hasCurtain: true, hasIv: true },
    { gx: 20, gz: 12, rotY: -Math.PI / 2, hasCurtain: false, hasIv: true },
    { gx: 6, gz: 16, rotY: Math.PI / 2, hasCurtain: false, hasIv: true },
    { gx: 20, gz: 16, rotY: -Math.PI / 2, hasCurtain: true, hasIv: true },
    { gx: 7, gz: 23, rotY: 0, hasCurtain: true, hasIv: true },
    { gx: 19, gz: 23, rotY: 0, hasCurtain: true, hasIv: false },
  ];

  bedSpecs.forEach((b) => {
    const wp = gridToWorld(b.gx, b.gz);
    props.push({
      kind: 'bed',
      x: wp.x,
      z: wp.z,
      rotationY: b.rotY,
    });
    surfaceAnchors.push({
      x: wp.x,
      y: 0.7,
      z: wp.z,
    });

    if (b.hasIv) {
      props.push({
        kind: 'iv_stand',
        x: wp.x + (b.rotY >= 0 ? -0.95 : 0.95),
        z: wp.z - 0.85,
        rotationY: Math.random() * Math.PI * 2,
      });
    }
    if (b.hasCurtain) {
      props.push({
        kind: 'curtain',
        x: wp.x,
        z: wp.z + (b.rotY === 0 ? -1.45 : 1.45),
        rotationY: b.rotY === 0 ? 0 : Math.PI / 2,
      });
    }
  });

  // Examination / Storage desks
  const extraDeskCoords: GridCoord[] = [
    { gx: 2, gz: 3 },
    { gx: 24, gz: 11 },
    { gx: 2, gz: 22 },
    { gx: 24, gz: 22 },
  ];
  extraDeskCoords.forEach((c) => {
    const wp = gridToWorld(c.gx, c.gz);
    props.push({
      kind: 'desk',
      x: wp.x,
      z: wp.z,
      rotationY: c.gx < 13 ? Math.PI / 2 : -Math.PI / 2,
    });
    surfaceAnchors.push({
      x: wp.x,
      y: 1.06,
      z: wp.z,
    });
  });

  // Overturned Wheelchairs scattered in hallways & alcoves
  const wheelchairCoords: GridCoord[] = [
    { gx: 4, gz: 9 },
    { gx: 22, gz: 6 },
    { gx: 13, gz: 17 },
    { gx: 10, gz: 19 },
    { gx: 17, gz: 19 },
    { gx: 4, gz: 20 },
  ];
  wheelchairCoords.forEach((c, idx) => {
    const wp = gridToWorld(c.gx, c.gz);
    props.push({
      kind: 'wheelchair',
      x: wp.x + (idx % 2 === 0 ? 0.85 : -0.85),
      z: wp.z,
      rotationY: idx * 1.15 + 0.4,
    });
  });

  // Tall Metal Hospital Lockers along corridors & storage rooms
  const lockerSpecs: { gx: number; gz: number; ox: number; oz: number; rotY: number }[] = [
    { gx: 11, gz: 3, ox: -1.65, oz: 0, rotY: Math.PI / 2 },
    { gx: 15, gz: 3, ox: 1.65, oz: 0, rotY: -Math.PI / 2 },
    { gx: 4, gz: 5, ox: -1.62, oz: 0, rotY: Math.PI / 2 },
    { gx: 22, gz: 9, ox: 1.62, oz: 0, rotY: -Math.PI / 2 },
    { gx: 13, gz: 10, ox: -1.65, oz: 0, rotY: Math.PI / 2 },
    { gx: 13, gz: 15, ox: 1.65, oz: 0, rotY: -Math.PI / 2 },
    { gx: 4, gz: 14, ox: -1.62, oz: 0, rotY: Math.PI / 2 },
    { gx: 22, gz: 15, ox: 1.62, oz: 0, rotY: -Math.PI / 2 },
    { gx: 8, gz: 21, ox: 0, oz: -1.62, rotY: 0 },
    { gx: 18, gz: 21, ox: 0, oz: -1.62, rotY: 0 },
  ];
  lockerSpecs.forEach((l) => {
    const wp = gridToWorld(l.gx, l.gz);
    props.push({
      kind: 'locker',
      x: wp.x + l.ox,
      z: wp.z + l.oz,
      rotationY: l.rotY,
    });
  });

  // Waiting / Examination Room Chairs
  const chairSpecs: { gx: number; gz: number; ox: number; oz: number; rotY: number }[] = [
    { gx: 12, gz: 5, ox: -0.9, oz: 0.7, rotY: 0.4 },
    { gx: 14, gz: 5, ox: 0.9, oz: 0.65, rotY: -0.5 },
    { gx: 8, gz: 11, ox: 0.4, oz: -0.6, rotY: 2.3 },
    { gx: 18, gz: 11, ox: -0.5, oz: 0.4, rotY: -1.1 },
    { gx: 8, gz: 16, ox: 0.6, oz: -0.4, rotY: 1.4 },
    { gx: 18, gz: 16, ox: -0.5, oz: -0.5, rotY: -2.0 },
    { gx: 9, gz: 23, ox: 0.4, oz: 0.3, rotY: 0.8 },
    { gx: 17, gz: 23, ox: -0.4, oz: 0.4, rotY: -0.9 },
  ];
  chairSpecs.forEach((c) => {
    const wp = gridToWorld(c.gx, c.gz);
    props.push({
      kind: 'chair',
      x: wp.x + c.ox,
      z: wp.z + c.oz,
      rotationY: c.rotY,
    });
  });

  // Scavengable World Items (Start empty-handed -> discover Flashlight on reception desk!)
  const worldItems: WorldItemPlacement[] = [];
  const startWorld = gridToWorld(startCoord.gx, startCoord.gz);

  // 1) Heavy-Duty Flashlight on the Reception Desk ahead of spawn
  worldItems.push({
    kind: 'flashlight',
    x: lobbyDeskPos.x + 0.35,
    y: 1.07,
    z: lobbyDeskPos.z - 0.5,
  });

  // 2) Nearby starting Glass Bottle on chair/side of lobby so distraction can be tested early
  const lobbyChair = gridToWorld(12, 5);
  worldItems.push({
    kind: 'bottle',
    x: lobbyChair.x - 0.9,
    y: 0.52,
    z: lobbyChair.z + 0.7,
  });

  // 3) Choose 5 well-spaced Old Keys / Cassette Tapes from surface anchors
  const chosenKeys: { x: number; y: number; z: number }[] = [];
  let minSpacing = 22;
  const shuffledAnchors = shuffleInPlace([...surfaceAnchors]);

  while (chosenKeys.length < totalKeys && minSpacing >= 6) {
    for (const cand of shuffledAnchors) {
      if (chosenKeys.length >= totalKeys) break;
      if (chosenKeys.includes(cand)) continue;
      const distStart = Math.hypot(cand.x - startWorld.x, cand.z - startWorld.z);
      if (distStart < 12) continue;

      const farEnough = chosenKeys.every((k) => Math.hypot(k.x - cand.x, k.z - cand.z) >= minSpacing);
      if (farEnough) {
        chosenKeys.push(cand);
      }
    }
    minSpacing -= 4;
  }
  while (chosenKeys.length < totalKeys && shuffledAnchors.length > 0) {
    const next = shuffledAnchors.pop()!;
    if (!chosenKeys.includes(next)) {
      chosenKeys.push(next);
    }
  }
  chosenKeys.forEach((k) => {
    worldItems.push({ kind: 'key', x: k.x, y: k.y, z: k.z });
  });

  // 4) Alkaline Batteries (6 in Normal, 3 in Nightmare) + Bottles/Erasers on remaining surfaces & chairs
  const unusedAnchors = shuffledAnchors.filter((a) => !chosenKeys.includes(a));
  const batteryCount = difficulty === 'nightmare' ? 3 : 6;
  for (let i = 0; i < batteryCount && unusedAnchors.length > 0; i++) {
    const spot = unusedAnchors.pop()!;
    worldItems.push({ kind: 'battery', x: spot.x, y: spot.y, z: spot.z });
  }

  // Remaining chairs + anchors get throwable Glass Bottles & Chalkboard Erasers
  chairSpecs.slice(1, 7).forEach((c, idx) => {
    const wp = gridToWorld(c.gx, c.gz);
    worldItems.push({
      kind: idx % 2 === 0 ? 'bottle' : 'eraser',
      x: wp.x + c.ox,
      y: 0.52,
      z: wp.z + c.oz,
    });
  });

  // 7. Dual Monster Spawns:
  // Monster 1 (Leviathan Eel): patrols main hallway intersections far down the central/cross spine
  const hallwaySpawnCandidates: GridCoord[] = [
    { gx: centerX, gz: 16 },
    { gx: centerX, gz: 19 },
    { gx: 8, gz: 19 },
    { gx: 18, gz: 19 },
  ];
  const eelCoord =
    hallwaySpawnCandidates[Math.floor(Math.random() * hallwaySpawnCandidates.length)];

  // Monster 2 (The Twisted Nurse): lurks inside south/east patient wards behind curtains
  const wardSpawnCandidates: GridCoord[] = [
    { gx: 18, gz: 11 },
    { gx: 8, gz: 16 },
    { gx: 18, gz: 16 },
    { gx: 8, gz: 23 },
    { gx: 18, gz: 23 },
  ].filter((c) => distFromStart[c.gz][c.gx] >= 16);
  const nurseCoord =
    wardSpawnCandidates.length > 0
      ? wardSpawnCandidates[Math.floor(Math.random() * wardSpawnCandidates.length)]
      : { gx: 18, gz: 23 };

  // Monster 3 (Crimson Human-Headed Great White Shark): patrols deep cross-corridors & west/east wings
  const sharkSpawnCandidates: GridCoord[] = [
    { gx: 4, gz: 13 },
    { gx: 22, gz: 13 },
    { gx: 4, gz: 19 },
    { gx: 22, gz: 19 },
    { gx: 13, gz: 21 },
  ].filter((c) => distFromStart[c.gz][c.gx] >= 16);
  const sharkCoord =
    sharkSpawnCandidates.length > 0
      ? sharkSpawnCandidates[Math.floor(Math.random() * sharkSpawnCandidates.length)]
      : { gx: 4, gz: 19 };

  // 8. Overhead Cold Fluorescent Tubes (ONLY ~20% active light pools, 80% dead!) & Exposed Ceiling Pipes
  const fluorescentCells: FluorescentPlacement[] = [];
  const pipeSegments: { x: number; z: number; rotY: number }[] = [];
  let fixtureIdx = 0;
  for (let gz = 1; gz < size - 1; gz++) {
    for (let gx = 1; gx < size - 1; gx++) {
      if (grid[gz][gx] === 1) continue;
      if ((gx + gz) % 2 === 0) {
        // Keep ~20% active (plus guarantee lobby beacon & north cross-corridor intersection light stay active)
        const isLobbyBeacon = gx === 13 && gz === 3;
        const isMenuIntersection = gx === 13 && gz === 7;
        const isActivePool = isLobbyBeacon || isMenuIntersection || fixtureIdx % 5 === 0;
        fluorescentCells.push({ gx, gz, isActivePool });
        fixtureIdx++;
      }
      if (gx === centerX || gx === 4 || gx === 22) {
        const wp = gridToWorld(gx, gz);
        pipeSegments.push({ x: wp.x + 1.15, z: wp.z, rotY: 0 });
      } else if (gz === 7 || gz === 19) {
        const wp = gridToWorld(gx, gz);
        pipeSegments.push({ x: wp.x, z: wp.z - 1.15, rotY: Math.PI / 2 });
      }
    }
  }

  // 9. Ward Wall Signs (5 Vietnamese Hospital Plaques verified on solid walls)
  const wardSignSpecs: {
    gx: number;
    gz: number;
    wallDx: number;
    wallDz: number;
    rotationY: number;
    signIndex: number;
  }[] = [
    { gx: 8, gz: 7, wallDx: 0, wallDz: -1, rotationY: 0, signIndex: 0 }, // KHU CÁCH LY ĐẶC BIỆT
    { gx: 19, gz: 7, wallDx: 0, wallDz: -1, rotationY: 0, signIndex: 1 }, // PHÒNG CẤP CỨU
    { gx: 13, gz: 14, wallDx: 1, wallDz: 0, rotationY: -Math.PI / 2, signIndex: 2 }, // NHÀ XÁC
    { gx: 15, gz: 19, wallDx: 0, wallDz: -1, rotationY: 0, signIndex: 3 }, // CẤM PHẬN SỰ MIỄN VÀO
    { gx: 13, gz: 6, wallDx: -1, wallDz: 0, rotationY: Math.PI / 2, signIndex: 4 }, // LỐI THOÁT HIỂM →
  ];
  const wardSigns: WardSignPlacement[] = [];
  for (const s of wardSignSpecs) {
    if (grid[s.gz][s.gx] === 0 && grid[s.gz + s.wallDz][s.gx + s.wallDx] === 1) {
      const wp = gridToWorld(s.gx, s.gz);
      wardSigns.push({
        x: wp.x + s.wallDx * (CELL_SIZE * 0.48),
        z: wp.z + s.wallDz * (CELL_SIZE * 0.48),
        rotationY: s.rotationY,
        signIndex: s.signIndex,
      });
    }
  }

  // 10. High Barred Moonlight Transom Windows along solid corridor walls (for Volumetric God-Rays)
  const moonlightWindows: MoonlightWindowPlacement[] = [];
  const windowSpecs: { gx: number; gz: number; wallDx: number; wallDz: number; rotY: number }[] = [
    { gx: 13, gz: 9, wallDx: -1, wallDz: 0, rotY: Math.PI / 2 },
    { gx: 4, gz: 8, wallDx: -1, wallDz: 0, rotY: Math.PI / 2 },
    { gx: 22, gz: 14, wallDx: 1, wallDz: 0, rotY: -Math.PI / 2 },
    { gx: 13, gz: 18, wallDx: 1, wallDz: 0, rotY: -Math.PI / 2 },
  ];
  for (const ws of windowSpecs) {
    if (grid[ws.gz][ws.gx] === 0 && grid[ws.gz + ws.wallDz][ws.gx + ws.wallDx] === 1) {
      const wp = gridToWorld(ws.gx, ws.gz);
      moonlightWindows.push({
        x: wp.x + ws.wallDx * (CELL_SIZE * 0.49),
        z: wp.z + ws.wallDz * (CELL_SIZE * 0.49),
        rotY: ws.rotY,
      });
    }
  }

  // 11. Aged Vietnamese Hospital Notices & Yellowed Patient Charts on Solid Walls
  const posterSpecs: {
    gx: number;
    gz: number;
    wallDx: number;
    wallDz: number;
    rotationY: number;
    posterIndex: number;
    tilt: number;
  }[] = [
    // Reception Lobby & Spine Throat
    { gx: 12, gz: 2, wallDx: 0, wallDz: -1, rotationY: 0, posterIndex: 1, tilt: -0.02 },
    { gx: 14, gz: 2, wallDx: 0, wallDz: -1, rotationY: 0, posterIndex: 0, tilt: 0.03 },
    { gx: 15, gz: 3, wallDx: 1, wallDz: 0, rotationY: -Math.PI / 2, posterIndex: 2, tilt: -0.04 },
    { gx: 13, gz: 8, wallDx: -1, wallDz: 0, rotationY: Math.PI / 2, posterIndex: 0, tilt: 0.025 },
    { gx: 13, gz: 12, wallDx: 1, wallDz: 0, rotationY: -Math.PI / 2, posterIndex: 2, tilt: -0.03 },
    { gx: 13, gz: 17, wallDx: -1, wallDz: 0, rotationY: Math.PI / 2, posterIndex: 1, tilt: 0.02 },
    { gx: 13, gz: 23, wallDx: 1, wallDz: 0, rotationY: -Math.PI / 2, posterIndex: 0, tilt: -0.035 },
    // Cross Corridors & Side Wings
    { gx: 10, gz: 7, wallDx: 0, wallDz: -1, rotationY: 0, posterIndex: 2, tilt: 0.03 },
    { gx: 16, gz: 7, wallDx: 0, wallDz: -1, rotationY: 0, posterIndex: 0, tilt: -0.025 },
    { gx: 4, gz: 6, wallDx: -1, wallDz: 0, rotationY: Math.PI / 2, posterIndex: 1, tilt: 0.02 },
    { gx: 22, gz: 8, wallDx: 1, wallDz: 0, rotationY: -Math.PI / 2, posterIndex: 2, tilt: -0.03 },
    { gx: 4, gz: 18, wallDx: -1, wallDz: 0, rotationY: Math.PI / 2, posterIndex: 0, tilt: 0.04 },
    { gx: 22, gz: 20, wallDx: 1, wallDz: 0, rotationY: -Math.PI / 2, posterIndex: 1, tilt: -0.02 },
    // Inside Patient & Isolation Wards
    { gx: 8, gz: 3, wallDx: 0, wallDz: -1, rotationY: 0, posterIndex: 2, tilt: 0.045 },
    { gx: 7, gz: 10, wallDx: 0, wallDz: -1, rotationY: 0, posterIndex: 0, tilt: -0.03 },
    { gx: 18, gz: 10, wallDx: 0, wallDz: -1, rotationY: 0, posterIndex: 2, tilt: 0.035 },
    { gx: 8, gz: 15, wallDx: 0, wallDz: -1, rotationY: 0, posterIndex: 1, tilt: -0.02 },
    { gx: 18, gz: 22, wallDx: 0, wallDz: 1, rotationY: Math.PI, posterIndex: 2, tilt: 0.03 },
  ];

  const wallPosters: WallPosterPlacement[] = [];
  for (const ps of posterSpecs) {
    if (ps.gx === exitCell.gx && ps.gz === exitCell.gz) continue;
    if (grid[ps.gz][ps.gx] !== 0) continue;
    if (grid[ps.gz + ps.wallDz]?.[ps.gx + ps.wallDx] !== 1) continue;

    const wp = gridToWorld(ps.gx, ps.gz);
    const px = wp.x + ps.wallDx * (CELL_SIZE * 0.486);
    const pz = wp.z + ps.wallDz * (CELL_SIZE * 0.486);
    const overlapsSign = wardSigns.some((s) => Math.hypot(s.x - px, s.z - pz) < 1.2);
    if (overlapsSign) continue;

    wallPosters.push({
      x: px,
      z: pz,
      rotationY: ps.rotationY,
      posterIndex: ps.posterIndex,
      tilt: ps.tilt,
    });
  }

  // 12. Dirty Cracked Hospital Wall Mirrors / Dark Observation Glass (for reflection scares)
  const mirrorSpecs: {
    gx: number;
    gz: number;
    wallDx: number;
    wallDz: number;
    rotationY: number;
    kind: 'shark' | 'nurse';
  }[] = [
    { gx: 13, gz: 6, wallDx: 1, wallDz: 0, rotationY: -Math.PI / 2, kind: 'shark' },
    { gx: 7, gz: 7, wallDx: 0, wallDz: 1, rotationY: Math.PI, kind: 'nurse' },
    { gx: 17, gz: 7, wallDx: 0, wallDz: 1, rotationY: Math.PI, kind: 'shark' },
    { gx: 4, gz: 12, wallDx: -1, wallDz: 0, rotationY: Math.PI / 2, kind: 'nurse' },
    { gx: 22, gz: 12, wallDx: 1, wallDz: 0, rotationY: -Math.PI / 2, kind: 'shark' },
    { gx: 13, gz: 16, wallDx: -1, wallDz: 0, rotationY: Math.PI / 2, kind: 'shark' },
    { gx: 11, gz: 19, wallDx: 0, wallDz: 1, rotationY: Math.PI, kind: 'nurse' },
    { gx: 19, gz: 19, wallDx: 0, wallDz: 1, rotationY: Math.PI, kind: 'shark' },
  ];

  const mirrors: MirrorPlacement[] = [];
  for (const ms of mirrorSpecs) {
    if (ms.gx === exitCell.gx && ms.gz === exitCell.gz) continue;
    if (grid[ms.gz][ms.gx] !== 0) continue;
    if (grid[ms.gz + ms.wallDz]?.[ms.gx + ms.wallDx] !== 1) continue;

    const wp = gridToWorld(ms.gx, ms.gz);
    const mx = wp.x + ms.wallDx * (CELL_SIZE * 0.484);
    const mz = wp.z + ms.wallDz * (CELL_SIZE * 0.484);
    const overlapsExisting =
      wardSigns.some((s) => Math.hypot(s.x - mx, s.z - mz) < 1.3) ||
      wallPosters.some((p) => Math.hypot(p.x - mx, p.z - mz) < 1.2);
    if (overlapsExisting) continue;

    mirrors.push({
      x: mx,
      z: mz,
      rotationY: ms.rotationY,
      nx: -ms.wallDx,
      nz: -ms.wallDz,
      kind: ms.kind,
    });
  }

  return {
    size,
    grid,
    playerStart: startWorld,
    eelStart: gridToWorld(eelCoord.gx, eelCoord.gz),
    nurseStart: gridToWorld(nurseCoord.gx, nurseCoord.gz),
    sharkStart: gridToWorld(sharkCoord.gx, sharkCoord.gz),
    worldItems,
    exitCell,
    exitWorldPos,
    exitNormal,
    fluorescentCells,
    moonlightWindows,
    pipeSegments,
    props,
    wardSigns,
    wallPosters,
    mirrors,
  };
}

/**
 * Resolves smooth sliding circle-vs-AABB collision against walls, pillars, and solid hospital furniture.
 */
export function resolveCircleCollision(
  grid: CellType[][],
  propColliders: PropCollider[],
  x: number,
  z: number,
  radius: number
): WorldPoint {
  let rx = x;
  let rz = z;
  const size = grid.length;
  const center = worldToGrid(rx, rz);

  const pushOutAABB = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const closestX = Math.max(minX, Math.min(rx, maxX));
    const closestZ = Math.max(minZ, Math.min(rz, maxZ));

    const distX = rx - closestX;
    const distZ = rz - closestZ;
    const distSq = distX * distX + distZ * distZ;

    if (distSq < radius * radius) {
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        rx += (distX / dist) * overlap;
        rz += (distZ / dist) * overlap;
      } else {
        const penLeft = Math.abs(rx - minX);
        const penRight = Math.abs(maxX - rx);
        const penTop = Math.abs(rz - minZ);
        const penBot = Math.abs(maxZ - rz);
        const m = Math.min(penLeft, penRight, penTop, penBot);
        if (m === penLeft) rx = minX - radius;
        else if (m === penRight) rx = maxX + radius;
        else if (m === penTop) rz = minZ - radius;
        else rz = maxZ + radius;
      }
    }
  };

  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      const gx = center.gx + dx;
      const gz = center.gz + dz;
      if (gx < 0 || gx >= size || gz < 0 || gz >= size) continue;

      const cell = grid[gz][gx];
      if (cell === 0) continue;

      const cw = gridToWorld(gx, gz);
      const half = cell === 1 ? CELL_SIZE * 0.5 : PILLAR_HALF;
      pushOutAABB(cw.x - half, cw.x + half, cw.z - half, cw.z + half);
    }
  }

  for (let i = 0; i < propColliders.length; i++) {
    const p = propColliders[i];
    if (
      rx + radius > p.minX &&
      rx - radius < p.maxX &&
      rz + radius > p.minZ &&
      rz - radius < p.maxZ
    ) {
      pushOutAABB(p.minX, p.maxX, p.minZ, p.maxZ);
    }
  }

  return { x: rx, z: rz };
}

/**
 * Checks if player is standing/crouching immediately adjacent to cover (bed or desk).
 */
export function isNearCoverProp(
  propColliders: PropCollider[],
  x: number,
  z: number
): boolean {
  for (let i = 0; i < propColliders.length; i++) {
    const p = propColliders[i];
    if (!p.blocksSight) continue;
    const pad = 0.85;
    if (
      x >= p.minX - pad &&
      x <= p.maxX + pad &&
      z >= p.minZ - pad &&
      z <= p.maxZ + pad
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Checks unobstructed line of sight between Entity and Player.
 * When player is crouched, tall hospital beds and reception desks block vision!
 */
export function hasLineOfSight(
  grid: CellType[][],
  propColliders: PropCollider[],
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  playerCrouching: boolean
): boolean {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.25) return true;

  const steps = Math.ceil(dist / 0.35);
  const size = grid.length;

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = x1 + dx * t;
    const sz = z1 + dz * t;
    const { gx, gz } = worldToGrid(sx, sz);
    if (gx < 0 || gx >= size || gz < 0 || gz >= size) return false;
    const cell = grid[gz][gx];
    if (cell === 1) return false;
    if (cell === 2) {
      const cw = gridToWorld(gx, gz);
      if (Math.abs(sx - cw.x) < PILLAR_HALF && Math.abs(sz - cw.z) < PILLAR_HALF) {
        return false;
      }
    }

    if (playerCrouching) {
      for (let k = 0; k < propColliders.length; k++) {
        const p = propColliders[k];
        if (!p.blocksSight) continue;
        if (sx >= p.minX && sx <= p.maxX && sz >= p.minZ && sz <= p.maxZ) {
          return false;
        }
      }
    }
  }
  return true;
}

/**
 * Fast BFS next-waypoint solver for Entity navigation through hallways & wards.
 */
export function getNextPathTarget(
  grid: CellType[][],
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number
): WorldPoint {
  const size = grid.length;
  const start = worldToGrid(fromX, fromZ);
  const goal = worldToGrid(toX, toZ);

  if (start.gx === goal.gx && start.gz === goal.gz) {
    return { x: toX, z: toZ };
  }

  const visited = new Uint8Array(size * size);
  const parent = new Int16Array(size * size).fill(-1);
  const queue: number[] = [];

  const startIdx = start.gz * size + start.gx;
  const goalIdx = goal.gz * size + goal.gx;

  visited[startIdx] = 1;
  queue.push(startIdx);

  let head = 0;
  let found = false;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (head < queue.length) {
    const curIdx = queue[head++];
    if (curIdx === goalIdx) {
      found = true;
      break;
    }
    const cx = curIdx % size;
    const cz = (curIdx - cx) / size;

    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx <= 0 || nx >= size - 1 || nz <= 0 || nz >= size - 1) continue;
      if (grid[nz][nx] !== 0) continue;

      const nIdx = nz * size + nx;
      if (!visited[nIdx]) {
        visited[nIdx] = 1;
        parent[nIdx] = curIdx;
        queue.push(nIdx);
      }
    }
  }

  if (!found) {
    return { x: toX, z: toZ };
  }

  let step = goalIdx;
  while (parent[step] !== -1 && parent[step] !== startIdx) {
    step = parent[step];
  }

  const nextGx = step % size;
  const nextGz = (step - nextGx) / size;
  return gridToWorld(nextGx, nextGz);
}
