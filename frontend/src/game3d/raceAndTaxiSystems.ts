import * as THREE from "three";
import { driveAudio } from "./carAudio";
import type { ObstacleBox } from "./carPhysics";
import type { DriveGameMode, RaceHudState, TaxiHudState, TrafficMiniPose } from "./types";
import { attachRealGlbVehicle, loadCachedWorldGlb } from "./worldStructures";

// ==================== 1. REALISTIK CRASH SPARKS & SMOKE FX ====================

export interface CrashFxSystem {
  triggerBurst: (x: number, y: number, z: number, intensity01: number) => void;
  update: (
    dt: number,
    carX: number,
    carY: number,
    carZ: number,
    carYaw: number,
    healthPct: number
  ) => void;
}

export function createCrashFxSystem(worldGroup: THREE.Group): CrashFxSystem {
  const SPARK_COUNT = 24;
  const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.24);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const sparks: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    life: number;
  }> = [];

  for (let i = 0; i < SPARK_COUNT; i++) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.visible = false;
    worldGroup.add(m);
    sparks.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
  }

  const SMOKE_COUNT = 16;
  const smokeGeo = new THREE.SphereGeometry(0.28, 8, 8);
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0x334155,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const smokes: Array<{ mesh: THREE.Mesh; vy: number; life: number }> = [];
  for (let i = 0; i < SMOKE_COUNT; i++) {
    const m = new THREE.Mesh(smokeGeo, smokeMat);
    m.visible = false;
    worldGroup.add(m);
    smokes.push({ mesh: m, vy: 1.5, life: 0 });
  }
  let smokeCursor = 0;
  let smokeSpawnTimer = 0;

  return {
    triggerBurst: (x, y, z, intensity01) => {
      const count = Math.max(8, Math.min(SPARK_COUNT, Math.round(8 + intensity01 * 16)));
      for (let i = 0; i < count; i++) {
        const sp = sparks[i];
        sp.mesh.position.set(x, y + 0.65, z);
        const ang = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 9 * (0.5 + intensity01);
        sp.vx = Math.cos(ang) * spd;
        sp.vy = 2.5 + Math.random() * 6;
        sp.vz = Math.sin(ang) * spd;
        sp.life = 0.35 + Math.random() * 0.3;
        sp.mesh.visible = true;
      }
    },
    update: (dt, carX, carY, carZ, carYaw, healthPct) => {
      for (const sp of sparks) {
        if (sp.life <= 0) continue;
        sp.life -= dt;
        if (sp.life <= 0) {
          sp.mesh.visible = false;
          continue;
        }
        sp.vy -= 18 * dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y = Math.max(0.05, sp.mesh.position.y + sp.vy * dt);
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.rotation.x += dt * 14;
        sp.mesh.rotation.y += dt * 11;
      }

      if (healthPct < 52) {
        smokeSpawnTimer -= dt;
        if (smokeSpawnTimer <= 0) {
          smokeSpawnTimer = healthPct < 20 ? 0.08 : 0.16;
          const sm = smokes[smokeCursor % SMOKE_COUNT];
          smokeCursor++;
          sm.mesh.position.set(
            carX + Math.sin(carYaw) * 1.45 + (Math.random() - 0.5) * 0.4,
            carY + 0.95,
            carZ + Math.cos(carYaw) * 1.45 + (Math.random() - 0.5) * 0.4
          );
          sm.vy = 1.4 + Math.random() * 0.9;
          sm.life = 1.15;
          sm.mesh.scale.setScalar(0.7);
          sm.mesh.visible = true;
        }
      }

      for (const sm of smokes) {
        if (sm.life <= 0) continue;
        sm.life -= dt;
        if (sm.life <= 0) {
          sm.mesh.visible = false;
          continue;
        }
        sm.mesh.position.y += sm.vy * dt;
        sm.mesh.scale.multiplyScalar(1 + dt * 1.1);
      }
    },
  };
}

// ==================== 2. REALISTIC TAXI PASSENGER + BAGAJ SUITCASE SYSTEM ====================

interface TaxiStop {
  name: string;
  x: number;
  z: number;
}

const CITY_TAXI_STOPS: TaxiStop[] = [
  { name: "Markaziy Bekat", x: 6.5, z: -34 },
  { name: "Sharqiy Bus Bekati", x: 125, z: -8 },
  { name: "G‘arbiy Bus Bekati", x: -125, z: 18 },
  { name: "Shimoliy Radar Plaza", x: -7.5, z: 86 },
  { name: "AZS Gaz Station Do‘koni", x: 18, z: -96 },
  { name: "BYD EV Zaryadka", x: -92, z: -18 },
];

const AVTODROM_TAXI_STOPS: TaxiStop[] = [
  { name: "Avtodrom Darvozasi", x: -36, z: -48 },
  { name: "AZS Zapravka Bekati", x: 16, z: -96 },
  { name: "Shimoliy Shoh Ko‘cha", x: -6, z: 122 },
  { name: "Sharqiy Maydon", x: 122, z: 0 },
];

function buildTaxiPassengerRig() {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.24), coatMat);
  torso.position.y = 1.12;
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;

  const makeLimb = (w: number, h: number, d: number, mat: THREE.Material, yOff: number) => {
    const piv = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.y = yOff;
    m.castShadow = true;
    piv.add(m);
    return piv;
  };

  const leftLeg = makeLimb(0.15, 0.74, 0.16, pantsMat, -0.37);
  leftLeg.position.set(0.11, 0.84, 0);
  const rightLeg = makeLimb(0.15, 0.74, 0.16, pantsMat, -0.37);
  rightLeg.position.set(-0.11, 0.84, 0);

  const leftArm = makeLimb(0.12, 0.52, 0.13, coatMat, -0.26);
  leftArm.position.set(0.29, 1.35, 0);
  const rightArm = makeLimb(0.12, 0.52, 0.13, coatMat, -0.26);
  rightArm.position.set(-0.29, 1.35, 0);

  const handAnchor = new THREE.Object3D();
  handAnchor.position.set(0, -0.5, 0.12);
  rightArm.add(handAnchor);

  root.add(torso, head, leftLeg, rightLeg, leftArm, rightArm);

  // 3D Travel Suitcase / Luggage Bag
  const suitcase = new THREE.Group();
  const bagBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5, metalness: 0.15 })
  );
  bagBody.castShadow = true;
  const bagStrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.06, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
  );
  const bagHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  bagHandle.position.y = 0.2;
  suitcase.add(bagBody, bagStrap, bagHandle);

  return { root, leftLeg, rightLeg, leftArm, rightArm, handAnchor, suitcase };
}

export interface TaxiMissionSystem {
  update: (params: {
    enabled: boolean;
    dt: number;
    timeSec: number;
    carX: number;
    carZ: number;
    carYaw: number;
    carSpeedKmh: number;
    isOnFoot: boolean;
    pushToast: (msg: string, tone: "ok" | "warn" | "bad") => void;
    onEarnFare: (coins: number, xp: number) => void;
  }) => {
    hud: TaxiHudState;
    forceOpenDoors: boolean;
    forceOpenTrunk: boolean;
  };
}

export function createTaxiMissionSystem(
  worldGroup: THREE.Group,
  mode: DriveGameMode
): TaxiMissionSystem {
  const stops = mode === "avtodrom" ? AVTODROM_TAXI_STOPS : CITY_TAXI_STOPS;
  const pax = buildTaxiPassengerRig();
  pax.root.visible = false;
  pax.suitcase.visible = false;
  worldGroup.add(pax.root, pax.suitcase);

  // Glowing Taxi Pickup/Dropoff Ring
  const taxiRing = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 2.25, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    })
  );
  taxiRing.rotation.x = -Math.PI / 2;
  taxiRing.position.y = 0.04;
  taxiRing.visible = false;
  worldGroup.add(taxiRing);

  type StepPhase =
    | "searching"
    | "toTrunk"
    | "loadingBag"
    | "toDoor"
    | "driving"
    | "outDoor"
    | "unloadingBag";

  let pickupIdx = 0;
  let dropoffIdx = 1;
  let phase: StepPhase = "searching";
  let phaseTimer = 0;
  let walkPhase = 0;
  let fareCoins = 25;
  let passengersDelivered = 0;
  let wasEnabled = false;

  const pickNextRoute = () => {
    pickupIdx = (pickupIdx + 1) % stops.length;
    dropoffIdx = (pickupIdx + 2 + Math.floor(Math.random() * Math.max(1, stops.length - 2))) % stops.length;
    if (dropoffIdx === pickupIdx) dropoffIdx = (pickupIdx + 1) % stops.length;
    const dist = Math.hypot(
      stops[dropoffIdx].x - stops[pickupIdx].x,
      stops[dropoffIdx].z - stops[pickupIdx].z
    );
    fareCoins = Math.max(18, Math.min(40, Math.round(14 + dist * 0.1)));
    phase = "searching";
    phaseTimer = 0;
    pax.root.position.set(stops[pickupIdx].x, 0, stops[pickupIdx].z);
    pax.root.visible = true;
    pax.suitcase.position.set(stops[pickupIdx].x + 0.45, 0.2, stops[pickupIdx].z);
    pax.suitcase.visible = true;
  };

  const walkToward = (tx: number, tz: number, speed: number, dt: number) => {
    const dx = tx - pax.root.position.x;
    const dz = tz - pax.root.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.22) return true;
    const step = Math.min(d, speed * dt);
    pax.root.position.x += (dx / d) * step;
    pax.root.position.z += (dz / d) * step;
    pax.root.rotation.y = Math.atan2(dx, dz);
    walkPhase += step * 5.2;
    const sw = Math.sin(walkPhase) * 0.62;
    pax.leftLeg.rotation.x = sw;
    pax.rightLeg.rotation.x = -sw;
    pax.leftArm.rotation.x = -sw * 0.7;
    pax.rightArm.rotation.x = sw * 0.7;
    return false;
  };

  return {
    update: ({
      enabled,
      dt,
      timeSec,
      carX,
      carZ,
      carYaw,
      carSpeedKmh,
      isOnFoot,
      pushToast,
      onEarnFare,
    }) => {
      if (!enabled) {
        if (wasEnabled) {
          wasEnabled = false;
          pax.root.visible = false;
          pax.suitcase.visible = false;
          taxiRing.visible = false;
        }
        return {
          hud: {
            enabled: false,
            status: "idle",
            fareCoins: 0,
            passengersDelivered,
            hint: null,
          },
          forceOpenDoors: false,
          forceOpenTrunk: false,
        };
      }

      if (!wasEnabled) {
        wasEnabled = true;
        pickNextRoute();
        pushToast(
          `🚕 Taksi buyurtmasi: ${stops[pickupIdx].name} dan mijozni oling (${fareCoins} Tanga)!`,
          "ok"
        );
      }

      const pickup = stops[pickupIdx];
      const dropoff = stops[dropoffIdx];
      let forceOpenDoors = false;
      let forceOpenTrunk = false;
      let status: TaxiHudState["status"] = "searching";
      let hint = `Mijoz: ${pickup.name} ga boring (${Math.round(Math.hypot(carX - pickup.x, carZ - pickup.z))} m)`;

      const rearTrunkX = carX - Math.sin(carYaw) * 2.75;
      const rearTrunkZ = carZ - Math.cos(carYaw) * 2.75;
      const rearTrunkBayX = carX - Math.sin(carYaw) * 1.85;
      const rearTrunkBayZ = carZ - Math.cos(carYaw) * 1.85;
      const rearDoorX = carX - Math.cos(carYaw) * 1.35 - Math.sin(carYaw) * 0.45;
      const rearDoorZ = carZ + Math.sin(carYaw) * 1.35 - Math.cos(carYaw) * 0.45;

      if (phase === "searching") {
        taxiRing.visible = true;
        taxiRing.position.set(pickup.x, 0.04, pickup.z);
        (taxiRing.material as THREE.MeshBasicMaterial).color.setHex(0xfacc15);
        taxiRing.scale.setScalar(1 + Math.sin(timeSec * 4) * 0.1);

        // Wave hand toward player car
        pax.root.rotation.y = Math.atan2(carX - pax.root.position.x, carZ - pax.root.position.z);
        pax.leftLeg.rotation.x = 0;
        pax.rightLeg.rotation.x = 0;
        pax.leftArm.rotation.x = 0;
        pax.rightArm.rotation.x = -2.4 + Math.sin(timeSec * 6) * 0.35;

        const dCar = Math.hypot(carX - pickup.x, carZ - pickup.z);
        if (!isOnFoot && dCar < 5.6 && carSpeedKmh < 3.5) {
          phase = "toTrunk";
          phaseTimer = 0;
          pushToast("🚕 Mijoz yukini bagajga joylamoqda...", "ok");
        }
      } else if (phase === "toTrunk") {
        status = "boarding";
        hint = "Mijoz bagajga chamadonini qo‘ymoqda...";
        taxiRing.visible = false;
        forceOpenTrunk = true;

        const arrived = walkToward(rearTrunkX, rearTrunkZ, 2.5, dt);
        pax.root.updateMatrixWorld(true);
        const hPos = new THREE.Vector3();
        pax.handAnchor.getWorldPosition(hPos);
        pax.suitcase.position.copy(hPos);
        pax.suitcase.rotation.y = pax.root.rotation.y;

        if (arrived) {
          phase = "loadingBag";
          phaseTimer = 0;
        }
      } else if (phase === "loadingBag") {
        status = "boarding";
        hint = "Chamadon bagajga joylanmoqda...";
        forceOpenTrunk = true;
        phaseTimer += dt;
        pax.root.rotation.y = Math.atan2(carX - pax.root.position.x, carZ - pax.root.position.z);
        pax.leftLeg.rotation.x = 0;
        pax.rightLeg.rotation.x = 0;

        // Animated arms lifting suitcase cleanly into open trunk
        const lift = Math.min(1, phaseTimer / 1.1);
        pax.leftArm.rotation.x = -1.75 * Math.sin(lift * Math.PI * 0.75);
        pax.rightArm.rotation.x = -1.75 * Math.sin(lift * Math.PI * 0.75);

        pax.suitcase.position.set(
          THREE.MathUtils.lerp(rearTrunkX, rearTrunkBayX, lift),
          0.65 + Math.sin(lift * Math.PI) * 0.45,
          THREE.MathUtils.lerp(rearTrunkZ, rearTrunkBayZ, lift)
        );
        if (phaseTimer >= 1.45) {
          pax.suitcase.visible = false;
          phase = "toDoor";
          phaseTimer = 0;
          pushToast("🚪 Mijoz orqa eshikdan salonga chiqmoqda...", "ok");
        }
      } else if (phase === "toDoor") {
        status = "boarding";
        hint = "Mijoz mashinaga o‘tirmoqda...";
        forceOpenDoors = true;
        const arrived = walkToward(rearDoorX, rearDoorZ, 2.4, dt);
        if (arrived) {
          phaseTimer += dt;
          if (phaseTimer >= 0.45) {
            pax.root.visible = false;
            phase = "driving";
            phaseTimer = 0;
            pushToast(
              `📍 Manzil: ${dropoff.name}! YHQ qoidalarini buzmay olib boring (+${fareCoins} Tanga)`,
              "ok"
            );
          }
        }
      } else if (phase === "driving") {
        status = "driving";
        const dDrop = Math.hypot(carX - dropoff.x, carZ - dropoff.z);
        hint = `Manzil: ${dropoff.name} (${Math.round(dDrop)} m) • +${fareCoins} Tanga`;
        taxiRing.visible = true;
        taxiRing.position.set(dropoff.x, 0.04, dropoff.z);
        (taxiRing.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
        taxiRing.scale.setScalar(1 + Math.sin(timeSec * 4) * 0.1);

        if (!isOnFoot && dDrop < 6.0 && carSpeedKmh < 3.5) {
          phase = "outDoor";
          phaseTimer = 0;
          pax.root.position.set(rearDoorX, 0, rearDoorZ);
          pax.root.visible = true;
          pushToast("🚕 Yetib keldik! Mijoz yukini tushirib olmoqda...", "ok");
        }
      } else if (phase === "outDoor") {
        status = "dropping";
        hint = "Mijoz mashinadan tushib bagajni ochmoqda...";
        taxiRing.visible = false;
        forceOpenDoors = true;
        forceOpenTrunk = true;
        const arrived = walkToward(rearTrunkX, rearTrunkZ, 2.4, dt);
        if (arrived) {
          phase = "unloadingBag";
          phaseTimer = 0;
          pax.suitcase.visible = true;
        }
      } else if (phase === "unloadingBag") {
        status = "dropping";
        hint = "Mijoz yukini olmoqda va yo‘l haqini to‘lamoqda...";
        forceOpenTrunk = true;
        phaseTimer += dt;
        const lift = Math.min(1, phaseTimer / 1.1);
        pax.leftArm.rotation.x = -1.65 * Math.sin((1 - lift) * Math.PI * 0.75);
        pax.rightArm.rotation.x = -1.65 * Math.sin((1 - lift) * Math.PI * 0.75);
        pax.suitcase.position.set(
          THREE.MathUtils.lerp(rearTrunkBayX, rearTrunkX, lift),
          0.65 + Math.sin(lift * Math.PI) * 0.4,
          THREE.MathUtils.lerp(rearTrunkBayZ, rearTrunkZ, lift)
        );
        if (phaseTimer >= 1.4) {
          passengersDelivered += 1;
          driveAudio.playCoinChime();
          onEarnFare(fareCoins, 25);
          pushToast(
            `💵 +${fareCoins} Tanga va +25 XP to‘landi! Yangi buyurtma tayyorlanmoqda.`,
            "ok"
          );
          pickNextRoute();
        }
      }

      return {
        hud: {
          enabled: true,
          status,
          fareCoins,
          passengersDelivered,
          hint,
          pickupX: pickup.x,
          pickupZ: pickup.z,
          dropoffX: dropoff.x,
          dropoffZ: dropoff.z,
        },
        forceOpenDoors,
        forceOpenTrunk,
      };
    },
  };
}

// ==================== 3. RACE ARENA + AI RIVAL SPORT CARS + GHOST SYSTEM ====================

interface GhostSample {
  t: number;
  x: number;
  z: number;
  yaw: number;
}

const GHOST_STORAGE_KEY = "avtoiq_race_best_ghost_v1";

export interface RaceArenaController {
  spawnPose: { x: number; z: number; yaw: number };
  obstacles: ObstacleBox[];
  update: (params: {
    dt: number;
    carX: number;
    carZ: number;
    carYaw: number;
    finishedExam: boolean;
    pushToast: (msg: string, tone: "ok" | "warn" | "bad") => void;
    onFinishRace: (position: number, bestLapSec: number | null) => void;
  }) => {
    hud: RaceHudState;
    trafficMini: TrafficMiniPose[];
    lockMovement: boolean;
  };
}

export function createRaceArenaWorld(
  worldGroup: THREE.Group,
  asphaltMap: THREE.Texture,
  asphaltNormal: THREE.Texture,
  lampMats: THREE.MeshStandardMaterial[]
): RaceArenaController {
  // Smooth Closed GP Oval/Chicane Spline Loop (~720m track circumference)
  const controlPts = [
    new THREE.Vector3(-104, 0, -45),
    new THREE.Vector3(-104, 0, 50),
    new THREE.Vector3(-82, 0, 102),
    new THREE.Vector3(-18, 0, 114),
    new THREE.Vector3(56, 0, 104),
    new THREE.Vector3(106, 0, 62),
    new THREE.Vector3(96, 0, 6), // Slight technical bend on East backstretch
    new THREE.Vector3(108, 0, -56),
    new THREE.Vector3(72, 0, -106),
    new THREE.Vector3(-10, 0, -112),
    new THREE.Vector3(-84, 0, -98),
  ];

  const curve = new THREE.CatmullRomCurve3(controlPts, true, "catmullrom", 0.45);
  const SAMPLES = 180;
  const trackSamples = curve.getSpacedPoints(SAMPLES);
  const TRACK_HALF_W = 8.4; // 16.8m wide F1/GT race asphalt!

  // Build Smooth Ribbon Asphalt Track Geometry + Red/White Kerb Shoulders
  const roadVerts: number[] = [];
  const roadUvs: number[] = [];
  const roadIdx: number[] = [];
  const kerbLVerts: number[] = [];
  const kerbRVerts: number[] = [];
  const kerbUvs: number[] = [];
  const kerbIdx: number[] = [];

  for (let i = 0; i <= SAMPLES; i++) {
    const p = trackSamples[i % SAMPLES];
    const next = trackSamples[(i + 1) % SAMPLES];
    const tang = next.clone().sub(p).normalize();
    const right = new THREE.Vector3(-tang.z, 0, tang.x);

    const pL = p.clone().addScaledVector(right, -TRACK_HALF_W);
    const pR = p.clone().addScaledVector(right, TRACK_HALF_W);
    roadVerts.push(pL.x, 0.025, pL.z, pR.x, 0.025, pR.z);
    roadUvs.push(0, i * 0.45, 1, i * 0.45);

    const kLIn = p.clone().addScaledVector(right, -(TRACK_HALF_W + 0.1));
    const kLOut = p.clone().addScaledVector(right, -(TRACK_HALF_W + 1.1));
    const kRIn = p.clone().addScaledVector(right, TRACK_HALF_W + 0.1);
    const kROut = p.clone().addScaledVector(right, TRACK_HALF_W + 1.1);
    kerbLVerts.push(kLOut.x, 0.032, kLOut.z, kLIn.x, 0.032, kLIn.z);
    kerbRVerts.push(kRIn.x, 0.032, kRIn.z, kROut.x, 0.032, kROut.z);
    kerbUvs.push(0, i * 1.2, 1, i * 1.2);

    if (i < SAMPLES) {
      const b = i * 2;
      roadIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      kerbIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const makeRibbonMesh = (verts: number[], uvs: number[], idx: number[], mat: THREE.Material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  };

  const trackAsphaltMat = new THREE.MeshStandardMaterial({
    map: asphaltMap,
    normalMap: asphaltNormal,
    color: 0xd1d5db,
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  worldGroup.add(makeRibbonMesh(roadVerts, roadUvs, roadIdx, trackAsphaltMat));

  // Red & White Striped Kerb Texture
  const kCanvas = document.createElement("canvas");
  kCanvas.width = 64;
  kCanvas.height = 128;
  const kCtx = kCanvas.getContext("2d")!;
  kCtx.fillStyle = "#ef4444";
  kCtx.fillRect(0, 0, 64, 64);
  kCtx.fillStyle = "#f8fafc";
  kCtx.fillRect(0, 64, 64, 64);
  const kTex = new THREE.CanvasTexture(kCanvas);
  kTex.wrapS = THREE.RepeatWrapping;
  kTex.wrapT = THREE.RepeatWrapping;
  kTex.colorSpace = THREE.SRGBColorSpace;
  const kerbMat = new THREE.MeshStandardMaterial({
    map: kTex,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  worldGroup.add(makeRibbonMesh(kerbLVerts, kerbUvs, kerbIdx, kerbMat));
  worldGroup.add(makeRibbonMesh(kerbRVerts, kerbUvs, kerbIdx, kerbMat));

  // Crisp White Dashed Racing Centerline & F1 Starting Grid Boxes
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  for (let i = 0; i < SAMPLES; i += 2) {
    const p = trackSamples[i];
    const next = trackSamples[(i + 1) % SAMPLES];
    const tang = next.clone().sub(p);
    const segLen = Math.min(2.2, tang.length() * 0.52);
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, segLen), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.rotation.z = -Math.atan2(tang.x, tang.z);
    dash.position.set(p.x, 0.036, p.z);
    worldGroup.add(dash);
  }

  // Painted F1 Start Grid Staggered Slots on West Finish Straight
  const gridMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  [
    [-101.2, -5.5],
    [-107.2, -10.5],
    [-101.2, -15.5],
    [-107.2, -20.5],
  ].forEach(([gx, gz]) => {
    const lineF = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.22), gridMat);
    lineF.rotation.x = -Math.PI / 2;
    lineF.position.set(gx, 0.04, gz + 2.2);
    const sideL = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.4), gridMat);
    sideL.rotation.x = -Math.PI / 2;
    sideL.position.set(gx - 1.2, 0.04, gz + 1.6);
    const sideR = sideL.clone();
    sideR.position.x = gx + 1.2;
    worldGroup.add(lineF, sideL, sideR);
  });

  // Checkered Finish Line Strip right under Finish Arch (-104, z=6)
  const chkCanvas = document.createElement("canvas");
  chkCanvas.width = 256;
  chkCanvas.height = 64;
  const cctx = chkCanvas.getContext("2d")!;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 16; c++) {
      cctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#0f172a";
      cctx.fillRect(c * 16, r * 16, 16, 16);
    }
  }
  const chkTex = new THREE.CanvasTexture(chkCanvas);
  chkTex.colorSpace = THREE.SRGBColorSpace;
  const chkMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(TRACK_HALF_W * 1.95, 2.8),
    new THREE.MeshBasicMaterial({ map: chkTex, side: THREE.DoubleSide })
  );
  chkMesh.rotation.x = -Math.PI / 2;
  chkMesh.position.set(-104, 0.042, 6);
  worldGroup.add(chkMesh);

  // Decorative Trackside Grand Prix Boards along Straights & Corners
  const addGpBanner = (text: string, sub: string, x: number, z: number, rotY: number, accent = "#ef4444") => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 128;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#0b1224";
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = accent;
    g.fillRect(0, 0, 18, 128);
    g.fillRect(494, 0, 18, 128);
    g.fillStyle = "#ffffff";
    g.font = "900 48px sans-serif";
    g.textAlign = "center";
    g.fillText(text, 256, 56);
    g.fillStyle = "#38bdf8";
    g.font = "bold 26px sans-serif";
    g.fillText(sub, 256, 98);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(9.5, 2.2, 0.3),
      [
        new THREE.MeshStandardMaterial({ color: 0x1e293b }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b }),
        new THREE.MeshBasicMaterial({ map: tx }),
        new THREE.MeshBasicMaterial({ map: tx }),
      ]
    );
    board.position.set(x, 1.35, z);
    board.rotation.y = rotY;
    board.castShadow = true;
    worldGroup.add(board);
  };
  addGpBanner("AVTOIQ GRAND PRIX", "PORSCHE • FERRARI • GT-R R35", -91, -28, Math.PI / 2, "#f43f5e");
  addGpBanner("NITRO BOOST [SHIFT]", "REKORD SOYASI (GHOST) FAOL", -91, 34, Math.PI / 2, "#22d3ee");
  addGpBanner("CHICANE SECTOR 2", "TEZLIK CHEKLOVSIZ", 80, 10, -Math.PI / 2, "#eab308");
  addGpBanner("AVTOIQ MOTORSPORT", "TOZA POYGA ARENASI", -18, 127, 0, "#10b981");

  const obstacles: ObstacleBox[] = [];

  // Load User's Race GLB Assets: finish_line.glb, Stadium Grandstands, Tire Wall Barriers, Kenney Paddock Tents & Forest!
  void loadCachedWorldGlb("/models/Race/finish_line.glb").then((tpl) => {
    if (!tpl) return;
    const gate = tpl.clone(true);
    const box = new THREE.Box3().setFromObject(gate);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    const s = 17.8 / Math.max(0.1, sz.x);
    gate.scale.setScalar(s);
    gate.updateMatrixWorld(true);
    const gb = new THREE.Box3().setFromObject(gate);
    const gc = new THREE.Vector3();
    gb.getCenter(gc);
    gate.position.set(-104 - gc.x, -gb.min.y, 6 - gc.z);
    worldGroup.add(gate);
  });

  // Grandstands on West Straight & East Straight facing the circuit cleanly
  void loadCachedWorldGlb(
    "/models/Race/race_track_stadium_viewing_stand_and_seating.glb"
  ).then((tpl) => {
    if (!tpl) return;
    const placeStand = (x: number, z: number, rotY: number) => {
      const st = tpl.clone(true);
      st.scale.setScalar(0.95);
      st.rotation.y = rotY;
      st.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(st);
      const c = new THREE.Vector3();
      b.getCenter(c);
      st.position.set(x - c.x, -b.min.y, z - c.z);
      worldGroup.add(st);
    };
    placeStand(-132, 0, Math.PI); // Faces +X toward West Finish Straight!
    placeStand(134, 0, 0); // Faces -X toward East Straight!
  });

  // Centered Tire Barriers along high-speed corners (North, South & Chicane outer turns)
  void loadCachedWorldGlb("/models/Race/race_track_tire_wall.glb").then((tpl) => {
    if (!tpl) return;
    const box = new THREE.Box3().setFromObject(tpl);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    const targetScale = 1.45;
    const cornerIndices = [28, 32, 36, 40, 64, 68, 72, 76, 118, 122, 126, 130, 156, 160, 164];
    for (const ci of cornerIndices) {
      const p = trackSamples[ci % SAMPLES];
      const next = trackSamples[(ci + 1) % SAMPLES];
      const tang = next.clone().sub(p).normalize();
      const outDir = new THREE.Vector3(-tang.z, 0, tang.x);
      const wallPos = p.clone().addScaledVector(outDir, -(TRACK_HALF_W + 2.1));

      const pivot = new THREE.Group();
      const tw = tpl.clone(true);
      tw.scale.setScalar(targetScale);
      tw.updateMatrixWorld(true);
      const wb = new THREE.Box3().setFromObject(tw);
      const wc = new THREE.Vector3();
      wb.getCenter(wc);
      tw.position.set(-wc.x, -wb.min.y, -wc.z);
      pivot.add(tw);
      pivot.position.set(wallPos.x, 0, wallPos.z);
      pivot.rotation.y = Math.atan2(tang.x, tang.z) + Math.PI / 2;
      worldGroup.add(pivot);

      const rad = Math.max(1.4, (sz.x * targetScale) * 0.32);
      obstacles.push({
        minX: wallPos.x - rad,
        maxX: wallPos.x + rad,
        minZ: wallPos.z - rad,
        maxZ: wallPos.z + rad,
        label: "Poyga shina devori",
      });
    }
  });

  // Kenney CC0 Pit Paddock Team Tents & Forest Trees around Stadium Arena!
  void loadCachedWorldGlb("/models/Race/decoration-tents.glb").then((tpl) => {
    if (!tpl) return;
    [
      [-84, -8, -Math.PI / 2],
      [-84, 14, -Math.PI / 2],
      [76, 132, Math.PI],
      [-58, -134, 0],
    ].forEach(([tx, tz, tr]) => {
      const t = tpl.clone(true);
      t.scale.setScalar(1.25);
      t.rotation.y = tr;
      t.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(t);
      const c = new THREE.Vector3();
      b.getCenter(c);
      t.position.set(tx - c.x, -b.min.y, tz - c.z);
      worldGroup.add(t);
    });
  });

  void loadCachedWorldGlb("/models/Race/decoration-forest.glb").then((tpl) => {
    if (!tpl) return;
    [
      [-152, -96, 0.2],
      [-152, 96, 1.4],
      [152, -96, 2.1],
      [152, 96, 0.7],
      [0, 148, 0.0],
      [0, -148, 1.5],
      [0, 0, 0.8],
      [-32, 34, 2.3],
      [32, -34, 1.1],
    ].forEach(([fx, fz, fr]) => {
      const f = tpl.clone(true);
      f.scale.setScalar(1.65);
      f.rotation.y = fr;
      f.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(f);
      const c = new THREE.Vector3();
      b.getCenter(c);
      f.position.set(fx - c.x, -b.min.y, fz - c.z);
      worldGroup.add(f);
    });
  });

  // F1 Countdown Lights Tower right next to Start Line (-114, 0, 6)
  const f1LightsGroup = new THREE.Group();
  const f1Pole = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 5.2, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  f1Pole.position.set(-113.5, 2.6, 6);
  const f1Board = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.0, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  f1Board.position.set(-111.8, 4.9, 6);
  f1LightsGroup.add(f1Pole, f1Board);

  const startLightMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const lm = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xef4444,
      emissiveIntensity: 0.2,
    });
    startLightMats.push(lm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), lm);
    bulb.position.set(-112.7 + i * 0.9, 4.9, 5.8);
    f1LightsGroup.add(bulb);
  }
  worldGroup.add(f1LightsGroup);

  // Add floodlights around Race Arena
  [
    [-120, -40],
    [-120, 45],
    [120, -40],
    [120, 45],
    [0, 125],
    [0, -125],
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.25, 11, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 })
    );
    pole.position.set(lx, 5.5, lz);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 1.2,
    });
    lampMats.push(lampMat);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.8), lampMat);
    lamp.position.set(lx, 11.1, lz);
    worldGroup.add(pole, lamp);
  });

  // Player Start Grid Slot: right behind Finish Line (-101.2, -5.5), facing +Z!
  const spawnPose = { x: -101.2, z: -5.5, yaw: 0 };

  // 3 AI Rival Sport Racers (Porsche 911 & Nissan GT-R R35) + 1 Translucent Ghost Car!
  const rivals: Array<{
    group: THREE.Group;
    wheels: THREE.Object3D[];
    sProgress: number; // 0..1 along closed spline
    baseSpeedMps: number;
    laneOffsetM: number;
    x: number;
    z: number;
    yaw: number;
    totalProgress: number;
  }> = [];

  const rivalDefs = [
    { url: "/models/Race/ferrari.glb", rotX: 0, rotY: Math.PI, speed: 41.8, lane: -3.2, startS: 0.008 },
    { url: "/models/Race/nissanskylinegtrr35.glb", rotX: 0, rotY: 0, speed: 39.4, lane: 3.2, startS: 0.012 },
    { url: "/models/Race/porsche.glb", rotX: 0, rotY: 0, speed: 36.8, lane: -3.2, startS: 0.015 },
  ];

  for (const rd of rivalDefs) {
    const g = new THREE.Group();
    const wheels: THREE.Object3D[] = [];
    const ph = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.1, 4.4),
      new THREE.MeshStandardMaterial({ color: 0xef4444, transparent: true, opacity: 0.5 })
    );
    ph.position.y = 0.6;
    g.add(ph);
    worldGroup.add(g);

    attachRealGlbVehicle(g, [ph], rd.url, rd.rotY, 4.55, wheels, undefined, rd.rotX);

    rivals.push({
      group: g,
      wheels,
      sProgress: rd.startS,
      baseSpeedMps: rd.speed,
      laneOffsetM: rd.lane,
      x: -104,
      z: 0,
      yaw: 0,
      totalProgress: rd.startS,
    });
  }

  // Ghost Car (Translucent Glowing Cyan Porsche / R35)
  const ghostGroup = new THREE.Group();
  const ghostWheels: THREE.Object3D[] = [];
  const ghostPh = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.1, 4.4),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.42,
    })
  );
  ghostPh.position.y = 0.6;
  ghostGroup.add(ghostPh);
  worldGroup.add(ghostGroup);
  attachRealGlbVehicle(
    ghostGroup,
    [ghostPh],
    "/models/Race/porsche.glb",
    0,
    4.5,
    ghostWheels,
    undefined,
    0,
    0x22d3ee
  );

  // Load saved Best Ghost Lap from localStorage or build smooth reference lap (~24s reference pace)
  let activeGhostSamples: GhostSample[] = [];
  try {
    const saved = localStorage.getItem(GHOST_STORAGE_KEY);
    if (saved) activeGhostSamples = JSON.parse(saved) as GhostSample[];
  } catch {
    activeGhostSamples = [];
  }
  if (activeGhostSamples.length < 10) {
    // Reference Ghost around track at ~34 m/s so player ALWAYS has a Ghost opponent from Lap 1!
    const totalRefSec = 24.0;
    for (let t = 0; t <= totalRefSec; t += 0.2) {
      const s = (t / totalRefSec) % 1;
      const p = curve.getPointAt(s);
      const tang = curve.getTangentAt(s);
      activeGhostSamples.push({ t, x: p.x, z: p.z, yaw: Math.atan2(tang.x, tang.z) });
    }
  }

  // Race State
  const TOTAL_LAPS = 3;
  let countdown = 3.4;
  let lastBeepSec = 4;
  let lap = 1;
  let lapTimeSec = 0;
  let bestLapSec: number | null = null;
  let checkpointStage = 0; // Must hit 3 sector checkpoints per lap to count finish line crossing!
  let finishedRace = false;
  let currentLapRecord: GhostSample[] = [];
  let recordSampleTimer = 0;
  let ghostPos = { x: spawnPose.x, z: spawnPose.z + 3, yaw: 0 };

  const sectorTargets = [
    curve.getPointAt(0.25),
    curve.getPointAt(0.55),
    curve.getPointAt(0.82),
  ];

  // Glowing Checkpoint Ring on track showing next sector/finish!
  const cpRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.2, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    })
  );
  cpRing.rotation.x = -Math.PI / 2;
  cpRing.position.set(sectorTargets[0].x, 0.05, sectorTargets[0].z);
  worldGroup.add(cpRing);

  const trackLenApprox = curve.getLength();

  // Compute nearest track normalized progress s ∈ [0..1) for player position ranking
  const getNearestTrackS = (x: number, z: number) => {
    let bestI = 0;
    let bestD = Infinity;
    for (let i = 0; i < SAMPLES; i++) {
      const dx = trackSamples[i].x - x;
      const dz = trackSamples[i].z - z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        bestI = i;
      }
    }
    return bestI / SAMPLES;
  };

  return {
    spawnPose,
    obstacles,
    update: ({ dt, carX, carZ, carYaw, finishedExam, pushToast, onFinishRace }) => {
      let lockMovement = false;

      if (countdown > 0) {
        lockMovement = true;
        countdown = Math.max(0, countdown - dt);
        const ceilSec = Math.ceil(countdown);
        if (ceilSec < lastBeepSec && ceilSec >= 0) {
          lastBeepSec = ceilSec;
          driveAudio.playCountdownBeep(ceilSec === 0);
        }
        startLightMats.forEach((m, idx) => {
          m.emissive.setHex(ceilSec === 0 ? 0x10b981 : 0xef4444);
          m.emissiveIntensity = ceilSec === 0 || idx <= 3 - ceilSec ? 3.8 : 0.2;
        });
      } else {
        startLightMats.forEach((m) => {
          m.emissive.setHex(0x10b981);
          m.emissiveIntensity = 1.6;
        });
      }

      if (!lockMovement && !finishedRace && !finishedExam) {
        lapTimeSec += dt;
        recordSampleTimer += dt;
        if (recordSampleTimer >= 0.15) {
          recordSampleTimer = 0;
          currentLapRecord.push({ t: lapTimeSec, x: carX, z: carZ, yaw: carYaw });
        }

        // Check sectors (1/4 -> 2/4 -> 3/4 -> Finish line at x < -92, z ∈ [4..12])
        if (checkpointStage < 3) {
          const tPt = sectorTargets[checkpointStage];
          cpRing.position.set(tPt.x, 0.05, tPt.z);
          (cpRing.material as THREE.MeshBasicMaterial).color.setHex(0x22d3ee);
          if (Math.hypot(carX - tPt.x, carZ - tPt.z) < 13.5) {
            checkpointStage += 1;
            driveAudio.playCoinChime();
          }
        } else {
          cpRing.position.set(-104, 0.05, 6);
          (cpRing.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
          if (Math.abs(carX + 104) < 12 && carZ > 4 && carZ < 14) {
            if (bestLapSec === null || lapTimeSec < bestLapSec) {
              bestLapSec = Math.round(lapTimeSec * 10) / 10;
              if (currentLapRecord.length >= 12) {
                activeGhostSamples = [...currentLapRecord];
                try {
                  localStorage.setItem(GHOST_STORAGE_KEY, JSON.stringify(activeGhostSamples));
                } catch {}
              }
            }
            if (lap >= TOTAL_LAPS) {
              finishedRace = true;
            } else {
              pushToast(
                `🏁 ${lap}-davra yakunlandi (${lapTimeSec.toFixed(1)}s)! Davom eting!`,
                "ok"
              );
              lap += 1;
              lapTimeSec = 0;
              checkpointStage = 0;
              currentLapRecord = [];
            }
          }
        }
      }

      // Advance AI Rivals smoothly along the closed spline loop
      for (const rv of rivals) {
        if (!lockMovement) {
          const ds = (rv.baseSpeedMps * dt) / trackLenApprox;
          rv.sProgress = (rv.sProgress + ds) % 1;
          rv.totalProgress += ds;
          for (const w of rv.wheels) w.rotation.x += rv.baseSpeedMps * dt * 2.8;
        }
        const pt = curve.getPointAt(rv.sProgress);
        const tang = curve.getTangentAt(rv.sProgress);
        const right = new THREE.Vector3(-tang.z, 0, tang.x);
        const worldPos = pt.clone().addScaledVector(right, rv.laneOffsetM);
        rv.x = worldPos.x;
        rv.z = worldPos.z;
        rv.yaw = Math.atan2(tang.x, tang.z);
        rv.group.position.set(rv.x, 0, rv.z);
        rv.group.rotation.y = rv.yaw;
      }

      // Update Ghost Car position interpolating `activeGhostSamples` by `lapTimeSec`
      if (activeGhostSamples.length >= 2) {
        const totalG = activeGhostSamples[activeGhostSamples.length - 1].t;
        const tMod = lockMovement ? 0 : lapTimeSec % Math.max(1, totalG);
        let idx = 0;
        while (idx < activeGhostSamples.length - 2 && activeGhostSamples[idx + 1].t < tMod) {
          idx++;
        }
        const a = activeGhostSamples[idx];
        const b = activeGhostSamples[idx + 1];
        const alpha = b.t > a.t ? (tMod - a.t) / (b.t - a.t) : 0;
        ghostPos.x = THREE.MathUtils.lerp(a.x, b.x, alpha);
        ghostPos.z = THREE.MathUtils.lerp(a.z, b.z, alpha);
        let dYaw = b.yaw - a.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        ghostPos.yaw = a.yaw + dYaw * alpha;
        ghostGroup.position.set(ghostPos.x, 0, ghostPos.z);
        ghostGroup.rotation.y = ghostPos.yaw;
        for (const w of ghostWheels) {
          w.rotation.x += (lockMovement ? 0 : 34 * dt * 2.8);
        }
      }

      // Rank Player Position among Rivals using laps + sector progress
      const sNow = getNearestTrackS(carX, carZ);
      const playerSectorProgress = (lap - 1) + (checkpointStage === 0 && sNow > 0.85 ? 0 : sNow);
      let rank = 1;
      for (const rv of rivals) {
        if (rv.totalProgress > playerSectorProgress) rank++;
      }

      if (finishedRace) {
        onFinishRace(rank, bestLapSec);
      }

      const trafficMini: TrafficMiniPose[] = [
        ...rivals.map((r) => ({ x: r.x, z: r.z, heading: r.yaw, kind: "racer" as const })),
        { x: ghostPos.x, z: ghostPos.z, heading: ghostPos.yaw, kind: "ghost" as const },
      ];

      return {
        hud: {
          countdownSec: Math.ceil(countdown),
          lap,
          totalLaps: TOTAL_LAPS,
          position: rank,
          totalRacers: rivals.length + 1,
          lapTimeSec: Math.round(lapTimeSec * 10) / 10,
          bestLapSec,
          finishedRace,
          ghostActive: activeGhostSamples.length >= 2,
        },
        trafficMini,
        lockMovement,
      };
    },
  };
}
