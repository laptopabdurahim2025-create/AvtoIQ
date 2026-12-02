import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { driveAudio } from "./carAudio";
import {
  getWeatherGripAndBrake,
  type CarPhysicsState,
  type ObstacleBox,
  type WalkerState,
} from "./carPhysics";
import { loadCharacterRig, type CharacterRig } from "./characterLoader";
import { loadCityAndNatureProps, type PropPlacement } from "./propsLoader";
import {
  createCrashFxSystem,
  createRaceArenaWorld,
  createTaxiMissionSystem,
  type RaceArenaController,
} from "./raceAndTaxiSystems";
import {
  createAsphaltStencilTexture,
  createAsphaltTextures,
  createBannerTexture,
  createChevronFlowTexture,
  createCurbStripeTexture,
  createGrassTexture,
  createHazardStripeTexture,
  createSidewalkTexture,
} from "./textures";
import type {
  CustomMapPropSpec,
  DriveControlsInput,
  DriveGameMode,
  MissionStage,
  PickupItemState,
  RaceHudState,
  TaxiHudState,
  TrafficMiniPose,
  ViolationEvent,
  WeatherMode,
} from "./types";
import {
  createAmbulance103Vehicle,
  createAzsGasStationPlaza,
  createFuelOrEvStation,
  createPineTreeCluster,
  createRailwayCrossingRig,
  createRealisticTrafficGlbCar,
  createSpeedBumpMesh,
  type AzsGasStationPlaza,
  type RailwayCrossingRig,
} from "./worldStructures";

interface ConeCollider {
  mesh: THREE.Group;
  x: number;
  z: number;
  hitCooldown: number;
}

interface TrafficAgent {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  waypoints: Array<{ x: number; z: number }>;
  wpIndex: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  hitCooldown: number;
  kind?: "traffic" | "ambulance";
  beaconRed?: THREE.MeshStandardMaterial;
  beaconBlue?: THREE.MeshStandardMaterial;
  yielded?: boolean;
}

interface PickupMeshItem extends PickupItemState {
  mesh: THREE.Group;
}

export interface WorldUpdateResult {
  stages: MissionStage[];
  score: number;
  elapsedSec: number;
  violations: ViolationEvent[];
  activeSpeedLimit: number;
  parkSensorDistM: number | null;
  trafficLightPhase: "green" | "yellow" | "red" | null;
  latestToast: { text: string; tone: "ok" | "warn" | "bad" } | null;
  radarFlashMsg: string | null;
  finished: boolean;
  passed: boolean | null;
  nearInspector: boolean;
  inspectorMessage: string | null;
  sessionBonusCoins: number;
  sessionBonusXp: number;
  pickups: PickupItemState[];
  traffic: TrafficMiniPose[];
  isSkidding: boolean;
  slipAmount: number;
  brakingDistM: number;
  surfaceGripPct: number;
  weatherCoachTip: string | null;
  slopePct: number;
  fuelPct: number;
  refueling: boolean;
  railwayClosed: boolean;
  ambulanceNear: boolean;
  strictSpeedCapKmh: number | null;
  quizTriggerTopic: string | null;
  carHealthPct: number;
  crashed: boolean;
  crashReason: string | null;
  nitroPct: number;
  nitroActive: boolean;
  raceState: RaceHudState | null;
  taxiState: TaxiHudState | null;
  forceOpenDoors: boolean;
  forceOpenTrunk: boolean;
  lockRaceStart: boolean;
}

export interface WorldController {
  mode: DriveGameMode;
  worldBoundsHalf: number;
  spawnPose: { x: number; z: number; yaw: number };
  inspectorPos: { x: number; z: number };
  getObstacles: () => ObstacleBox[];
  heightAt: (x: number, z: number) => number;
  slopeAt: (x: number, z: number, yaw: number) => number;
  getMaxSpeedCapKmh: () => number | null;
  isNitroAvailable: () => boolean;
  notifyCrash: (impactSpeedKmh: number, hitLabel?: string, seatbeltOn?: boolean) => void;
  repairCar: () => void;
  applyQuizOutcome: (isCorrect: boolean) => void;
  emergencyRefuel: () => void;
  setEnvironmentLook: (night: boolean, weather: WeatherMode) => void;
  update: (
    car: CarPhysicsState,
    walker: WalkerState,
    isOnFoot: boolean,
    controls: DriveControlsInput,
    dt: number,
    timeSec: number
  ) => WorldUpdateResult;
  dispose: () => void;
}

type SignKind =
  | "stop"
  | "speed30"
  | "speed40"
  | "speed60"
  | "noentry"
  | "noparking"
  | "park"
  | "roundabout"
  | "pedestrian"
  | "ev";

function makeSignTexture(kind: SignKind): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);

  if (kind === "stop") {
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    const r = 232;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const x = 256 + r * Math.cos(a);
      const y = 256 + r * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 20;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 124px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STOP", 256, 266);
  } else if (kind === "speed30" || kind === "speed40" || kind === "speed60") {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(256, 256, 232, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 46;
    ctx.strokeStyle = "#DC2626";
    ctx.stroke();
    ctx.fillStyle = "#0F172A";
    ctx.font = "900 185px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(kind === "speed30" ? "30" : kind === "speed40" ? "40" : "60", 256, 272);
  } else if (kind === "noentry") {
    // 3.1 Kirish taqiqlangan (Red circle with white horizontal bar)
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.arc(256, 256, 232, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(92, 212, 328, 88);
  } else if (kind === "noparking") {
    // 3.27 To'xtash taqiqlangan (Blue fill, thick red border, red X)
    ctx.fillStyle = "#1D4ED8";
    ctx.beginPath();
    ctx.arc(256, 256, 232, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 46;
    ctx.strokeStyle = "#DC2626";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(106, 106);
    ctx.lineTo(406, 406);
    ctx.moveTo(406, 106);
    ctx.lineTo(106, 406);
    ctx.lineWidth = 38;
    ctx.strokeStyle = "#DC2626";
    ctx.stroke();
  } else if (kind === "roundabout") {
    ctx.fillStyle = "#2563EB";
    ctx.beginPath();
    ctx.arc(256, 256, 232, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 18;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(256, 256, 118, 0.3, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 76px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("↻", 256, 282);
  } else if (kind === "pedestrian") {
    ctx.fillStyle = "#2563EB";
    ctx.fillRect(32, 32, 448, 448);
    ctx.lineWidth = 18;
    ctx.strokeStyle = "#FFFFFF";
    ctx.strokeRect(42, 42, 428, 428);
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(256, 90);
    ctx.lineTo(410, 395);
    ctx.lineTo(102, 395);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 125px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🚶", 256, 345);
  } else if (kind === "ev") {
    ctx.fillStyle = "#059669";
    ctx.fillRect(32, 32, 448, 448);
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#A7F3D0";
    ctx.strokeRect(42, 42, 428, 428);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 132px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EV⚡", 256, 268);
  } else {
    ctx.fillStyle = "#2563EB";
    ctx.fillRect(32, 32, 448, 448);
    ctx.lineWidth = 18;
    ctx.strokeStyle = "#FFFFFF";
    ctx.strokeRect(42, 42, 428, 428);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 240px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", 256, 272);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadSign(
  kind: SignKind,
  x: number,
  z: number,
  rotY = 0,
  sizeM = 1.72
): THREE.Group {
  const g = new THREE.Group();
  const poleH = 4.0;
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    metalness: 0.7,
    roughness: 0.25,
  });
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, poleH, 12),
    steelMat
  );
  pole.position.y = poleH * 0.5;
  pole.castShadow = true;

  const baseCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
  );
  baseCollar.position.y = 0.11;

  const tex = makeSignTexture(kind);
  const plateMat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    roughness: 0.42,
    metalness: 0.05,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.05,
    side: THREE.DoubleSide,
  });

  const plate = new THREE.Mesh(new THREE.PlaneGeometry(sizeM, sizeM), plateMat);
  plate.position.set(0, poleH + sizeM * 0.22, 0.08);
  plate.castShadow = true;

  const backPlate = plate.clone();
  backPlate.position.z = -0.08;
  backPlate.rotation.y = Math.PI;

  g.add(pole, baseCollar, plate, backPlate);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function createTrafficCone(x: number, z: number): ConeCollider {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.08, 0.64),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
  );
  base.position.y = 0.04;
  base.castShadow = true;

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.88, 16),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
  );
  cone.position.y = 0.48;
  cone.castShadow = true;

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.17, 0.22, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
    })
  );
  band.position.y = 0.5;

  g.add(base, cone, band);
  g.position.set(x, 0, z);
  return { mesh: g, x, z, hitCooldown: 0 };
}

function createStreetLamp(
  x: number,
  z: number,
  rotY: number,
  lampMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 6.8, 10),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.3 })
  );
  pole.position.y = 3.4;
  pole.castShadow = true;

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.12, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65 })
  );
  arm.position.set(0, 6.7, 0.85);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.25,
  });
  lampMats.push(bulbMat);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.78), bulbMat);
  head.position.set(0, 6.6, 1.6);

  g.add(pole, arm, head);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function createOverheadTrafficGantry(
  x: number,
  z: number,
  rotY = 0
): {
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.75,
    roughness: 0.25,
  });
  const hazardMat = new THREE.MeshStandardMaterial({ map: createHazardStripeTexture(3) });

  const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 6.4, 12), steelMat);
  leftPost.position.set(-6.5, 3.2, 0);
  leftPost.castShadow = true;

  const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 6.4, 12), steelMat);
  rightPost.position.set(6.5, 3.2, 0);
  rightPost.castShadow = true;

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.36, 0.36), steelMat);
  topBeam.position.set(0, 6.25, 0);
  topBeam.castShadow = true;

  const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.7, 0.58), hazardMat);
  baseL.position.set(-6.5, 0.35, 0);
  const baseR = baseL.clone();
  baseR.position.set(6.5, 0.35, 0);

  const redMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xef4444,
    emissiveIntensity: 0,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x064e3b,
    emissive: 0x10b981,
    emissiveIntensity: 2.8,
  });

  [-2.4, 2.4].forEach((ox) => {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 2.6, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
    );
    housing.position.set(ox, 5.4, 0);

    [-0.36, 0.36].forEach((faceZ) => {
      const rL = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), redMat);
      rL.position.set(ox, 6.1, faceZ);
      const yL = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), yellowMat);
      yL.position.set(ox, 5.4, faceZ);
      const gL = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), greenMat);
      gL.position.set(ox, 4.7, faceZ);
      g.add(rL, yL, gL);
    });
    g.add(housing);
  });

  g.add(leftPost, rightPost, topBeam, baseL, baseR);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return { group: g, redMat, yellowMat, greenMat };
}

function createStartArch(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const colMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.3,
    roughness: 0.4,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.4,
    roughness: 0.3,
  });

  const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.8, 0.8), colMat);
  leftCol.position.set(-5.8, 2.9, 0);
  leftCol.castShadow = true;

  const rightCol = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.8, 0.8), colMat);
  rightCol.position.set(5.8, 2.9, 0);
  rightCol.castShadow = true;

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.45, 0.9), accentMat);
  topBeam.position.set(0, 5.45, 0);
  topBeam.castShadow = true;

  const bannerTex = createBannerTexture("AVTOIQ • YHXX", "O‘ZBEKISTON RESPUBLIKASI AVTODROM");
  const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 1.15), bannerMat);
  banner.position.set(0, 5.45, 0.47);
  const bannerBack = banner.clone();
  bannerBack.position.z = -0.47;
  bannerBack.rotation.y = Math.PI;

  const booth = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 2.9, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
  );
  booth.position.set(-7.9, 1.45, 0);
  booth.castShadow = true;

  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.26, 3.6), accentMat);
  boothRoof.position.set(-7.9, 2.98, 0);

  const boothWindow = new THREE.Mesh(
    new THREE.BoxGeometry(3.04, 1.15, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.6, roughness: 0.12 })
  );
  boothWindow.position.set(-7.9, 1.75, 0);

  const barTex = createCurbStripeTexture(6);
  const shlagbaum = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.16, 0.16),
    new THREE.MeshStandardMaterial({ map: barTex })
  );
  shlagbaum.position.set(-3.9, 3.1, 0.4);
  shlagbaum.rotation.z = -Math.PI / 4;

  g.add(leftCol, rightCol, topBeam, banner, bannerBack, booth, boothRoof, boothWindow, shlagbaum);
  g.position.set(x, 0, z);
  return g;
}

function createTargetBeacon(): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.9, 36),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;

  const arrow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.6, 0),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.4,
    })
  );
  arrow.position.y = 3.4;

  g.add(ring, arrow);
  return g;
}

function createPickupMesh(kind: "coin" | "xp"): THREE.Group {
  const g = new THREE.Group();
  if (kind === "coin") {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.14, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.85,
        metalness: 0.75,
        roughness: 0.2,
      })
    );
    coin.rotation.x = Math.PI / 2;
    g.add(coin);
  } else {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.52, 0),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.0,
        metalness: 0.4,
        roughness: 0.18,
      })
    );
    g.add(gem);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 0.98, 24),
    new THREE.MeshBasicMaterial({
      color: kind === "coin" ? 0xfacc15 : 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.5,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.92;
  g.add(ring);

  return g;
}

function createSmoothMountainHorizon(): {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
} {
  // Organic vertex-displaced distant terrain ridge ring instead of sharp low-poly cones
  const group = new THREE.Group();
  const geom = new THREE.CylinderGeometry(310, 390, 42, 72, 4, true);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0) {
      const ang = Math.atan2(z, x);
      const ridge =
        Math.sin(ang * 5) * 10 +
        Math.cos(ang * 11) * 6 +
        Math.sin(ang * 19) * 3.5;
      pos.setY(i, Math.max(6, y + ridge));
    }
  }
  geom.computeVertexNormals();
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x2f4f42,
    roughness: 0.96,
    side: THREE.BackSide,
  });
  const mesh = new THREE.Mesh(geom, mountainMat);
  mesh.position.y = 14;
  group.add(mesh);
  return { group, material: mountainMat };
}

function cosSmooth01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 0.5 - 0.5 * Math.cos(Math.PI * c);
}

function cosSlope01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 0.5 * Math.PI * Math.sin(Math.PI * c);
}

function createCurvedOverpassMesh(
  width: number,
  length: number,
  segments: number,
  evalY: (localLongitudinal: number) => number,
  material: THREE.Material
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, length, 2, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const zLocal = pos.getZ(i);
    pos.setY(i, Math.max(0.025, evalY(zLocal) + 0.02));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createDriveWorld(
  scene: THREE.Scene,
  mode: DriveGameMode,
  customMapProps: CustomMapPropSpec[] = []
): WorldController {
  const WORLD_BOUNDS_HALF = 165;
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const obstacles: ObstacleBox[] = [];
  const cones: ConeCollider[] = [];
  const lampMats: THREE.MeshStandardMaterial[] = [];
  const asphaltMats: THREE.MeshStandardMaterial[] = [];
  const chevronMats: THREE.MeshBasicMaterial[] = [];
  const clouds: THREE.Group[] = [];
  const trafficAgents: TrafficAgent[] = [];
  const pickups: PickupMeshItem[] = [];

  const beacon = createTargetBeacon();
  worldGroup.add(beacon);

  // Physical Preetham Atmospheric Sky Shader
  const sky = new Sky();
  sky.scale.setScalar(1200);
  worldGroup.add(sky);

  let currentWeather: WeatherMode = "clear";
  const sunVec = new THREE.Vector3();
  const updateSkyShader = (night: boolean, weather: WeatherMode) => {
    const uniforms = sky.material.uniforms;
    uniforms["turbidity"].value =
      weather === "fog" ? 13 : weather === "rain" ? 11 : weather === "snow" ? 8.5 : night ? 1.8 : 2.8;
    uniforms["rayleigh"].value = night
      ? 0.22
      : weather === "fog"
        ? 0.42
        : weather === "rain"
          ? 0.85
          : weather === "snow"
            ? 0.58
            : 1.45;
    uniforms["mieCoefficient"].value = 0.002;
    uniforms["mieDirectionalG"].value = 0.78;
    const phi = THREE.MathUtils.degToRad(
      night ? 98 : weather === "fog" ? 74 : weather === "snow" ? 68 : weather === "rain" ? 72 : 66
    );
    const theta = THREE.MathUtils.degToRad(215);
    sunVec.setFromSphericalCoords(1, phi, theta);
    uniforms["sunPosition"].value.copy(sunVec);
  };
  updateSkyShader(false, "clear");

  // PBR Textures (Diffuse + Normal + Roughness)
  const grassTex = createGrassTexture(72, 72);
  const asphaltPbr = createAsphaltTextures(20, 20);
  const sidewalkTex = createSidewalkTexture(18, 2);
  const curbTex12 = createCurbStripeTexture(16);
  const curbTex6 = createCurbStripeTexture(6);
  const hazardTex = createHazardStripeTexture(4);
  const chevronTex = createChevronFlowTexture(6);

  // 900m x 900m Meadow Terrain Base (transitions to frost/snow in Winter Weather)
  const groundMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  const horizon = createSmoothMountainHorizon();
  const mountainMat = horizon.material;
  worldGroup.add(horizon.group);

  // Fluffy Soft Sky Clouds
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.12,
    transparent: true,
    opacity: 0.92,
  });
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    [
      [0, 0, 0, 5.8],
      [4.5, -0.5, 0.8, 4.4],
      [-4.2, -0.6, -0.6, 4.0],
    ].forEach(([px, py, pz, r]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), cloudMat);
      p.position.set(px, py, pz);
      p.scale.y = 0.45;
      cg.add(p);
    });
    const angle = (i / 18) * Math.PI * 2;
    const dist = 155 + (i % 4) * 35;
    cg.position.set(Math.cos(angle) * dist, 58 + (i % 4) * 6, Math.sin(angle) * dist);
    worldGroup.add(cg);
    clouds.push(cg);
  }

  // Dynamic 3D Precipitation System (fast streaks in Rain, swirling flakes in Snow)
  const RAIN_COUNT = 1400;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(RAIN_COUNT * 3);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 76;
    rainPositions[i * 3 + 1] = Math.random() * 28;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 76;
  }
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.24,
    transparent: true,
    opacity: 0.72,
  });
  const rainSystem = new THREE.Points(rainGeo, rainMat);
  rainSystem.visible = false;
  worldGroup.add(rainSystem);

  const addRoad = (x: number, z: number, w: number, d: number, y = 0.018) => {
    const mat = new THREE.MeshStandardMaterial({
      map: asphaltPbr.map,
      normalMap: asphaltPbr.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: asphaltPbr.roughnessMap,
      roughness: 0.82,
      metalness: 0.05,
    });
    asphaltMats.push(mat);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    worldGroup.add(m);
  };

  const addSidewalk = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.16, d),
      new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 })
    );
    m.position.set(x, 0.08, z);
    m.receiveShadow = true;
    worldGroup.add(m);
  };

  const addRect = (x: number, z: number, w: number, d: number, color: number, y = 0.025) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    worldGroup.add(m);
  };

  const addDecal = (
    text: string,
    x: number,
    z: number,
    w: number,
    d: number,
    rotY = 0,
    y = 0.032,
    color = "#F8FAFC"
  ) => {
    const tex = createAsphaltStencilTexture(text, color);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94 })
    );
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rotY;
    m.position.set(x, y, z);
    worldGroup.add(m);
  };

  const addCurb = (
    x: number,
    z: number,
    len: number,
    alongZ: boolean,
    tex = curbTex12,
    isCollider = false
  ) => {
    const geom = alongZ ? new THREE.BoxGeometry(0.4, 0.18, len) : new THREE.BoxGeometry(len, 0.18, 0.4);
    const m = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    m.position.set(x, 0.09, z);
    m.castShadow = true;
    m.receiveShadow = true;
    worldGroup.add(m);
    if (isCollider) {
      const hw = alongZ ? 0.25 : len * 0.5;
      const hd = alongZ ? len * 0.5 : 0.25;
      obstacles.push({
        minX: x - hw,
        maxX: x + hw,
        minZ: z - hd,
        maxZ: z + hd,
        label: "Yo‘l cheti bordyuri",
      });
    }
  };

  // Tire Skid Mark Decal Pool (last 80 tire tread stamps on sudden braking/drifting!)
  const MAX_SKIDS = 90;
  const skidGeo = new THREE.PlaneGeometry(0.45, 1.35);
  const skidMat = new THREE.MeshBasicMaterial({
    color: 0x090d14,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const skidPool: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_SKIDS; i++) {
    const sm = new THREE.Mesh(skidGeo, skidMat);
    sm.rotation.x = -Math.PI / 2;
    sm.visible = false;
    worldGroup.add(sm);
    skidPool.push(sm);
  }
  let skidCursor = 0;
  let skidCooldown = 0;

  const crashFx = createCrashFxSystem(worldGroup);
  const taxiSystem = mode === "race" ? null : createTaxiMissionSystem(worldGroup, mode);
  let raceArena: RaceArenaController | null = null;

  let carHealthPct = 100;
  let crashed = false;
  let crashReason: string | null = null;
  let crashCooldown = 0;
  let nitroPct = 100;
  const lastCarPose = { x: 0, y: 0, z: 0, yaw: 0 };

  let spawnPose =
    mode === "avtodrom"
      ? { x: -44, z: -56, yaw: 0 }
      : mode === "city"
        ? { x: 0, z: -48, yaw: 0 }
        : { x: 0, z: -38, yaw: 0 };

  const inspectorPos =
    mode === "avtodrom"
      ? { x: -36.5, z: -49 }
      : mode === "city"
        ? { x: 6.8, z: -38 }
        : { x: 6.8, z: -28 };

  let inspectorRig: CharacterRig | null = null;
  let radarGantry: {
    group: THREE.Group;
    redMat: THREE.MeshStandardMaterial;
    yellowMat: THREE.MeshStandardMaterial;
    greenMat: THREE.MeshStandardMaterial;
  } | null = null;
  let azsPlaza: AzsGasStationPlaza | null = null;
  let cancelPropsLoad: () => void = () => {};

  const guideStrips: Array<{ mesh: THREE.Mesh; stageIdx: number }> = [];
  const addGuideStrip = (
    stageIdx: number,
    x: number,
    z: number,
    length: number,
    rotY: number,
    y = 0.035
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      map: chevronTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    chevronMats.push(mat);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, length), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rotY;
    m.position.set(x, y, z);
    worldGroup.add(m);
    guideStrips.push({ mesh: m, stageIdx });
  };

  let violations: ViolationEvent[] = [];
  let score = 100;
  let elapsedSec = 0;
  let latestToast: { text: string; tone: "ok" | "warn" | "bad" } | null = null;
  let toastTTL = 0;
  let radarFlashMsg: string | null = null;
  let radarTTL = 0;
  let finished = false;
  let passed: boolean | null = null;
  const firedFlags = new Set<string>();
  let sessionBonusCoins = 0;
  let sessionBonusXp = 0;
  let inspectorGreeted = false;
  let radarCooldown = 0;
  let safeWeatherTime = 0;
  let safetyAwarded = false;
  let skidWarnCooldown = 0;

  let fuelPct = 100;
  let strictPenaltyTTL = 0;
  let quizPromptsShown = 0;
  let quizCooldown = 0;
  let continuousSignalSec = 0;
  let bumpCooldown = 0;
  let railBellCooldown = 0;

  const speedBumps: Array<{ x: number; z: number; alongZ: boolean; width: number }> = [];
  const refuelZones: Array<{ x: number; z: number; kind: "azs" | "ev" }> = [];
  let railCrossing: RailwayCrossingRig | null = null;

  const addSpeedBump = (x: number, z: number, alongZ = true, width = 13) => {
    const mesh = createSpeedBumpMesh(width);
    mesh.position.set(x, 0, z);
    if (!alongZ) mesh.rotation.y = Math.PI / 2;
    worldGroup.add(mesh);
    speedBumps.push({ x, z, alongZ, width });
  };

  const addRefuelBay = (x: number, z: number, kind: "azs" | "ev", rotY = 0) => {
    const st = createFuelOrEvStation(x, z, kind, rotY);
    worldGroup.add(st);
    refuelZones.push({ x, z, kind });
  };

  const pushToast = (text: string, tone: "ok" | "warn" | "bad") => {
    latestToast = { text, tone };
    toastTTL = 4.2;
    if (tone === "ok") driveAudio.playFeedback("ok");
  };

  const addViolation = (key: string, code: string, title: string, penalty: number) => {
    if (firedFlags.has(key)) return;
    firedFlags.add(key);
    score = Math.max(0, score - penalty);
    const mins = Math.floor(elapsedSec / 60);
    const secs = Math.floor(elapsedSec % 60);
    violations = [
      {
        id: `${key}-${Date.now()}`,
        code,
        title,
        penalty,
        timeLabel: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
      },
      ...violations,
    ];
    driveAudio.playFeedback("bad");
    latestToast = { text: `-${penalty} ball • ${title}`, tone: "bad" };
    toastTTL = 4.2;
  };

  const applyCrashImpact = (impactSpeedKmh: number, hitLabel = "To‘siq", seatbeltOn = true) => {
    if (crashCooldown > 0 || impactSpeedKmh < 12) return;
    crashCooldown = 0.72;
    const scaleFactor = mode === "race" ? (seatbeltOn ? 0.42 : 0.7) : seatbeltOn ? 0.58 : 0.96;
    const dmg = Math.min(78, Math.round((impactSpeedKmh - 8) * scaleFactor));
    carHealthPct = Math.max(0, carHealthPct - dmg);
    driveAudio.playCrash(Math.min(1, impactSpeedKmh / 68));
    crashFx.triggerBurst(lastCarPose.x, lastCarPose.y, lastCarPose.z, Math.min(1, impactSpeedKmh / 68));

    if (mode !== "race") {
      addViolation(
        `crash-${Math.floor(elapsedSec * 2)}`,
        "DTP",
        `${hitLabel} ga urilish (${Math.round(impactSpeedKmh)} km/s)`,
        seatbeltOn ? 12 : 20
      );
    }

    if (carHealthPct <= 0) {
      crashed = true;
      crashReason = `${hitLabel} bilan kuchli to‘qnashuv (${Math.round(impactSpeedKmh)} km/s)`;
      pushToast("DTP! Avtomobil ishdan chiqdi — Ta'mirlash tugmasini bosing.", "bad");
    } else if (dmg >= 14) {
      pushToast(`To‘qnashuv (${Math.round(impactSpeedKmh)} km/s): Kuzov ${carHealthPct}%`, "warn");
    }
  };

  const addCone = (x: number, z: number) => {
    const c = createTrafficCone(x, z);
    cones.push(c);
    worldGroup.add(c.mesh);
  };

  const addPickup = (id: string, kind: "coin" | "xp", x: number, z: number) => {
    const mesh = createPickupMesh(kind);
    mesh.position.set(x, 1.1, z);
    worldGroup.add(mesh);
    pickups.push({ id, kind, x, z, collected: false, mesh });
  };

  let stages: MissionStage[] = [];
  let heightFn = (_x: number, _z: number) => 0;
  let slopeFn = (_x: number, _z: number, _yaw: number) => 0;

  let greenLampMat: THREE.MeshStandardMaterial | undefined;
  let yellowLampMat: THREE.MeshStandardMaterial | undefined;
  let redLampMat: THREE.MeshStandardMaterial | undefined;
  let pedGroup: THREE.Group | undefined;
  let pedX = -6;
  let pedDir = 1;
  let cityStoppedAtStopSign = false;
  let estakadaStoppedAtCrest = false;
  let estakadaMaxZ = -999;

  if (mode === "race") {
    raceArena = createRaceArenaWorld(worldGroup, asphaltPbr.map, asphaltPbr.normalMap, lampMats);
    spawnPose = raceArena.spawnPose;
    obstacles.push(...raceArena.obstacles);
    beacon.visible = false;
    stages = [
      {
        id: "race_lap1",
        title: "1-aylana • Start va sektor",
        hint: "3-2-1 yashil signalda gaz bosing, Shift = Nitro!",
        done: false,
      },
      {
        id: "race_lap2",
        title: "2-aylana • Chicane & Ghost",
        hint: "Ko‘k Rekord Soyasi (Ghost) va raqiblarni ortda qoldiring",
        done: false,
      },
      {
        id: "race_lap3",
        title: "3-aylana • Finish Bayrog‘i",
        hint: "Finish arkasini birinchi bo‘lib kesib o‘ting!",
        done: false,
      },
    ];
    [
      [-148, -135, 1.2],
      [-150, 128, 1.15],
      [150, -132, 1.2],
      [148, 126, 1.15],
    ].forEach(([px, pz, ps]) => {
      const p = createPineTreeCluster(ps);
      p.position.set(px, 0, pz);
      worldGroup.add(p);
    });
  } else {
  // HUGE OUTER GRAND RING BOULEVARD (±135m 14m wide 2-lane highway with raised sidewalks!)
  addRoad(-135, 0, 14, 286, 0.015);
  addRoad(135, 0, 14, 286, 0.015);
  addRoad(0, 135, 286, 14, 0.015);
  addRoad(0, -135, 286, 14, 0.015);
  addRect(-135, 0, 0.3, 258, 0xfacc15, 0.022);
  addRect(135, 0, 0.3, 258, 0xfacc15, 0.022);
  addRect(0, 135, 258, 0.3, 0xfacc15, 0.022);
  addRect(0, -135, 258, 0.3, 0xfacc15, 0.022);

  addSidewalk(-144, 0, 3.5, 288);
  addSidewalk(144, 0, 3.5, 288);
  addSidewalk(0, 144, 288, 3.5);
  addSidewalk(0, -144, 288, 3.5);

  // Connector avenues into inner districts
  addRoad(-95, -24, 72, 12, 0.016);
  addRoad(95, -24, 72, 12, 0.016);
  addRoad(0, 96, 12, 72, 0.016);
  addRoad(0, -96, 12, 72, 0.016);

  // YHQ RED ROUND SIGNS across every city boulevard & entrance!
  worldGroup.add(createRoadSign("speed60", -8, 72, Math.PI, 1.8));
  worldGroup.add(createRoadSign("noparking", 8, 72, 0, 1.75));
  worldGroup.add(createRoadSign("speed60", 126, 48, Math.PI / 2, 1.8));
  worldGroup.add(createRoadSign("noparking", 126, -48, Math.PI / 2, 1.75));
  worldGroup.add(createRoadSign("noentry", -126, -32, -Math.PI / 2, 1.8));
  worldGroup.add(createRoadSign("speed40", -64, -31, 0, 1.78));
  worldGroup.add(createRoadSign("speed60", 64, -17, Math.PI, 1.78));

  // BYD Fast EV Charging Plaza (-100, -34)
  addRect(-100, -38, 18, 12, 0x064e3b, 0.022);
  addDecal("BYD EV ⚡", -100, -35, 6.4, 1.8, Math.PI, 0.032, "#34D399");
  worldGroup.add(createRoadSign("ev", -109, -32, 0, 1.8));
  [-105, -100, -95].forEach((cx) => {
    const charger = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.4, 0.72),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x10b981,
        emissiveIntensity: 0.75,
      })
    );
    charger.position.set(cx, 1.2, -43);
    charger.castShadow = true;
    worldGroup.add(charger);
    obstacles.push({
      minX: cx - 0.65,
      maxX: cx + 0.65,
      minZ: -43.7,
      maxZ: -42.3,
      label: "EV zaryadka stansiyasi",
    });
  });

  // Highway Speed Radar Camera Gantry (0, 98)
  radarGantry = createOverheadTrafficGantry(0, 98, 0);
  worldGroup.add(radarGantry.group);
  addDecal("RADAR 60", 0, 89, 5.6, 1.6, Math.PI, 0.032, "#FACC15");
  worldGroup.add(createRoadSign("speed60", -7.5, 92, Math.PI, 1.8));

  const inspectorHolder = new THREE.Group();
  inspectorHolder.position.set(inspectorPos.x, 0, inspectorPos.z);
  inspectorHolder.rotation.y = mode === "avtodrom" ? -Math.PI / 2 : Math.PI / 2;
  worldGroup.add(inspectorHolder);
  void loadCharacterRig("inspector", 1.78).then((rig) => {
    inspectorRig = rig;
    inspectorHolder.add(rig.root);
  });

  const inspectorTagTex = createBannerTexture("YHXX INSPEKTOR", "F tushib gaplashing");
  const inspectorTag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 0.66),
    new THREE.MeshBasicMaterial({ map: inspectorTagTex, side: THREE.DoubleSide })
  );
  inspectorTag.position.set(inspectorPos.x, 2.52, inspectorPos.z);
  worldGroup.add(inspectorTag);

  // Extra Evergreen Pine Groves & Nature Parks across boulevards
  [
    [-112, -112, 1.15],
    [-116, -98, 0.95],
    [112, -112, 1.2],
    [118, -96, 1.0],
    [112, 112, 1.15],
    [-112, 112, 1.1],
    [-88, 86, 1.05],
    [88, 86, 1.2],
    [22, -74, 1.0],
    [-22, -74, 1.1],
  ].forEach(([px, pz, ps]) => {
    const p = createPineTreeCluster(ps);
    p.position.set(px, 0, pz);
    worldGroup.add(p);
  });

  // Real Walk-In AZS Gas Station Plaza (gas-station.glb) with asphalt apron & attendant fueling
  azsPlaza = createAzsGasStationPlaza(22, -106);
  worldGroup.add(azsPlaza.group);
  obstacles.push(...azsPlaza.obstacles);
  addRoad(14, -106, 28, 18, 0.016);
  addRoad(25.2, -120, 10, 20, 0.016);
  addDecal("AZS KIRISH", 10, -106, 4.4, 1.4, -Math.PI / 2, 0.032, "#FACC15");
  addDecal("STOP FUEL", azsPlaza.fuelBayX, azsPlaza.fuelBayZ + 4.2, 3.6, 1.3, 0, 0.032, "#34D399");

  // Always active BYD EV Charging + East EV/AZS setups per layout
  refuelZones.push({ x: -100, z: -34, kind: "ev" });
  if (mode === "avtodrom") {
    addRefuelBay(22, -70, "ev", Math.PI / 2);
    addSpeedBump(-44, -28, true, 12.8);
  } else if (mode === "city") {
    addSpeedBump(0, -28, true, 13.4);
    addSpeedBump(0, 4, true, 13.4);
    railCrossing = createRailwayCrossingRig(0, 18);
    worldGroup.add(railCrossing.group);
  } else {
    addSpeedBump(0, -18, true, 13.4);
    addSpeedBump(18, -24, false, 13.4);
    railCrossing = createRailwayCrossingRig(0, 16);
    worldGroup.add(railCrossing.group);
  }

  // Realistic 3D City Skyline, Apartment Buildings (world/building1.glb), Bus Stops & Leafy Trees (world/tree.glb)
  const propPlacements: PropPlacement[] = [
    { file: "world/building1.glb", x: -162, z: -74, targetHeight: 20, rotY: Math.PI / 2 },
    { file: "city-tower-6.glb", x: -158, z: 18, targetHeight: 28, rotY: Math.PI / 2 },
    { file: "world/building1.glb", x: -162, z: 95, targetHeight: 21, rotY: Math.PI / 2 },

    { file: "world/building1.glb", x: 162, z: -72, targetHeight: 20, rotY: -Math.PI / 2 },
    { file: "city-tower-6.glb", x: 158, z: 22, targetHeight: 28, rotY: -Math.PI / 2 },
    { file: "world/building1.glb", x: 162, z: 94, targetHeight: 21, rotY: -Math.PI / 2 },

    { file: "world/building1.glb", x: -64, z: 162, targetHeight: 20, rotY: 0 },
    { file: "city-block-4.glb", x: 64, z: 158, targetHeight: 22, rotY: Math.PI },
    { file: "world/building1.glb", x: -64, z: -162, targetHeight: 19, rotY: Math.PI },
    { file: "city-tower-6.glb", x: 64, z: -158, targetHeight: 27, rotY: 0 },

    // Inner avenues + Bus stops
    { file: "world/building1.glb", x: -116, z: -88, targetHeight: 17, rotY: Math.PI / 2 },
    { file: "building-small-b.glb", x: -115, z: 32, scale: 14, rotY: Math.PI / 2 },
    { file: "building-small-c.glb", x: 115, z: -78, scale: 14, rotY: -Math.PI / 2 },
    { file: "world/building1.glb", x: 116, z: 42, targetHeight: 18, rotY: -Math.PI / 2 },
    { file: "bus-stop.glb", x: 126, z: -8, targetHeight: 3.2, rotY: -Math.PI / 2 },
    { file: "bus-stop.glb", x: -126, z: 18, targetHeight: 3.2, rotY: Math.PI / 2 },

    // Kenney Highway Sign Gantries & Streetlights
    { file: "roads/sign-highway-wide.glb", x: 0, z: 118, targetHeight: 6.5, rotY: Math.PI / 2 },
    { file: "roads/sign-highway-wide.glb", x: -122, z: 0, targetHeight: 6.5, rotY: 0 },

    // Lush Realistic Nature GLB Forests (world/tree.glb + leafy groves)
    { file: "world/tree.glb", x: -82, z: -64, targetHeight: 12.5, rotY: 0.4 },
    { file: "world/tree.glb", x: -82, z: 64, targetHeight: 13.0, rotY: 1.6 },
    { file: "world/tree.glb", x: 82, z: -64, targetHeight: 12.0, rotY: 2.3 },
    { file: "world/tree.glb", x: 82, z: 64, targetHeight: 13.5, rotY: 0.9 },
    { file: "world/tree.glb", x: -24, z: 112, targetHeight: 12.5, rotY: 1.1 },
    { file: "world/tree.glb", x: 24, z: 112, targetHeight: 11.8, rotY: 2.7 },
    { file: "world/tree.glb", x: -34, z: -112, targetHeight: 12.2, rotY: 0.2 },
    { file: "world/tree.glb", x: 46, z: -112, targetHeight: 13.0, rotY: 2.0 },
    { file: "world/tree.glb", x: -118, z: 88, targetHeight: 12.8, rotY: 1.4 },
    { file: "world/tree.glb", x: 118, z: 88, targetHeight: 12.2, rotY: 3.1 },
    { file: "grass-trees.glb", x: -72, z: -48, targetHeight: 7.5 },
    { file: "grass-trees-tall.glb", x: 72, z: -48, targetHeight: 11 },
    { file: "grass-trees.glb", x: -72, z: 48, targetHeight: 7.5 },
    { file: "grass-trees-tall.glb", x: 72, z: 48, targetHeight: 11 },
    { file: "roads/light-square-double.glb", x: -10, z: -48, targetHeight: 6.2 },
    { file: "roads/light-square-double.glb", x: 10, z: 48, targetHeight: 6.2, rotY: Math.PI },
    { file: "roads/construction-barrier.glb", x: -64, z: 68, targetHeight: 1.5 },
    { file: "roads/construction-barrier.glb", x: 64, z: 68, targetHeight: 1.5 },
  ];

  // Append Dynamic Custom Admin Map Props for current mode
  for (const cp of customMapProps) {
    if (cp.mode === "all" || cp.mode === mode) {
      propPlacements.push({
        modelUrl: cp.modelUrl,
        x: cp.x,
        z: cp.z,
        y: cp.y,
        scale: cp.scale,
        targetHeight: cp.targetHeight,
        rotY: cp.rotY,
      });
    }
  }

  // Outer Boulevard Lighting
  [
    [-127, -84, -Math.PI / 2],
    [-127, 0, -Math.PI / 2],
    [-127, 84, -Math.PI / 2],
    [127, -84, Math.PI / 2],
    [127, 0, Math.PI / 2],
    [127, 84, Math.PI / 2],
    [-55, 127, Math.PI],
    [55, 127, Math.PI],
    [-55, -127, 0],
    [55, -127, 0],
  ].forEach(([lx, lz, lr]) => worldGroup.add(createStreetLamp(lx, lz, lr, lampMats)));

  // Collectible XP & Coins across highways
  [
    ["coin", 0, -135],
    ["xp", 135, -62],
    ["coin", 135, 62],
    ["xp", 70, 135],
    ["coin", 0, 135],
    ["xp", -70, 135],
    ["coin", -135, 55],
    ["xp", -135, -65],
    ["coin", -100, -24],
    ["xp", 90, -24],
    ["coin", 0, 46],
    ["xp", 0, 108],
  ].forEach(([k, px, pz], i) => addPickup(`pk-${i}`, k as "coin" | "xp", px as number, pz as number));

  // Spawn 4 Realistic GLB AI Traffic Vehicles (traffic1.glb & traffic2.glb) cruising Outer Grand Ring (±132m)
  const loopWaypoints = [
    { x: -132, z: -132 },
    { x: -132, z: 132 },
    { x: 132, z: 132 },
    { x: 132, z: -132 },
  ];
  const aiConfigs = [
    { wpStart: 0, speed: 13.5 },
    { wpStart: 1, speed: 14.8 },
    { wpStart: 2, speed: 12.6 },
    { wpStart: 3, speed: 15.2 },
  ];

  aiConfigs.forEach((cfg, idx) => {
    const startWp = loopWaypoints[cfg.wpStart];
    const nextWp = loopWaypoints[(cfg.wpStart + 1) % loopWaypoints.length];
    const yaw = Math.atan2(nextWp.x - startWp.x, nextWp.z - startWp.z);
    const car = createRealisticTrafficGlbCar((idx % 2) as 0 | 1);
    car.group.position.set(startWp.x, 0, startWp.z);
    car.group.rotation.y = yaw;
    worldGroup.add(car.group);

    trafficAgents.push({
      group: car.group,
      wheels: car.wheels,
      waypoints: loopWaypoints,
      wpIndex: (cfg.wpStart + 1) % loopWaypoints.length,
      x: startWp.x,
      z: startWp.z,
      yaw,
      speed: cfg.speed,
      hitCooldown: 0,
      kind: "traffic",
    });
  });

  // Spawn Emergency "103 Tez Yordam" Ambulance patrolling outer/inner city avenues
  const amb = createAmbulance103Vehicle();
  const ambWps = [
    { x: -132, z: -24 },
    { x: -64, z: -24 },
    { x: -64, z: 72 },
    { x: 132, z: 72 },
    { x: 132, z: -24 },
  ];
  amb.group.position.set(ambWps[0].x, 0, ambWps[0].z);
  worldGroup.add(amb.group);
  trafficAgents.push({
    group: amb.group,
    wheels: amb.wheels,
    waypoints: ambWps,
    wpIndex: 1,
    x: ambWps[0].x,
    z: ambWps[0].z,
    yaw: Math.PI / 2,
    speed: 17.5,
    hitCooldown: 0,
    kind: "ambulance",
    beaconRed: amb.beaconRed,
    beaconBlue: amb.beaconBlue,
    yielded: false,
  });

  // ==================== EXPANDED REALISTIC MODE LAYOUTS ====================
  if (mode === "avtodrom") {
    stages = [
      {
        id: "start",
        title: "1. Start & Chiroq/Kamar",
        hint: "Kamarni (B), Farani (L), D ga oling va chap pavarotnik (Q) bilan chiqing",
        done: false,
      },
      {
        id: "estakada",
        title: "2. Katta Estakada (Ko‘prik)",
        hint: "Ko‘prik tepasidagi STOP chizig‘ida to‘xtang (0 km/s), keyin pastga tushing",
        done: false,
      },
      {
        id: "snake",
        title: "3. Keng «Ilonizi» (Zmeyka)",
        hint: "Konuslar orasidan tegmasdan ilonizi bo‘ylab sharq tomon o‘ting",
        done: false,
      },
      {
        id: "garage",
        title: "4. «Garaj»ga orqaga (R) kirish",
        hint: "Garaj oldida to‘xtab, R ga oling va orqa kamera orqali kiring",
        done: false,
      },
      {
        id: "parallel",
        title: "5. Parallel Parkovka & P",
        hint: "Boksga R bilan kiring va karobkani P (Park) ga qo‘ying",
        done: false,
      },
    ];

    // HUGE 150m x 150m Paved Avtodrom Exam Complex
    addRect(0, -4, 152, 152, 0x1e293b, 0.008);
    addRoad(-44, -4, 13, 134, 0.016);
    addRoad(0, 48, 102, 14, 0.016);
    addRoad(44, -4, 13, 130, 0.016);
    addRoad(0, -56, 102, 13.5, 0.016);

    addCurb(-51, -4, 134, true);
    addCurb(51, -4, 130, true);
    addCurb(0, 55.5, 102, false);
    addCurb(0, -63, 102, false);

    // Center Avtodrom Park Lawn Island with trees & red signs!
    addRect(0, -4, 70, 86, 0x2e643a, 0.02);
    addCurb(0, 39, 70, false, curbTex12, false);
    addCurb(0, -47, 70, false, curbTex12, false);
    addCurb(-35, -4, 86, true, curbTex12, false);
    addCurb(35, -4, 86, true, curbTex12, false);

    worldGroup.add(createStartArch(-44, -40));
    addRect(-44, -56, 5.4, 8.2, 0x065f46, 0.022);
    addDecal("START", -44, -48, 4.8, 1.6, Math.PI, 0.032, "#34D399");
    worldGroup.add(createRoadSign("speed40", -37, -36, Math.PI, 1.75));
    worldGroup.add(createRoadSign("noentry", -51.5, -52, Math.PI, 1.72));

    // Smooth Cosine-Spline Estakada Bridge centered at (-44, +5) with zero kink transitions
    const rampMat = new THREE.MeshStandardMaterial({
      map: asphaltPbr.map,
      normalMap: asphaltPbr.normalMap,
      roughness: 0.78,
    });
    asphaltMats.push(rampMat);
    const ESTAKADA_H = 1.75;
    const evalEstakadaY = (z: number) => {
      if (z >= -18 && z < -2) return cosSmooth01((z + 18) / 16) * ESTAKADA_H;
      if (z >= -2 && z <= 12) return ESTAKADA_H;
      if (z > 12 && z <= 28) return (1 - cosSmooth01((z - 12) / 16)) * ESTAKADA_H;
      return 0;
    };

    const estakadaDeck = createCurvedOverpassMesh(
      9.2,
      46,
      36,
      (zLoc) => evalEstakadaY(zLoc + 5),
      rampMat
    );
    estakadaDeck.position.set(-44, 0, 5);
    worldGroup.add(estakadaDeck);

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
    const bridgeCore = new THREE.Mesh(new THREE.BoxGeometry(8.8, ESTAKADA_H - 0.04, 13.8), concreteMat);
    bridgeCore.position.set(-44, (ESTAKADA_H - 0.04) * 0.5, 5);
    bridgeCore.castShadow = true;
    bridgeCore.receiveShadow = true;
    worldGroup.add(bridgeCore);

    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });
    [-48.5, -39.5].forEach((rx) => {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 14.2), railMat);
      topBar.position.set(rx, ESTAKADA_H + 0.78, 5);
      worldGroup.add(topBar);
      [-1, 5, 11].forEach((rz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.82, 0.15), railMat);
        post.position.set(rx, ESTAKADA_H + 0.4, rz);
        worldGroup.add(post);
      });
    });

    const crestStop = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 0.75),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    crestStop.rotation.x = -Math.PI / 2;
    crestStop.position.set(-44, ESTAKADA_H + 0.035, 7.5);
    worldGroup.add(crestStop);
    addDecal("STOP", -44, 4.8, 4.6, 1.5, Math.PI, ESTAKADA_H + 0.042, "#FACC15");
    addDecal("ESTAKADA", -44, -22, 5.8, 1.6, Math.PI, 0.032, "#FFFFFF");
    worldGroup.add(createRoadSign("stop", -38.8, 7.5, Math.PI, ESTAKADA_H + 0.25));

    heightFn = (x: number, z: number) => {
      const dx = Math.abs(x + 44);
      if (dx > 5.2) return 0;
      const latBlend = dx <= 4.4 ? 1 : 1 - cosSmooth01((dx - 4.4) / 0.8);
      return evalEstakadaY(z) * latBlend;
    };

    slopeFn = (x: number, z: number, yaw: number) => {
      const dx = Math.abs(x + 44);
      if (dx > 5.1) return 0;
      const fwdZ = Math.cos(yaw);
      if (z >= -18 && z < -2) {
        return (cosSlope01((z + 18) / 16) * (ESTAKADA_H / 16)) * fwdZ;
      }
      if (z > 12 && z <= 28) {
        return (-cosSlope01((z - 12) / 16) * (ESTAKADA_H / 16)) * fwdZ;
      }
      return 0;
    };

    // Roomy Zmeyka Slalom along z = +48
    addDecal("ZMEYKA", -26, 48, 5.2, 1.5, Math.PI / 2, 0.032, "#22D3EE");
    [-22, -6, 10, 26].forEach((cx) => addCone(cx, 48));
    [-26, -12, 2, 16, 30].forEach((cx) => {
      addCone(cx, 54.5);
      addCone(cx, 41.5);
    });
    worldGroup.add(createRoadSign("speed30", -34, 55, Math.PI / 2, 1.75));

    // Roomy Garaj Bay at East road (+56, -4)
    addRect(56, -4, 9.0, 6.4, 0x0f172a, 0.022);
    addRect(56, -7.2, 9.0, 0.3, 0x22d3ee, 0.028);
    addRect(56, -0.8, 9.0, 0.3, 0x22d3ee, 0.028);
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.3, 6.8),
      new THREE.MeshStandardMaterial({ map: hazardTex })
    );
    backWall.position.set(61.5, 0.65, -4);
    backWall.castShadow = true;
    worldGroup.add(backWall);
    obstacles.push({
      minX: 61.1,
      maxX: 61.9,
      minZ: -7.4,
      maxZ: -0.6,
      label: "Garaj orqa devori",
    });

    addDecal("GARAJ (R)", 55, -4, 4.6, 1.5, Math.PI / 2, 0.032, "#22D3EE");
    addCone(51.8, -7.2);
    addCone(51.8, -0.8);
    addCone(60.5, -7.2);
    addCone(60.5, -0.8);
    worldGroup.add(createRoadSign("park", 62, 0.5, -Math.PI / 2, 1.72));

    // Roomy Parallel Park Bay at South (-2, -57.5)
    addRect(-2, -57.5, 9.5, 4.4, 0x0c4a6e, 0.022);
    addRect(-2, -59.8, 9.5, 0.28, 0x34d399, 0.028);
    addDecal("PARALLEL (P)", -2, -57.5, 5.4, 1.3, Math.PI, 0.032, "#34D399");
    addCurb(-2, -60.6, 10.8, false, curbTex6, true);
    addCone(-7.2, -57.5);
    addCone(-7.2, -55.0);
    addCone(3.4, -57.5);
    addCone(3.4, -55.0);
    worldGroup.add(createRoadSign("park", -2, -62, 0, 1.75));
    worldGroup.add(createRoadSign("noparking", 16, -62, 0, 1.72));

    addGuideStrip(0, -44, -46, 14, Math.PI);
    addGuideStrip(1, -44, -24, 16, Math.PI);
    addGuideStrip(2, 0, 48, 36, Math.PI / 2);
    addGuideStrip(3, 44, 18, 32, 0);
    addGuideStrip(4, 20, -56, 32, -Math.PI / 2);

    propPlacements.push(
      { file: "tree-oak.glb", x: -16, z: 16, targetHeight: 9.5 },
      { file: "tree-birch.glb", x: 14, z: -12, targetHeight: 10 },
      { file: "tree-oak.glb", x: -18, z: -26, targetHeight: 9 },
      { file: "tree-birch.glb", x: 16, z: 22, targetHeight: 9.5 },
      { file: "city-block-4.glb", x: -64, z: -20, targetHeight: 16, rotY: Math.PI / 2 },
      { file: "bus-stop.glb", x: 52, z: 22, targetHeight: 3.1, rotY: -Math.PI / 2 }
    );
  } else if (mode === "city") {
    stages = [
      {
        id: "city_start",
        title: "1. Start & Maktab Zonasi (30 km/s)",
        hint: "Kamar (B), Fara (L) bilan chiqing va maktab zonasida 30 km/s dan oshmang",
        done: false,
      },
      {
        id: "city_zebra",
        title: "2. Zebra Piyodasi (1.14.1)",
        hint: "Piyoda o‘tib olgunicha zebra oldida to‘xtab yo‘l bering",
        done: false,
      },
      {
        id: "city_light",
        title: "3. Gantry Svetofor & O‘ng Burilish",
        hint: "Qizilda STOP chiziqdan o‘tmang; yashilda O‘ng pavarotnik (E) bilan buriling",
        done: false,
      },
      {
        id: "city_stop",
        title: "4. «2.5 STOP» Belgisi",
        hint: "Qizil STOP belgisida tezlikni aniq 0 km/s gacha tushiring, so‘ng Finish ga boring",
        done: false,
      },
      {
        id: "city_finish",
        title: "5. Finish Parkovka & P",
        hint: "Finish boksiga kiring va karobkani P ga qo‘ying",
        done: false,
      },
    ];

    addRoad(0, -10, 14, 114, 0.016);
    addRoad(-24, 34, 62, 14, 0.016);
    addRoad(-48, -4, 14, 88, 0.016);

    addCurb(7.5, -16, 94, true);
    addCurb(-7.5, -16, 78, true);
    addCurb(-55.5, -4, 88, true);

    addRect(0, -10, 0.28, 76, 0xfacc15, 0.025);
    addRect(0, -18, 13.0, 24, 0x1e3a5f, 0.02);
    addDecal("MAKTAB 30", 0, -24, 5.8, 1.6, Math.PI, 0.032, "#FACC15");

    // Bold Red Round YHQ Road Signs along City Exam Streets!
    worldGroup.add(createRoadSign("speed30", -7.5, -34, Math.PI, 1.85));
    worldGroup.add(createRoadSign("pedestrian", -7.5, 4, Math.PI, 1.8));
    worldGroup.add(createRoadSign("noparking", 7.5, -8, 0, 1.75));
    worldGroup.add(createRoadSign("noentry", -56, 34, -Math.PI / 2, 1.8));

    for (let zx = -5.4; zx <= 5.4; zx += 1.35) {
      addRect(zx, 10, 0.7, 4.2, 0xffffff, 0.026);
    }

    pedGroup = new THREE.Group();
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.27, 1.0, 10),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee })
    );
    torso.position.y = 0.88;
    torso.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a })
    );
    head.position.y = 1.58;
    pedGroup.add(torso, head);
    pedGroup.position.set(pedX, 0, 10);
    worldGroup.add(pedGroup);

    addRect(-2.8, 24.5, 5.8, 0.65, 0xffffff, 0.026);
    const gantry = createOverheadTrafficGantry(0, 26, 0);
    redLampMat = gantry.redMat;
    yellowLampMat = gantry.yellowMat;
    greenLampMat = gantry.greenMat;
    worldGroup.add(gantry.group);

    worldGroup.add(createRoadSign("speed60", -22, 41.5, Math.PI / 2, 1.82));
    addRect(-48, 2, 13.0, 0.65, 0xffffff, 0.026);
    addDecal("STOP", -48, 4.8, 4.8, 1.6, 0, 0.032, "#FFFFFF");
    worldGroup.add(createRoadSign("stop", -55.5, 2, 0, 1.9));

    addRect(-48, -32, 5.6, 8.4, 0x065f46, 0.022);
    addDecal("FINISH P", -48, -32, 5.2, 1.6, 0, 0.032, "#34D399");
    worldGroup.add(createRoadSign("park", -55.5, -32, 0, 1.82));
    addCone(-44.8, -36.5);
    addCone(-51.2, -36.5);

    addGuideStrip(0, 0, -34, 24, Math.PI);
    addGuideStrip(1, 0, 2, 16, Math.PI);
    addGuideStrip(2, -18, 34, 26, -Math.PI / 2);
    addGuideStrip(3, -48, 16, 22, 0);
    addGuideStrip(4, -48, -16, 22, 0);

    propPlacements.push(
      { file: "city-tower-6.glb", x: 18, z: -28, targetHeight: 22, rotY: -Math.PI / 2 },
      { file: "city-block-4.glb", x: 18, z: 8, targetHeight: 16, rotY: -Math.PI / 2 },
      { file: "bus-stop.glb", x: 9.5, z: -12, targetHeight: 3.1, rotY: -Math.PI / 2 },
      { file: "tree-oak.glb", x: -24, z: 8, targetHeight: 9.5 },
      { file: "tree-birch.glb", x: -24, z: -16, targetHeight: 10 },
      { file: "building-garage.glb", x: -64, z: -26, scale: 13, rotY: Math.PI / 2 }
    );
  } else {
    // FREEROAM: Massive Open City + Grand Roundabout + EV Hub + Radar Boulevard
    stages = [
      {
        id: "fr_start",
        title: "1. Ochiq Shahar Start (B / L)",
        hint: "Kamarni (B) va chiroqni (L) yoqing yoki F bilan Inspektordan yo‘riqnoma oling",
        done: false,
      },
      {
        id: "fr_roundabout",
        title: "2. «Aylanma Harakat» Chorrаhasi",
        hint: "Shahar markazidagi katta Aylanma (0, 44) chorrahani aylanib o‘ting",
        done: false,
      },
      {
        id: "fr_ev",
        title: "3. BYD EV Zaryadka Maydoni",
        hint: "G‘arbiy shoh ko‘chadagi EV⚡ bekati (-100, -24) tomon haydang",
        done: false,
      },
      {
        id: "fr_radar",
        title: "4. Shimoliy Prospekt & Radar (60)",
        hint: "Shimoliy katta prospekt (0, 98) dan 60 km/s me’yorda o‘ting",
        done: false,
      },
      {
        id: "fr_finish",
        title: "5. Park Plaza & Tanga Yig‘ish",
        hint: "Sharqiy Park maydoniga (92, -24) keling va tangalarni to‘plang!",
        done: false,
      },
    ];

    addRoad(0, 0, 14, 256, 0.016);
    addRoad(0, -24, 260, 14, 0.016);
    addRect(0, -6, 0.3, 62, 0xfacc15, 0.025);

    const roundOuter = new THREE.Mesh(
      new THREE.RingGeometry(12, 26, 48),
      new THREE.MeshStandardMaterial({
        map: asphaltPbr.map,
        normalMap: asphaltPbr.normalMap,
        roughness: 0.82,
      })
    );
    roundOuter.rotation.x = -Math.PI / 2;
    roundOuter.position.set(0, 0.019, 44);
    roundOuter.receiveShadow = true;
    worldGroup.add(roundOuter);

    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(11.6, 12.2, 0.38, 36),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 })
    );
    island.position.set(0, 0.19, 44);
    worldGroup.add(island);
    obstacles.push({
      minX: -11,
      maxX: 11,
      minZ: 33,
      maxZ: 55,
      label: "Aylanma markaziy oroli",
    });

    const monument = new THREE.Mesh(
      new THREE.ConeGeometry(2.5, 8.5, 10),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.55,
        metalness: 0.6,
        roughness: 0.25,
      })
    );
    monument.position.set(0, 4.5, 44);
    worldGroup.add(monument);

    worldGroup.add(createRoadSign("roundabout", -8.5, 18, Math.PI, 1.85));
    worldGroup.add(createRoadSign("speed60", -8.5, 68, Math.PI, 1.85));
    worldGroup.add(createRoadSign("noparking", 8.5, 18, 0, 1.8));
    worldGroup.add(createRoadSign("stop", -8.5, -14, Math.PI, 1.82));

    const cityGantry = createOverheadTrafficGantry(0, 12, 0);
    redLampMat = cityGantry.redMat;
    yellowLampMat = cityGantry.yellowMat;
    greenLampMat = cityGantry.greenMat;
    worldGroup.add(cityGantry.group);

    addDecal("START FREE", 0, -32, 4.8, 1.5, Math.PI, 0.032, "#34D399");
    addDecal("PARK P", 92, -24, 5.2, 1.6, Math.PI / 2, 0.032, "#34D399");
    worldGroup.add(createRoadSign("park", 98, -16, -Math.PI / 2, 1.8));

    // Scenic Curved Highway Hill / Overpass ("Tepalik") along East Boulevard (x = 26..82, z = -24)
    const HILL_H = 2.45;
    const evalHillY = (x: number) => {
      if (x >= 26 && x < 48) return cosSmooth01((x - 26) / 22) * HILL_H;
      if (x >= 48 && x <= 60) return HILL_H;
      if (x > 60 && x <= 82) return (1 - cosSmooth01((x - 60) / 22)) * HILL_H;
      return 0;
    };
    const hillMat = new THREE.MeshStandardMaterial({
      map: asphaltPbr.map,
      normalMap: asphaltPbr.normalMap,
      roughness: 0.78,
    });
    asphaltMats.push(hillMat);
    const hillDeck = createCurvedOverpassMesh(
      12.4,
      56,
      36,
      (zLocal) => evalHillY(zLocal + 54),
      hillMat
    );
    hillDeck.rotation.y = Math.PI / 2;
    hillDeck.position.set(54, 0, -24);
    worldGroup.add(hillDeck);

    const hillBase = new THREE.Mesh(
      new THREE.BoxGeometry(11.8, HILL_H - 0.04, 11.6),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
    );
    hillBase.position.set(54, (HILL_H - 0.04) * 0.5, -24);
    hillBase.castShadow = true;
    worldGroup.add(hillBase);

    const hillRailMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.7, roughness: 0.25 });
    [-30.0, -18.0].forEach((rz) => {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.14, 0.18), hillRailMat);
      topBar.position.set(54, HILL_H + 0.78, rz);
      worldGroup.add(topBar);
    });
    addDecal("TEPALIK", 22, -24, 5.2, 1.6, Math.PI / 2, 0.032, "#FACC15");

    heightFn = (x: number, z: number) => {
      const dz = Math.abs(z + 24);
      if (dz > 6.4) return 0;
      const latBlend = dz <= 5.6 ? 1 : 1 - cosSmooth01((dz - 5.6) / 0.8);
      return evalHillY(x) * latBlend;
    };

    slopeFn = (x: number, z: number, yaw: number) => {
      const dz = Math.abs(z + 24);
      if (dz > 6.3) return 0;
      const fwdX = Math.sin(yaw);
      if (x >= 26 && x < 48) {
        return (cosSlope01((x - 26) / 22) * (HILL_H / 22)) * fwdX;
      }
      if (x > 60 && x <= 82) {
        return (-cosSlope01((x - 60) / 22) * (HILL_H / 22)) * fwdX;
      }
      return 0;
    };

    addGuideStrip(0, 0, -22, 16, Math.PI);
    addGuideStrip(1, 0, 26, 18, Math.PI);
    addGuideStrip(2, -52, -24, 30, -Math.PI / 2);
    addGuideStrip(3, 0, 82, 22, Math.PI);
    addGuideStrip(4, 56, -24, 30, Math.PI / 2);
  }

  cancelPropsLoad = loadCityAndNatureProps(worldGroup, propPlacements);
  }

  const evalSpeedBumpOffset = (x: number, z: number) => {
    for (const sb of speedBumps) {
      const distLong = sb.alongZ ? Math.abs(z - sb.z) : Math.abs(x - sb.x);
      const distLat = sb.alongZ ? Math.abs(x - sb.x) : Math.abs(z - sb.z);
      if (distLong < 0.65 && distLat <= sb.width * 0.5) {
        return Math.cos((distLong / 0.65) * (Math.PI / 2)) * 0.11;
      }
    }
    return 0;
  };

  return {
    mode,
    worldBoundsHalf: WORLD_BOUNDS_HALF,
    spawnPose,
    inspectorPos,
    getObstacles: () => obstacles,
    heightAt: (x, z) => heightFn(x, z) + evalSpeedBumpOffset(x, z),
    slopeAt: (x, z, yaw) => slopeFn(x, z, yaw),
    getMaxSpeedCapKmh: () => {
      if (crashed) return 0;
      if (fuelPct <= 0.2) return 14;
      if (strictPenaltyTTL > 0) return 30;
      return null;
    },
    isNitroAvailable: () => !crashed && fuelPct > 2 && nitroPct > 2,
    notifyCrash: (impactSpeedKmh, hitLabel, seatbeltOn) => {
      applyCrashImpact(impactSpeedKmh, hitLabel, seatbeltOn);
    },
    repairCar: () => {
      carHealthPct = 100;
      crashed = false;
      crashReason = null;
      crashCooldown = 1.0;
      pushToast("Avtoservis: Mashina to‘liq ta’mirlandi (100%)!", "ok");
    },
    applyQuizOutcome: (isCorrect: boolean) => {
      if (isCorrect) {
        sessionBonusXp += 5;
        sessionBonusCoins += 5;
        pushToast("✅ Jonli YHQ savoliga to‘g‘ri javob! +5 XP / +5 Tanga", "ok");
      } else {
        score = Math.max(0, score - 10);
        strictPenaltyTTL = 8.0;
        const mins = Math.floor(elapsedSec / 60);
        const secs = Math.floor(elapsedSec % 60);
        violations = [
          {
            id: `quiz-${Date.now()}`,
            code: "YHQ Savol",
            title: "Jonli imtihon savoliga noto‘g‘ri javob (-10, 8s ehtiyot rejim)",
            penalty: 10,
            timeLabel: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
          },
          ...violations,
        ];
        driveAudio.playFeedback("bad");
        pushToast("❌ Noto‘g‘ri javob (-10 ball)! 8 soniya 30 km/s cheklov yoqildi.", "bad");
      }
    },
    emergencyRefuel: () => {
      fuelPct = 100;
      pushToast("⛽ Favqulodda yoqilg‘i yordami: 100% to‘ldirildi!", "ok");
    },
    setEnvironmentLook: (night: boolean, weather: WeatherMode) => {
      currentWeather = weather;
      updateSkyShader(night, weather);
      for (const m of lampMats) {
        m.emissiveIntensity = night ? 3.8 : 0.25;
      }
      rainSystem.visible = weather === "rain" || weather === "snow";
      if (weather === "snow") {
        rainMat.color.setHex(0xffffff);
        rainMat.size = 0.44;
        rainMat.opacity = 0.9;
        groundMat.map = null;
        groundMat.color.setHex(0xe2e8f0);
        groundMat.roughness = 0.96;
        groundMat.needsUpdate = true;
        mountainMat.color.setHex(0xcbd5e1);
      } else if (weather === "rain" || weather === "fog") {
        rainMat.color.setHex(0xbae6fd);
        rainMat.size = 0.24;
        rainMat.opacity = 0.72;
        groundMat.map = grassTex;
        groundMat.color.setHex(0xcbd5e1);
        groundMat.roughness = 0.88;
        groundMat.needsUpdate = true;
        mountainMat.color.setHex(0x334155);
      } else {
        groundMat.map = grassTex;
        groundMat.color.setHex(0xffffff);
        groundMat.roughness = 0.94;
        groundMat.needsUpdate = true;
        mountainMat.color.setHex(0x2f4f42);
      }
      for (const am of asphaltMats) {
        if (weather === "snow") {
          am.color.setHex(0xdbeafe);
          am.roughness = 0.24;
          am.metalness = 0.22;
        } else if (weather === "rain") {
          am.color.setHex(0xffffff);
          am.roughness = 0.14;
          am.metalness = 0.36;
        } else if (weather === "fog") {
          am.color.setHex(0xffffff);
          am.roughness = 0.65;
          am.metalness = 0.08;
        } else {
          am.color.setHex(0xffffff);
          am.roughness = 0.82;
          am.metalness = 0.05;
        }
      }
    },
    update: (car, walker, isOnFoot, controls, dt, timeSec) => {
      lastCarPose.x = car.x;
      lastCarPose.y = car.y;
      lastCarPose.z = car.z;
      lastCarPose.yaw = car.yaw;
      if (crashCooldown > 0) crashCooldown = Math.max(0, crashCooldown - dt);

      if (!finished) {
        elapsedSec += dt;
      }
      if (toastTTL > 0) {
        toastTTL -= dt;
        if (toastTTL <= 0) latestToast = null;
      }
      if (radarTTL > 0) {
        radarTTL -= dt;
        if (radarTTL <= 0) radarFlashMsg = null;
      }
      if (radarCooldown > 0) radarCooldown -= dt;
      if (skidCooldown > 0) skidCooldown -= dt;
      if (skidWarnCooldown > 0) skidWarnCooldown -= dt;
      if (strictPenaltyTTL > 0) strictPenaltyTTL = Math.max(0, strictPenaltyTTL - dt);
      if (quizCooldown > 0) quizCooldown = Math.max(0, quizCooldown - dt);
      if (bumpCooldown > 0) bumpCooldown = Math.max(0, bumpCooldown - dt);
      if (railBellCooldown > 0) railBellCooldown = Math.max(0, railBellCooldown - dt);

      const nitroActive =
        Boolean(controls.nitro) &&
        !isOnFoot &&
        !crashed &&
        fuelPct > 2 &&
        nitroPct > 1 &&
        (controls.throttle > 0.1 || Math.abs(car.speed) > 2);
      if (nitroActive) {
        nitroPct = Math.max(0, nitroPct - dt * 24);
      } else {
        nitroPct = Math.min(100, nitroPct + dt * (mode === "race" ? 13 : 8));
      }
      crashFx.update(dt, car.x, car.y, car.z, car.yaw, carHealthPct);

      for (let i = 0; i < clouds.length; i++) {
        clouds[i].position.x += dt * (0.65 + (i % 3) * 0.2);
        if (clouds[i].position.x > 250) clouds[i].position.x = -250;
      }

      const activeFocusX = isOnFoot ? walker.x : car.x;
      const activeFocusZ = isOnFoot ? walker.z : car.z;

      if (rainSystem.visible) {
        rainSystem.position.set(activeFocusX, 0, activeFocusZ);
        const pos = rainGeo.getAttribute("position") as THREE.BufferAttribute;
        const fallSpeed = currentWeather === "snow" ? 5.6 : 28;
        for (let i = 0; i < RAIN_COUNT; i++) {
          let py = pos.getY(i) - dt * fallSpeed;
          if (py < 0) py = 28;
          pos.setY(i, py);
          if (currentWeather === "snow") {
            let px = pos.getX(i) + Math.sin(timeSec * 1.4 + i) * dt * 1.25;
            if (px > 38) px = -38;
            else if (px < -38) px = 38;
            pos.setX(i, px);
          }
        }
        pos.needsUpdate = true;
      }

      const speedKmh = Math.abs(car.speed) * 3.6;
      const slopeNow = slopeFn(car.x, car.z, car.yaw);
      const slopePct = Math.round(slopeNow * 100);
      const { gripFactor, brakePower } = getWeatherGripAndBrake(currentWeather);
      const brakingDistM = Math.round(((car.speed * car.speed) / (2 * brakePower)) * 10) / 10;
      const isSkidding = car.skidIntensity > 0.22;

      // Weather Safety Coaching & Real-time YHQ Rain/Snow Teaching Rules
      let weatherCoachTip: string | null = null;
      if (!isOnFoot && currentWeather === "snow") {
        if (isSkidding) {
          weatherCoachTip =
            "❄️ SIRPANISH! Rulni keskin burmang va tormozni birdan bosmang — gazni bo‘shating!";
        } else if (!controls.headlights && speedKmh > 4) {
          weatherCoachTip =
            "❄️ Qorda ko‘rish yomonlashadi — YHQ bo‘yicha chiroqlarni (L) yoqing!";
        } else if (Math.abs(slopeNow) > 0.04 && speedKmh > 25) {
          weatherCoachTip =
            "⛰️ Qorli tepalikda pastroq tezlikda yuring — tormoz yo‘li 3x uzayadi!";
        } else if (speedKmh > 36) {
          weatherCoachTip =
            "❄️ Muzlamada tavsiya etilgan tezlik 25–35 km/s! Burilishdan oldin sekinlating.";
        } else {
          weatherCoachTip =
            "❄️ Qorda xavfsizlik darsi: 3x oraliq saqlang, tezlik ≤35 km/s, silliq tormoz ✓";
        }
      } else if (!isOnFoot && currentWeather === "rain") {
        if (isSkidding) {
          weatherCoachTip =
            "💧 AKVAPLANING! G‘ildiraklar suvda sirpanmoqda — tormozni bo‘shatib rulni to‘g‘ri tuting!";
        } else if (!controls.headlights && speedKmh > 4) {
          weatherCoachTip =
            "🌧️ Yomg‘irda YHQ bo‘yicha kunduzgi / yaqin chiroq (L) yoqilishi shart!";
        } else if (speedKmh > 48) {
          weatherCoachTip =
            "🌧️ Ho‘l asfaltda tormoz masofasi ~2x uzun — tezlikni 40 km/s gacha tushiring!";
        } else {
          weatherCoachTip =
            "🌧️ Yomg‘ir xavfsizligi: Chiroq ON ✓, 2x oraliq saqlang va burilishda sekinlang";
        }
      } else if (!isOnFoot && currentWeather === "fog") {
        if (!controls.headlights && speedKmh > 4) {
          weatherCoachTip =
            "🌫️ Qalin TUMAN! Darhol tuman/yaqin chiroqlarni (L) yoqing va 40 km/s dan oshmang!";
        } else if (speedKmh > 42) {
          weatherCoachTip =
            "🌫️ Tumanda ko‘rish cheklangan — tezlikni 35–40 km/s gacha kamaytiring!";
        } else {
          weatherCoachTip =
            "🌫️ Tuman rejimi: Chiroq ON ✓, uzoq chiroqni qarshi kelganda (I) o‘chiring!";
        }
      }

      if (!isOnFoot && (currentWeather === "rain" || currentWeather === "snow") && !controls.wipersOn && speedKmh > 12) {
        weatherCoachTip = `${weatherCoachTip || ""} • Dvornik (H) yoqing!`.trim();
      }

      // Live Fuel / EV Battery drain + Real AZS Attendant Fueling Animation
      let refueling = false;
      if (!isOnFoot && Math.abs(car.speed) > 0.5) {
        fuelPct = Math.max(0, fuelPct - dt * (0.14 + (controls.throttle || 0) * 0.24));
      }

      if (azsPlaza) {
        const azsFueling = azsPlaza.update({
          dt,
          timeSec,
          carX: car.x,
          carZ: car.z,
          carYaw: car.yaw,
          carSpeedKmh: speedKmh,
          walkerX: walker.x,
          walkerZ: walker.z,
          isOnFoot,
          fuelPct,
          addFuel: (delta) => {
            fuelPct = Math.min(100, fuelPct + delta);
          },
          pushToast,
          onFullChime: () => driveAudio.playCoinChime(),
        });
        if (azsFueling) refueling = true;
      }

      if (!isOnFoot) {
        for (const rz of refuelZones) {
          if (Math.hypot(car.x - rz.x, car.z - rz.z) < 6.4 && speedKmh < 3.5) {
            if (fuelPct < 99.8) {
              refueling = true;
              fuelPct = Math.min(100, fuelPct + dt * 28);
              if (fuelPct >= 99.8) {
                driveAudio.playCoinChime();
                pushToast(
                  rz.kind === "ev"
                    ? "⚡ EV batareya 100% zaryadlandi!"
                    : "⛽ AZS Zapravka: Bak 100% to‘ldirildi!",
                  "ok"
                );
              }
            }
          }
        }
      }

      // Speed Bump jolt & >24 km/h YHQ violation
      if (!isOnFoot && bumpCooldown <= 0) {
        for (const sb of speedBumps) {
          const dLong = sb.alongZ ? Math.abs(car.z - sb.z) : Math.abs(car.x - sb.x);
          const dLat = sb.alongZ ? Math.abs(car.x - sb.x) : Math.abs(car.z - sb.z);
          if (dLong < 0.7 && dLat < sb.width * 0.5 && speedKmh > 24) {
            bumpCooldown = 3.0;
            car.pitchVel -= 0.036;
            driveAudio.playDoorSound(false);
            addViolation(
              `bump-${sb.x}-${sb.z}`,
              "5.16.2",
              "Sun’iy notekislik (Yotgan politsiyachi) dan 20 km/s dan tez o‘tildi!",
              5
            );
          }
        }
      }

      // Railway Crossing cycle (36s): 0..20 Open, 20..23 Flashing Warning, 23..32 Closed + Train passes, 32..36 Lifting
      let railwayClosed = false;
      if (railCrossing) {
        const rcCyc = timeSec % 36;
        const closing = rcCyc >= 20 && rcCyc < 33;
        railwayClosed = rcCyc >= 21.5 && rcCyc < 33;
        const blink = Math.floor(timeSec * 5) % 2 === 0;
        railCrossing.lampA.emissiveIntensity = closing && blink ? 3.8 : 0.1;
        railCrossing.lampB.emissiveIntensity = closing && !blink ? 3.8 : 0.1;

        if (closing && !isOnFoot && Math.hypot(car.x - railCrossing.x, car.z - railCrossing.z) < 34 && railBellCooldown <= 0) {
          railBellCooldown = 1.4;
          driveAudio.playRailBell();
        }

        const targetAngle = closing ? 0 : 1.38;
        railCrossing.armLeft.rotation.z += (-targetAngle - railCrossing.armLeft.rotation.z) * Math.min(1, dt * 4.5);
        railCrossing.armRight.rotation.z += (targetAngle - railCrossing.armRight.rotation.z) * Math.min(1, dt * 4.5);

        if (rcCyc >= 23 && rcCyc < 32.5) {
          const p = (rcCyc - 23) / 9.5;
          railCrossing.train.position.x = -75 + p * 175;
        } else {
          railCrossing.train.position.x = -120;
        }

        if (
          railwayClosed &&
          !isOnFoot &&
          Math.abs(car.x - railCrossing.x) < 7.8 &&
          Math.abs(car.z - railCrossing.z) < 2.2
        ) {
          addViolation(
            `rail-${Math.floor(timeSec / 36)}`,
            "15-bob",
            "Temir yo‘l shlagbaumi yopiqligida kesishmadan o‘tish taqiqlanadi!",
            25
          );
        }
      }

      // Continuous forgotten turn signal check (> 18s driving straight)
      if (!isOnFoot && (controls.signal === "left" || controls.signal === "right") && speedKmh > 14 && Math.abs(car.steerAngle) < 0.08) {
        continuousSignalSec += dt;
        if (continuousSignalSec > 18) {
          continuousSignalSec = 0;
          addViolation(`sig-forgot-${Math.floor(elapsedSec)}`, "YHQ", "Pavarotnikni burilishdan keyin o‘chirishni unutmang!", 5);
        }
      } else {
        continuousSignalSec = 0;
      }

      // Auto-Pause Live Real-Situation Quiz trigger (draws from ALL 1200 YHQ questions without repeating!)
      let quizTriggerTopic: string | null = null;
      const nextTriggerSec = [36, 82, 130, 178][quizPromptsShown];
      if (
        mode !== "race" &&
        !isOnFoot &&
        !finished &&
        quizCooldown <= 0 &&
        speedKmh >= 8 &&
        nextTriggerSec !== undefined &&
        elapsedSec >= nextTriggerSec
      ) {
        quizPromptsShown++;
        quizCooldown = 28;
        quizTriggerTopic = currentWeather === "snow" || currentWeather === "rain" ? "yomg‘ir" : "random";
      }

      if (!isOnFoot && currentWeather !== "clear") {
        if (car.skidIntensity > 0.58 && speedKmh > 40 && skidWarnCooldown <= 0) {
          skidWarnCooldown = 7;
          addViolation(
            `skid-${currentWeather}-${Math.floor(elapsedSec / 12)}`,
            "Xavfsizlik",
            currentWeather === "snow"
              ? "Qorli yo‘lda keskin manyovr/tezlik tufayli sirpanish!"
              : "Yomg‘irli yo‘lda keskin burilish — akvaplaning!",
            5
          );
        }
        if (
          speedKmh > 12 &&
          speedKmh <= (currentWeather === "snow" ? 36 : 48) &&
          controls.headlights &&
          controls.seatbelt &&
          !isSkidding
        ) {
          safeWeatherTime += dt;
          if (!safetyAwarded && safeWeatherTime >= 12) {
            safetyAwarded = true;
            sessionBonusXp += 10;
            pushToast(
              `🛡️ Ob-havo xavfsizligi (+10 XP): ${currentWeather === "snow" ? "Qorda" : "Yomg‘irda"} namunali boshqaruv!`,
              "ok"
            );
          }
        }
      }

      // Realistic Skid Mark Stamp when braking hard, fast cornering, or skidding in Rain/Snow!
      if (
        !isOnFoot &&
        skidCooldown <= 0 &&
        ((controls.brake > 0.5 && speedKmh > 38) ||
          (Math.abs(car.steerAngle) > 0.34 && speedKmh > 52) ||
          (car.skidIntensity > 0.3 && speedKmh > 18))
      ) {
        skidCooldown = 0.07;
        const rx = Math.cos(car.yaw) * 0.72;
        const rz = -Math.sin(car.yaw) * 0.72;
        const mL = skidPool[skidCursor % MAX_SKIDS];
        mL.position.set(car.x + rx, car.y + 0.036, car.z + rz);
        mL.rotation.z = -car.yaw;
        mL.visible = true;
        skidCursor++;

        const mR = skidPool[skidCursor % MAX_SKIDS];
        mR.position.set(car.x - rx, car.y + 0.036, car.z - rz);
        mR.rotation.z = -car.yaw;
        mR.visible = true;
        skidCursor++;
      }

      chevronTex.offset.y -= dt * 1.15;
      const activeIdx = stages.findIndex((s) => !s.done);
      for (const gs of guideStrips) {
        gs.mesh.visible = gs.stageIdx === activeIdx;
      }

      for (const pk of pickups) {
        if (pk.collected) continue;
        pk.mesh.rotation.y += dt * 2.2;
        pk.mesh.position.y = heightFn(pk.x, pk.z) + 1.1 + Math.sin(timeSec * 3.2 + pk.x) * 0.16;

        const dCar = Math.hypot(car.x - pk.x, car.z - pk.z);
        const dWalk = isOnFoot ? Math.hypot(walker.x - pk.x, walker.z - pk.z) : 999;
        if (dCar < 2.45 || dWalk < 1.65) {
          pk.collected = true;
          pk.mesh.visible = false;
          driveAudio.playCoinChime();
          if (pk.kind === "coin") {
            sessionBonusCoins += 5;
            pushToast("+5 Tanga olindi!", "ok");
          } else {
            sessionBonusXp += 15;
            pushToast("+15 XP kristalli olindi!", "ok");
          }
        }
      }

      let trafficLightPhase: "green" | "yellow" | "red" | null = null;
      if (radarGantry) {
        const cyc = timeSec % 16;
        trafficLightPhase = cyc < 7 ? "green" : cyc < 9.5 ? "yellow" : "red";
        radarGantry.greenMat.emissiveIntensity = trafficLightPhase === "green" ? 3.5 : 0.1;
        radarGantry.yellowMat.emissiveIntensity = trafficLightPhase === "yellow" ? 3.5 : 0.1;
        radarGantry.redMat.emissiveIntensity = trafficLightPhase === "red" ? 3.8 : 0.1;
        if (greenLampMat && yellowLampMat && redLampMat) {
          greenLampMat.emissiveIntensity = trafficLightPhase === "green" ? 3.5 : 0.1;
          yellowLampMat.emissiveIntensity = trafficLightPhase === "yellow" ? 3.5 : 0.1;
          redLampMat.emissiveIntensity = trafficLightPhase === "red" ? 3.8 : 0.1;
        }
      }

      let ambulanceNear = false;
      for (const ag of trafficAgents) {
        if (ag.hitCooldown > 0) ag.hitCooldown -= dt;
        const distPlayer = Math.hypot(car.x - ag.x, car.z - ag.z);

        // Flash 103 Ambulance Roof Beacons
        if (ag.kind === "ambulance" && ag.beaconRed && ag.beaconBlue) {
          const ph = Math.floor(timeSec * 7) % 2 === 0;
          ag.beaconRed.emissiveIntensity = ph ? 3.4 : 0.2;
          ag.beaconBlue.emissiveIntensity = ph ? 0.2 : 3.4;

          if (!isOnFoot && distPlayer < 36) {
            ambulanceNear = true;
            if (!ag.yielded && speedKmh < 14 && distPlayer > 4.2 && distPlayer < 16) {
              ag.yielded = true;
              sessionBonusXp += 10;
              sessionBonusCoins += 10;
              driveAudio.playCoinChime();
              pushToast("🚑 103 Tez Yordamga yo‘l berdingiz! +10 XP / +10 Tanga", "ok");
            }
          } else if (distPlayer > 48) {
            ag.yielded = false;
          }
        }

        // High-beam (Dalniy) oncoming glare YHQ violation
        if (
          mode !== "race" &&
          !isOnFoot &&
          controls.highBeam &&
          distPlayer < 34 &&
          Math.cos(car.yaw - ag.yaw) < -0.5
        ) {
          addViolation(
            `highbeam-${Math.floor(timeSec / 10)}`,
            "19-bob",
            "Qarshi transportga 35 m qolganda uzoq chiroq (I - Dalniy) ni o‘chiring!",
            10
          );
        }

        // Obey overhead traffic light & gentle collision-yield spacing
        const stopAtCityRed =
          mode !== "avtodrom" &&
          trafficLightPhase === "red" &&
          Math.abs(ag.x) < 10 &&
          ag.z > 18 &&
          ag.z < 26 &&
          ag.kind !== "ambulance";
        const moveSpeed = stopAtCityRed || distPlayer < 6.2 ? 0 : ag.speed;

        const target = ag.waypoints[ag.wpIndex];
        const dx = target.x - ag.x;
        const dz = target.z - ag.z;
        if (Math.hypot(dx, dz) < 3.8) {
          ag.wpIndex = (ag.wpIndex + 1) % ag.waypoints.length;
        } else if (moveSpeed > 0) {
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - ag.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ag.yaw += diff * Math.min(1, dt * 4.0);
          ag.x += Math.sin(ag.yaw) * moveSpeed * dt;
          ag.z += Math.cos(ag.yaw) * moveSpeed * dt;
        }
        ag.group.position.set(ag.x, 0, ag.z);
        ag.group.rotation.y = ag.yaw;
        for (const w of ag.wheels) {
          w.rotation.x += moveSpeed * dt * 2.8;
        }

        if (distPlayer < 2.75 && ag.hitCooldown <= 0) {
          ag.hitCooldown = 3.2;
          const impactSpd = Math.max(18, speedKmh + ag.speed * 1.8);
          car.speed = -car.speed * 0.35;
          applyCrashImpact(
            impactSpd,
            ag.kind === "ambulance" ? "103 Tez Yordam" : "Yo‘ldagi avtomobil",
            controls.seatbelt
          );
        }
      }

      if (
        mode !== "race" &&
        !isOnFoot &&
        Math.abs(car.x) < 7.5 &&
        Math.abs(car.z - 98) < 4.5 &&
        speedKmh > 68 &&
        !controls.sirenOn &&
        radarCooldown <= 0
      ) {
        radarCooldown = 6;
        driveAudio.playRadarFlash();
        radarFlashMsg = `RADAR: ${Math.round(speedKmh)} km/s (>60)! -10 ball`;
        radarTTL = 3.5;
        addViolation(`radar-${Math.floor(timeSec)}`, "Radar 60", "Tezlik kamerasi qayd etdi (>60 km/s)!", 10);
      }

      const distInspector =
        mode === "race" ? 999 : Math.hypot(activeFocusX - inspectorPos.x, activeFocusZ - inspectorPos.z);
      const nearInspector = distInspector < 5.0;
      let inspectorMessage: string | null = null;
      inspectorRig?.updateAnimation(dt, 0, nearInspector);

      if (nearInspector) {
        if (isOnFoot && !inspectorGreeted) {
          inspectorGreeted = true;
          sessionBonusCoins += 5;
          sessionBonusXp += 15;
          driveAudio.playCoinChime();
          inspectorMessage =
            "YHXX Inspektori: «Assalomu alaykum! Xavfsizlik kamari va pavarotniklarni unutmang. +15 XP / +5 Tanga!»";
        } else {
          inspectorMessage = isOnFoot
            ? "YHXX Inspektori: «Eshik yoniga borib F bosing va imtihonni boshlang.»"
            : "YHXX Inspektori: «F tugmasi bilan tushib gaplashishingiz mumkin.»";
        }
      }

      let taxiState: TaxiHudState | null = null;
      let forceOpenDoors = false;
      let forceOpenTrunk = false;
      if (taxiSystem) {
        const tx = taxiSystem.update({
          enabled: Boolean(controls.taxiMode),
          dt,
          timeSec,
          carX: car.x,
          carZ: car.z,
          carYaw: car.yaw,
          carSpeedKmh: speedKmh,
          isOnFoot,
          pushToast,
          onEarnFare: (coins, xp) => {
            sessionBonusCoins += coins;
            sessionBonusXp += xp;
          },
        });
        taxiState = tx.hud;
        forceOpenDoors = tx.forceOpenDoors;
        forceOpenTrunk = tx.forceOpenTrunk;
      }

      if (mode !== "race" && !isOnFoot && (controls.driverDoorOpen || controls.allDoorsOpen) && !forceOpenDoors && speedKmh > 5) {
        addViolation("open-door-drive", "Xavfsizlik", "Eshik ochiq holda harakatlanish mumkin emas (O)!", 10);
      }
      if (mode !== "race" && isOnFoot && controls.gear !== "P") {
        addViolation(`exit-no-p-${Math.floor(timeSec / 18)}`, "Parkovka", "Mashinadan chiqishda P (Parkovka) qo‘yilmagan!", 5);
      }

      for (const c of cones) {
        if (c.hitCooldown > 0) c.hitCooldown -= dt;
        const dist = Math.hypot(car.x - c.x, car.z - c.z);
        if (dist < 1.25 && c.hitCooldown <= 0) {
          c.hitCooldown = 3.0;
          c.mesh.rotation.z = 0.45;
          addViolation(`cone-${c.x}-${c.z}`, "Avtodrom", "Konusga tegdingiz!", 10);
        }
      }

      beacon.rotation.y += dt * 1.6;
      const pulse = 1 + Math.sin(timeSec * 5) * 0.08;
      beacon.scale.set(pulse, 1, pulse);

      const activeSpeedLimit =
        mode === "race" ? 260 : mode === "avtodrom" ? 40 : mode === "city" && car.z < 5 ? 30 : 60;
      let parkSensorDistM: number | null = null;
      let raceState: RaceHudState | null = null;
      let lockRaceStart = false;
      let trafficMini: TrafficMiniPose[] = trafficAgents.map((t) => ({
        x: t.x,
        z: t.z,
        heading: t.yaw,
        kind: t.kind || "traffic",
      }));

      if (mode === "race" && raceArena) {
        const raceOut = raceArena.update({
          dt,
          carX: car.x,
          carZ: car.z,
          carYaw: car.yaw,
          finishedExam: finished,
          pushToast,
          onFinishRace: (position, bestLapSec) => {
            if (finished) return;
            finished = true;
            passed = position <= 3;
            const rewardCoins = position === 1 ? 60 : position === 2 ? 40 : position === 3 ? 25 : 15;
            const rewardXp = position === 1 ? 120 : position === 2 ? 80 : position === 3 ? 50 : 30;
            sessionBonusCoins += rewardCoins;
            sessionBonusXp += rewardXp;
            driveAudio.playCoinChime();
            pushToast(
              `Poyga yakunlandi: ${position}-o‘rin! +${rewardCoins} Tanga / +${rewardXp} XP${
                bestLapSec ? ` • Eng tez aylana: ${bestLapSec}s` : ""
              }`,
              "ok"
            );
          },
        });
        raceState = raceOut.hud;
        trafficMini = raceOut.trafficMini;
        lockRaceStart = raceOut.lockMovement;
        if (raceState.lap >= 2 && stages[0]) stages[0].done = true;
        if (raceState.lap >= 3 && stages[1]) stages[1].done = true;
        if (raceState.finishedRace && stages[2]) stages[2].done = true;

        if (!isOnFoot) {
          for (const rv of trafficMini) {
            if (rv.kind !== "racer") continue;
            if (Math.hypot(car.x - rv.x, car.z - rv.z) < 2.65) {
              const impact = Math.max(18, speedKmh * 0.6);
              car.speed *= 0.62;
              applyCrashImpact(impact, "Raqib sportkari", controls.seatbelt);
            }
          }
        }
      } else if (mode === "avtodrom") {
        if (!stages[0].done) {
          beacon.position.set(-44, 0, -39);
          if (speedKmh > 3) {
            if (!controls.seatbelt) {
              addViolation("avto-belt", "YHQ 125-m", "Xavfsizlik kamari taqilmagan (B)!", 10);
            }
            if (!controls.headlights) {
              addViolation("avto-lights", "YHQ", "Kunduzgi / yaqin chiroq yoqilmagan (L)!", 5);
            }
            if (controls.signal !== "left") {
              addViolation("avto-start-sig", "YHQ", "Startdan chiqishda chap pavarotnik (Q) yoqilmadi!", 10);
            }
            if (car.z > -39) {
              stages[0].done = true;
              pushToast("1-bosqich bajarildi! Katta Estakadaga chiqing.", "ok");
            }
          }
        } else if (!stages[1].done) {
          beacon.position.set(-44, 1.78, 7.5);
          if (Math.abs(car.x + 44) < 5.4 && car.z > -2 && car.z < 12) {
            if (speedKmh < 1.5) {
              estakadaStoppedAtCrest = true;
              pushToast("Estakada STOP bajarildi! Endi pastga tushing.", "ok");
            }
            estakadaMaxZ = Math.max(estakadaMaxZ, car.z);
            if (car.speed < -0.6 && estakadaMaxZ - car.z > 1.0) {
              addViolation("est-rollback", "Avtodrom", "Estakadada mashina orqaga sirpandi!", 15);
            }
          }
          if (car.z > 27 && Math.abs(car.x + 44) < 7.5) {
            if (!estakadaStoppedAtCrest) {
              addViolation("est-nostop", "Avtodrom", "Estakada STOP chizig‘ida to‘xtalmadingiz!", 20);
            }
            stages[1].done = true;
          }
        } else if (!stages[2].done) {
          beacon.position.set(34, 0, 48);
          if (car.x > 33 && car.z > 38 && car.z < 58) {
            stages[2].done = true;
            pushToast("Ilonizi yakunlandi! Sharqdagi Garajga boring.", "ok");
          }
        } else if (!stages[3].done) {
          beacon.position.set(56, 0, -4);
          if (controls.gear === "R") {
            parkSensorDistM = Number(Math.max(0.2, Math.abs(61.0 - car.x)).toFixed(1));
          }
          const inGarage =
            car.x >= 52 && car.x <= 60.5 && car.z >= -7.5 && car.z <= -0.5;
          if (inGarage && controls.gear === "R" && speedKmh < 1.8) {
            stages[3].done = true;
            pushToast("Garajga kirish ajoyib! Endi Parallel Parkovkaga o‘ting.", "ok");
          }
        } else if (!stages[4].done) {
          beacon.position.set(-2, 0, -57.5);
          if (controls.gear === "R") {
            parkSensorDistM = Number(Math.max(0.2, Math.hypot(car.x + 2, car.z + 57.5)).toFixed(1));
          }
          const inParallel =
            car.x >= -7 && car.x <= 3 && car.z >= -60.2 && car.z <= -54.5;
          if (inParallel && controls.gear === "P" && speedKmh < 1.0 && !finished) {
            stages[4].done = true;
            finished = true;
            passed = score >= 80;
            pushToast(
              passed
                ? `Tabriklaymiz! Imtihondan ${score}/100 ball bilan o‘tdingiz!`
                : `Imtihon tugadi: ${score}/100 ball (kamida 80 kerak).`,
              passed ? "ok" : "bad"
            );
          }
        }
      } else if (mode === "city") {
        if (pedGroup) {
          pedX += pedDir * 1.9 * dt;
          if (pedX > 6) pedDir = -1;
          if (pedX < -6) pedDir = 1;
          pedGroup.position.x = pedX;
        }

        if (car.z < 5 && speedKmh > 33) {
          addViolation("city-speed30", "3.24 Белги", "Maktab zonasida 30 km/s tezlik oshirildi!", 15);
        }
        if (Math.abs(car.x) < 7 && car.z > 7 && car.z < 13 && Math.abs(pedX) < 4.0 && speedKmh > 4) {
          addViolation("city-ped", "YHQ 109-m", "Piyodaga zebra yo‘lakchasida yo‘l berilmadi!", 25);
        }
        if (
          Math.abs(car.x) < 7 &&
          car.z > 24.5 &&
          car.z < 27.5 &&
          trafficLightPhase === "red" &&
          speedKmh > 3
        ) {
          addViolation("city-red", "Svetofor", "Qizil chiroqda STOP chiziqdan o‘tildi!", 25);
        }

        if (!stages[0].done) {
          beacon.position.set(0, 0, -6);
          if (speedKmh > 3) {
            if (!controls.seatbelt) {
              addViolation("city-belt", "125-m", "Xavfsizlik kamari taqilmagan!", 10);
            }
            if (!controls.headlights) {
              addViolation("city-lights", "YHQ", "Kunduzgi chiroqlar yoqilmagan (L)!", 5);
            }
          }
          if (car.z > -5 && Math.abs(car.x) < 9) {
            stages[0].done = true;
            pushToast("Maktab zonasi o‘tildi! Zebrada ehtiyot bo‘ling.", "ok");
          }
        } else if (!stages[1].done) {
          beacon.position.set(0, 0, 15);
          if (car.z > 15 && Math.abs(car.x) < 9) {
            stages[1].done = true;
            pushToast("Zebradan o‘tdingiz! Svetofor va o‘ng burilishga qarang.", "ok");
          }
        } else if (!stages[2].done) {
          beacon.position.set(-22, 0, 34);
          if (car.x < -18 && car.z > 24) {
            if (controls.signal !== "right") {
              addViolation("city-turn-sig", "YHQ", "O‘ngga burilishda pavarotnik (E) yoqilmadi!", 10);
            }
            stages[2].done = true;
            pushToast("2.5 STOP belgisigacha davom eting.", "ok");
          }
        } else if (!stages[3].done) {
          beacon.position.set(-48, 0, 2.5);
          if (car.x < -40 && car.z > 0 && car.z < 8 && speedKmh < 1.5) {
            cityStoppedAtStopSign = true;
            pushToast("2.5 STOP bajarildi! Finish tomon yuring.", "ok");
          }
          if (car.x < -40 && car.z < -2) {
            if (!cityStoppedAtStopSign) {
              addViolation("city-stop-sign", "2.5 STOP", "STOP belgisida to‘liq to‘xtamadingiz!", 20);
            }
            stages[3].done = true;
          }
        } else if (!stages[4].done) {
          beacon.position.set(-48, 0, -32);
          if (
            car.x >= -54 &&
            car.x <= -42 &&
            car.z >= -36.5 &&
            car.z <= -27.5 &&
            controls.gear === "P" &&
            speedKmh < 1.0 &&
            !finished
          ) {
            stages[4].done = true;
            finished = true;
            passed = score >= 80;
            pushToast(
              passed
                ? `Shahar imtihonidan ${score}/100 ball bilan o‘tdingiz!`
                : `Natija: ${score}/100 ball (kamida 80 kerak).`,
              passed ? "ok" : "bad"
            );
          }
        }
      } else {
        if (!stages[0].done) {
          beacon.position.set(0, 0, -14);
          if (speedKmh > 3 && controls.seatbelt && controls.headlights && car.z > -15) {
            stages[0].done = true;
            pushToast("Yo‘lga chiqdingiz! Markaziy Aylanma chorrahaga boring!", "ok");
          }
        } else if (!stages[1].done) {
          beacon.position.set(0, 0, 28);
          if (Math.hypot(car.x, car.z - 44) < 25) {
            stages[1].done = true;
            pushToast("Aylanma chorrahadan o‘tdingiz! Endi G‘arbiy EV bekatga!", "ok");
          }
        } else if (!stages[2].done) {
          beacon.position.set(-100, 0, -24);
          if (Math.hypot(car.x + 100, car.z + 24) < 14) {
            stages[2].done = true;
            pushToast("BYD EV bekati zabt etildi! Shimoliy Radardan o‘ting!", "ok");
          }
        } else if (!stages[3].done) {
          beacon.position.set(0, 0, 98);
          if (Math.hypot(car.x, car.z - 98) < 14) {
            stages[3].done = true;
            pushToast("Shimoliy Prospekt o‘tildi! Sharqiy Park Plaza ga boring!", "ok");
          }
        } else if (!stages[4].done) {
          beacon.position.set(92, 0, -24);
          if (Math.hypot(car.x - 92, car.z + 24) < 12 && !finished) {
            stages[4].done = true;
            finished = true;
            passed = score >= 75;
            pushToast(`Ochiq Shahar marshruti muvaffaqiyatli yakunlandi!`, "ok");
          }
        }
      }

      return {
        stages: stages.map((s) => ({ ...s })),
        score,
        elapsedSec,
        violations,
        activeSpeedLimit,
        parkSensorDistM,
        trafficLightPhase: mode === "avtodrom" || mode === "race" ? null : trafficLightPhase,
        latestToast,
        radarFlashMsg,
        finished,
        passed,
        nearInspector,
        inspectorMessage,
        sessionBonusCoins,
        sessionBonusXp,
        pickups: pickups.map(({ id, kind, x, z, collected }) => ({
          id,
          kind,
          x,
          z,
          collected,
        })),
        traffic: trafficMini,
        isSkidding,
        slipAmount: Math.round(car.skidIntensity * 100),
        brakingDistM,
        surfaceGripPct: Math.round(gripFactor * 100),
        weatherCoachTip,
        slopePct,
        fuelPct: Math.round(fuelPct),
        refueling,
        railwayClosed,
        ambulanceNear,
        strictSpeedCapKmh: fuelPct <= 0.2 ? 14 : strictPenaltyTTL > 0 ? 30 : null,
        quizTriggerTopic,
        carHealthPct,
        crashed,
        crashReason,
        nitroPct: Math.round(nitroPct),
        nitroActive,
        raceState,
        taxiState,
        forceOpenDoors,
        forceOpenTrunk,
        lockRaceStart,
      };
    },
    dispose: () => {
      cancelPropsLoad();
      worldGroup.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) {
          m.geometry?.dispose();
          const mat = m.material;
          if (Array.isArray(mat)) {
            mat.forEach((x) => {
              (x as THREE.MeshStandardMaterial).map?.dispose();
              x.dispose();
            });
          } else if (mat) {
            (mat as THREE.MeshStandardMaterial).map?.dispose();
            mat.dispose();
          }
        }
      });
      rainGeo.dispose();
      rainMat.dispose();
    },
  };
}
