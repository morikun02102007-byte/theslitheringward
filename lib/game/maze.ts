import type {
  DifficultyMode,
  GeneratorPlacement,
  PropCollider,
  WorldItemKind,
  WorldPoint,
  ZoneId,
} from './types';

export type { WorldPoint };

export const WORLD_SPAN = 300;
export const HALF_WORLD = 150;
export const GRID_SIZE = 75; // 75 * 4.0m = 300m x 300m compound
export const MAZE_SIZE = GRID_SIZE;
export const CELL_SIZE = 4.0;
export const WALL_HEIGHT = 3.9;
export const PILLAR_HALF = 0.65;
export const CHUNK_SIZE = 50;
export const CHUNK_COUNT = 6; // 6 x 6 chunks of 50m x 50m

const HALF_GRID = (GRID_SIZE - 1) / 2; // 37

export interface HospitalPropPlacement {
  kind: 'bed' | 'desk' | 'wheelchair' | 'iv_stand' | 'curtain' | 'locker' | 'chair';
  x: number;
  z: number;
  rotationY: number;
}

export interface AmbulancePlacement {
  x: number;
  z: number;
  rotY: number;
  unitNumber: string;
}

export interface PineTreePlacement {
  x: number;
  z: number;
  scale: number;
  rotY: number;
}

export interface StreetLampPlacement {
  x: number;
  z: number;
  rotY: number;
  flickering: boolean;
}

export interface FloodedRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  waterY: number;
}

export interface DryLedgeRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  stepAxis?: 'x+' | 'x-' | 'z+' | 'z-';
}

export interface WorldItemSpawn {
  id: string;
  kind: WorldItemKind;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface FluorescentCell {
  gx: number;
  gz: number;
  isActivePool: boolean;
}

export interface MoonlightWindowPlacement {
  x: number;
  z: number;
  rotY: number;
}

export interface PipeSegmentPlacement {
  x: number;
  z: number;
  rotY: number;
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

export interface MirrorPlacement {
  x: number;
  z: number;
  rotationY: number;
  nx: number;
  nz: number;
  kind: 'centipede' | 'shark';
}

export interface HospitalDoorPlacement {
  x: number;
  z: number;
  orientation: 'ns' | 'ew';
  initialOpen: boolean;
  ajar: boolean;
}

export interface MazeData {
  seed: number;
  size: number;
  grid: number[][];
  indoorMask: boolean[][];
  fenceMask: boolean[][];
  asphaltMask: boolean[][];
  floodedRects: FloodedRect[];
  dryLedges: DryLedgeRect[];
  playerStart: WorldPoint;
  eelStart: WorldPoint;
  centipedeStart: WorldPoint;
  sharkStart: WorldPoint;
  exitWorldPos: WorldPoint;
  exitNormal: { x: number; z: number };
  generators: GeneratorPlacement[];
  worldItems: WorldItemSpawn[];
  fluorescentCells: FluorescentCell[];
  moonlightWindows: MoonlightWindowPlacement[];
  pipeSegments: PipeSegmentPlacement[];
  props: HospitalPropPlacement[];
  wardSigns: WardSignPlacement[];
  wallPosters: WallPosterPlacement[];
  mirrors: MirrorPlacement[];
  hospitalDoors: HospitalDoorPlacement[];
  ambulances: AmbulancePlacement[];
  pineTrees: PineTreePlacement[];
  streetLamps: StreetLampPlacement[];
  patrolWaypoints: WorldPoint[];
  sharkWaypoints: WorldPoint[];
  piranhaWaypoints: WorldPoint[];
  hospitalPatrolWaypoints: WorldPoint[];
  courtyardPatrolWaypoints: WorldPoint[];
  bloodSpots: WorldPoint[];
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gridToWorld(gx: number, gz: number): WorldPoint {
  return {
    x: (gx - HALF_GRID) * CELL_SIZE,
    z: (gz - HALF_GRID) * CELL_SIZE,
  };
}

export function worldToGrid(x: number, z: number): { gx: number; gz: number } {
  const gx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(x / CELL_SIZE + HALF_GRID)));
  const gz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(z / CELL_SIZE + HALF_GRID)));
  return { gx, gz };
}

export function getChunkCoords(x: number, z: number): { cx: number; cz: number } {
  const cx = Math.max(0, Math.min(CHUNK_COUNT - 1, Math.floor((x + HALF_WORLD) / CHUNK_SIZE)));
  const cz = Math.max(0, Math.min(CHUNK_COUNT - 1, Math.floor((z + HALF_WORLD) / CHUNK_SIZE)));
  return { cx, cz };
}

export function getZoneAtWorld(x: number, z: number): ZoneId {
  if (x >= -54 && x <= 54 && z >= -54 && z <= 54) {
    return 'hospital';
  }
  if (x < -54 && z > -136 && z < 136) {
    return 'culvert';
  }
  if (z > 54 && x >= -54 && x <= 54) {
    return 'gate';
  }
  return 'courtyard';
}

export function isFloodedAt(x: number, z: number, rects: FloodedRect[]): boolean {
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return true;
    }
  }
  return false;
}

export function getDryLedgeHeightAt(x: number, z: number, ledges: DryLedgeRect[]): number {
  let best = 0;
  for (let i = 0; i < ledges.length; i++) {
    const l = ledges[i];
    if (x >= l.minX && x <= l.maxX && z >= l.minZ && z <= l.maxZ) {
      if (l.height > best) best = l.height;
    }
  }
  return best;
}

export function isOnDryLedge(x: number, z: number, ledges: DryLedgeRect[]): boolean {
  return getDryLedgeHeightAt(x, z, ledges) > 0.05;
}

export function isLobbyCell(gx: number, gz: number): boolean {
  return gx >= 35 && gx <= 39 && gz >= 26 && gz <= 29;
}

export function isWalkableWorld(grid: number[][], x: number, z: number): boolean {
  const { gx, gz } = worldToGrid(x, z);
  return grid[gz]?.[gx] === 0;
}

export function isNearCoverProp(
  colliders: PropCollider[],
  px: number,
  pz: number,
  radius = 0.88
): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (!c.blocksSight && !c.isSoftCover) continue;
    const nearX = Math.max(c.minX, Math.min(px, c.maxX));
    const nearZ = Math.max(c.minZ, Math.min(pz, c.maxZ));
    const dSq = (px - nearX) * (px - nearX) + (pz - nearZ) * (pz - nearZ);
    if (dSq <= radius * radius) {
      return true;
    }
  }
  return false;
}

export function resolveCircleCollision(
  grid: number[][],
  props: PropCollider[],
  x: number,
  z: number,
  radius: number,
  ignoreDoors = false
): WorldPoint {
  let px = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, x));
  let pz = Math.max(-HALF_WORLD + 3, Math.min(HALF_WORLD - 3, z));
  const half = CELL_SIZE / 2;

  const { gx: cgx, gz: cgz } = worldToGrid(px, pz);

  for (let pass = 0; pass < 2; pass++) {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const gx = cgx + dx;
        const gz = cgz + dz;
        if (gx < 0 || gx >= GRID_SIZE || gz < 0 || gz >= GRID_SIZE) continue;
        const cell = grid[gz][gx];
        if (cell !== 1 && cell !== 2) continue;

        const cellHalf = cell === 2 ? PILLAR_HALF : half;
        const center = gridToWorld(gx, gz);
        const minX = center.x - cellHalf;
        const maxX = center.x + cellHalf;
        const minZ = center.z - cellHalf;
        const maxZ = center.z + cellHalf;

        const nearestX = Math.max(minX, Math.min(px, maxX));
        const nearestZ = Math.max(minZ, Math.min(pz, maxZ));
        const distX = px - nearestX;
        const distZ = pz - nearestZ;
        const distSq = distX * distX + distZ * distZ;

        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.00001) {
            const push = radius - dist;
            px += (distX / dist) * push;
            pz += (distZ / dist) * push;
          } else {
            const leftPen = Math.abs(px - minX);
            const rightPen = Math.abs(maxX - px);
            const topPen = Math.abs(pz - minZ);
            const botPen = Math.abs(maxZ - pz);
            const minPen = Math.min(leftPen, rightPen, topPen, botPen);
            if (minPen === leftPen) px = minX - radius;
            else if (minPen === rightPen) px = maxX + radius;
            else if (minPen === topPen) pz = minZ - radius;
            else pz = maxZ + radius;
          }
        }
      }
    }

    for (let i = 0; i < props.length; i++) {
      const box = props[i];
      if (ignoreDoors && box.isDoor) continue;
      if (
        px + radius < box.minX ||
        px - radius > box.maxX ||
        pz + radius < box.minZ ||
        pz - radius > box.maxZ
      ) {
        continue;
      }

      const nearestX = Math.max(box.minX, Math.min(px, box.maxX));
      const nearestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));
      const distX = px - nearestX;
      const distZ = pz - nearestZ;
      const distSq = distX * distX + distZ * distZ;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.00001) {
          const push = radius - dist;
          px += (distX / dist) * push;
          pz += (distZ / dist) * push;
        } else {
          const leftPen = Math.abs(px - box.minX);
          const rightPen = Math.abs(box.maxX - px);
          const topPen = Math.abs(pz - box.minZ);
          const botPen = Math.abs(box.maxZ - pz);
          const minPen = Math.min(leftPen, rightPen, topPen, botPen);
          if (minPen === leftPen) px = box.minX - radius;
          else if (minPen === rightPen) px = box.maxX + radius;
          else if (minPen === topPen) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }
  }

  return { x: px, z: pz };
}

export function hasLineOfSight(
  grid: number[][],
  props: PropCollider[],
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  isCrouching = false,
  fenceMask?: boolean[][]
): boolean {
  const eyeHeight = isCrouching ? 0.9 : 1.68;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.2) return true;

  const steps = Math.ceil(dist / 0.55);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = x1 + dx * t;
    const sz = z1 + dz * t;
    const { gx, gz } = worldToGrid(sx, sz);
    const cell = grid[gz]?.[gx];
    if (cell === 1) {
      if (fenceMask && fenceMask[gz]?.[gx]) continue;
      return false;
    }
    if (cell === 2) {
      const c = gridToWorld(gx, gz);
      if (Math.abs(sx - c.x) < PILLAR_HALF && Math.abs(sz - c.z) < PILLAR_HALF) {
        return false;
      }
    }
  }

  // Closed doors always block monster line of sight; tall props block sight when crouching
  if (props.length > 0) {
    const checks = Math.min(steps, 18);
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (!p.blocksSight) continue;
      if (!p.isDoor && (!isCrouching || p.height < eyeHeight)) continue;
      for (let s = 1; s < checks; s++) {
        const t = s / checks;
        const sx = x1 + dx * t;
        const sz = z1 + dz * t;
        if (sx >= p.minX && sx <= p.maxX && sz >= p.minZ && sz <= p.maxZ) {
          return false;
        }
      }
    }
  }
  return true;
}

const TOTAL_CELLS = GRID_SIZE * GRID_SIZE; // 5625
const bfsVisited = new Uint8Array(TOTAL_CELLS);
const bfsParent = new Int16Array(TOTAL_CELLS);
const bfsQueue = new Int16Array(TOTAL_CELLS);

export function getNextPathTarget(
  grid: number[][],
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number
): WorldPoint {
  const start = worldToGrid(fromX, fromZ);
  const goal = worldToGrid(toX, toZ);
  const startIdx = start.gz * GRID_SIZE + start.gx;
  const goalIdx = goal.gz * GRID_SIZE + goal.gx;

  if (startIdx === goalIdx) {
    return { x: toX, z: toZ };
  }

  bfsVisited.fill(0);
  bfsParent.fill(-1);

  let head = 0;
  let tail = 0;
  bfsQueue[tail++] = startIdx;
  bfsVisited[startIdx] = 1;

  let found = false;
  let bestFallbackIdx = startIdx;
  let bestFallbackDist = Infinity;

  while (head < tail) {
    const curr = bfsQueue[head++];
    if (curr === goalIdx) {
      found = true;
      break;
    }

    const cgx = curr % GRID_SIZE;
    const cgz = Math.floor(curr / GRID_SIZE);
    const dGoal = Math.abs(cgx - goal.gx) + Math.abs(cgz - goal.gz);
    if (dGoal < bestFallbackDist) {
      bestFallbackDist = dGoal;
      bestFallbackIdx = curr;
    }

    if (cgx + 1 < GRID_SIZE) {
      const nIdx = curr + 1;
      if (!bfsVisited[nIdx] && grid[cgz][cgx + 1] !== 1) {
        bfsVisited[nIdx] = 1;
        bfsParent[nIdx] = curr;
        bfsQueue[tail++] = nIdx;
      }
    }
    if (cgx - 1 >= 0) {
      const nIdx = curr - 1;
      if (!bfsVisited[nIdx] && grid[cgz][cgx - 1] !== 1) {
        bfsVisited[nIdx] = 1;
        bfsParent[nIdx] = curr;
        bfsQueue[tail++] = nIdx;
      }
    }
    if (cgz + 1 < GRID_SIZE) {
      const nIdx = curr + GRID_SIZE;
      if (!bfsVisited[nIdx] && grid[cgz + 1][cgx] !== 1) {
        bfsVisited[nIdx] = 1;
        bfsParent[nIdx] = curr;
        bfsQueue[tail++] = nIdx;
      }
    }
    if (cgz - 1 >= 0) {
      const nIdx = curr - GRID_SIZE;
      if (!bfsVisited[nIdx] && grid[cgz - 1][cgx] !== 1) {
        bfsVisited[nIdx] = 1;
        bfsParent[nIdx] = curr;
        bfsQueue[tail++] = nIdx;
      }
    }
  }

  let step = found ? goalIdx : bestFallbackIdx;
  if (step === startIdx) {
    return { x: toX, z: toZ };
  }

  let safety = 0;
  while (bfsParent[step] !== startIdx && bfsParent[step] !== -1 && safety < TOTAL_CELLS) {
    step = bfsParent[step];
    safety++;
  }

  const nextGx = step % GRID_SIZE;
  const nextGz = Math.floor(step / GRID_SIZE);
  return gridToWorld(nextGx, nextGz);
}

/**
 * Generates the deterministic 300m x 300m (75 x 75 @ 4m) seamless 4-zone open compound.
 */
export function generateMaze(
  _totalKeys = 5,
  difficulty: DifficultyMode = 'normal',
  seedArg?: number
): MazeData {
  const seed =
    typeof seedArg === 'number' && Number.isFinite(seedArg)
      ? seedArg >>> 0
      : Math.floor(Math.random() * 0xffffffff) >>> 0;
  const rand = mulberry32(seed);

  const grid: number[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(0)
  );
  const indoorMask: boolean[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(false)
  );
  const fenceMask: boolean[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(false)
  );
  const asphaltMask: boolean[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(false)
  );

  const setWall = (gx: number, gz: number, indoor = true) => {
    if (gx < 0 || gx >= GRID_SIZE || gz < 0 || gz >= GRID_SIZE) return;
    grid[gz][gx] = 1;
    indoorMask[gz][gx] = indoor;
  };

  const carveFloor = (gx: number, gz: number, indoor = true) => {
    if (gx < 1 || gx >= GRID_SIZE - 1 || gz < 1 || gz >= GRID_SIZE - 1) return;
    grid[gz][gx] = 0;
    indoorMask[gz][gx] = indoor;
  };

  const carveRect = (
    gx0: number,
    gz0: number,
    gx1: number,
    gz1: number,
    indoor = true
  ) => {
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        carveFloor(gx, gz, indoor);
      }
    }
  };

  const fillWallRect = (
    gx0: number,
    gz0: number,
    gx1: number,
    gz1: number,
    indoor = true
  ) => {
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        setWall(gx, gz, indoor);
      }
    }
  };

  // 0. Outer Compound Iron Fence Perimeter
  for (let i = 0; i < GRID_SIZE; i++) {
    grid[0][i] = 1;
    grid[1][i] = 1;
    grid[GRID_SIZE - 1][i] = 1;
    grid[GRID_SIZE - 2][i] = 1;
    fenceMask[1][i] = true;
    fenceMask[GRID_SIZE - 2][i] = true;

    grid[i][0] = 1;
    grid[i][1] = 1;
    grid[i][GRID_SIZE - 1] = 1;
    grid[i][GRID_SIZE - 2] = 1;
    fenceMask[i][1] = true;
    fenceMask[i][GRID_SIZE - 2] = true;
  }

  // 1. Central Hospital Hub (gx 24..50, gz 24..50)
  fillWallRect(24, 24, 50, 50, true);
  const H_OFF = 24;
  const carveH = (lx: number, lz: number) => carveFloor(H_OFF + lx, H_OFF + lz, true);

  const visitedH: boolean[][] = Array.from({ length: 27 }, () => Array(27).fill(false));
  const stackH: [number, number][] = [[13, 5]];
  visitedH[5][13] = true;
  carveH(13, 5);

  const dirs: [number, number][] = [
    [0, -2],
    [2, 0],
    [0, 2],
    [-2, 0],
  ];

  while (stackH.length > 0) {
    const [cx, cz] = stackH[stackH.length - 1];
    const shuffled = [...dirs].sort(() => rand() - 0.5);
    let carved = false;

    for (const [dx, dz] of shuffled) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx > 0 && nx < 26 && nz > 0 && nz < 26 && !visitedH[nz][nx]) {
        visitedH[nz][nx] = true;
        carveH(cx + dx / 2, cz + dz / 2);
        carveH(nx, nz);
        stackH.push([nx, nz]);
        carved = true;
        break;
      }
    }
    if (!carved) stackH.pop();
  }

  for (let lz = 2; lz < 25; lz++) {
    for (let lx = 2; lx < 25; lx++) {
      if (grid[H_OFF + lz][H_OFF + lx] === 1 && rand() < 0.2) {
        const horiz =
          grid[H_OFF + lz][H_OFF + lx - 1] === 0 && grid[H_OFF + lz][H_OFF + lx + 1] === 0;
        const vert =
          grid[H_OFF + lz - 1][H_OFF + lx] === 0 && grid[H_OFF + lz + 1][H_OFF + lx] === 0;
        if (horiz || vert) carveH(lx, lz);
      }
    }
  }

  // Reception Lobby (gx 35..39, gz 26..30) + Menu Diorama Cross-Hall (gx 34..40, gz 31..33)
  carveRect(35, 26, 39, 30, true);
  carveRect(34, 31, 40, 33, true);
  carveRect(37, 24, 37, 50, true); // Central spine
  carveRect(24, 37, 50, 37, true); // Cross hallway

  // Perimeter Wards & Boiler Power Room (SE gx 43..48, gz 43..48)
  carveRect(26, 26, 30, 30, true);
  carveRect(44, 26, 48, 30, true);
  carveRect(26, 44, 30, 48, true);
  carveRect(43, 43, 48, 48, true);
  carveRect(38, 45, 43, 45, true);
  carveRect(45, 38, 45, 43, true);

  // Cardinal Hospital Exterior Breaches
  carveRect(36, 24, 38, 25, true); // North -> Misty Pine Courtyard
  carveRect(36, 49, 38, 50, true); // South -> Main Gate Road
  carveRect(24, 36, 25, 38, true); // West -> Flooded Underground Culvert
  carveRect(49, 36, 50, 38, true); // East -> Ambulance Lot

  // 2. Flooded Underground Culvert & Morgue Tunnel (West: gx 4..23, gz 10..62)
  fillWallRect(4, 10, 23, 62, true);
  carveRect(12, 35, 24, 39, true);
  carveRect(8, 12, 13, 60, true);
  carveRect(17, 16, 20, 56, true);
  carveRect(8, 22, 20, 24, true);
  carveRect(8, 48, 20, 51, true);
  carveRect(5, 17, 8, 23, true); // Morgue Supervisor Office (Gate Master Key)
  carveRect(5, 47, 8, 53, true); // Flooded Pump Alcove (Generator #2)
  carveRect(10, 9, 12, 12, false); // North Culvert Stairs -> Pine Courtyard
  carveRect(18, 57, 20, 64, false); // South Culvert Drain -> Substation Road

  const cMin = gridToWorld(7, 12);
  const cMax = gridToWorld(21, 58);
  const westBreachA = gridToWorld(21, 36);
  const westBreachB = gridToWorld(37, 37);
  const spinePuddleA = gridToWorld(37, 37);
  const spinePuddleB = gridToWorld(37, 46);
  const eastPuddleB = gridToWorld(44, 37);

  const floodedRects: FloodedRect[] = [
    // Flooded Underground Tunnel & Morgue Culvert (ankle-deep dark water)
    {
      minX: cMin.x - CELL_SIZE * 0.5,
      maxX: cMax.x + CELL_SIZE * 0.5,
      minZ: cMin.z - CELL_SIZE * 0.5,
      maxZ: cMax.z + CELL_SIZE * 0.5,
      waterY: 0.08,
    },
    // Connected Wet Hospital Cross-Corridor Puddle (West Breach -> Central Junction)
    {
      minX: westBreachA.x - CELL_SIZE * 0.5,
      maxX: westBreachB.x + 1.45,
      minZ: westBreachB.z - 1.45,
      maxZ: westBreachB.z + 1.45,
      waterY: 0.068,
    },
    // Wet Hospital South Spine Drainage Puddle
    {
      minX: spinePuddleA.x - 1.35,
      maxX: spinePuddleA.x + 1.35,
      minZ: spinePuddleA.z - 1.2,
      maxZ: spinePuddleB.z + 1.2,
      waterY: 0.068,
    },
    // Wet Hospital East Cross-Corridor Puddle
    {
      minX: spinePuddleA.x,
      maxX: eastPuddleB.x + 1.2,
      minZ: spinePuddleA.z - 1.3,
      maxZ: spinePuddleA.z + 1.3,
      waterY: 0.068,
    },
  ];

  // Dry Hospital Stairs & Elevated Concrete Ledges (safe refuge above water)
  const wStair = gridToWorld(22, 37);
  const nStair = gridToWorld(11, 12);
  const sStair = gridToWorld(19, 57);
  const morgueStep = gridToWorld(7, 20);
  const pumpStep = gridToWorld(7, 50);
  const midLedgeA = gridToWorld(10, 29);
  const midLedgeB = gridToWorld(19, 26);
  const midLedgeC = gridToWorld(19, 44);
  const hospLedgeA = gridToWorld(29, 36);
  const hospLedgeB = gridToWorld(36, 42);

  const dryLedges: DryLedgeRect[] = [
    // West Hospital Threshold Stairs (leading up from flooded culvert into Hospital)
    {
      minX: wStair.x - 1.3,
      maxX: wStair.x + 2.4,
      minZ: wStair.z - 1.9,
      maxZ: wStair.z + 1.9,
      height: 0.28,
      stepAxis: 'x-',
    },
    // North Culvert Exit Stairs -> Misty Pine Courtyard
    {
      minX: nStair.x - 2.6,
      maxX: nStair.x + 2.6,
      minZ: nStair.z - 2.6,
      maxZ: nStair.z + 1.2,
      height: 0.28,
      stepAxis: 'z+',
    },
    // South Culvert Drain Stairs -> Substation Road
    {
      minX: sStair.x - 2.4,
      maxX: sStair.x + 2.4,
      minZ: sStair.z - 1.1,
      maxZ: sStair.z + 2.6,
      height: 0.28,
      stepAxis: 'z-',
    },
    // Morgue Supervisor Office Threshold Step (Master Key entrance)
    {
      minX: morgueStep.x - 2.2,
      maxX: morgueStep.x + 1.1,
      minZ: morgueStep.z - 2.8,
      maxZ: morgueStep.z + 2.8,
      height: 0.26,
      stepAxis: 'x+',
    },
    // Flooded Pump Alcove Dry Platform (Generator #2)
    {
      minX: pumpStep.x - 2.2,
      maxX: pumpStep.x + 1.1,
      minZ: pumpStep.z - 2.8,
      maxZ: pumpStep.z + 2.8,
      height: 0.26,
      stepAxis: 'x+',
    },
    // Mid-Tunnel Concrete Maintenance Ledge A
    {
      minX: midLedgeA.x - 1.35,
      maxX: midLedgeA.x + 1.35,
      minZ: midLedgeA.z - 1.65,
      maxZ: midLedgeA.z + 1.65,
      height: 0.28,
      stepAxis: 'z+',
    },
    // Mid-Tunnel Concrete Maintenance Ledge B
    {
      minX: midLedgeB.x - 1.35,
      maxX: midLedgeB.x + 1.35,
      minZ: midLedgeB.z - 1.65,
      maxZ: midLedgeB.z + 1.65,
      height: 0.28,
      stepAxis: 'z+',
    },
    // Mid-Tunnel Concrete Maintenance Ledge C
    {
      minX: midLedgeC.x - 1.35,
      maxX: midLedgeC.x + 1.35,
      minZ: midLedgeC.z - 1.65,
      maxZ: midLedgeC.z + 1.65,
      height: 0.28,
      stepAxis: 'z-',
    },
    // Hospital Wet Corridor Side Step Ledge (West-Central)
    {
      minX: hospLedgeA.x - 1.5,
      maxX: hospLedgeA.x + 1.5,
      minZ: hospLedgeA.z + 0.65,
      maxZ: hospLedgeA.z + 2.1,
      height: 0.25,
      stepAxis: 'z+',
    },
    // Hospital Wet Spine Concrete Step Bench
    {
      minX: hospLedgeB.x + 0.7,
      maxX: hospLedgeB.x + 2.15,
      minZ: hospLedgeB.z - 1.4,
      maxZ: hospLedgeB.z + 1.4,
      height: 0.25,
      stepAxis: 'x+',
    },
  ];

  // 3. Misty Pine Courtyard, Ambulance Lot & NE Substation
  const markAsphalt = (gx0: number, gz0: number, gx1: number, gz1: number) => {
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        if (gx >= 2 && gx <= GRID_SIZE - 3 && gz >= 2 && gz <= GRID_SIZE - 3) {
          asphaltMask[gz][gx] = true;
        }
      }
    }
  };

  markAsphalt(34, 15, 40, 23);
  markAsphalt(10, 6, 62, 10);
  markAsphalt(35, 10, 39, 23);
  markAsphalt(51, 35, 62, 39);
  markAsphalt(56, 10, 63, 62);
  markAsphalt(20, 58, 63, 62);
  markAsphalt(35, 51, 39, 69);

  // NE Substation Building (gx 60..66, gz 12..18 -> Generator #3)
  fillWallRect(60, 12, 66, 18, true);
  carveRect(61, 13, 65, 17, true);
  carveRect(60, 15, 60, 16, true);
  carveRect(63, 18, 64, 18, true);

  // South Gate Watchtower Guardhouse (gx 30..33, gz 64..68)
  fillWallRect(30, 64, 33, 68, true);
  carveRect(31, 65, 32, 67, true);
  carveRect(33, 66, 33, 66, true);

  // South Gate Wall & Iron Gate opening
  fillWallRect(24, 69, 50, 70, false);
  for (let gx = 24; gx <= 50; gx++) {
    if (gx < 35 || gx > 39) {
      fenceMask[69][gx] = true;
      fenceMask[70][gx] = true;
    }
  }
  carveRect(36, 68, 38, 69, false);

  // 4. Key Coordinates, Generators & Items
  const playerStart = gridToWorld(37, 28); // (0, -36)
  const receptionDesk = gridToWorld(38, 27); // (4, -40)
  const exitWorldPos = { x: 0, z: (69 - HALF_GRID) * CELL_SIZE + 1.6 }; // (0, 129.6)
  const exitNormal = { x: 0, z: -1 };

  const gen1Pos = gridToWorld(46, 46);
  const gen2Pos = gridToWorld(6, 50);
  const gen3Pos = gridToWorld(63, 15);
  const generators: GeneratorPlacement[] = [
    { index: 1, x: gen1Pos.x, z: gen1Pos.z, zone: 'hospital', lit: false },
    { index: 2, x: gen2Pos.x, z: gen2Pos.z, zone: 'culvert', lit: false },
    { index: 3, x: gen3Pos.x, z: gen3Pos.z, zone: 'courtyard', lit: false },
  ];

  const hospitalWalkable: { gx: number; gz: number }[] = [];
  const culvertWalkable: { gx: number; gz: number }[] = [];
  const courtyardWalkable: { gx: number; gz: number }[] = [];

  for (let gz = 4; gz < GRID_SIZE - 4; gz++) {
    for (let gx = 4; gx < GRID_SIZE - 4; gx++) {
      if (grid[gz][gx] !== 0 || isLobbyCell(gx, gz)) continue;
      const wp = gridToWorld(gx, gz);
      const zone = getZoneAtWorld(wp.x, wp.z);
      if (zone === 'hospital') hospitalWalkable.push({ gx, gz });
      else if (zone === 'culvert') culvertWalkable.push({ gx, gz });
      else if (zone === 'courtyard') courtyardWalkable.push({ gx, gz });
    }
  }

  // Ambulances in Misty Pine Courtyard
  const ambulances: AmbulancePlacement[] = [
    { ...gridToWorld(58, 26), rotY: Math.PI * 0.5, unitNumber: '115-A' },
    { ...gridToWorld(59, 45), rotY: -Math.PI * 0.48, unitNumber: '115-B' },
    { ...gridToWorld(45, 12), rotY: 0.12, unitNumber: '115-C' },
    { ...gridToWorld(26, 14), rotY: Math.PI * 0.92, unitNumber: '115-D' },
  ];

  // Dead Pine Trees
  const pineTrees: PineTreePlacement[] = [];
  for (let gz = 4; gz <= 66; gz += 2) {
    for (let gx = 4; gx <= 70; gx += 2) {
      if (grid[gz][gx] !== 0 || indoorMask[gz][gx] || asphaltMask[gz][gx]) continue;
      const wp = gridToWorld(gx, gz);
      const zone = getZoneAtWorld(wp.x, wp.z);
      if (zone === 'hospital' || zone === 'culvert') continue;
      if (Math.abs(wp.x) < 15 && wp.z > 48) continue;
      let nearAmb = false;
      for (const amb of ambulances) {
        if (Math.hypot(wp.x - amb.x, wp.z - amb.z) < 7.5) {
          nearAmb = true;
          break;
        }
      }
      if (nearAmb) continue;
      if (rand() < 0.24) {
        pineTrees.push({
          x: wp.x + (rand() - 0.5) * 1.6,
          z: wp.z + (rand() - 0.5) * 1.6,
          scale: 0.85 + rand() * 0.65,
          rotY: rand() * Math.PI * 2,
        });
      }
    }
  }

  // Outdoor Compound Streetlamps
  const streetLamps: StreetLampPlacement[] = [
    { ...gridToWorld(34, 21), rotY: Math.PI * 0.5, flickering: false },
    { ...gridToWorld(40, 12), rotY: -Math.PI * 0.5, flickering: true },
    { ...gridToWorld(20, 8), rotY: 0, flickering: true },
    { ...gridToWorld(55, 12), rotY: Math.PI * 0.5, flickering: false },
    { ...gridToWorld(55, 33), rotY: Math.PI * 0.5, flickering: true },
    { ...gridToWorld(55, 52), rotY: Math.PI * 0.5, flickering: false },
    { ...gridToWorld(34, 56), rotY: Math.PI * 0.5, flickering: false },
    { ...gridToWorld(40, 64), rotY: -Math.PI * 0.5, flickering: true },
  ];

  // World Items (Deterministic IDs)
  const worldItems: WorldItemSpawn[] = [];
  let itemSeq = 0;
  const addItem = (kind: WorldItemKind, x: number, y: number, z: number) => {
    worldItems.push({
      id: `item_${kind}_${itemSeq++}`,
      kind,
      x,
      y,
      z,
      rotY: rand() * Math.PI * 2,
    });
  };

  // Flashlight & Paper Map on Reception Desk (Player starts empty-handed!)
  addItem('flashlight', receptionDesk.x - 0.24, 1.04, receptionDesk.z + 0.14);
  addItem('map', receptionDesk.x + 0.26, 1.04, receptionDesk.z + 0.14);

  // Gate Master Key inside Morgue Supervisor Office (Culvert NW)
  const masterKeyWp = gridToWorld(6, 20);
  addItem('master_key', masterKeyWp.x, 0.22, masterKeyWp.z);

  // Red Emergency Flares inside Ambulance rear bays & tactical alcoves
  for (const amb of ambulances) {
    addItem('flare', amb.x + Math.sin(amb.rotY) * 1.2, 0.58, amb.z + Math.cos(amb.rotY) * 1.2);
  }
  [gridToWorld(18, 35), gridToWorld(61, 16), gridToWorld(31, 66)].forEach((fp) => {
    addItem('flare', fp.x, 0.12, fp.z);
  });

  // Rusted Revolver (.38) near West Hospital Flooded Breach & Guardhouse Watchtower
  const revHospitalWp = gridToWorld(28, 36);
  addItem('revolver', revHospitalWp.x, 0.14, revHospitalWp.z);
  const revGuardWp = gridToWorld(32, 66);
  addItem('revolver', revGuardWp.x, 0.14, revGuardWp.z);

  const usedCellKey = new Set<string>();
  const pickCell = (pool: { gx: number; gz: number }[]): WorldPoint | null => {
    for (let tries = 0; tries < 40; tries++) {
      const c = pool[Math.floor(rand() * pool.length)];
      if (!c) return null;
      const key = `${c.gx},${c.gz}`;
      if (!usedCellKey.has(key)) {
        usedCellKey.add(key);
        return gridToWorld(c.gx, c.gz);
      }
    }
    return null;
  };

  const sedativeCount = difficulty === 'nightmare' ? 5 : 7;
  for (let i = 0; i < sedativeCount; i++) {
    const pool =
      i % 3 === 0 ? hospitalWalkable : i % 3 === 1 ? culvertWalkable : courtyardWalkable;
    const p = pickCell(pool);
    if (p) addItem('sedative', p.x + (rand() - 0.5) * 0.9, 0.12, p.z + (rand() - 0.5) * 0.9);
  }

  const batteryCount = difficulty === 'nightmare' ? 6 : 9;
  for (let i = 0; i < batteryCount; i++) {
    const pool =
      i % 3 === 0 ? hospitalWalkable : i % 3 === 1 ? culvertWalkable : courtyardWalkable;
    const p = pickCell(pool);
    if (p) addItem('battery', p.x + (rand() - 0.5) * 1.0, 0.12, p.z + (rand() - 0.5) * 1.0);
  }

  for (let i = 0; i < 10; i++) {
    const pool = i % 2 === 0 ? hospitalWalkable : courtyardWalkable;
    const p = pickCell(pool);
    if (p) {
      addItem(
        i % 2 === 0 ? 'bottle' : 'eraser',
        p.x + (rand() - 0.5) * 1.1,
        0.1,
        p.z + (rand() - 0.5) * 1.1
      );
    }
  }

  // 5. Indoor Hospital Props, Lights, Windows, Pipes, Signs, Posters, Mirrors
  const props: HospitalPropPlacement[] = [
    { kind: 'desk', x: receptionDesk.x, z: receptionDesk.z, rotationY: 0 },
  ];
  const fluorescentCells: FluorescentCell[] = [];
  const moonlightWindows: MoonlightWindowPlacement[] = [];
  const pipeSegments: PipeSegmentPlacement[] = [];
  const wardSigns: WardSignPlacement[] = [];
  const wallPosters: WallPosterPlacement[] = [];
  const mirrors: MirrorPlacement[] = [];
  const bloodSpots: WorldPoint[] = [];

  for (let gz = 25; gz <= 49; gz++) {
    for (let gx = 25; gx <= 49; gx++) {
      if (grid[gz][gx] !== 0) continue;
      if (isLobbyCell(gx, gz)) continue;
      if (Math.abs(gx - 37) <= 1 && Math.abs(gz - 32) <= 2) continue;

      const wp = gridToWorld(gx, gz);
      const wallN = grid[gz - 1][gx] === 1;
      const wallS = grid[gz + 1][gx] === 1;
      const wallW = grid[gz][gx - 1] === 1;
      const wallE = grid[gz][gx + 1] === 1;

      const openCount =
        (wallN ? 0 : 1) + (wallS ? 0 : 1) + (wallW ? 0 : 1) + (wallE ? 0 : 1);

      if (openCount >= 2 && (wallN || wallS || wallW || wallE)) {
        let rotY = 0;
        let ox = 0;
        let oz = 0;
        if (wallN) {
          rotY = 0;
          oz = -CELL_SIZE / 2 + 0.52;
        } else if (wallS) {
          rotY = Math.PI;
          oz = CELL_SIZE / 2 - 0.52;
        } else if (wallW) {
          rotY = Math.PI / 2;
          ox = -CELL_SIZE / 2 + 0.52;
        } else {
          rotY = -Math.PI / 2;
          ox = CELL_SIZE / 2 - 0.52;
        }

        const wallFlushX = wallW ? -CELL_SIZE / 2 + 0.04 : wallE ? CELL_SIZE / 2 - 0.04 : 0;
        const wallFlushZ = wallN ? -CELL_SIZE / 2 + 0.04 : wallS ? CELL_SIZE / 2 - 0.04 : 0;

        const rProp = rand();
        if (rProp < 0.075) {
          props.push({ kind: 'locker', x: wp.x + ox, z: wp.z + oz, rotationY: rotY });
        } else if (rProp < 0.145) {
          props.push({ kind: 'bed', x: wp.x + ox * 1.35, z: wp.z + oz * 1.35, rotationY: rotY });
        } else if (rProp < 0.185) {
          props.push({ kind: 'wheelchair', x: wp.x, z: wp.z, rotationY: rand() * Math.PI * 2 });
        } else if (rProp < 0.22) {
          props.push({ kind: 'iv_stand', x: wp.x + ox * 0.8, z: wp.z + oz * 0.8, rotationY: rotY });
        } else if (rProp < 0.255) {
          props.push({ kind: 'chair', x: wp.x + ox * 0.8, z: wp.z + oz * 0.8, rotationY: rotY });
        } else if (rProp < 0.29 && mirrors.length < 7) {
          mirrors.push({
            x: wp.x + wallFlushX,
            z: wp.z + wallFlushZ,
            rotationY: rotY,
            nx: Math.round(Math.sin(rotY)),
            nz: Math.round(Math.cos(rotY)),
            kind: mirrors.length % 2 === 0 ? 'centipede' : 'shark',
          });
        } else if (rProp < 0.34 && wallPosters.length < 16) {
          wallPosters.push({
            x: wp.x + wallFlushX,
            z: wp.z + wallFlushZ,
            rotationY: rotY,
            posterIndex: Math.floor(rand() * 3),
            tilt: (rand() - 0.5) * 0.12,
          });
        }
      }

      if (rand() < 0.06 && bloodSpots.length < 36) {
        bloodSpots.push({ x: wp.x + (rand() - 0.5) * 1.4, z: wp.z + (rand() - 0.5) * 1.4 });
      }
    }
  }

  // Hinged Physical Hospital Doors at 1-cell doorway bottlenecks (outside lobby & diorama)
  const hospitalDoors: HospitalDoorPlacement[] = [];
  for (let gz = 25; gz <= 49; gz++) {
    for (let gx = 25; gx <= 49; gx++) {
      if (hospitalDoors.length >= 12) break;
      if (grid[gz][gx] !== 0 || isLobbyCell(gx, gz)) continue;
      if (gx >= 34 && gx <= 40 && gz >= 25 && gz <= 36) continue;
      if (gx === 37 && gz === 44) continue; // Keep Centipede spawn clear

      const wallN = grid[gz - 1][gx] === 1;
      const wallS = grid[gz + 1][gx] === 1;
      const wallW = grid[gz][gx - 1] === 1;
      const wallE = grid[gz][gx + 1] === 1;

      const isEwDoorway = wallW && wallE && !wallN && !wallS;
      const isNsDoorway = wallN && wallS && !wallW && !wallE;
      if (!isEwDoorway && !isNsDoorway) continue;

      const wp = gridToWorld(gx, gz);
      const nearProp = props.some((pr) => Math.hypot(pr.x - wp.x, pr.z - wp.z) < 2.6);
      const nearDoor = hospitalDoors.some((d) => Math.hypot(d.x - wp.x, d.z - wp.z) < 7.8);
      if (nearProp || nearDoor) continue;

      const roll = rand();
      hospitalDoors.push({
        x: wp.x,
        z: wp.z,
        orientation: isEwDoorway ? 'ew' : 'ns',
        initialOpen: roll < 0.28,
        ajar: roll >= 0.28 && roll < 0.65,
      });
    }
  }

  // Ward signs along hospital spine
  [
    { gx: 37, gz: 26, rotY: 0, idx: 0 },
    { gx: 37, gz: 36, rotY: 0, idx: 1 },
    { gx: 26, gz: 37, rotY: Math.PI / 2, idx: 2 },
    { gx: 48, gz: 37, rotY: -Math.PI / 2, idx: 4 },
  ].forEach((ws) => {
    const p = gridToWorld(ws.gx, ws.gz);
    wardSigns.push({ x: p.x, z: p.z, rotationY: ws.rotY, signIndex: ws.idx });
  });

  // Fluorescent Panels & Exposed Pipes across Hospital + Culvert + Substation
  for (let gz = 6; gz < GRID_SIZE - 6; gz += 2) {
    for (let gx = 5; gx < GRID_SIZE - 6; gx += 2) {
      if (grid[gz][gx] !== 0 || !indoorMask[gz][gx]) continue;
      const isLobby = isLobbyCell(gx, gz);
      const isActivePool = isLobby || rand() < 0.24;
      fluorescentCells.push({ gx, gz, isActivePool });

      if (rand() < 0.45) {
        const wp = gridToWorld(gx, gz);
        pipeSegments.push({ x: wp.x, z: wp.z, rotY: gx === 37 ? 0 : Math.PI / 2 });
      }
    }
  }

  // Moonlight Transom Windows along Hospital interior corridors
  [
    { gx: 34, gz: 31, rotY: Math.PI / 2 },
    { gx: 40, gz: 31, rotY: -Math.PI / 2 },
    { gx: 37, gz: 40, rotY: 0 },
    { gx: 29, gz: 37, rotY: Math.PI / 2 },
    { gx: 45, gz: 37, rotY: -Math.PI / 2 },
  ].forEach((w) => {
    const wp = gridToWorld(w.gx, w.gz);
    moonlightWindows.push({ x: wp.x, z: wp.z, rotY: w.rotY });
  });

  // 6. Monster Spawns & Zone Patrol Waypoints
  const eelStart = gridToWorld(56, 30);
  const centipedeStart = gridToWorld(37, 44);
  const sharkStart = gridToWorld(11, 36);

  const hospitalPatrolWaypoints: WorldPoint[] = [
    gridToWorld(28, 28),
    gridToWorld(46, 28),
    gridToWorld(28, 46),
    gridToWorld(46, 46),
    gridToWorld(37, 37),
    gridToWorld(37, 56),
  ];

  const courtyardPatrolWaypoints: WorldPoint[] = [
    gridToWorld(58, 20),
    gridToWorld(59, 44),
    gridToWorld(44, 10),
    gridToWorld(20, 8),
    gridToWorld(37, 20),
    gridToWorld(40, 58),
  ];

  const sharkWaypoints: WorldPoint[] = [
    gridToWorld(10, 14),
    gridToWorld(11, 23),
    gridToWorld(11, 36),
    gridToWorld(10, 50),
    gridToWorld(19, 18),
    gridToWorld(19, 37),
    gridToWorld(19, 53),
    gridToWorld(25, 37),
    gridToWorld(30, 37),
    gridToWorld(37, 37),
    gridToWorld(37, 45),
    gridToWorld(45, 37),
    gridToWorld(28, 46),
    gridToWorld(46, 46),
  ];

  const piranhaWaypoints: WorldPoint[] = [
    gridToWorld(10, 16),
    gridToWorld(10, 26),
    gridToWorld(11, 36),
    gridToWorld(10, 46),
    gridToWorld(11, 54),
    gridToWorld(18, 20),
    gridToWorld(19, 32),
    gridToWorld(19, 38),
    gridToWorld(19, 50),
    gridToWorld(14, 23),
    gridToWorld(14, 37),
    gridToWorld(14, 50),
    gridToWorld(26, 37),
    gridToWorld(33, 37),
    gridToWorld(37, 37),
    gridToWorld(37, 43),
    gridToWorld(41, 37),
  ];

  const patrolWaypoints: WorldPoint[] = [
    ...hospitalPatrolWaypoints,
    ...courtyardPatrolWaypoints,
  ];

  return {
    seed,
    size: GRID_SIZE,
    grid,
    indoorMask,
    fenceMask,
    asphaltMask,
    floodedRects,
    dryLedges,
    playerStart,
    eelStart,
    centipedeStart,
    sharkStart,
    exitWorldPos,
    exitNormal,
    generators,
    worldItems,
    fluorescentCells,
    moonlightWindows,
    pipeSegments,
    props,
    wardSigns,
    wallPosters,
    mirrors,
    hospitalDoors,
    ambulances,
    pineTrees,
    streetLamps,
    patrolWaypoints,
    sharkWaypoints,
    piranhaWaypoints,
    hospitalPatrolWaypoints,
    courtyardPatrolWaypoints,
    bloodSpots,
  };
}
