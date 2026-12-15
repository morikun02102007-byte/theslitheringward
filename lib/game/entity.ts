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

/**
 * Monster 3: "The Crimson Human-Headed Great White Shark" (~3.5m muscular Great White torso
 * in slick arterial-veined #6b0505 skin with clearcoat 1.0, tall jagged dorsal fin, sweeping tail,
 * and an uncanny wide-eyed pale-red human head filled with rows of razor-sharp shark teeth).
 */
export function createCrimsonShark(textures: ProceduralTextureSet): CrimsonSharkRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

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

  const sharkBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.sharkSkinMap,
      normalMap: textures.sharkSkinNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: textures.sharkSkinRoughness,
      roughness: 0.9,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      sheen: 0.55,
      sheenRoughness: 0.3,
      sheenColor: new THREE.Color(0x991b1b),
    })
  );

  const humanHeadMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.sharkFaceMap,
      normalMap: textures.sharkFaceNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xb91c1c),
    })
  );

  const socketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x090203,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const scleraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef2f2,
    })
  );

  const pupilMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff2a2a,
    })
  ) as THREE.MeshBasicMaterial;

  const mouthInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x240306,
      roughness: 0.14,
      metalness: 0.06,
    })
  );

  const toothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe7e2d4,
      roughness: 0.25,
      metalness: 0.08,
    })
  );

  // 1. Muscular Great White Torso (~3.5m total length along Z)
  const torsoMain = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.52, 16, 12)), sharkBodyMat);
  torsoMain.scale.set(0.95, 1.04, 2.35);
  torsoMain.position.set(0, 0.48, 0.08);
  torsoMain.castShadow = true;
  torsoMain.receiveShadow = true;
  bodyPivot.add(torsoMain);

  // Muscular Neck Collar seamlessly bridging Great White torso to human head
  const neckCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.46, 0.62, 14)),
    sharkBodyMat
  );
  neckCollar.rotation.x = Math.PI / 2 - 0.14;
  neckCollar.position.set(0, 0.56, 1.02);
  neckCollar.castShadow = true;
  bodyPivot.add(neckCollar);

  // Gill Slits etched along both sides of neck
  const gillGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.34, 0.045));
  [-1, 1].forEach((side) => {
    for (let g = 0; g < 4; g++) {
      const gill = new THREE.Mesh(gillGeo, mouthInnerMat);
      gill.position.set(side * 0.44, 0.48, 0.72 - g * 0.11);
      gill.rotation.y = side * 0.18;
      gill.rotation.x = 0.12;
      bodyPivot.add(gill);
    }
  });

  // Tall Jagged Dorsal Fin (extruded shark silhouette)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.lineTo(0.28, 0.68);
  dorsalShape.lineTo(0.42, 0.52);
  dorsalShape.lineTo(0.34, 0.36);
  dorsalShape.lineTo(0.46, 0.24);
  dorsalShape.lineTo(0.48, 0);
  dorsalShape.closePath();
  const dorsalGeo = trackGeo(
    new THREE.ExtrudeGeometry(dorsalShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.014,
      bevelThickness: 0.014,
    })
  );
  dorsalGeo.rotateY(Math.PI / 2);
  dorsalGeo.translate(-0.028, 0, -0.24);

  const dorsalFin = new THREE.Mesh(dorsalGeo, sharkBodyMat);
  dorsalFin.position.set(0, 0.88, 0.05);
  dorsalFin.castShadow = true;
  bodyPivot.add(dorsalFin);

  // Swept Pectoral Fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.lineTo(0.74, -0.18);
  pecShape.lineTo(0.42, -0.34);
  pecShape.lineTo(0, -0.14);
  pecShape.closePath();
  const pecGeo = trackGeo(
    new THREE.ExtrudeGeometry(pecShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.01,
      bevelThickness: 0.01,
    })
  );

  [-1, 1].forEach((side) => {
    const pec = new THREE.Mesh(pecGeo, sharkBodyMat);
    pec.position.set(side * 0.42, 0.32, 0.44);
    pec.rotation.order = 'YXZ';
    pec.rotation.y = side === 1 ? -0.45 : Math.PI + 0.45;
    pec.rotation.z = side * -0.22;
    pec.rotation.x = Math.PI / 2 - 0.25;
    pec.castShadow = true;
    bodyPivot.add(pec);
  });

  // 2. Articulated Muscular Tail + Crescent Caudal Fin
  const tailMid = new THREE.Group();
  tailMid.position.set(0, 0.48, -0.95);
  bodyPivot.add(tailMid);

  const tailMidMesh = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.36, 1.05, 12)),
    sharkBodyMat
  );
  tailMidMesh.rotation.x = -Math.PI / 2;
  tailMidMesh.position.set(0, 0, -0.42);
  tailMidMesh.scale.set(0.82, 1.0, 1.08);
  tailMidMesh.castShadow = true;
  tailMid.add(tailMidMesh);

  const tailEnd = new THREE.Group();
  tailEnd.position.set(0, 0, -0.88);
  tailMid.add(tailEnd);

  const caudalShape = new THREE.Shape();
  caudalShape.moveTo(0, 0);
  caudalShape.lineTo(0.38, 0.64);
  caudalShape.lineTo(0.2, 0.06);
  caudalShape.lineTo(0.32, -0.48);
  caudalShape.lineTo(0, -0.05);
  caudalShape.closePath();
  const caudalGeo = trackGeo(
    new THREE.ExtrudeGeometry(caudalShape, {
      depth: 0.045,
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

  // 3. Uncanny Distorted Pale-Red Human Head grafted onto the Shark Neck
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.64, 1.24);
  bodyPivot.add(headGroup);

  const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 14, 12)), humanHeadMat);
  skull.scale.set(0.92, 1.18, 1.05);
  skull.position.set(0, 0.08, 0.06);
  skull.castShadow = true;
  headGroup.add(skull);

  // Prominent creased human brow & cheekbones
  const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.1, 0.26)), humanHeadMat);
  brow.position.set(0, 0.24, 0.26);
  headGroup.add(brow);

  // Wide unblinking bulging eyes with tiny hyper-reflective pupils
  const eyeSocketGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 10));
  const scleraGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 10));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.018, 8, 8));

  [-1, 1].forEach((side) => {
    const socket = new THREE.Mesh(eyeSocketGeo, socketMat);
    socket.scale.set(1.08, 1.15, 0.55);
    socket.position.set(side * 0.145, 0.15, 0.34);
    headGroup.add(socket);

    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.position.set(side * 0.145, 0.15, 0.356);
    headGroup.add(sclera);

    const pupil = new THREE.Mesh(pupilGeo, pupilMaterial);
    pupil.position.set(side * 0.145, 0.15, 0.422);
    headGroup.add(pupil);
  });

  // Dark Stretched Maw Cavity
  const maw = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.21, 0.17, 0.34, 10)),
    mouthInnerMat
  );
  maw.rotation.x = Math.PI / 2;
  maw.position.set(0, -0.06, 0.24);
  headGroup.add(maw);

  // Double rows of Razor-Sharp Great White Shark Teeth (Upper Jaw)
  const bigToothGeo = trackGeo(new THREE.ConeGeometry(0.024, 0.095, 4));
  const innerToothGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.072, 4));
  for (let t = -4; t <= 4; t++) {
    const tooth = new THREE.Mesh(bigToothGeo, toothMat);
    tooth.position.set(t * 0.044, -0.005, 0.42 - Math.abs(t) * 0.018);
    tooth.rotation.x = Math.PI;
    headGroup.add(tooth);

    if (Math.abs(t) <= 3) {
      const inner = new THREE.Mesh(innerToothGeo, toothMat);
      inner.position.set(t * 0.042, 0.012, 0.375 - Math.abs(t) * 0.016);
      inner.rotation.x = Math.PI - 0.18;
      headGroup.add(inner);
    }
  }

  // Hinged Stretched Lipless Human-Shark Lower Jaw
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.08, 0.14);
  headGroup.add(jawPivot);

  const lowerJaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.13, 0.34)), humanHeadMat);
  lowerJaw.position.set(0, -0.09, 0.15);
  lowerJaw.castShadow = true;
  jawPivot.add(lowerJaw);

  const chin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), humanHeadMat);
  chin.scale.set(1.05, 0.85, 0.95);
  chin.position.set(0, -0.13, 0.25);
  jawPivot.add(chin);

  for (let t = -4; t <= 4; t++) {
    const tooth = new THREE.Mesh(bigToothGeo, toothMat);
    tooth.position.set(t * 0.042, -0.01, 0.31 - Math.abs(t) * 0.016);
    jawPivot.add(tooth);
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
    },
  };
}

/**
 * Animates The Crimson Human-Headed Great White Shark:
 * - submergeAmount: 1.0 = half-submerged dorsal fin + eyes stalking through the linoleum floor;
 *   0.0 = breached into mid-air during violent lunge or jumpscare.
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
  const swimFreq = isBreaching ? 15.5 : 4.2 + speed * 1.4;
  const phase = elapsed * swimFreq;

  // Vertical submerge / breach body offset
  const baseBodyY = THREE.MathUtils.lerp(0.68, -0.62, Math.max(0, Math.min(1, submergeAmount)));
  const heave = isBreaching ? Math.sin(phase * 0.65) * 0.12 : Math.sin(phase * 0.5) * 0.025;
  rig.bodyPivot.position.y = baseBodyY + heave;
  rig.bodyPivot.rotation.x = pitchAngle;
  rig.bodyPivot.rotation.z = isBreaching ? Math.sin(phase) * 0.14 : Math.sin(phase * 0.5) * 0.04;

  // Powerful Great White tail sweep
  const tailAmp = isBreaching ? 0.38 : 0.22;
  rig.tailMid.rotation.y = Math.sin(phase) * tailAmp;
  rig.tailEnd.rotation.y = Math.sin(phase - 0.85) * (tailAmp * 1.35);

  // Unblinking human head locks onto player + violent jaw snap when breaching
  rig.headGroup.lookAt(playerWorldX, playerWorldY, playerWorldZ);
  const sharkStartle = isBreaching ? Math.max(0, Math.sin(elapsed * 25)) : 0;
  rig.headGroup.scale.set(1 + sharkStartle * 0.11, 1 + sharkStartle * 0.16, 1 + sharkStartle * 0.11);
  rig.pupilMaterial.color.setHex(isBreaching ? 0xff2038 : 0xd7f7ff);
  const jawTarget = isBreaching
    ? 0.72 + Math.abs(Math.sin(elapsed * 22)) * 0.38
    : 0.12 + Math.sin(elapsed * 2.8) * 0.04;
  rig.jawPivot.rotation.x += (jawTarget - rig.jawPivot.rotation.x) * 0.26;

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
 * Renders all 32 sleek blood-red Great White bodies (with tall jagged dorsal fins &
 * GPU sinusoidal tail-swish) + 32 synced pale-red staring human heads + 32 water ripples
 * in just 3 draw calls total for locked 60 FPS on mobile and Vercel.
 */
export function createCrimsonSharkSwarm(textures: ProceduralTextureSet): CrimsonSharkSwarmRig {
  const root = new THREE.Group();
  const bodyParts: THREE.BufferGeometry[] = [];
  const headParts: THREE.BufferGeometry[] = [];

  // --- 1. Merged Shark Body Geometry (origin at bottom/waterline center; neck at (0, 0.64, 1.24)) ---
  const torso = new THREE.SphereGeometry(0.52, 12, 9);
  torso.scale(0.95, 1.04, 2.35);
  torso.translate(0, 0.48, 0.08);
  bodyParts.push(prepareMergedPart(torso, 1.0, 1.0, 1.0));

  const collar = new THREE.CylinderGeometry(0.32, 0.46, 0.62, 10);
  collar.rotateX(Math.PI / 2 - 0.14);
  collar.translate(0, 0.56, 1.02);
  bodyParts.push(prepareMergedPart(collar, 0.96, 0.92, 0.92));

  // Tall Jagged Dorsal Fin (slices clearly above water even when submerged)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.lineTo(0.28, 0.72);
  dorsalShape.lineTo(0.42, 0.55);
  dorsalShape.lineTo(0.34, 0.38);
  dorsalShape.lineTo(0.46, 0.25);
  dorsalShape.lineTo(0.48, 0);
  dorsalShape.closePath();
  const dorsal = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.055,
    bevelEnabled: false,
    steps: 1,
  });
  dorsal.rotateY(Math.PI / 2);
  dorsal.translate(-0.028, 0.88, -0.19);
  bodyParts.push(prepareMergedPart(dorsal, 0.92, 0.86, 0.86));

  // Swept Pectoral Fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.lineTo(0.74, -0.18);
  pecShape.lineTo(0.42, -0.34);
  pecShape.lineTo(0, -0.14);
  pecShape.closePath();
  [-1, 1].forEach((side) => {
    const pec = new THREE.ExtrudeGeometry(pecShape, {
      depth: 0.04,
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
    m.compose(new THREE.Vector3(side * 0.42, 0.32, 0.44), q, new THREE.Vector3(1, 1, 1));
    pec.applyMatrix4(m);
    bodyParts.push(prepareMergedPart(pec, 0.88, 0.82, 0.82));
  });

  // Gill Slits along neck
  [-1, 1].forEach((side) => {
    for (let g = 0; g < 4; g++) {
      const gill = new THREE.BoxGeometry(0.03, 0.32, 0.042);
      gill.rotateY(side * 0.18);
      gill.rotateX(0.12);
      gill.translate(side * 0.44, 0.48, 0.72 - g * 0.11);
      bodyParts.push(prepareMergedPart(gill, 0.18, 0.04, 0.05));
    }
  });

  // Muscular Tail Stalk + Crescent Caudal Fin
  const tailCone = new THREE.ConeGeometry(0.36, 1.05, 10);
  tailCone.rotateX(-Math.PI / 2);
  tailCone.scale(0.82, 1.0, 1.08);
  tailCone.translate(0, 0.48, -1.36);
  bodyParts.push(prepareMergedPart(tailCone, 0.95, 0.92, 0.92));

  const caudalShape = new THREE.Shape();
  caudalShape.moveTo(0, 0);
  caudalShape.lineTo(0.38, 0.66);
  caudalShape.lineTo(0.2, 0.06);
  caudalShape.lineTo(0.32, -0.48);
  caudalShape.lineTo(0, -0.05);
  caudalShape.closePath();
  const caudal = new THREE.ExtrudeGeometry(caudalShape, {
    depth: 0.045,
    bevelEnabled: false,
    steps: 1,
  });
  caudal.rotateY(Math.PI / 2);
  caudal.translate(-0.022, 0.48, -1.84);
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
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures.sharkSkinRoughness,
    roughness: 0.34,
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
  bodyMat.customProgramCacheKey = () => 'shark_swarm_body_v1';

  const bodyMesh = new THREE.InstancedMesh(mergedBodyGeo, bodyMat, SHARK_SWARM_COUNT);
  bodyMesh.frustumCulled = false;
  bodyMesh.castShadow = false;
  bodyMesh.receiveShadow = false;
  root.add(bodyMesh);

  // --- 2. Merged Distorted Pale-Red Human Head Geometry (neck pivot at origin) ---
  // aPartKind: 0 = textured pale-red skin, 1 = staring white sclera, 2 = crimson pupil, 3 = teeth/sockets/maw
  const skull = new THREE.SphereGeometry(0.34, 12, 9);
  skull.scale(0.92, 1.18, 1.05);
  skull.translate(0, 0.08, 0.06);
  headParts.push(prepareMergedPart(skull, 1.0, 1.0, 1.0, 0.0));

  const brow = new THREE.BoxGeometry(0.5, 0.1, 0.26);
  brow.translate(0, 0.24, 0.26);
  headParts.push(prepareMergedPart(brow, 0.94, 0.9, 0.9, 0.0));

  [-1, 1].forEach((side) => {
    const socket = new THREE.SphereGeometry(0.085, 8, 7);
    socket.scale(1.08, 1.15, 0.55);
    socket.translate(side * 0.145, 0.15, 0.34);
    headParts.push(prepareMergedPart(socket, 0.06, 0.015, 0.02, 3.0));

    const sclera = new THREE.SphereGeometry(0.068, 8, 7);
    sclera.translate(side * 0.145, 0.15, 0.356);
    headParts.push(prepareMergedPart(sclera, 0.98, 0.92, 0.92, 1.0));

    const pupil = new THREE.SphereGeometry(0.019, 6, 6);
    pupil.translate(side * 0.145, 0.15, 0.422);
    headParts.push(prepareMergedPart(pupil, 1.0, 0.14, 0.14, 2.0));
  });

  const maw = new THREE.CylinderGeometry(0.21, 0.17, 0.34, 8);
  maw.rotateX(Math.PI / 2);
  maw.translate(0, -0.06, 0.24);
  headParts.push(prepareMergedPart(maw, 0.11, 0.015, 0.025, 3.0));

  const lowerJaw = new THREE.BoxGeometry(0.4, 0.13, 0.34);
  lowerJaw.rotateX(0.32);
  lowerJaw.translate(0, -0.18, 0.27);
  headParts.push(prepareMergedPart(lowerJaw, 0.92, 0.88, 0.88, 0.0));

  const chin = new THREE.SphereGeometry(0.16, 8, 7);
  chin.scale(1.05, 0.85, 0.95);
  chin.translate(0, -0.22, 0.36);
  headParts.push(prepareMergedPart(chin, 0.92, 0.88, 0.88, 0.0));

  // Double rows of razor-sharp shark teeth
  for (let t = -4; t <= 4; t++) {
    const upTooth = new THREE.ConeGeometry(0.024, 0.095, 4);
    upTooth.rotateX(Math.PI);
    upTooth.translate(t * 0.044, -0.005, 0.42 - Math.abs(t) * 0.018);
    headParts.push(prepareMergedPart(upTooth, 0.93, 0.9, 0.82, 3.0));

    const lowTooth = new THREE.ConeGeometry(0.022, 0.088, 4);
    lowTooth.rotateX(0.28);
    lowTooth.translate(t * 0.042, -0.12, 0.41 - Math.abs(t) * 0.016);
    headParts.push(prepareMergedPart(lowTooth, 0.93, 0.9, 0.82, 3.0));
  }

  const mergedHeadGeo = BufferGeometryUtils.mergeGeometries(headParts, false);
  headParts.forEach((g) => g.dispose());
  if (!mergedHeadGeo) {
    throw new Error('Failed to merge Crimson Shark head geometries');
  }

  const headMat = new THREE.MeshStandardMaterial({
    map: textures.sharkFaceMap,
    normalMap: textures.sharkFaceNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.36,
    metalness: 0.04,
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
  totalEmissiveRadiance += vColor.rgb * (vPartKind > 1.5 ? 0.92 : 0.28);
}`
      );
  };
  headMat.customProgramCacheKey = () => 'shark_swarm_head_v1';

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

  // Synced Staring Pale-Red Human Head at neck pivot (0, 0.64, 1.24)
  _swarmHeadLocal.set(0, 0.64 * scale, 1.24 * scale).applyQuaternion(_swarmQuat).add(_swarmPos);
  _swarmHeadEuler.set(
    pitch * 0.55 + headPitch,
    yaw + yawSwish + headYawDiff,
    roll * 0.5,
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

/**
 * Entity 09-D: Blood-Thirsty Human-Eyed Piranha Swarm (70 Fish = 1 InstancedMesh Draw Call).
 * Grotesque ~0.35m razor-toothed metallic-crimson Piranhas with oversized bloodshot human eyeballs
 * and fast GPU darting tail wiggle (Math.sin(time * 18 + i)).
 */
export function createPiranhaSwarm(textures: ProceduralTextureSet): PiranhaSwarmRig {
  const root = new THREE.Group();
  const parts: THREE.BufferGeometry[] = [];

  // aPartKind:
  // 0.0 = metallic-crimson body & fins
  // 1.0 = oversized bloodshot human sclera
  // 2.0 = razor-sharp ivory teeth
  // 3.0 = dark eye socket / mouth maw
  // 4.0 = staring dark-crimson human iris & pupil

  // 1. Deep-Bellied Razor-Finned Metallic-Crimson Torso (canonical ~1.0m length, scaled by ~0.35)
  const body = new THREE.SphereGeometry(0.18, 9, 7);
  body.scale(0.64, 1.18, 1.95);
  body.translate(0, 0, -0.02);
  parts.push(prepareMergedPart(body, 0.92, 0.13, 0.17, 0.0));

  // Heavy Bulldog Cranium & Protruding Underslung Jaw
  const snout = new THREE.SphereGeometry(0.125, 8, 7);
  snout.scale(0.78, 0.92, 1.05);
  snout.translate(0, 0.02, 0.24);
  parts.push(prepareMergedPart(snout, 0.85, 0.11, 0.15, 0.0));

  const lowerJaw = new THREE.BoxGeometry(0.145, 0.072, 0.19);
  lowerJaw.rotateX(0.32);
  lowerJaw.translate(0, -0.075, 0.28);
  parts.push(prepareMergedPart(lowerJaw, 0.78, 0.1, 0.14, 0.0));

  // Dark Gaping Mouth Cavity
  const maw = new THREE.CylinderGeometry(0.068, 0.055, 0.14, 7);
  maw.rotateX(Math.PI / 2);
  maw.translate(0, -0.022, 0.27);
  parts.push(prepareMergedPart(maw, 0.1, 0.015, 0.025, 3.0));

  // Jagged Crimson-Black Dorsal Fin
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.lineTo(0.08, 0.18);
  dorsalShape.lineTo(0.16, 0.11);
  dorsalShape.lineTo(0.22, 0.15);
  dorsalShape.lineTo(0.26, 0);
  dorsalShape.closePath();
  const dorsal = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.016,
    bevelEnabled: false,
    steps: 1,
  });
  dorsal.rotateY(Math.PI / 2);
  dorsal.translate(-0.008, 0.17, 0.06);
  parts.push(prepareMergedPart(dorsal, 0.62, 0.06, 0.09, 0.0));

  // Forked Caudal Tail Fin (whips rapidly via aSwimState)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(0.18, 0.19);
  tailShape.lineTo(0.09, 0.01);
  tailShape.lineTo(0.17, -0.17);
  tailShape.lineTo(0, -0.02);
  tailShape.closePath();
  const tail = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.014,
    bevelEnabled: false,
    steps: 1,
  });
  tail.rotateY(Math.PI / 2);
  tail.translate(-0.007, 0.0, -0.34);
  parts.push(prepareMergedPart(tail, 0.65, 0.07, 0.11, 0.0));

  // Swept Pectoral Fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.lineTo(0.16, -0.05);
  pecShape.lineTo(0.08, -0.11);
  pecShape.lineTo(0, -0.05);
  pecShape.closePath();
  [-1, 1].forEach((side) => {
    const pec = new THREE.ExtrudeGeometry(pecShape, {
      depth: 0.012,
      bevelEnabled: false,
      steps: 1,
    });
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        Math.PI / 2 - 0.2,
        side === 1 ? -0.42 : Math.PI + 0.42,
        side * -0.25,
        'YXZ'
      )
    );
    m.compose(new THREE.Vector3(side * 0.095, -0.05, 0.08), q, new THREE.Vector3(1, 1, 1));
    pec.applyMatrix4(m);
    parts.push(prepareMergedPart(pec, 0.68, 0.08, 0.12, 0.0));
  });

  // Interlocking Razor-Sharp Piranha Teeth (Upper & Lower Jaws)
  for (let t = -2; t <= 2; t++) {
    const upTooth = new THREE.ConeGeometry(0.013, 0.052, 4);
    upTooth.rotateX(Math.PI);
    upTooth.translate(t * 0.028, 0.002, 0.35 - Math.abs(t) * 0.012);
    parts.push(prepareMergedPart(upTooth, 0.96, 0.94, 0.87, 2.0));

    const lowTooth = new THREE.ConeGeometry(0.013, 0.052, 4);
    lowTooth.rotateX(0.3);
    lowTooth.translate(t * 0.028, -0.048, 0.365 - Math.abs(t) * 0.012);
    parts.push(prepareMergedPart(lowTooth, 0.96, 0.94, 0.87, 2.0));
  }

  // Oversized Staring Bloodshot Human Eyeballs (grotesque & disproportionately large)
  [-1, 1].forEach((side) => {
    const socket = new THREE.SphereGeometry(0.064, 7, 6);
    socket.scale(0.8, 1.05, 0.72);
    socket.translate(side * 0.082, 0.068, 0.25);
    parts.push(prepareMergedPart(socket, 0.12, 0.015, 0.02, 3.0));

    const sclera = new THREE.SphereGeometry(0.056, 8, 7);
    sclera.translate(side * 0.094, 0.072, 0.262);
    parts.push(prepareMergedPart(sclera, 0.98, 0.86, 0.86, 1.0));

    const iris = new THREE.SphereGeometry(0.027, 6, 6);
    iris.translate(side * 0.122, 0.074, 0.292);
    parts.push(prepareMergedPart(iris, 0.78, 0.06, 0.06, 4.0));

    const pupil = new THREE.SphereGeometry(0.014, 5, 5);
    pupil.translate(side * 0.132, 0.074, 0.304);
    parts.push(prepareMergedPart(pupil, 0.02, 0.005, 0.005, 4.0));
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

  const piranhaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: textures.sharkSkinNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.24,
    metalness: 0.56,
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
float pTail = clamp((0.10 - transformed.z) / 0.58, 0.0, 1.0);
transformed.x += sin(aSwimState.x + max(0.0, 0.10 - transformed.z) * 6.2) * aSwimState.y * pTail * pTail;`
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
  float vein = smoothstep(0.68, 0.96, abs(sin(vLocalPos.x * 110.0 + sin(vLocalPos.y * 85.0) * 2.4)));
  diffuseColor.rgb = mix(vColor.rgb, vec3(0.78, 0.07, 0.09), vein * 0.65);
} else if (vPartKind > 1.5) {
  diffuseColor.rgb = vColor.rgb;
}`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
if (vPartKind > 0.75 && vPartKind < 1.5) {
  totalEmissiveRadiance += diffuseColor.rgb * 0.24;
} else if (vPartKind > 3.5) {
  totalEmissiveRadiance += vColor.rgb * 0.55;
}`
      );
  };
  piranhaMat.customProgramCacheKey = () => 'piranha_swarm_v1';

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
  const swarmStartle = 1 + Math.max(0, Math.sin(swimPhase * 1.7 + index * 0.35)) * 0.08 * tailAmp;
  _swarmPos.set(x, y, z);
  _swarmEuler.set(pitch, yaw + dartYaw, roll, 'YXZ');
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
