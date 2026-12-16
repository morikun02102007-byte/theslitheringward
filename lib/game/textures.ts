import * as THREE from 'three';

export interface ProceduralTextureSet {
  wallMap: THREE.CanvasTexture;
  wallNormal: THREE.CanvasTexture;
  wallRoughness: THREE.CanvasTexture;
  wallAo: THREE.CanvasTexture;

  floorMap: THREE.CanvasTexture;
  floorNormal: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  floorAo: THREE.CanvasTexture;

  ceilingMap: THREE.CanvasTexture;
  ceilingNormal: THREE.CanvasTexture;
  ceilingRoughness: THREE.CanvasTexture;
  ceilingAo: THREE.CanvasTexture;

  ceilingLightMap: THREE.CanvasTexture;
  baseboardMap: THREE.CanvasTexture;

  rustMetalMap: THREE.CanvasTexture;
  rustMetalNormal: THREE.CanvasTexture;
  rustMetalRoughness: THREE.CanvasTexture;
  rustMetalMetalness: THREE.CanvasTexture;
  rustMetalAo: THREE.CanvasTexture;

  lockerMap: THREE.CanvasTexture;
  lockerNormal: THREE.CanvasTexture;
  lockerRoughness: THREE.CanvasTexture;
  lockerMetalness: THREE.CanvasTexture;
  lockerAo: THREE.CanvasTexture;

  lensDirtMap: THREE.CanvasTexture;
  dustSpriteMap: THREE.CanvasTexture;
  mattressMap: THREE.CanvasTexture;
  mattressNormal: THREE.CanvasTexture;
  curtainMap: THREE.CanvasTexture;
  curtainNormal: THREE.CanvasTexture;

  eelSkinMap: THREE.CanvasTexture;
  eelSkinNormal: THREE.CanvasTexture;
  eelSkinRoughness: THREE.CanvasTexture;
  eelSkinAo: THREE.CanvasTexture;

  corpseSkinMap: THREE.CanvasTexture;
  corpseSkinNormal: THREE.CanvasTexture;
  corpseSkinRoughness: THREE.CanvasTexture;

  centipedeChitinMap: THREE.CanvasTexture;
  centipedeChitinNormal: THREE.CanvasTexture;
  centipedeChitinRoughness: THREE.CanvasTexture;

  centipedeFaceMap: THREE.CanvasTexture;
  centipedeFaceNormal: THREE.CanvasTexture;
  centipedeFaceRoughness: THREE.CanvasTexture;

  sharkSkinMap: THREE.CanvasTexture;
  sharkSkinNormal: THREE.CanvasTexture;
  sharkSkinRoughness: THREE.CanvasTexture;

  sharkFaceMap: THREE.CanvasTexture;
  sharkFaceNormal: THREE.CanvasTexture;

  mirrorGrimeMap: THREE.CanvasTexture;
  reflectionSharkMap: THREE.CanvasTexture;
  reflectionCentipedeMap: THREE.CanvasTexture;

  exitLockedMap: THREE.CanvasTexture;
  exitUnlockedMap: THREE.CanvasTexture;
  wardSignMaps: THREE.CanvasTexture[];
  wallPosterMaps: THREE.CanvasTexture[];

  asphaltMap: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  soilMap: THREE.CanvasTexture;
  soilNormal: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  pineNeedleMap: THREE.CanvasTexture;
  culvertWaterNormal: THREE.CanvasTexture;
  ambulanceMap: THREE.CanvasTexture;
  generatorMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  doorMap: THREE.CanvasTexture;
  doorNormal: THREE.CanvasTexture;
  doorRoughness: THREE.CanvasTexture;
  paperMapTex: THREE.CanvasTexture;
  paperMapCanvas: HTMLCanvasElement;
  paperMapCtx: CanvasRenderingContext2D;
  dispose: () => void;
}

/**
 * Ensures BufferGeometry exposes `uv1` (Three.js r151+ default UV channel for aoMap).
 */
export function ensureAoUv1<T extends THREE.BufferGeometry>(geo: T): T {
  if (geo.attributes.uv && !geo.attributes.uv1) {
    geo.setAttribute('uv1', geo.attributes.uv);
  }
  return geo;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a grayscale heightmap canvas into a seamless tangent-space Normal Map
 * using a wrapping 3x3 Sobel kernel.
 */
function heightCanvasToNormalCanvas(heightCanvas: HTMLCanvasElement, strength: number): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const inv255 = 1 / 255;
  const wMask = w - 1;
  const hMask = h - 1;
  const isPow2 = (w & wMask) === 0 && (h & hMask) === 0;

  for (let y = 0; y < h; y++) {
    const ym1 = isPow2 ? (y - 1) & hMask : (y - 1 + h) % h;
    const yp1 = isPow2 ? (y + 1) & hMask : (y + 1) % h;
    const rowM1 = ym1 * w;
    const row0 = y * w;
    const rowP1 = yp1 * w;

    for (let x = 0; x < w; x++) {
      const xm1 = isPow2 ? (x - 1) & wMask : (x - 1 + w) % w;
      const xp1 = isPow2 ? (x + 1) & wMask : (x + 1) % w;

      const tl = srcData[(rowM1 + xm1) * 4] * inv255;
      const t = srcData[(rowM1 + x) * 4] * inv255;
      const tr = srcData[(rowM1 + xp1) * 4] * inv255;
      const l = srcData[(row0 + xm1) * 4] * inv255;
      const r = srcData[(row0 + xp1) * 4] * inv255;
      const bl = srcData[(rowP1 + xm1) * 4] * inv255;
      const b = srcData[(rowP1 + x) * 4] * inv255;
      const br = srcData[(rowP1 + xp1) * 4] * inv255;

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;

      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = dz * invLen;

      const idx = (row0 + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

function addMicroGrain(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  amplitude: number
): void {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amplitude;
    d[i] = Math.min(255, Math.max(0, d[i] + n));
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * 512x512 Full PBR Hospital Wall:
 * Top half: Peeling pale mint-green hospital paint + exposed cracked plaster.
 * Bottom half: Grimy dark-green/slate ceramic tiles + water drip stains + AO seams.
 */
function drawHospitalWall(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  ao: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rand = mulberry32(314159);
  const splitY = Math.floor(size * 0.52);

  // 1. Top Half: Aged peeling paint over plaster
  ctx.fillStyle = '#c1cec2';
  ctx.fillRect(0, 0, size, splitY);

  hCtx.fillStyle = '#9e9e9e';
  hCtx.fillRect(0, 0, size, splitY);

  // Matte-eggshell hospital paint roughness (~0.74)
  rCtx.fillStyle = 'rgb(188, 188, 188)';
  rCtx.fillRect(0, 0, size, splitY);

  aCtx.fillStyle = '#f2f2f2';
  aCtx.fillRect(0, 0, size, splitY);

  // Peeling paint flakes exposing rough dark plaster underneath
  for (let i = 0; i < 34; i++) {
    const px = rand() * size;
    const py = rand() * (splitY - 20);
    const pw = 14 + rand() * 52;
    const ph = 8 + rand() * 32;
    const rot = rand() * 0.7;

    const drawPeel = (ox: number) => {
      ctx.fillStyle = 'rgba(116, 122, 110, 0.78)';
      ctx.beginPath();
      ctx.ellipse(px + ox, py, pw * 0.5, ph * 0.45, rot, 0, Math.PI * 2);
      ctx.fill();

      // Curled paint rim highlight
      ctx.strokeStyle = 'rgba(232, 238, 228, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Recessed exposed plaster on heightmap + raised curled rim
      hCtx.fillStyle = 'rgba(72, 72, 72, 0.85)';
      hCtx.beginPath();
      hCtx.ellipse(px + ox, py, pw * 0.5, ph * 0.45, rot, 0, Math.PI * 2);
      hCtx.fill();
      hCtx.strokeStyle = 'rgba(225, 225, 225, 0.9)';
      hCtx.lineWidth = 1.5;
      hCtx.stroke();

      // Rough matte plaster (~0.92)
      rCtx.fillStyle = 'rgb(235, 235, 235)';
      rCtx.beginPath();
      rCtx.ellipse(px + ox, py, pw * 0.5, ph * 0.45, rot, 0, Math.PI * 2);
      rCtx.fill();

      // AO shadow under peeling lip
      aCtx.strokeStyle = 'rgba(85, 85, 85, 0.75)';
      aCtx.lineWidth = 3;
      aCtx.beginPath();
      aCtx.ellipse(px + ox, py, pw * 0.5, ph * 0.45, rot, 0, Math.PI * 2);
      aCtx.stroke();
    };
    drawPeel(0);
    drawPeel(size);
    drawPeel(-size);
  }

  // Hairline wall plaster cracks
  for (let i = 0; i < 16; i++) {
    let cx = rand() * size;
    let cy = rand() * splitY;
    ctx.strokeStyle = 'rgba(65, 72, 66, 0.48)';
    ctx.lineWidth = 1.0;
    hCtx.strokeStyle = '#3c3c3c';
    hCtx.lineWidth = 1.2;
    aCtx.strokeStyle = 'rgba(110, 110, 110, 0.65)';
    aCtx.lineWidth = 1.5;

    ctx.beginPath();
    hCtx.beginPath();
    aCtx.beginPath();
    ctx.moveTo(cx, cy);
    hCtx.moveTo(cx, cy);
    aCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (rand() - 0.5) * 32.5;
      cy += (rand() - 0.5) * 24;
      ctx.lineTo(cx, cy);
      hCtx.lineTo(cx, cy);
      aCtx.lineTo(cx, cy);
    }
    ctx.stroke();
    hCtx.stroke();
    aCtx.stroke();
  }

  // 2. Dado / Chair Rail Bumper Strip
  ctx.fillStyle = '#2d3933';
  ctx.fillRect(0, splitY - 9, size, 15);
  ctx.fillStyle = '#5e7066';
  ctx.fillRect(0, splitY - 9, size, 3);

  hCtx.fillStyle = '#efefef';
  hCtx.fillRect(0, splitY - 9, size, 15);
  rCtx.fillStyle = 'rgb(120, 120, 120)';
  rCtx.fillRect(0, splitY - 9, size, 15);

  aCtx.fillStyle = '#707070';
  aCtx.fillRect(0, splitY + 6, size, 8);

  // 3. Bottom Half: Glossy dirty dark-green / slate ceramic tiles
  ctx.fillStyle = '#3f4f47';
  ctx.fillRect(0, splitY + 6, size, size - splitY - 6);
  hCtx.fillStyle = '#b4b4b4';
  hCtx.fillRect(0, splitY + 6, size, size - splitY - 6);
  // Ceramic tiles have glossy glaze (~0.24 = ~61)
  rCtx.fillStyle = 'rgb(62, 62, 62)';
  rCtx.fillRect(0, splitY + 6, size, size - splitY - 6);
  aCtx.fillStyle = '#ececec';
  aCtx.fillRect(0, splitY + 6, size, size - splitY - 6);

  const tileCols = 8;
  const tileRows = 6;
  const tileW = size / tileCols;
  const tileH = (size - splitY - 6) / tileRows;

  for (let r = 0; r < tileRows; r++) {
    for (let c = 0; c < tileCols; c++) {
      const tx = c * tileW;
      const ty = splitY + 6 + r * tileH;
      const shade = Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgb(${62 + shade}, ${80 + shade}, ${72 + shade})`;
      ctx.fillRect(tx + 2, ty + 2, tileW - 4, tileH - 4);

      // Subtle glossy highlight bevel on top tile edge
      ctx.fillStyle = 'rgba(186, 212, 200, 0.14)';
      ctx.fillRect(tx + 2.5, ty + 2.5, tileW - 5, 3);

      // Grout mortar seams
      ctx.strokeStyle = '#222a25';
      ctx.lineWidth = 3;
      ctx.strokeRect(tx, ty, tileW, tileH);

      hCtx.strokeStyle = '#3a3a3a';
      hCtx.lineWidth = 3;
      hCtx.strokeRect(tx, ty, tileW, tileH);

      rCtx.strokeStyle = 'rgb(228, 228, 228)';
      rCtx.lineWidth = 3.5;
      rCtx.strokeRect(tx, ty, tileW, tileH);

      aCtx.strokeStyle = '#5c5c5c';
      aCtx.lineWidth = 4;
      aCtx.strokeRect(tx, ty, tileW, tileH);

      if (rand() < 0.15) {
        ctx.strokeStyle = 'rgba(20, 26, 22, 0.72)';
        ctx.lineWidth = 1.2;
        hCtx.strokeStyle = '#242424';
        hCtx.lineWidth = 1.5;
        ctx.beginPath();
        hCtx.beginPath();
        ctx.moveTo(tx + 4, ty + 4);
        hCtx.moveTo(tx + 4, ty + 4);
        ctx.lineTo(tx + tileW * 0.55, ty + tileH * 0.62);
        hCtx.lineTo(tx + tileW * 0.55, ty + tileH * 0.62);
        ctx.lineTo(tx + tileW - 5, ty + tileH * 0.82);
        hCtx.lineTo(tx + tileW - 5, ty + tileH * 0.82);
        ctx.stroke();
        hCtx.stroke();
      }
    }
  }

  // 4. Vertical damp water streaks (wet sheen on roughness map!)
  for (let i = 0; i < 28; i++) {
    const sx = rand() * size;
    const sy = rand() * size * 0.7;
    const len = 40 + rand() * 130;
    const w = 2.5 + rand() * 7;
    const grad = ctx.createLinearGradient(sx, sy, sx, sy + len);
    grad.addColorStop(0, 'rgba(32, 42, 34, 0.36)');
    grad.addColorStop(1, 'rgba(32, 42, 34, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, sy, w, len);

    const rGrad = rCtx.createLinearGradient(sx, sy, sx, sy + len);
    rGrad.addColorStop(0, 'rgba(42, 42, 42, 0.65)');
    rGrad.addColorStop(1, 'rgba(42, 42, 42, 0)');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(sx, sy, w, len);
  }

  // Subtle plaster micro-grain on color & heightmap
  addMicroGrain(ctx, size, rand, 12);
  addMicroGrain(hCtx, size, rand, 14);

  // Baseboard AO & damp stain fade
  const dampGrad = ctx.createLinearGradient(0, size * 0.82, 0, size);
  dampGrad.addColorStop(0, 'rgba(18, 24, 20, 0)');
  dampGrad.addColorStop(1, 'rgba(16, 20, 18, 0.58)');
  ctx.fillStyle = dampGrad;
  ctx.fillRect(0, size * 0.82, size, size * 0.18);

  const aoBot = aCtx.createLinearGradient(0, size * 0.85, 0, size);
  aoBot.addColorStop(0, 'rgba(0,0,0,0)');
  aoBot.addColorStop(1, 'rgba(40,40,40,0.68)');
  aCtx.fillStyle = aoBot;
  aCtx.fillRect(0, size * 0.85, size, size * 0.15);

  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 3.1);

  return {
    map: configureTexture(cCanvas, 1.35, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1.35, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1.35, 1, maxAnisotropy, false),
    ao: configureTexture(aCanvas, 1.35, 1, maxAnisotropy, false),
  };
}

/**
 * 512x512 Full PBR Wet Hospital Linoleum Floors:
 * Varying roughness: ~0.12 (31) in damp reflective puddles, ~0.65 (166) in dusty areas.
 */
function drawLinoleumFloor(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  ao: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rand = mulberry32(82714);

  ctx.fillStyle = '#778079';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#9c9c9c';
  hCtx.fillRect(0, 0, size, size);
  // Base dusty/worn linoleum roughness (~0.60 -> 153)
  rCtx.fillStyle = 'rgb(152, 152, 152)';
  rCtx.fillRect(0, 0, size, size);
  aCtx.fillStyle = '#f0f0f0';
  aCtx.fillRect(0, 0, size, size);

  const gridCount = 4;
  const tSize = size / gridCount;

  for (let r = 0; r < gridCount; r++) {
    for (let c = 0; c < gridCount; c++) {
      const tx = c * tSize;
      const ty = r * tSize;
      const checker = (r + c) % 2 === 0 ? 7 : -7;
      const jitter = Math.floor((rand() - 0.5) * 14);
      const base = 122 + checker + jitter;

      ctx.fillStyle = `rgb(${base - 4}, ${base + 4}, ${base - 1})`;
      ctx.fillRect(tx + 1.5, ty + 1.5, tSize - 3, tSize - 3);

      // Subtle per-tile roughness variation (worn waxed areas ~0.44 -> 112, dusty ~0.65 -> 166)
      const tileRough = rand() > 0.45 ? 114 + Math.floor(rand() * 24) : 148 + Math.floor(rand() * 22);
      rCtx.fillStyle = `rgb(${tileRough}, ${tileRough}, ${tileRough})`;
      rCtx.fillRect(tx + 1.5, ty + 1.5, tSize - 3, tSize - 3);

      // Linoleum marble flecks
      for (let f = 0; f < 64; f++) {
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(212, 222, 214, 0.14)' : 'rgba(56, 62, 58, 0.16)';
        ctx.fillRect(
          tx + 4 + rand() * (tSize - 10),
          ty + 4 + rand() * (tSize - 10),
          1.5 + rand() * 6,
          1 + rand() * 3
        );
      }

      // Tile seams
      ctx.strokeStyle = '#323834';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tx, ty, tSize, tSize);

      hCtx.strokeStyle = '#363636';
      hCtx.lineWidth = 3;
      hCtx.strokeRect(tx, ty, tSize, tSize);

      // Dusty seams (~0.68 -> 174)
      rCtx.strokeStyle = 'rgb(174, 174, 174)';
      rCtx.lineWidth = 3.5;
      rCtx.strokeRect(tx, ty, tSize, tSize);

      aCtx.strokeStyle = '#525252';
      aCtx.lineWidth = 4;
      aCtx.strokeRect(tx, ty, tSize, tSize);
    }
  }

  // Cracks across linoleum
  for (let i = 0; i < 18; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    ctx.strokeStyle = 'rgba(28, 32, 30, 0.72)';
    ctx.lineWidth = 1.4;
    hCtx.strokeStyle = '#1c1c1c';
    hCtx.lineWidth = 1.6;
    aCtx.strokeStyle = '#484848';
    aCtx.lineWidth = 2;

    ctx.beginPath();
    hCtx.beginPath();
    aCtx.beginPath();
    ctx.moveTo(cx, cy);
    hCtx.moveTo(cx, cy);
    aCtx.moveTo(cx, cy);

    const segs = 4 + Math.floor(rand() * 6);
    for (let s = 0; s < segs; s++) {
      cx += (rand() - 0.5) * 43;
      cy += (rand() - 0.5) * 43;
      ctx.lineTo(cx, cy);
      hCtx.lineTo(cx, cy);
      aCtx.lineTo(cx, cy);
    }
    ctx.stroke();
    hCtx.stroke();
    aCtx.stroke();
  }

  // Dusty scuffed patches (~0.65 -> 166)
  for (let i = 0; i < 14; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const rad = 22.5 + rand() * 47.5;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(sx + ox, sy + oy, 2, sx + ox, sy + oy, rad);
        g.addColorStop(0, 'rgba(132, 134, 126, 0.24)');
        g.addColorStop(1, 'rgba(132, 134, 126, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx + ox, sy + oy, rad, 0, Math.PI * 2);
        ctx.fill();

        const rg = rCtx.createRadialGradient(sx + ox, sy + oy, 2, sx + ox, sy + oy, rad);
        rg.addColorStop(0, 'rgba(166, 166, 166, 0.85)');
        rg.addColorStop(1, 'rgba(166, 166, 166, 0)');
        rCtx.fillStyle = rg;
        rCtx.beginPath();
        rCtx.arc(sx + ox, sy + oy, rad, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  }

  // Wet damp puddles (~0.12 roughness -> pixel ~31) for crisp specular reflections
  for (let i = 0; i < 18; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const rad = 22 + rand() * 56;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const grad = ctx.createRadialGradient(sx + ox, sy + oy, 3, sx + ox, sy + oy, rad);
        grad.addColorStop(0, 'rgba(32, 40, 36, 0.42)');
        grad.addColorStop(0.75, 'rgba(32, 40, 36, 0.16)');
        grad.addColorStop(1, 'rgba(32, 40, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx + ox, sy + oy, rad, 0, Math.PI * 2);
        ctx.fill();

        // Pixel 31/255 = 0.12 roughness inside damp puddles!
        const rGrad = rCtx.createRadialGradient(sx + ox, sy + oy, 3, sx + ox, sy + oy, rad);
        rGrad.addColorStop(0, 'rgba(31, 31, 31, 0.94)');
        rGrad.addColorStop(0.65, 'rgba(42, 42, 42, 0.72)');
        rGrad.addColorStop(1, 'rgba(31, 31, 31, 0)');
        rCtx.fillStyle = rGrad;
        rCtx.beginPath();
        rCtx.arc(sx + ox, sy + oy, rad, 0, Math.PI * 2);
        rCtx.fill();

        // Smooth out puddles on heightmap so water surface reflects cleanly
        hCtx.fillStyle = 'rgba(160, 160, 160, 0.45)';
        hCtx.beginPath();
        hCtx.arc(sx + ox, sy + oy, rad * 0.62, 0, Math.PI * 2);
        hCtx.fill();
      }
    }
  }

  addMicroGrain(ctx, size, rand, 10);
  addMicroGrain(hCtx, size, rand, 10);

  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 2.8);

  return {
    map: configureTexture(cCanvas, 26, 26, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 26, 26, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 26, 26, maxAnisotropy, false),
    ao: configureTexture(aCanvas, 26, 26, maxAnisotropy, false),
  };
}

/**
 * 512x512 Full PBR Concrete Ceiling with formwork seams, aggregate normal & water stains.
 */
function drawConcreteCeiling(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  ao: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rand = mulberry32(55210);

  ctx.fillStyle = '#5a605c';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#909090';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(222, 222, 222)';
  rCtx.fillRect(0, 0, size, size);
  aCtx.fillStyle = '#efefef';
  aCtx.fillRect(0, 0, size, size);

  addMicroGrain(ctx, size, rand, 24);
  addMicroGrain(hCtx, size, rand, 32);

  // Slab formwork joints
  ctx.strokeStyle = 'rgba(32, 36, 34, 0.62)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(0, 0, size / 2, size);
  ctx.strokeRect(size / 2, 0, size / 2, size);

  hCtx.strokeStyle = '#383838';
  hCtx.lineWidth = 4;
  hCtx.strokeRect(0, 0, size / 2, size);
  hCtx.strokeRect(size / 2, 0, size / 2, size);

  aCtx.strokeStyle = '#555555';
  aCtx.lineWidth = 5;
  aCtx.strokeRect(0, 0, size / 2, size);
  aCtx.strokeRect(size / 2, 0, size / 2, size);

  // Dark damp ceiling leak rings
  for (let i = 0; i < 12; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 26 + rand() * 65;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, 'rgba(28, 32, 28, 0.48)');
    g.addColorStop(1, 'rgba(28, 32, 28, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const rg = rCtx.createRadialGradient(x, y, 4, x, y, rad);
    rg.addColorStop(0, 'rgba(128, 128, 128, 0.65)');
    rg.addColorStop(1, 'rgba(128, 128, 128, 0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 2.2);

  return {
    map: configureTexture(canvas, 22, 22, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 22, 22, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 22, 22, maxAnisotropy, false),
    ao: configureTexture(aCanvas, 22, 22, maxAnisotropy, false),
  };
}

/**
 * Cold white / cyan industrial fluorescent tube housing (#d8f3ff).
 */
function drawHospitalFluorescentTube(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#333b3e';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#536268';
  ctx.fillRect(10, 10, w - 20, h - 20);

  const drawTube = (y: number) => {
    const grad = ctx.createLinearGradient(0, y, 0, y + 34);
    grad.addColorStop(0, '#7cc6e8');
    grad.addColorStop(0.35, '#d8f3ff');
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(0.65, '#d8f3ff');
    grad.addColorStop(1, '#7cc6e8');
    ctx.fillStyle = grad;
    ctx.fillRect(18, y, w - 36, 34);

    ctx.fillStyle = 'rgba(28, 38, 42, 0.45)';
    ctx.fillRect(18, y, 12, 34);
    ctx.fillRect(w - 30, y, 12, 34);
  };

  drawTube(22);
  drawTube(72);

  return configureTexture(canvas, 1, 1, maxAnisotropy, true);
}

function drawBaseboard(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(4191);

  ctx.fillStyle = '#232b27';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(12, 16, 14, ${0.2 + rand() * 0.25})`;
    ctx.fillRect(rand() * size, rand() * size, 8 + rand() * 24, 3);
  }
  return configureTexture(canvas, 2, 1, maxAnisotropy, true);
}

/**
 * 512x512 Rusted Steel PBR maps (with Metalness map so bare metal gleams at 0.85 while rust pits are matte).
 */
function drawRustMetal(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  metalness: THREE.CanvasTexture;
  ao: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const mCanvas = document.createElement('canvas');
  mCanvas.width = size;
  mCanvas.height = size;
  const mCtx = mCanvas.getContext('2d')!;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rand = mulberry32(9182);

  // Bare brushed steel base
  ctx.fillStyle = '#5c6360';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#b0b0b0';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(88, 88, 88)';
  rCtx.fillRect(0, 0, size, size);
  // White = full metalness multiplier (0.85 on material)
  mCtx.fillStyle = 'rgb(255, 255, 255)';
  mCtx.fillRect(0, 0, size, size);
  aCtx.fillStyle = '#eaeaea';
  aCtx.fillRect(0, 0, size, size);

  // Brushed metal streaks
  for (let i = 0; i < 180; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(135,145,142,0.16)' : 'rgba(48,54,52,0.16)';
    ctx.lineWidth = 0.6 + rand() * 1.0;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // Oxidized pitted rust blobs
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 9 + rand() * 38;

    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(116, 56, 28, 0.72)');
    g.addColorStop(0.65, 'rgba(84, 42, 24, 0.4)');
    g.addColorStop(1, 'rgba(84, 42, 24, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Pitted corrosion height depression
    const hg = hCtx.createRadialGradient(x, y, 1, x, y, r);
    hg.addColorStop(0, 'rgba(54, 54, 54, 0.75)');
    hg.addColorStop(1, 'rgba(54, 54, 54, 0)');
    hCtx.fillStyle = hg;
    hCtx.beginPath();
    hCtx.arc(x, y, r, 0, Math.PI * 2);
    hCtx.fill();

    // Rust is rough & non-metallic
    const rg = rCtx.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, 'rgba(232, 232, 232, 0.85)');
    rg.addColorStop(1, 'rgba(232, 232, 232, 0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();

    const mg = mCtx.createRadialGradient(x, y, 1, x, y, r);
    mg.addColorStop(0, 'rgba(36, 36, 36, 0.88)');
    mg.addColorStop(1, 'rgba(36, 36, 36, 0)');
    mCtx.fillStyle = mg;
    mCtx.beginPath();
    mCtx.arc(x, y, r, 0, Math.PI * 2);
    mCtx.fill();

    const ag = aCtx.createRadialGradient(x, y, 1, x, y, r);
    ag.addColorStop(0, 'rgba(92, 92, 92, 0.45)');
    ag.addColorStop(1, 'rgba(92, 92, 92, 0)');
    aCtx.fillStyle = ag;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  addMicroGrain(ctx, size, rand, 14);
  addMicroGrain(hCtx, size, rand, 22);

  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 2.8);

  return {
    map: configureTexture(cCanvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1, 1, maxAnisotropy, false),
    metalness: configureTexture(mCanvas, 1, 1, maxAnisotropy, false),
    ao: configureTexture(aCanvas, 1, 1, maxAnisotropy, false),
  };
}

function drawStainedMattress(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rand = mulberry32(6161);

  ctx.fillStyle = '#b4b8ad';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#909090';
  hCtx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(122, 138, 132, 0.24)';
  for (let x = 0; x < size; x += 24) {
    ctx.fillRect(x, 0, 8, size);
    hCtx.fillStyle = '#a4a4a4';
    hCtx.fillRect(x, 0, 8, size);
  }

  for (let i = 0; i < 18; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 68;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(98, 86, 52, 0.36)');
    g.addColorStop(1, 'rgba(98, 86, 52, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  addMicroGrain(hCtx, size, rand, 18);
  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 1.8);

  return {
    map: configureTexture(canvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
  };
}

function drawPrivacyCurtain(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  ctx.fillStyle = '#a3b8ae';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 48) {
    const g = ctx.createLinearGradient(x, 0, x + 48, 0);
    g.addColorStop(0, 'rgba(55, 72, 65, 0.35)');
    g.addColorStop(0.5, 'rgba(210, 228, 220, 0.22)');
    g.addColorStop(1, 'rgba(55, 72, 65, 0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 48, size);

    const hg = hCtx.createLinearGradient(x, 0, x + 48, 0);
    hg.addColorStop(0, '#444444');
    hg.addColorStop(0.5, '#d4d4d4');
    hg.addColorStop(1, '#444444');
    hCtx.fillStyle = hg;
    hCtx.fillRect(x, 0, 48, size);
  }

  const gBot = ctx.createLinearGradient(0, size * 0.75, 0, size);
  gBot.addColorStop(0, 'rgba(42, 48, 42, 0)');
  gBot.addColorStop(1, 'rgba(42, 48, 42, 0.45)');
  ctx.fillStyle = gBot;
  ctx.fillRect(0, size * 0.75, size, size * 0.25);

  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 2.2);

  return {
    map: configureTexture(canvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
  };
}

function drawExitSign(maxAnisotropy: number, unlocked: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1210';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = unlocked ? '#4ade80' : '#991b1b';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  const fontStack = '"Be Vietnam Pro", "Oswald", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (unlocked) {
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#4ade80';
    ctx.font = `700 46px ${fontStack}`;
    ctx.fillText('LỐI THOÁT HIỂM', w / 2, h / 2 - 22, w - 48);
    ctx.font = `600 26px ${fontStack}`;
    ctx.fillText('THANG MÁY ĐÃ MỞ', w / 2, h / 2 + 44, w - 48);
  } else {
    ctx.shadowColor = '#dc2626';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ef4444';
    ctx.font = `700 46px ${fontStack}`;
    ctx.fillText('LỐI THOÁT HIỂM', w / 2, h / 2 - 22, w - 48);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fca5a5';
    ctx.font = `600 24px ${fontStack}`;
    ctx.fillText('CẦN 5 CHÌA KHÓA', w / 2, h / 2 + 44, w - 48);
  }

  const tex = configureTexture(canvas, 1, 1, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function drawWardSign(
  maxAnisotropy: number,
  label: string,
  sublabel: string,
  tone: 'cyan' | 'red' | 'amber' | 'green' = 'cyan'
): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const palette = {
    cyan: { bg: '#15201c', border: '#6c8b7e', title: '#d8f3ff', sub: '#8eb6a7' },
    red: { bg: '#1b1112', border: '#8f3838', title: '#fca5a5', sub: '#d48484' },
    amber: { bg: '#1c1910', border: '#9c772e', title: '#fde68a', sub: '#c7a45a' },
    green: { bg: '#111f16', border: '#3e8c5b', title: '#86efac', sub: '#6bc28c' },
  }[tone];

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Subtle weathered corner rivets
  ctx.fillStyle = 'rgba(20, 24, 22, 0.85)';
  for (const [rx, ry] of [
    [22, 22],
    [w - 22, 22],
    [22, h - 22],
    [w - 22, h - 22],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const fontStack = '"Be Vietnam Pro", "Oswald", system-ui, -apple-system, sans-serif';
  ctx.fillStyle = palette.title;
  ctx.font = `700 ${label.length > 16 ? 34 : 44}px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2 - 20, w - 44);

  ctx.fillStyle = palette.sub;
  ctx.font = `600 20px ${fontStack}`;
  ctx.fillText(sublabel, w / 2, h / 2 + 40, w - 48);

  const tex = configureTexture(canvas, 1, 1, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Faded Vietnamese Hospital Notice Posters & Yellowed Patient Charts for corridor walls.
 */
function drawVietnameseHospitalNotice(
  maxAnisotropy: number,
  variant: 0 | 1 | 2
): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(3090 + variant * 137);
  const fontStack = '"Be Vietnam Pro", system-ui, -apple-system, sans-serif';

  // Aged yellowed damp paper base
  ctx.fillStyle = variant === 1 ? '#b7c1b3' : variant === 2 ? '#cec39e' : '#c6bda0';
  ctx.fillRect(0, 0, w, h);

  // Paper wear & water stains
  for (let i = 0; i < 16; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const sr = 24 + rand() * 72;
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    g.addColorStop(0, 'rgba(62, 50, 32, 0.24)');
    g.addColorStop(1, 'rgba(62, 50, 32, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Masking tape strips at top corners
  ctx.fillStyle = 'rgba(182, 166, 120, 0.72)';
  ctx.save();
  ctx.translate(28, 12);
  ctx.rotate(-0.35);
  ctx.fillRect(-20, -7, 40, 14);
  ctx.restore();
  ctx.save();
  ctx.translate(w - 28, 12);
  ctx.rotate(0.35);
  ctx.fillRect(-20, -7, 40, 14);
  ctx.restore();

  ctx.strokeStyle = 'rgba(42, 46, 40, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  if (variant === 0) {
    // Urgent Quarantine Notice Poster
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(18, 26, w - 36, 44);
    ctx.fillStyle = '#f1e8d8';
    ctx.font = `700 20px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('THÔNG BÁO KHẨN', w / 2, 48, w - 48);

    ctx.fillStyle = '#202622';
    ctx.font = `700 15px ${fontStack}`;
    ctx.fillText('KHU CÁCH LY ĐẶC BIỆT', w / 2, 102, w - 40);

    ctx.fillStyle = '#333b35';
    ctx.font = `500 12px ${fontStack}`;
    ctx.fillText('NGHIÊM CẤM TỰ Ý RỜI PHÒNG', w / 2, 134, w - 40);
    ctx.fillText('SAU 22:00 GIỜ ĐÊM', w / 2, 154, w - 40);

    for (let y = 186; y <= 246; y += 20) {
      ctx.fillStyle = 'rgba(44, 52, 46, 0.35)';
      ctx.fillRect(32, y, w - 64 - rand() * 32, 6);
    }

    // Faded red quarantine stamp
    ctx.save();
    ctx.translate(w / 2 + 12, 304);
    ctx.rotate(-0.18);
    ctx.strokeStyle = 'rgba(153, 27, 27, 0.72)';
    ctx.lineWidth = 3;
    ctx.strokeRect(-72, -22, 144, 44);
    ctx.fillStyle = 'rgba(153, 27, 27, 0.78)';
    ctx.font = `700 16px ${fontStack}`;
    ctx.fillText('ĐÃ NIÊM PHONG', 0, 1, 132);
    ctx.restore();
  } else if (variant === 1) {
    // Hospital Silence & Anomaly Protocol Poster
    ctx.fillStyle = '#1f2b25';
    ctx.fillRect(18, 26, w - 36, 42);
    ctx.fillStyle = '#d8e8dc';
    ctx.font = `700 17px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NỘI QUY BỆNH VIỆN', w / 2, 47, w - 44);

    // Medical red cross symbol
    ctx.fillStyle = 'rgba(153, 27, 27, 0.78)';
    ctx.fillRect(w / 2 - 7, 88, 14, 40);
    ctx.fillRect(w / 2 - 20, 101, 40, 14);

    ctx.fillStyle = '#202824';
    ctx.font = `700 14px ${fontStack}`;
    ctx.fillText('GIỮ IM LẶNG TUYỆT ĐỐI', w / 2, 158, w - 40);
    ctx.font = `500 12px ${fontStack}`;
    ctx.fillStyle = '#333e38';
    ctx.fillText('KHÔNG TẠO TIẾNG ĐỘNG MẠNH', w / 2, 186, w - 40);
    ctx.fillText('BÁO CÁO NGAY DẤU HIỆU LẠ', w / 2, 208, w - 40);

    for (let y = 242; y <= 322; y += 18) {
      ctx.fillStyle = 'rgba(38, 46, 42, 0.32)';
      ctx.fillRect(30, y, w - 60 - rand() * 38, 5);
    }
  } else {
    // Yellowed Patient Chart / Medical Record Sheet
    ctx.fillStyle = '#1f2421';
    ctx.font = `700 16px ${fontStack}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PHIẾU THEO DÕI BỆNH ÁN', 24, 38, w - 48);

    ctx.fillStyle = '#7f1d1d';
    ctx.font = `600 12px ${fontStack}`;
    ctx.fillText('MÃ HỒ SƠ: 09-NHÀ XÁC', 24, 64, w - 48);

    ctx.strokeStyle = 'rgba(50, 56, 52, 0.4)';
    ctx.lineWidth = 1.5;
    for (let y = 92; y <= 240; y += 26) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(w - 22, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#2b322e';
    ctx.font = `500 12px ${fontStack}`;
    ctx.fillText('TRIỆU CHỨNG: CO GIẬT', 24, 110, w - 48);
    ctx.fillText('TÌNH TRẠNG: MẤT TÍCH', 24, 136, w - 48);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillText('CẢNH BÁO: KHÔNG MỞ CỬA', 24, 162, w - 48);

    // Jagged ECG waveform that flatlines
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(24, 286);
    ctx.lineTo(54, 286);
    ctx.lineTo(66, 256);
    ctx.lineTo(78, 314);
    ctx.lineTo(90, 266);
    ctx.lineTo(104, 286);
    ctx.lineTo(128, 286);
    ctx.lineTo(136, 272);
    ctx.lineTo(146, 294);
    ctx.lineTo(154, 286);
    ctx.lineTo(w - 24, 286);
    ctx.stroke();

    // Dried dark stain blotch
    const stain = ctx.createRadialGradient(184, 324, 4, 184, 324, 38);
    stain.addColorStop(0, 'rgba(68, 16, 16, 0.56)');
    stain.addColorStop(1, 'rgba(68, 16, 16, 0)');
    ctx.fillStyle = stain;
    ctx.beginPath();
    ctx.arc(184, 324, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  addMicroGrain(ctx, w, rand, 12);

  const tex = configureTexture(canvas, 1, 1, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * 512x512 Full PBR Enamel Metal Locker with stamped louvers, bare steel scratches & rust.
 */
function drawLockerMetal(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  metalness: THREE.CanvasTexture;
  ao: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const mCanvas = document.createElement('canvas');
  mCanvas.width = size;
  mCanvas.height = size;
  const mCtx = mCanvas.getContext('2d')!;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rand = mulberry32(7731);

  ctx.fillStyle = '#475751';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#a0a0a0';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(122, 122, 122)';
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = 'rgb(185, 185, 185)';
  mCtx.fillRect(0, 0, size, size);
  aCtx.fillStyle = '#f0f0f0';
  aCtx.fillRect(0, 0, size, size);

  // Scratches exposing bright bare steel
  for (let i = 0; i < 88; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const ex = x + (rand() - 0.5) * 80;
    const ey = y + (rand() - 0.5) * 80;
    const bare = rand() > 0.4;

    ctx.strokeStyle = bare ? 'rgba(150, 168, 162, 0.38)' : 'rgba(28, 34, 32, 0.42)';
    ctx.lineWidth = 1 + rand() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    hCtx.strokeStyle = '#686868';
    hCtx.lineWidth = 1.25;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(ex, ey);
    hCtx.stroke();

    if (bare) {
      mCtx.strokeStyle = 'rgb(255, 255, 255)';
      mCtx.lineWidth = 1.5;
      mCtx.beginPath();
      mCtx.moveTo(x, y);
      mCtx.lineTo(ex, ey);
      mCtx.stroke();

      rCtx.strokeStyle = 'rgb(65, 65, 65)';
      rCtx.lineWidth = 1.5;
      rCtx.beginPath();
      rCtx.moveTo(x, y);
      rCtx.lineTo(ex, ey);
      rCtx.stroke();
    }
  }

  // Rust corrosion around bottom lip
  const rustBottom = ctx.createLinearGradient(0, size * 0.78, 0, size);
  rustBottom.addColorStop(0, 'rgba(92, 48, 26, 0)');
  rustBottom.addColorStop(1, 'rgba(92, 48, 26, 0.62)');
  ctx.fillStyle = rustBottom;
  ctx.fillRect(0, size * 0.78, size, size * 0.22);

  const rustM = mCtx.createLinearGradient(0, size * 0.78, 0, size);
  rustM.addColorStop(0, 'rgba(35, 35, 35, 0)');
  rustM.addColorStop(1, 'rgba(35, 35, 35, 0.85)');
  mCtx.fillStyle = rustM;
  mCtx.fillRect(0, size * 0.78, size, size * 0.22);

  const rustR = rCtx.createLinearGradient(0, size * 0.78, 0, size);
  rustR.addColorStop(0, 'rgba(232, 232, 232, 0)');
  rustR.addColorStop(1, 'rgba(232, 232, 232, 0.85)');
  rCtx.fillStyle = rustR;
  rCtx.fillRect(0, size * 0.78, size, size * 0.22);

  // Stamped top louver vents
  const vx = 96;
  const vw = size - 192;
  for (let row = 0; row < 5; row++) {
    const vy = 52 + row * 20;
    ctx.fillStyle = '#181e1b';
    ctx.fillRect(vx, vy, vw, 8);
    ctx.fillStyle = 'rgba(180, 200, 192, 0.18)';
    ctx.fillRect(vx, vy + 8, vw, 4);

    hCtx.fillStyle = '#242424';
    hCtx.fillRect(vx, vy, vw, 8);
    hCtx.fillStyle = '#e0e0e0';
    hCtx.fillRect(vx, vy + 8, vw, 4);

    aCtx.fillStyle = '#383838';
    aCtx.fillRect(vx, vy, vw, 10);
  }

  addMicroGrain(hCtx, size, rand, 12);
  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 2.8);

  return {
    map: configureTexture(canvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1, 1, maxAnisotropy, false),
    metalness: configureTexture(mCanvas, 1, 1, maxAnisotropy, false),
    ao: configureTexture(aCanvas, 1, 1, maxAnisotropy, false),
  };
}

function drawLensDirt(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(42913);

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 76;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const alpha = 0.08 + rand() * 0.18;
    g.addColorStop(0, `rgba(215, 228, 235, ${alpha})`);
    g.addColorStop(0.55, `rgba(175, 195, 205, ${alpha * 0.45})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 9;
    const alpha = 0.12 + rand() * 0.34;
    ctx.strokeStyle = `rgba(235, 245, 250, ${alpha * 0.7})`;
    ctx.fillStyle = `rgba(210, 225, 235, ${alpha * 0.38})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 44;
    const ang = rand() * Math.PI * 2;
    ctx.strokeStyle = `rgba(240, 248, 255, ${0.06 + rand() * 0.14})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function drawDustSprite(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.35, 'rgba(235, 248, 255, 0.72)');
  grad.addColorStop(0.75, 'rgba(200, 226, 238, 0.18)');
  grad.addColorStop(1, 'rgba(200, 226, 238, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 512x512 Slimy mottled black-grey Leviathan Eel skin + Sobel normal + wet roughness + AO.
 */
function drawEelSkin(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  ao: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rand = mulberry32(99117);

  const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#161a1d');
  baseGrad.addColorStop(0.5, '#262d31');
  baseGrad.addColorStop(1, '#111517');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  // Very slick wet mucus roughness (~0.10-0.18)
  rCtx.fillStyle = 'rgb(34, 34, 34)';
  rCtx.fillRect(0, 0, size, size);
  aCtx.fillStyle = '#eaeaea';
  aCtx.fillRect(0, 0, size, size);

  // Mottled oily skin blotches
  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 9 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const shade = rand() > 0.5 ? '15, 19, 21' : '46, 54, 58';
    g.addColorStop(0, `rgba(${shade}, 0.58)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const hg = hCtx.createRadialGradient(x, y, 1, x, y, r);
    hg.addColorStop(0, rand() > 0.5 ? 'rgba(170,170,170,0.4)' : 'rgba(90,90,90,0.4)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    hCtx.fillStyle = hg;
    hCtx.beginPath();
    hCtx.arc(x, y, r, 0, Math.PI * 2);
    hCtx.fill();
  }

  // Pronounced lateral muscle ribs & slimy mucus channels
  for (let y = 0; y < size; y += 11) {
    const shade = 18 + Math.floor(rand() * 24);
    ctx.strokeStyle = `rgba(${shade}, ${shade + 5}, ${shade + 8}, 0.45)`;
    ctx.lineWidth = 2.5 + rand() * 2.5;
    const c1 = y + (rand() - 0.5) * 12;
    const c2 = y + (rand() - 0.5) * 12;

    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, c1, size * 0.66, c2, size, y);
    ctx.stroke();

    // Raised muscle ridge on heightmap + groove beside it
    hCtx.strokeStyle = '#d4d4d4';
    hCtx.lineWidth = 3.5;
    hCtx.beginPath();
    hCtx.moveTo(0, y);
    hCtx.bezierCurveTo(size * 0.33, c1, size * 0.66, c2, size, y);
    hCtx.stroke();

    hCtx.strokeStyle = '#484848';
    hCtx.lineWidth = 2;
    hCtx.beginPath();
    hCtx.moveTo(0, y + 3);
    hCtx.bezierCurveTo(size * 0.33, c1 + 3, size * 0.66, c2 + 3, size, y + 3);
    hCtx.stroke();

    aCtx.strokeStyle = 'rgba(72, 72, 72, 0.58)';
    aCtx.lineWidth = 3;
    aCtx.beginPath();
    aCtx.moveTo(0, y + 3);
    aCtx.bezierCurveTo(size * 0.33, c1 + 3, size * 0.66, c2 + 3, size, y + 3);
    aCtx.stroke();
  }

  // Wet mucus droplets / pores
  for (let i = 0; i < 220; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 1 + rand() * 3;
    ctx.fillStyle = `rgba(128, 144, 148, ${0.09 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    hCtx.fillStyle = 'rgba(220, 220, 220, 0.55)';
    hCtx.beginPath();
    hCtx.arc(px, py, pr, 0, Math.PI * 2);
    hCtx.fill();

    rCtx.fillStyle = 'rgb(16, 16, 16)';
    rCtx.beginPath();
    rCtx.arc(px, py, pr * 1.4, 0, Math.PI * 2);
    rCtx.fill();
  }

  addMicroGrain(hCtx, size, rand, 14);
  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 3.6);

  return {
    map: configureTexture(cCanvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1, 1, maxAnisotropy, false),
    ao: configureTexture(aCanvas, 1, 1, maxAnisotropy, false),
  };
}

function drawCorpseSkin(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const rand = mulberry32(44219);

  ctx.fillStyle = '#aeb6b2';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#888888';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(76, 76, 76)';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 75;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const col = rand() > 0.4 ? '78, 86, 98' : '116, 114, 102';
    g.addColorStop(0, `rgba(${col}, 0.36)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Raised dark veins
  for (let i = 0; i < 48; i++) {
    let vx = rand() * size;
    let vy = rand() * size;
    ctx.strokeStyle = `rgba(42, 49, 60, ${0.25 + rand() * 0.25})`;
    ctx.lineWidth = 1.4 + rand() * 1.6;
    hCtx.strokeStyle = '#c4c4c4';
    hCtx.lineWidth = 2.0;

    ctx.beginPath();
    hCtx.beginPath();
    ctx.moveTo(vx, vy);
    hCtx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (rand() - 0.5) * 44;
      vy += (rand() - 0.5) * 44;
      ctx.lineTo(vx, vy);
      hCtx.lineTo(vx, vy);
    }
    ctx.stroke();
    hCtx.stroke();
  }

  // Wet fluid grime streaks
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size * 0.7;
    const h = 35 + rand() * 110;
    ctx.fillStyle = `rgba(30, 22, 22, ${0.16 + rand() * 0.22})`;
    ctx.fillRect(x, y, 3 + rand() * 5, h);
    rCtx.fillStyle = 'rgb(28, 28, 28)';
    rCtx.fillRect(x, y, 4 + rand() * 6, h);
  }

  addMicroGrain(hCtx, size, rand, 16);
  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 2.4);

  return {
    map: configureTexture(canvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1, 1, maxAnisotropy, false),
  };
}

/**
 * 512x512 Glossy Dark Crimson-Black Chitin Carapace Texture for The Hospital Centipede.
 */
function drawCentipedeChitin(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const rand = mulberry32(78321);

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#0f0304');
  grad.addColorStop(0.25, '#2b0609');
  grad.addColorStop(0.5, '#3f080d');
  grad.addColorStop(0.75, '#250508');
  grad.addColorStop(1, '#0d0203');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#868686';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(44, 44, 44)';
  rCtx.fillRect(0, 0, size, size);

  // Overlapping transverse chitin armor plate seams & ridges
  for (let row = 0; row < 10; row++) {
    const y = (row / 10) * size;
    ctx.strokeStyle = 'rgba(10, 1, 2, 0.85)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(size * 0.5, y + 18, size, y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 22, 26, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y + 6);
    ctx.quadraticCurveTo(size * 0.5, y + 24, size, y + 6);
    ctx.stroke();

    hCtx.strokeStyle = '#383838';
    hCtx.lineWidth = 8;
    hCtx.beginPath();
    hCtx.moveTo(0, y);
    hCtx.quadraticCurveTo(size * 0.5, y + 18, size, y);
    hCtx.stroke();

    rCtx.strokeStyle = 'rgb(110, 110, 110)';
    rCtx.lineWidth = 7;
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.quadraticCurveTo(size * 0.5, y + 18, size, y);
    rCtx.stroke();
  }

  // Wet arterial mottling & micro insectile carapace pits
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 6 + rand() * 28;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
    g.addColorStop(0, rand() > 0.4 ? 'rgba(92, 8, 12, 0.45)' : 'rgba(12, 2, 3, 0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    hCtx.fillStyle = rand() > 0.5 ? '#a2a2a2' : '#646464';
    hCtx.beginPath();
    hCtx.arc(x, y, 2 + rand() * 3.5, 0, Math.PI * 2);
    hCtx.fill();
  }

  // Glossy central dorsal ridge
  rCtx.fillStyle = 'rgb(20, 20, 20)';
  rCtx.fillRect(size * 0.34, 0, size * 0.32, size);

  addMicroGrain(hCtx, size, rand, 14);
  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 3.0);

  return {
    map: configureTexture(cCanvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1, 1, maxAnisotropy, false),
  };
}

/**
 * 512x512 Pale Cracked Porcelain Human Face Mask for The Hospital Centipede.
 */
function drawPorcelainMask(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const rand = mulberry32(55210);

  // Cold bone-pale porcelain base
  const pGrad = ctx.createRadialGradient(size * 0.5, size * 0.46, 30, size * 0.5, size * 0.5, 290);
  pGrad.addColorStop(0, '#eae3d7');
  pGrad.addColorStop(0.65, '#cfc5b7');
  pGrad.addColorStop(1, '#7c6d64');
  ctx.fillStyle = pGrad;
  ctx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#929292';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(34, 34, 34)';
  rCtx.fillRect(0, 0, size, size);

  // Grime & dried blood stains along cheekbones & chin
  for (let i = 0; i < 34; i++) {
    const bx = rand() * size;
    const by = rand() * size;
    const br = 16 + rand() * 58;
    const g = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    g.addColorStop(0, rand() > 0.45 ? 'rgba(90, 12, 14, 0.34)' : 'rgba(62, 54, 48, 0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep hairline porcelain fractures across forehead, cheeks, and hollow orbits
  for (let c = 0; c < 18; c++) {
    let cx = size * (0.25 + rand() * 0.5);
    let cy = size * (0.15 + rand() * 0.7);
    ctx.strokeStyle = `rgba(20, 14, 14, ${0.55 + rand() * 0.35})`;
    ctx.lineWidth = 1.2 + rand() * 1.8;
    hCtx.strokeStyle = '#282828';
    hCtx.lineWidth = 2.4;
    rCtx.strokeStyle = 'rgb(165, 165, 165)';
    rCtx.lineWidth = 2.8;
    ctx.beginPath();
    hCtx.beginPath();
    rCtx.beginPath();
    ctx.moveTo(cx, cy);
    hCtx.moveTo(cx, cy);
    rCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (rand() - 0.5) * 44;
      cy += (rand() - 0.5) * 44;
      ctx.lineTo(cx, cy);
      hCtx.lineTo(cx, cy);
      rCtx.lineTo(cx, cy);
    }
    ctx.stroke();
    hCtx.stroke();
    rCtx.stroke();
  }

  addMicroGrain(hCtx, size, rand, 10);
  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 2.8);

  return {
    map: configureTexture(cCanvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1, 1, maxAnisotropy, false),
  };
}

/**
 * 512x512 Slick Coagulated Blood-Crimson Shark Skin (#580405) with branching dark arterial veins,
 * pale battle scars, and wet dermal denticle grain for glossy clearcoat reflections.
 */
function drawSharkSkin(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const rand = mulberry32(99107);

  // Base slick coagulated blood-crimson dermis (#540305)
  ctx.fillStyle = '#540305';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#848484';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(26, 26, 26)';
  rCtx.fillRect(0, 0, size, size);

  // Deep bruised arterial & clotted-gore mottling
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const shade = rand() > 0.35 ? '36, 1, 3' : '122, 12, 15';
    g.addColorStop(0, `rgba(${shade}, 0.62)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark branching arterial veins embossed across torso
  for (let i = 0; i < 72; i++) {
    let vx = rand() * size;
    let vy = rand() * size;
    ctx.strokeStyle = `rgba(18, 1, 2, ${0.60 + rand() * 0.32})`;
    ctx.lineWidth = 1.4 + rand() * 2.2;
    hCtx.strokeStyle = '#d4d4d4';
    hCtx.lineWidth = 2.4;
    rCtx.strokeStyle = 'rgb(12, 12, 12)';
    rCtx.lineWidth = 2.8;

    ctx.beginPath();
    hCtx.beginPath();
    rCtx.beginPath();
    ctx.moveTo(vx, vy);
    hCtx.moveTo(vx, vy);
    rCtx.moveTo(vx, vy);
    for (let s = 0; s < 6; s++) {
      vx += (rand() - 0.5) * 56;
      vy += (rand() - 0.5) * 46;
      ctx.lineTo(vx, vy);
      hCtx.lineTo(vx, vy);
      rCtx.lineTo(vx, vy);
    }
    ctx.stroke();
    hCtx.stroke();
    rCtx.stroke();
  }

  // Jagged pale-pink predator scars & wet sheen streaks
  for (let i = 0; i < 24; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const ang = rand() * Math.PI;
    const len = 26 + rand() * 72;
    ctx.strokeStyle = 'rgba(182, 68, 66, 0.44)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();

    hCtx.strokeStyle = '#404040';
    hCtx.lineWidth = 2.4;
    hCtx.beginPath();
    hCtx.moveTo(sx, sy);
    hCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    hCtx.stroke();
  }

  addMicroGrain(hCtx, size, rand, 18);
  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 3.6);

  return {
    map: configureTexture(cCanvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1, 1, maxAnisotropy, false),
  };
}

/**
 * 512x512 Drowned-Corpse Waxy Pale Alabaster-Grey Human Face Skin grafted onto Shark neck,
 * with bruised livor mortis shadows, subtle burst capillaries, and bloodied collar seams.
 */
function drawSharkFace(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rand = mulberry32(66713);

  // Drowned waxy corpse pallor (#a89f97)
  ctx.fillStyle = '#a89f97';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#848484';
  hCtx.fillRect(0, 0, size, size);

  // Bruised livor mortis purple-grey mottling & pallid bone highlights
  for (let i = 0; i < 54; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 22 + rand() * 78;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const col = rand() > 0.42 ? '74, 58, 62' : '206, 198, 188';
    g.addColorStop(0, `rgba(${col}, 0.40)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle whisper-thin purple-red capillaries & taut skin creases (realistic, not thick stripes)
  for (let i = 0; i < 62; i++) {
    let vx = rand() * size;
    let vy = rand() * size;
    ctx.strokeStyle = `rgba(92, 16, 20, ${0.22 + rand() * 0.20})`;
    ctx.lineWidth = 0.8 + rand() * 1.1;
    hCtx.strokeStyle = '#b4b4b4';
    hCtx.lineWidth = 1.4;
    ctx.beginPath();
    hCtx.beginPath();
    ctx.moveTo(vx, vy);
    hCtx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (rand() - 0.5) * 34;
      vy += (rand() - 0.5) * 34;
      ctx.lineTo(vx, vy);
      hCtx.lineTo(vx, vy);
    }
    ctx.stroke();
    hCtx.stroke();
  }

  // Coagulated blood smears around graft collar edges
  for (let i = 0; i < 16; i++) {
    const sx = rand() * size;
    const sy = size * (0.78 + rand() * 0.22);
    const r = 18 + rand() * 44;
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
    g.addColorStop(0, 'rgba(72, 6, 9, 0.52)');
    g.addColorStop(1, 'rgba(72, 6, 9, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  addMicroGrain(hCtx, size, rand, 15);
  const nCanvas = heightCanvasToNormalCanvas(hCanvas, 2.5);

  return {
    map: configureTexture(cCanvas, 1, 1, maxAnisotropy, true),
    normal: configureTexture(nCanvas, 1, 1, maxAnisotropy, false),
  };
}

/**
 * 512x512 Grimy, Cracked Hospital Mirror & Dark Observation Glass Texture.
 */
function drawMirrorGrime(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(41414);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#142024');
  grad.addColorStop(0.5, '#1e2c30');
  grad.addColorStop(1, '#0d1417');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Grime smudges & water streaks
  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 68;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(90, 102, 96, ${0.14 + rand() * 0.16})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hairline glass cracks from top-right corner
  ctx.strokeStyle = 'rgba(205, 228, 232, 0.35)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 6; c++) {
    let cx = size * 0.85;
    let cy = size * 0.15;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx -= 18 + rand() * 48;
      cy += (rand() - 0.25) * 60;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  return configureTexture(canvas, 1, 1, maxAnisotropy, true);
}

/**
 * 512x512 Eerie Ghostly Reflection Decal for Mirror / Window Scares.
 */
function drawReflectionScare(kind: 'shark' | 'centipede', maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Dark silhouette emerging behind mirror frame
  const bgGrad = ctx.createRadialGradient(size * 0.5, size * 0.45, 20, size * 0.5, size * 0.52, 230);
  bgGrad.addColorStop(0, kind === 'shark' ? 'rgba(95, 8, 12, 0.88)' : 'rgba(38, 6, 8, 0.92)');
  bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = kind === 'shark' ? '#4a0608' : '#1a0406';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.86, 155, 130, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Head silhouette
  ctx.fillStyle = kind === 'shark' ? '#a85a5a' : '#ddd4c8';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.42, 68, 88, kind === 'centipede' ? -0.14 : 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'shark') {
    // Wide unblinking white-crimson eyes + tiny pinpoint pupils + jagged shark grin
    [-1, 1].forEach((side) => {
      const ex = size * 0.5 + side * 26;
      const ey = size * 0.38;
      ctx.fillStyle = '#fff0f0';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 14, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090000';
      ctx.beginPath();
      ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Lipless grinning jaw full of razor-sharp shark teeth
    ctx.fillStyle = '#200002';
    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 0.49, 46, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f2ebeb';
    for (let i = -5; i <= 5; i++) {
      const tx = size * 0.5 + i * 7.8;
      // Top teeth
      ctx.beginPath();
      ctx.moveTo(tx - 3.5, size * 0.472);
      ctx.lineTo(tx + 3.5, size * 0.472);
      ctx.lineTo(tx, size * 0.494);
      ctx.fill();
      // Bottom teeth
      ctx.beginPath();
      ctx.moveTo(tx - 3.5, size * 0.508);
      ctx.lineTo(tx + 3.5, size * 0.508);
      ctx.lineTo(tx, size * 0.488);
      ctx.fill();
    }
  } else {
    // Centipede: pale cracked porcelain mask, hollow soot-black eye sockets, curved mandibles & antennae
    ctx.save();
    ctx.translate(size * 0.5, size * 0.42);
    ctx.rotate(-0.14);

    // Chitin antennae
    ctx.strokeStyle = '#2c0508';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-24, -76);
    ctx.quadraticCurveTo(-68, -135, -110, -118);
    ctx.moveTo(24, -76);
    ctx.quadraticCurveTo(68, -135, 110, -118);
    ctx.stroke();

    // Porcelain fracture lines
    ctx.strokeStyle = '#1c1212';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, -72);
    ctx.lineTo(-10, -28);
    ctx.lineTo(-26, 8);
    ctx.moveTo(28, -44);
    ctx.lineTo(14, 16);
    ctx.stroke();

    // Deep hollow black eye voids
    ctx.fillStyle = '#050203';
    ctx.beginPath();
    ctx.ellipse(-24, -10, 15, 19, -0.1, 0, Math.PI * 2);
    ctx.ellipse(24, -10, 15, 19, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Twin serrated crimson-black mandibles below chin
    ctx.fillStyle = '#2c0407';
    ctx.beginPath();
    ctx.moveTo(-34, 62);
    ctx.quadraticCurveTo(-52, 118, -12, 128);
    ctx.quadraticCurveTo(-22, 92, -14, 64);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, 62);
    ctx.quadraticCurveTo(52, 118, 12, 128);
    ctx.quadraticCurveTo(22, 92, 14, 64);
    ctx.fill();
    ctx.restore();
  }

  return configureTexture(canvas, 1, 1, maxAnisotropy, true);
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const wall = drawHospitalWall(maxAnisotropy);
  const floor = drawLinoleumFloor(maxAnisotropy);
  const ceiling = drawConcreteCeiling(maxAnisotropy);
  const ceilingLightMap = drawHospitalFluorescentTube(maxAnisotropy);
  const baseboardMap = drawBaseboard(maxAnisotropy);
  const rust = drawRustMetal(maxAnisotropy);
  const locker = drawLockerMetal(maxAnisotropy);
  const lensDirtMap = drawLensDirt();
  const dustSpriteMap = drawDustSprite();
  const mattress = drawStainedMattress(maxAnisotropy);
  const curtain = drawPrivacyCurtain(maxAnisotropy);
  const eelSkin = drawEelSkin(maxAnisotropy);
  const corpseSkin = drawCorpseSkin(maxAnisotropy);
  const centipedeChitin = drawCentipedeChitin(maxAnisotropy);
  const centipedeFace = drawPorcelainMask(maxAnisotropy);
  const sharkSkin = drawSharkSkin(maxAnisotropy);
  const sharkFace = drawSharkFace(maxAnisotropy);
  const mirrorGrimeMap = drawMirrorGrime(maxAnisotropy);
  const reflectionSharkMap = drawReflectionScare('shark', maxAnisotropy);
  const reflectionCentipedeMap = drawReflectionScare('centipede', maxAnisotropy);
  const exitLockedMap = drawExitSign(maxAnisotropy, false);
  const exitUnlockedMap = drawExitSign(maxAnisotropy, true);
  const wardSignMaps = [
    drawWardSign(maxAnisotropy, 'KHU CÁCH LY ĐẶC BIỆT', 'TẦNG HẦM · HẠN CHẾ RA VÀO', 'cyan'),
    drawWardSign(maxAnisotropy, 'PHÒNG CẤP CỨU', 'TRỰC 24/24 · CHỈ NHÂN VIÊN Y TẾ', 'cyan'),
    drawWardSign(maxAnisotropy, 'NHÀ XÁC', 'KHU BẢO QUẢN TỬ THI', 'red'),
    drawWardSign(maxAnisotropy, 'CẤM PHẬN SỰ MIỄN VÀO', 'NGUY HIỂM SINH HỌC', 'amber'),
    drawWardSign(maxAnisotropy, 'LỐI THOÁT HIỂM →', 'THANG MÁY PHÍA NAM', 'green'),
  ];
  const wallPosterMaps = [
    drawVietnameseHospitalNotice(maxAnisotropy, 0),
    drawVietnameseHospitalNotice(maxAnisotropy, 1),
    drawVietnameseHospitalNotice(maxAnisotropy, 2),
  ];

  const asphalt = drawAsphaltTexture(maxAnisotropy);
  const soil = drawCourtyardSoilTexture(maxAnisotropy);
  const barkMap = drawPineBarkTexture(maxAnisotropy);
  const pineNeedleMap = drawPineNeedleTexture(maxAnisotropy);
  const culvertWaterNormal = drawCulvertWaterNormalTexture(maxAnisotropy);
  const ambulanceMap = drawAmbulanceTexture(maxAnisotropy);
  const generatorMap = drawGeneratorTexture(maxAnisotropy);
  const contactShadowMap = drawContactShadowTexture();
  const door = drawHospitalDoorTexture(maxAnisotropy);

  const paperMapCanvas = document.createElement('canvas');
  paperMapCanvas.width = 512;
  paperMapCanvas.height = 512;
  const paperMapCtx = paperMapCanvas.getContext('2d')!;
  const paperMapTex = new THREE.CanvasTexture(paperMapCanvas);
  paperMapTex.colorSpace = THREE.SRGBColorSpace;
  paperMapTex.anisotropy = Math.max(1, maxAnisotropy);
  redrawCompoundPaperMap(paperMapCtx, paperMapTex, {
    playerX: 0,
    playerZ: -36,
    generators: [
      { x: 36, z: 36, lit: false },
      { x: -124, z: 52, lit: false },
      { x: 104, z: -88, lit: false },
    ],
    hasMasterKey: false,
    curfewActive: false,
    language: 'vi',
  });

  return {
    wallMap: wall.map,
    wallNormal: wall.normal,
    wallRoughness: wall.roughness,
    wallAo: wall.ao,

    floorMap: floor.map,
    floorNormal: floor.normal,
    floorRoughness: floor.roughness,
    floorAo: floor.ao,

    ceilingMap: ceiling.map,
    ceilingNormal: ceiling.normal,
    ceilingRoughness: ceiling.roughness,
    ceilingAo: ceiling.ao,

    ceilingLightMap,
    baseboardMap,

    rustMetalMap: rust.map,
    rustMetalNormal: rust.normal,
    rustMetalRoughness: rust.roughness,
    rustMetalMetalness: rust.metalness,
    rustMetalAo: rust.ao,

    lockerMap: locker.map,
    lockerNormal: locker.normal,
    lockerRoughness: locker.roughness,
    lockerMetalness: locker.metalness,
    lockerAo: locker.ao,

    lensDirtMap,
    dustSpriteMap,
    mattressMap: mattress.map,
    mattressNormal: mattress.normal,
    curtainMap: curtain.map,
    curtainNormal: curtain.normal,

    eelSkinMap: eelSkin.map,
    eelSkinNormal: eelSkin.normal,
    eelSkinRoughness: eelSkin.roughness,
    eelSkinAo: eelSkin.ao,

    corpseSkinMap: corpseSkin.map,
    corpseSkinNormal: corpseSkin.normal,
    corpseSkinRoughness: corpseSkin.roughness,

    centipedeChitinMap: centipedeChitin.map,
    centipedeChitinNormal: centipedeChitin.normal,
    centipedeChitinRoughness: centipedeChitin.roughness,

    centipedeFaceMap: centipedeFace.map,
    centipedeFaceNormal: centipedeFace.normal,
    centipedeFaceRoughness: centipedeFace.roughness,

    sharkSkinMap: sharkSkin.map,
    sharkSkinNormal: sharkSkin.normal,
    sharkSkinRoughness: sharkSkin.roughness,

    sharkFaceMap: sharkFace.map,
    sharkFaceNormal: sharkFace.normal,

    mirrorGrimeMap,
    reflectionSharkMap,
    reflectionCentipedeMap,

    exitLockedMap,
    exitUnlockedMap,
    wardSignMaps,
    wallPosterMaps,

    asphaltMap: asphalt.map,
    asphaltNormal: asphalt.normal,
    asphaltRoughness: asphalt.roughness,
    soilMap: soil.map,
    soilNormal: soil.normal,
    barkMap,
    pineNeedleMap,
    culvertWaterNormal,
    ambulanceMap,
    generatorMap,
    contactShadowMap,
    doorMap: door.map,
    doorNormal: door.normal,
    doorRoughness: door.roughness,
    paperMapTex,
    paperMapCanvas,
    paperMapCtx,
    dispose: () => {
      wall.map.dispose();
      wall.normal.dispose();
      wall.roughness.dispose();
      wall.ao.dispose();
      floor.map.dispose();
      floor.normal.dispose();
      floor.roughness.dispose();
      floor.ao.dispose();
      ceiling.map.dispose();
      ceiling.normal.dispose();
      ceiling.roughness.dispose();
      ceiling.ao.dispose();
      ceilingLightMap.dispose();
      baseboardMap.dispose();
      rust.map.dispose();
      rust.normal.dispose();
      rust.roughness.dispose();
      rust.metalness.dispose();
      rust.ao.dispose();
      locker.map.dispose();
      locker.normal.dispose();
      locker.roughness.dispose();
      locker.metalness.dispose();
      locker.ao.dispose();
      lensDirtMap.dispose();
      dustSpriteMap.dispose();
      mattress.map.dispose();
      mattress.normal.dispose();
      curtain.map.dispose();
      curtain.normal.dispose();
      eelSkin.map.dispose();
      eelSkin.normal.dispose();
      eelSkin.roughness.dispose();
      eelSkin.ao.dispose();
      corpseSkin.map.dispose();
      corpseSkin.normal.dispose();
      corpseSkin.roughness.dispose();
      centipedeChitin.map.dispose();
      centipedeChitin.normal.dispose();
      centipedeChitin.roughness.dispose();
      centipedeFace.map.dispose();
      centipedeFace.normal.dispose();
      centipedeFace.roughness.dispose();
      sharkSkin.map.dispose();
      sharkSkin.normal.dispose();
      sharkSkin.roughness.dispose();
      sharkFace.map.dispose();
      sharkFace.normal.dispose();
      mirrorGrimeMap.dispose();
      reflectionSharkMap.dispose();
      reflectionCentipedeMap.dispose();
      exitLockedMap.dispose();
      exitUnlockedMap.dispose();
      wardSignMaps.forEach((t) => t.dispose());
      wallPosterMaps.forEach((t) => t.dispose());
      asphalt.map.dispose();
      asphalt.normal.dispose();
      asphalt.roughness.dispose();
      soil.map.dispose();
      soil.normal.dispose();
      barkMap.dispose();
      pineNeedleMap.dispose();
      culvertWaterNormal.dispose();
      ambulanceMap.dispose();
      generatorMap.dispose();
      contactShadowMap.dispose();
      door.map.dispose();
      door.normal.dispose();
      door.roughness.dispose();
      paperMapTex.dispose();
    },
  };
}

function drawAsphaltTexture(maxAnisotropy: number) {
  const size = 256;
  const rand = mulberry32(8111);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hCtx = h.getContext('2d')!;
  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rCtx = r.getContext('2d')!;

  ctx.fillStyle = '#181c20';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 18 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
    const hv = 105 + Math.floor(rand() * 50);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, 2, 2);
  }

  // Wet puddle patches (glossy low roughness)
  for (let i = 0; i < 5; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 22 + rand() * 34;
    const g = rCtx.createRadialGradient(px, py, 2, px, py, pr);
    g.addColorStop(0, '#181818');
    g.addColorStop(0.75, '#424242');
    g.addColorStop(1, 'rgba(180,180,180,0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(px, py, pr, 0, Math.PI * 2);
    rCtx.fill();

    ctx.fillStyle = 'rgba(10, 14, 18, 0.35)';
    ctx.beginPath();
    ctx.arc(px, py, pr * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cracks
  ctx.strokeStyle = 'rgba(6,8,10,0.85)';
  hCtx.strokeStyle = '#202020';
  for (let k = 0; k < 6; k++) {
    ctx.beginPath();
    hCtx.beginPath();
    let cx = rand() * size;
    let cy = rand() * size;
    ctx.moveTo(cx, cy);
    hCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rand() - 0.5) * 38;
      cy += (rand() - 0.5) * 38;
      ctx.lineTo(cx, cy);
      hCtx.lineTo(cx, cy);
    }
    ctx.lineWidth = 1.4;
    hCtx.lineWidth = 2.0;
    ctx.stroke();
    hCtx.stroke();
  }

  const normalCanvas = heightCanvasToNormalCanvas(h, 2.2);
  return {
    map: configureTexture(c, 1, 1, maxAnisotropy, true),
    normal: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(r, 1, 1, maxAnisotropy, false),
  };
}

function drawCourtyardSoilTexture(maxAnisotropy: number) {
  const size = 256;
  const rand = mulberry32(9112);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hCtx = h.getContext('2d')!;

  ctx.fillStyle = '#141913';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#7c7c7c';
  hCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const moss = rand() < 0.36;
    ctx.fillStyle = moss
      ? `rgba(${18 + Math.floor(rand() * 14)}, ${32 + Math.floor(rand() * 20)}, ${16 + Math.floor(rand() * 12)}, 0.58)`
      : `rgba(${24 + Math.floor(rand() * 16)}, ${22 + Math.floor(rand() * 12)}, ${16 + Math.floor(rand() * 10)}, 0.55)`;
    ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 3);
    const hv = 85 + Math.floor(rand() * 70);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, 3, 3);
  }

  // Fallen pine needles
  ctx.strokeStyle = 'rgba(42, 34, 20, 0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const ang = rand() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * 7, y + Math.sin(ang) * 7);
    ctx.stroke();
  }

  const normalCanvas = heightCanvasToNormalCanvas(h, 2.4);
  return {
    map: configureTexture(c, 1, 1, maxAnisotropy, true),
    normal: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
  };
}

function drawPineBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(4321);
  ctx.fillStyle = '#1b1511';
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 240; i++) {
    const x = rand() * 128;
    const y = rand() * 256;
    ctx.fillStyle = rand() < 0.5 ? '#0e0a08' : '#2a2119';
    ctx.fillRect(x, y, 2 + rand() * 4, 14 + rand() * 32);
  }
  return configureTexture(c, 1, 2, maxAnisotropy, true);
}

function drawPineNeedleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(5519);
  ctx.fillStyle = '#0c1810';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const x = rand() * 128;
    const y = rand() * 128;
    const ang = rand() * Math.PI;
    ctx.strokeStyle = rand() < 0.4 ? '#15291c' : '#08120c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * 9, y + Math.sin(ang) * 9);
    ctx.stroke();
  }
  return configureTexture(c, 2, 2, maxAnisotropy, true);
}

function drawCulvertWaterNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const ctx = h.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const val =
        128 +
        Math.sin(u * 4 + Math.cos(v * 3)) * 22 +
        Math.cos(v * 6 - Math.sin(u * 5)) * 18 +
        Math.sin((u + v) * 9) * 10;
      const idx = (y * size + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const normalCanvas = heightCanvasToNormalCanvas(h, 2.1);
  return configureTexture(normalCanvas, 8, 18, maxAnisotropy, false);
}

function drawAmbulanceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(1150);

  // Grimy oxidized off-white chassis paint
  ctx.fillStyle = '#aeb3aa';
  ctx.fillRect(0, 0, 512, 256);

  // Red stripe band
  ctx.fillStyle = '#7e1717';
  ctx.fillRect(0, 122, 512, 26);

  // Red medical cross
  ctx.fillStyle = '#8b1a1a';
  ctx.fillRect(70, 52, 18, 52);
  ctx.fillRect(53, 69, 52, 18);

  // Stencil lettering
  ctx.fillStyle = '#701212';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('CẤP CỨU 115', 142, 92);
  ctx.fillStyle = '#2b302d';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('BỆNH VIỆN BỎ HOANG • XE 04', 144, 174);

  // Rust streaks & dried mud
  for (let i = 0; i < 480; i++) {
    const x = rand() * 512;
    const y = rand() * 256;
    ctx.fillStyle =
      rand() < 0.65 ? 'rgba(54, 28, 12, 0.34)' : 'rgba(20, 22, 19, 0.25)';
    ctx.fillRect(x, y, 2 + rand() * 8, 4 + rand() * 22);
  }
  return configureTexture(c, 1, 1, maxAnisotropy, true);
}

function drawGeneratorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(3099);

  ctx.fillStyle = '#2d352e';
  ctx.fillRect(0, 0, 256, 256);

  // Cooling louvre slats
  ctx.fillStyle = '#131714';
  for (let y = 36; y < 140; y += 14) {
    ctx.fillRect(24, y, 130, 7);
  }

  // Hazard stripe strip at bottom
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 212, 256, 28);
  ctx.clip();
  ctx.fillStyle = '#b48a16';
  ctx.fillRect(0, 212, 256, 28);
  ctx.fillStyle = '#151515';
  for (let x = -40; x < 280; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 212);
    ctx.lineTo(x + 14, 212);
    ctx.lineTo(x - 4, 240);
    ctx.lineTo(x - 18, 240);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = '#d4c89b';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('MÁY PHÁT ĐIỆN', 24, 174);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#a4432f';
  ctx.fillText('CAO THẾ • NGUY HIỂM', 24, 196);

  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = 'rgba(18, 14, 10, 0.25)';
    ctx.fillRect(rand() * 256, rand() * 256, 3 + rand() * 6, 3 + rand() * 12);
  }

  return configureTexture(c, 1, 1, maxAnisotropy, true);
}

export interface PaperMapDrawParams {
  playerX: number;
  playerZ: number;
  generators: { x: number; z: number; lit: boolean }[];
  hasMasterKey: boolean;
  curfewActive: boolean;
  language: 'vi' | 'en';
}

export function redrawCompoundPaperMap(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  params: PaperMapDrawParams
): void {
  const W = 512;
  const H = 512;
  const isVi = params.language === 'vi';

  // Map world [-150, +150] -> [36, 476]
  const toMapX = (wx: number) => 36 + ((wx + 150) / 300) * 440;
  const toMapY = (wz: number) => 36 + ((wz + 150) / 300) * 440;

  // Aged stained blueprint parchment
  ctx.fillStyle = '#c8bca0';
  ctx.fillRect(0, 0, W, H);

  const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, 90, W * 0.5, H * 0.5, 310);
  vg.addColorStop(0, 'rgba(222, 210, 182, 0.25)');
  vg.addColorStop(1, 'rgba(72, 56, 36, 0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  // Subtle folded paper crease cross
  ctx.strokeStyle = 'rgba(65, 52, 34, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, 0);
  ctx.lineTo(W * 0.5, H);
  ctx.moveTo(0, H * 0.5);
  ctx.lineTo(W, H * 0.5);
  ctx.stroke();

  // Outer Perimeter Fence Box
  ctx.strokeStyle = '#332b20';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, 38, 436, 436);

  // Roads (faded asphalt ink paths)
  ctx.fillStyle = 'rgba(84, 78, 66, 0.32)';
  // North cross road & East Ambulance loop & South Gate avenue
  ctx.fillRect(toMapX(-110), toMapY(-128), 310, 22);
  ctx.fillRect(toMapX(70), toMapY(-128), 36, 310);
  ctx.fillRect(toMapX(-14), toMapY(52), 28, 120);
  ctx.fillRect(toMapX(-72), toMapY(84), 255, 22);

  // Flooded Culvert & Morgue Tunnel (West)
  ctx.fillStyle = 'rgba(42, 78, 96, 0.42)';
  ctx.strokeStyle = '#213a47';
  ctx.lineWidth = 2;
  const culX = toMapX(-134);
  const culY = toMapY(-108);
  const culW = toMapX(-58) - culX;
  const culH = toMapY(108) - culY;
  ctx.fillRect(culX, culY, culW, culH);
  ctx.strokeRect(culX, culY, culW, culH);

  // Central Hospital Hub
  ctx.fillStyle = 'rgba(138, 128, 108, 0.48)';
  ctx.strokeStyle = '#2b241c';
  ctx.lineWidth = 2.5;
  const hX = toMapX(-52);
  const hY = toMapY(-52);
  const hS = toMapX(52) - hX;
  ctx.fillRect(hX, hY, hS, hS);
  ctx.strokeRect(hX, hY, hS, hS);

  // Hospital interior cross corridors
  ctx.strokeStyle = 'rgba(52, 42, 32, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(toMapX(0), hY);
  ctx.lineTo(toMapX(0), hY + hS);
  ctx.moveTo(hX, toMapY(0));
  ctx.lineTo(hX + hS, toMapY(0));
  ctx.stroke();

  // Northeast Substation Shed
  ctx.fillStyle = 'rgba(110, 96, 72, 0.55)';
  ctx.fillRect(toMapX(90), toMapY(-100), 34, 34);
  ctx.strokeRect(toMapX(90), toMapY(-100), 34, 34);

  // Ambulances icons
  const ambCoords = [
    [84, -44],
    [88, 32],
    [32, -100],
    [-44, -92],
  ];
  ctx.fillStyle = '#7c2121';
  for (const [ax, az] of ambCoords) {
    ctx.fillRect(toMapX(ax) - 6, toMapY(az) - 4, 12, 8);
  }

  // Labels
  ctx.fillStyle = '#251e16';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(isVi ? 'BỆNH VIỆN TRUNG TÂM' : 'CENTRAL HOSPITAL', toMapX(0), toMapY(-6));
  ctx.fillText(isVi ? 'HẦM NGẬP NƯỚC' : 'FLOODED CULVERT', toMapX(-98), toMapY(-16));
  ctx.fillText(isVi ? 'SÂN THÔNG & XE 115' : 'PINE LOT & AMBULANCES', toMapX(82), toMapY(-58));
  ctx.fillText(isVi ? 'CỔNG CHÍNH' : 'MAIN GATE', toMapX(0), toMapY(138));

  // Header Title
  ctx.fillStyle = params.curfewActive ? '#8f1313' : '#261e15';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    isVi ? 'SƠ ĐỒ KHU BỆNH ÁN (1998)' : 'COMPOUND FLOORPLAN (1998)',
    44,
    26
  );

  // Generators Markers
  params.generators.forEach((gen, idx) => {
    const gx = toMapX(gen.x);
    const gy = toMapY(gen.z);
    ctx.beginPath();
    ctx.arc(gx, gy, 11, 0, Math.PI * 2);
    ctx.fillStyle = gen.lit ? '#1c6b31' : '#8a1c1c';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1b1712';
    ctx.stroke();

    ctx.fillStyle = '#f8f5ec';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(gen.lit ? '✓' : `${idx + 1}`, gx, gy + 4);
  });

  // Master Key Badge on Morgue Supervisor Office (if not yet collected)
  if (!params.hasMasterKey) {
    const kx = toMapX(-124);
    const ky = toMapY(-68);
    ctx.fillStyle = '#996515';
    ctx.beginPath();
    ctx.arc(kx, ky, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5cc';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('K', kx, ky + 4);
  }

  // Main Gate Icon
  ctx.fillStyle = params.generators.every((g) => g.lit) && params.hasMasterKey ? '#1c6b31' : '#701818';
  ctx.fillRect(toMapX(0) - 18, toMapY(126) - 6, 36, 12);

  // Faint hand-drawn Crimson Ink Circle for Player's Approximate Current Sector
  const px = toMapX(params.playerX);
  const py = toMapY(params.playerZ);
  ctx.save();
  ctx.strokeStyle = 'rgba(155, 22, 22, 0.82)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(px, py, 16, 14, 0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(175, 24, 24, 0.22)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#9b1616';
  ctx.fill();
  ctx.restore();

  // Legend Strip along bottom margin
  const litCount = params.generators.filter((g) => g.lit).length;
  ctx.fillStyle = '#251e16';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    isVi
      ? `MÁY PHÁT: ${litCount}/3  •  CHÌA KHÓA: ${params.hasMasterKey ? 'ĐÃ CÓ' : 'CHƯA CÓ'}`
      : `POWER: ${litCount}/3  •  MASTER KEY: ${params.hasMasterKey ? 'FOUND' : 'MISSING'}`,
    44,
    494
  );

  tex.needsUpdate = true;
}

function drawContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, 4, size * 0.5, size * 0.5, size * 0.48);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.84)');
  g.addColorStop(0.45, 'rgba(0, 0, 0, 0.48)');
  g.addColorStop(0.8, 'rgba(0, 0, 0, 0.14)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function drawHospitalDoorTexture(maxAnisotropy: number) {
  const w = 256;
  const h = 512;
  const rand = mulberry32(4817);

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = w;
  hCanvas.height = h;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = w;
  rCanvas.height = h;
  const rCtx = rCanvas.getContext('2d')!;

  // Weathered hospital teal-sage painted door leaf
  ctx.fillStyle = '#33423d';
  ctx.fillRect(0, 0, w, h);
  hCtx.fillStyle = '#909090';
  hCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#969696';
  rCtx.fillRect(0, 0, w, h);

  // Subtle vertical wood grain & peeling paint blotches
  for (let i = 0; i < 420; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const lw = 1 + rand() * 3;
    const lh = 16 + rand() * 56;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(22, 30, 27, 0.25)' : 'rgba(72, 88, 82, 0.18)';
    ctx.fillRect(x, y, lw, lh);
    hCtx.fillStyle = rand() > 0.5 ? 'rgba(110,110,110,0.4)' : 'rgba(170,170,170,0.3)';
    hCtx.fillRect(x, y, lw, lh);
  }

  // Recessed lower panel molding
  ctx.strokeStyle = '#1f2825';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 240, w - 64, 180);
  hCtx.strokeStyle = '#404040';
  hCtx.lineWidth = 5;
  hCtx.strokeRect(32, 240, w - 64, 180);

  // Stainless steel bottom kickplate (glossy lower roughness)
  ctx.fillStyle = '#4d5755';
  ctx.fillRect(8, h - 66, w - 16, 62);
  rCtx.fillStyle = '#464646';
  rCtx.fillRect(8, h - 66, w - 16, 62);
  hCtx.fillStyle = '#b8b8b8';
  hCtx.fillRect(8, h - 66, w - 16, 62);

  // Water stains & dried dark grime streaks near edges
  for (let i = 0; i < 48; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const sr = 6 + rand() * 18;
    const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr);
    g.addColorStop(0, 'rgba(18, 14, 12, 0.34)');
    g.addColorStop(1, 'rgba(18, 14, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }

  // Faint scratched ward markings & dried rust near handle height
  ctx.fillStyle = 'rgba(72, 24, 18, 0.32)';
  ctx.beginPath();
  ctx.arc(w - 36, h * 0.52, 18, 0, Math.PI * 2);
  ctx.fill();

  const normalCanvas = heightCanvasToNormalCanvas(hCanvas, 1.9);
  return {
    map: configureTexture(c, 1, 1, maxAnisotropy, true),
    normal: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
    roughness: configureTexture(rCanvas, 1, 1, maxAnisotropy, false),
  };
}


