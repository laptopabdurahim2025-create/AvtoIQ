import * as THREE from "three";
import type { GearMode, SignalState } from "./types";

export interface CockpitDriverRig {
  root: THREE.Group;
  update: (params: {
    steerAngle: number;
    signal: SignalState;
    gear: GearMode;
    headlights: boolean;
    highBeam: boolean;
    dt: number;
    timeSec: number;
  }) => void;
}

/**
 * Creates a detailed first-person Cockpit Steering Wheel, Turn Signal Stalk,
 * Gear Shifter, Dashboard Blinker LEDs, and Animated Driver Hands/Arms.
 */
export function createCockpitDriverRig(): CockpitDriverRig {
  const root = new THREE.Group();

  const plasticDark = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.2,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.08,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.8,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.72,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.55,
  });

  // Steering column & hub angled slightly toward driver (-Z)
  const columnGroup = new THREE.Group();
  columnGroup.rotation.x = 0.24;
  root.add(columnGroup);

  const colBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.24, 14),
    plasticDark
  );
  colBarrel.rotation.x = Math.PI / 2;
  colBarrel.position.set(0, 0, 0.12);
  columnGroup.add(colBarrel);

  // Left Turn Signal Stalk Lever (x = +0.065 is screen LEFT in +Z car space)
  const stalkPivot = new THREE.Group();
  stalkPivot.position.set(0.055, 0.01, 0.05);
  const stalkShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.013, 0.135, 10),
    plasticDark
  );
  stalkShaft.rotation.z = -Math.PI / 2;
  stalkShaft.position.set(0.068, 0, 0);
  const stalkTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.013, 0.032, 10),
    chromeMat
  );
  stalkTip.rotation.z = -Math.PI / 2;
  stalkTip.position.set(0.135, 0, 0);
  stalkPivot.add(stalkShaft, stalkTip);
  columnGroup.add(stalkPivot);

  // Instrument Cluster Backing + Animated Blinker / Headlight Indicator LEDs
  const clusterPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.095, 0.025),
    plasticDark
  );
  clusterPanel.position.set(0, 0.155, 0.19);
  columnGroup.add(clusterPanel);

  const leftArrowMat = new THREE.MeshStandardMaterial({
    color: 0x064e3b,
    emissive: 0x10b981,
    emissiveIntensity: 0,
  });
  const rightArrowMat = new THREE.MeshStandardMaterial({
    color: 0x064e3b,
    emissive: 0x10b981,
    emissiveIntensity: 0,
  });
  const beamLedMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
  });

  const leftLed = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.01), leftArrowMat);
  leftLed.position.set(0.105, 0.165, 0.175);
  const rightLed = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.01), rightArrowMat);
  rightLed.position.set(-0.105, 0.165, 0.175);
  const beamLed = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.016, 0.01), beamLedMat);
  beamLed.position.set(0, 0.165, 0.175);
  columnGroup.add(leftLed, rightLed, beamLed);

  // Sport Steering Wheel (rotates along Z when steering)
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0, 0, -0.02);
  columnGroup.add(wheelPivot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.021, 12, 30), leatherMat);
  const topStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.044, 0.046),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  topStripe.position.set(0, 0.165, 0);

  const centerHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.06, 0.036, 16),
    plasticDark
  );
  centerHub.rotation.x = Math.PI / 2;

  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.03, 0.022), chromeMat);
  spokeL.position.set(0.085, -0.015, 0);
  const spokeR = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.03, 0.022), chromeMat);
  spokeR.position.set(-0.085, -0.015, 0);
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.13, 0.022), chromeMat);
  spokeB.position.set(0, -0.085, 0);

  wheelPivot.add(rim, topStripe, centerHub, spokeL, spokeR, spokeB);

  // Rim Grip Target Anchors rotating WITH the wheel at 9 o'clock (+X) and 3 o'clock (-X)
  const leftGripTarget = new THREE.Object3D();
  leftGripTarget.position.set(0.162, 0.02, -0.005);
  const rightGripTarget = new THREE.Object3D();
  rightGripTarget.position.set(-0.162, 0.02, -0.005);
  wheelPivot.add(leftGripTarget, rightGripTarget);

  // Gear Shifter Console (positioned to driver's right: -X, lower down)
  const consoleBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.04, 0.22),
    plasticDark
  );
  consoleBase.position.set(-0.29, -0.22, -0.02);
  root.add(consoleBase);

  const shifterPivot = new THREE.Group();
  shifterPivot.position.set(-0.29, -0.2, -0.02);
  const shifterRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.012, 0.12, 10),
    chromeMat
  );
  shifterRod.position.y = 0.06;
  const shifterKnob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), leatherMat);
  shifterKnob.position.y = 0.12;
  shifterPivot.add(shifterRod, shifterKnob);
  root.add(shifterPivot);

  // Articulated Left & Right Driver Hands + Forearms
  const buildHandAssembly = (sideSign: 1 | -1) => {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.052), gloveMat);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.038, 0.025), gloveMat);
    thumb.position.set(-sideSign * 0.028, 0.018, -0.015);
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.044, 0.3, 12),
      sleeveMat
    );
    forearm.rotation.x = Math.PI / 2;
    forearm.position.set(sideSign * 0.035, -0.06, -0.155);
    forearm.rotation.y = sideSign * 0.16;
    hand.add(palm, thumb, forearm);
    root.add(hand);
    return hand;
  };

  const leftHand = buildHandAssembly(1);
  const rightHand = buildHandAssembly(-1);

  let prevSignal: SignalState = "off";
  let prevGear: GearMode = "P";
  let signalReachTimer = 0;
  let gearReachTimer = 0;
  let smoothWheelRot = 0;
  let smoothStalkRot = 0;
  let smoothShifterRot = 0;

  const tmpPos = new THREE.Vector3();
  const stalkHandTarget = new THREE.Vector3(0.165, 0.015, 0.025);
  const shifterHandTarget = new THREE.Vector3(-0.29, -0.07, -0.02);

  return {
    root,
    update: ({ steerAngle, signal, gear, headlights, highBeam, dt, timeSec }) => {
      const safeDt = Math.min(dt, 0.05);

      if (signal !== prevSignal) {
        prevSignal = signal;
        if (signal === "left" || signal === "right") {
          signalReachTimer = 0.42;
        }
      }
      if (gear !== prevGear) {
        prevGear = gear;
        gearReachTimer = 0.45;
      }

      if (signalReachTimer > 0) signalReachTimer = Math.max(0, signalReachTimer - safeDt);
      if (gearReachTimer > 0) gearReachTimer = Math.max(0, gearReachTimer - safeDt);

      // Rotate wheel + grip anchors smoothly
      const targetWheelRot = -steerAngle * 2.1;
      smoothWheelRot += (targetWheelRot - smoothWheelRot) * Math.min(1, safeDt * 14);
      wheelPivot.rotation.z = smoothWheelRot;

      // Turn signal stalk physical flick: left signal -> DOWN (-), right signal -> UP (+)
      const targetStalkRot =
        signal === "left" ? -0.34 : signal === "right" ? 0.34 : 0;
      smoothStalkRot += (targetStalkRot - smoothStalkRot) * Math.min(1, safeDt * 16);
      stalkPivot.rotation.z = smoothStalkRot;

      // Gear shifter physical notch along Z: P (+0.26), R (+0.1), N (-0.06), D (-0.24)
      const targetShift =
        gear === "P" ? 0.26 : gear === "R" ? 0.1 : gear === "N" ? -0.06 : -0.24;
      smoothShifterRot += (targetShift - smoothShifterRot) * Math.min(1, safeDt * 14);
      shifterPivot.rotation.x = smoothShifterRot;

      // Dashboard cluster indicator LEDs
      const blinkOn = Math.floor(timeSec * 4) % 2 === 0;
      leftArrowMat.emissiveIntensity =
        (signal === "left" || signal === "hazard") && blinkOn ? 3.2 : 0;
      rightArrowMat.emissiveIntensity =
        (signal === "right" || signal === "hazard") && blinkOn ? 3.2 : 0;
      beamLedMat.emissiveIntensity = highBeam ? 3.4 : headlights ? 1.4 : 0;

      // Update left hand: reach toward signal stalk when flicking, else grip rotating wheel rim!
      root.updateMatrixWorld(true);
      leftGripTarget.getWorldPosition(tmpPos);
      root.worldToLocal(tmpPos);
      if (signalReachTimer > 0) {
        const reachWeight = Math.sin((signalReachTimer / 0.42) * Math.PI);
        tmpPos.lerp(stalkHandTarget, reachWeight * 0.92);
      }
      leftHand.position.lerp(tmpPos, Math.min(1, safeDt * 18));
      leftHand.rotation.z = smoothWheelRot * 0.65;

      // Update right hand: reach toward gear shifter when shifting, else grip rotating wheel rim!
      rightGripTarget.getWorldPosition(tmpPos);
      root.worldToLocal(tmpPos);
      if (gearReachTimer > 0) {
        const reachWeight = Math.sin((gearReachTimer / 0.45) * Math.PI);
        tmpPos.lerp(shifterHandTarget, reachWeight * 0.92);
      }
      rightHand.position.lerp(tmpPos, Math.min(1, safeDt * 18));
      rightHand.rotation.z = smoothWheelRot * 0.65;
    },
  };
}
