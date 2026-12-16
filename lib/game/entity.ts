import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ensureAoUv1, ProceduralTextureSet } from './textures';
import { EntityAlertState } from './types';

export const SHARK_SWARM_COUNT = 32;
export const PIRANHA_SWARM_COUNT = 70;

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

export interface CentipedeLeg {
  hip: THREE.Group;
  knee: THREE.Group;
  side: -1 | 1;
  index: number;
}

export interface CentipedeSegment {
  group: THREE.Group;
  carapace: THREE.Mesh;
  leftLeg: CentipedeLeg;
  rightLeg: CentipedeLeg;
}

export interface CentipedeTrailPoint {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
}

export interface HospitalCentipedeRig {
  root: THREE.Group;
  segments: CentipedeSegment[];
  headPivot: THREE.Group;
  leftMandible: THREE.Group;
  rightMandible: THREE.Group;
  leftAntenna: THREE.Group;
  rightAntenna: THREE.Group;
  leftCercus: THREE.Mesh;
  rightCercus: THREE.Mesh;
  contactShadow: THREE.Mesh;
  contactShadowMat: THREE.MeshBasicMaterial;
  trail: CentipedeTrailPoint[];
  trailActiveCount: number;
  dispose: () => void;
}

export interface JumpscareGrabHandsRig {
  root: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  dispose: () => void;
}

export interface CrimsonSharkRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  jawPivot: THREE.Group;
  tailMid: THREE.Group;
  tailEnd: THREE.Group;
  dorsalFin: THREE.Mesh;
  rippleRingA: THREE.Mesh;
  rippleRingB: THREE.Mesh;
  rippleMatA: THREE.MeshBasicMaterial;
  rippleMatB: THREE.MeshBasicMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  pupilMaterial: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export interface CrimsonSharkSwarmRig {
  root: THREE.Group;
  bodyMesh: THREE.InstancedMesh;
  headMesh: THREE.InstancedMesh;
  rippleMesh: THREE.InstancedMesh;
  swimStateAttr: THREE.InstancedBufferAttribute;
  dispose: () => void;
}

export interface PiranhaSwarmRig {
  root: THREE.Group;
  mesh: THREE.InstancedMesh;
  swimStateAttr: THREE.InstancedBufferAttribute;
  dispose: () => void;
}

export interface PeripheralGhostRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  torsoMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshBasicMaterial;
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

  // Grounded contact shadow beneath front/mid body mass
  const eelShadowGeo = trackGeo(new THREE.PlaneGeometry(2.2, 5.2));
  eelShadowGeo.rotateX(-Math.PI / 2);
  const eelShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const eelShadow = new THREE.Mesh(eelShadowGeo, eelShadowMat);
  eelShadow.position.set(0, 0.016, -2.0);
  root.add(eelShadow);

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
  playerWorldZ: number,
  isBursting = false,
  isAggroFreezing = false
): number {
  const isChasing = state === 'chase';
  const waveSpeed = isAggroFreezing
    ? 26.0
    : isBursting
      ? 15.5
      : isChasing
        ? 9.4
        : litByFlashlight
          ? 7.8
          : 4.2;
  const waveAmp = isAggroFreezing
    ? 0.16
    : peeking
      ? 0.08
      : isBursting
        ? 0.72
        : isChasing || litByFlashlight
          ? 0.56
          : 0.34;
  const phase = elapsed * waveSpeed;

  // Coiling & sinusoidal S-wave along all 18 segments
  const segCount = rig.segments.length;
  for (let i = 0; i < segCount; i++) {
    const seg = rig.segments[i];
    const t = i / (segCount - 1);
    const wave = Math.sin(phase - i * 0.52);
    const coilBoost = isBursting ? 1.45 : isChasing ? 1.0 + t * 0.45 : 1.0;

    if (peeking) {
      // Head peeks around doorway while rear segments pull back into shadow
      seg.position.x = i === 0 ? 0.42 : -i * 0.06;
      seg.rotation.y = i === 0 ? 0.18 : 0.05;
    } else if (isAggroFreezing) {
      // Violent stop-motion coil tremor before lunging into chase
      seg.position.x = Math.sin(elapsed * 44 - i * 0.8) * 0.14 * (1 - t * 0.5);
      seg.rotation.y = Math.cos(elapsed * 38 - i * 0.7) * 0.22;
    } else {
      seg.position.x = wave * waveAmp * (0.28 + t * 1.15) * coilBoost;
      seg.rotation.y = Math.cos(phase - i * 0.52) * 0.24 * coilBoost;
    }

    // Subtle vertical heave along floor
    const baseHeight = i === 0 ? 0.66 : i <= 4 ? 0.82 : Math.max(0.25, 0.85 * (1 - t * 0.72));
    seg.position.y =
      baseHeight +
      (peeking
        ? 0
        : Math.abs(Math.sin(phase * 0.5 - i * 0.38)) * (isBursting ? 0.22 : isChasing ? 0.14 : 0.06));
  }

  // Head tracking toward player + creepy sideways tilt to squeeze under doorframes
  const snapPulse =
    (isBursting || isChasing || litByFlashlight) &&
    Math.sin(elapsed * 23.0) * Math.cos(elapsed * 13.7) > 0.72
      ? (Math.random() > 0.5 ? 1 : -1) * 1.35
      : 0;

  // Base sideways doorway-squeeze tilt + 90-degree neck snaps during chase
  rig.headNeckPivot.rotation.z =
    (peeking ? -0.62 : 0.48 + Math.sin(elapsed * 1.9) * 0.14) + snapPulse;
  rig.headNeckPivot.rotation.x = isBursting ? -0.25 : isChasing ? -0.14 : 0.06;

  // Point head eyes smoothly toward player camera
  rig.headGroup.lookAt(playerWorldX, playerWorldY, playerWorldZ);

  // Patch monster concept: the silhouette briefly inflates before a lunge,
  // making the creature feel closer than the player expects.
  const eelStartle = isBursting
    ? Math.max(0, Math.sin(elapsed * 29))
    : isChasing
      ? Math.max(0, Math.sin(elapsed * 17 + 0.8)) * 0.42
      : 0;
  rig.headGroup.scale.set(1 + eelStartle * 0.08, 1 + eelStartle * 0.14, 1 + eelStartle * 0.08);
  rig.pupilMaterial.color.setHex(isBursting ? 0xfff4f4 : isChasing ? 0xff1744 : 0xb8f4ff);

  // Unhinge jaw grotesquely wide when chasing or bursting
  const jawTarget = isAggroFreezing
    ? 1.05 + Math.sin(elapsed * 34) * 0.12
    : isBursting
      ? 1.18 + Math.sin(elapsed * 24) * 0.08
      : peeking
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
    rig.hairStrands[h].rotation.x = Math.sin(elapsed * 3.1 + h) * (isBursting ? 0.18 : 0.08);
  }

  // Clawing atrophied human arms scraping the corridor walls & floor
  const clawRate = isAggroFreezing ? 22.0 : isBursting ? 18.5 : isChasing ? 12.0 : 4.8;
  const clawAmp = Math.min(1, moveSpeed / 2.5 + (isBursting ? 0.8 : isChasing ? 0.5 : 0.2));
  for (const arm of rig.arms) {
    const p = elapsed * clawRate + arm.index * 1.55;
    arm.shoulder.rotation.x = -0.65 + Math.sin(p) * 0.62 * clawAmp;
    arm.shoulder.rotation.z = arm.side * (0.42 + Math.cos(p * 0.8) * 0.25);
    arm.elbow.rotation.x = -0.75 + Math.cos(p) * 0.45 * clawAmp;
  }

  return Math.sin(phase);
}

const CENTIPEDE_SEGMENT_COUNT = 16;
const CENTIPEDE_SEGMENT_SPACING = 0.175; // 16 segments => ~2.80m total body length
const CENTIPEDE_TRAIL_CAPACITY = 56;
const CENTIPEDE_TRAIL_STEP = 0.08;

// Pre-allocated zero-GC scratch math objects for centipede kinematics
const _cpFwd = new THREE.Vector3();
const _cpRight = new THREE.Vector3();
const _cpUp = new THREE.Vector3();
const _cpPos = new THREE.Vector3();
const _cpLook = new THREE.Vector3();
const _cpCamFwd = new THREE.Vector3();
const _cpCamUp = new THREE.Vector3();
const _cpCamRight = new THREE.Vector3();
const _cpBasis = new THREE.Matrix4();
const _cpQuat = new THREE.Quaternion();
const _cpInvParentQuat = new THREE.Quaternion();

/**
 * Monster 2: "The Hospital Centipede" (Con Rết Mặt Người)
 * - 2.8m long, 16 articulated crimson-black chitin segments
 * - 32 scuttling sharp insect legs (16 left/right pairs)
 * - Pale cracked porcelain human face mask with hollow black eyes & twitching mandibles
 * - Smoothly crawls across hospital floors, walls, and ceilings
 */
export function createHospitalCentipede(textures: ProceduralTextureSet): HospitalCentipedeRig {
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

  const chitinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.centipedeChitinMap,
      normalMap: textures.centipedeChitinNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: textures.centipedeChitinRoughness,
      color: 0x6e0b10,
      roughness: 0.34,
      metalness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    })
  );

  const bellyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x160406,
      roughness: 0.62,
      metalness: 0.14,
    })
  );

  const legChitinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2a0508,
      roughness: 0.28,
      metalness: 0.28,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    })
  );

  const clawMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b0203,
      roughness: 0.2,
      metalness: 0.45,
    })
  );

  const porcelainMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.centipedeFaceMap,
      normalMap: textures.centipedeFaceNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.centipedeFaceRoughness,
      color: 0xe6ddd0,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
    })
  );

  const hollowEyeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020102,
    })
  );

  const eyePinMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xb91c1c,
    })
  );

  // Shared geometries for the 16 articulated segments & 32 insect legs
  const carapaceGeo = trackGeo(new THREE.SphereGeometry(0.14, 12, 9));
  const sterniteGeo = trackGeo(new THREE.BoxGeometry(0.19, 0.065, 0.18));
  const ridgeGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.032, 0.045));
  const jointRingGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.11, 8));
  jointRingGeo.rotateX(Math.PI / 2);

  const femurGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.011, 0.16, 6));
  const tibiaGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.004, 0.19, 5));
  const clawGeo = trackGeo(new THREE.ConeGeometry(0.007, 0.065, 4));

  const buildLeg = (parent: THREE.Group, side: -1 | 1, index: number): CentipedeLeg => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.11, -0.015, 0);
    parent.add(hip);

    const femur = new THREE.Mesh(femurGeo, legChitinMat);
    femur.rotation.z = -side * 1.18;
    femur.position.set(side * 0.075, 0.025, 0);
    femur.castShadow = true;
    hip.add(femur);

    const knee = new THREE.Group();
    knee.position.set(side * 0.145, 0.052, 0);
    hip.add(knee);

    const tibia = new THREE.Mesh(tibiaGeo, legChitinMat);
    tibia.rotation.z = side * 0.28;
    tibia.position.set(side * 0.028, -0.09, 0);
    tibia.castShadow = true;
    knee.add(tibia);

    const claw = new THREE.Mesh(clawGeo, clawMat);
    claw.rotation.z = Math.PI + side * 0.2;
    claw.position.set(side * 0.055, -0.195, 0);
    knee.add(claw);

    return { hip, knee, side, index };
  };

  const segments: CentipedeSegment[] = [];

  for (let i = 0; i < CENTIPEDE_SEGMENT_COUNT; i++) {
    const segGroup = new THREE.Group();
    root.add(segGroup);

    // Taper smoothly at head & rear tail; widest through thorax/midbody
    const t = i / (CENTIPEDE_SEGMENT_COUNT - 1);
    const widthProfile =
      i === 0
        ? 1.05
        : i === CENTIPEDE_SEGMENT_COUNT - 1
          ? 0.56
          : 0.92 + Math.sin(t * Math.PI) * 0.24;

    const carapace = new THREE.Mesh(carapaceGeo, chitinMat);
    carapace.scale.set(1.22 * widthProfile, 0.62 * widthProfile, 1.08);
    carapace.position.set(0, 0.02, 0);
    carapace.castShadow = true;
    segGroup.add(carapace);

    const sternite = new THREE.Mesh(sterniteGeo, bellyMat);
    sternite.scale.set(widthProfile, 1, 1);
    sternite.position.set(0, -0.025, 0);
    segGroup.add(sternite);

    const dorsalRidge = new THREE.Mesh(ridgeGeo, legChitinMat);
    dorsalRidge.scale.set(widthProfile, 1, 1);
    dorsalRidge.position.set(0, 0.072 * widthProfile, -0.045);
    segGroup.add(dorsalRidge);

    if (i > 0) {
      const joint = new THREE.Mesh(jointRingGeo, bellyMat);
      joint.scale.set(widthProfile * 0.85, widthProfile * 0.85, 1);
      joint.position.set(0, 0, 0.075);
      segGroup.add(joint);
    }

    const leftLeg = buildLeg(segGroup, -1, i);
    const rightLeg = buildLeg(segGroup, 1, i);

    segments.push({
      group: segGroup,
      carapace,
      leftLeg,
      rightLeg,
    });
  }

  // Head Segment (Segment 0): Cracked Porcelain Human Face Mask, Hollow Black Eyes & Twitching Mandibles
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.04, 0.08);
  segments[0].group.add(headPivot);

  const headCapsule = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 12, 10)), chitinMat);
  headCapsule.scale.set(1.06, 0.78, 1.12);
  headCapsule.position.set(0, 0.02, -0.03);
  headCapsule.castShadow = true;
  headPivot.add(headCapsule);

  // Pale Cracked Porcelain Human Face Mask mounted on front of Segment 0
  const faceMask = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.142, 14, 12)), porcelainMat);
  faceMask.scale.set(0.88, 1.18, 0.56);
  faceMask.position.set(0, 0.035, 0.115);
  faceMask.rotation.x = -0.18;
  faceMask.castShadow = true;
  headPivot.add(faceMask);

  // Subtle nose bridge & sunken cheeks for uncanny human silhouette under flashlight
  const noseBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.068, 0.036)), porcelainMat);
  noseBridge.position.set(0, 0.032, 0.188);
  noseBridge.rotation.x = -0.18;
  headPivot.add(noseBridge);

  // Deep hollow soot-black eyes + faint dark crimson pinprick glints inside sockets
  const eyeSocketGeo = trackGeo(new THREE.SphereGeometry(0.028, 10, 8));
  const pinGeo = trackGeo(new THREE.SphereGeometry(0.006, 6, 6));
  [-1, 1].forEach((side) => {
    const eyeVoid = new THREE.Mesh(eyeSocketGeo, hollowEyeMat);
    eyeVoid.scale.set(0.95, 1.28, 0.45);
    eyeVoid.position.set(side * 0.044, 0.072, 0.172);
    eyeVoid.rotation.y = side * 0.18;
    headPivot.add(eyeVoid);

    const pin = new THREE.Mesh(pinGeo, eyePinMat);
    pin.position.set(side * 0.044, 0.072, 0.184);
    headPivot.add(pin);
  });

  // Parted dark mouth slit on the porcelain mask
  const mouthVoid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.062, 0.018, 0.03)), hollowEyeMat);
  mouthVoid.position.set(0, -0.044, 0.174);
  headPivot.add(mouthVoid);

  // Twin Twitching Mandibles Beneath the Porcelain Chin
  const mandibleUpperGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.024, 0.11));
  const mandibleFangGeo = trackGeo(new THREE.ConeGeometry(0.014, 0.095, 5));
  const buildMandible = (side: -1 | 1): THREE.Group => {
    const mPivot = new THREE.Group();
    mPivot.position.set(side * 0.052, -0.075, 0.13);
    headPivot.add(mPivot);

    const base = new THREE.Mesh(mandibleUpperGeo, legChitinMat);
    base.position.set(side * 0.012, -0.006, 0.045);
    base.rotation.y = -side * 0.28;
    mPivot.add(base);

    const fang = new THREE.Mesh(mandibleFangGeo, clawMat);
    fang.rotation.x = Math.PI * 0.48;
    fang.rotation.z = side * 0.52;
    fang.position.set(-side * 0.012, -0.018, 0.105);
    mPivot.add(fang);

    return mPivot;
  };
  const leftMandible = buildMandible(-1);
  const rightMandible = buildMandible(1);

  // Twin Segmented Sensory Antennae Sweeping Ahead of the Face Mask
  const antProxGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.012, 0.24, 6));
  const antDistGeo = trackGeo(new THREE.CylinderGeometry(0.003, 0.008, 0.24, 5));
  const buildAntenna = (side: -1 | 1): THREE.Group => {
    const aPivot = new THREE.Group();
    aPivot.position.set(side * 0.075, 0.09, 0.07);
    headPivot.add(aPivot);

    const prox = new THREE.Mesh(antProxGeo, legChitinMat);
    prox.rotation.x = Math.PI * 0.34;
    prox.rotation.z = -side * 0.56;
    prox.position.set(side * 0.06, 0.065, 0.095);
    aPivot.add(prox);

    const dist = new THREE.Mesh(antDistGeo, clawMat);
    dist.rotation.x = Math.PI * 0.44;
    dist.rotation.z = -side * 0.28;
    dist.position.set(side * 0.135, 0.105, 0.22);
    aPivot.add(dist);

    return aPivot;
  };
  const leftAntenna = buildAntenna(-1);
  const rightAntenna = buildAntenna(1);

  // Rear Venomous Cerci (Tail Pincers on Segment 15)
  const cercusGeo = trackGeo(new THREE.ConeGeometry(0.016, 0.26, 6));
  const leftCercus = new THREE.Mesh(cercusGeo, clawMat);
  leftCercus.rotation.x = -Math.PI * 0.52;
  leftCercus.rotation.z = -0.35;
  leftCercus.position.set(-0.048, 0.01, -0.18);
  segments[CENTIPEDE_SEGMENT_COUNT - 1].group.add(leftCercus);

  const rightCercus = new THREE.Mesh(cercusGeo, clawMat);
  rightCercus.rotation.x = -Math.PI * 0.52;
  rightCercus.rotation.z = 0.35;
  rightCercus.position.set(0.048, 0.01, -0.18);
  segments[CENTIPEDE_SEGMENT_COUNT - 1].group.add(rightCercus);

  // Grounded contact shadow disc beneath anterior segments when on floor
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.15, 2.5));
  shadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  ) as THREE.MeshBasicMaterial;
  const contactShadow = new THREE.Mesh(shadowGeo, contactShadowMat);
  contactShadow.position.set(0, 0.016, 0);
  root.add(contactShadow);

  const trail: CentipedeTrailPoint[] = [];
  for (let i = 0; i < CENTIPEDE_TRAIL_CAPACITY; i++) {
    trail.push({ x: 0, y: 0.12, z: -i * CENTIPEDE_TRAIL_STEP, nx: 0, ny: 1, nz: 0 });
  }

  const rig: HospitalCentipedeRig = {
    root,
    segments,
    headPivot,
    leftMandible,
    rightMandible,
    leftAntenna,
    rightAntenna,
    leftCercus,
    rightCercus,
    contactShadow,
    contactShadowMat,
    trail,
    trailActiveCount: CENTIPEDE_TRAIL_CAPACITY,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  resetCentipedeTrail(rig, 0, 0.12, 0, 0, 1, 0, 0, 0, 1);
  return rig;
}

/**
 * Resets all 16 centipede trail points cleanly behind a surface position + forward tangent
 * so spawning or level restarts never stretch segments across the map.
 */
export function resetCentipedeTrail(
  rig: HospitalCentipedeRig,
  headX: number,
  headY: number,
  headZ: number,
  nx: number,
  ny: number,
  nz: number,
  dirX: number,
  dirY: number,
  dirZ: number
): void {
  const dLen = Math.hypot(dirX, dirY, dirZ) || 1;
  const fx = dirX / dLen;
  const fy = dirY / dLen;
  const fz = dirZ / dLen;

  for (let i = 0; i < CENTIPEDE_TRAIL_CAPACITY; i++) {
    const dist = i * CENTIPEDE_TRAIL_STEP;
    const tp = rig.trail[i];
    tp.x = headX - fx * dist;
    tp.y = Math.max(0.08, headY - fy * dist);
    tp.z = headZ - fz * dist;
    tp.nx = nx;
    tp.ny = ny;
    tp.nz = nz;
  }
  rig.trailActiveCount = CENTIPEDE_TRAIL_CAPACITY;
}

/**
 * Poses the centipede along a vertical wall / ceiling corner (used in Menu Diorama).
 */
export function poseCentipedeWallDraped(
  rig: HospitalCentipedeRig,
  headX: number,
  headY: number,
  headZ: number,
  wallNX: number,
  wallNZ: number
): void {
  // Head sits high on wall looking down, body drapes up onto wall & ceiling behind it
  for (let i = 0; i < CENTIPEDE_TRAIL_CAPACITY; i++) {
    const dist = i * CENTIPEDE_TRAIL_STEP;
    const tp = rig.trail[i];
    if (dist < 1.1) {
      // Lower portion clinging on vertical wall facing downward toward corridor
      tp.x = headX + Math.sin(dist * 2.1) * 0.12;
      tp.y = headY + dist;
      tp.z = headZ;
      tp.nx = wallNX;
      tp.ny = 0.08;
      tp.nz = wallNZ;
    } else {
      // Upper tail portion curving smoothly onto ceiling corner
      const ceilDist = dist - 1.1;
      tp.x = headX + wallNX * ceilDist * 0.92;
      tp.y = headY + 1.1 + Math.min(0.22, ceilDist * 0.2);
      tp.z = headZ - ceilDist * 0.35;
      tp.nx = wallNX * 0.25;
      tp.ny = -0.96;
      tp.nz = wallNZ * 0.1;
    }
  }
  rig.trailActiveCount = CENTIPEDE_TRAIL_CAPACITY;
}

/**
 * Animates The Hospital Centipede across floors, walls, and ceilings:
 * - Updates arc-length trail when head advances
 * - Applies fast sinusoidal lateral wave (Math.sin) across all 16 segments
 * - Moves 32 legs (16 pairs) in alternating metachronal waves
 * - Twists the porcelain human face mask to lookAt the player & chatters mandibles
 */
export function animateHospitalCentipede(
  rig: HospitalCentipedeRig,
  headX: number,
  headY: number,
  headZ: number,
  nx: number,
  ny: number,
  nz: number,
  moveSpeed: number,
  elapsed: number,
  crawlPhase: number,
  state: EntityAlertState,
  playerWorldX: number,
  playerWorldY: number,
  playerWorldZ: number,
  crouchedUnderBed = false,
  isFrozen = false
): void {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.contactShadow.visible = true;

  // 1. Update trail buffer only when head advances enough (prevents body collapse when stationary)
  const t0 = rig.trail[0];
  t0.x = headX;
  t0.y = headY;
  t0.z = headZ;
  t0.nx = nx;
  t0.ny = ny;
  t0.nz = nz;

  const t1 = rig.trail[1];
  const stepDist = Math.hypot(headX - t1.x, headY - t1.y, headZ - t1.z);
  if (stepDist >= CENTIPEDE_TRAIL_STEP) {
    // Shift trailing samples backward cleanly with zero allocations
    for (let k = CENTIPEDE_TRAIL_CAPACITY - 1; k >= 1; k--) {
      const dst = rig.trail[k];
      const src = rig.trail[k - 1];
      dst.x = src.x;
      dst.y = src.y;
      dst.z = src.z;
      dst.nx = src.nx;
      dst.ny = src.ny;
      dst.nz = src.nz;
    }
  }

  const isChasing = state === 'chase';
  const undulateAmp = isFrozen
    ? 0.025
    : crouchedUnderBed
      ? 0.045
      : isChasing
        ? 0.145
        : moveSpeed > 0.2
          ? 0.095
          : 0.035;

  const legLiftAmp = isFrozen
    ? 0.15
    : crouchedUnderBed
      ? 0.28
      : isChasing
        ? 0.68
        : moveSpeed > 0.2
          ? 0.52
          : 0.16;

  // 2. Sample trail by arc-length for each of the 16 articulated segments
  let trailIdx = 0;
  let accumDist = 0;

  for (let i = 0; i < CENTIPEDE_SEGMENT_COUNT; i++) {
    const targetArc = i * CENTIPEDE_SEGMENT_SPACING;

    while (trailIdx < CENTIPEDE_TRAIL_CAPACITY - 2) {
      const a = rig.trail[trailIdx];
      const b = rig.trail[trailIdx + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (accumDist + segLen >= targetArc || segLen < 1e-5) {
        const frac = segLen > 1e-5 ? Math.max(0, Math.min(1, (targetArc - accumDist) / segLen)) : 0;
        _cpPos.set(
          a.x + (b.x - a.x) * frac,
          a.y + (b.y - a.y) * frac,
          a.z + (b.z - a.z) * frac
        );
        _cpUp
          .set(
            a.nx + (b.nx - a.nx) * frac,
            a.ny + (b.ny - a.ny) * frac,
            a.nz + (b.nz - a.nz) * frac
          )
          .normalize();
        break;
      }
      accumDist += segLen;
      trailIdx++;
    }

    if (trailIdx >= CENTIPEDE_TRAIL_CAPACITY - 2) {
      const last = rig.trail[CENTIPEDE_TRAIL_CAPACITY - 1];
      _cpPos.set(last.x, last.y, last.z);
      _cpUp.set(last.nx, last.ny, last.nz).normalize();
    }

    // Compute local tangent vector along the spine (from trailing toward leading point)
    if (i === 0) {
      const nextPt = rig.trail[1];
      _cpFwd.set(headX - nextPt.x, headY - nextPt.y, headZ - nextPt.z);
    } else {
      const segPrev = rig.segments[i - 1].group.position;
      _cpFwd.set(segPrev.x - _cpPos.x, segPrev.y - _cpPos.y, segPrev.z - _cpPos.z);
    }

    // Orthonormalize forward against surface normal up
    const dotUp = _cpFwd.dot(_cpUp);
    _cpFwd.addScaledVector(_cpUp, -dotUp);
    if (_cpFwd.lengthSq() < 1e-5) {
      _cpFwd.set(0, 0, 1);
      _cpFwd.addScaledVector(_cpUp, -_cpFwd.dot(_cpUp));
      if (_cpFwd.lengthSq() < 1e-5) _cpFwd.set(1, 0, 0);
    }
    _cpFwd.normalize();

    _cpRight.crossVectors(_cpUp, _cpFwd).normalize();

    // Fast lateral sinusoidal undulation (Math.sin) increasing smoothly from head to tail
    const wave =
      Math.sin(crawlPhase * 0.92 - i * 0.62) *
      undulateAmp *
      (i === 0 ? 0.14 : 0.25 + (i / (CENTIPEDE_SEGMENT_COUNT - 1)) * 0.75);
    const bodyYawRipple =
      Math.cos(crawlPhase * 0.92 - i * 0.62) * (isChasing ? 0.24 : 0.15) * (i > 0 ? 1 : 0.25);

    _cpPos.addScaledVector(_cpRight, wave);

    const seg = rig.segments[i];
    seg.group.position.copy(_cpPos);

    // Flatten slightly when ambushing beneath hospital beds
    const squashY = crouchedUnderBed ? 0.76 : 1.0;
    seg.carapace.scale.y =
      (i === 0 ? 0.62 * 1.05 : i === CENTIPEDE_SEGMENT_COUNT - 1 ? 0.62 * 0.56 : 0.62 * (0.92 + Math.sin((i / 15) * Math.PI) * 0.24)) *
      squashY;

    // Construct basis with +Z forward, +Y surface normal up, +X right
    _cpBasis.makeBasis(_cpRight, _cpUp, _cpFwd);
    seg.group.quaternion.setFromRotationMatrix(_cpBasis);
    seg.group.rotateY(bodyYawRipple);

    // Alternating metachronal wave across all 32 legs (16 left + 16 right)
    const legFreqPhase = crawlPhase * 1.35 - i * 0.72;
    const leftSwing = Math.sin(legFreqPhase);
    const leftLift = Math.max(0, Math.cos(legFreqPhase));
    const rightSwing = Math.sin(legFreqPhase + Math.PI);
    const rightLift = Math.max(0, Math.cos(legFreqPhase + Math.PI));

    seg.leftLeg.hip.rotation.y = leftSwing * (isChasing ? 0.56 : 0.42);
    seg.leftLeg.hip.rotation.z = -leftLift * legLiftAmp;
    seg.leftLeg.knee.rotation.z = leftLift * legLiftAmp * 0.75;

    seg.rightLeg.hip.rotation.y = -rightSwing * (isChasing ? 0.56 : 0.42);
    seg.rightLeg.hip.rotation.z = rightLift * legLiftAmp;
    seg.rightLeg.knee.rotation.z = -rightLift * legLiftAmp * 0.75;
  }

  // 3. Orient Porcelain Human Face Mask to lookAt the player (especially terrifying from walls/ceiling)
  const headSeg = rig.segments[0].group;
  const distToPlayer = Math.hypot(
    playerWorldX - headX,
    playerWorldY - headY,
    playerWorldZ - headZ
  );

  if (distToPlayer < 26) {
    _cpLook.set(playerWorldX - headX, playerWorldY - headY, playerWorldZ - headZ).normalize();
    _cpInvParentQuat.copy(headSeg.quaternion).invert();
    _cpLook.applyQuaternion(_cpInvParentQuat);

    // Clamp pitch/yaw so neck twists organically up to ~68 degrees toward player
    const localYaw = Math.max(-1.15, Math.min(1.15, Math.atan2(_cpLook.x, _cpLook.z)));
    const localPitch = Math.max(-0.95, Math.min(0.95, -Math.asin(Math.max(-0.95, Math.min(0.95, _cpLook.y)))));
    const uncannyTilt =
      Math.sin(elapsed * 2.4) * 0.16 +
      (isChasing ? Math.sin(elapsed * 26) * 0.08 : 0) +
      (isChasing ? Math.max(0, Math.sin(elapsed * 18.5)) * 0.12 : 0);

    rig.headPivot.rotation.set(localPitch, localYaw, uncannyTilt);
  } else {
    rig.headPivot.rotation.set(-0.1, Math.sin(elapsed * 1.8) * 0.25, Math.sin(elapsed * 2.2) * 0.12);
  }

  const centipedeStartle = isChasing
    ? Math.max(0, Math.sin(elapsed * 21 - 0.35)) * 0.1
    : crouchedUnderBed
      ? Math.max(0, Math.sin(elapsed * 13)) * 0.04
      : 0;
  rig.headPivot.scale.set(1 + centipedeStartle, 1 + centipedeStartle * 1.4, 1 + centipedeStartle);

  // 4. Twitching mandibles beneath chin & sweeping antennae + rear cerci
  const chitterSpeed = isChasing ? 32 : crouchedUnderBed ? 18 : 11;
  const mandTwitch = Math.abs(Math.sin(elapsed * chitterSpeed)) * (isChasing ? 0.48 : 0.28);
  const mandSnapJitter = Math.sin(elapsed * 47) > 0.78 ? 0.22 : 0;
  rig.leftMandible.rotation.y = -(0.12 + mandTwitch + mandSnapJitter);
  rig.rightMandible.rotation.y = 0.12 + mandTwitch + mandSnapJitter;
  rig.leftMandible.rotation.x = Math.sin(elapsed * chitterSpeed * 0.7) * 0.14;
  rig.rightMandible.rotation.x = Math.cos(elapsed * chitterSpeed * 0.7) * 0.14;

  rig.leftAntenna.rotation.x = Math.sin(elapsed * 7.2) * 0.24;
  rig.leftAntenna.rotation.y = Math.cos(elapsed * 5.8) * 0.26;
  rig.rightAntenna.rotation.x = Math.cos(elapsed * 7.6) * 0.24;
  rig.rightAntenna.rotation.y = -Math.sin(elapsed * 6.1) * 0.26;

  rig.leftCercus.rotation.z = -0.35 - Math.sin(crawlPhase * 0.9) * 0.22;
  rig.rightCercus.rotation.z = 0.35 + Math.sin(crawlPhase * 0.9) * 0.22;

  // 5. Update floor contact shadow beneath head/mid-body (dims when clinging high on walls/ceiling)
  const bodyCenter = rig.segments[4].group.position;
  const heightAboveFloor = Math.max(0, bodyCenter.y);
  rig.contactShadow.position.set(bodyCenter.x, 0.015, bodyCenter.z);
  rig.contactShadow.rotation.y = Math.atan2(
    rig.segments[0].group.position.x - bodyCenter.x,
    rig.segments[0].group.position.z - bodyCenter.z
  );
  rig.contactShadowMat.opacity =
    ny > 0.6 && !crouchedUnderBed ? Math.max(0.15, 0.66 - heightAboveFloor * 0.22) : Math.max(0.08, 0.35 - heightAboveFloor * 0.08);
}

/**
 * Animates The Hospital Centipede swarming directly over the camera lens on jumpscare contact:
 * - Stage 2+ (after 0.4s silence): porcelain face snaps into center lens while mandibles bite,
 *   and all 16 segments + 32 twitching legs coil across the edges of the frustum.
 */
export function animateCentipedeJumpscareSwarm(
  rig: HospitalCentipedeRig,
  camera: THREE.PerspectiveCamera,
  elapsed: number,
  progress: number
): void {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.contactShadow.visible = false;

  _cpCamFwd.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  _cpCamUp.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();
  _cpCamRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();

  // Lunges violently right up against lens
  const swarmZoom = THREE.MathUtils.lerp(0.56, 0.27, Math.min(1, progress * 1.45));

  for (let i = 0; i < CENTIPEDE_SEGMENT_COUNT; i++) {
    const seg = rig.segments[i];
    if (i === 0) {
      // Cracked porcelain face slammed directly over camera lens with frantic jitter
      const jx = Math.sin(elapsed * 62) * 0.022;
      const jy = Math.cos(elapsed * 54) * 0.02;
      _cpPos
        .copy(camera.position)
        .addScaledVector(_cpCamFwd, swarmZoom)
        .addScaledVector(_cpCamRight, jx)
        .addScaledVector(_cpCamUp, jy - 0.03);
      seg.group.position.copy(_cpPos);

      // Face camera directly (+Z looks toward camera)
      _cpRight.copy(_cpCamRight).negate();
      _cpUp.copy(_cpCamUp);
      _cpFwd.copy(_cpCamFwd).negate();
      _cpBasis.makeBasis(_cpRight, _cpUp, _cpFwd);
      seg.group.quaternion.setFromRotationMatrix(_cpBasis);
      seg.carapace.scale.set(1.22 * 1.05, 0.62 * 1.05, 1.08);
    } else {
      // Coil segments around the lens border so chitin & twitching legs swarm over every edge
      const angle = i * 0.62 + elapsed * 3.8;
      const ringRadius = 0.24 + (i / CENTIPEDE_SEGMENT_COUNT) * 0.22;
      const depthOffset = swarmZoom + 0.06 + (i % 4) * 0.05;

      _cpPos
        .copy(camera.position)
        .addScaledVector(_cpCamFwd, depthOffset)
        .addScaledVector(_cpCamRight, Math.cos(angle) * ringRadius * 1.25)
        .addScaledVector(_cpCamUp, Math.sin(angle) * ringRadius * 0.85);
      seg.group.position.copy(_cpPos);

      _cpQuat.setFromAxisAngle(_cpCamFwd, angle + Math.PI * 0.5);
      seg.group.quaternion.copy(camera.quaternion).multiply(_cpQuat);
      seg.group.rotateX(Math.PI * 0.35);
    }

    // Frenzied scuttling leg spasms across the lens
    const frenzy = elapsed * 46 - i * 0.85;
    seg.leftLeg.hip.rotation.y = Math.sin(frenzy) * 0.85;
    seg.leftLeg.hip.rotation.z = -0.35 - Math.abs(Math.cos(frenzy)) * 0.72;
    seg.leftLeg.knee.rotation.z = Math.abs(Math.sin(frenzy)) * 0.85;

    seg.rightLeg.hip.rotation.y = -Math.sin(frenzy + Math.PI) * 0.85;
    seg.rightLeg.hip.rotation.z = 0.35 + Math.abs(Math.cos(frenzy + Math.PI)) * 0.72;
    seg.rightLeg.knee.rotation.z = -Math.abs(Math.sin(frenzy + Math.PI)) * 0.85;
  }

  rig.headPivot.rotation.set(
    Math.sin(elapsed * 34) * 0.14,
    Math.cos(elapsed * 29) * 0.16,
    Math.sin(elapsed * 41) * 0.22
  );
  const bite = Math.abs(Math.sin(elapsed * 38)) * 0.68;
  rig.leftMandible.rotation.y = -bite;
  rig.rightMandible.rotation.y = bite;
  rig.leftAntenna.rotation.x = Math.sin(elapsed * 28) * 0.45;
  rig.rightAntenna.rotation.x = Math.cos(elapsed * 28) * 0.45;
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

function createNightmareEyeTexture(isCataract: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.5;

  // Jaundiced dirty corpse sclera fading to clotted blood-crimson at outer corners
  const scleraGrad = ctx.createRadialGradient(cx, cy, r * 0.18, cx, cy, r);
  scleraGrad.addColorStop(0, isCataract ? '#9a9a90' : '#ccc3ad');
  scleraGrad.addColorStop(0.55, isCataract ? '#857d72' : '#b29b8a');
  scleraGrad.addColorStop(0.84, '#560b0f');
  scleraGrad.addColorStop(1, '#220204');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle branching burst eye capillaries creeping inward from corners
  let seed = isCataract ? 5171 : 8821;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 34; i++) {
    const ang = rand() * Math.PI * 2;
    let px = cx + Math.cos(ang) * r * 0.96;
    let py = cy + Math.sin(ang) * r * 0.96;
    ctx.strokeStyle = `rgba(128, 12, 18, ${0.35 + rand() * 0.42})`;
    ctx.lineWidth = 0.9 + rand() * 1.3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let s = 0; s < 5; s++) {
      const inward = Math.atan2(cy - py, cx - px) + (rand() - 0.5) * 1.15;
      px += Math.cos(inward) * (8 + rand() * 12);
      py += Math.sin(inward) * (8 + rand() * 12);
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Dark limbal ring + ghostly cold pale iris framing a TINY constricted pinprick pupil
  const irisR = r * 0.235;
  ctx.fillStyle = '#0c0304';
  ctx.beginPath();
  ctx.arc(cx, cy, irisR + 2.5, 0, Math.PI * 2);
  ctx.fill();

  const irisGrad = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, irisR);
  if (isCataract) {
    irisGrad.addColorStop(0, '#9ba098');
    irisGrad.addColorStop(0.65, '#868b84');
    irisGrad.addColorStop(1, '#4b4e4a');
  } else {
    irisGrad.addColorStop(0, '#9e1916');
    irisGrad.addColorStop(0.28, '#95acb0');
    irisGrad.addColorStop(0.88, '#667b80');
    irisGrad.addColorStop(1, '#1d2224');
  }
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Tiny constricted predator pinprick pupil
  ctx.fillStyle = isCataract ? '#2a2c29' : '#030001';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.068, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPlanarEyeballGeo(radius: number, wSeg = 14, hSeg = 10): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, wSeg, hSeg);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const inv2R = 1 / (radius * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (z >= -radius * 0.1) {
      uv.setXY(i, 0.5 + x * inv2R, 0.5 + y * inv2R);
    } else {
      uv.setXY(i, 0.02, 0.02);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function sharkSmoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Sculpted emaciated drowned-corpse skull (+Z forward, +Y up):
 * Sunken temples, furious furrowed brow overhang, deep orbital caves,
 * sharp gaunt cheekbones, hollowed cheeks, skeletal nasal bridge, and receded upper jaw.
 */
function buildSculptedNightmareSkullGeo(wSeg = 26, hSeg = 20): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.32, wSeg, hSeg);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.86;
    let y = pos.getY(i) * 1.15;
    let z = pos.getZ(i) * 1.05;

    if (z > -0.02) {
      const nz = sharkSmoothstep(-0.02, 0.26, z);

      // Sunken temples
      const templeW =
        Math.exp(-Math.pow((y - 0.12) / 0.075, 2)) * sharkSmoothstep(0.08, 0.2, Math.abs(x));
      x *= 1 - 0.18 * templeW * nz;
      y -= 0.0 * templeW;
      z -= 0.04 * templeW * nz;

      // Furious overhanging brow ridge + central V-furrow
      const browBand =
        Math.exp(-Math.pow((y - 0.165) / 0.042, 2)) * sharkSmoothstep(0.24, 0.04, Math.abs(x));
      const furrow = -0.036 * Math.exp(-Math.pow(x / 0.036, 2));
      z += (0.074 + furrow) * browBand * nz;
      y -= 0.026 * browBand * nz;

      // Deep sunken orbital caves
      for (const sx of [-1, 1]) {
        const dx = (x - sx * 0.098) / 0.056;
        const dy = (y - 0.086) / 0.045;
        const r2 = dx * dx + dy * dy;
        if (r2 < 2.2) {
          const depth = Math.exp(-r2 * 1.55);
          z -= 0.115 * depth * nz;
        }
      }

      // High gaunt zygomatic cheekbones
      for (const sx of [-1, 1]) {
        const dx = (x - sx * 0.142) / 0.07;
        const dy = (y - 0.008) / 0.042;
        const r2 = dx * dx + dy * dy;
        const chk = Math.exp(-r2 * 1.6) * nz;
        z += 0.044 * chk;
        x += sx * 0.02 * chk;
      }

      // Hollowed corpse cheeks below cheekbones
      for (const sx of [-1, 1]) {
        const dx = (x - sx * 0.148) / 0.075;
        const dy = (y + 0.075) / 0.07;
        const r2 = dx * dx + dy * dy;
        const hol = Math.exp(-r2 * 1.4) * nz;
        x -= sx * 0.052 * hol;
        z -= 0.028 * hol;
      }

      // Skeletal human nasal bridge + concave nasal hollow
      const rBridge = Math.pow(x / 0.028, 2) + Math.pow((y - 0.058) / 0.044, 2);
      z += 0.048 * Math.exp(-rBridge * 1.4) * nz;
      const rNarc = Math.pow(x / 0.03, 2) + Math.pow((y - 0.012) / 0.022, 2);
      z -= 0.035 * Math.exp(-rNarc * 1.8) * nz;

      // Receded upper mouth arch (exposes upper teeth & dark recessed gums, no clown lips)
      if (y < -0.015) {
        const mouthOpen =
          sharkSmoothstep(-0.015, -0.13, y) * sharkSmoothstep(0.21, 0.02, Math.abs(x));
        z -= 0.17 * mouthOpen * nz;
        y += 0.055 * mouthOpen * nz;
      }
    }

    if (z < -0.08) {
      const neckBlend = sharkSmoothstep(-0.08, -0.32, z);
      x *= 1 + 0.12 * neckBlend;
      z -= 0.05 * neckBlend;
    }

    pos.setXYZ(i, x, y + 0.04, z + 0.03);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved serrated Great White blade or needle fang with blood-stained root vertex colors.
 */
function buildCurvedRazorToothGeo(
  height: number,
  width: number,
  thickness: number,
  curveBack: number
): THREE.BufferGeometry {
  const nSeg = 4;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];

  for (let s = 0; s < nSeg; s++) {
    const t = s / (nSeg - 1);
    const w = width * (1 - Math.pow(t, 0.82));
    const th = thickness * (1 - Math.pow(t, 0.88));
    const zOff = -curveBack * Math.pow(t, 1.65);
    const y = t * height;

    // Color transition: dark clotted blood root -> stained ivory tip
    const r = THREE.MathUtils.lerp(0.22, 0.9, Math.min(1, t * 1.55));
    const g = THREE.MathUtils.lerp(0.02, 0.84, Math.min(1, Math.max(0, (t - 0.12) * 1.45)));
    const b = THREE.MathUtils.lerp(0.025, 0.72, Math.min(1, Math.max(0, (t - 0.16) * 1.4)));

    if (s === nSeg - 1) {
      positions.push(0, y, zOff);
      colors.push(r, g, b);
      uvs.push(0.5, 1);
    } else {
      const pts = [
        [0, y, zOff + th * 0.65],
        [w * 0.5, y, zOff],
        [0, y, zOff - th * 0.45],
        [-w * 0.5, y, zOff],
      ];
      for (let k = 0; k < 4; k++) {
        positions.push(pts[k][0], pts[k][1], pts[k][2]);
        colors.push(r, g, b);
        uvs.push(k / 4, t);
      }
    }
  }

  for (let s = 0; s < nSeg - 2; s++) {
    const r0 = s * 4;
    const r1 = (s + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const nk = (k + 1) % 4;
      indices.push(r0 + k, r0 + nk, r1 + nk, r0 + k, r1 + nk, r1 + k);
    }
  }
  const lastRing = (nSeg - 2) * 4;
  const tipIdx = (nSeg - 1) * 4;
  for (let k = 0; k < 4; k++) {
    const nk = (k + 1) % 4;
    indices.push(lastRing + k, lastRing + nk, tipIdx);
  }
  // Base cap
  indices.push(0, 3, 2, 0, 2, 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Hydrodynamic Great White Shark torso with dorsal spinal ridge & lateral caudal keel.
 */
function buildSculptedSharkTorsoGeo(wSeg = 20, hSeg = 14): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.52, wSeg, hSeg);
  geo.scale(0.95, 1.04, 2.35);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    // Sharp muscular dorsal spine ridge
    if (y > 0.15) {
      const topW = Math.pow((y - 0.15) / 0.39, 3) * (1 - Math.min(1, Math.abs(x) / 0.24));
      y += 0.045 * Math.max(0, topW);
    }
    // Muscular lateral caudal keel tapering toward tail (-Z)
    if (z < -0.35) {
      const tailT = Math.min(1, (-0.35 - z) / 0.85);
      x *= 1 - tailT * 0.22;
      if (Math.abs(y) < 0.14) {
        x += Math.sign(x) * 0.036 * tailT;
      }
    }
    pos.setXYZ(i, x, y + 0.48, z + 0.08);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildSculptedMandibleGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.21, 14, 10);
  geo.scale(0.92, 0.42, 1.24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Gaunt pointed corpse chin jutting forward & down at front (+Z)
    if (z > 0.05) {
      const front = Math.min(1, (z - 0.05) / 0.2);
      const center = Math.exp(-Math.pow(x / 0.09, 2));
      y -= 0.035 * front * center;
      z += 0.032 * front * center;
    }
    // Carve inner mouth floor trough
    if (y > 0.01 && Math.abs(x) < 0.13 && z > -0.1 && z < 0.18) {
      y -= 0.055 * (1 - Math.abs(x) / 0.13);
    }
    x *= 0.96;
    pos.setXYZ(i, x, y - 0.08, z + 0.17);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Monster 3: "The Crimson Human-Headed Great White Shark" (~3.8m muscular Great White torso
 * in slick coagulated-blood crimson skin with protruding vertebral ridge, deep gaping gill gashes,
 * battle-notched fins, and a grafted drowned-corpse human head with sunken pinprick eyes,
 * collapsed skeletal nostrils, torn cheek tendons, and staggered rows of blood-stained razor teeth).
 */
export function createCrimsonShark(textures: ProceduralTextureSet): CrimsonSharkRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const localTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ensureAoUv1(g);
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    localTextures.push(t);
    return t;
  };

  const sharkBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.sharkSkinMap,
      normalMap: textures.sharkSkinNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: textures.sharkSkinRoughness,
      roughness: 0.85,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      sheen: 0.55,
      sheenRoughness: 0.28,
      sheenColor: new THREE.Color(0x991b1b),
    })
  );

  const humanHeadMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.sharkFaceMap,
      normalMap: textures.sharkFaceNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.44,
      metalness: 0.03,
      clearcoat: 0.32,
      clearcoatRoughness: 0.16,
      sheen: 0.3,
      sheenColor: new THREE.Color(0x7f1d1d),
    })
  );

  const socketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x050102,
      roughness: 0.72,
      metalness: 0.02,
    })
  );

  const leftEyeTex = trackTex(createNightmareEyeTexture(false));
  const rightEyeTex = trackTex(createNightmareEyeTexture(true));

  const leftEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: leftEyeTex,
      emissiveMap: leftEyeTex,
      emissive: new THREE.Color(0x4a1616),
      emissiveIntensity: 0.28,
      roughness: 0.04,
      metalness: 0.05,
    })
  );

  const rightEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rightEyeTex,
      emissiveMap: rightEyeTex,
      emissive: new THREE.Color(0x3a322d),
      emissiveIntensity: 0.2,
      roughness: 0.24,
      metalness: 0.02,
    })
  );

  const pupilMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd7f7ff,
    })
  ) as THREE.MeshBasicMaterial;

  const mouthInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a0204,
      roughness: 0.12,
      metalness: 0.06,
    })
  );

  const wetMeatMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b0408,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );

  const toothMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.2,
      metalness: 0.08,
    })
  );

  const stapleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a3230,
      roughness: 0.36,
      metalness: 0.88,
    })
  );

  // 1. Sculpted Muscular Great White Torso (~3.8m total length along Z)
  const torsoMain = new THREE.Mesh(trackGeo(buildSculptedSharkTorsoGeo(20, 14)), sharkBodyMat);
  torsoMain.castShadow = true;
  torsoMain.receiveShadow = true;
  bodyPivot.add(torsoMain);

  // Protruding Dorsal Vertebral Spine Bumps along back
  const vertGeo = trackGeo(new THREE.SphereGeometry(0.045, 7, 6));
  for (let v = 0; v < 5; v++) {
    const bump = new THREE.Mesh(vertGeo, v % 2 === 0 ? wetMeatMat : sharkBodyMat);
    const t = v / 4;
    bump.scale.set(0.55, 1.05 - t * 0.2, 1.45);
    bump.position.set(0, 0.96 - t * 0.12, 0.72 - t * 1.15);
    bodyPivot.add(bump);
  }

  // Muscular Neck Collar seamlessly bridging Great White torso to human head
  const neckCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.45, 0.64, 16)),
    sharkBodyMat
  );
  neckCollar.rotation.x = Math.PI / 2 - 0.16;
  neckCollar.position.set(0, 0.56, 1.02);
  neckCollar.castShadow = true;
  bodyPivot.add(neckCollar);

  // 5 Deep Gaping Tapered Gill Gashes etched along both flanks
  const gillGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 6));
  gillGeo.scale(0.14, 1.0, 0.11);
  [-1, 1].forEach((side) => {
    for (let g = 0; g < 5; g++) {
      const gill = new THREE.Mesh(gillGeo, socketMat);
      gill.position.set(side * (0.455 - g * 0.008), 0.49, 0.80 - g * 0.105);
      gill.rotation.y = side * 0.16;
      gill.rotation.x = 0.14;
      bodyPivot.add(gill);
    }
  });

  // Tall Battle-Notched Ragged Dorsal Fin
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.lineTo(0.3, 0.76);
  dorsalShape.lineTo(0.42, 0.6);
  dorsalShape.lineTo(0.33, 0.46); // deep predator bite notch
  dorsalShape.lineTo(0.45, 0.36);
  dorsalShape.lineTo(0.36, 0.22); // second ragged tear
  dorsalShape.lineTo(0.48, 0.14);
  dorsalShape.lineTo(0.5, 0);
  dorsalShape.closePath();
  const dorsalGeo = trackGeo(
    new THREE.ExtrudeGeometry(dorsalShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    })
  );
  dorsalGeo.rotateY(Math.PI / 2);
  dorsalGeo.translate(-0.026, 0, -0.25);

  const dorsalFin = new THREE.Mesh(dorsalGeo, sharkBodyMat);
  dorsalFin.position.set(0, 0.91, 0.04);
  dorsalFin.castShadow = true;
  bodyPivot.add(dorsalFin);

  // Swept Battle-Notched Pectoral Fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.lineTo(0.78, -0.18);
  pecShape.lineTo(0.54, -0.31);
  pecShape.lineTo(0.46, -0.24);
  pecShape.lineTo(0.38, -0.35);
  pecShape.lineTo(0, -0.15);
  pecShape.closePath();
  const pecGeo = trackGeo(
    new THREE.ExtrudeGeometry(pecShape, {
      depth: 0.038,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.01,
      bevelThickness: 0.01,
    })
  );

  [-1, 1].forEach((side) => {
    const pec = new THREE.Mesh(pecGeo, sharkBodyMat);
    pec.position.set(side * 0.42, 0.32, 0.45);
    pec.rotation.order = 'YXZ';
    pec.rotation.y = side === 1 ? -0.45 : Math.PI + 0.45;
    pec.rotation.z = side * -0.22;
    pec.rotation.x = Math.PI / 2 - 0.25;
    pec.castShadow = true;
    bodyPivot.add(pec);
  });

  // 2. Articulated Muscular Tail + Asymmetric Heterocercal Caudal Fin
  const tailMid = new THREE.Group();
  tailMid.position.set(0, 0.48, -0.95);
  bodyPivot.add(tailMid);

  const tailMidMesh = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.35, 1.08, 12)),
    sharkBodyMat
  );
  tailMidMesh.rotation.x = -Math.PI / 2;
  tailMidMesh.position.set(0, 0, -0.44);
  tailMidMesh.scale.set(0.8, 1.0, 1.1);
  tailMidMesh.castShadow = true;
  tailMid.add(tailMidMesh);

  const tailEnd = new THREE.Group();
  tailEnd.position.set(0, 0, -0.92);
  tailMid.add(tailEnd);

  const caudalShape = new THREE.Shape();
  caudalShape.moveTo(0, 0);
  caudalShape.lineTo(0.42, 0.72);
  caudalShape.lineTo(0.28, 0.22);
  caudalShape.lineTo(0.2, 0.06);
  caudalShape.lineTo(0.34, -0.5);
  caudalShape.lineTo(0, -0.05);
  caudalShape.closePath();
  const caudalGeo = trackGeo(
    new THREE.ExtrudeGeometry(caudalShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.01,
      bevelThickness: 0.01,
    })
  );
  caudalGeo.rotateY(Math.PI / 2);
  caudalGeo.translate(-0.022, 0, 0);
  const caudalFin = new THREE.Mesh(caudalGeo, sharkBodyMat);
  caudalFin.castShadow = true;
  tailEnd.add(caudalFin);

  // 3. Sculpted Drowned-Corpse Human Head violently grafted onto Shark Neck
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.64, 1.24);
  bodyPivot.add(headGroup);

  const skull = new THREE.Mesh(trackGeo(buildSculptedNightmareSkullGeo(26, 20)), humanHeadMat);
  skull.castShadow = true;
  headGroup.add(skull);

  // Collapsed Skeletal Dark Twin Nostrils
  const nostrilGeo = trackGeo(new THREE.SphereGeometry(0.016, 7, 6));
  nostrilGeo.scale(0.55, 1.55, 1.15);
  [-1, 1].forEach((side) => {
    const nostril = new THREE.Mesh(nostrilGeo, socketMat);
    nostril.position.set(side * 0.016, 0.058, 0.348);
    nostril.rotation.z = side * -0.22;
    headGroup.add(nostril);
  });

  // Deep Dark Orbital Backings + Bruised Eyelid Folds + Asymmetrical Pinprick / Cataract Eyes
  const socketBackGeo = trackGeo(new THREE.SphereGeometry(0.054, 10, 8));
  socketBackGeo.scale(1.05, 0.86, 0.45);
  const eyelidGeo = trackGeo(new THREE.TorusGeometry(0.046, 0.01, 6, 12, Math.PI * 1.08));
  const eyeballGeo = trackGeo(createPlanarEyeballGeo(0.042, 14, 10));
  const glintGeo = trackGeo(new THREE.SphereGeometry(0.0055, 6, 6));

  [-1, 1].forEach((side) => {
    const socket = new THREE.Mesh(socketBackGeo, socketMat);
    socket.position.set(side * 0.102, 0.128, 0.258);
    headGroup.add(socket);

    const upperLid = new THREE.Mesh(eyelidGeo, humanHeadMat);
    upperLid.position.set(side * 0.102, 0.132, 0.278);
    upperLid.rotation.z = -Math.PI * 0.04;
    headGroup.add(upperLid);

    const lowerLid = new THREE.Mesh(eyelidGeo, wetMeatMat);
    lowerLid.position.set(side * 0.102, 0.124, 0.276);
    lowerLid.rotation.z = Math.PI - Math.PI * 0.04;
    headGroup.add(lowerLid);

    const eye = new THREE.Mesh(eyeballGeo, side === -1 ? leftEyeMat : rightEyeMat);
    eye.position.set(side * 0.102, 0.128, 0.274);
    if (side === 1) {
      // Right eye wall-eyed milky cataract drift
      eye.rotation.set(0.09, -0.18, 0);
    }
    headGroup.add(eye);

    const glint = new THREE.Mesh(glintGeo, pupilMaterial);
    glint.position.set(side * 0.102 + (side === 1 ? -0.006 : 0.002), 0.13, 0.314);
    headGroup.add(glint);
  });

  // Abyssal Black Gullet & Recessed Bloody Upper Gum Horseshoe
  const maw = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.08, 0.42, 12)),
    socketMat
  );
  maw.rotation.x = Math.PI / 2 + 0.24;
  maw.position.set(0, -0.045, 0.15);
  headGroup.add(maw);

  const upperGumGeo = trackGeo(new THREE.TorusGeometry(0.145, 0.018, 6, 16, Math.PI));
  upperGumGeo.rotateX(Math.PI / 2);
  const upperGums = new THREE.Mesh(upperGumGeo, wetMeatMat);
  upperGums.position.set(0, -0.004, 0.175);
  headGroup.add(upperGums);

  // Staggered Jagged Upper Jaw Teeth (Great White serrated blades + inner crooked needle fangs)
  const bladeToothGeo = trackGeo(buildCurvedRazorToothGeo(0.086, 0.036, 0.013, 0.016));
  const fangToothGeo = trackGeo(buildCurvedRazorToothGeo(0.094, 0.018, 0.015, 0.025));

  for (let i = 0; i < 11; i++) {
    if (i === 2 || i === 8) continue; // feral chipped tooth gaps
    const ta = (i / 10) * 2 - 1;
    const ang = ta * 1.24;
    const tooth = new THREE.Mesh(bladeToothGeo, toothMat);
    tooth.position.set(Math.sin(ang) * 0.148, -0.006, 0.175 + Math.cos(ang) * 0.165);
    tooth.rotation.set(Math.PI + 0.12 + (i % 2) * 0.08, 0, -ang * 0.35);
    const sc = (1.1 - Math.abs(ta) * 0.28) * (i % 2 === 0 ? 1.08 : 0.88);
    tooth.scale.set(sc, sc, sc);
    headGroup.add(tooth);
  }
  for (let i = 0; i < 8; i++) {
    const ta = (i / 7) * 2 - 1;
    const ang = ta * 1.15;
    const fang = new THREE.Mesh(fangToothGeo, toothMat);
    fang.position.set(Math.sin(ang) * 0.124, 0.008, 0.165 + Math.cos(ang) * 0.142);
    fang.rotation.set(Math.PI + 0.36, 0, -ang * 0.45);
    fang.scale.setScalar(0.95);
    headGroup.add(fang);
  }

  // Pharyngeal Throat Fangs lurking deep inside the abyssal gullet
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const tfang = new THREE.Mesh(fangToothGeo, toothMat);
    tfang.position.set(Math.cos(ang) * 0.085, -0.045 + Math.sin(ang) * 0.072, 0.11);
    tfang.rotation.set(Math.PI * 0.45, 0, ang + Math.PI / 2);
    tfang.scale.setScalar(0.76);
    headGroup.add(tfang);
  }

  // Torn Crimson Cheek Tendons bridging upper maxilla to lower jaw
  const tendonGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.007, 0.24, 6));
  [-1, 1].forEach((side) => {
    for (let k = 0; k < 2; k++) {
      const tendon = new THREE.Mesh(tendonGeo, wetMeatMat);
      tendon.position.set(side * (0.145 + k * 0.012), -0.085, 0.175 - k * 0.028);
      tendon.rotation.set(-0.22, 0, side * 0.14);
      headGroup.add(tendon);
    }
  });

  // Unhinged Hinged Lower Jaw (Screaming Mandible)
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.055, 0.08);
  headGroup.add(jawPivot);

  const lowerJaw = new THREE.Mesh(trackGeo(buildSculptedMandibleGeo()), humanHeadMat);
  lowerJaw.castShadow = true;
  jawPivot.add(lowerJaw);

  const lowerGumGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.016, 6, 16, Math.PI));
  lowerGumGeo.rotateX(Math.PI / 2);
  const lowerGums = new THREE.Mesh(lowerGumGeo, wetMeatMat);
  lowerGums.position.set(0, -0.022, 0.14);
  jawPivot.add(lowerGums);

  // Staggered Lower Jaw Razor Fangs
  for (let i = 0; i < 11; i++) {
    if (i === 5) continue;
    const ta = (i / 10) * 2 - 1;
    const ang = ta * 1.2;
    const lTooth = new THREE.Mesh(i % 2 === 0 ? fangToothGeo : bladeToothGeo, toothMat);
    lTooth.position.set(Math.sin(ang) * 0.142, -0.015, 0.14 + Math.cos(ang) * 0.185);
    lTooth.rotation.set(-0.14 + (i % 3) * 0.09, 0, -ang * 0.3);
    const sc = (1.06 - Math.abs(ta) * 0.24) * (i % 2 === 0 ? 1.06 : 0.86);
    lTooth.scale.set(sc, sc, sc);
    jawPivot.add(lTooth);
  }

  // Lolling Dark Necrotic Tongue + Viscous Bloody Saliva Strands
  const tongueGeo = trackGeo(new THREE.SphereGeometry(0.044, 9, 7));
  tongueGeo.scale(0.85, 0.35, 1.85);
  const tongue = new THREE.Mesh(tongueGeo, mouthInnerMat);
  tongue.position.set(0.01, -0.018, 0.17);
  tongue.rotation.set(0.24, 0.08, 0);
  jawPivot.add(tongue);

  const salivaGeo = trackGeo(new THREE.CylinderGeometry(0.0035, 0.0018, 0.22, 5));
  for (let s = 0; s < 5; s++) {
    const strand = new THREE.Mesh(salivaGeo, wetMeatMat);
    strand.position.set((s - 2) * 0.048, -0.1, 0.26 - Math.abs(s - 2) * 0.015);
    strand.rotation.z = (s - 2) * 0.06;
    headGroup.add(strand);
  }

  // Surgical Graft Collar: Peeled pale skin flaps + rusted metallic staples stitching head to shark neck
  const flapGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.014, 0.14));
  const stapleGeo = trackGeo(new THREE.BoxGeometry(0.011, 0.011, 0.05));
  for (let f = 0; f < 12; f++) {
    const ang = (f / 12) * Math.PI * 2;
    const flap = new THREE.Mesh(flapGeo, humanHeadMat);
    flap.position.set(Math.sin(ang) * 0.24, 0.03 + Math.cos(ang) * 0.26, -0.12);
    flap.rotation.set(0.28, 0, -ang);
    headGroup.add(flap);

    const staple = new THREE.Mesh(stapleGeo, stapleMat);
    staple.position.set(Math.sin(ang) * 0.255, 0.03 + Math.cos(ang) * 0.275, -0.105);
    staple.rotation.set(0.2 + (f % 2) * 0.25, 0, -ang);
    headGroup.add(staple);
  }

  // 4. Expanding Crimson Floor-Water Ripple Rings (anchored to root at y = 0.016)
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.55, 0.72, 28));
  rippleGeo.rotateX(-Math.PI / 2);

  const rippleMatA = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7f1d1d,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  ) as THREE.MeshBasicMaterial;

  const rippleMatB = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x450a0a,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  ) as THREE.MeshBasicMaterial;

  const rippleRingA = new THREE.Mesh(rippleGeo, rippleMatA);
  rippleRingA.position.set(0, 0.016, 0.45);
  root.add(rippleRingA);

  const rippleRingB = new THREE.Mesh(rippleGeo, rippleMatB);
  rippleRingB.position.set(0, 0.018, 0.45);
  root.add(rippleRingB);

  // Grounded contact shadow beneath Shark torso (scales softly with submerge state)
  const sharkShadowGeo = trackGeo(new THREE.PlaneGeometry(1.75, 3.6));
  sharkShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  ) as THREE.MeshBasicMaterial;
  const sharkShadow = new THREE.Mesh(sharkShadowGeo, contactShadowMat);
  sharkShadow.position.set(0, 0.014, 0.1);
  root.add(sharkShadow);

  return {
    root,
    bodyPivot,
    headGroup,
    jawPivot,
    tailMid,
    tailEnd,
    dorsalFin,
    rippleRingA,
    rippleRingB,
    rippleMatA,
    rippleMatB,
    contactShadowMat,
    pupilMaterial,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      localTextures.forEach((t) => t.dispose());
    },
  };
}

/**
 * Animates The Crimson Human-Headed Great White Shark:
 * - submergeAmount: 1.0 = half-submerged dorsal fin + eyes stalking through the linoleum floor;
 *   0.0 = breached into mid-air during violent lunge or jumpscare with startle neck-spasms & unhinged jaw snap.
 */
export function animateCrimsonShark(
  rig: CrimsonSharkRig,
  elapsed: number,
  speed: number,
  submergeAmount: number,
  pitchAngle: number,
  isBreaching: boolean,
  playerWorldX: number,
  playerWorldY: number,
  playerWorldZ: number
): number {
  const swimFreq = isBreaching ? 16.5 : 4.2 + speed * 1.4;
  const phase = elapsed * swimFreq;

  // Vertical submerge / breach body offset
  const baseBodyY = THREE.MathUtils.lerp(0.68, -0.62, Math.max(0, Math.min(1, submergeAmount)));
  const heave = isBreaching ? Math.sin(phase * 0.68) * 0.14 : Math.sin(phase * 0.5) * 0.025;
  rig.bodyPivot.position.y = baseBodyY + heave;
  rig.bodyPivot.rotation.x = pitchAngle;
  rig.bodyPivot.rotation.z = isBreaching ? Math.sin(phase) * 0.16 : Math.sin(phase * 0.5) * 0.04;

  // Powerful Great White tail sweep
  const tailAmp = isBreaching ? 0.42 : 0.22;
  rig.tailMid.rotation.y = Math.sin(phase) * tailAmp;
  rig.tailEnd.rotation.y = Math.sin(phase - 0.85) * (tailAmp * 1.38);

  // Unblinking human head locks onto player + violent startle spasm & unhinged jaw snap when breaching
  rig.headGroup.lookAt(playerWorldX, playerWorldY, playerWorldZ);
  if (isBreaching) {
    const neckSpasm = Math.sin(elapsed * 37) * Math.cos(elapsed * 19);
    rig.headGroup.rotateZ(neckSpasm * 0.22);
    rig.headGroup.rotateX(Math.sin(elapsed * 29) * 0.09);
  } else {
    rig.headGroup.rotateZ(Math.sin(elapsed * 1.6) * 0.08);
  }

  const sharkStartle = isBreaching ? Math.max(0, Math.sin(elapsed * 26)) : 0;
  rig.headGroup.scale.set(
    1 + sharkStartle * 0.1,
    1 + sharkStartle * 0.15,
    1 + sharkStartle * 0.12
  );
  rig.pupilMaterial.color.setHex(isBreaching ? 0xff2038 : 0xd7f7ff);
  const jawTarget = isBreaching
    ? 0.82 + Math.abs(Math.sin(elapsed * 24)) * 0.34
    : 0.26 + Math.sin(elapsed * 2.8) * 0.06;
  rig.jawPivot.rotation.x += (jawTarget - rig.jawPivot.rotation.x) * 0.28;

  // Animated floor water ripples while submerged / emerging
  const rippleVisibility = Math.max(0.18, submergeAmount);
  const r1 = (elapsed * 0.95) % 1;
  const r2 = (elapsed * 0.95 + 0.5) % 1;
  const s1 = 0.65 + r1 * 1.65;
  const s2 = 0.65 + r2 * 1.65;

  rig.rippleRingA.scale.set(s1, 1, s1 * 1.35);
  rig.rippleMatA.opacity = (1 - r1) * 0.48 * rippleVisibility;
  rig.rippleRingB.scale.set(s2, 1, s2 * 1.35);
  rig.rippleMatB.opacity = (1 - r2) * 0.36 * rippleVisibility;
  rig.contactShadowMat.opacity = 0.68 * (1 - submergeAmount * 0.45);

  return Math.sin(phase);
}

const _swarmMat = new THREE.Matrix4();
const _swarmPos = new THREE.Vector3();
const _swarmQuat = new THREE.Quaternion();
const _swarmEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _swarmScale = new THREE.Vector3();
const _swarmHeadLocal = new THREE.Vector3();
const _swarmHeadEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _swarmHeadQuat = new THREE.Quaternion();
const _swarmRippleQuat = new THREE.Quaternion();

function prepareMergedPart(
  source: THREE.BufferGeometry,
  r: number,
  g: number,
  b: number,
  partKind?: number
): THREE.BufferGeometry {
  const geo = source.index ? source.toNonIndexed() : source.clone();
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  const count = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    const uvs = new Float32Array(count * 2);
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  ensureAoUv1(geo);

  // Keep only canonical attributes before merging so BufferGeometryUtils never mismatches
  const keep = new Set(['position', 'normal', 'uv', 'uv1']);
  for (const attrName of Object.keys(geo.attributes)) {
    if (!keep.has(attrName)) {
      geo.deleteAttribute(attrName);
    }
  }

  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  if (partKind !== undefined) {
    const kinds = new Float32Array(count);
    kinds.fill(partKind);
    geo.setAttribute('aPartKind', new THREE.BufferAttribute(kinds, 1));
  }
  source.dispose();
  return geo;
}

/**
 * High-Performance 32-Shark Instanced Swarm ("Đàn 32 Con Cá Mập Đỏ"):
 * Renders all 32 sculpted blood-red Great White bodies (with notched dorsal fins, 5 gill gashes,
 * & GPU sinusoidal tail-swish) + 32 synced drowned-corpse sculpted human skulls with pinprick eyes
 * and razor fangs + 32 water ripples in just 3 draw calls total for locked 60 FPS on mobile and Vercel.
 */
export function createCrimsonSharkSwarm(textures: ProceduralTextureSet): CrimsonSharkSwarmRig {
  const root = new THREE.Group();
  const bodyParts: THREE.BufferGeometry[] = [];
  const headParts: THREE.BufferGeometry[] = [];

  // --- 1. Merged Shark Body Geometry (origin at bottom/waterline center; neck at (0, 0.64, 1.24)) ---
  const torso = buildSculptedSharkTorsoGeo(14, 10);
  bodyParts.push(prepareMergedPart(torso, 1.0, 1.0, 1.0));

  const collar = new THREE.CylinderGeometry(0.28, 0.45, 0.64, 10);
  collar.rotateX(Math.PI / 2 - 0.16);
  collar.translate(0, 0.56, 1.02);
  bodyParts.push(prepareMergedPart(collar, 0.94, 0.88, 0.88));

  // Tall Battle-Notched Dorsal Fin (slices clearly above water even when submerged)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.lineTo(0.3, 0.76);
  dorsalShape.lineTo(0.42, 0.6);
  dorsalShape.lineTo(0.33, 0.46);
  dorsalShape.lineTo(0.45, 0.36);
  dorsalShape.lineTo(0.36, 0.22);
  dorsalShape.lineTo(0.48, 0.14);
  dorsalShape.lineTo(0.5, 0);
  dorsalShape.closePath();
  const dorsal = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.052,
    bevelEnabled: false,
    steps: 1,
  });
  dorsal.rotateY(Math.PI / 2);
  dorsal.translate(-0.026, 0.91, -0.21);
  bodyParts.push(prepareMergedPart(dorsal, 0.92, 0.86, 0.86));

  // Swept Pectoral Fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.lineTo(0.76, -0.18);
  pecShape.lineTo(0.42, -0.34);
  pecShape.lineTo(0, -0.14);
  pecShape.closePath();
  [-1, 1].forEach((side) => {
    const pec = new THREE.ExtrudeGeometry(pecShape, {
      depth: 0.038,
      bevelEnabled: false,
      steps: 1,
    });
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        Math.PI / 2 - 0.25,
        side === 1 ? -0.45 : Math.PI + 0.45,
        side * -0.22,
        'YXZ'
      )
    );
    m.compose(new THREE.Vector3(side * 0.42, 0.32, 0.45), q, new THREE.Vector3(1, 1, 1));
    pec.applyMatrix4(m);
    bodyParts.push(prepareMergedPart(pec, 0.88, 0.82, 0.82));
  });

  // 5 Deep Gaping Gill Slits along neck
  [-1, 1].forEach((side) => {
    for (let g = 0; g < 5; g++) {
      const gill = new THREE.SphereGeometry(0.17, 6, 5);
      gill.scale(0.14, 1.0, 0.11);
      gill.rotateY(side * 0.16);
      gill.rotateX(0.14);
      gill.translate(side * (0.455 - g * 0.008), 0.49, 0.80 - g * 0.105);
      bodyParts.push(prepareMergedPart(gill, 0.12, 0.02, 0.03));
    }
  });

  // Muscular Tail Stalk + Crescent Caudal Fin
  const tailCone = new THREE.ConeGeometry(0.35, 1.08, 10);
  tailCone.rotateX(-Math.PI / 2);
  tailCone.scale(0.8, 1.0, 1.1);
  tailCone.translate(0, 0.48, -1.39);
  bodyParts.push(prepareMergedPart(tailCone, 0.95, 0.92, 0.92));

  const caudalShape = new THREE.Shape();
  caudalShape.moveTo(0, 0);
  caudalShape.lineTo(0.42, 0.72);
  caudalShape.lineTo(0.2, 0.06);
  caudalShape.lineTo(0.34, -0.5);
  caudalShape.lineTo(0, -0.05);
  caudalShape.closePath();
  const caudal = new THREE.ExtrudeGeometry(caudalShape, {
    depth: 0.044,
    bevelEnabled: false,
    steps: 1,
  });
  caudal.rotateY(Math.PI / 2);
  caudal.translate(-0.022, 0.48, -1.86);
  bodyParts.push(prepareMergedPart(caudal, 0.9, 0.84, 0.84));

  const mergedBodyGeo = BufferGeometryUtils.mergeGeometries(bodyParts, false);
  bodyParts.forEach((g) => g.dispose());
  if (!mergedBodyGeo) {
    throw new Error('Failed to merge Crimson Shark body geometries');
  }

  const swimStateArray = new Float32Array(SHARK_SWARM_COUNT * 2);
  const swimStateAttr = new THREE.InstancedBufferAttribute(swimStateArray, 2);
  swimStateAttr.setUsage(THREE.DynamicDrawUsage);
  mergedBodyGeo.setAttribute('aSwimState', swimStateAttr);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: textures.sharkSkinMap,
    normalMap: textures.sharkSkinNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: textures.sharkSkinRoughness,
    roughness: 0.3,
    metalness: 0.08,
    vertexColors: true,
  });
  bodyMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 aSwimState;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float tailFactor = clamp((0.35 - transformed.z) / 2.25, 0.0, 1.0);
transformed.x += sin(aSwimState.x + max(0.0, 0.35 - transformed.z) * 1.95) * aSwimState.y * tailFactor * tailFactor;`
      );
  };
  bodyMat.customProgramCacheKey = () => 'shark_swarm_body_v2';

  const bodyMesh = new THREE.InstancedMesh(mergedBodyGeo, bodyMat, SHARK_SWARM_COUNT);
  bodyMesh.frustumCulled = false;
  bodyMesh.castShadow = false;
  bodyMesh.receiveShadow = false;
  root.add(bodyMesh);

  // --- 2. Merged Sculpted Drowned-Corpse Human Head Geometry (neck pivot at origin) ---
  // aPartKind: 0 = drowned pale-grey skin, 1 = bloodshot sclera, 2 = pinpoint iris glint, 3 = teeth/sockets/maw/gums
  const skull = buildSculptedNightmareSkullGeo(16, 12);
  headParts.push(prepareMergedPart(skull, 1.0, 1.0, 1.0, 0.0));

  // Collapsed skeletal twin nostrils
  [-1, 1].forEach((side) => {
    const nostril = new THREE.SphereGeometry(0.016, 5, 5);
    nostril.scale(0.55, 1.55, 1.15);
    nostril.translate(side * 0.016, 0.058, 0.348);
    headParts.push(prepareMergedPart(nostril, 0.03, 0.006, 0.008, 3.0));
  });

  // Deep orbital sockets + smaller sunken bloodshot eyes + tiny pinprick glare pupils
  [-1, 1].forEach((side) => {
    const socket = new THREE.SphereGeometry(0.054, 8, 6);
    socket.scale(1.05, 0.86, 0.45);
    socket.translate(side * 0.102, 0.128, 0.258);
    headParts.push(prepareMergedPart(socket, 0.04, 0.008, 0.01, 3.0));

    const sclera = new THREE.SphereGeometry(0.042, 8, 7);
    sclera.translate(side * 0.102, 0.128, 0.274);
    headParts.push(
      prepareMergedPart(
        sclera,
        side === -1 ? 0.88 : 0.65,
        side === -1 ? 0.78 : 0.62,
        side === -1 ? 0.68 : 0.56,
        1.0
      )
    );

    const pupil = new THREE.SphereGeometry(0.012, 6, 5);
    pupil.translate(side * 0.102 + (side === 1 ? -0.006 : 0), 0.128, 0.312);
    headParts.push(
      prepareMergedPart(pupil, side === -1 ? 0.92 : 0.55, 0.12, 0.12, 2.0)
    );
  });

  // Abyssal maw + recessed bloody upper gums
  const maw = new THREE.CylinderGeometry(0.18, 0.08, 0.42, 8);
  maw.rotateX(Math.PI / 2 + 0.24);
  maw.translate(0, -0.045, 0.15);
  headParts.push(prepareMergedPart(maw, 0.06, 0.006, 0.01, 3.0));

  const upperGums = new THREE.TorusGeometry(0.145, 0.018, 5, 10, Math.PI);
  upperGums.rotateX(Math.PI / 2);
  upperGums.translate(0, -0.004, 0.175);
  headParts.push(prepareMergedPart(upperGums, 0.25, 0.02, 0.03, 3.0));

  // Unhinged screaming mandible
  const lowerJaw = buildSculptedMandibleGeo();
  lowerJaw.rotateX(0.68);
  lowerJaw.translate(0, -0.08, 0.08);
  headParts.push(prepareMergedPart(lowerJaw, 0.94, 0.9, 0.88, 0.0));

  // Torn cheek tendons & surgical graft staples
  [-1, 1].forEach((side) => {
    const tendon = new THREE.CylinderGeometry(0.011, 0.007, 0.24, 5);
    tendon.rotateX(-0.22);
    tendon.rotateZ(side * 0.14);
    tendon.translate(side * 0.145, -0.085, 0.175);
    headParts.push(prepareMergedPart(tendon, 0.26, 0.02, 0.03, 3.0));
  });

  // Staggered Razor Shark Teeth (upper + lower unhinged mandible)
  for (let i = 0; i < 9; i++) {
    if (i === 2) continue;
    const ta = (i / 8) * 2 - 1;
    const ang = ta * 1.2;
    const upTooth = new THREE.ConeGeometry(0.018, 0.086, 4);
    upTooth.rotateX(Math.PI + 0.14);
    upTooth.rotateZ(-ang * 0.35);
    upTooth.translate(Math.sin(ang) * 0.148, -0.006, 0.175 + Math.cos(ang) * 0.165);
    headParts.push(prepareMergedPart(upTooth, 0.88, 0.82, 0.72, 3.0));

    const lowTooth = new THREE.ConeGeometry(0.016, 0.082, 4);
    lowTooth.rotateX(0.46);
    lowTooth.rotateZ(-ang * 0.3);
    lowTooth.translate(Math.sin(ang) * 0.142, -0.175, 0.155 + Math.cos(ang) * 0.17);
    headParts.push(prepareMergedPart(lowTooth, 0.88, 0.82, 0.72, 3.0));
  }

  const mergedHeadGeo = BufferGeometryUtils.mergeGeometries(headParts, false);
  headParts.forEach((g) => g.dispose());
  if (!mergedHeadGeo) {
    throw new Error('Failed to merge Crimson Shark head geometries');
  }

  const headMat = new THREE.MeshStandardMaterial({
    map: textures.sharkFaceMap,
    normalMap: textures.sharkFaceNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.42,
    metalness: 0.03,
    vertexColors: true,
  });
  headMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aPartKind;
varying float vPartKind;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vPartKind = aPartKind;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vPartKind;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
if (vPartKind > 0.5) {
  diffuseColor.rgb = vColor.rgb;
}`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
if (vPartKind > 0.75 && vPartKind < 2.5) {
  totalEmissiveRadiance += vColor.rgb * (vPartKind > 1.5 ? 0.75 : 0.18);
}`
      );
  };
  headMat.customProgramCacheKey = () => 'shark_swarm_head_v2';

  const headMesh = new THREE.InstancedMesh(mergedHeadGeo, headMat, SHARK_SWARM_COUNT);
  headMesh.frustumCulled = false;
  headMesh.castShadow = false;
  headMesh.receiveShadow = false;
  root.add(headMesh);

  // --- 3. Floor-Water Crimson Ripple Ring InstancedMesh ---
  const rippleGeo = new THREE.RingGeometry(0.62, 0.92, 16);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0x7f1d1d,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rippleMesh = new THREE.InstancedMesh(rippleGeo, rippleMat, SHARK_SWARM_COUNT);
  rippleMesh.frustumCulled = false;
  rippleMesh.castShadow = false;
  rippleMesh.receiveShadow = false;
  root.add(rippleMesh);

  return {
    root,
    bodyMesh,
    headMesh,
    rippleMesh,
    swimStateAttr,
    dispose: () => {
      mergedBodyGeo.dispose();
      bodyMat.dispose();
      mergedHeadGeo.dispose();
      headMat.dispose();
      rippleGeo.dispose();
      rippleMat.dispose();
    },
  };
}

/**
 * Updates one shark instance inside the 32-Shark InstancedMesh swarm with zero allocations.
 */
export function updateSharkSwarmInstance(
  rig: CrimsonSharkSwarmRig,
  index: number,
  x: number,
  z: number,
  yaw: number,
  pitch: number,
  roll: number,
  scale: number,
  submergeAmount: number,
  swimPhase: number,
  tailAmp: number,
  headYawDiff: number,
  headPitch: number,
  ripplePulse: number
): void {
  const clampedSub = submergeAmount < 0 ? 0 : submergeAmount > 1 ? 1 : submergeAmount;
  const baseBodyY = THREE.MathUtils.lerp(0.62, -0.74, clampedSub);
  const heave = Math.sin(swimPhase * 0.5) * (clampedSub < 0.4 ? 0.11 : 0.025);
  const yawSwish = Math.sin(swimPhase) * (clampedSub < 0.4 ? 0.09 : 0.045);

  _swarmPos.set(x, (baseBodyY + heave) * scale, z);
  _swarmEuler.set(pitch, yaw + yawSwish, roll, 'YXZ');
  _swarmQuat.setFromEuler(_swarmEuler);
  _swarmScale.setScalar(scale);
  _swarmMat.compose(_swarmPos, _swarmQuat, _swarmScale);
  rig.bodyMesh.setMatrixAt(index, _swarmMat);

  // GPU tail-swish attribute
  rig.swimStateAttr.setXY(index, swimPhase, tailAmp);

  // Synced Staring Drowned-Corpse Human Head at neck pivot (0, 0.64, 1.24)
  _swarmHeadLocal.set(0, 0.64 * scale, 1.24 * scale).applyQuaternion(_swarmQuat).add(_swarmPos);
  const breachTwitch =
    clampedSub < 0.45 ? Math.sin(swimPhase * 2.1 + index * 1.7) * 0.14 : Math.sin(swimPhase * 0.35 + index) * 0.05;
  _swarmHeadEuler.set(
    pitch * 0.55 + headPitch,
    yaw + yawSwish + headYawDiff,
    roll * 0.5 + breachTwitch,
    'YXZ'
  );
  _swarmHeadQuat.setFromEuler(_swarmHeadEuler);
  _swarmMat.compose(_swarmHeadLocal, _swarmHeadQuat, _swarmScale);
  rig.headMesh.setMatrixAt(index, _swarmMat);

  // Floor-water ripple ring beneath dorsal fin
  const rScale = scale * (0.75 + ripplePulse * 1.35);
  _swarmPos.set(x + Math.sin(yaw) * 0.35 * scale, 0.022, z + Math.cos(yaw) * 0.35 * scale);
  _swarmRippleQuat.identity();
  _swarmScale.set(rScale, 1, rScale * 1.35);
  _swarmMat.compose(_swarmPos, _swarmRippleQuat, _swarmScale);
  rig.rippleMesh.setMatrixAt(index, _swarmMat);
}

function buildSculptedPiranhaTorsoGeo(uSegs = 20, vSegs = 14): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, uSegs, vSegs);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  const kinds = new Float32Array(count);

  const smooth = (e0: number, e1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 + 1e-6)));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < count; i++) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i); // -1 belly .. +1 dorsal
    const z0 = pos.getZ(i); // -1 tail .. +1 snout

    const tTail = smooth(-1.05, -0.15, z0);
    let w = 0.085 + 0.072 * Math.sin(Math.max(0, Math.min(1, (z0 + 1) * 0.5)) * Math.PI);
    if (z0 > 0.32) {
      w *= 1 + 0.18 * smooth(0.32, 0.72, z0) * (1 - 0.32 * smooth(0.72, 1.02, z0));
    }
    w *= 0.24 + 0.76 * tTail;
    if (y0 > 0.48) w *= 0.62;
    else if (y0 < -0.48) w *= 0.42;

    const dorsalHump = 0.105 * Math.exp(-Math.pow(z0 - 0.14, 2) / 0.15);
    const bellyDrop = 0.092 * Math.exp(-Math.pow(z0 - 0.08, 2) / 0.18);
    const hProf =
      (0.06 + 0.17 * Math.sin(Math.max(0, Math.min(1, (z0 + 1) * 0.5)) * Math.PI)) *
      (0.34 + 0.66 * tTail);

    let nx = x0 * w;
    let ny = y0 > 0 ? y0 * (hProf + dorsalHump) : y0 * (hProf + bellyDrop);
    let nz = z0 * 0.38;

    // Angry orbital brow ridges over eye sockets
    if (z0 > 0.32 && y0 > 0.05) {
      const brow =
        0.026 * Math.exp(-Math.pow(nz - 0.21, 2) / 0.0028) * smooth(0.22, 0.75, Math.abs(x0));
      nx += Math.sign(x0) * brow;
      ny += 0.016 * Math.exp(-Math.pow(nz - 0.21, 2) / 0.0032);
    }

    // Deep orbital socket craters around (y = 0.055, z = 0.22)
    const eyeDist = Math.hypot(nz - 0.22, ny - 0.055);
    let inSocket = 0;
    if (eyeDist < 0.052 && Math.abs(x0) > 0.32) {
      const pit = smooth(0.044, 0.01, eyeDist);
      const rim = Math.exp(-Math.pow(eyeDist - 0.04, 2) / 0.00014);
      nx -= Math.sign(x0) * (0.03 * pit - 0.01 * rim);
      inSocket = pit;
    }

    // Hollow cavernous upper mouth notch at front-bottom
    let inMouth = 0;
    if (nz > 0.12 && ny < 0.04) {
      const lipRim = smooth(0.072, 0.016, Math.abs(nx));
      const mouthDepth = smooth(0.12, 0.34, nz) * smooth(0.036, -0.1, ny);
      if (ny < 0.01) {
        nz -= 0.12 * mouthDepth * lipRim;
        ny += 0.058 * mouthDepth * lipRim;
        inMouth = mouthDepth * lipRim;
      }
    }

    // Deep sunken flank bite-wound cavity exposing ribs
    const flankD = Math.hypot((nz + 0.01) / 0.115, (ny + 0.005) / 0.078);
    let inWound = 0;
    if (flankD < 1.0 && Math.abs(x0) > 0.45) {
      inWound = smooth(1.0, 0.35, flankD);
      nx -= Math.sign(x0) * 0.032 * inWound;
    }

    // Gill slash behind cheek
    const gillBand =
      Math.exp(-Math.pow(nz - 0.12, 2) / 0.00055) *
      smooth(0.15, 0.72, Math.abs(x0)) *
      smooth(0.12, -0.09, ny);
    nx -= Math.sign(x0) * 0.028 * gillBand;

    pos.setXYZ(i, nx, ny, nz);

    // Abyssal black-plum dorsal hump -> bruised burgundy flanks -> wet blood-crimson belly
    const yNorm = Math.max(-1, Math.min(1, ny / 0.22));
    const dorsalMask = smooth(-0.1, 0.78, yNorm);
    const bellyMask = smooth(0.15, -0.82, yNorm);
    let r = THREE.MathUtils.lerp(0.24, 0.03, dorsalMask);
    let g = THREE.MathUtils.lerp(0.022, 0.016, dorsalMask);
    let b = THREE.MathUtils.lerp(0.03, 0.026, dorsalMask);

    r = THREE.MathUtils.lerp(r, 0.52, bellyMask * 0.85);
    g = THREE.MathUtils.lerp(g, 0.026, bellyMask * 0.85);
    b = THREE.MathUtils.lerp(b, 0.024, bellyMask * 0.85);

    const cavityDark = Math.max(inSocket * 0.7, inMouth * 0.9, gillBand * 0.8, inWound * 0.55);
    r = THREE.MathUtils.lerp(r, 0.08, cavityDark);
    g = THREE.MathUtils.lerp(g, 0.008, cavityDark);
    b = THREE.MathUtils.lerp(b, 0.012, cavityDark);

    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
    kinds[i] = inMouth > 0.55 ? 3.0 : 0.0;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aPartKind', new THREE.BufferAttribute(kinds, 1));
  geo.computeVertexNormals();
  ensureAoUv1(geo);
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  return nonIndexed;
}

/**
 * Entity 09-D: Full-Body Abyssal Mutant Piranha Swarm (70 Fish = 1 InstancedMesh Draw Call).
 * Sculpts the complete grotesque predator: hunched necrotic spine, exposed broken flank ribs,
 * ventral saw-keel, gaping torn gills, tattered rayed fins, hollow unhinged U-mandible,
 * stretched cheek tendons, serrated interlocking fangs, and sunken bloodshot human eyes.
 */
export function createPiranhaSwarm(textures: ProceduralTextureSet): PiranhaSwarmRig {
  const root = new THREE.Group();
  const parts: THREE.BufferGeometry[] = [];

  // aPartKind:
  // 0.0 = wet abyssal plum-crimson body & tattered fins
  // 1.0 = jaundiced bloodshot human sclera (GLSL capillary veins)
  // 2.0 = serrated stained bone teeth, ribs & dorsal/keel spines
  // 3.0 = dark bruised socket rim / gullet / raw flank flesh / gill filaments / jaw tendons
  // 4.0 = eerie pale corpse human iris
  // 5.0 = jet-black constricted pinprick pupil

  // 1. Sculpted Compressed Discoid Piranha Torso (already has color + aPartKind)
  const torso = buildSculptedPiranhaTorsoGeo(20, 14);
  if (!torso.attributes.uv) {
    torso.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(torso.attributes.position.count * 2), 2));
  }
  const torsoKeep = new Set(['position', 'normal', 'uv', 'uv1', 'color', 'aPartKind']);
  for (const attrName of Object.keys(torso.attributes)) {
    if (!torsoKeep.has(attrName)) torso.deleteAttribute(attrName);
  }
  parts.push(torso);

  // 2. Hollow U-Shaped Prognathous Lower Mandible swung wide open + Wet Tongue
  const jawCurvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const ang = -1.35 + (2.7 * i) / 10;
    jawCurvePts.push(new THREE.Vector3(Math.sin(ang) * 0.068, 0, Math.cos(ang) * 0.115));
  }
  const jawTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(jawCurvePts), 14, 0.022, 6, false);
  jawTube.rotateX(0.86); // swung open ~50 deg downward
  jawTube.translate(0, -0.042, 0.21);
  parts.push(prepareMergedPart(jawTube, 0.32, 0.024, 0.03, 0.0));

  const tongue = new THREE.SphereGeometry(0.044, 7, 5);
  tongue.scale(0.68, 0.34, 1.35);
  tongue.rotateX(0.86);
  tongue.translate(0, -0.055, 0.22);
  parts.push(prepareMergedPart(tongue, 0.24, 0.012, 0.016, 3.0));

  // Dark Abyssal Gullet Cavity inside open maw
  const gullet = new THREE.SphereGeometry(0.068, 8, 6);
  gullet.scale(0.82, 1.02, 1.35);
  gullet.translate(0, -0.012, 0.16);
  parts.push(prepareMergedPart(gullet, 0.03, 0.003, 0.006, 3.0));

  // 3. Stretched Torn Crimson Cheek Tendons inside jaw corners
  [-1, 1].forEach((side) => {
    for (let tIdx = 0; tIdx < 2; tIdx++) {
      const p0 = new THREE.Vector3(side * (0.062 - tIdx * 0.007), 0.005, 0.18 + tIdx * 0.024);
      const pm = new THREE.Vector3(side * (0.056 - tIdx * 0.007), -0.038, 0.175 + tIdx * 0.02);
      const p1 = new THREE.Vector3(side * (0.06 - tIdx * 0.007), -0.075 - tIdx * 0.012, 0.205 + tIdx * 0.02);
      const tendon = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, pm, p1]), 5, 0.0042, 4, false);
      parts.push(prepareMergedPart(tendon, 0.28, 0.014, 0.018, 3.0));
    }
  });

  // 4. Interlocking Serrated Triangular Piranha Razor Teeth (Upper + Lower + Throat Needles)
  const nTeeth = 9;
  for (let i = 0; i < nTeeth; i++) {
    const ang = -1.2 + (2.4 * i) / (nTeeth - 1);
    const big = i % 2 === 0;
    const hUp = big ? 0.044 : 0.03;
    const upTooth = new THREE.ConeGeometry(big ? 0.015 : 0.011, hUp, 4);
    upTooth.scale(1.15, 1.0, 0.45);
    upTooth.rotateX(Math.PI + 0.16);
    upTooth.rotateY(-ang);
    upTooth.translate(Math.sin(ang) * 0.064, -0.006 + Math.abs(ang) * 0.006, 0.235 + Math.cos(ang) * 0.095);
    parts.push(prepareMergedPart(upTooth, 0.88, 0.82, 0.7, 2.0));

    const bigLow = i % 2 === 1;
    const hLow = bigLow ? 0.05 : 0.036;
    const lowTooth = new THREE.ConeGeometry(bigLow ? 0.016 : 0.012, hLow, 4);
    lowTooth.scale(1.15, 1.0, 0.45);
    const lx = Math.sin(ang) * 0.066;
    const lzLocal = Math.cos(ang) * 0.112;
    const lyLocal = 0.024;
    const cosA = Math.cos(0.86);
    const sinA = Math.sin(0.86);
    const wy = lyLocal * cosA - lzLocal * sinA - 0.042;
    const wz = lyLocal * sinA + lzLocal * cosA + 0.21;
    lowTooth.rotateX(0.32);
    lowTooth.rotateY(-ang);
    lowTooth.translate(lx, wy, wz);
    parts.push(prepareMergedPart(lowTooth, 0.88, 0.82, 0.7, 2.0));
  }

  for (let k = 0; k < 4; k++) {
    const ang = -0.65 + (1.3 * k) / 3;
    const throatFang = new THREE.ConeGeometry(0.008, 0.03, 4);
    throatFang.rotateX(-Math.PI * 0.65);
    throatFang.translate(Math.sin(ang) * 0.032, 0.012, 0.195);
    parts.push(prepareMergedPart(throatFang, 0.75, 0.65, 0.55, 2.0));
  }

  // 5. Deeply Sunken Bloodshot Human Eyes + Bruised Socket Rims + Pinprick Pupils
  [-1, 1].forEach((side) => {
    const eyeCenter = new THREE.Vector3(side * 0.064, 0.055, 0.22);
    const aimDir = new THREE.Vector3(side * 0.44, 0.02, 0.89).normalize();

    const socketRing = new THREE.TorusGeometry(0.024, 0.0055, 6, 12);
    const qAim = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), aimDir);
    socketRing.applyQuaternion(qAim);
    socketRing.translate(
      eyeCenter.x + aimDir.x * 0.008,
      eyeCenter.y + aimDir.y * 0.008,
      eyeCenter.z + aimDir.z * 0.008
    );
    parts.push(prepareMergedPart(socketRing, 0.06, 0.008, 0.012, 3.0));

    const sclera = new THREE.SphereGeometry(0.022, 10, 8);
    sclera.translate(eyeCenter.x, eyeCenter.y, eyeCenter.z);
    parts.push(prepareMergedPart(sclera, 0.64, 0.58, 0.48, 1.0));

    const iris = new THREE.SphereGeometry(0.008, 7, 6);
    iris.translate(
      eyeCenter.x + aimDir.x * 0.017,
      eyeCenter.y + aimDir.y * 0.017,
      eyeCenter.z + aimDir.z * 0.017
    );
    parts.push(prepareMergedPart(iris, 0.56, 0.6, 0.54, 4.0));

    const pupil = new THREE.SphereGeometry(0.0038, 6, 5);
    pupil.translate(
      eyeCenter.x + aimDir.x * 0.022,
      eyeCenter.y + aimDir.y * 0.022,
      eyeCenter.z + aimDir.z * 0.022
    );
    parts.push(prepareMergedPart(pupil, 0.01, 0.005, 0.008, 5.0));
  });

  // 6. Exposed Flank Flesh Wounds + Curved Broken Ribs + Flared Gill Flaps & Filaments
  [-1, 1].forEach((side) => {
    const wound = new THREE.SphereGeometry(0.068, 8, 6);
    wound.scale(0.32, 0.95, 1.5);
    wound.translate(side * 0.048, -0.005, -0.01);
    parts.push(prepareMergedPart(wound, 0.22, 0.01, 0.014, 3.0));

    for (let r = 0; r < 5; r++) {
      const zRib = 0.048 - r * 0.028;
      const pTop = new THREE.Vector3(side * 0.056, 0.048, zRib + 0.012);
      const pMid = new THREE.Vector3(side * 0.068, 0.0, zRib - 0.014);
      const pBot = new THREE.Vector3(side * 0.052, r === 2 ? -0.022 : -0.054, zRib - 0.036);
      const rib = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pTop, pMid, pBot]), 6, 0.0042, 4, false);
      parts.push(prepareMergedPart(rib, 0.54, 0.44, 0.34, 2.0));
    }

    for (let g = 0; g < 3; g++) {
      const gf = new THREE.BoxGeometry(0.007, 0.072, 0.006);
      gf.rotateX(0.16);
      gf.translate(side * (0.072 + g * 0.002), 0.004, 0.118 - g * 0.007);
      parts.push(prepareMergedPart(gf, 0.28, 0.012, 0.016, 3.0));
    }

    const opercShape = new THREE.Shape();
    opercShape.moveTo(0, 0.075);
    opercShape.lineTo(-0.052, 0.048);
    opercShape.lineTo(-0.064, -0.018);
    opercShape.lineTo(-0.032, -0.082);
    opercShape.lineTo(0, -0.065);
    opercShape.closePath();
    const operc = new THREE.ExtrudeGeometry(opercShape, { depth: 0.007, bevelEnabled: false, steps: 1 });
    operc.rotateY(-Math.PI / 2 - side * 0.24);
    operc.translate(side * 0.082, 0.004, 0.125);
    parts.push(prepareMergedPart(operc, 0.22, 0.02, 0.028, 0.0));
  });

  // 7. Dorsal Spinal Needles & Jagged Ventral Abdominal Keel Saw-Plates
  for (let s = 0; s < 6; s++) {
    const t = s / 5;
    const spine = new THREE.ConeGeometry(0.008, 0.052 - 0.018 * t, 4);
    spine.rotateX(-0.55 - t * 0.28);
    spine.translate(0, 0.215 - 0.165 * t, 0.06 - t * 0.38);
    parts.push(prepareMergedPart(spine, 0.32, 0.12, 0.1, 2.0));
  }
  for (let k = 0; k < 7; k++) {
    const t = k / 6;
    const scute = new THREE.ConeGeometry(0.011, 0.036, 4);
    scute.scale(0.38, 1.0, 1.1);
    scute.rotateX(Math.PI - 0.48);
    scute.translate(0, -0.195 + 0.08 * Math.pow(t, 1.3), 0.1 - t * 0.32);
    parts.push(prepareMergedPart(scute, 0.34, 0.12, 0.1, 2.0));
  }

  // 8. Tattered Ragged Fins (Dorsal, Deeply Forked Caudal Tail, Anal, Pectoral)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.01, -0.01);
  dorsalShape.lineTo(-0.05, 0.165);
  dorsalShape.lineTo(-0.09, 0.1);
  dorsalShape.lineTo(-0.135, 0.155);
  dorsalShape.lineTo(-0.18, 0.08);
  dorsalShape.lineTo(-0.23, 0.125);
  dorsalShape.lineTo(-0.265, -0.01);
  dorsalShape.closePath();
  const dorsal = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.009, bevelEnabled: false, steps: 1 });
  dorsal.rotateY(-Math.PI / 2);
  dorsal.translate(0.0045, 0.185, 0.01);
  parts.push(prepareMergedPart(dorsal, 0.22, 0.02, 0.028, 0.0));

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0.03, 0.025);
  tailShape.lineTo(-0.18, 0.215);
  tailShape.lineTo(-0.125, 0.13);
  tailShape.lineTo(-0.17, 0.085);
  tailShape.lineTo(-0.08, 0.01);
  tailShape.lineTo(-0.155, -0.075);
  tailShape.lineTo(-0.11, -0.13);
  tailShape.lineTo(-0.175, -0.195);
  tailShape.lineTo(0.03, -0.025);
  tailShape.closePath();
  const tail = new THREE.ExtrudeGeometry(tailShape, { depth: 0.008, bevelEnabled: false, steps: 1 });
  tail.rotateY(-Math.PI / 2);
  tail.translate(0.004, 0.01, -0.36);
  parts.push(prepareMergedPart(tail, 0.24, 0.022, 0.03, 0.0));

  const analShape = new THREE.Shape();
  analShape.moveTo(0.01, 0.01);
  analShape.lineTo(-0.04, -0.115);
  analShape.lineTo(-0.095, -0.072);
  analShape.lineTo(-0.14, -0.102);
  analShape.lineTo(-0.2, -0.005);
  analShape.closePath();
  const anal = new THREE.ExtrudeGeometry(analShape, { depth: 0.007, bevelEnabled: false, steps: 1 });
  anal.rotateY(-Math.PI / 2);
  anal.translate(0.0035, -0.125, -0.12);
  parts.push(prepareMergedPart(anal, 0.22, 0.02, 0.026, 0.0));

  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.lineTo(-0.13, -0.035);
  pecShape.lineTo(-0.085, -0.07);
  pecShape.lineTo(-0.12, -0.11);
  pecShape.lineTo(-0.02, -0.05);
  pecShape.closePath();
  [-1, 1].forEach((side) => {
    const pec = new THREE.ExtrudeGeometry(pecShape, { depth: 0.006, bevelEnabled: false, steps: 1 });
    pec.rotateY(-Math.PI / 2);
    pec.rotateZ(side * 0.34);
    pec.rotateY(-side * 0.44);
    pec.translate(side * 0.082, -0.068, 0.095);
    parts.push(prepareMergedPart(pec, 0.26, 0.024, 0.03, 0.0));
  });

  const mergedGeo = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  if (!mergedGeo) {
    throw new Error('Failed to merge Entity 09-D Piranha swarm geometries');
  }

  const swimStateArray = new Float32Array(PIRANHA_SWARM_COUNT * 2);
  const swimStateAttr = new THREE.InstancedBufferAttribute(swimStateArray, 2);
  swimStateAttr.setUsage(THREE.DynamicDrawUsage);
  mergedGeo.setAttribute('aSwimState', swimStateAttr);

  const piranhaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    normalMap: textures.sharkSkinNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.2,
    metalness: 0.16,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    vertexColors: true,
  });
  piranhaMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 aSwimState;
attribute float aPartKind;
varying float vPartKind;
varying vec3 vLocalPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vPartKind = aPartKind;
vLocalPos = position;
float pTail = clamp((0.12 - transformed.z) / 0.62, 0.0, 1.0);
transformed.x += sin(aSwimState.x + max(0.0, 0.12 - transformed.z) * 5.8) * aSwimState.y * pTail * pTail;
if (transformed.y < -0.015 && transformed.z > 0.12) {
  float jawSnap = (0.5 + 0.5 * sin(aSwimState.x * 1.45)) * aSwimState.y;
  transformed.y += jawSnap * 0.048 * clamp((transformed.z - 0.12) / 0.18, 0.0, 1.0);
}`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vPartKind;
varying vec3 vLocalPos;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
if (vPartKind > 0.75 && vPartKind < 1.5) {
  float veinA = sin(vLocalPos.z * 210.0 + sin(vLocalPos.y * 170.0) * 3.1);
  float veinB = sin(vLocalPos.y * 230.0 - cos(vLocalPos.x * 185.0) * 2.8);
  float cap = smoothstep(0.82, 0.98, max(abs(veinA), abs(veinB)));
  diffuseColor.rgb = mix(vColor.rgb, vec3(0.48, 0.02, 0.025), cap * 0.78);
} else if (vPartKind > 1.5 && vPartKind < 2.5) {
  float rootBlood = smoothstep(0.02, -0.02, vLocalPos.y);
  diffuseColor.rgb = mix(vColor.rgb, vec3(0.24, 0.014, 0.018), rootBlood * 0.28);
} else {
  diffuseColor.rgb = vColor.rgb;
}`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
if (vPartKind > 0.75 && vPartKind < 1.5) {
  totalEmissiveRadiance += diffuseColor.rgb * 0.12;
} else if (vPartKind > 3.5 && vPartKind < 4.5) {
  totalEmissiveRadiance += vColor.rgb * 0.28;
}`
      );
  };
  piranhaMat.customProgramCacheKey = () => 'piranha_swarm_nightmare_v2';

  const mesh = new THREE.InstancedMesh(mergedGeo, piranhaMat, PIRANHA_SWARM_COUNT);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  root.add(mesh);

  return {
    root,
    mesh,
    swimStateAttr,
    dispose: () => {
      mergedGeo.dispose();
      piranhaMat.dispose();
    },
  };
}

/**
 * Updates one Piranha instance inside the 70-Piranha single-InstancedMesh swarm with zero allocations.
 */
export function updatePiranhaSwarmInstance(
  rig: PiranhaSwarmRig,
  index: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  roll: number,
  scale: number,
  swimPhase: number,
  tailAmp: number
): void {
  const dartYaw = Math.sin(swimPhase) * (tailAmp * 0.48);
  const frenzyTwitch = tailAmp > 0.38 ? Math.sin(swimPhase * 2.3 + index * 1.1) * 0.14 : 0;
  const swarmStartle = 1 + Math.max(0, Math.sin(swimPhase * 1.7 + index * 0.35)) * 0.08 * tailAmp;
  _swarmPos.set(x, y, z);
  _swarmEuler.set(pitch + frenzyTwitch * 0.4, yaw + dartYaw, roll + frenzyTwitch, 'YXZ');
  _swarmQuat.setFromEuler(_swarmEuler);
  _swarmScale.setScalar(scale * swarmStartle);
  _swarmMat.compose(_swarmPos, _swarmQuat, _swarmScale);
  rig.mesh.setMatrixAt(index, _swarmMat);
  rig.swimStateAttr.setXY(index, swimPhase, tailAmp);
}

/**
 * Corner-of-the-eye ghostly silhouette & pale distorted face for peripheral hallucinations.
 */
export function createPeripheralGhost(textures: ProceduralTextureSet): PeripheralGhostRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const torsoMat = new THREE.MeshStandardMaterial({
    color: 0x090b10,
    roughness: 0.9,
    metalness: 0.04,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });

  const faceMat = new THREE.MeshStandardMaterial({
    map: textures.corpseSkinMap,
    color: 0xb6c0c4,
    roughness: 0.65,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const eyeMat = new THREE.MeshBasicMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.95,
  });

  const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 1.55, 8)), torsoMat);
  body.position.set(0, 0.78, 0);
  root.add(body);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  root.add(headGroup);

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), faceMat);
  head.scale.set(0.86, 1.24, 0.92);
  headGroup.add(head);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.022, 6, 6));
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.058, 0.03, 0.135);
    headGroup.add(eye);
  });

  root.visible = false;

  return {
    root,
    headGroup,
    torsoMat,
    faceMat,
    eyeMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      torsoMat.dispose();
      faceMat.dispose();
      eyeMat.dispose();
    },
  };
}

export function animatePeripheralGhost(
  rig: PeripheralGhostRig,
  elapsed: number,
  opacity: number
): void {
  rig.torsoMat.opacity = 0.85 * opacity;
  rig.faceMat.opacity = 0.92 * opacity;
  rig.eyeMat.opacity = 0.95 * opacity;
  rig.headGroup.rotation.z = -0.22 + Math.sin(elapsed * 24) * 0.09;
}

export interface PaperMapRig {
  root: THREE.Group;
  sheetMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createPaperMapRig(textures: ProceduralTextureSet): PaperMapRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Gently curved parchment sheet so flashlight highlights creases
  const sheetGeo = trackGeo(new THREE.PlaneGeometry(0.36, 0.36, 10, 8));
  const posAttr = sheetGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const bow = Math.cos((x / 0.18) * 1.15) * 0.022 - Math.abs(y) * 0.03;
    posAttr.setZ(i, bow);
  }
  sheetGeo.computeVertexNormals();

  const sheetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.paperMapTex,
      roughness: 0.88,
      metalness: 0.02,
      emissive: 0x262018,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    })
  );

  const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
  root.add(sheetMesh);

  // Two pale worn hands & dark sleeves gripping left/right edges
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.corpseSkinMap,
      color: 0xb7a79a,
      roughness: 0.78,
    })
  );
  const sleeveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161a1f,
      roughness: 0.92,
    })
  );

  const palmGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.085, 0.032));
  const thumbGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.048, 0.024));
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.044, 0.22, 8));

  [-1, 1].forEach((side) => {
    const handGroup = new THREE.Group();
    handGroup.position.set(side * 0.182, -0.055, 0.01);
    handGroup.rotation.z = side * 0.14;

    const palm = new THREE.Mesh(palmGeo, skinMat);
    handGroup.add(palm);

    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(-side * 0.025, 0.025, 0.02);
    thumb.rotation.z = side * 0.4;
    handGroup.add(thumb);

    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.position.set(side * 0.02, -0.14, 0.03);
    sleeve.rotation.x = 0.32;
    handGroup.add(sleeve);

    root.add(handGroup);
  });

  root.visible = false;

  return {
    root,
    sheetMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function animatePaperMapRig(
  rig: PaperMapRig,
  openAmount: number,
  elapsed: number,
  moving: boolean
): void {
  if (openAmount <= 0.015) {
    rig.root.visible = false;
    return;
  }
  rig.root.visible = true;
  const swayAmp = moving ? 0.012 : 0.003;
  const swayX = Math.sin(elapsed * (moving ? 7.5 : 1.7)) * swayAmp;
  const swayY = Math.cos(elapsed * (moving ? 15.0 : 2.1)) * swayAmp * 0.8;

  rig.root.position.set(
    swayX,
    THREE.MathUtils.lerp(-0.46, -0.052, openAmount) + swayY,
    THREE.MathUtils.lerp(-0.26, -0.39, openAmount)
  );
  rig.root.rotation.set(
    THREE.MathUtils.lerp(0.68, -0.22, openAmount) + Math.sin(elapsed * 2.2) * 0.018,
    Math.sin(elapsed * 1.4) * 0.02,
    swayX * 0.65
  );
}

export type FirstPersonHeldKind =
  | 'none'
  | 'flashlight'
  | 'revolver'
  | 'flare'
  | 'bottle'
  | 'eraser'
  | 'sedative';

export type FirstPersonInteractKind =
  | 'none'
  | 'pickup'
  | 'lever'
  | 'door'
  | 'throw'
  | 'shoot'
  | 'sedative';

export interface FirstPersonHandsRig {
  root: THREE.Group;
  rightArmPivot: THREE.Group;
  flashlightGroup: THREE.Group;
  flashlightLensMat: THREE.MeshStandardMaterial;
  flashlightThumb: THREE.Mesh;
  revolverGroup: THREE.Group;
  muzzleFlashMesh: THREE.Mesh;
  flareGroup: THREE.Group;
  bottleGroup: THREE.Group;
  eraserGroup: THREE.Group;
  sedativeGroup: THREE.Group;
  dispose: () => void;
}

/**
 * Tactile camera-mounted First-Person forearm, gripping hand, and handheld items
 * (Old Flashlight, Signal Flare, Glass Bottle, Chalk Eraser, Sedative Syringe)
 * with spring-damped look sway, walking bob, sprint tuck, and interact animations.
 */
export function createFirstPersonHandsRig(textures: ProceduralTextureSet): FirstPersonHandsRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.corpseSkinMap,
      color: 0xb9a89a,
      roughness: 0.76,
      metalness: 0.04,
    })
  );
  const sleeveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x151a1e,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x262d2f,
      roughness: 0.42,
      metalness: 0.85,
      clearcoat: 0.25,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b864c,
      roughness: 0.35,
      metalness: 0.86,
    })
  );
  const flashlightLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xffe4a0,
      emissiveIntensity: 0,
      roughness: 0.15,
    })
  );

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.22, -0.21, -0.34);
  root.add(rightArmPivot);

  // Dark jacket forearm + cuff
  const sleeve = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.052, 0.32, 10)),
    sleeveMat
  );
  sleeve.position.set(0.055, -0.1, 0.18);
  sleeve.rotation.x = Math.PI * 0.42;
  sleeve.rotation.z = -0.18;
  rightArmPivot.add(sleeve);

  // Hand palm + wrapped fingers
  const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.072, 0.088)), skinMat);
  palm.position.set(0.008, -0.012, 0.025);
  rightArmPivot.add(palm);

  const fingers = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.058, 0.048, 0.062)), skinMat);
  fingers.position.set(-0.018, 0.008, -0.005);
  fingers.rotation.z = 0.28;
  rightArmPivot.add(fingers);

  const thumb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.028, 0.055)), skinMat);
  thumb.position.set(-0.026, 0.034, 0.004);
  thumb.rotation.x = -0.18;
  rightArmPivot.add(thumb);

  // 1. Old Metal Flashlight
  const flashlightGroup = new THREE.Group();
  const barrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.21, 12)),
    darkMetalMat
  );
  barrel.rotation.x = Math.PI / 2;
  flashlightGroup.add(barrel);

  const bezel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.027, 0.058, 12)),
    brassMat
  );
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0, -0.115);
  flashlightGroup.add(bezel);

  const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.031, 12)), flashlightLensMat);
  lens.position.set(0, 0, -0.145);
  lens.rotation.y = Math.PI;
  flashlightGroup.add(lens);

  const flashlightThumb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.014, 0.012, 0.022)),
    brassMat
  );
  flashlightThumb.position.set(0, 0.026, -0.03);
  flashlightGroup.add(flashlightThumb);
  rightArmPivot.add(flashlightGroup);

  // 2. Red Signal Flare
  const flareGroup = new THREE.Group();
  const flareBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48 }))
  );
  flareBody.rotation.x = Math.PI / 2.2;
  flareGroup.add(flareBody);
  const flareCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.024, 0.035, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf97316, emissiveIntensity: 0.45 }))
  );
  flareCap.rotation.x = Math.PI / 2.2;
  flareCap.position.set(0, 0.018, -0.105);
  flareGroup.add(flareCap);
  flareGroup.visible = false;
  rightArmPivot.add(flareGroup);

  // 3. Glass Bottle
  const bottleGroup = new THREE.Group();
  const bottleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9bd2bf,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    })
  );
  const bottleBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.13, 10)),
    bottleMat
  );
  bottleBase.position.set(0, 0.01, -0.02);
  bottleGroup.add(bottleBase);
  const bottleNeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.015, 0.024, 0.075, 10)),
    bottleMat
  );
  bottleNeck.position.set(0, 0.105, -0.02);
  bottleGroup.add(bottleNeck);
  bottleGroup.visible = false;
  rightArmPivot.add(bottleGroup);

  // 4. Chalkboard Eraser
  const eraserGroup = new THREE.Group();
  const eraserWood = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.052, 0.036, 0.13)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4f32, roughness: 0.85 }))
  );
  eraserWood.position.set(0, 0.015, -0.03);
  eraserGroup.add(eraserWood);
  eraserGroup.visible = false;
  rightArmPivot.add(eraserGroup);

  // 5. Sedative Ampoule / Syringe
  const sedativeGroup = new THREE.Group();
  const syrTube = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.11, 10)),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.2 }))
  );
  syrTube.rotation.x = Math.PI / 2.3;
  syrTube.position.set(0, 0.018, -0.04);
  sedativeGroup.add(syrTube);
  sedativeGroup.visible = false;
  rightArmPivot.add(sedativeGroup);

  // 6. Rusted Revolver (.38) + Muzzle Flash
  const revolverGroup = new THREE.Group();
  const rustedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x43302b, roughness: 0.68, metalness: 0.82 })
  );
  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2114, roughness: 0.88, metalness: 0.06 })
  );
  const revFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.044, 0.115)), rustedSteelMat);
  revFrame.position.set(0, 0.024, -0.04);
  revolverGroup.add(revFrame);
  const revBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.013, 0.135, 8)),
    rustedSteelMat
  );
  revBarrel.rotation.x = Math.PI / 2;
  revBarrel.position.set(0, 0.038, -0.145);
  revolverGroup.add(revBarrel);
  const revCyl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 10)),
    darkMetalMat
  );
  revCyl.rotation.x = Math.PI / 2;
  revCyl.position.set(0, 0.03, -0.055);
  revolverGroup.add(revCyl);
  const revGrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.078, 0.036)), walnutMat);
  revGrip.position.set(0, -0.018, 0.008);
  revGrip.rotation.x = -0.32;
  revolverGroup.add(revGrip);

  const muzzleFlashMesh = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.048, 0)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.92,
      })
    )
  );
  muzzleFlashMesh.position.set(0, 0.038, -0.225);
  muzzleFlashMesh.visible = false;
  revolverGroup.add(muzzleFlashMesh);

  revolverGroup.visible = false;
  rightArmPivot.add(revolverGroup);

  return {
    root,
    rightArmPivot,
    flashlightGroup,
    flashlightLensMat,
    flashlightThumb,
    revolverGroup,
    muzzleFlashMesh,
    flareGroup,
    bottleGroup,
    eraserGroup,
    sedativeGroup,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function animateFirstPersonHandsRig(
  rig: FirstPersonHandsRig,
  heldKind: FirstPersonHeldKind,
  flashlightOn: boolean,
  elapsed: number,
  movingSpeed: number,
  sprinting: boolean,
  crouching: boolean,
  swayX: number,
  swayY: number,
  equipAmount: number,
  interactProgress: number,
  interactKind: FirstPersonInteractKind,
  hideForOverlay: boolean
): void {
  if (hideForOverlay || heldKind === 'none' || equipAmount <= 0.02) {
    rig.root.visible = false;
    return;
  }

  rig.root.visible = true;
  rig.flashlightGroup.visible = heldKind === 'flashlight';
  rig.revolverGroup.visible = heldKind === 'revolver';
  rig.flareGroup.visible = heldKind === 'flare';
  rig.bottleGroup.visible = heldKind === 'bottle';
  rig.eraserGroup.visible = heldKind === 'eraser';
  rig.sedativeGroup.visible = heldKind === 'sedative';

  rig.muzzleFlashMesh.visible =
    heldKind === 'revolver' && interactKind === 'shoot' && interactProgress > 0 && interactProgress < 0.24;
  if (rig.muzzleFlashMesh.visible) {
    rig.muzzleFlashMesh.rotation.z = elapsed * 42;
  }

  rig.flashlightLensMat.emissiveIntensity = flashlightOn ? 2.4 : 0.0;
  rig.flashlightThumb.position.z = flashlightOn ? -0.036 : -0.022;

  // Stride bob & idle breathing
  const moving = movingSpeed > 0.2;
  const bobRate = sprinting ? 11.4 : crouching ? 5.2 : 7.8;
  const bobAmp = moving ? (sprinting ? 0.015 : 0.0085) : 0.0018;
  const bobX = Math.sin(elapsed * bobRate * 0.5) * bobAmp * (moving ? 1.15 : 0.45);
  const bobY = Math.abs(Math.cos(elapsed * bobRate * 0.5)) * -bobAmp + Math.sin(elapsed * 1.8) * 0.0016;

  // Sprint tuck: pull item inward across torso & tilt downward
  const sprintBlend = sprinting && moving ? 1.0 : 0.0;
  const crouchBlend = crouching ? 1.0 : 0.0;
  const holsterOffset = (1 - equipAmount) * -0.18;

  // Tactile interaction reach/pull animation
  const actWave = interactProgress > 0 ? Math.sin(interactProgress * Math.PI) : 0;
  let interactX = 0;
  let interactY = 0;
  let interactZ = 0;
  let interactRotX = 0;
  let interactRotY = 0;

  if (interactKind === 'lever') {
    interactY = -actWave * 0.055;
    interactZ = -actWave * 0.06;
    interactRotX = -actWave * 0.42;
  } else if (interactKind === 'pickup') {
    interactY = -actWave * 0.045;
    interactZ = -actWave * 0.075;
    interactRotX = -actWave * 0.25;
  } else if (interactKind === 'door') {
    interactX = -actWave * 0.04;
    interactZ = -actWave * 0.085;
    interactRotY = actWave * 0.28;
  } else if (interactKind === 'throw') {
    interactY = actWave * 0.06;
    interactZ = -actWave * 0.12;
    interactRotX = actWave * 0.55;
  } else if (interactKind === 'shoot') {
    const kick = interactProgress > 0 ? Math.pow(1 - interactProgress, 2.2) : 0;
    interactY = kick * 0.048;
    interactZ = kick * 0.065;
    interactRotX = kick * 0.52;
  } else if (interactKind === 'sedative') {
    interactX = -actWave * 0.075;
    interactY = actWave * 0.05;
    interactRotX = actWave * 0.36;
  }

  rig.rightArmPivot.position.set(
    0.215 - sprintBlend * 0.065 + bobX + swayX * 0.022 + interactX,
    -0.205 - sprintBlend * 0.032 - crouchBlend * 0.012 + holsterOffset + bobY + swayY * 0.022 + interactY,
    -0.345 + sprintBlend * 0.035 + interactZ
  );

  rig.rightArmPivot.rotation.set(
    -0.06 - sprintBlend * 0.28 + swayY * 0.26 + interactRotX + (1 - equipAmount) * -0.45,
    0.09 + sprintBlend * 0.52 - swayX * 0.34 + interactRotY,
    -0.06 + sprintBlend * 0.32 - swayX * 0.18
  );
}
