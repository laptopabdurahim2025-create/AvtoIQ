import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { SignalState } from "./types";

export interface SedanRig {
  root: THREE.Group;
  cockpitAnchor: THREE.Object3D;
  rearCameraAnchor: THREE.Object3D;
  updateVisuals: (params: {
    steerAngle: number;
    wheelSpin: number;
    pitchVel: number;
    rollAngle: number;
    braking: boolean;
    reversing: boolean;
    headlights: boolean;
    signal: SignalState;
    driverDoorOpen: boolean;
    allDoorsOpen: boolean;
    dt: number;
    timeSec: number;
  }) => void;
  dispose: () => void;
}

function buildFallbackSedan(): THREE.Group {
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.56, 4.15),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4, metalness: 0.3 })
  );
  body.position.set(0, 0.54, 0);
  body.castShadow = true;
  g.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.48, 2.15),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.2 })
  );
  cabin.position.set(0, 1.02, -0.15);
  cabin.castShadow = true;
  g.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  [
    [0.82, 0.32, 1.3],
    [-0.82, 0.32, 1.3],
    [0.82, 0.32, -1.3],
    [-0.82, 0.32, -1.3],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, y, z);
    w.castShadow = true;
    g.add(w);
  });

  return g;
}

function cloneNodeEmissiveMaterials(
  node: THREE.Object3D | undefined,
  baseColorHex: number
): THREE.MeshStandardMaterial[] {
  if (!node) return [];
  const mats: THREE.MeshStandardMaterial[] = [];
  node.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const cloned = (mesh.material as THREE.MeshStandardMaterial).clone();
      cloned.color.setHex(baseColorHex);
      cloned.emissive.setHex(baseColorHex);
      cloned.emissiveIntensity = 0.05;
      mesh.material = cloned;
      mats.push(cloned);
    }
  });
  return mats;
}

export function createSedanRig(
  onModelLoaded?: () => void
): SedanRig {
  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const fallback = buildFallbackSedan();
  bodyTiltGroup.add(fallback);

  const cockpitAnchor = new THREE.Object3D();
  cockpitAnchor.position.set(0.35, 1.2, 0.14);
  bodyTiltGroup.add(cockpitAnchor);

  const rearCameraAnchor = new THREE.Object3D();
  rearCameraAnchor.position.set(0, 1.08, -2.14);
  bodyTiltGroup.add(rearCameraAnchor);

  // Headlight SpotLights pointing forward (+Z)
  const spotLeft = new THREE.SpotLight(0xfffbeb, 0, 38, Math.PI / 4, 0.45, 1.3);
  spotLeft.position.set(0.58, 0.85, 1.85);
  const targetLeft = new THREE.Object3D();
  targetLeft.position.set(0.75, 0.1, 16);
  bodyTiltGroup.add(spotLeft, targetLeft);
  spotLeft.target = targetLeft;

  const spotRight = new THREE.SpotLight(0xfffbeb, 0, 38, Math.PI / 4, 0.45, 1.3);
  spotRight.position.set(-0.58, 0.85, 1.85);
  const targetRight = new THREE.Object3D();
  targetRight.position.set(-0.75, 0.1, 16);
  bodyTiltGroup.add(spotRight, targetRight);
  spotRight.target = targetRight;

  // Rear white reverse light bulb
  const revBulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  const revBulbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.06), revBulbMat);
  revBulbLeft.position.set(0.42, 0.88, -2.13);
  const revBulbRight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.06), revBulbMat);
  revBulbRight.position.set(-0.42, 0.88, -2.13);
  bodyTiltGroup.add(revBulbLeft, revBulbRight);

  let wheelFL: THREE.Object3D | undefined;
  let wheelFR: THREE.Object3D | undefined;
  let wheelRL: THREE.Object3D | undefined;
  let wheelRR: THREE.Object3D | undefined;
  let steerWheelInner: THREE.Object3D | undefined;

  let doorFL: THREE.Object3D | undefined;
  let doorFR: THREE.Object3D | undefined;
  let doorRL: THREE.Object3D | undefined;
  let doorRR: THREE.Object3D | undefined;
  let doorAngleFL = 0;
  let doorAngleOthers = 0;

  let frontMats: THREE.MeshStandardMaterial[] = [];
  let brakeMats: THREE.MeshStandardMaterial[] = [];
  let turnLeftMats: THREE.MeshStandardMaterial[] = [];
  let turnRightMats: THREE.MeshStandardMaterial[] = [];
  let glbScene: THREE.Group | undefined;

  const loader = new GLTFLoader();
  loader.load(
    "/models/low-poly_sedan_car.glb",
    (gltf) => {
      const model = gltf.scene;
      model.scale.setScalar(0.38);

      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      model.position.y -= box.min.y;

      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      wheelFL = model.getObjectByName("FL_Wheel");
      wheelFR = model.getObjectByName("FR_Wheel");
      wheelRL = model.getObjectByName("RL_Wheel");
      wheelRR = model.getObjectByName("RR_Wheel");
      [wheelFL, wheelFR, wheelRL, wheelRR].forEach((w) => {
        if (w) w.rotation.order = "YXZ";
      });

      doorFL = model.getObjectByName("FL_Door");
      doorFR = model.getObjectByName("FR_Door");
      doorRL = model.getObjectByName("RL_Door");
      doorRR = model.getObjectByName("RR_Door");
      [doorFL, doorFR, doorRL, doorRR].forEach((d) => {
        if (d) d.rotation.order = "YXZ";
      });

      const steerNode = model.getObjectByName("Steerwheel");
      steerWheelInner = steerNode?.children?.[0] || steerNode;
      if (steerWheelInner) {
        steerWheelInner.rotation.order = "XYZ";
      }

      frontMats = cloneNodeEmissiveMaterials(model.getObjectByName("Front_Lights"), 0xfef3c7);
      brakeMats = cloneNodeEmissiveMaterials(model.getObjectByName("Brake_Lights"), 0xef4444);
      turnLeftMats = cloneNodeEmissiveMaterials(model.getObjectByName("Turn_Lights_l"), 0xf59e0b);
      turnRightMats = cloneNodeEmissiveMaterials(model.getObjectByName("Turn_Lights_r"), 0xf59e0b);

      bodyTiltGroup.remove(fallback);
      bodyTiltGroup.add(model);
      glbScene = model;
      onModelLoaded?.();
    },
    undefined,
    () => {
      onModelLoaded?.();
    }
  );

  return {
    root,
    cockpitAnchor,
    rearCameraAnchor,
    updateVisuals: ({
      steerAngle,
      wheelSpin,
      pitchVel,
      rollAngle,
      braking,
      reversing,
      headlights,
      signal,
      driverDoorOpen,
      allDoorsOpen,
      dt,
      timeSec,
    }) => {
      // Smooth suspension pitch (accel/brake) and lateral roll (turns)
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
      if (steerWheelInner) {
        steerWheelInner.rotation.z = -steerAngle * 3.8;
      }

      // Smooth animated door swing on hinge pivots
      // Left doors pivot outward with NEGATIVE Y angle; Right doors pivot outward with POSITIVE Y angle
      const targetFL = driverDoorOpen || allDoorsOpen ? 1.05 : 0;
      const targetOthers = allDoorsOpen ? 1.02 : 0;
      const doorLerp = Math.min(1, dt * 7);
      doorAngleFL += (targetFL - doorAngleFL) * doorLerp;
      doorAngleOthers += (targetOthers - doorAngleOthers) * doorLerp;

      if (doorFL) doorFL.rotation.y = -doorAngleFL;
      if (doorFR) doorFR.rotation.y = doorAngleOthers;
      if (doorRL) doorRL.rotation.y = -doorAngleOthers;
      if (doorRR) doorRR.rotation.y = doorAngleOthers;

      // Lights
      const beamPower = headlights ? 34 : 0;
      spotLeft.intensity = beamPower;
      spotRight.intensity = beamPower;
      revBulbMat.opacity = reversing ? 0.95 : 0;

      for (const m of frontMats) {
        m.emissiveIntensity = headlights ? 2.6 : 0.08;
      }
      for (const m of brakeMats) {
        m.emissiveIntensity = braking ? 3.2 : headlights ? 0.45 : 0.06;
      }

      const blinkOn = Math.floor(timeSec * 4) % 2 === 0;
      const leftOn = (signal === "left" || signal === "hazard") && blinkOn;
      const rightOn = (signal === "right" || signal === "hazard") && blinkOn;

      for (const m of turnLeftMats) {
        m.emissiveIntensity = leftOn ? 3.6 : 0.05;
      }
      for (const m of turnRightMats) {
        m.emissiveIntensity = rightOn ? 3.6 : 0.05;
      }
    },
    dispose: () => {
      const disposeGroup = (grp?: THREE.Object3D) => {
        if (!grp) return;
        grp.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.geometry?.dispose();
            const mat = mesh.material;
            if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
            else mat?.dispose();
          }
        });
      };
      disposeGroup(fallback);
      disposeGroup(glbScene);
      revBulbMat.dispose();
    },
  };
}
