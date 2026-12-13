import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ensureAoUv1, ProceduralTextureSet } from './textures';
import { EntityAlertState } from './types';

export interface LeviathanArm {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  side: -1 | 1;
  index: number;
}

export interface LeviathanEelRig {
  root: THREE.Group;
  headNeckPivot: THREE.Group;
  headGroup: THREE.Group;
  jawPivot: THREE.Group;
  hairStrands: THREE.Mesh[];
  dripStrands: THREE.Mesh[];
  segments: THREE.Group[];
  dorsalFins: THREE.Mesh[];
  arms: LeviathanArm[];
  pupilMaterial: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export interface TwistedNurseRig {
  root: THREE.Group;
  proceduralGroup: THREE.Group;
  customGroup: THREE.Group;
  customModel: THREE.Group | null;
  customSwayPivot: THREE.Group | null;
  customHat: THREE.Object3D | null;
  mixer: THREE.AnimationMixer | null;
  isCustomLoaded: boolean;
  pelvis: THREE.Group;
  spine: THREE.Group;
  neckPivot: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  sawTipMarker: THREE.Object3D;
  tatteredHem: THREE.Mesh[];
  eyeMaterial: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export interface JumpscareGrabHandsRig {
  root: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  dispose: () => void;
}

/**
 * Monster 1: Massive "Leviathan" Human-Headed Eel (~8.8m long, ~1.85m ceiling-grazing girth).
 * Features 18 undulating slimy segments, translucent dorsal fin, tilted bloated corpse head,
 * wet stringy hair, unhinging dripping jaw, and 4 atrophied human arms clawing the corridor.
 */
export function createLeviathanEel(textures: ProceduralTextureSet): LeviathanEelRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ensureAoUv1(g);
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const eelBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.eelSkinMap,
      normalMap: textures.eelSkinNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: textures.eelSkinRoughness,
      roughness: 1.0,
      aoMap: textures.eelSkinAo,
      aoMapIntensity: 0.9,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      sheen: 0.6,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color(0x6e8590),
    })
  );

  const finMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x262d32,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    })
  );

  const corpseMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.corpseSkinMap,
      normalMap: textures.corpseSkinNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.corpseSkinRoughness,
      roughness: 0.95,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
      sheen: 0.45,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0x8a9ca3),
    })
  );

  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b0c0e,
      roughness: 0.22,
      metalness: 0.15,
      side: THREE.DoubleSide,
    })
  );

  const socketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x050507,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const mouthInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a0608,
      roughness: 0.18,
      metalness: 0.08,
    })
  );

  const toothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9c4b0,
      roughness: 0.35,
      metalness: 0.05,
    })
  );

  const dripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x220c10,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
    })
  );

  const pupilMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0faff,
    })
  ) as THREE.MeshBasicMaterial;

  // 1. 18 Articulated Spine Segments (~8.8m total length, ~1.84m max torso diameter)
  const segments: THREE.Group[] = [];
  const dorsalFins: THREE.Mesh[] = [];
  const segCount = 18;
  const segSpacing = 0.48;

  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    // Colossal ceiling-grazing hump around segments 1-4 (radius ~0.92 -> diameter ~1.84m)
    const girthProfile =
      i === 0
        ? 0.68
        : i <= 4
        ? 0.72 + Math.sin((i / 4) * Math.PI * 0.5) * 0.2
        : Math.max(0.12, 0.92 * Math.pow(1 - (t - 0.22) / 0.85, 0.85));

    const segGrp = new THREE.Group();
    segGrp.position.set(0, Math.max(0.28, girthProfile * 0.96), -i * segSpacing);
    root.add(segGrp);
    segments.push(segGrp);

    const segGeo = trackGeo(new THREE.SphereGeometry(girthProfile, 12, 10));
    const segMesh = new THREE.Mesh(segGeo, eelBodyMat);
    segMesh.scale.set(0.92, 1.08, 1.38);
    segMesh.castShadow = true;
    segMesh.receiveShadow = true;
    segGrp.add(segMesh);

    // Translucent Dorsal Fin Ridge along spine
    const finHeight = Math.max(0.14, girthProfile * 0.65);
    const finGeo = trackGeo(new THREE.BoxGeometry(0.035, finHeight, segSpacing * 1.18));
    const fin = new THREE.Mesh(finGeo, finMat);
    fin.position.set(0, girthProfile * 0.98 + finHeight * 0.35, 0);
    fin.rotation.x = -0.18;
    segGrp.add(fin);
    dorsalFins.push(fin);
  }

  // 2. Massive Bloated Corpse-Pale Human Head attached to Segment 0
  const headNeckPivot = new THREE.Group();
  headNeckPivot.position.set(0, 0.14, 0.48);
  segments[0].add(headNeckPivot);

  const headGroup = new THREE.Group();
  headNeckPivot.add(headGroup);

  // Bloated skull & upper face
  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.56, 14, 12)), corpseMat);
  cranium.scale.set(0.94, 1.12, 1.06);
  cranium.position.set(0, 0.18, 0.18);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Gaunt sunken cheek / brow ridge
  const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.16, 0.42)), corpseMat);
  brow.position.set(0, 0.38, 0.48);
  headGroup.add(brow);

  // Hollow sunken eye sockets
  const socketGeo = trackGeo(new THREE.SphereGeometry(0.135, 10, 10));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.036, 8, 8));
  [-1, 1].forEach((side) => {
    const socket = new THREE.Mesh(socketGeo, socketMat);
    socket.scale.set(1.0, 1.25, 0.6);
    socket.position.set(side * 0.21, 0.26, 0.64);
    headGroup.add(socket);

    const pupil = new THREE.Mesh(pupilGeo, pupilMaterial);
    pupil.position.set(side * 0.21, 0.26, 0.725);
    headGroup.add(pupil);
  });

  // Black cavernous throat cavity
  const throat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.27, 0.22, 0.46, 10)), mouthInnerMat);
  throat.rotation.x = Math.PI / 2;
  throat.position.set(0, -0.1, 0.46);
  headGroup.add(throat);

  // Upper teeth row
  const toothGeo = trackGeo(new THREE.ConeGeometry(0.028, 0.11, 5));
  for (let t = -3; t <= 3; t++) {
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(t * 0.068, -0.02, 0.69 - Math.abs(t) * 0.018);
    tooth.rotation.x = Math.PI;
    headGroup.add(tooth);
  }

  // Unhinging Lower Jaw Pivot
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.12, 0.32);
  headGroup.add(jawPivot);

  const lowerJaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.2, 0.48)), corpseMat);
  lowerJaw.position.set(0, -0.14, 0.2);
  lowerJaw.castShadow = true;
  jawPivot.add(lowerJaw);

  const chin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), corpseMat);
  chin.scale.set(1.12, 0.9, 0.95);
  chin.position.set(0, -0.22, 0.34);
  jawPivot.add(chin);

  for (let t = -3; t <= 3; t++) {
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(t * 0.065, -0.02, 0.39 - Math.abs(t) * 0.015);
    jawPivot.add(tooth);
  }

  // Dripping dark saliva strands hanging between upper palate and jaw
  const dripStrands: THREE.Mesh[] = [];
  const dripGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.004, 0.36, 5));
  for (let d = 0; d < 5; d++) {
    const drip = new THREE.Mesh(dripGeo, dripMat);
    drip.position.set((d - 2) * 0.09, -0.16, 0.65);
    headGroup.add(drip);
    dripStrands.push(drip);
  }

  // 16 Wet Stringy Black Hair Strands clinging to skull & neck
  const hairStrands: THREE.Mesh[] = [];
  const hairGeo = trackGeo(new THREE.BoxGeometry(0.065, 1.05, 0.02));
  for (let h = 0; h < 16; h++) {
    const angle = (h / 16) * Math.PI * 2;
    const strand = new THREE.Mesh(hairGeo, hairMat);
    const rad = 0.48 + (h % 3) * 0.05;
    strand.position.set(Math.sin(angle) * rad, 0.25 - (h % 2) * 0.14, 0.12 + Math.cos(angle) * rad * 0.85);
    strand.rotation.y = angle;
    strand.rotation.z = Math.sin(angle) * 0.16;
    headGroup.add(strand);
    hairStrands.push(strand);
  }

  // 3. 4 Atrophied Clawing Human Arms sprouting from upper Eel body (segments 1 & 3)
  const arms: LeviathanArm[] = [];
  const armAttachSpecs: { segIdx: number; side: -1 | 1 }[] = [
    { segIdx: 1, side: -1 },
    { segIdx: 1, side: 1 },
    { segIdx: 3, side: -1 },
    { segIdx: 3, side: 1 },
  ];

  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.04, 0.62, 7));
  const lowerArmGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.028, 0.66, 7));
  const palmGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.14, 0.05));
  const clawGeo = trackGeo(new THREE.ConeGeometry(0.014, 0.19, 5));

  armAttachSpecs.forEach((spec, idx) => {
    const parentSeg = segments[spec.segIdx];
    const shoulder = new THREE.Group();
    shoulder.position.set(spec.side * 0.72, -0.2, 0.1);
    parentSeg.add(shoulder);

    const upper = new THREE.Mesh(upperArmGeo, corpseMat);
    upper.position.set(0, -0.3, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.6, 0);
    shoulder.add(elbow);

    const lower = new THREE.Mesh(lowerArmGeo, corpseMat);
    lower.position.set(0, -0.32, 0);
    lower.castShadow = true;
    elbow.add(lower);

    const palm = new THREE.Mesh(palmGeo, corpseMat);
    palm.position.set(0, -0.68, 0.03);
    elbow.add(palm);

    for (let f = -1.5; f <= 1.5; f += 1) {
      const claw = new THREE.Mesh(clawGeo, corpseMat);
      claw.position.set(f * 0.028, -0.82, 0.05);
      claw.rotation.x = Math.PI + 0.35;
      elbow.add(claw);
    }

    arms.push({ shoulder, elbow, side: spec.side, index: idx });
  });

  return {
    root,
    headNeckPivot,
    headGroup,
    jawPivot,
    hairStrands,
    dripStrands,
    segments,
    dorsalFins,
    arms,
    pupilMaterial,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Animates the colossal Leviathan Eel with sinusoidal spine waves, coiling bursts,
 * doorway head-tilts, unhinged jaw stretching, and frantic human clawing.
 */
export function animateLeviathanEel(
  rig: LeviathanEelRig,
  elapsed: number,
  moveSpeed: number,
  state: EntityAlertState,
  litByFlashlight: boolean,
  peeking: boolean,
  playerWorldX: number,
  playerWorldY: number,
  playerWorldZ: number
): number {
  const isChasing = state === 'chase';
  const waveSpeed = isChasing ? 9.4 : litByFlashlight ? 7.8 : 4.2;
  const waveAmp = peeking ? 0.08 : isChasing || litByFlashlight ? 0.56 : 0.34;
  const phase = elapsed * waveSpeed;

  // Coiling & sinusoidal S-wave along all 18 segments
  const segCount = rig.segments.length;
  for (let i = 0; i < segCount; i++) {
    const seg = rig.segments[i];
    const t = i / (segCount - 1);
    const wave = Math.sin(phase - i * 0.52);
    const coilBoost = isChasing ? 1.0 + t * 0.45 : 1.0;

    if (peeking) {
      // Head peeks around doorway while rear segments pull back into shadow
      seg.position.x = i === 0 ? 0.42 : -i * 0.06;
      seg.rotation.y = i === 0 ? 0.18 : 0.05;
    } else {
      seg.position.x = wave * waveAmp * (0.28 + t * 1.15) * coilBoost;
      seg.rotation.y = Math.cos(phase - i * 0.52) * 0.24 * coilBoost;
    }

    // Subtle vertical heave along floor
    const baseHeight = i === 0 ? 0.66 : i <= 4 ? 0.82 : Math.max(0.25, 0.85 * (1 - t * 0.72));
    seg.position.y =
      baseHeight +
      (peeking ? 0 : Math.abs(Math.sin(phase * 0.5 - i * 0.38)) * (isChasing ? 0.14 : 0.06));
  }

  // Head tracking toward player + creepy sideways tilt to squeeze under doorframes
  const snapPulse =
    (isChasing || litByFlashlight) && Math.sin(elapsed * 23.0) * Math.cos(elapsed * 13.7) > 0.76
      ? (Math.random() > 0.5 ? 1 : -1) * 1.35
      : 0;

  // Base sideways doorway-squeeze tilt + 90-degree neck snaps during chase
  rig.headNeckPivot.rotation.z =
    (peeking ? -0.62 : 0.48 + Math.sin(elapsed * 1.9) * 0.14) + snapPulse;
  rig.headNeckPivot.rotation.x = isChasing ? -0.14 : 0.06;

  // Point head eyes smoothly toward player camera
  rig.headGroup.lookAt(playerWorldX, playerWorldY, playerWorldZ);

  // Unhinge jaw grotesquely wide when chasing or bathed in flashlight beam
  const jawTarget = peeking
    ? 0.18
    : isChasing
    ? 0.92 + Math.sin(elapsed * 18) * 0.12
    : litByFlashlight
    ? 0.68
    : 0.28 + Math.sin(elapsed * 2.1) * 0.06;
  rig.jawPivot.rotation.x += (jawTarget - rig.jawPivot.rotation.x) * 0.22;

  // Stretch dripping dark saliva strands as jaw unhinges
  const dripScale = 0.7 + jawTarget * 0.95;
  for (let d = 0; d < rig.dripStrands.length; d++) {
    rig.dripStrands[d].scale.y = dripScale;
    rig.dripStrands[d].position.y = -0.16 * dripScale;
  }

  // Wet hair strands sway slightly
  for (let h = 0; h < rig.hairStrands.length; h++) {
    rig.hairStrands[h].rotation.x = Math.sin(elapsed * 3.1 + h) * 0.08;
  }

  // Clawing atrophied human arms scraping the corridor walls & floor
  const clawRate = isChasing ? 12.0 : 4.8;
  const clawAmp = Math.min(1, moveSpeed / 2.5 + (isChasing ? 0.5 : 0.2));
  for (const arm of rig.arms) {
    const p = elapsed * clawRate + arm.index * 1.55;
    arm.shoulder.rotation.x = -0.65 + Math.sin(p) * 0.62 * clawAmp;
    arm.shoulder.rotation.z = arm.side * (0.42 + Math.cos(p * 0.8) * 0.25);
    arm.elbow.rotation.x = -0.75 + Math.cos(p) * 0.45 * clawAmp;
  }

  return Math.sin(phase);
}

interface NurseGLTFData {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

let cachedNurseData: NurseGLTFData | null = null;
let nurseLoadingPromise: Promise<NurseGLTFData | null> | null = null;

export async function loadCustomNurseModel(): Promise<NurseGLTFData | null> {
  if (cachedNurseData) return cachedNurseData;
  if (nurseLoadingPromise) return nurseLoadingPromise;

  nurseLoadingPromise = new Promise((resolve) => {
    try {
      const loader = new GLTFLoader();
      try {
        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
        loader.setDRACOLoader(dracoLoader);
      } catch {
        // Optional DRACO fallback
      }

      loader.load(
        '/models/nurse.glb',
        (gltf) => {
          cachedNurseData = {
            scene: gltf.scene,
            animations: gltf.animations || [],
          };
          resolve(cachedNurseData);
        },
        undefined,
        (err) => {
          console.warn('Nurse GLB failed to load, falling back to procedural rig:', err);
          resolve(null);
        }
      );
    } catch (err) {
      console.warn('GLTFLoader error, falling back to procedural rig:', err);
      resolve(null);
    }
  });

  return nurseLoadingPromise;
}

/**
 * Monster 2: "The Twisted Nurse" — Custom 3D GLB model with full procedural horror animation,
 * limping gait, forward hunch, sound-snap head turns, spastic micro-twitches, and procedural fallback.
 */
export function createTwistedNurse(textures: ProceduralTextureSet): TwistedNurseRig {
  const root = new THREE.Group();
  const proceduralGroup = new THREE.Group();
  root.add(proceduralGroup);

  const customGroup = new THREE.Group();
  customGroup.visible = false;
  root.add(customGroup);

  const customSwayPivot = new THREE.Group();
  customGroup.add(customSwayPivot);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ensureAoUv1(g);
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const scrubMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.nurseScrubMap,
      normalMap: textures.nurseScrubNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.88,
      metalness: 0.04,
    })
  );

  const bandageMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.nurseBandageMap,
      normalMap: textures.nurseBandageNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      aoMap: textures.nurseBandageAo,
      aoMapIntensity: 0.85,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const gauntFleshMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.corpseSkinMap,
      normalMap: textures.corpseSkinNormal,
      roughnessMap: textures.corpseSkinRoughness,
      color: 0x9aa39e,
      roughness: 0.95,
      metalness: 0.04,
      clearcoat: 0.48,
      clearcoatRoughness: 0.22,
    })
  );

  const crimsonGrinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b0608,
      roughness: 0.28,
      metalness: 0.06,
    })
  );

  const rustSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rustMetalMap,
      normalMap: textures.rustMetalNormal,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: textures.rustMetalRoughness,
      metalnessMap: textures.rustMetalMetalness,
      aoMap: textures.rustMetalAo,
      aoMapIntensity: 0.85,
      roughness: 1.0,
      metalness: 0.85,
    })
  );

  const eyeMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf7dede,
    })
  ) as THREE.MeshBasicMaterial;

  const irisMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x450a0a,
    })
  );

  // 1. Pelvis & Tattered Skirt (Procedural Fallback)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.12, 0);
  proceduralGroup.add(pelvis);

  const waist = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.19, 0.34, 8)), scrubMat);
  waist.position.set(0, -0.05, 0);
  waist.castShadow = true;
  pelvis.add(waist);

  const tatteredHem: THREE.Mesh[] = [];
  const stripGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.48, 0.022));
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const strip = new THREE.Mesh(stripGeo, scrubMat);
    strip.position.set(Math.sin(angle) * 0.18, -0.35, Math.cos(angle) * 0.18);
    strip.rotation.y = angle;
    strip.rotation.x = 0.09;
    pelvis.add(strip);
    tatteredHem.push(strip);
  }

  // 2. Emaciated Spine & Blood-Stained Apron
  const spine = new THREE.Group();
  spine.position.set(0, 0.1, 0);
  pelvis.add(spine);

  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.13, 0.68, 8)), scrubMat);
  torso.position.set(0, 0.35, 0);
  torso.castShadow = true;
  spine.add(torso);

  const shoulders = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.16, 0.19)), scrubMat);
  shoulders.position.set(0, 0.69, 0);
  shoulders.rotation.z = -0.14;
  shoulders.castShadow = true;
  spine.add(shoulders);

  // 3. Gauze-Wrapped Head, Crooked Cap, Single Wide Bloodshot Eye & Carved Grin
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.81, 0.02);
  spine.add(neckPivot);

  const headGroup = new THREE.Group();
  neckPivot.add(headGroup);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.068, 0.24, 7)), gauntFleshMat);
  neck.position.set(0, 0.1, 0);
  headGroup.add(neck);

  const bandagedHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.155, 12, 10)), bandageMat);
  bandagedHead.scale.set(0.86, 1.28, 0.94);
  bandagedHead.position.set(0, 0.31, 0.02);
  bandagedHead.castShadow = true;
  headGroup.add(bandagedHead);

  const nurseCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.11, 0.075)), bandageMat);
  nurseCap.position.set(-0.04, 0.49, -0.01);
  nurseCap.rotation.z = 0.28;
  headGroup.add(nurseCap);

  const exposedSocket = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.046, 10, 10)), eyeMaterial);
  exposedSocket.position.set(0.055, 0.34, 0.138);
  headGroup.add(exposedSocket);

  const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), irisMat);
  iris.position.set(0.055, 0.34, 0.178);
  headGroup.add(iris);

  const grinSlit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.045, 0.06)), crimsonGrinMat);
  grinSlit.position.set(0, 0.21, 0.128);
  grinSlit.rotation.z = -0.06;
  headGroup.add(grinSlit);

  // 4. Backward-Bent Arms + Dragged Surgical Bone-Saw in Right Hand
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 0.71, 0);
    spine.add(shoulder);

    const upper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.03, 0.54, 7)), gauntFleshMat);
    upper.position.set(0, -0.27, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.54, 0);
    shoulder.add(elbow);

    const lower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.022, 0.6, 7)), gauntFleshMat);
    lower.position.set(0, -0.3, 0);
    lower.castShadow = true;
    elbow.add(lower);

    const clawGeo = trackGeo(new THREE.ConeGeometry(0.01, 0.16, 5));
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(clawGeo, gauntFleshMat);
      claw.position.set(c * 0.02, -0.64, 0.02);
      claw.rotation.x = Math.PI + 0.25;
      elbow.add(claw);
    }

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const sawGroup = new THREE.Group();
  sawGroup.position.set(0, -0.62, 0.04);
  sawGroup.rotation.x = 0.72;
  rightArm.elbow.add(sawGroup);

  const sawHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.16, 0.08)), rustSteelMat);
  sawGroup.add(sawHandle);

  const sawBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.96, 0.11)), rustSteelMat);
  sawBlade.position.set(0, -0.52, 0.02);
  sawBlade.castShadow = true;
  sawGroup.add(sawBlade);

  const sawTipMarker = new THREE.Object3D();
  sawTipMarker.position.set(0, -1.0, 0.02);
  sawGroup.add(sawTipMarker);

  // 5. Reverse-Jointed Gaunt Legs
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.12, -0.04, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.036, 0.54, 7)), scrubMat);
    thigh.position.set(0, -0.27, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.54, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.024, 0.56, 7)), gauntFleshMat);
    shin.position.set(0, -0.28, 0);
    shin.castShadow = true;
    knee.add(shin);

    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.05, 0.2)), gauntFleshMat);
    foot.position.set(0, -0.54, 0.04);
    knee.add(foot);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const rig: TwistedNurseRig = {
    root,
    proceduralGroup,
    customGroup,
    customModel: null,
    customSwayPivot,
    customHat: null,
    mixer: null,
    isCustomLoaded: false,
    pelvis,
    spine,
    neckPivot,
    headGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    sawTipMarker,
    tatteredHem,
    eyeMaterial,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      if (rig.customModel) {
        rig.customModel.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.geometry?.dispose();
            if (mesh.material) {
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((mat) => {
                mat.dispose();
                Object.values(mat).forEach((val) => {
                  if (val && typeof val === 'object' && 'isTexture' in val && val.isTexture) {
                    (val as THREE.Texture).dispose();
                  }
                });
              });
            }
          }
        });
      }
    },
  };

  // Asynchronously load and configure custom 3D model with clean fallback
  loadCustomNurseModel().then((data) => {
    if (!data) return;
    try {
      const clonedScene = data.scene.clone(true);

      // Compute bounding box and auto-scale to terrifying 1.92m height
      const box = new THREE.Box3().setFromObject(clonedScene);
      const size = new THREE.Vector3();
      box.getSize(size);
      const rawHeight = size.y || 1.75;
      const targetHeight = 1.92;
      const scale = targetHeight / rawHeight;
      clonedScene.scale.setScalar(scale);

      // Position so feet rest cleanly at y = 0 and centered on local origin
      const scaledBox = new THREE.Box3().setFromObject(clonedScene);
      clonedScene.position.y = -scaledBox.min.y;
      clonedScene.position.x = -((scaledBox.min.x + scaledBox.max.x) / 2);
      clonedScene.position.z = -((scaledBox.min.z + scaledBox.max.z) / 2);

      // Enable shadows and enhance PBR lighting reaction to flashlight
      clonedScene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          if (mesh.material) {
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((mat) => {
              if ('envMapIntensity' in mat) {
                mat.envMapIntensity = 0.75;
              }
              if ('roughness' in mat && typeof mat.roughness === 'number') {
                mat.roughness = Math.min(0.92, Math.max(0.35, mat.roughness));
              }
              mat.needsUpdate = true;
            });
          }
        }
      });

      customSwayPivot.add(clonedScene);

      // If GLB contains embedded animation clips, set up AnimationMixer
      if (data.animations && data.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(clonedScene);
        data.animations.forEach((clip) => {
          mixer.clipAction(clip).play();
        });
        rig.mixer = mixer;
      }

      // Re-anchor sawTipMarker to right side of custom nurse at floor level
      // so scraping sounds and sparks emit reliably
      customSwayPivot.add(sawTipMarker);
      sawTipMarker.position.set(0.32, 0.05, -0.05);

      rig.customModel = clonedScene;
      rig.customHat = clonedScene.getObjectByName('hat_lp') || null;
      rig.isCustomLoaded = true;

      // Smoothly activate custom model and hide procedural fallback
      customGroup.visible = true;
      proceduralGroup.visible = false;
    } catch (e) {
      console.warn('Error configuring custom nurse model:', e);
    }
  });

  return rig;
}

/**
 * Animates The Twisted Nurse with procedural horror limp, forward sprint hunch,
 * sound-snap head turns, spastic micro-twitches, and procedural limb fallback.
 */
export function animateTwistedNurse(
  rig: TwistedNurseRig,
  elapsed: number,
  moveSpeed: number,
  state: EntityAlertState,
  headSnapYawOffset: number,
  delta = 0.016
): number {
  const isChasing = state === 'chase';

  // Quantized stop-motion step time when rushing for uncanny frame-skipping horror
  const effectiveTime = isChasing ? Math.floor(elapsed * 16) / 16 : elapsed;
  const strideFreq = isChasing ? 12.0 : 4.4;
  const strideAmp = Math.min(1, moveSpeed / 3.0) * (isChasing ? 0.7 : 0.38);
  const phase = effectiveTime * strideFreq;
  const stepSin = Math.sin(phase);

  // 1. Custom 3D Model Procedural Horror Animation
  if (rig.isCustomLoaded && rig.customSwayPivot) {
    if (rig.mixer) {
      rig.mixer.update(delta);
    }

    // Violent random micro-jitter for Silent Hill / Outlast horror twitch
    const jitterZ = (Math.random() - 0.5) * (isChasing ? 0.16 : 0.045);
    const jitterX = (Math.random() - 0.5) * (isChasing ? 0.14 : 0.04);
    const jitterY = (Math.random() - 0.5) * (isChasing ? 0.12 : 0.03);

    // Sudden spastic head/torso twitch
    const spasticTwitch =
      Math.sin(elapsed * 27.3) * Math.cos(elapsed * 19.1) > 0.72
        ? (Math.random() > 0.5 ? 1 : -1) * (isChasing ? 0.32 : 0.18)
        : 0;

    // Fast head tremor when sprinting/chasing
    const rapidHeadTremor = isChasing ? Math.sin(elapsed * 52) * 0.08 : 0;

    // Asymmetrical broken limp (tilts more heavily to one side as she steps)
    const limpTilt = Math.sin(phase) * 0.075 * strideAmp - 0.035 * strideAmp;
    rig.customSwayPivot.rotation.z = limpTilt + jitterZ + spasticTwitch;

    // Aggressive forward hunch when chasing / creeping forward lean when moving
    const forwardHunch =
      (isChasing ? 0.36 : 0.11) * Math.max(0.35, strideAmp) + Math.cos(phase) * 0.035 * strideAmp;
    rig.customSwayPivot.rotation.x = forwardHunch + jitterX;

    // Head/torso sound-snap: instantly turns toward sound sources + tremor
    rig.customSwayPivot.rotation.y = headSnapYawOffset + rapidHeadTremor + jitterY;

    // Vertical footstep bobbing: body drops and recoils on each limping step
    const verticalBob = Math.abs(Math.sin(phase)) * (isChasing ? 0.075 : 0.038) * strideAmp;
    rig.customSwayPivot.position.y = verticalBob;

    // Lateral hip shift
    rig.customSwayPivot.position.x = Math.sin(phase) * (isChasing ? 0.05 : 0.022) * strideAmp;

    // Crooked nurse hat twitch
    if (rig.customHat) {
      rig.customHat.rotation.z = 0.28 + Math.sin(elapsed * 6.2) * 0.05 + jitterZ * 0.3;
    }

    return stepSin;
  }

  // 2. Procedural Fallback Animation
  const jitterA = (Math.random() - 0.5) * (isChasing ? 0.28 : 0.09);
  const jitterB = (Math.random() - 0.5) * (isChasing ? 0.24 : 0.08);

  rig.rightHip.rotation.x = Math.sin(phase) * strideAmp;
  rig.leftHip.rotation.x = -Math.sin(phase) * strideAmp * 0.65 - 0.1;

  rig.rightKnee.rotation.x = -0.18 + Math.max(0, Math.cos(phase) * strideAmp * 0.85);
  rig.leftKnee.rotation.x = 0.25 + jitterA * 0.4;

  rig.pelvis.position.y = 1.12 + Math.abs(Math.sin(phase)) * 0.06;
  rig.pelvis.rotation.z = -0.08 + Math.sin(phase) * 0.07;

  rig.spine.rotation.x = (isChasing ? 0.4 : 0.24) + jitterB * 0.35;
  rig.spine.rotation.z = 0.1 + Math.sin(effectiveTime * 3.2) * 0.08 + jitterA * 0.45;

  rig.neckPivot.rotation.y = headSnapYawOffset + jitterA * 0.55;
  rig.headGroup.rotation.z = -0.34 + Math.sin(effectiveTime * 4.5) * 0.16 + jitterB * 1.4;
  rig.headGroup.rotation.x = isChasing ? -0.28 : 0.12;

  if (isChasing) {
    rig.leftShoulder.rotation.x = -1.35 + Math.sin(phase * 1.3) * 0.38;
    rig.leftShoulder.rotation.z = 0.35 + jitterA;
    rig.leftElbow.rotation.x = 0.52 + jitterB;

    rig.rightShoulder.rotation.x = -0.42 + Math.cos(phase) * 0.28;
    rig.rightShoulder.rotation.z = -0.28 + jitterB;
    rig.rightElbow.rotation.x = 0.36;
  } else {
    rig.leftShoulder.rotation.x = -0.18 - Math.sin(phase) * 0.18;
    rig.leftShoulder.rotation.z = 0.15 + jitterA * 0.5;
    rig.leftElbow.rotation.x = 0.42;

    rig.rightShoulder.rotation.x = 0.14;
    rig.rightShoulder.rotation.z = -0.18;
    rig.rightElbow.rotation.x = 0.18;
  }

  for (let i = 0; i < rig.tatteredHem.length; i++) {
    rig.tatteredHem[i].rotation.x = 0.09 + Math.sin(phase + i) * 0.08;
  }

  return stepSin;
}

/**
 * Pale wet clawed hands attached to camera edges for Jumpscare Stage 1 (0.0s - 0.4s)
 * grabbing the lens in sudden dead silence.
 */
export function createJumpscareGrabHands(textures: ProceduralTextureSet): JumpscareGrabHandsRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const fleshMat = new THREE.MeshPhysicalMaterial({
    map: textures.corpseSkinMap,
    normalMap: textures.corpseSkinNormal,
    roughnessMap: textures.corpseSkinRoughness,
    roughness: 0.92,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
  });

  const buildHand = (side: -1 | 1) => {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.17, 0.04)), fleshMat);
    hand.add(palm);

    const fingerGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.01, 0.16, 6));
    for (let f = -1.5; f <= 1.5; f += 1) {
      const finger = new THREE.Mesh(fingerGeo, fleshMat);
      finger.position.set(f * 0.032, 0.14, 0.025);
      finger.rotation.x = -0.45;
      finger.rotation.z = f * -0.06 * side;
      hand.add(finger);
    }

    const thumb = new THREE.Mesh(fingerGeo, fleshMat);
    thumb.position.set(-side * 0.075, 0.04, 0.02);
    thumb.rotation.z = side * 0.65;
    thumb.rotation.x = -0.3;
    hand.add(thumb);

    return hand;
  };

  const leftHand = buildHand(-1);
  leftHand.position.set(-0.26, -0.35, -0.42);
  leftHand.rotation.z = -0.35;
  root.add(leftHand);

  const rightHand = buildHand(1);
  rightHand.position.set(0.26, -0.35, -0.42);
  rightHand.rotation.z = 0.35;
  root.add(rightHand);

  root.visible = false;

  return {
    root,
    leftHand,
    rightHand,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      fleshMat.dispose();
    },
  };
}
