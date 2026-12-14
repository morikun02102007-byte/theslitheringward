import * as THREE from 'three';
import {
  AmbulancePlacement,
  CHUNK_COUNT,
  getChunkCoords,
  HospitalDoorPlacement,
  HospitalPropPlacement,
  MirrorPlacement,
  PineTreePlacement,
  StreetLampPlacement,
  WallPosterPlacement,
} from './maze';
import { ensureAoUv1, ProceduralTextureSet } from './textures';
import { GeneratorPlacement, PropCollider, WorldItemKind } from './types';

export interface DoorInstance {
  group: THREE.Group;
  doorPivot: THREE.Group;
  x: number;
  z: number;
  orientation: 'ns' | 'ew';
  isOpen: boolean;
  targetAngle: number;
  currentAngle: number;
  bashDelay: number;
  doorCollider: PropCollider;
}

export interface WorldItemInstance {
  id: string;
  kind: WorldItemKind;
  group: THREE.Group;
  floatingPart: THREE.Group;
  glintLight: THREE.PointLight | null;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface PowerGeneratorRig {
  index: number;
  x: number;
  z: number;
  lit: boolean;
  leverAngle: number;
  group: THREE.Group;
  leverPivot: THREE.Group;
  statusBulbMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
}

export interface CompoundMainGateRig {
  group: THREE.Group;
  signMesh: THREE.Mesh;
  signMaterial: THREE.MeshStandardMaterial;
  generatorLeds: THREE.Mesh[];
  masterKeyLed: THREE.Mesh;
  ledLockedMat: THREE.MeshStandardMaterial;
  ledUnlockedMat: THREE.MeshStandardMaterial;
  ledKeyGoldMat: THREE.MeshStandardMaterial;
  exitLight: THREE.PointLight;
  floodLightL: THREE.SpotLight;
  floodLightR: THREE.SpotLight;
  floodBulbMat: THREE.MeshStandardMaterial;
  gateLeftPivot: THREE.Group;
  gateRightPivot: THREE.Group;
  gateLeft: THREE.Mesh;
  gateRight: THREE.Mesh;
  dispose: () => void;
}

export interface AmbulanceHideZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ExitDoorRig {
  group: THREE.Group;
  signMesh: THREE.Mesh;
  signMaterial: THREE.MeshStandardMaterial;
  fuseLeds: THREE.Mesh[];
  ledLockedMat: THREE.MeshStandardMaterial;
  ledUnlockedMat: THREE.MeshStandardMaterial;
  exitLight: THREE.PointLight;
  dispose: () => void;
}

export interface LockerInstance {
  group: THREE.Group;
  doorPivot: THREE.Group;
  x: number;
  z: number;
  restAngle: number;
  currentAngle: number;
}

export interface ChairInstance {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  baseRotY: number;
  x: number;
  z: number;
}

export interface DynamicObstacle {
  group: THREE.Group;
  kind: 'wheelchair' | 'iv_stand' | 'chair';
  x: number;
  z: number;
  baseX: number;
  baseZ: number;
  rotY: number;
  vx: number;
  vz: number;
  vRot: number;
  tiltX: number;
  tiltZ: number;
  knocked: boolean;
  colliderIdx: number;
}

export interface MirrorInstance {
  group: THREE.Group;
  reflectionMesh: THREE.Mesh;
  reflectionMat: THREE.MeshBasicMaterial;
  kind: 'shark' | 'centipede';
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  flashTimer: number;
  cooldownUntil: number;
}

export interface HospitalPropsResult {
  group: THREE.Group;
  colliders: PropCollider[];
  lockers: LockerInstance[];
  chairs: ChairInstance[];
  obstacles: DynamicObstacle[];
  mirrors: MirrorInstance[];
  dispose: () => void;
}

function makeRotatedAABB(
  cx: number,
  cz: number,
  halfW: number,
  halfD: number,
  rotY: number,
  height: number,
  blocksSight: boolean
): PropCollider {
  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  const rx = halfW * cos + halfD * sin;
  const rz = halfW * sin + halfD * cos;
  return {
    minX: cx - rx,
    maxX: cx + rx,
    minZ: cz - rz,
    maxZ: cz + rz,
    height,
    blocksSight,
  };
}

/**
 * Builds all procedural 3D hospital props (beds, desks, wheelchairs, IV stands,
 * privacy curtains, hinged metal lockers, chairs, wall signs) with grounded pivots
 * and shadow casting enabled.
 */
export function buildHospitalProps(
  placements: HospitalPropPlacement[],
  signs: { x: number; z: number; rotationY: number; signIndex: number }[],
  textures: ProceduralTextureSet,
  posters: WallPosterPlacement[] = [],
  mirrorPlacements: MirrorPlacement[] = []
): HospitalPropsResult {
  const group = new THREE.Group();
  const colliders: PropCollider[] = [];
  const lockers: LockerInstance[] = [];
  const chairs: ChairInstance[] = [];
  const obstacles: DynamicObstacle[] = [];
  const mirrors: MirrorInstance[] = [];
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

  // Full PBR materials with Normal, Roughness, Metalness, AO & Clearcoat contrast
  const rustFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rustMetalMap,
      normalMap: textures.rustMetalNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.rustMetalRoughness,
      metalnessMap: textures.rustMetalMetalness,
      aoMap: textures.rustMetalAo,
      aoMapIntensity: 0.8,
      roughness: 1.0,
      metalness: 0.85,
    })
  );

  const lockerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.lockerMap,
      normalMap: textures.lockerNormal,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: textures.lockerRoughness,
      metalnessMap: textures.lockerMetalness,
      aoMap: textures.lockerAo,
      aoMapIntensity: 0.9,
      roughness: 1.0,
      metalness: 0.85,
    })
  );

  const lockerInsideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x101514,
      roughness: 0.9,
      metalness: 0.15,
    })
  );

  const chromeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb7c2c4,
      roughness: 0.18,
      metalness: 0.94,
      clearcoat: 0.45,
      clearcoatRoughness: 0.12,
    })
  );

  const mattressMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.mattressMap,
      normalMap: textures.mattressNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const blanketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x62746c,
      roughness: 0.94,
      metalness: 0.02,
    })
  );

  const deskBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x45524c,
      roughness: 0.72,
      metalness: 0.14,
    })
  );

  const deskTopMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc2c7bd,
      roughness: 0.36,
      metalness: 0.08,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
    })
  );

  const wheelRubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1d1c,
      roughness: 0.85,
      metalness: 0.06,
    })
  );

  const seatVinylMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f3b38,
      roughness: 0.56,
      metalness: 0.1,
    })
  );

  const salineBagMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc9e9f2,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.68,
    })
  );

  const curtainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.curtainMap,
      normalMap: textures.curtainNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = trackMat(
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
  const addShadowPlane = (parent: THREE.Group, sx: number, sz: number, y = 0.015) => {
    const s = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    s.position.set(0, y, 0);
    s.scale.set(sx, 1, sz);
    parent.add(s);
  };

  // Shared Geometries
  const bedLegGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6));
  const bedFrameGeo = trackGeo(new THREE.BoxGeometry(1.06, 0.08, 2.08));
  const bedHeadGeo = trackGeo(new THREE.BoxGeometry(1.08, 0.72, 0.06));
  const bedFootGeo = trackGeo(new THREE.BoxGeometry(1.08, 0.54, 0.06));
  const mattressGeo = trackGeo(new THREE.BoxGeometry(0.98, 0.18, 1.96));
  const pillowGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.11, 0.34));
  const blanketGeo = trackGeo(new THREE.BoxGeometry(1.0, 0.2, 1.12));

  const deskBaseGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.96, 0.86));
  const deskCounterGeo = trackGeo(new THREE.BoxGeometry(2.24, 0.08, 1.0));
  const deskMonitorGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.34, 0.06));
  const deskStandGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.14));

  const wcSeatGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.06, 0.48));
  const wcBackGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.5, 0.06));
  const wcWheelGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.025, 8, 18));
  const wcAxleGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6));

  const ivBaseGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.06, 6));
  const ivPoleGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 1.95, 8));
  const ivHookGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.025, 0.025));
  const ivBagGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.22, 0.05));

  const curtainRodGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 2.35, 8));
  const curtainFabricGeo = trackGeo(new THREE.PlaneGeometry(2.2, 2.15));

  // Locker geometries (3-part cabinet + hinged door + handle)
  const lockerBackGeo = trackGeo(new THREE.BoxGeometry(0.68, 2.02, 0.04));
  const lockerSideGeo = trackGeo(new THREE.BoxGeometry(0.04, 2.02, 0.56));
  const lockerTopBotGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.04, 0.56));
  const lockerCavityGeo = trackGeo(new THREE.BoxGeometry(0.58, 1.9, 0.46));
  const lockerDoorGeo = trackGeo(new THREE.BoxGeometry(0.6, 1.94, 0.035));
  const lockerHandleGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.16, 0.04));

  // Chair geometries (4 legs + seat + backrest)
  const chairLegGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.45, 6));
  const chairSeatGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.06, 0.46));
  const chairBackPostGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6));
  const chairBackGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.05));

  for (const p of placements) {
    const obj = new THREE.Group();
    obj.position.set(p.x, 0, p.z);
    obj.rotation.y = p.rotationY;

    if (p.kind === 'bed') {
      const legOffsets = [
        [-0.46, 0.225, -0.94],
        [0.46, 0.225, -0.94],
        [-0.46, 0.225, 0.94],
        [0.46, 0.225, 0.94],
      ];
      legOffsets.forEach(([lx, ly, lz]) => {
        const leg = new THREE.Mesh(bedLegGeo, rustFrameMat);
        leg.position.set(lx, ly, lz);
        leg.castShadow = true;
        obj.add(leg);
      });

      const frame = new THREE.Mesh(bedFrameGeo, rustFrameMat);
      frame.position.set(0, 0.46, 0);
      frame.castShadow = true;
      frame.receiveShadow = true;
      obj.add(frame);

      const headboard = new THREE.Mesh(bedHeadGeo, rustFrameMat);
      headboard.position.set(0, 0.78, -1.02);
      headboard.castShadow = true;
      headboard.receiveShadow = true;
      obj.add(headboard);

      const footboard = new THREE.Mesh(bedFootGeo, rustFrameMat);
      footboard.position.set(0, 0.68, 1.02);
      footboard.castShadow = true;
      footboard.receiveShadow = true;
      obj.add(footboard);

      const mattress = new THREE.Mesh(mattressGeo, mattressMat);
      mattress.position.set(0, 0.59, 0);
      mattress.castShadow = true;
      mattress.receiveShadow = true;
      obj.add(mattress);

      const pillow = new THREE.Mesh(pillowGeo, mattressMat);
      pillow.position.set(0, 0.71, -0.72);
      pillow.rotation.x = 0.14;
      pillow.castShadow = true;
      obj.add(pillow);

      const blanket = new THREE.Mesh(blanketGeo, blanketMat);
      blanket.position.set(0, 0.6, 0.36);
      blanket.castShadow = true;
      obj.add(blanket);

      addShadowPlane(obj, 1.55, 2.55);
      colliders.push(makeRotatedAABB(p.x, p.z, 0.56, 1.08, p.rotationY, 1.12, true));
    } else if (p.kind === 'desk') {
      const base = new THREE.Mesh(deskBaseGeo, deskBodyMat);
      base.position.set(0, 0.48, 0);
      base.castShadow = true;
      base.receiveShadow = true;
      obj.add(base);

      const counter = new THREE.Mesh(deskCounterGeo, deskTopMat);
      counter.position.set(0, 1.0, 0);
      counter.castShadow = true;
      counter.receiveShadow = true;
      obj.add(counter);

      const stand = new THREE.Mesh(deskStandGeo, wheelRubberMat);
      stand.position.set(-0.62, 1.11, -0.15);
      stand.castShadow = true;
      obj.add(stand);

      const monitor = new THREE.Mesh(deskMonitorGeo, wheelRubberMat);
      monitor.position.set(-0.62, 1.32, -0.15);
      monitor.rotation.y = 0.25;
      monitor.castShadow = true;
      obj.add(monitor);

      addShadowPlane(obj, 2.55, 1.35);
      colliders.push(makeRotatedAABB(p.x, p.z, 1.12, 0.5, p.rotationY, 1.08, true));
    } else if (p.kind === 'wheelchair') {
      const wcRig = new THREE.Group();
      wcRig.position.set(0, 0.32, 0);
      wcRig.rotation.z = Math.PI * 0.44;
      wcRig.rotation.x = 0.22;
      obj.add(wcRig);

      const seat = new THREE.Mesh(wcSeatGeo, seatVinylMat);
      seat.castShadow = true;
      wcRig.add(seat);

      const back = new THREE.Mesh(wcBackGeo, seatVinylMat);
      back.position.set(0, 0.26, -0.22);
      back.castShadow = true;
      wcRig.add(back);

      const axle = new THREE.Mesh(wcAxleGeo, chromeMat);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, -0.04, -0.05);
      axle.castShadow = true;
      wcRig.add(axle);

      const wheelL = new THREE.Mesh(wcWheelGeo, wheelRubberMat);
      wheelL.rotation.y = Math.PI / 2;
      wheelL.position.set(-0.31, -0.04, -0.05);
      wheelL.castShadow = true;
      wcRig.add(wheelL);

      const wheelR = new THREE.Mesh(wcWheelGeo, wheelRubberMat);
      wheelR.rotation.y = Math.PI / 2;
      wheelR.position.set(0.31, -0.04, -0.05);
      wheelR.castShadow = true;
      wcRig.add(wheelR);

      addShadowPlane(obj, 1.05, 1.05);
      const cIdx = colliders.length;
      colliders.push(makeRotatedAABB(p.x, p.z, 0.44, 0.44, p.rotationY, 0.68, false));
      obstacles.push({
        group: obj,
        kind: 'wheelchair',
        x: p.x,
        z: p.z,
        baseX: p.x,
        baseZ: p.z,
        rotY: p.rotationY,
        vx: 0,
        vz: 0,
        vRot: 0,
        tiltX: 0,
        tiltZ: 0,
        knocked: false,
        colliderIdx: cIdx,
      });
    } else if (p.kind === 'iv_stand') {
      const base = new THREE.Mesh(ivBaseGeo, chromeMat);
      base.position.set(0, 0.03, 0);
      base.castShadow = true;
      obj.add(base);

      const pole = new THREE.Mesh(ivPoleGeo, chromeMat);
      pole.position.set(0, 1.0, 0);
      pole.castShadow = true;
      obj.add(pole);

      const hook = new THREE.Mesh(ivHookGeo, chromeMat);
      hook.position.set(0, 1.96, 0);
      hook.castShadow = true;
      obj.add(hook);

      const bag = new THREE.Mesh(ivBagGeo, salineBagMat);
      bag.position.set(0.12, 1.78, 0);
      obj.add(bag);

      addShadowPlane(obj, 0.72, 0.72);
      const cIdx = colliders.length;
      colliders.push(makeRotatedAABB(p.x, p.z, 0.24, 0.24, 0, 1.98, false));
      obstacles.push({
        group: obj,
        kind: 'iv_stand',
        x: p.x,
        z: p.z,
        baseX: p.x,
        baseZ: p.z,
        rotY: p.rotationY,
        vx: 0,
        vz: 0,
        vRot: 0,
        tiltX: 0,
        tiltZ: 0,
        knocked: false,
        colliderIdx: cIdx,
      });
    } else if (p.kind === 'curtain') {
      const rod = new THREE.Mesh(curtainRodGeo, chromeMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 2.75, 0);
      obj.add(rod);

      const fabric = new THREE.Mesh(curtainFabricGeo, curtainMat);
      fabric.position.set(0, 1.65, 0);
      fabric.castShadow = true;
      fabric.receiveShadow = true;
      obj.add(fabric);
    } else if (p.kind === 'locker') {
      // Multi-part tall hospital metal locker with hinged door for poltergeist slams
      const back = new THREE.Mesh(lockerBackGeo, lockerMat);
      back.position.set(0, 1.01, -0.26);
      back.castShadow = true;
      back.receiveShadow = true;
      obj.add(back);

      const leftSide = new THREE.Mesh(lockerSideGeo, lockerMat);
      leftSide.position.set(-0.32, 1.01, 0);
      leftSide.castShadow = true;
      leftSide.receiveShadow = true;
      obj.add(leftSide);

      const rightSide = new THREE.Mesh(lockerSideGeo, lockerMat);
      rightSide.position.set(0.32, 1.01, 0);
      rightSide.castShadow = true;
      rightSide.receiveShadow = true;
      obj.add(rightSide);

      const top = new THREE.Mesh(lockerTopBotGeo, lockerMat);
      top.position.set(0, 2.0, 0);
      top.castShadow = true;
      obj.add(top);

      const bottom = new THREE.Mesh(lockerTopBotGeo, lockerMat);
      bottom.position.set(0, 0.02, 0);
      obj.add(bottom);

      const cavity = new THREE.Mesh(lockerCavityGeo, lockerInsideMat);
      cavity.position.set(0, 1.0, -0.02);
      obj.add(cavity);

      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.3, 1.01, 0.26);
      // Leave half of lockers slightly ajar for eerie silhouette shadows
      const restAngle = lockers.length % 2 === 0 ? 0.28 : 0.05;
      doorPivot.rotation.y = -restAngle;
      obj.add(doorPivot);

      const door = new THREE.Mesh(lockerDoorGeo, lockerMat);
      door.position.set(0.3, 0, 0);
      door.castShadow = true;
      door.receiveShadow = true;
      doorPivot.add(door);

      const handle = new THREE.Mesh(lockerHandleGeo, chromeMat);
      handle.position.set(0.54, 0.05, 0.028);
      doorPivot.add(handle);

      lockers.push({
        group: obj,
        doorPivot,
        x: p.x,
        z: p.z,
        restAngle,
        currentAngle: restAngle,
      });

      addShadowPlane(obj, 1.05, 0.92);
      colliders.push(makeRotatedAABB(p.x, p.z, 0.36, 0.32, p.rotationY, 2.04, true));
    } else if (p.kind === 'chair') {
      // Multi-part exam/waiting chair (movable during poltergeist scrapes)
      const legOffsets = [
        [-0.2, 0.225, -0.19],
        [0.2, 0.225, -0.19],
        [-0.2, 0.225, 0.19],
        [0.2, 0.225, 0.19],
      ];
      legOffsets.forEach(([lx, ly, lz]) => {
        const leg = new THREE.Mesh(chairLegGeo, chromeMat);
        leg.position.set(lx, ly, lz);
        leg.castShadow = true;
        obj.add(leg);
      });

      const seat = new THREE.Mesh(chairSeatGeo, seatVinylMat);
      seat.position.set(0, 0.46, 0);
      seat.castShadow = true;
      seat.receiveShadow = true;
      obj.add(seat);

      const postL = new THREE.Mesh(chairBackPostGeo, chromeMat);
      postL.position.set(-0.2, 0.69, -0.2);
      postL.castShadow = true;
      obj.add(postL);

      const postR = new THREE.Mesh(chairBackPostGeo, chromeMat);
      postR.position.set(0.2, 0.69, -0.2);
      postR.castShadow = true;
      obj.add(postR);

      const back = new THREE.Mesh(chairBackGeo, seatVinylMat);
      back.position.set(0, 0.78, -0.21);
      back.castShadow = true;
      back.receiveShadow = true;
      obj.add(back);

      addShadowPlane(obj, 0.78, 0.78);
      chairs.push({
        group: obj,
        baseX: p.x,
        baseZ: p.z,
        baseRotY: p.rotationY,
        x: p.x,
        z: p.z,
      });

      obstacles.push({
        group: obj,
        kind: 'chair',
        x: p.x,
        z: p.z,
        baseX: p.x,
        baseZ: p.z,
        rotY: p.rotationY,
        vx: 0,
        vz: 0,
        vRot: 0,
        tiltX: 0,
        tiltZ: 0,
        knocked: false,
        colliderIdx: -1,
      });
    }

    group.add(obj);
  }

  // Ward Wall Signage Plaques
  const signFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d2622,
      roughness: 0.45,
      metalness: 0.65,
    })
  );
  const signBackGeo = trackGeo(new THREE.BoxGeometry(1.5, 0.58, 0.08));
  const signFaceGeo = trackGeo(new THREE.PlaneGeometry(1.4, 0.5));

  for (const s of signs) {
    const tex = textures.wardSignMaps[s.signIndex % textures.wardSignMaps.length];
    const faceMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xbfe9f5,
        emissiveIntensity: 0.72,
        roughness: 0.35,
      })
    );

    const signGrp = new THREE.Group();
    signGrp.position.set(s.x, 2.58, s.z);
    signGrp.rotation.y = s.rotationY;

    const housing = new THREE.Mesh(signBackGeo, signFrameMat);
    signGrp.add(housing);

    const face = new THREE.Mesh(signFaceGeo, faceMat);
    face.position.set(0, 0, 0.045);
    signGrp.add(face);

    group.add(signGrp);
  }

  // Aged Vietnamese Hospital Notice Posters & Yellowed Patient Charts
  if (posters.length > 0 && textures.wallPosterMaps.length > 0) {
    const posterGeo = trackGeo(new THREE.PlaneGeometry(0.54, 0.78));
    const posterMats = textures.wallPosterMaps.map((tex) =>
      trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.9,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      )
    );

    for (const p of posters) {
      const mat = posterMats[p.posterIndex % posterMats.length];
      const sheet = new THREE.Mesh(posterGeo, mat);
      sheet.position.set(p.x, 1.54, p.z);
      sheet.rotation.order = 'YXZ';
      sheet.rotation.y = p.rotationY;
      sheet.rotation.z = p.tilt;
      sheet.receiveShadow = true;
      group.add(sheet);
    }
  }

  // Dirty Cracked Hospital Wall Mirrors / Dark Observation Glass (for reflection scares)
  if (mirrorPlacements.length > 0) {
    const mirrorFrameGeo = trackGeo(new THREE.BoxGeometry(1.06, 1.38, 0.04));
    const mirrorGlassGeo = trackGeo(new THREE.PlaneGeometry(0.96, 1.28));
    const reflectionGeo = trackGeo(new THREE.PlaneGeometry(0.9, 1.22));
    const mirrorGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.mirrorGrimeMap,
        color: 0x6f7f88,
        roughness: 0.08,
        metalness: 0.9,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      })
    );

    for (const mp of mirrorPlacements) {
      const mGrp = new THREE.Group();
      mGrp.position.set(mp.x, 1.56, mp.z);
      mGrp.rotation.y = mp.rotationY;

      const frame = new THREE.Mesh(mirrorFrameGeo, rustFrameMat);
      mGrp.add(frame);

      const glass = new THREE.Mesh(mirrorGlassGeo, mirrorGlassMat);
      glass.position.z = 0.022;
      mGrp.add(glass);

      const reflectionMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: mp.kind === 'shark' ? textures.reflectionSharkMap : textures.reflectionCentipedeMap,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        })
      ) as THREE.MeshBasicMaterial;

      const reflectionMesh = new THREE.Mesh(reflectionGeo, reflectionMat);
      reflectionMesh.position.z = 0.028;
      reflectionMesh.visible = false;
      mGrp.add(reflectionMesh);

      group.add(mGrp);

      mirrors.push({
        group: mGrp,
        reflectionMesh,
        reflectionMat,
        kind: mp.kind,
        x: mp.x,
        y: 1.56,
        z: mp.z,
        nx: mp.nx,
        nz: mp.nz,
        flashTimer: 0,
        cooldownUntil: 0,
      });
    }
  }

  return {
    group,
    colliders,
    lockers,
    chairs,
    obstacles,
    mirrors,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Physical 3D scavengable world items placed across desks, beds, and chairs:
 * - flashlight: Heavy-duty metal flashlight (discovered near spawn!)
 * - battery: Dual alkaline battery pack
 * - key: Old brass key + cassette tape reel (5 needed for Exit)
 * - bottle: Dark translucent glass bottle (throwable distraction)
 * - eraser: Wooden felt chalkboard eraser (throwable distraction)
 */
export function createWorldItemBuilder() {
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

  // Materials
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b242d, roughness: 0.35, metalness: 0.85 })
  );
  const lensGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xffd7a8,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.1,
    })
  );
  const batteryCopperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.72 })
  );
  const batteryBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.4 })
  );
  const brassKeyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0x854d0e,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.88,
    })
  );
  const tapeShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x20272c,
      emissive: 0x0e7490,
      emissiveIntensity: 0.32,
      roughness: 0.4,
      metalness: 0.25,
    })
  );
  const tapeLabelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.55,
    })
  );
  const bottleGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1f5f48,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.52,
      transparent: true,
      opacity: 0.82,
    })
  );
  const eraserWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.85, metalness: 0.05 })
  );
  const eraserFeltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x33373b, roughness: 0.96, metalness: 0.0 })
  );

  const flareBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.45,
      roughness: 0.45,
      metalness: 0.25,
    })
  );
  const flareTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b3b,
      emissive: 0xff2233,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  const masterKeyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.92,
    })
  );
  const masterTagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.65,
    })
  );

  // Flashlight Geometries
  const flHandleGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10));
  const flHeadGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.036, 0.075, 10));
  const flLensGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 10));

  // Battery Geometries
  const batBodyGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 8));
  const batCapGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.026, 8));

  // Key & Tape Geometries
  const tapeBoxGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.024, 0.12));
  const tapeLabelGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.026, 0.07));
  const keyRingGeo = trackGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 12));
  const keyShaftGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.012, 0.11));
  const keyToothGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.012, 0.024));
  const masterTagGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.01, 0.12));

  // Flare Geometries
  const flareStickGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10));
  const flareCapGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 10));

  // Sedative Pill Bottle & Paper Map Materials & Geometries
  const sedBottleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb45309,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.7,
    })
  );
  const sedCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.45,
      metalness: 0.05,
    })
  );
  const mapPaperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdccaa4,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const mapInkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.7,
    })
  );

  // Sedative & Map Geometries
  const sedBodyGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.095, 10));
  const sedCapGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 10));
  const sedLabelGeo = trackGeo(new THREE.CylinderGeometry(0.031, 0.031, 0.044, 10));
  const mapSheetGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.014, 0.17));
  const mapMarkGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.016, 0.02));

  // Bottle Geometries
  const botBodyGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.05, 0.2, 10));
  const botShoulderGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.048, 0.06, 10));
  const botNeckGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.085, 10));

  // Eraser Geometries
  const erWoodGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.026, 0.068));
  const erFeltGeo = trackGeo(new THREE.BoxGeometry(0.162, 0.028, 0.07));

  // Rusted Revolver Materials & Geometries
  const rustedIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2d28, roughness: 0.72, metalness: 0.78 })
  );
  const revolverGripMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x452719, roughness: 0.86, metalness: 0.08 })
  );
  const revFrameGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.048, 0.12));
  const revBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.015, 0.14, 8));
  const revCylGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.048, 10));
  const revGripGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.082, 0.04));

  const createInstance = (
    kind: WorldItemKind,
    x: number,
    y: number,
    z: number,
    id = ''
  ): WorldItemInstance => {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const floatingPart = new THREE.Group();
    group.add(floatingPart);

    let glintLight: THREE.PointLight | null = null;

    if (kind === 'flashlight') {
      const flRig = new THREE.Group();
      flRig.rotation.z = Math.PI / 2;
      flRig.rotation.y = 0.42;
      flRig.position.y = 0.04;
      floatingPart.add(flRig);

      const handle = new THREE.Mesh(flHandleGeo, darkMetalMat);
      handle.castShadow = true;
      flRig.add(handle);

      const head = new THREE.Mesh(flHeadGeo, darkMetalMat);
      head.position.y = 0.15;
      flRig.add(head);

      const lens = new THREE.Mesh(flLensGeo, lensGlassMat);
      lens.position.y = 0.188;
      flRig.add(lens);

      glintLight = new THREE.PointLight(0xffebd0, 0.85, 3.2, 2);
      glintLight.position.set(0, 0.26, 0);
      group.add(glintLight);
    } else if (kind === 'battery') {
      [-0.028, 0.028].forEach((ox, idx) => {
        const cell = new THREE.Mesh(batBodyGeo, batteryBodyMat);
        cell.position.set(ox, 0.045, idx * 0.015);
        cell.rotation.z = idx === 0 ? 0.05 : -0.05;
        cell.castShadow = true;
        floatingPart.add(cell);

        const cap = new THREE.Mesh(batCapGeo, batteryCopperMat);
        cap.position.set(ox, 0.086, idx * 0.015);
        floatingPart.add(cap);
      });
    } else if (kind === 'master_key') {
      const tag = new THREE.Mesh(masterTagGeo, masterTagMat);
      tag.position.set(-0.04, 0.04, -0.03);
      tag.rotation.y = -0.35;
      floatingPart.add(tag);

      const ring = new THREE.Mesh(keyRingGeo, masterKeyMat);
      ring.rotation.x = Math.PI / 2;
      ring.scale.setScalar(1.35);
      ring.position.set(0.02, 0.05, 0.02);
      floatingPart.add(ring);

      const shaft = new THREE.Mesh(keyShaftGeo, masterKeyMat);
      shaft.scale.set(1.25, 1.25, 1.35);
      shaft.position.set(0.09, 0.05, 0.08);
      shaft.rotation.y = 0.65;
      floatingPart.add(shaft);

      const tooth = new THREE.Mesh(keyToothGeo, masterKeyMat);
      tooth.scale.set(1.25, 1.25, 1.25);
      tooth.position.set(0.13, 0.05, 0.12);
      tooth.rotation.y = 0.65;
      floatingPart.add(tooth);

      glintLight = new THREE.PointLight(0xfacc15, 1.1, 3.5, 2);
      glintLight.position.set(0, 0.3, 0);
      group.add(glintLight);
    } else if (kind === 'flare') {
      const flBody = new THREE.Mesh(flareStickGeo, flareBodyMat);
      flBody.rotation.z = Math.PI / 2;
      flBody.rotation.y = 0.35;
      flBody.position.y = 0.032;
      flBody.castShadow = true;
      floatingPart.add(flBody);

      const flCap = new THREE.Mesh(flareCapGeo, flareTipMat);
      flCap.rotation.z = Math.PI / 2;
      flCap.rotation.y = 0.35;
      flCap.position.set(0.11, 0.032, -0.04);
      floatingPart.add(flCap);

      glintLight = new THREE.PointLight(0xff3344, 0.72, 2.8, 2);
      glintLight.position.set(0, 0.24, 0);
      group.add(glintLight);
    } else if (kind === 'revolver') {
      const revRig = new THREE.Group();
      revRig.rotation.z = Math.PI / 2;
      revRig.rotation.y = 0.25;
      revRig.position.y = 0.032;
      floatingPart.add(revRig);

      const frame = new THREE.Mesh(revFrameGeo, rustedIronMat);
      frame.castShadow = true;
      revRig.add(frame);

      const barrel = new THREE.Mesh(revBarrelGeo, rustedIronMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.015, 0.115);
      barrel.castShadow = true;
      revRig.add(barrel);

      const cyl = new THREE.Mesh(revCylGeo, darkMetalMat);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(0, 0.008, 0.018);
      revRig.add(cyl);

      const grip = new THREE.Mesh(revGripGeo, revolverGripMat);
      grip.position.set(0, -0.046, -0.058);
      grip.rotation.x = 0.36;
      revRig.add(grip);

      glintLight = new THREE.PointLight(0xf59e0b, 0.8, 3.0, 2);
      glintLight.position.set(0, 0.26, 0);
      group.add(glintLight);
    } else if (kind === 'key') {
      const tape = new THREE.Mesh(tapeBoxGeo, tapeShellMat);
      tape.position.set(0, 0.018, 0);
      tape.rotation.y = 0.25;
      tape.castShadow = true;
      floatingPart.add(tape);

      const label = new THREE.Mesh(tapeLabelGeo, tapeLabelMat);
      label.position.set(0, 0.02, 0.01);
      label.rotation.y = 0.25;
      floatingPart.add(label);

      const ring = new THREE.Mesh(keyRingGeo, brassKeyMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0.08, 0.036, 0.06);
      floatingPart.add(ring);

      const shaft = new THREE.Mesh(keyShaftGeo, brassKeyMat);
      shaft.position.set(0.13, 0.036, 0.11);
      shaft.rotation.y = 0.65;
      floatingPart.add(shaft);

      const tooth = new THREE.Mesh(keyToothGeo, brassKeyMat);
      tooth.position.set(0.16, 0.036, 0.14);
      tooth.rotation.y = 0.65;
      floatingPart.add(tooth);

      glintLight = new THREE.PointLight(0x38bdf8, 0.52, 2.4, 2);
      glintLight.position.set(0, 0.24, 0);
      group.add(glintLight);
    } else if (kind === 'sedative') {
      const bottle = new THREE.Mesh(sedBodyGeo, sedBottleMat);
      bottle.position.y = 0.048;
      bottle.castShadow = true;
      floatingPart.add(bottle);

      const label = new THREE.Mesh(sedLabelGeo, sedCapMat);
      label.position.y = 0.048;
      floatingPart.add(label);

      const cap = new THREE.Mesh(sedCapGeo, sedCapMat);
      cap.position.y = 0.104;
      floatingPart.add(cap);

      glintLight = new THREE.PointLight(0x34d399, 0.65, 2.6, 2);
      glintLight.position.set(0, 0.24, 0);
      group.add(glintLight);
    } else if (kind === 'map') {
      const sheet = new THREE.Mesh(mapSheetGeo, mapPaperMat);
      sheet.position.y = 0.012;
      sheet.rotation.y = 0.2;
      sheet.castShadow = true;
      floatingPart.add(sheet);

      const markA = new THREE.Mesh(mapMarkGeo, mapInkMat);
      markA.position.set(-0.02, 0.014, 0.01);
      markA.rotation.y = 0.7;
      floatingPart.add(markA);

      const markB = new THREE.Mesh(mapMarkGeo, mapInkMat);
      markB.position.set(0.03, 0.014, -0.02);
      markB.rotation.y = -0.3;
      floatingPart.add(markB);

      glintLight = new THREE.PointLight(0xfde68a, 0.68, 2.6, 2);
      glintLight.position.set(0, 0.24, 0);
      group.add(glintLight);
    } else if (kind === 'bottle') {
      const body = new THREE.Mesh(botBodyGeo, bottleGlassMat);
      body.position.y = 0.1;
      body.castShadow = true;
      floatingPart.add(body);

      const shoulder = new THREE.Mesh(botShoulderGeo, bottleGlassMat);
      shoulder.position.y = 0.23;
      floatingPart.add(shoulder);

      const neck = new THREE.Mesh(botNeckGeo, bottleGlassMat);
      neck.position.y = 0.3;
      floatingPart.add(neck);
    } else {
      const felt = new THREE.Mesh(erFeltGeo, eraserFeltMat);
      felt.position.y = 0.014;
      felt.castShadow = true;
      floatingPart.add(felt);

      const wood = new THREE.Mesh(erWoodGeo, eraserWoodMat);
      wood.position.y = 0.04;
      wood.castShadow = true;
      floatingPart.add(wood);
    }

    return {
      id,
      kind,
      group,
      floatingPart,
      glintLight,
      x,
      y,
      z,
      collected: false,
    };
  };

  const createThrowableMesh = (kind: 'bottle' | 'eraser' | 'flare'): THREE.Group => {
    const g = new THREE.Group();
    if (kind === 'bottle') {
      const body = new THREE.Mesh(botBodyGeo, bottleGlassMat);
      g.add(body);
      const neck = new THREE.Mesh(botNeckGeo, bottleGlassMat);
      neck.position.y = 0.14;
      g.add(neck);
    } else if (kind === 'flare') {
      const stick = new THREE.Mesh(flareStickGeo, flareBodyMat);
      stick.rotation.z = Math.PI / 2;
      g.add(stick);
      const tip = new THREE.Mesh(flareCapGeo, flareTipMat);
      tip.rotation.z = Math.PI / 2;
      tip.position.x = 0.11;
      g.add(tip);
    } else {
      const felt = new THREE.Mesh(erFeltGeo, eraserFeltMat);
      g.add(felt);
      const wood = new THREE.Mesh(erWoodGeo, eraserWoodMat);
      wood.position.y = 0.026;
      g.add(wood);
    }
    return g;
  };

  return {
    createInstance,
    createThrowableMesh,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Hospital Elevator / Emergency Exit Double Doors with 5 Keycard Status LEDs.
 */
export function createExitDoor(
  lockedTex: THREE.CanvasTexture,
  unlockedTex: THREE.CanvasTexture,
  totalKeycards: number
): ExitDoorRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x2a3230,
    roughness: 0.38,
    metalness: 0.82,
  });

  const doorMat = new THREE.MeshPhysicalMaterial({
    color: 0x717d7a,
    roughness: 0.3,
    metalness: 0.88,
    clearcoat: 0.3,
    clearcoatRoughness: 0.22,
  });

  const seamMat = new THREE.MeshStandardMaterial({
    color: 0x161b19,
    roughness: 0.8,
    metalness: 0.2,
  });

  const signMaterial = new THREE.MeshStandardMaterial({
    map: lockedTex,
    emissiveMap: lockedTex,
    emissive: 0xffffff,
    emissiveIntensity: 1.5,
    roughness: 0.3,
    metalness: 0.1,
  });

  const ledLockedMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  const ledUnlockedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x4ade80,
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });

  const frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 2.65, 0.28)), frameMat);
  frameL.position.set(-1.05, 1.325, 0.08);
  group.add(frameL);

  const frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 2.65, 0.28)), frameMat);
  frameR.position.set(1.05, 1.325, 0.08);
  group.add(frameR);

  const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.2, 0.28)), frameMat);
  frameTop.position.set(0, 2.58, 0.08);
  group.add(frameTop);

  const doorLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 2.48, 0.12)), doorMat);
  doorLeft.position.set(-0.48, 1.24, 0.03);
  doorLeft.receiveShadow = true;
  group.add(doorLeft);

  const doorRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 2.48, 0.12)), doorMat);
  doorRight.position.set(0.48, 1.24, 0.03);
  doorRight.receiveShadow = true;
  group.add(doorRight);

  const centerSeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 2.48, 0.14)), seamMat);
  centerSeam.position.set(0, 1.24, 0.035);
  group.add(centerSeam);

  const readerBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.56, 0.1)), frameMat);
  readerBox.position.set(1.26, 1.32, 0.12);
  group.add(readerBox);

  const fuseLeds: THREE.Mesh[] = [];
  const ledGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.04));
  for (let i = 0; i < totalKeycards; i++) {
    const led = new THREE.Mesh(ledGeo, ledLockedMat);
    led.position.set(1.26, 1.48 - i * 0.085, 0.17);
    group.add(led);
    fuseLeds.push(led);
  }

  const signHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.54, 0.2)), frameMat);
  signHousing.position.set(0, 2.98, 0.14);
  group.add(signHousing);

  const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.24, 0.44)), signMaterial);
  signMesh.position.set(0, 2.98, 0.245);
  group.add(signMesh);

  const exitLight = new THREE.PointLight(0xef4444, 2.2, 10.0, 2);
  exitLight.position.set(0, 2.8, 0.85);
  group.add(exitLight);

  return {
    group,
    signMesh,
    signMaterial,
    fuseLeds,
    ledLockedMat,
    ledUnlockedMat,
    exitLight,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      frameMat.dispose();
      doorMat.dispose();
      seamMat.dispose();
      signMaterial.dispose();
      ledLockedMat.dispose();
      ledUnlockedMat.dispose();
      unlockedTex.dispose();
    },
  };
}

/**
 * 3 Heavy Industrial Power Generators across the compound.
 */
export function buildPowerGenerators(
  placements: GeneratorPlacement[],
  textures: ProceduralTextureSet
): {
  rigs: PowerGeneratorRig[];
  colliders: PropCollider[];
  dispose: () => void;
} {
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

  const genMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.generatorMap,
      roughness: 0.62,
      metalness: 0.55,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2421,
      roughness: 0.45,
      metalness: 0.85,
    })
  );

  const bodyGeo = trackGeo(new THREE.BoxGeometry(1.5, 1.35, 0.95));
  const exhaustGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.15, 8));
  const leverBoxGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.36, 0.12));
  const leverArmGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.34, 0.045));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.075, 10, 8));

  const shadowPlaneGeo = trackGeo(new THREE.PlaneGeometry(2.15, 1.55));
  shadowPlaneGeo.rotateX(-Math.PI / 2);
  const shadowPlaneMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const rigs: PowerGeneratorRig[] = [];
  const colliders: PropCollider[] = [];

  for (const p of placements) {
    const group = new THREE.Group();
    group.position.set(p.x, 0, p.z);

    const shadow = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadow.position.set(0, 0.015, 0);
    group.add(shadow);

    const body = new THREE.Mesh(bodyGeo, genMat);
    body.position.y = 0.68;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const exhaust = new THREE.Mesh(exhaustGeo, darkMetalMat);
    exhaust.position.set(-0.48, 1.52, -0.2);
    exhaust.castShadow = true;
    group.add(exhaust);

    const switchBox = new THREE.Mesh(leverBoxGeo, darkMetalMat);
    switchBox.position.set(0.35, 1.02, 0.51);
    group.add(switchBox);

    const initialLeverAngle = p.lit ? -0.65 : 0.75;
    const leverPivot = new THREE.Group();
    leverPivot.position.set(0.35, 1.02, 0.58);
    leverPivot.rotation.x = initialLeverAngle;
    const arm = new THREE.Mesh(leverArmGeo, darkMetalMat);
    arm.position.y = 0.15;
    leverPivot.add(arm);
    group.add(leverPivot);

    const statusBulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: p.lit ? 0x22c55e : 0xef4444,
        emissive: p.lit ? 0x4ade80 : 0xef4444,
        emissiveIntensity: 2.2,
        roughness: 0.25,
      })
    );
    const bulb = new THREE.Mesh(bulbGeo, statusBulbMat);
    bulb.position.set(0.35, 1.38, 0.44);
    group.add(bulb);

    const light = new THREE.PointLight(p.lit ? 0x4ade80 : 0xef4444, p.lit ? 2.4 : 1.15, 7.5, 2);
    light.position.set(0, 1.75, 0.65);
    group.add(light);

    rigs.push({
      index: p.index,
      x: p.x,
      z: p.z,
      lit: p.lit,
      leverAngle: initialLeverAngle,
      group,
      leverPivot,
      statusBulbMat,
      light,
    });

    colliders.push(makeRotatedAABB(p.x, p.z, 0.82, 0.54, 0, 1.45, true));
  }

  return {
    rigs,
    colliders,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Towering South Compound Main Gate Watchtower with 3 Generator LEDs + 1 Master Key LED.
 */
export function createCompoundMainGate(
  lockedTex: THREE.CanvasTexture,
  unlockedTex: THREE.CanvasTexture
): CompoundMainGateRig {
  const group = new THREE.Group();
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

  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x323937, roughness: 0.88, metalness: 0.08 })
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b2123, roughness: 0.48, metalness: 0.84 })
  );
  const signMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      map: lockedTex,
      emissiveMap: lockedTex,
      emissive: 0xffffff,
      emissiveIntensity: 1.65,
      roughness: 0.3,
    })
  );
  const ledLockedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xef4444,
      emissiveIntensity: 1.7,
    })
  );
  const ledUnlockedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x4ade80,
      emissiveIntensity: 2.3,
    })
  );
  const ledKeyGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 2.3,
    })
  );

  // Twin concrete gate piers
  const pierGeo = trackGeo(new THREE.BoxGeometry(0.95, 3.85, 0.95));
  const pierL = new THREE.Mesh(pierGeo, concreteMat);
  pierL.position.set(-2.9, 1.925, 0);
  pierL.castShadow = true;
  group.add(pierL);

  const pierR = new THREE.Mesh(pierGeo, concreteMat);
  pierR.position.set(2.9, 1.925, 0);
  pierR.castShadow = true;
  group.add(pierR);

  // Overhead gantry beam + Gate Sign
  const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.9, 0.42, 0.55)), ironMat);
  beam.position.set(0, 3.72, 0);
  group.add(beam);

  const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.3, 0.72)), signMaterial);
  signMesh.position.set(0, 3.72, 0.29);
  signMesh.rotation.y = 0;
  group.add(signMesh);

  // Back sign facing North (player approach side!)
  const signFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.3, 0.72)), signMaterial);
  signFront.position.set(0, 3.72, -0.29);
  signFront.rotation.y = Math.PI;
  group.add(signFront);

  // Iron Gate Leaves hinged at outer piers so they can swing open on escape!
  const gateLeftPivot = new THREE.Group();
  gateLeftPivot.position.set(-2.43, 0, 0);
  group.add(gateLeftPivot);

  const gateRightPivot = new THREE.Group();
  gateRightPivot.position.set(2.43, 0, 0);
  group.add(gateRightPivot);

  const gateLeafGeo = trackGeo(new THREE.BoxGeometry(2.42, 3.15, 0.14));
  const gateLeft = new THREE.Mesh(gateLeafGeo, ironMat);
  gateLeft.position.set(1.21, 1.58, 0);
  gateLeft.castShadow = true;
  gateLeftPivot.add(gateLeft);

  const gateRight = new THREE.Mesh(gateLeafGeo, ironMat);
  gateRight.position.set(-1.21, 1.58, 0);
  gateRight.castShadow = true;
  gateRightPivot.add(gateRight);

  // Twin Overhead Escape Floodlights (ignite during final escape sequence)
  const floodBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2526,
      emissive: 0xfff5d6,
      emissiveIntensity: 0,
      roughness: 0.2,
    })
  );
  const floodHousingGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.22, 0.28));
  const floodBulbGeo = trackGeo(new THREE.PlaneGeometry(0.36, 0.16));

  const floodTargetL = new THREE.Object3D();
  floodTargetL.position.set(-1.5, 0, 5.5);
  group.add(floodTargetL);

  const floodTargetR = new THREE.Object3D();
  floodTargetR.position.set(1.5, 0, 5.5);
  group.add(floodTargetR);

  const floodLightL = new THREE.SpotLight(0xfff2d2, 0, 34, Math.PI * 0.34, 0.55, 1.3);
  floodLightL.position.set(-2.35, 3.88, -0.35);
  floodLightL.target = floodTargetL;
  group.add(floodLightL);

  const floodLightR = new THREE.SpotLight(0xfff2d2, 0, 34, Math.PI * 0.34, 0.55, 1.3);
  floodLightR.position.set(2.35, 3.88, -0.35);
  floodLightR.target = floodTargetR;
  group.add(floodLightR);

  [-2.35, 2.35].forEach((fx) => {
    const housing = new THREE.Mesh(floodHousingGeo, ironMat);
    housing.position.set(fx, 4.02, -0.2);
    housing.rotation.x = 0.42;
    group.add(housing);

    const lens = new THREE.Mesh(floodBulbGeo, floodBulbMat);
    lens.position.set(fx, 3.96, -0.05);
    lens.rotation.x = 0.42;
    group.add(lens);
  });

  // Status Box on Right Pier (3 Generator LEDs + 1 Master Key LED)
  const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.82, 0.18)), ironMat);
  panel.position.set(2.3, 1.45, 0.45);
  group.add(panel);

  const ledGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.06));
  const generatorLeds: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const led = new THREE.Mesh(ledGeo, ledLockedMat);
    led.position.set(2.3, 1.72 - i * 0.14, 0.55);
    group.add(led);
    generatorLeds.push(led);
  }
  const masterKeyLed = new THREE.Mesh(ledGeo, ledLockedMat);
  masterKeyLed.position.set(2.3, 1.24, 0.55);
  group.add(masterKeyLed);

  const exitLight = new THREE.PointLight(0xef4444, 3.2, 16, 1.8);
  exitLight.position.set(0, 3.35, 1.35);
  group.add(exitLight);

  return {
    group,
    signMesh: signFront,
    signMaterial,
    generatorLeds,
    masterKeyLed,
    ledLockedMat,
    ledUnlockedMat,
    ledKeyGoldMat,
    exitLight,
    floodLightL,
    floodLightR,
    floodBulbMat,
    gateLeftPivot,
    gateRightPivot,
    gateLeft,
    gateRight,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      unlockedTex.dispose();
    },
  };
}

/**
 * Builds outdoor compound props organized into the 6x6 50m x 50m chunk groups:
 * - Walk-in Rusted Vietnamese Ambulances (XE CỨU THƯƠNG 115) with rear stealth hide zones
 * - Instanced Dead Pine Trees (trunks + 3 foliage cones per chunk)
 * - Flickering Compound Streetlamps
 */
export function buildOutdoorCompoundProps(
  chunkGroups: THREE.Group[][],
  ambulances: AmbulancePlacement[],
  pineTrees: PineTreePlacement[],
  streetLamps: StreetLampPlacement[],
  textures: ProceduralTextureSet
): {
  collidersByChunk: PropCollider[][][];
  ambulanceHideZones: AmbulanceHideZone[];
  lampLights: { x: number; y: number; z: number; flickering: boolean }[];
  dispose: () => void;
} {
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

  const collidersByChunk: PropCollider[][][] = Array.from({ length: CHUNK_COUNT }, () =>
    Array.from({ length: CHUNK_COUNT }, () => [])
  );
  const ambulanceHideZones: AmbulanceHideZone[] = [];
  const lampLights: { x: number; y: number; z: number; flickering: boolean }[] = [];

  // 1. Walk-in Vietnamese 115 Ambulances
  const ambBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.ambulanceMap,
      roughness: 0.68,
      metalness: 0.35,
    })
  );
  const ambDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161918, roughness: 0.85, metalness: 0.3 })
  );
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f1111, roughness: 0.9, metalness: 0.05 })
  );

  const cabGeo = trackGeo(new THREE.BoxGeometry(2.15, 1.85, 1.55));
  const bayFloorGeo = trackGeo(new THREE.BoxGeometry(2.18, 0.14, 3.05));
  const bayWallSideGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.75, 3.05));
  const bayRoofGeo = trackGeo(new THREE.BoxGeometry(2.22, 0.14, 3.05));
  const rearDoorGeo = trackGeo(new THREE.BoxGeometry(0.98, 1.68, 0.09));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12));
  wheelGeo.rotateZ(Math.PI / 2);

  const ambShadowGeo = trackGeo(new THREE.PlaneGeometry(3.2, 5.2));
  ambShadowGeo.rotateX(-Math.PI / 2);
  const outdoorShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  for (const amb of ambulances) {
    const { cx, cz } = getChunkCoords(amb.x, amb.z);
    const parent = chunkGroups[cz][cx];
    const g = new THREE.Group();
    g.position.set(amb.x, 0, amb.z);
    g.rotation.y = amb.rotY;

    const ambShadow = new THREE.Mesh(ambShadowGeo, outdoorShadowMat);
    ambShadow.position.set(0, 0.018, -0.15);
    g.add(ambShadow);

    // Front Engine/Driver Cab (-Z in local space)
    const cab = new THREE.Mesh(cabGeo, ambBodyMat);
    cab.position.set(0, 1.15, -1.65);
    cab.castShadow = true;
    g.add(cab);

    // Patient Bay Floor (elevated slightly, walk-in via open rear doors at +Z)
    const bayFloor = new THREE.Mesh(bayFloorGeo, ambDarkMat);
    bayFloor.position.set(0, 0.28, 0.65);
    g.add(bayFloor);

    // Left & Right Patient Bay Side Walls
    const wallL = new THREE.Mesh(bayWallSideGeo, ambBodyMat);
    wallL.position.set(-1.04, 1.18, 0.65);
    wallL.castShadow = true;
    g.add(wallL);

    const wallR = new THREE.Mesh(bayWallSideGeo, ambBodyMat);
    wallR.position.set(1.04, 1.18, 0.65);
    wallR.castShadow = true;
    g.add(wallR);

    // Roof
    const roof = new THREE.Mesh(bayRoofGeo, ambBodyMat);
    roof.position.set(0, 2.08, 0.65);
    roof.castShadow = true;
    g.add(roof);

    // Swung-open Rear Double Doors at +Z (+2.18)
    const doorL = new THREE.Mesh(rearDoorGeo, ambBodyMat);
    doorL.position.set(-1.14, 1.15, 2.55);
    doorL.rotation.y = -Math.PI * 0.44;
    g.add(doorL);

    const doorR = new THREE.Mesh(rearDoorGeo, ambBodyMat);
    doorR.position.set(1.14, 1.15, 2.55);
    doorR.rotation.y = Math.PI * 0.44;
    g.add(doorR);

    // 4 Wheels
    [
      [-1.08, 0.36, -1.55],
      [1.08, 0.36, -1.55],
      [-1.08, 0.36, 1.35],
      [1.08, 0.36, 1.35],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, wy, wz);
      g.add(w);
    });

    parent.add(g);

    // Helper to convert local ambulance offset to world collider
    const sin = Math.sin(amb.rotY);
    const cos = Math.cos(amb.rotY);
    const localToWorld = (lx: number, lz: number) => ({
      x: amb.x + lx * cos + lz * sin,
      z: amb.z - lx * sin + lz * cos,
    });

    // Front cab + side walls block movement, leaving rear bay center open to walk & crouch inside!
    const cabPos = localToWorld(0, -1.65);
    collidersByChunk[cz][cx].push(makeRotatedAABB(cabPos.x, cabPos.z, 1.1, 0.82, amb.rotY, 2.1, true));
    const wallLPos = localToWorld(-1.04, 0.65);
    collidersByChunk[cz][cx].push(makeRotatedAABB(wallLPos.x, wallLPos.z, 0.14, 1.52, amb.rotY, 2.1, true));
    const wallRPos = localToWorld(1.04, 0.65);
    collidersByChunk[cz][cx].push(makeRotatedAABB(wallRPos.x, wallRPos.z, 0.14, 1.52, amb.rotY, 2.1, true));

    // Interior Hide Zone AABB (player crouching inside rear bay is concealed!)
    const bayCenter = localToWorld(0, 0.72);
    ambulanceHideZones.push({
      minX: bayCenter.x - 1.35,
      maxX: bayCenter.x + 1.35,
      minZ: bayCenter.z - 1.35,
      maxZ: bayCenter.z + 1.35,
    });
  }

  // 2. Instanced Dead Pine Trees per Chunk (plus grounded radial contact shadow discs)
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pineNeedleMap,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 4.4, 7));
  const cone1Geo = trackGeo(new THREE.ConeGeometry(1.75, 2.6, 7));
  const cone2Geo = trackGeo(new THREE.ConeGeometry(1.35, 2.3, 7));
  const cone3Geo = trackGeo(new THREE.ConeGeometry(0.9, 1.9, 7));
  const treeShadowGeo = trackGeo(new THREE.PlaneGeometry(3.2, 3.2));
  treeShadowGeo.rotateX(-Math.PI / 2);

  const treesByChunk: PineTreePlacement[][][] = Array.from({ length: CHUNK_COUNT }, () =>
    Array.from({ length: CHUNK_COUNT }, () => [])
  );
  for (const t of pineTrees) {
    const { cx, cz } = getChunkCoords(t.x, t.z);
    treesByChunk[cz][cx].push(t);
    collidersByChunk[cz][cx].push({
      minX: t.x - 0.32 * t.scale,
      maxX: t.x + 0.32 * t.scale,
      minZ: t.z - 0.32 * t.scale,
      maxZ: t.z + 0.32 * t.scale,
      height: 4.5,
      blocksSight: false,
    });
  }

  const dummy = new THREE.Object3D();
  for (let cz = 0; cz < CHUNK_COUNT; cz++) {
    for (let cx = 0; cx < CHUNK_COUNT; cx++) {
      const list = treesByChunk[cz][cx];
      if (list.length === 0) continue;
      const parent = chunkGroups[cz][cx];
      const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, list.length);
      const c1Inst = new THREE.InstancedMesh(cone1Geo, foliageMat, list.length);
      const c2Inst = new THREE.InstancedMesh(cone2Geo, foliageMat, list.length);
      const c3Inst = new THREE.InstancedMesh(cone3Geo, foliageMat, list.length);
      const shadowInst = new THREE.InstancedMesh(treeShadowGeo, outdoorShadowMat, list.length);

      list.forEach((tree, idx) => {
        dummy.position.set(tree.x, 2.2 * tree.scale, tree.z);
        dummy.rotation.set(0, tree.rotY, 0);
        dummy.scale.setScalar(tree.scale);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tree.x, 3.6 * tree.scale, tree.z);
        dummy.updateMatrix();
        c1Inst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tree.x, 4.9 * tree.scale, tree.z);
        dummy.updateMatrix();
        c2Inst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tree.x, 6.1 * tree.scale, tree.z);
        dummy.updateMatrix();
        c3Inst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tree.x, 0.018, tree.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(tree.scale);
        dummy.updateMatrix();
        shadowInst.setMatrixAt(idx, dummy.matrix);
      });

      trunkInst.instanceMatrix.needsUpdate = true;
      c1Inst.instanceMatrix.needsUpdate = true;
      c2Inst.instanceMatrix.needsUpdate = true;
      c3Inst.instanceMatrix.needsUpdate = true;
      shadowInst.instanceMatrix.needsUpdate = true;
      parent.add(shadowInst, trunkInst, c1Inst, c2Inst, c3Inst);
    }
  }

  // 3. Compound Streetlamps
  const poleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22282b, roughness: 0.55, metalness: 0.78 })
  );
  const lampBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xffb347,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    })
  );
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 5.4, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.35));
  const hoodGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.12, 0.52));

  for (const sl of streetLamps) {
    const { cx, cz } = getChunkCoords(sl.x, sl.z);
    const parent = chunkGroups[cz][cx];
    const g = new THREE.Group();
    g.position.set(sl.x, 0, sl.z);
    g.rotation.y = sl.rotY;

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 2.7;
    g.add(pole);

    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(0, 5.32, 0.55);
    g.add(arm);

    const hood = new THREE.Mesh(hoodGeo, lampBulbMat);
    hood.position.set(0, 5.2, 1.15);
    g.add(hood);

    parent.add(g);
    collidersByChunk[cz][cx].push({
      minX: sl.x - 0.18,
      maxX: sl.x + 0.18,
      minZ: sl.z - 0.18,
      maxZ: sl.z + 0.18,
      height: 5.4,
      blocksSight: false,
    });

    const bulbWorldX = sl.x + Math.sin(sl.rotY) * 1.15;
    const bulbWorldZ = sl.z + Math.cos(sl.rotY) * 1.15;
    lampLights.push({
      x: bulbWorldX,
      y: 5.05,
      z: bulbWorldZ,
      flickering: sl.flickering,
    });
  }

  return {
    collidersByChunk,
    ambulanceHideZones,
    lampLights,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Builds physical hinged Hospital Ward Doors with steel jambs, wired observation glass,
 * distressed door leaf PBR textures, and live collision / sight-occlusion AABBs.
 */
export function buildHospitalDoors(
  placements: HospitalDoorPlacement[],
  textures: ProceduralTextureSet
): {
  group: THREE.Group;
  doors: DoorInstance[];
  colliders: PropCollider[];
  dispose: () => void;
} {
  const group = new THREE.Group();
  const doors: DoorInstance[] = [];
  const colliders: PropCollider[] = [];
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

  const wallBulkheadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.wallMap,
      normalMap: textures.wallNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const frameSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c2421,
      roughness: 0.45,
      metalness: 0.78,
    })
  );
  const doorLeafMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.doorMap,
      normalMap: textures.doorNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: textures.doorRoughness,
      roughness: 0.85,
      metalness: 0.14,
      clearcoat: 0.18,
      clearcoatRoughness: 0.4,
    })
  );
  const wiredGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7a9290,
      roughness: 0.18,
      metalness: 0.1,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const handleChromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2c9c7,
      roughness: 0.24,
      metalness: 0.88,
    })
  );

  const sidePanelGeo = trackGeo(new THREE.BoxGeometry(1.1, 3.9, 0.22));
  const headerGeo = trackGeo(new THREE.BoxGeometry(4.0, 1.22, 0.22));
  const jambPostGeo = trackGeo(new THREE.BoxGeometry(0.08, 2.68, 0.26));
  const jambLintelGeo = trackGeo(new THREE.BoxGeometry(1.92, 0.09, 0.26));

  // Hinged door leaf sections around inset observation window (total leaf width = 1.76m, height = 2.66m)
  const lowerLeafGeo = trackGeo(new THREE.BoxGeometry(1.76, 1.56, 0.07));
  const upperLeafGeo = trackGeo(new THREE.BoxGeometry(1.76, 0.36, 0.07));
  const stileLeftGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.74, 0.07));
  const stileRightGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.74, 0.07));
  const glassGeo = trackGeo(new THREE.PlaneGeometry(0.64, 0.74));
  const handleGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.032, 0.13));

  for (const p of placements) {
    const obj = new THREE.Group();
    obj.position.set(p.x, 0, p.z);
    const rotY = p.orientation === 'ew' ? Math.PI / 2 : 0;
    obj.rotation.y = rotY;

    // Left & right corridor bulkhead wall panels framing a 1.8m central doorway
    const sideL = new THREE.Mesh(sidePanelGeo, wallBulkheadMat);
    sideL.position.set(-1.45, 1.95, 0);
    sideL.castShadow = true;
    sideL.receiveShadow = true;
    obj.add(sideL);

    const sideR = new THREE.Mesh(sidePanelGeo, wallBulkheadMat);
    sideR.position.set(1.45, 1.95, 0);
    sideR.castShadow = true;
    sideR.receiveShadow = true;
    obj.add(sideR);

    const header = new THREE.Mesh(headerGeo, wallBulkheadMat);
    header.position.set(0, 3.29, 0);
    header.castShadow = true;
    header.receiveShadow = true;
    obj.add(header);

    // Steel door frame jambs
    const jambL = new THREE.Mesh(jambPostGeo, frameSteelMat);
    jambL.position.set(-0.92, 1.34, 0);
    obj.add(jambL);

    const jambR = new THREE.Mesh(jambPostGeo, frameSteelMat);
    jambR.position.set(0.92, 1.34, 0);
    obj.add(jambR);

    const lintel = new THREE.Mesh(jambLintelGeo, frameSteelMat);
    lintel.position.set(0, 2.68, 0);
    obj.add(lintel);

    // Hinged door pivot at left jamb
    const initialAngle = p.initialOpen ? 1.52 : p.ajar ? 0.24 : 0;
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.88, 0, 0);
    doorPivot.rotation.y = initialAngle;
    obj.add(doorPivot);

    const lowerPanel = new THREE.Mesh(lowerLeafGeo, doorLeafMat);
    lowerPanel.position.set(0.88, 0.78, 0);
    lowerPanel.castShadow = true;
    lowerPanel.receiveShadow = true;
    doorPivot.add(lowerPanel);

    const upperPanel = new THREE.Mesh(upperLeafGeo, doorLeafMat);
    upperPanel.position.set(0.88, 2.48, 0);
    upperPanel.castShadow = true;
    doorPivot.add(upperPanel);

    const stileL = new THREE.Mesh(stileLeftGeo, doorLeafMat);
    stileL.position.set(0.28, 1.93, 0);
    stileL.castShadow = true;
    doorPivot.add(stileL);

    const stileR = new THREE.Mesh(stileRightGeo, doorLeafMat);
    stileR.position.set(1.48, 1.93, 0);
    stileR.castShadow = true;
    doorPivot.add(stileR);

    const windowPane = new THREE.Mesh(glassGeo, wiredGlassMat);
    windowPane.position.set(0.88, 1.93, 0);
    doorPivot.add(windowPane);

    const handle = new THREE.Mesh(handleGeo, handleChromeMat);
    handle.position.set(1.58, 1.06, 0);
    doorPivot.add(handle);

    group.add(obj);

    // Permanent side bulkhead colliders
    colliders.push(
      p.orientation === 'ns'
        ? { minX: p.x - 2.0, maxX: p.x - 0.9, minZ: p.z - 0.14, maxZ: p.z + 0.14, height: 3.9, blocksSight: true }
        : { minX: p.x - 0.14, maxX: p.x + 0.14, minZ: p.z - 2.0, maxZ: p.z - 0.9, height: 3.9, blocksSight: true }
    );
    colliders.push(
      p.orientation === 'ns'
        ? { minX: p.x + 0.9, maxX: p.x + 2.0, minZ: p.z - 0.14, maxZ: p.z + 0.14, height: 3.9, blocksSight: true }
        : { minX: p.x - 0.14, maxX: p.x + 0.14, minZ: p.z + 0.9, maxZ: p.z + 2.0, height: 3.9, blocksSight: true }
    );

    // Live mutable door leaf collider
    const isInitiallyOpen = Math.abs(initialAngle) > 0.75;
    const doorCollider: PropCollider = isInitiallyOpen
      ? { minX: p.x - 0.05, maxX: p.x - 0.04, minZ: p.z - 0.05, maxZ: p.z - 0.04, height: 0, blocksSight: false, isDoor: true }
      : p.orientation === 'ns'
        ? { minX: p.x - 0.9, maxX: p.x + 0.9, minZ: p.z - 0.11, maxZ: p.z + 0.11, height: 2.68, blocksSight: Math.abs(initialAngle) <= 0.35, isDoor: true }
        : { minX: p.x - 0.11, maxX: p.x + 0.11, minZ: p.z - 0.9, maxZ: p.z + 0.9, height: 2.68, blocksSight: Math.abs(initialAngle) <= 0.35, isDoor: true };
    colliders.push(doorCollider);

    doors.push({
      group: obj,
      doorPivot,
      x: p.x,
      z: p.z,
      orientation: p.orientation,
      isOpen: isInitiallyOpen,
      targetAngle: initialAngle,
      currentAngle: initialAngle,
      bashDelay: 0,
      doorCollider,
    });
  }

  return {
    group,
    doors,
    colliders,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
