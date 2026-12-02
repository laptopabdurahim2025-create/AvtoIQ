import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  extractFourCornerWheels,
  extractInteractiveCarPanels,
} from "./carPanelPartitioner";
import { createCockpitDriverRig } from "./cockpitDriverRig";
import { resolveModelAssetUrl } from "./propsLoader";
import type { BuiltinVehicleId, GearMode, SignalState, VehicleId, VehicleSpec } from "./types";
import { getVehicleSpec } from "./vehicleCatalog";

const sharedDracoLoader = new DRACOLoader();
sharedDracoLoader.setDecoderPath("/draco/");

export interface VehicleVisualUpdate {
  steerAngle: number;
  wheelSpin: number;
  pitchVel: number;
  rollAngle: number;
  braking: boolean;
  reversing: boolean;
  headlights: boolean;
  highBeam: boolean;
  wipersOn: boolean;
  signal: SignalState;
  gear?: GearMode;
  isCockpit?: boolean;
  nitroActive?: boolean;
  taxiMode?: boolean;
  driverDoorOpen: boolean;
  allDoorsOpen: boolean;
  trunkOpen: boolean;
  sirenOn: boolean;
  dt: number;
  timeSec: number;
}

export interface LoadedVehicleRig {
  vehicleId: VehicleId;
  root: THREE.Group;
  cockpitAnchor: THREE.Object3D;
  rearCameraAnchor: THREE.Object3D;
  hasAnimatedDoors: boolean;
  hasAnimatedTrunk: boolean;
  updateVisuals: (params: VehicleVisualUpdate) => void;
}

export interface LoadVehicleOptions {
  spec?: VehicleSpec;
  customPaintHex?: string | null;
  plateText?: string;
}

function makeLicensePlateMesh(plateText: string): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  // UZ blue flag accent bar on right/left
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(10, 10, 54, 108);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("UZ", 37, 66);

  ctx.fillStyle = "#0f172a";
  ctx.font = "900 58px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const clean = (plateText || "01 A 777 AA").toUpperCase().slice(0, 12);
  ctx.fillText(clean, 282, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.115),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
}

function createWipersRig(): {
  group: THREE.Group;
  leftBlade: THREE.Group;
  rightBlade: THREE.Group;
} {
  const group = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.5,
  });

  const makeArm = () => {
    const piv = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.018), bladeMat);
    arm.position.set(0.21, 0, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.012), bladeMat);
    blade.position.set(0.34, 0.025, 0);
    blade.rotation.z = 0.22;
    piv.add(arm, blade);
    return piv;
  };

  const leftBlade = makeArm();
  leftBlade.position.set(0.06, 0, 0);
  const rightBlade = makeArm();
  rightBlade.position.set(-0.42, 0, 0);
  group.add(leftBlade, rightBlade);
  return { group, leftBlade, rightBlade };
}

function cloneNodeEmissiveMaterials(
  node: THREE.Object3D | undefined,
  emissiveHex: number
): THREE.MeshStandardMaterial[] {
  const mats: THREE.MeshStandardMaterial[] = [];
  if (!node) return mats;
  node.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => {
          const cloned = m.clone() as THREE.MeshStandardMaterial;
          if ("emissive" in cloned) {
            cloned.emissive = new THREE.Color(emissiveHex);
            cloned.emissiveIntensity = 0;
            mats.push(cloned);
          }
          return cloned;
        });
      } else {
        const cloned = mesh.material.clone() as THREE.MeshStandardMaterial;
        if ("emissive" in cloned) {
          cloned.emissive = new THREE.Color(emissiveHex);
          cloned.emissiveIntensity = 0;
          mats.push(cloned);
        }
        mesh.material = cloned;
      }
    }
  });
  return mats;
}

function normalizeCarMaterials(
  root: THREE.Object3D,
  envIntensity = 0.65,
  customPaintHex?: string | null
) {
  const paintColor = customPaintHex ? new THREE.Color(customPaintHex) : null;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => {
      const std = m as THREE.MeshPhysicalMaterial;
      if (!std) return;
      std.side = THREE.DoubleSide;
      if ("envMapIntensity" in std) {
        std.envMapIntensity = envIntensity;
      }
      if ("transmission" in std && std.transmission > 0.05) {
        std.transmission = 0;
        std.transparent = true;
        std.opacity = 0.36;
        std.roughness = 0.08;
        std.metalness = 0.12;
        std.depthWrite = false;
      }
      if (paintColor && "color" in std) {
        const mn = (std.name || "").toLowerCase();
        const isPaint =
          mn.includes("paint") ||
          mn.includes("chassis") ||
          mn.includes("modelcp") ||
          mn === "body" ||
          mn === "body_color" ||
          mn.includes("carpaint") ||
          mn.includes("r35_paint") ||
          mn.includes("car_paint");
        if (isPaint && !mn.includes("brake") && !mn.includes("tire") && !mn.includes("tyre")) {
          std.color.copy(paintColor);
        }
      }
    });
  });
}

interface WheelPivots {
  flSteer: THREE.Group | null;
  flSpin: THREE.Group | null;
  frSteer: THREE.Group | null;
  frSpin: THREE.Group | null;
  rlSpin: THREE.Group | null;
  rrSpin: THREE.Group | null;
}

function createCenteredWheelPivot(
  parentSpace: THREE.Object3D,
  wheelNode: THREE.Object3D | undefined,
  isSteerable: boolean
): { steer: THREE.Group | null; spin: THREE.Group } | null {
  if (!wheelNode) return null;
  wheelNode.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(wheelNode);
  if (box.isEmpty()) return null;
  const worldCenter = new THREE.Vector3();
  box.getCenter(worldCenter);
  parentSpace.worldToLocal(worldCenter);

  const steerPivot = isSteerable ? new THREE.Group() : null;
  const spinPivot = new THREE.Group();

  if (steerPivot) {
    steerPivot.position.copy(worldCenter);
    parentSpace.add(steerPivot);
    steerPivot.add(spinPivot);
  } else {
    spinPivot.position.copy(worldCenter);
    parentSpace.add(spinPivot);
  }

  parentSpace.updateMatrixWorld(true);
  spinPivot.attach(wheelNode);
  return { steer: steerPivot, spin: spinPivot };
}

function createSideDoorPivot(
  parentSpace: THREE.Object3D,
  doorNode: THREE.Object3D | undefined,
  isLeftSide: boolean
): THREE.Group | null {
  if (!doorNode) return null;
  doorNode.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(doorNode);
  if (box.isEmpty()) return null;

  const hingeWorld = new THREE.Vector3(
    isLeftSide ? box.max.x - 0.04 : box.min.x + 0.04,
    (box.min.y + box.max.y) * 0.5,
    box.max.z - 0.05
  );
  parentSpace.worldToLocal(hingeWorld);

  const pivot = new THREE.Group();
  pivot.position.copy(hingeWorld);
  parentSpace.add(pivot);
  pivot.updateMatrixWorld(true);
  pivot.attach(doorNode);
  return pivot;
}

function createTopBottomLidPivot(
  parentSpace: THREE.Object3D,
  lidNode: THREE.Object3D | undefined,
  hingeEdge: "rear-top" | "hood-rear"
): THREE.Group | null {
  if (!lidNode) return null;
  lidNode.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(lidNode);
  if (box.isEmpty()) return null;

  const hingeWorld = new THREE.Vector3(
    (box.min.x + box.max.x) * 0.5,
    box.max.y - 0.03,
    hingeEdge === "rear-top" ? box.max.z - 0.04 : box.min.z + 0.05
  );
  parentSpace.worldToLocal(hingeWorld);

  const pivot = new THREE.Group();
  pivot.position.copy(hingeWorld);
  parentSpace.add(pivot);
  pivot.updateMatrixWorld(true);
  pivot.attach(lidNode);
  return pivot;
}

function buildFallbackCar(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.58, 3.8),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45, metalness: 0.25 })
  );
  body.position.y = 0.55;
  body.castShadow = true;
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.5, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 })
  );
  cab.position.set(0, 1.04, -0.1);
  g.add(body, cab);
  return g;
}

export function loadVehicleRig(
  vehicleId: VehicleId,
  options: LoadVehicleOptions = {}
): Promise<LoadedVehicleRig> {
  const spec = options.spec || getVehicleSpec(vehicleId);
  const loader = new GLTFLoader();
  loader.setDRACOLoader(sharedDracoLoader);

  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const cockpitAnchor = new THREE.Object3D();
  cockpitAnchor.position.set(0.33, 1.44, 0.08);
  bodyTiltGroup.add(cockpitAnchor);

  const rearCameraAnchor = new THREE.Object3D();
  rearCameraAnchor.position.set(0, 1.18, -2.25);
  bodyTiltGroup.add(rearCameraAnchor);

  const beamTarget = new THREE.Object3D();
  beamTarget.position.set(0, 0.12, 26);
  bodyTiltGroup.add(beamTarget);

  const spotLeft = new THREE.SpotLight(0xfef9c3, 0, 56, Math.PI / 5, 0.45, 1.1);
  spotLeft.position.set(0.62, 0.72, 1.85);
  spotLeft.target = beamTarget;

  const spotRight = new THREE.SpotLight(0xfef9c3, 0, 56, Math.PI / 5, 0.45, 1.1);
  spotRight.position.set(-0.62, 0.72, 1.85);
  spotRight.target = beamTarget;

  const brakeAura = new THREE.PointLight(0xef4444, 0, 5.5);
  brakeAura.position.set(0, 0.85, -2.25);
  const reverseAura = new THREE.PointLight(0xf8fafc, 0, 6.5);
  reverseAura.position.set(0, 0.75, -2.3);

  // Windshield Wiper Blades (visible smoothly from inside cockpit C in rain/snow!)
  const wipers = createWipersRig();
  wipers.group.position.set(0.18, 1.08, 0.65);
  wipers.group.rotation.x = -0.35;
  wipers.group.visible = false;

  bodyTiltGroup.add(spotLeft, spotRight, brakeAura, reverseAura, wipers.group);

  // First-person animated Cockpit Steering Wheel + Stalk + Shifter + Driver Hands
  const cockpitDriver = createCockpitDriverRig();
  cockpitDriver.root.visible = false;
  bodyTiltGroup.add(cockpitDriver.root);

  // 3D Taxi Roof Topper (shown dynamically when Taxi Mode is active)
  const taxiTopper = new THREE.Group();
  const taxiShell = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.18, 0.24),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    })
  );
  const taxiCanvas = document.createElement("canvas");
  taxiCanvas.width = 256;
  taxiCanvas.height = 96;
  const tctx = taxiCanvas.getContext("2d")!;
  tctx.fillStyle = "#facc15";
  tctx.fillRect(0, 0, 256, 96);
  tctx.fillStyle = "#0f172a";
  tctx.font = "900 58px sans-serif";
  tctx.textAlign = "center";
  tctx.textBaseline = "middle";
  tctx.fillText("TAXI", 128, 50);
  const taxiTex = new THREE.CanvasTexture(taxiCanvas);
  taxiTex.colorSpace = THREE.SRGBColorSpace;
  const taxiFaceF = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.15),
    new THREE.MeshBasicMaterial({ map: taxiTex })
  );
  taxiFaceF.position.set(0, 0, 0.123);
  const taxiFaceB = taxiFaceF.clone();
  taxiFaceB.position.set(0, 0, -0.123);
  taxiFaceB.rotation.y = Math.PI;
  taxiTopper.add(taxiShell, taxiFaceF, taxiFaceB);
  taxiTopper.visible = false;
  bodyTiltGroup.add(taxiTopper);

  // Nitro Exhaust Twin Afterburner Flame Cones
  const nitroFlameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  const nitroFlames = new THREE.Group();
  [-0.36, 0.36].forEach((nx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.72, 10), nitroFlameMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(nx, 0.32, -0.35);
    nitroFlames.add(cone);
  });
  nitroFlames.visible = false;
  bodyTiltGroup.add(nitroFlames);

  const fallback = buildFallbackCar(Number(spec.accentHex.replace("#", "0x")) || 0x38bdf8);
  bodyTiltGroup.add(fallback);

  const resolvedUrl = resolveModelAssetUrl(spec.modelUrl);

  return new Promise((resolve) => {
    loader.load(
      resolvedUrl,
      (gltf) => {
        bodyTiltGroup.remove(fallback);
        const model = gltf.scene;

        const plateText = options.plateText || "01 A 777 AA";

        // 1. Starter Cobalt
        if (vehicleId === "cobalt") {
          model.scale.setScalar(0.43);
          model.updateMatrixWorld(true);
          const rawBox = new THREE.Box3().setFromObject(model);
          const rawCenter = new THREE.Vector3();
          rawBox.getCenter(rawCenter);
          model.position.x -= rawCenter.x;
          model.position.z -= rawCenter.z;
          model.position.y -= rawBox.min.y;

          normalizeCarMaterials(model, 0.68, options.customPaintHex);
          bodyTiltGroup.add(model);

          const wheelFL = model.getObjectByName("FL_Wheel");
          const wheelFR = model.getObjectByName("FR_Wheel");
          const wheelRL = model.getObjectByName("RL_Wheel");
          const wheelRR = model.getObjectByName("RR_Wheel");
          [wheelFL, wheelFR, wheelRL, wheelRR].forEach((w) => {
            if (w) w.rotation.order = "YXZ";
          });

          const doorFL = model.getObjectByName("FL_Door");
          const doorFR = model.getObjectByName("FR_Door");
          const doorRL = model.getObjectByName("RL_Door");
          const doorRR = model.getObjectByName("RR_Door");
          [doorFL, doorFR, doorRL, doorRR].forEach((d) => {
            if (d) d.rotation.order = "YXZ";
          });

          const steerNode = model.getObjectByName("Steerwheel");
          const steerWheelInner = steerNode?.children?.[0] || steerNode;
          if (steerWheelInner) steerWheelInner.rotation.order = "XYZ";

          const frontMats = cloneNodeEmissiveMaterials(model.getObjectByName("Front_Lights"), 0xfef3c7);
          const brakeMats = cloneNodeEmissiveMaterials(model.getObjectByName("Brake_Lights"), 0xef4444);
          const turnLeftMats = cloneNodeEmissiveMaterials(model.getObjectByName("Turn_Lights_l"), 0xf59e0b);
          const turnRightMats = cloneNodeEmissiveMaterials(model.getObjectByName("Turn_Lights_r"), 0xf59e0b);

          const panels = extractInteractiveCarPanels(bodyTiltGroup, "cobalt");
          const trunkPivot = createTopBottomLidPivot(bodyTiltGroup, panels.trunk, "rear-top");
          const hoodPivot = createTopBottomLidPivot(bodyTiltGroup, panels.hood, "hood-rear");

          const frontPlate = makeLicensePlateMesh(plateText);
          frontPlate.position.set(0, 0.42, 2.26);
          const rearPlate = makeLicensePlateMesh(plateText);
          rearPlate.position.set(0, 0.46, -2.26);
          rearPlate.rotation.y = Math.PI;
          bodyTiltGroup.add(frontPlate, rearPlate);

          cockpitAnchor.position.set(0.34, 1.48, 0.08);
          cockpitDriver.root.position.set(0.34, 1.18, 0.48);
          taxiTopper.position.set(0, 1.62, -0.05);
          nitroFlames.position.set(0, 0, -2.28);
          wipers.group.position.set(0.18, 1.15, 0.62);

          let doorAngleFL = 0;
          let doorAngleOthers = 0;
          let trunkAngle = 0;

          resolve({
            vehicleId,
            root,
            cockpitAnchor,
            rearCameraAnchor,
            hasAnimatedDoors: true,
            hasAnimatedTrunk: Boolean(trunkPivot || hoodPivot),
            updateVisuals: ({
              steerAngle,
              wheelSpin,
              pitchVel,
              rollAngle,
              braking,
              reversing,
              headlights,
              highBeam,
              wipersOn,
              signal,
              gear = "D",
              isCockpit = false,
              nitroActive = false,
              taxiMode = false,
              driverDoorOpen,
              allDoorsOpen,
              trunkOpen,
              dt,
              timeSec,
            }) => {
              bodyTiltGroup.rotation.x = -pitchVel;
              bodyTiltGroup.rotation.z = rollAngle;

              if (wheelFL) {
                wheelFL.rotation.y = steerAngle;
                wheelFL.rotation.x = wheelSpin;
              }
              if (wheelFR) {
                wheelFR.rotation.y = steerAngle;
                wheelFR.rotation.x = wheelSpin;
              }
              if (wheelRL) wheelRL.rotation.x = wheelSpin;
              if (wheelRR) wheelRR.rotation.x = wheelSpin;
              if (steerWheelInner) steerWheelInner.rotation.z = -steerAngle * 3.8;

              cockpitDriver.root.visible = isCockpit;
              if (isCockpit) {
                cockpitDriver.update({
                  steerAngle,
                  signal,
                  gear,
                  headlights,
                  highBeam,
                  dt,
                  timeSec,
                });
              }
              taxiTopper.visible = taxiMode;
              nitroFlames.visible = nitroActive;
              if (nitroActive) {
                const fl = 0.8 + Math.sin(timeSec * 45) * 0.28;
                nitroFlames.scale.set(1, 1, fl);
              }

              const targetFL = driverDoorOpen || allDoorsOpen ? 1.05 : 0;
              const targetOthers = allDoorsOpen ? 1.02 : 0;
              const lerpF = Math.min(1, dt * 7);
              doorAngleFL += (targetFL - doorAngleFL) * lerpF;
              doorAngleOthers += (targetOthers - doorAngleOthers) * lerpF;

              if (doorFL) doorFL.rotation.y = -doorAngleFL;
              if (doorFR) doorFR.rotation.y = doorAngleOthers;
              if (doorRL) doorRL.rotation.y = -doorAngleOthers;
              if (doorRR) doorRR.rotation.y = doorAngleOthers;

              const targetTrunk = trunkOpen ? 1.0 : 0;
              trunkAngle += (targetTrunk - trunkAngle) * lerpF;
              if (trunkPivot) trunkPivot.rotation.x = trunkAngle;
              if (hoodPivot) hoodPivot.rotation.x = -trunkAngle * 0.68;

              wipers.group.visible = wipersOn;
              if (wipersOn) {
                const sweep = Math.sin(timeSec * 5.2) * 0.62;
                wipers.leftBlade.rotation.z = Math.max(0, 0.55 + sweep);
                wipers.rightBlade.rotation.z = Math.max(0, 0.55 + sweep);
              }

              const beamPower = highBeam ? 58 : headlights ? 34 : 0;
              spotLeft.intensity = beamPower;
              spotRight.intensity = beamPower;
              spotLeft.distance = highBeam ? 98 : 56;
              spotRight.distance = highBeam ? 98 : 56;
              brakeAura.intensity = braking ? 2.4 : headlights ? 0.5 : 0;
              reverseAura.intensity = reversing ? 2.6 : 0;

              for (const m of frontMats) m.emissiveIntensity = highBeam ? 3.2 : headlights ? 2.2 : 0.1;
              for (const m of brakeMats) m.emissiveIntensity = braking ? 2.8 : headlights ? 0.45 : 0.08;

              const blinkOn = Math.floor(timeSec * 4) % 2 === 0;
              const lOn = (signal === "left" || signal === "hazard") && blinkOn;
              const rOn = (signal === "right" || signal === "hazard") && blinkOn;
              for (const m of turnLeftMats) m.emissiveIntensity = lOn ? 3.0 : 0;
              for (const m of turnRightMats) m.emissiveIntensity = rOn ? 3.0 : 0;
            },
          });
          return;
        }

        // 2. Realistic Sketchfab, Sport Race & Custom Admin GLB Vehicles
        if (vehicleId === "matiz" || vehicleId === "ferrari") {
          model.rotation.y = Math.PI;
        }

        normalizeCarMaterials(
          model,
          spec.isSport ? 1.15 : 0.72,
          options.customPaintHex
        );
        model.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(model);
        const rawSize = new THREE.Vector3();
        rawBox.getSize(rawSize);
        const rawCenter = new THREE.Vector3();
        rawBox.getCenter(rawCenter);

        if (vehicleId === "porsche") {
          // Rigged SkinnedMesh Porsche: GLTFLoader loads it upright (+Y up, +Z front).
          // Keep model.rotation.x = 0, ground tires onto y=0, and drive wheel bones FL_03/FR_04/RL_01/RR_02 directly!
          model.position.x -= rawCenter.x;
          model.position.z -= rawCenter.z;
          model.position.y -= rawBox.min.y;

          const sFit = spec.targetDims.length / Math.max(0.001, rawSize.z);
          const fittedGroup = new THREE.Group();
          fittedGroup.add(model);
          fittedGroup.scale.setScalar(sFit);
          fittedGroup.updateMatrixWorld(true);
          bodyTiltGroup.add(fittedGroup);

          const boneFL = model.getObjectByName("FL_03");
          const boneFR = model.getObjectByName("FR_04");
          const boneRL = model.getObjectByName("RL_01");
          const boneRR = model.getObjectByName("RR_02");
          [boneFL, boneFR, boneRL, boneRR].forEach((b) => {
            if (b) b.rotation.order = "ZXY";
          });

          const porscheFrontMats: THREE.MeshStandardMaterial[] = [];
          const porscheBrakeMats: THREE.MeshStandardMaterial[] = [];
          model.traverse((obj) => {
            const m = obj as THREE.Mesh;
            if (!m.isMesh) return;
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            mats.forEach((mat) => {
              const std = mat as THREE.MeshStandardMaterial;
              const nm = (std?.name || "").toLowerCase();
              if (!std || !("emissive" in std)) return;
              if (nm.includes("front_light")) {
                std.emissive.setHex(0xfef9c3);
                porscheFrontMats.push(std);
              } else if (nm.includes("at_light") || nm.includes("flat_light")) {
                std.emissive.setHex(0xef4444);
                porscheBrakeMats.push(std);
              }
            });
          });

          cockpitAnchor.position.set(0.35, 1.08, 0.08);
          cockpitDriver.root.position.set(0.35, 0.86, 0.44);
          taxiTopper.position.set(0, 1.34, -0.05);
          nitroFlames.position.set(0, 0.04, -2.24);
          rearCameraAnchor.position.set(0, 0.96, -2.35);
          brakeAura.position.set(0, 0.72, -2.35);
          reverseAura.position.set(0, 0.65, -2.38);
          wipers.group.position.set(0.18, 0.88, 0.78);

          const frontPlate = makeLicensePlateMesh(plateText);
          frontPlate.position.set(0, 0.36, 2.22);
          const rearPlate = makeLicensePlateMesh(plateText);
          rearPlate.position.set(0, 0.44, -2.22);
          rearPlate.rotation.y = Math.PI;
          bodyTiltGroup.add(frontPlate, rearPlate);

          resolve({
            vehicleId,
            root,
            cockpitAnchor,
            rearCameraAnchor,
            hasAnimatedDoors: false,
            hasAnimatedTrunk: false,
            updateVisuals: ({
              steerAngle,
              wheelSpin,
              pitchVel,
              rollAngle,
              braking,
              reversing,
              headlights,
              highBeam,
              wipersOn,
              signal,
              gear = "D",
              isCockpit = false,
              nitroActive = false,
              taxiMode = false,
              dt,
              timeSec,
            }) => {
              bodyTiltGroup.rotation.x = -pitchVel;
              bodyTiltGroup.rotation.z = rollAngle;
              if (boneFL) {
                boneFL.rotation.z = steerAngle;
                boneFL.rotation.x = wheelSpin;
              }
              if (boneFR) {
                boneFR.rotation.z = steerAngle;
                boneFR.rotation.x = wheelSpin;
              }
              if (boneRL) boneRL.rotation.x = wheelSpin;
              if (boneRR) boneRR.rotation.x = wheelSpin;

              cockpitDriver.root.visible = isCockpit;
              if (isCockpit) {
                cockpitDriver.update({
                  steerAngle,
                  signal,
                  gear,
                  headlights,
                  highBeam,
                  dt,
                  timeSec,
                });
              }
              taxiTopper.visible = taxiMode;
              nitroFlames.visible = nitroActive;
              if (nitroActive) {
                const fl = 0.8 + Math.sin(timeSec * 45) * 0.28;
                nitroFlames.scale.set(1, 1, fl);
              }
              wipers.group.visible = wipersOn;
              if (wipersOn) {
                const sweep = Math.sin(timeSec * 5.2) * 0.62;
                wipers.leftBlade.rotation.z = Math.max(0, 0.55 + sweep);
                wipers.rightBlade.rotation.z = Math.max(0, 0.55 + sweep);
              }
              const beamPower = highBeam ? 58 : headlights ? 34 : 0;
              spotLeft.intensity = beamPower;
              spotRight.intensity = beamPower;
              spotLeft.distance = highBeam ? 98 : 56;
              spotRight.distance = highBeam ? 98 : 56;
              brakeAura.intensity = braking ? 2.5 : headlights ? 0.45 : 0;
              reverseAura.intensity = reversing ? 2.8 : 0;

              for (const pm of porscheFrontMats) {
                pm.emissiveIntensity = highBeam ? 3.2 : headlights ? 2.2 : 0.1;
              }
              for (const bm of porscheBrakeMats) {
                bm.emissiveIntensity = braking ? 2.8 : headlights ? 0.5 : 0.05;
              }
            },
          });
          return;
        }

        model.position.x -= rawCenter.x;
        model.position.z -= rawCenter.z;
        model.position.y -= rawBox.min.y;

        const fittedGroup = new THREE.Group();
        fittedGroup.add(model);

        const sx = spec.targetDims.width / Math.max(0.0001, rawSize.x);
        const sy = spec.targetDims.height / Math.max(0.0001, rawSize.y);
        const sz = spec.targetDims.length / Math.max(0.0001, rawSize.z);
        const uniformScale = (sx + sy + sz) / 3;
        fittedGroup.scale.setScalar(uniformScale);

        fittedGroup.updateMatrixWorld(true);
        bodyTiltGroup.add(fittedGroup);

        let wheelFLNode: THREE.Object3D | undefined;
        let wheelFRNode: THREE.Object3D | undefined;
        let wheelRLNode: THREE.Object3D | undefined;
        let wheelRRNode: THREE.Object3D | undefined;
        let steerNode: THREE.Object3D | undefined;
        let trunkNode: THREE.Object3D | undefined;
        let hoodNode: THREE.Object3D | undefined;

        const doorNodes: {
          fl?: THREE.Object3D;
          fr?: THREE.Object3D;
          rl?: THREE.Object3D;
          rr?: THREE.Object3D;
        } = {};

        if (vehicleId === "matiz") {
          wheelFLNode = model.getObjectByName("wheel LF");
          wheelFRNode = model.getObjectByName("wheel RF");
          wheelRLNode = model.getObjectByName("wheel LB");
          wheelRRNode = model.getObjectByName("wheel RB");
          doorNodes.fl = model.getObjectByName("door LF");
          doorNodes.fr = model.getObjectByName("door RF");
          doorNodes.rl = model.getObjectByName("door LB");
          doorNodes.rr = model.getObjectByName("door RB");
          trunkNode = model.getObjectByName("trunk");
          hoodNode = model.getObjectByName("hood");
        } else if (vehicleId === "police") {
          wheelFLNode = model.getObjectByName("tire main.001_0");
          wheelRLNode = model.getObjectByName("tire main.002_1");
          wheelFRNode = model.getObjectByName("tire main.003_2");
          wheelRRNode = model.getObjectByName("tire main.004_3");
        } else if (vehicleId === "byd") {
          model.traverse((o) => {
            if (!steerNode && o.name.includes("mk_steering_wheel_001")) {
              steerNode = o;
            }
          });
        } else if (vehicleId === "gtr") {
          doorNodes.fl = model.getObjectByName("r35_door_R.001");
          doorNodes.fr = model.getObjectByName("r35_door_R");
          trunkNode = model.getObjectByName("r35_trunk_cf");
          steerNode = model.getObjectByName("r35_steer_2017_r35_steeringwheel");
        } else if (vehicleId === "ferrari") {
          wheelFLNode = model.getObjectByName("wheel_fl");
          wheelFRNode = model.getObjectByName("wheel_fr");
          wheelRLNode = model.getObjectByName("wheel_rl");
          wheelRRNode = model.getObjectByName("wheel_rr");
          steerNode = model.getObjectByName("steering_wheel");
        } else if (vehicleId === "concept") {
          wheelFLNode = model.getObjectByName("WheelFrontL");
          wheelFRNode = model.getObjectByName("WheelFrontR");
          wheelRLNode = model.getObjectByName("WheelRearL");
          wheelRRNode = model.getObjectByName("WheelRearR");
          doorNodes.fl = model.getObjectByName("BodyDoorLColor1");
          doorNodes.fr = model.getObjectByName("BodyDoorRColor1");
          steerNode = model.getObjectByName("InteriorSteeringCylinder");
        } else if (spec.isCustom) {
          // Generic auto-discovery for Admin uploaded custom .glb cars
          wheelFLNode = model.getObjectByName("FL_Wheel") || model.getObjectByName("wheel LF");
          wheelFRNode = model.getObjectByName("FR_Wheel") || model.getObjectByName("wheel RF");
          wheelRLNode = model.getObjectByName("RL_Wheel") || model.getObjectByName("wheel LB");
          wheelRRNode = model.getObjectByName("RR_Wheel") || model.getObjectByName("wheel RB");
          doorNodes.fl = model.getObjectByName("FL_Door") || model.getObjectByName("door LF");
          doorNodes.fr = model.getObjectByName("FR_Door") || model.getObjectByName("door RF");
          doorNodes.rl = model.getObjectByName("RL_Door") || model.getObjectByName("door LB");
          doorNodes.rr = model.getObjectByName("RR_Door") || model.getObjectByName("door RB");
          trunkNode = model.getObjectByName("trunk") || model.getObjectByName("Trunk");
          hoodNode = model.getObjectByName("hood") || model.getObjectByName("Hood");
        }

        // Automatically isolate & partition ALL 4 spinning + front-steering wheels (Spark, BYD, Police, Custom)
        if (!wheelFLNode || !wheelFRNode || !wheelRLNode || !wheelRRNode) {
          const extracted = extractFourCornerWheels(bodyTiltGroup, vehicleId);
          wheelFLNode = wheelFLNode || extracted.fl;
          wheelFRNode = wheelFRNode || extracted.fr;
          wheelRLNode = wheelRLNode || extracted.rl;
          wheelRRNode = wheelRRNode || extracted.rr;
        }

        const wheelPivots: WheelPivots = {
          flSteer: null,
          flSpin: null,
          frSteer: null,
          frSpin: null,
          rlSpin: null,
          rrSpin: null,
        };

        const pFL = createCenteredWheelPivot(bodyTiltGroup, wheelFLNode, true);
        if (pFL) {
          wheelPivots.flSteer = pFL.steer;
          wheelPivots.flSpin = pFL.spin;
        }
        const pFR = createCenteredWheelPivot(bodyTiltGroup, wheelFRNode, true);
        if (pFR) {
          wheelPivots.frSteer = pFR.steer;
          wheelPivots.frSpin = pFR.spin;
        }
        const pRL = createCenteredWheelPivot(bodyTiltGroup, wheelRLNode, false);
        if (pRL) wheelPivots.rlSpin = pRL.spin;
        const pRR = createCenteredWheelPivot(bodyTiltGroup, wheelRRNode, false);
        if (pRR) wheelPivots.rrSpin = pRR.spin;

        const knownBuiltin: BuiltinVehicleId[] = ["cobalt", "matiz", "spark", "byd", "police"];
        const partitionId: BuiltinVehicleId = knownBuiltin.includes(vehicleId as BuiltinVehicleId)
          ? (vehicleId as BuiltinVehicleId)
          : "police";

        const panels = knownBuiltin.includes(vehicleId as BuiltinVehicleId)
          ? extractInteractiveCarPanels(bodyTiltGroup, partitionId)
          : { doors: {}, lights: { front: [], brake: [], turnLeft: [], turnRight: [] }, trunk: undefined, hood: undefined };

        if (vehicleId === "gtr" || vehicleId === "ferrari" || vehicleId === "concept") {
          model.traverse((o) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh || !m.material) return;
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            const nm = (m.name || "").toLowerCase();
            mats.forEach((mat) => {
              const std = mat as THREE.MeshStandardMaterial;
              const mn = (std?.name || "").toLowerCase();
              if (!std || !("emissive" in std)) return;
              if (
                (vehicleId === "gtr" && (mn.includes("r35_headlight") || mn.includes("r35_highbeam") || mn === "r35_lights")) ||
                (vehicleId === "ferrari" && nm.includes("lights") && !nm.includes("red")) ||
                (vehicleId === "concept" && (nm.includes("bodyheadlights") || mn === "headlight"))
              ) {
                std.emissive.setHex(0xfef9c3);
                panels.lights.front.push(std);
              } else if (
                (vehicleId === "gtr" && mn.includes("r35_taillight")) ||
                (vehicleId === "ferrari" && nm.includes("lights_red")) ||
                (vehicleId === "concept" && (nm.includes("bodytaillights") || mn === "brakelight"))
              ) {
                std.emissive.setHex(0xef4444);
                panels.lights.brake.push(std);
              } else if (vehicleId === "gtr" && mn.includes("signal")) {
                std.emissive.setHex(0xf59e0b);
                if (nm.includes("_l_")) panels.lights.turnLeft.push(std);
                else if (nm.includes("_r_")) panels.lights.turnRight.push(std);
              } else if (vehicleId === "ferrari" && nm === "leds") {
                std.emissive.setHex(0xf59e0b);
                panels.lights.turnLeft.push(std);
                panels.lights.turnRight.push(std);
              } else if (vehicleId === "concept" && mn.includes("signallight")) {
                std.emissive.setHex(0xf59e0b);
                panels.lights.turnLeft.push(std);
                panels.lights.turnRight.push(std);
              }
            });
          });
        }

        if (vehicleId !== "matiz" && !spec.isCustom) {
          if (panels.doors.fl) doorNodes.fl = panels.doors.fl;
          if (panels.doors.fr) doorNodes.fr = panels.doors.fr;
          if (panels.doors.rl) doorNodes.rl = panels.doors.rl;
          if (panels.doors.rr) doorNodes.rr = panels.doors.rr;
          if (panels.trunk) trunkNode = panels.trunk;
          if (panels.hood) hoodNode = panels.hood;
        }

        const doorPivots = {
          fl: createSideDoorPivot(bodyTiltGroup, doorNodes.fl, true),
          fr: createSideDoorPivot(bodyTiltGroup, doorNodes.fr, false),
          rl: createSideDoorPivot(bodyTiltGroup, doorNodes.rl, true),
          rr: createSideDoorPivot(bodyTiltGroup, doorNodes.rr, false),
        };
        const trunkPivot = createTopBottomLidPivot(bodyTiltGroup, trunkNode, "rear-top");
        const hoodPivot = createTopBottomLidPivot(bodyTiltGroup, hoodNode, "hood-rear");

        const hasAnimatedDoors = Boolean(doorPivots.fl || doorPivots.fr || doorPivots.rl || doorPivots.rr);
        const hasAnimatedTrunk = Boolean(trunkPivot || hoodPivot);

        let steerPivot: THREE.Group | null = null;
        if (steerNode) {
          const sp = createCenteredWheelPivot(bodyTiltGroup, steerNode, false);
          if (sp) steerPivot = sp.spin;
        }

        bodyTiltGroup.updateMatrixWorld(true);
        const bodyBox = new THREE.Box3().setFromObject(fittedGroup);
        const frontZ = bodyBox.max.z || spec.targetDims.length * 0.5;
        const rearZ = bodyBox.min.z || -spec.targetDims.length * 0.5;
        const roofY = bodyBox.max.y || spec.targetDims.height;

        cockpitAnchor.position.set(0.34, Math.max(1.26, roofY * 0.85), 0.1);
        cockpitDriver.root.position.set(0.34, Math.max(1.0, roofY * 0.67), 0.5);
        taxiTopper.position.set(0, roofY + 0.08, -0.05);
        nitroFlames.position.set(0, 0, rearZ - 0.05);
        rearCameraAnchor.position.set(0, roofY * 0.72, rearZ - 0.16);
        brakeAura.position.set(0, 0.85, rearZ - 0.25);
        reverseAura.position.set(0, 0.72, rearZ - 0.28);
        wipers.group.position.set(0.18, roofY * 0.66, frontZ * 0.36);

        // Dynamic Uzbekistan 3D License Plate on front & rear bumpers
        const frontPlate = makeLicensePlateMesh(plateText);
        frontPlate.position.set(0, 0.42, frontZ + 0.015);
        const rearPlate = makeLicensePlateMesh(plateText);
        rearPlate.position.set(0, 0.48, rearZ - 0.015);
        rearPlate.rotation.y = Math.PI;
        bodyTiltGroup.add(frontPlate, rearPlate);

        let redPodMat: THREE.MeshStandardMaterial | null = null;
        let bluePodMat: THREE.MeshStandardMaterial | null = null;
        let redPoint: THREE.PointLight | null = null;
        let bluePoint: THREE.PointLight | null = null;

        if (spec.isPolice) {
          redPodMat = new THREE.MeshStandardMaterial({
            color: 0xdc2626,
            emissive: 0xef4444,
            emissiveIntensity: 0.25,
            roughness: 0.2,
          });
          bluePodMat = new THREE.MeshStandardMaterial({
            color: 0x2563eb,
            emissive: 0x3b82f6,
            emissiveIntensity: 0.25,
            roughness: 0.2,
          });

          const redPod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.13), redPodMat);
          redPod.position.set(0.18, roofY - 0.005, -0.06);
          const bluePod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.13), bluePodMat);
          bluePod.position.set(-0.18, roofY - 0.005, -0.06);

          redPoint = new THREE.PointLight(0xef4444, 0, 18);
          redPoint.position.set(0.24, roofY + 0.34, -0.06);
          bluePoint = new THREE.PointLight(0x3b82f6, 0, 18);
          bluePoint.position.set(-0.24, roofY + 0.34, -0.06);
          bodyTiltGroup.add(redPod, bluePod, redPoint, bluePoint);
        }

        let doorAngleFL = 0;
        let doorAngleOthers = 0;
        let trunkAngle = 0;

        resolve({
          vehicleId,
          root,
          cockpitAnchor,
          rearCameraAnchor,
          hasAnimatedDoors,
          hasAnimatedTrunk,
          updateVisuals: ({
            steerAngle,
            wheelSpin,
            pitchVel,
            rollAngle,
            braking,
            reversing,
            headlights,
            highBeam,
            wipersOn,
            signal,
            gear = "D",
            isCockpit = false,
            nitroActive = false,
            taxiMode = false,
            driverDoorOpen,
            allDoorsOpen,
            trunkOpen,
            sirenOn,
            dt,
            timeSec,
          }) => {
            bodyTiltGroup.rotation.x = -pitchVel;
            bodyTiltGroup.rotation.z = rollAngle;

            if (wheelPivots.flSteer) wheelPivots.flSteer.rotation.y = steerAngle;
            if (wheelPivots.flSpin) wheelPivots.flSpin.rotation.x = wheelSpin;
            if (wheelPivots.frSteer) wheelPivots.frSteer.rotation.y = steerAngle;
            if (wheelPivots.frSpin) wheelPivots.frSpin.rotation.x = wheelSpin;
            if (wheelPivots.rlSpin) wheelPivots.rlSpin.rotation.x = wheelSpin;
            if (wheelPivots.rrSpin) wheelPivots.rrSpin.rotation.x = wheelSpin;
            if (steerPivot) steerPivot.rotation.z = -steerAngle * 2.5;

            cockpitDriver.root.visible = isCockpit;
            if (isCockpit) {
              cockpitDriver.update({
                steerAngle,
                signal,
                gear,
                headlights,
                highBeam,
                dt,
                timeSec,
              });
            }
            taxiTopper.visible = taxiMode;
            nitroFlames.visible = nitroActive;
            if (nitroActive) {
              const fl = 0.8 + Math.sin(timeSec * 45) * 0.28;
              nitroFlames.scale.set(1, 1, fl);
            }

            const lerpF = Math.min(1, dt * 7);
            if (hasAnimatedDoors) {
              const targetFL = driverDoorOpen || allDoorsOpen ? 0.95 : 0;
              const targetOthers = allDoorsOpen ? 0.92 : 0;
              doorAngleFL += (targetFL - doorAngleFL) * lerpF;
              doorAngleOthers += (targetOthers - doorAngleOthers) * lerpF;
              if (doorPivots.fl) doorPivots.fl.rotation.y = -doorAngleFL;
              if (doorPivots.fr) doorPivots.fr.rotation.y = doorAngleOthers;
              if (doorPivots.rl) doorPivots.rl.rotation.y = -doorAngleOthers;
              if (doorPivots.rr) doorPivots.rr.rotation.y = doorAngleOthers;
            }

            if (hasAnimatedTrunk) {
              const targetTrunk = trunkOpen ? 1.02 : 0;
              trunkAngle += (targetTrunk - trunkAngle) * lerpF;
              if (trunkPivot) trunkPivot.rotation.x = trunkAngle;
              if (hoodPivot) hoodPivot.rotation.x = -trunkAngle * 0.7;
            }

            wipers.group.visible = wipersOn;
            if (wipersOn) {
              const sweep = Math.sin(timeSec * 5.2) * 0.62;
              wipers.leftBlade.rotation.z = Math.max(0, 0.55 + sweep);
              wipers.rightBlade.rotation.z = Math.max(0, 0.55 + sweep);
            }

            const beamPower = highBeam ? 58 : headlights ? 34 : 0;
            spotLeft.intensity = beamPower;
            spotRight.intensity = beamPower;
            spotLeft.distance = highBeam ? 98 : 56;
            spotRight.distance = highBeam ? 98 : 56;
            brakeAura.intensity = braking ? 2.5 : headlights ? 0.45 : 0;
            reverseAura.intensity = reversing ? 2.8 : 0;

            for (const m of panels.lights.front) m.emissiveIntensity = highBeam ? 3.2 : headlights ? 2.2 : 0.08;
            for (const m of panels.lights.brake) m.emissiveIntensity = braking ? 2.9 : headlights ? 0.48 : 0.05;

            const blinkOn = Math.floor(timeSec * 4) % 2 === 0;
            const lOn = (signal === "left" || signal === "hazard") && blinkOn;
            const rOn = (signal === "right" || signal === "hazard") && blinkOn;
            for (const m of panels.lights.turnLeft) m.emissiveIntensity = lOn ? 3.2 : 0;
            for (const m of panels.lights.turnRight) m.emissiveIntensity = rOn ? 3.2 : 0;

            if (redPodMat && bluePodMat && redPoint && bluePoint) {
              if (sirenOn) {
                const phase = Math.floor(timeSec * 7.5) % 2 === 0;
                redPodMat.emissiveIntensity = phase ? 3.2 : 0.25;
                bluePodMat.emissiveIntensity = phase ? 0.25 : 3.2;
                redPoint.intensity = phase ? 3.8 : 0.1;
                bluePoint.intensity = phase ? 0.1 : 3.8;
              } else {
                redPodMat.emissiveIntensity = 0.25;
                bluePodMat.emissiveIntensity = 0.25;
                redPoint.intensity = 0;
                bluePoint.intensity = 0;
              }
            }
          },
        });
      },
      undefined,
      () => {
        resolve({
          vehicleId,
          root,
          cockpitAnchor,
          rearCameraAnchor,
          hasAnimatedDoors: false,
          hasAnimatedTrunk: false,
          updateVisuals: ({ pitchVel, rollAngle }) => {
            bodyTiltGroup.rotation.x = -pitchVel;
            bodyTiltGroup.rotation.z = rollAngle;
          },
        });
      }
    );
  });
}
