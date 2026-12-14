import * as THREE from 'three';
import { HospitalPropPlacement, MirrorPlacement, WallPosterPlacement } from './maze';
import { ensureAoUv1, ProceduralTextureSet } from './textures';
import { PropCollider, WorldItemKind } from './types';

export interface WorldItemInstance {
  kind: WorldItemKind;
  group: THREE.Group;
  floatingPart: THREE.Group;
  glintLight: THREE.PointLight | null;
  x: number;
  y: number;
  z: number;
  collected: boolean;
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
  kind: 'shark' | 'nurse';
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
          map: mp.kind === 'shark' ? textures.reflectionSharkMap : textures.reflectionNurseMap,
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

  // Bottle Geometries
  const botBodyGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.05, 0.2, 10));
  const botShoulderGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.048, 0.06, 10));
  const botNeckGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.085, 10));

  // Eraser Geometries
  const erWoodGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.026, 0.068));
  const erFeltGeo = trackGeo(new THREE.BoxGeometry(0.162, 0.028, 0.07));

  const createInstance = (
    kind: WorldItemKind,
    x: number,
    y: number,
    z: number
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
      // Chalkboard Eraser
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

  const createThrowableMesh = (kind: 'bottle' | 'eraser'): THREE.Group => {
    const g = new THREE.Group();
    if (kind === 'bottle') {
      const body = new THREE.Mesh(botBodyGeo, bottleGlassMat);
      g.add(body);
      const neck = new THREE.Mesh(botNeckGeo, bottleGlassMat);
      neck.position.y = 0.14;
      g.add(neck);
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
