import * as THREE from 'three';
import { BackroomsAudio } from './audio';
import { ProceduralTextureSet } from './textures';
import { LobbyMember, RemotePlayerSync } from './types';

export interface SurvivorAvatarRig {
  id: string;
  name: string;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flashlight: THREE.SpotLight;
  flashlightTarget: THREE.Object3D;
  volumetricBeam: THREE.Mesh;
  contactShadow: THREE.Mesh;
  bloodDecal: THREE.Mesh;
  nameTagSprite: THREE.Sprite | null;
  // Interpolation targets
  targetPos: THREE.Vector3;
  targetYaw: number;
  targetPitch: number;
  crouching: boolean;
  sprinting: boolean;
  flashlightOn: boolean;
  isDowned: boolean;
  downedTimer: number;
  walkCycle: number;
  lastSeenTime: number;
}

export function createSurvivorAvatarRig(
  id: string,
  name: string,
  textures: ProceduralTextureSet
): SurvivorAvatarRig {
  const root = new THREE.Group();
  root.name = `survivor_${id}`;

  // 1. Ground Contact Shadow
  const shadowGeo = new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // Blood Decal beneath downed survivor
  const bloodGeo = new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2);
  const bloodMat = new THREE.MeshBasicMaterial({
    map: textures.floorMap,
    color: 0x5a0303,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const bloodDecal = new THREE.Mesh(bloodGeo, bloodMat);
  bloodDecal.position.y = 0.02;
  root.add(bloodDecal);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Materials
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x2d4642,
    roughness: 0.82,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1a2123,
    roughness: 0.88,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9b29c,
    roughness: 0.65,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1f1715,
    roughness: 0.9,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x7c8a8e,
    roughness: 0.35,
    metalness: 0.8,
  });

  // Torso / Lab coat
  const torsoGeo = new THREE.BoxGeometry(0.52, 0.72, 0.28);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 1.05;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);
  bodyPivot.add(head);

  const headGeo = new THREE.BoxGeometry(0.26, 0.28, 0.26);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Hair / Medical cap
  const capGeo = new THREE.BoxGeometry(0.28, 0.12, 0.28);
  const cap = new THREE.Mesh(capGeo, hairMat);
  cap.position.y = 0.12;
  head.add(cap);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.12, 0.58, 0.14);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.33, 1.35, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, coatMat);
  leftArmMesh.position.y = -0.26;
  leftArm.add(leftArmMesh);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.33, 1.35, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, coatMat);
  rightArmMesh.position.y = -0.26;
  rightArm.add(rightArmMesh);
  bodyPivot.add(rightArm);

  // Handheld 3D Flashlight in right hand
  const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.24, 8), metalMat);
  torchBody.rotation.x = Math.PI / 2;
  torchBody.position.set(0, -0.52, 0.14);
  rightArm.add(torchBody);

  const flashlight = new THREE.SpotLight(0xffebd0, 2.2, 22, Math.PI / 5, 0.65, 1.55);
  flashlight.position.set(0, -0.52, 0.26);
  rightArm.add(flashlight);

  const flashlightTarget = new THREE.Object3D();
  flashlightTarget.position.set(0, -0.52, 10);
  rightArm.add(flashlightTarget);
  flashlight.target = flashlightTarget;

  // Volumetric beam for other player's flashlight
  const beamLen = 9.0;
  const beamGeo = new THREE.CylinderGeometry(0.04, 2.1, beamLen, 16, 1, true);
  beamGeo.translate(0, -beamLen / 2, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe8cc,
    transparent: true,
    opacity: 0.045,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const volumetricBeam = new THREE.Mesh(beamGeo, beamMat);
  volumetricBeam.position.set(0, -0.52, 0.26);
  rightArm.add(volumetricBeam);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.16, 0.72, 0.18);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.72, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
  leftLegMesh.position.y = -0.36;
  leftLegMesh.castShadow = true;
  leftLeg.add(leftLegMesh);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.72, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
  rightLegMesh.position.y = -0.36;
  rightLegMesh.castShadow = true;
  rightLeg.add(rightLegMesh);
  bodyPivot.add(rightLeg);

  // Floating Name Tag (Canvas Sprite)
  let nameTagSprite: THREE.Sprite | null = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(8, 14, 20, 0.75)';
      ctx.strokeStyle = 'rgba(155, 226, 242, 0.6)';
      ctx.lineWidth = 2;
      ctx.fillRect(8, 8, 240, 48);
      ctx.strokeRect(8, 8, 240, 48);
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e8f6f9';
      ctx.fillText(name.slice(0, 14).toUpperCase(), 128, 32);

      const spriteTex = new THREE.CanvasTexture(canvas);
      spriteTex.colorSpace = THREE.SRGBColorSpace;
      const spriteMat = new THREE.SpriteMaterial({ map: spriteTex, depthTest: false });
      nameTagSprite = new THREE.Sprite(spriteMat);
      nameTagSprite.scale.set(1.4, 0.35, 1);
      nameTagSprite.position.set(0, 1.95, 0);
      root.add(nameTagSprite);
    }
  }

  return {
    id,
    name,
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    flashlight,
    flashlightTarget,
    volumetricBeam,
    contactShadow,
    bloodDecal,
    nameTagSprite,
    targetPos: new THREE.Vector3(),
    targetYaw: 0,
    targetPitch: 0,
    crouching: false,
    sprinting: false,
    flashlightOn: false,
    isDowned: false,
    downedTimer: 0,
    walkCycle: 0,
    lastSeenTime: 0,
  };
}

export function animateSurvivorAvatar(
  rig: SurvivorAvatarRig,
  delta: number,
  time: number
): void {
  // Smooth position & rotation interpolation
  rig.root.position.lerp(rig.targetPos, Math.min(1, 14 * delta));

  let diffYaw = rig.targetYaw - rig.root.rotation.y;
  while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
  while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
  rig.root.rotation.y += diffYaw * Math.min(1, 12 * delta);

  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, rig.targetPitch, 12, delta);

  // Flashlight state
  rig.flashlight.intensity = rig.flashlightOn ? 2.4 : 0;
  rig.volumetricBeam.visible = rig.flashlightOn;

  if (rig.isDowned) {
    // Collapsed prone onto the floor
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, -0.65, 8, delta);
    rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, Math.PI * 0.48, 8, delta);
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.35, 8, delta);
    rig.leftArm.rotation.x = 1.1;
    rig.rightArm.rotation.x = 1.4;
    (rig.bloodDecal.material as THREE.MeshBasicMaterial).opacity = Math.min(0.85, (25 - rig.downedTimer) / 10);
    rig.flashlight.intensity = rig.flashlightOn ? 0.8 : 0;
    return;
  }

  (rig.bloodDecal.material as THREE.MeshBasicMaterial).opacity = 0;
  const targetBodyY = rig.crouching ? -0.42 : 0;
  rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, targetBodyY, 10, delta);
  rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 10, delta);
  rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, rig.crouching ? 0.28 : 0, 10, delta);

  // Walking/running leg swing cycle
  const toDist = Math.hypot(
    rig.targetPos.x - rig.root.position.x,
    rig.targetPos.z - rig.root.position.z
  );
  const isMoving = toDist > 0.04;

  if (isMoving) {
    const cycleSpeed = rig.sprinting ? 14 : rig.crouching ? 6.5 : 9.5;
    rig.walkCycle += delta * cycleSpeed;
    const swingAmp = rig.sprinting ? 0.75 : rig.crouching ? 0.32 : 0.52;
    const sinCycle = Math.sin(rig.walkCycle);

    rig.leftLeg.rotation.x = sinCycle * swingAmp;
    rig.rightLeg.rotation.x = -sinCycle * swingAmp;
    rig.leftArm.rotation.x = -sinCycle * (swingAmp * 0.65);
    rig.rightArm.rotation.x = Math.PI * 0.42 + sinCycle * 0.15;
  } else {
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, delta);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, delta);
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 10, delta);
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, Math.PI * 0.4, 8, delta);
  }
}

export type NetworkEventType =
  | 'player_sync'
  | 'monster_sync'
  | 'world_state'
  | 'generator_lit'
  | 'door_toggle'
  | 'distraction_throw'
  | 'flare_ignite'
  | 'player_downed'
  | 'player_revived'
  | 'chat_event';

export interface MultiplayerPacket {
  type: NetworkEventType;
  senderId: string;
  data: any;
}

export class MultiplayerManager {
  private peer: any = null;
  private connections = new Map<string, any>();
  private role: 'none' | 'host' | 'client' = 'none';
  private roomCode: string | null = null;
  private localId: string = '';
  private localName: string = 'Survivor';
  private lobbyMembers = new Map<string, LobbyMember>();
  private avatars = new Map<string, SurvivorAvatarRig>();
  private voicePanners = new Map<string, { setPosition: (x: number, y: number, z: number, occ: boolean) => void; dispose: () => void }>();
  private localMediaStream: MediaStream | null = null;
  private voiceChatActive = false;
  private broadcastTimer = 0;

  public onMemberChange?: (members: LobbyMember[]) => void;
  public onGameStart?: () => void;
  public onRemoteThrow?: (kind: 'bottle' | 'eraser', x: number, y: number, z: number, vx: number, vy: number, vz: number) => void;
  public onRemoteFlare?: (x: number, z: number) => void;
  public onRemoteGenerator?: (index: number) => void;
  public onRemoteDoor?: (doorIndex: number, isOpen: boolean) => void;
  public onRemoteDowned?: (name: string, peerId: string) => void;
  public onRemoteRevived?: (name: string, peerId: string) => void;
  public onLocalRevived?: () => void;
  public onHostMonsterSync?: (monsters: any) => void;

  constructor() {
    this.localId = Math.random().toString(36).substring(2, 9);
  }

  public getRole(): 'none' | 'host' | 'client' {
    return this.role;
  }

  public getRoomCode(): string | null {
    return this.roomCode;
  }

  public getMembers(): LobbyMember[] {
    return Array.from(this.lobbyMembers.values());
  }

  public isVoiceChatActive(): boolean {
    return this.voiceChatActive;
  }

  private generateRoomCode(): string {
    const letters = 'BENH';
    const num = Math.floor(10 + Math.random() * 89);
    return `${letters}-${num}`;
  }

  public async hostRoom(playerName: string): Promise<string> {
    this.leaveRoom();
    this.localName = playerName || 'Chủ Phòng';
    const code = this.generateRoomCode();
    this.roomCode = code;
    this.role = 'host';

    const PeerModule = await import('peerjs');
    const PeerClass = PeerModule.default || (PeerModule as any).Peer || PeerModule;

    const peerId = `slitheringward-${code.toLowerCase()}`;
    const peer = new PeerClass(peerId, {
      debug: 1,
    });
    this.peer = peer;

    return new Promise((resolve, reject) => {
      peer.on('open', (id: string) => {
        this.localId = id;
        this.lobbyMembers.set(id, {
          id,
          name: this.localName,
          isHost: true,
          isReady: true,
        });
        this.onMemberChange?.(this.getMembers());
        resolve(code);
      });

      peer.on('connection', (conn: any) => {
        if (this.connections.size >= 3) {
          conn.close();
          return;
        }
        this.setupConnection(conn);
      });

      peer.on('call', (mediaConn: any) => {
        mediaConn.answer(this.localMediaStream || undefined);
        this.setupMediaConnection(mediaConn);
      });

      peer.on('error', (err: any) => {
        if (err.type === 'unavailable-id') {
          // Retry with new code
          this.hostRoom(playerName).then(resolve).catch(reject);
        } else {
          reject(err);
        }
      });
    });
  }

  public async joinRoom(code: string, playerName: string): Promise<boolean> {
    this.leaveRoom();
    const cleanCode = code.trim().toUpperCase();
    this.roomCode = cleanCode;
    this.localName = playerName || 'Người Sống Sót';
    this.role = 'client';

    const PeerModule = await import('peerjs');
    const PeerClass = PeerModule.default || (PeerModule as any).Peer || PeerModule;

    const myId = `client-${Math.random().toString(36).substring(2, 9)}`;
    const peer = new PeerClass(myId, { debug: 1 });
    this.peer = peer;

    return new Promise((resolve, reject) => {
      peer.on('open', (id: string) => {
        this.localId = id;
        const hostPeerId = `slitheringward-${cleanCode.toLowerCase()}`;
        const conn = peer.connect(hostPeerId, {
          reliable: false,
          metadata: { name: this.localName },
        });

        conn.on('open', () => {
          this.setupConnection(conn);
          this.sendPacket({
            type: 'chat_event',
            senderId: this.localId,
            data: { event: 'join_lobby', name: this.localName },
          });
          resolve(true);
        });

        conn.on('error', (err: any) => {
          reject(err);
        });
      });

      peer.on('call', (mediaConn: any) => {
        mediaConn.answer(this.localMediaStream || undefined);
        this.setupMediaConnection(mediaConn);
      });

      peer.on('error', (err: any) => {
        reject(err);
      });
    });
  }

  private setupConnection(conn: any): void {
    const peerId = conn.peer;
    this.connections.set(peerId, conn);

    conn.on('data', (raw: any) => {
      this.handlePacket(raw, conn);
    });

    conn.on('close', () => {
      this.connections.delete(peerId);
      this.lobbyMembers.delete(peerId);
      const rig = this.avatars.get(peerId);
      if (rig) {
        rig.root.parent?.remove(rig.root);
        this.avatars.delete(peerId);
      }
      const panner = this.voicePanners.get(peerId);
      if (panner) {
        panner.dispose();
        this.voicePanners.delete(peerId);
      }
      this.onMemberChange?.(this.getMembers());
    });
  }

  private setupMediaConnection(mediaConn: any): void {
    mediaConn.on('stream', (remoteStream: MediaStream) => {
      const peerId = mediaConn.peer;
      (mediaConn as any).remoteStream = remoteStream;
    });
  }

  private handlePacket(packet: MultiplayerPacket, conn: any): void {
    if (!packet || typeof packet.type !== 'string') return;

    if (packet.type === 'chat_event') {
      const d = packet.data;
      if (d?.event === 'join_lobby') {
        this.lobbyMembers.set(packet.senderId, {
          id: packet.senderId,
          name: d.name || 'Survivor',
          isHost: false,
          isReady: true,
        });
        this.onMemberChange?.(this.getMembers());
        if (this.role === 'host') {
          // Replicate lobby members to all clients
          this.broadcastPacket({
            type: 'chat_event',
            senderId: this.localId,
            data: { event: 'lobby_sync', members: this.getMembers() },
          });
        }
      } else if (d?.event === 'lobby_sync' && Array.isArray(d.members)) {
        this.lobbyMembers.clear();
        d.members.forEach((m: LobbyMember) => this.lobbyMembers.set(m.id, m));
        this.onMemberChange?.(this.getMembers());
      } else if (d?.event === 'start_game') {
        this.onGameStart?.();
      }
    } else if (packet.type === 'player_sync') {
      const p = packet.data as RemotePlayerSync;
      if (p && p.id && p.id !== this.localId) {
        const rig = this.avatars.get(p.id);
        if (rig) {
          rig.targetPos.set(p.x, p.y, p.z);
          rig.targetYaw = p.yaw;
          rig.targetPitch = p.pitch;
          rig.crouching = p.crouching;
          rig.sprinting = p.sprinting;
          rig.flashlightOn = p.flashlightOn;
          rig.isDowned = p.isDowned;
          rig.downedTimer = p.downedTimer;
          rig.lastSeenTime = performance.now();
        }
        if (this.role === 'host') {
          // Relay to other clients
          this.connections.forEach((c, id) => {
            if (id !== conn.peer && c.open) {
              c.send(packet);
            }
          });
        }
      }
    } else if (packet.type === 'monster_sync') {
      if (this.role === 'client') {
        this.onHostMonsterSync?.(packet.data);
      }
    } else if (packet.type === 'distraction_throw') {
      const d = packet.data;
      this.onRemoteThrow?.(d.kind, d.x, d.y, d.z, d.vx, d.vy, d.vz);
    } else if (packet.type === 'flare_ignite') {
      const d = packet.data;
      this.onRemoteFlare?.(d.x, d.z);
    } else if (packet.type === 'generator_lit') {
      this.onRemoteGenerator?.(packet.data.index);
    } else if (packet.type === 'door_toggle') {
      this.onRemoteDoor?.(packet.data.doorIndex, packet.data.isOpen);
    } else if (packet.type === 'player_downed') {
      this.onRemoteDowned?.(packet.data.name, packet.senderId);
      const mem = this.lobbyMembers.get(packet.senderId);
      if (mem) mem.isDowned = true;
      this.onMemberChange?.(this.getMembers());
      if (this.role === 'host') {
        this.connections.forEach((c, id) => {
          if (id !== conn.peer && c.open) c.send(packet);
        });
      }
    } else if (packet.type === 'player_revived') {
      this.onRemoteRevived?.(packet.data.name, packet.senderId);
      const mem = this.lobbyMembers.get(packet.senderId);
      if (mem) mem.isDowned = false;
      this.onMemberChange?.(this.getMembers());
      if (packet.senderId === this.localId) {
        this.onLocalRevived?.();
      }
      if (this.role === 'host') {
        this.connections.forEach((c, id) => {
          if (id !== conn.peer && c.open) c.send(packet);
        });
      }
    }
  }

  public sendPacket(packet: MultiplayerPacket): void {
    if (this.connections.size === 0) return;
    this.connections.forEach((conn) => {
      if (conn.open) {
        conn.send(packet);
      }
    });
  }

  public broadcastPacket(packet: MultiplayerPacket): void {
    this.sendPacket(packet);
  }

  public launchGame(): void {
    if (this.role !== 'host') return;
    this.broadcastPacket({
      type: 'chat_event',
      senderId: this.localId,
      data: { event: 'start_game' },
    });
    this.onGameStart?.();
  }

  public async toggleVoiceChat(audio: BackroomsAudio): Promise<boolean> {
    if (this.voiceChatActive) {
      this.stopVoiceChat();
      return false;
    } else {
      return this.startVoiceChat(audio);
    }
  }

  public async startVoiceChat(audio: BackroomsAudio): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      this.localMediaStream = stream;
      this.voiceChatActive = true;

      // Call all connected peers
      this.connections.forEach((conn, peerId) => {
        if (this.peer && conn.open) {
          const call = this.peer.call(peerId, stream);
          call.on('stream', (remoteStream: MediaStream) => {
            this.bindPeerAudioStream(peerId, remoteStream, audio);
          });
        }
      });
      return true;
    } catch {
      this.voiceChatActive = false;
      return false;
    }
  }

  public stopVoiceChat(): void {
    this.voiceChatActive = false;
    if (this.localMediaStream) {
      this.localMediaStream.getTracks().forEach((t) => t.stop());
      this.localMediaStream = null;
    }
  }

  private bindPeerAudioStream(peerId: string, stream: MediaStream, audio: BackroomsAudio): void {
    if (this.voicePanners.has(peerId)) {
      this.voicePanners.get(peerId)?.dispose();
    }
    const panner = audio.createPeerVoicePanner(stream);
    if (panner) {
      this.voicePanners.set(peerId, panner);
    }
  }

  public syncLocalPlayer(
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    crouching: boolean,
    sprinting: boolean,
    flashlightOn: boolean,
    heldKind: string,
    isDowned: boolean,
    downedTimer: number,
    delta: number
  ): void {
    if (this.role === 'none') return;
    this.broadcastTimer += delta;
    if (this.broadcastTimer >= 0.04) {
      // 25 ticks/sec
      this.broadcastTimer = 0;
      this.sendPacket({
        type: 'player_sync',
        senderId: this.localId,
        data: {
          id: this.localId,
          name: this.localName,
          x,
          y,
          z,
          yaw,
          pitch,
          crouching,
          sprinting,
          flashlightOn,
          heldKind,
          isDowned,
          downedTimer,
          voiceActive: this.voiceChatActive,
        },
      });
    }
  }

  public updateAvatars(
    delta: number,
    time: number,
    scene: THREE.Scene,
    textures: ProceduralTextureSet,
    audio: BackroomsAudio
  ): void {
    if (this.role === 'none') return;

    // Check newly connected members that need an avatar
    this.lobbyMembers.forEach((member, peerId) => {
      if (peerId !== this.localId && !this.avatars.has(peerId)) {
        const rig = createSurvivorAvatarRig(peerId, member.name, textures);
        scene.add(rig.root);
        this.avatars.set(peerId, rig);
      }
    });

    // Update existing avatars
    this.avatars.forEach((rig, peerId) => {
      animateSurvivorAvatar(rig, delta, time);

      // Update 3D spatial voice position
      const panner = this.voicePanners.get(peerId);
      if (panner) {
        panner.setPosition(
          rig.root.position.x,
          rig.root.position.y + 1.5,
          rig.root.position.z,
          false
        );
      }
    });
  }

  public getNearestDownedTeammate(px: number, pz: number, maxDist = 2.4): SurvivorAvatarRig | null {
    let nearest: SurvivorAvatarRig | null = null;
    let minDist = maxDist;

    this.avatars.forEach((rig) => {
      if (rig.isDowned) {
        const d = Math.hypot(rig.root.position.x - px, rig.root.position.z - pz);
        if (d < minDist) {
          minDist = d;
          nearest = rig;
        }
      }
    });

    return nearest;
  }

  public notifyPlayerDowned(): void {
    if (this.role === 'none') return;
    this.broadcastPacket({
      type: 'player_downed',
      senderId: this.localId,
      data: { name: this.localName },
    });
  }

  public notifyPlayerRevived(targetPeerId: string): void {
    if (this.role === 'none') return;
    this.broadcastPacket({
      type: 'player_revived',
      senderId: targetPeerId,
      data: { name: this.lobbyMembers.get(targetPeerId)?.name || 'Survivor' },
    });
  }

  public broadcastMonsterSync(data: any): void {
    if (this.role !== 'host') return;
    this.broadcastPacket({
      type: 'monster_sync',
      senderId: this.localId,
      data,
    });
  }

  public notifyThrow(kind: 'bottle' | 'eraser', x: number, y: number, z: number, vx: number, vy: number, vz: number): void {
    if (this.role === 'none') return;
    this.broadcastPacket({
      type: 'distraction_throw',
      senderId: this.localId,
      data: { kind, x, y, z, vx, vy, vz },
    });
  }

  public notifyFlare(x: number, z: number): void {
    if (this.role === 'none') return;
    this.broadcastPacket({
      type: 'flare_ignite',
      senderId: this.localId,
      data: { x, z },
    });
  }

  public notifyGeneratorLit(index: number): void {
    if (this.role === 'none') return;
    this.broadcastPacket({
      type: 'generator_lit',
      senderId: this.localId,
      data: { index },
    });
  }

  public notifyDoorToggle(doorIndex: number, isOpen: boolean): void {
    if (this.role === 'none') return;
    this.broadcastPacket({
      type: 'door_toggle',
      senderId: this.localId,
      data: { doorIndex, isOpen },
    });
  }

  public leaveRoom(): void {
    this.stopVoiceChat();
    this.connections.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // Ignore
      }
    });
    this.connections.clear();
    this.lobbyMembers.clear();

    this.avatars.forEach((rig) => {
      rig.root.parent?.remove(rig.root);
    });
    this.avatars.clear();

    this.voicePanners.forEach((p) => p.dispose());
    this.voicePanners.clear();

    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore
      }
      this.peer = null;
    }

    this.role = 'none';
    this.roomCode = null;
  }

  public dispose(): void {
    this.leaveRoom();
  }
}
