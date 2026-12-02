import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type { ObstacleBox } from "./carPhysics";

const worldDracoLoader = new DRACOLoader();
worldDracoLoader.setDecoderPath("/draco/");

const worldGlbLoader = new GLTFLoader();
worldGlbLoader.setDRACOLoader(worldDracoLoader);
const worldGlbCache = new Map<string, Promise<THREE.Group | null>>();

export function loadCachedWorldGlb(url: string): Promise<THREE.Group | null> {
  const existing = worldGlbCache.get(url);
  if (existing) return existing;
  const promise = new Promise<THREE.Group | null>((resolve) => {
    worldGlbLoader.load(
      url,
      (gltf) => {
        gltf.scene.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.isMesh) {
            m.castShadow = true;
            m.receiveShadow = true;
          }
        });
        resolve(gltf.scene);
      },
      undefined,
      () => resolve(null)
    );
  });
  worldGlbCache.set(url, promise);
  return promise;
}

/**
 * Normalizes a GLB vehicle so it faces +Z forward, rests at y=0, centers x/z,
 * scales to `targetLength`, and isolates up to 4 leaf wheel pivots at their true centers.
 */
export function attachRealGlbVehicle(
  hostGroup: THREE.Group,
  placeholderChildren: THREE.Object3D[],
  url: string,
  modelRotY: number,
  targetLength: number,
  wheelsOut: THREE.Object3D[],
  onAfterMount?: (mounted: THREE.Group) => void,
  modelRotX = 0,
  translucentGhostHex?: number
) {
  void loadCachedWorldGlb(url).then((template) => {
    if (!template) return;
    const model = SkeletonUtils.clone(template);
    model.rotation.order = "YXZ";
    model.rotation.x = modelRotX;
    model.rotation.y = modelRotY;
    model.updateMatrixWorld(true);

    let hasSkinned = false;
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) hasSkinned = true;
    });

    if (translucentGhostHex !== undefined) {
      const ghostMat = new THREE.MeshStandardMaterial({
        color: translucentGhostHex,
        emissive: translucentGhostHex,
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      });
      model.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.castShadow = false;
          m.material = ghostMat;
        }
      });
    }

    const rawBox = new THREE.Box3().setFromObject(model);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const scaleFactor = targetLength / Math.max(0.001, rawSize.z);
    model.scale.multiplyScalar(scaleFactor);
    model.updateMatrixWorld(true);

    const fittedBox = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    fittedBox.getCenter(center);
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= fittedBox.min.y;

    const mounted = new THREE.Group();
    mounted.add(model);

    if (hasSkinned) {
      ["FL_03", "FR_04", "RL_01", "RR_02"].forEach((bn) => {
        const bone = model.getObjectByName(bn);
        if (bone) {
          bone.rotation.order = "ZXY";
          wheelsOut.push(bone);
        }
      });
    }

    mounted.updateMatrixWorld(true);

    // Discover non-skinned leaf wheel meshes (including material names like R35 wheels)
    const wheelMeshes: THREE.Mesh[] = [];
    if (!hasSkinned) {
      mounted.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh) return;
        const matNames = Array.isArray(m.material)
          ? m.material.map((x) => x.name).join(" ")
          : m.material?.name || "";
        const sig = `${m.name} ${m.parent?.name || ""} ${matNames}`.toLowerCase();
        if (/steer|body|glass|light|lamp|hood|trunk|bumper|interior|mirror/.test(sig)) return;
        if (/wheel|tire|tyre|rim|brake|caliper/.test(sig)) {
          const box = new THREE.Box3().setFromObject(m);
          const sz = new THREE.Vector3();
          box.getSize(sz);
          if (sz.x < 0.72 && sz.y < 1.15 && sz.z < 1.15) {
            wheelMeshes.push(m);
          }
        }
      });
    }

    if (wheelMeshes.length > 0) {
      // Group nearby parts per wheel quadrant so tires/rims spin cleanly together
      const quadBuckets = new Map<string, THREE.Mesh[]>();
      for (const wm of wheelMeshes) {
        const box = new THREE.Box3().setFromObject(wm);
        const wc = new THREE.Vector3();
        box.getCenter(wc);
        mounted.worldToLocal(wc);
        const q = `${wc.x >= 0 ? "L" : "R"}${wc.z >= 0 ? "F" : "B"}`;
        const arr = quadBuckets.get(q) || [];
        arr.push(wm);
        quadBuckets.set(q, arr);
      }

      wheelsOut.length = 0;
      for (const arr of quadBuckets.values()) {
        const grpBox = new THREE.Box3();
        for (const wm of arr) grpBox.expandByObject(wm);
        const pivPos = new THREE.Vector3();
        grpBox.getCenter(pivPos);
        mounted.worldToLocal(pivPos);

        const piv = new THREE.Group();
        piv.position.copy(pivPos);
        mounted.add(piv);
        mounted.updateMatrixWorld(true);
        for (const wm of arr) piv.attach(wm);
        wheelsOut.push(piv);
      }
    }

    for (const old of placeholderChildren) {
      hostGroup.remove(old);
    }
    hostGroup.add(mounted);
    onAfterMount?.(mounted);
  });
}

export function createRealisticTrafficGlbCar(variant: 0 | 1): {
  group: THREE.Group;
  wheels: THREE.Object3D[];
} {
  const g = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  // Lightweight temporary placeholder replaced as soon as GLB loads cleanly from cache
  const placeholder = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.72, 4.1),
    new THREE.MeshStandardMaterial({
      color: variant === 0 ? 0xfacc15 : 0x0ea5e9,
      roughness: 0.4,
      transparent: true,
      opacity: 0.55,
    })
  );
  placeholder.position.y = 0.6;
  g.add(placeholder);

  attachRealGlbVehicle(
    g,
    [placeholder],
    variant === 0 ? "/models/world/traffic1.glb" : "/models/world/traffic2.glb",
    variant === 0 ? Math.PI : -Math.PI / 2,
    variant === 0 ? 4.45 : 4.65,
    wheels
  );

  return { group: g, wheels };
}

export interface RailwayCrossingRig {
  group: THREE.Group;
  x: number;
  z: number;
  armLeft: THREE.Group;
  armRight: THREE.Group;
  lampA: THREE.MeshStandardMaterial;
  lampB: THREE.MeshStandardMaterial;
  train: THREE.Group;
}

export function createRailwayCrossingRig(x: number, z: number): RailwayCrossingRig {
  const group = new THREE.Group();
  const trackLen = 150;

  const ballast = new THREE.Mesh(
    new THREE.BoxGeometry(trackLen, 0.08, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.96 })
  );
  ballast.position.set(0, 0.04, 0);
  ballast.receiveShadow = true;
  group.add(ballast);

  const railMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.25,
  });
  [-0.78, 0.78].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(trackLen, 0.09, 0.11), railMat);
    rail.position.set(0, 0.11, rz);
    group.add(rail);
  });

  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.92 });
  for (let sx = -72; sx <= 72; sx += 1.8) {
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 2.25), sleeperMat);
    sleeper.position.set(sx, 0.075, 0);
    group.add(sleeper);
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.35 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const lampA = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.15,
  });
  const lampB = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.15,
  });

  const buildBarrierSide = (px: number, pz: number, dirSign: number) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 12), poleMat);
    post.position.set(px, 1.5, pz);
    post.castShadow = true;

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.45, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    head.position.set(px, 2.75, pz);

    const la = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 12), lampA);
    la.rotation.x = Math.PI / 2;
    la.position.set(px - 0.22, 2.75, pz);

    const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 12), lampB);
    lb.rotation.x = Math.PI / 2;
    lb.position.set(px + 0.22, 2.75, pz);

    const pivot = new THREE.Group();
    pivot.position.set(px, 1.15, pz);

    for (let s = 0; s < 6; s++) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.14, 0.12),
        s % 2 === 0 ? armMat : stripeMat
      );
      seg.position.set(dirSign * (0.65 + s * 1.15), 0, 0);
      seg.castShadow = true;
      pivot.add(seg);
    }

    pivot.rotation.z = dirSign * 1.38;
    group.add(post, head, la, lb, pivot);
    return pivot;
  };

  const armLeft = buildBarrierSide(7.2, -2.5, -1);
  const armRight = buildBarrierSide(-7.2, 2.5, 1);

  const train = new THREE.Group();
  const locoBody = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 3.1, 2.55),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.45 })
  );
  locoBody.position.set(0, 1.85, 0);
  locoBody.castShadow = true;

  const locoStripe = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.38, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 })
  );
  locoStripe.position.set(0, 1.35, 0);

  const locoHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.45, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 2.2 })
  );
  locoHead.position.set(5.78, 1.6, 0);

  const wagonMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.25 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 });
  train.add(locoBody, locoStripe, locoHead);

  [-13.5, -26.5].forEach((wx) => {
    const wagon = new THREE.Mesh(new THREE.BoxGeometry(12.0, 2.95, 2.52), wagonMat);
    wagon.position.set(wx, 1.8, 0);
    wagon.castShadow = true;
    const wStripe = new THREE.Mesh(
      new THREE.BoxGeometry(12.05, 0.32, 2.56),
      new THREE.MeshStandardMaterial({ color: 0x2563eb })
    );
    wStripe.position.set(wx, 1.28, 0);
    const wGlass = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.72, 2.55), winMat);
    wGlass.position.set(wx, 2.25, 0);
    train.add(wagon, wStripe, wGlass);
  });

  train.position.set(-110, 0.12, 0);
  group.add(train);

  group.position.set(x, 0, z);
  return { group, x, z, armLeft, armRight, lampA, lampB, train };
}

export function createSpeedBumpMesh(width = 13): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.12, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 })
  );
  base.position.y = 0.055;
  base.receiveShadow = true;
  g.add(base);

  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.12,
    roughness: 0.7,
  });
  for (let bx = -width * 0.44; bx <= width * 0.44; bx += 1.35) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 1.14), yellowMat);
    stripe.position.set(bx, 0.06, 0);
    g.add(stripe);
  }
  return g;
}

export function createFuelOrEvStation(
  x: number,
  z: number,
  kind: "azs" | "ev",
  rotY = 0
): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 9.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.028;
  pad.receiveShadow = true;

  const bayRing = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 7.6),
    new THREE.MeshStandardMaterial({
      color: kind === "azs" ? 0x065f46 : 0x0e7490,
      roughness: 0.8,
    })
  );
  bayRing.rotation.x = -Math.PI / 2;
  bayRing.position.set(2.4, 0.032, 0);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.35 });
  [
    [-3.6, -3.2],
    [-3.6, 3.2],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 0.45), pillarMat);
    p.position.set(px, 2.3, pz);
    p.castShadow = true;
    g.add(p);
  });

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.55, 8.8),
    new THREE.MeshStandardMaterial({
      color: kind === "azs" ? 0x16a34a : 0x0284c7,
      roughness: 0.35,
      metalness: 0.3,
    })
  );
  roof.position.set(0, 4.7, 0);
  roof.castShadow = true;

  const signC = document.createElement("canvas");
  signC.width = 512;
  signC.height = 128;
  const ctx = signC.getContext("2d")!;
  ctx.fillStyle = kind === "azs" ? "#064e3b" : "#082f49";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = kind === "azs" ? "#fde047" : "#22d3ee";
  ctx.font = "900 50px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(kind === "azs" ? "AZS 92 / 95 ⚡" : "BYD EV 120kW ⚡", 256, 66);
  const sTex = new THREE.CanvasTexture(signC);
  sTex.colorSpace = THREE.SRGBColorSpace;
  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 0.9),
    new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide })
  );
  signPlane.position.set(4.32, 4.7, 0);
  signPlane.rotation.y = Math.PI / 2;

  [-1.8, 1.8].forEach((pz) => {
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 1.75, 0.75),
      new THREE.MeshStandardMaterial({
        color: kind === "azs" ? 0xfacc15 : 0x22d3ee,
        emissive: kind === "azs" ? 0x713f12 : 0x0e7490,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      })
    );
    pump.position.set(-1.5, 0.9, pz);
    pump.castShadow = true;
    g.add(pump);
  });

  g.add(pad, bayRing, roof, signPlane);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

export interface AzsGasStationPlaza {
  group: THREE.Group;
  fuelBayX: number;
  fuelBayZ: number;
  storeDoorX: number;
  storeDoorZ: number;
  obstacles: ObstacleBox[];
  update: (params: {
    dt: number;
    timeSec: number;
    carX: number;
    carZ: number;
    carYaw: number;
    carSpeedKmh: number;
    walkerX: number;
    walkerZ: number;
    isOnFoot: boolean;
    fuelPct: number;
    addFuel: (deltaPct: number) => void;
    pushToast: (msg: string, tone: "ok" | "warn" | "bad") => void;
    onFullChime: () => void;
  }) => boolean;
}

function buildAzsAttendantCharacter(): {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  handNozzleAnchor: THREE.Object3D;
} {
  const root = new THREE.Group();
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.25,
    roughness: 0.55,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.26), vestMat);
  torso.position.y = 1.15;
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), skinMat);
  head.position.y = 1.6;
  head.castShadow = true;

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.09, 14), capMat);
  cap.position.y = 1.69;

  const makeLimb = (w: number, h: number, d: number, mat: THREE.Material, yOff: number) => {
    const piv = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.y = yOff;
    m.castShadow = true;
    piv.add(m);
    return piv;
  };

  const leftLeg = makeLimb(0.16, 0.76, 0.18, pantsMat, -0.38);
  leftLeg.position.set(0.12, 0.84, 0);
  const rightLeg = makeLimb(0.16, 0.76, 0.18, pantsMat, -0.38);
  rightLeg.position.set(-0.12, 0.84, 0);

  const leftArm = makeLimb(0.13, 0.54, 0.14, vestMat, -0.27);
  leftArm.position.set(0.31, 1.38, 0);
  const rightArm = makeLimb(0.13, 0.54, 0.14, vestMat, -0.27);
  rightArm.position.set(-0.31, 1.38, 0);

  const handNozzleAnchor = new THREE.Object3D();
  handNozzleAnchor.position.set(0, -0.52, 0.14);
  rightArm.add(handNozzleAnchor);

  root.add(torso, head, cap, leftLeg, rightLeg, leftArm, rightArm);
  return { root, leftLeg, rightLeg, leftArm, rightArm, handNozzleAnchor };
}

/**
 * Places the real walk-in Gas Station GLB (`gas-station.glb`) at (originX, originZ)
 * with swinging entrance doors (so user on foot can walk INSIDE the convenience store)
 * and an animated 3D AZS Operator who takes the pump nozzle, inserts it into the
 * parked car's fuel tank, fills fuel to 100%, puts the nozzle back, and returns!
 */
export function createAzsGasStationPlaza(originX: number, originZ: number): AzsGasStationPlaza {
  const S = 0.72;
  const group = new THREE.Group();
  group.position.set(originX, 0, originZ);

  // Asphalt forecourt pad + marked green fueling bay under Canopy Lane 1
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.86 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(2.2, 0.02, 0);
  pad.receiveShadow = true;

  // Lane 1 stop zone right alongside Fuel Island #1 (local X ~ 3.25)
  const fuelBayLocalX = 3.25;
  const fuelBayLocalZ = -2.2;
  const bayGuide = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 6.2),
    new THREE.MeshStandardMaterial({
      color: 0x059669,
      emissive: 0x047857,
      emissiveIntensity: 0.22,
      roughness: 0.75,
    })
  );
  bayGuide.rotation.x = -Math.PI / 2;
  bayGuide.position.set(fuelBayLocalX, 0.026, fuelBayLocalZ);
  group.add(pad, bayGuide);

  // Swinging Door Pivots populated asynchronously once gas-station.glb finishes loading
  let leftDoorPivot: THREE.Group | null = null;
  let rightDoorPivot: THREE.Group | null = null;

  void loadCachedWorldGlb("/models/world/gas-station.glb").then((template) => {
    if (!template) return;
    const station = template.clone(true);
    station.scale.setScalar(S);
    station.updateMatrixWorld(true);

    const b = new THREE.Box3().setFromObject(station);
    station.position.y = -b.min.y;
    group.add(station);
    group.updateMatrixWorld(true);

    // Detach Door & Door2 onto hinged pivots at z = -1.52*S and +2.46*S (openable walk-in store!)
    const door1 = station.getObjectByName("Door");
    const door2 = station.getObjectByName("Door2");
    if (door1) {
      const box = new THREE.Box3().setFromObject(door1);
      const hingeWorld = new THREE.Vector3(
        (box.min.x + box.max.x) * 0.5,
        box.min.y,
        box.min.z
      );
      group.worldToLocal(hingeWorld);
      leftDoorPivot = new THREE.Group();
      leftDoorPivot.position.copy(hingeWorld);
      group.add(leftDoorPivot);
      leftDoorPivot.updateMatrixWorld(true);
      leftDoorPivot.attach(door1);
    }
    if (door2) {
      const box = new THREE.Box3().setFromObject(door2);
      const hingeWorld = new THREE.Vector3(
        (box.min.x + box.max.x) * 0.5,
        box.min.y,
        box.max.z
      );
      group.worldToLocal(hingeWorld);
      rightDoorPivot = new THREE.Group();
      rightDoorPivot.position.copy(hingeWorld);
      group.add(rightDoorPivot);
      rightDoorPivot.updateMatrixWorld(true);
      rightDoorPivot.attach(door2);
    }
  });

  // Pump holster anchor (west face of Fuel Island #1: local X=7.0*S=5.04, Z=-3.5*S=-2.52)
  const pumpHolsterPos = new THREE.Vector3(4.95, 1.15, -2.55);

  // Fuel Nozzle 3D prop + Dynamic Black Hose connecting Pump -> Nozzle
  const nozzle = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.19, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
  );
  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
  );
  spout.rotation.x = Math.PI / 2;
  spout.position.set(0, 0.04, 0.19);
  nozzle.add(handle, spout);
  nozzle.position.copy(pumpHolsterPos);
  group.add(nozzle);

  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
  let hoseMesh: THREE.Mesh | null = null;
  const updateHose = (endLocal: THREE.Vector3) => {
    const start = new THREE.Vector3(pumpHolsterPos.x, 1.72, pumpHolsterPos.z);
    const mid = start.clone().lerp(endLocal, 0.5);
    mid.y = Math.max(0.28, Math.min(start.y, endLocal.y) - 0.55);
    const curve = new THREE.CatmullRomCurve3([start, mid, endLocal]);
    const nextGeo = new THREE.TubeGeometry(curve, 12, 0.024, 6, false);
    if (!hoseMesh) {
      hoseMesh = new THREE.Mesh(nextGeo, hoseMat);
      hoseMesh.castShadow = true;
      group.add(hoseMesh);
    } else {
      hoseMesh.geometry.dispose();
      hoseMesh.geometry = nextGeo;
    }
  };
  updateHose(pumpHolsterPos);

  // Uniformed AZS Operator waiting inside the convenience store by the counter
  const attendant = buildAzsAttendantCharacter();
  const homeLocal = new THREE.Vector3(-1.55, 0, 0.3);
  const pumpStandLocal = new THREE.Vector3(4.35, 0, -2.55);
  attendant.root.position.copy(homeLocal);
  attendant.root.rotation.y = Math.PI / 2;
  group.add(attendant.root);

  // Walk-In Store Wall Colliders & Fuel Pump Islands (open doorway at Z ∈ [-1.25 .. +1.85]!)
  const obstacles: ObstacleBox[] = [
    // Store West Back Wall
    { minX: originX - 8.65, maxX: originX - 8.15, minZ: originZ - 6.0, maxZ: originZ + 6.5, label: "AZS Do‘koni devori" },
    // Store North & South Side Walls
    { minX: originX - 8.65, maxX: originX + 0.15, minZ: originZ + 6.05, maxZ: originZ + 6.5, label: "AZS Do‘koni devori" },
    { minX: originX - 8.65, maxX: originX + 0.15, minZ: originZ - 6.0, maxZ: originZ - 5.55, label: "AZS Do‘koni devori" },
    // Store Front Wall segments leaving Doorway open between Z -1.25 .. +1.85!
    { minX: originX - 0.35, maxX: originX + 0.15, minZ: originZ - 6.0, maxZ: originZ - 1.25, label: "AZS Do‘koni oynasi" },
    { minX: originX - 0.35, maxX: originX + 0.15, minZ: originZ + 1.85, maxZ: originZ + 6.5, label: "AZS Do‘koni oynasi" },
    // Store Checkout Counter
    { minX: originX - 8.1, maxX: originX - 3.6, minZ: originZ - 4.3, maxZ: originZ - 2.6, label: "AZS Kassa" },
    // Two Fuel Pump Islands under Canopy
    { minX: originX + 4.95, maxX: originX + 6.25, minZ: originZ - 3.4, maxZ: originZ - 1.85, label: "Benzin kalonkasi #1" },
    { minX: originX + 4.95, maxX: originX + 6.25, minZ: originZ + 2.25, maxZ: originZ + 3.75, label: "Benzin kalonkasi #2" },
  ];

  type AttendantState = "idle" | "walkToPump" | "walkToCar" | "fueling" | "returnNozzle" | "walkHome";
  let state: AttendantState = "idle";
  let doorOpenAlpha = 0;
  let walkPhase = 0;
  let nozzleInHand = false;
  let hoseSyncTimer = 0;

  const moveAttendantToward = (targetLocalX: number, targetLocalZ: number, speed: number, dt: number) => {
    const dx = targetLocalX - attendant.root.position.x;
    const dz = targetLocalZ - attendant.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.16) return true;
    const step = Math.min(dist, speed * dt);
    attendant.root.position.x += (dx / dist) * step;
    attendant.root.position.z += (dz / dist) * step;
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - attendant.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    attendant.root.rotation.y += diff * Math.min(1, dt * 8);
    walkPhase += step * 5.2;
    const swing = Math.sin(walkPhase) * 0.58;
    attendant.leftLeg.rotation.x = swing;
    attendant.rightLeg.rotation.x = -swing;
    attendant.leftArm.rotation.x = -swing * 0.65;
    attendant.rightArm.rotation.x = nozzleInHand ? -0.95 : swing * 0.65;
    return false;
  };

  return {
    group,
    fuelBayX: originX + fuelBayLocalX,
    fuelBayZ: originZ + fuelBayLocalZ,
    storeDoorX: originX - 0.15,
    storeDoorZ: originZ + 0.3,
    obstacles,
    update: ({
      dt,
      carX,
      carZ,
      carYaw,
      carSpeedKmh,
      walkerX,
      walkerZ,
      isOnFoot,
      fuelPct,
      addFuel,
      pushToast,
      onFullChime,
    }) => {
      const doorWorldX = originX - 0.15;
      const doorWorldZ = originZ + 0.3;
      const attendantWorldX = originX + attendant.root.position.x;
      const attendantWorldZ = originZ + attendant.root.position.z;

      const someoneNearDoor =
        (isOnFoot && Math.hypot(walkerX - doorWorldX, walkerZ - doorWorldZ) < 4.2) ||
        Math.hypot(attendantWorldX - doorWorldX, attendantWorldZ - doorWorldZ) < 2.8;

      doorOpenAlpha += ((someoneNearDoor ? 1 : 0) - doorOpenAlpha) * Math.min(1, dt * 6);
      if (leftDoorPivot) leftDoorPivot.rotation.y = -1.35 * doorOpenAlpha;
      if (rightDoorPivot) rightDoorPivot.rotation.y = 1.35 * doorOpenAlpha;

      const bayWorldX = originX + fuelBayLocalX;
      const bayWorldZ = originZ + fuelBayLocalZ;
      const inFuelZone = Math.hypot(carX - bayWorldX, carZ - bayWorldZ) < 5.2;

      if (state === "idle") {
        attendant.leftLeg.rotation.x *= 0.85;
        attendant.rightLeg.rotation.x *= 0.85;
        attendant.leftArm.rotation.x *= 0.85;
        attendant.rightArm.rotation.x *= 0.85;
        if (inFuelZone && carSpeedKmh < 3.5 && fuelPct < 99.5) {
          state = "walkToPump";
          pushToast("⛽ AZS Xodimi kelmoqda — iltimos kuting...", "ok");
        }
      } else if (state === "walkToPump") {
        if (!inFuelZone && carSpeedKmh > 8) {
          state = "walkHome";
          return false;
        }
        const arrived = moveAttendantToward(pumpStandLocal.x, pumpStandLocal.z, 2.75, dt);
        if (arrived) {
          nozzleInHand = true;
          state = "walkToCar";
          pushToast("⛽ AZS Xodimi pistoletni oldi...", "ok");
        }
      } else if (state === "walkToCar") {
        if (!inFuelZone && carSpeedKmh > 8) {
          state = "returnNozzle";
          return false;
        }
        // Walk beside right-rear flank of parked car (fuel filler cap area)
        const flankWorldX = carX - Math.cos(carYaw) * 1.15 - Math.sin(carYaw) * 0.8;
        const flankWorldZ = carZ + Math.sin(carYaw) * 1.15 - Math.cos(carYaw) * 0.8;
        const arrived = moveAttendantToward(flankWorldX - originX, flankWorldZ - originZ, 2.5, dt);
        if (arrived) {
          state = "fueling";
          pushToast("⛽ Bak to‘ldirilmoqda — pistolet ulandi!", "ok");
        }
      } else if (state === "fueling") {
        if (!inFuelZone || carSpeedKmh > 5.5) {
          state = "returnNozzle";
          pushToast("⚠️ Zapravka to‘xtatildi — mashina joyidan qo‘zg‘aldi.", "warn");
          return false;
        }
        // Face the car flank while holding nozzle inserted
        const lookDx = (carX - originX) - attendant.root.position.x;
        const lookDz = (carZ - originZ) - attendant.root.position.z;
        attendant.root.rotation.y = Math.atan2(lookDx, lookDz);
        attendant.leftLeg.rotation.x *= 0.85;
        attendant.rightLeg.rotation.x *= 0.85;
        attendant.rightArm.rotation.x = -1.32;

        addFuel(dt * 16.5);
        if (fuelPct + dt * 16.5 >= 99.8) {
          onFullChime();
          pushToast("✅ Bak 100% to‘ldi! Xodim pistoletni qo‘ymoqda — Oq yo‘l!", "ok");
          state = "returnNozzle";
        }
      } else if (state === "returnNozzle") {
        const arrived = moveAttendantToward(pumpStandLocal.x, pumpStandLocal.z, 2.75, dt);
        if (arrived) {
          nozzleInHand = false;
          nozzle.position.copy(pumpHolsterPos);
          nozzle.rotation.set(0, 0, 0);
          updateHose(pumpHolsterPos);
          state = "walkHome";
        }
      } else if (state === "walkHome") {
        const arrived = moveAttendantToward(homeLocal.x, homeLocal.z, 2.5, dt);
        if (arrived) {
          attendant.root.rotation.y = Math.PI / 2;
          state = "idle";
        }
      }

      if (nozzleInHand) {
        group.updateMatrixWorld(true);
        const handWorld = new THREE.Vector3();
        attendant.handNozzleAnchor.getWorldPosition(handWorld);
        const handLocal = group.worldToLocal(handWorld);
        nozzle.position.copy(handLocal);
        nozzle.rotation.set(0, attendant.root.rotation.y, 0);
        hoseSyncTimer += dt;
        if (hoseSyncTimer >= 0.04) {
          hoseSyncTimer = 0;
          updateHose(handLocal);
        }
      }

      return state === "fueling";
    },
  };
}

export function createAmbulance103Vehicle(): {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  beaconRed: THREE.MeshStandardMaterial;
  beaconBlue: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const beaconRed = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 2.6,
  });
  const beaconBlue = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x3b82f6,
    emissiveIntensity: 2.6,
  });

  // Temporary translucent placeholder while ambulance.glb finishes loading
  const placeholder = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.3, 4.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.45 })
  );
  placeholder.position.y = 0.9;
  g.add(placeholder);

  // Subtle exterior roof emergency beacon pods matching ambulance van height (~2.15m)
  const podR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.22), beaconRed);
  podR.position.set(0.28, 2.26, 0.95);
  const podB = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.22), beaconBlue);
  podB.position.set(-0.28, 2.26, 0.95);
  g.add(podR, podB);

  attachRealGlbVehicle(
    g,
    [placeholder],
    "/models/world/ambulance.glb",
    -Math.PI / 2,
    4.95,
    wheels,
    (mounted) => {
      const lb = mounted.getObjectByName("Shvan92_Lightbar_Ambulance");
      if (lb) {
        lb.traverse((child) => {
          const m = child as THREE.Mesh;
          if (m.isMesh) {
            m.material = beaconRed;
          }
        });
      }
    }
  );

  return { group: g, wheels, beaconRed, beaconBlue };
}

export function createPineTreeCluster(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.4, 8), trunkMat);
  trunk.position.y = 1.2;
  trunk.castShadow = true;

  [
    [2.6, 3.2, 2.5],
    [2.0, 2.9, 4.1],
    [1.35, 2.5, 5.5],
  ].forEach(([r, h, y]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), leafMat);
    cone.position.y = y;
    cone.castShadow = true;
    g.add(cone);
  });
  g.add(trunk);
  g.scale.setScalar(scale);
  return g;
}
