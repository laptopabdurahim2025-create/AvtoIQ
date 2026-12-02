import type { GearMode, VehicleSpec, WeatherMode } from "./types";

export interface CarPhysicsState {
  x: number;
  y: number;
  z: number;
  yaw: number; // radians, 0 faces +Z
  speed: number; // m/s signed along car forward
  steerAngle: number; // radians (+left, -right)
  yawRate: number; // smoothed angular velocity rad/s
  lateralSlipVel: number; // sideways drift velocity m/s
  skidIntensity: number; // 0..1 traction loss factor
  wheelSpin: number; // radians cumulative
  pitchVel: number; // body suspension pitch radians
  rollAngle: number; // lateral lean radians
}

export interface WalkerState {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  walkPhase: number;
}

export function createInitialCarState(
  startX: number,
  startZ: number,
  startYaw: number
): CarPhysicsState {
  return {
    x: startX,
    y: 0,
    z: startZ,
    yaw: startYaw,
    speed: 0,
    steerAngle: 0,
    yawRate: 0,
    lateralSlipVel: 0,
    skidIntensity: 0,
    wheelSpin: 0,
    pitchVel: 0,
    rollAngle: 0,
  };
}

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export interface PhysicsStepOutput {
  collided: boolean;
  impactSpeedKmh: number;
  hitLabel?: string;
  speedKmh: number;
  skidIntensity: number;
  gripFactor: number;
  brakingDistM: number;
}

const REVERSE_MAX_MPS = 8.4; // ~30 km/h
const ROLLING_DRAG = 0.56;
const ROAD_AERO_DRAG = 0.011;
const BRAKE_FORCE_DRY = 19.8;
const BRAKE_FORCE_FOG = 15.2;
const BRAKE_FORCE_WET = 11.4;
const BRAKE_FORCE_SNOW = 5.8;

export function getWeatherGripAndBrake(weather: WeatherMode): {
  gripFactor: number;
  brakePower: number;
} {
  if (weather === "snow") return { gripFactor: 0.36, brakePower: BRAKE_FORCE_SNOW };
  if (weather === "rain") return { gripFactor: 0.68, brakePower: BRAKE_FORCE_WET };
  if (weather === "fog") return { gripFactor: 0.84, brakePower: BRAKE_FORCE_FOG };
  return { gripFactor: 1.0, brakePower: BRAKE_FORCE_DRY };
}

export function stepCarPhysics(
  state: CarPhysicsState,
  input: {
    throttle: number;
    brake: number;
    steerInput: number;
    gear: GearMode;
    weather: WeatherMode;
    slopeGrade: number;
    heightAt: (x: number, z: number) => number;
    worldBoundsHalf: number;
    cruiseTargetKmh?: number | null;
    maxSpeedCapKmh?: number | null;
    nitro?: boolean;
  },
  spec: VehicleSpec,
  obstacles: ObstacleBox[],
  dt: number
): PhysicsStepOutput {
  const safeDt = Math.min(dt, 0.05);
  const absSpeed = Math.abs(state.speed);
  const speedKmh = absSpeed * 3.6;

  const { gripFactor, brakePower } = getWeatherGripAndBrake(input.weather);

  // 1. Progressive Smooth Steering with Speed-Sensitive Reduction & Self-Centering Torque
  const speedRatio = Math.min(1, speedKmh / 68);
  const maxSteerAtSpeed =
    spec.maxSteerRad - speedRatio * (spec.maxSteerRad - 0.125);

  const steerResponseCurve =
    Math.sign(input.steerInput) * Math.pow(Math.abs(input.steerInput), 1.38);
  const targetSteer = Math.max(
    -maxSteerAtSpeed,
    Math.min(maxSteerAtSpeed, steerResponseCurve * maxSteerAtSpeed)
  );

  // Center-return springs back smoothly faster at road speed; active input ramps smoothly
  const steerLerpRate =
    Math.abs(input.steerInput) < 0.05
      ? 4.6 + speedRatio * 3.2
      : Math.max(2.6, 5.2 - speedRatio * 1.9);
  state.steerAngle += (targetSteer - state.steerAngle) * Math.min(1, safeDt * steerLerpRate);
  if (Math.abs(input.steerInput) < 0.02 && Math.abs(state.steerAngle) < 0.002) {
    state.steerAngle = 0;
  }

  let effectiveThrottle = input.throttle;
  if (
    input.gear === "D" &&
    input.cruiseTargetKmh &&
    input.brake < 0.05 &&
    input.throttle < 0.05
  ) {
    const targetMps = input.cruiseTargetKmh / 3.6;
    if (state.speed < targetMps - 0.3) {
      effectiveThrottle = Math.min(0.65, (targetMps - state.speed) * 0.25);
    }
  }

  // 2. Traction-Aware Acceleration, Braking & Smooth Hill-Hold on Estakada/Hills
  let accel = 0;
  const nitroActive = Boolean(input.nitro && input.gear === "D" && effectiveThrottle > 0.1);
  const effectiveMaxKmh = input.maxSpeedCapKmh
    ? Math.min(nitroActive ? spec.maxSpeedKmh * 1.22 : spec.maxSpeedKmh, input.maxSpeedCapKmh)
    : nitroActive
      ? spec.maxSpeedKmh * 1.22
      : spec.maxSpeedKmh;
  const fwdMaxMps = effectiveMaxKmh / 3.6;
  const tractionDriveCap = input.weather === "snow" ? 0.62 : input.weather === "rain" ? 0.85 : 1.0;
  const engineForce = spec.accelForce * tractionDriveCap * (nitroActive ? 1.48 : 1.0);
  const reverseForce = spec.accelForce * 0.72 * tractionDriveCap;

  if (input.gear === "D") {
    if (effectiveThrottle > 0.02) {
      accel +=
        effectiveThrottle *
        engineForce *
        (1 - Math.max(0, state.speed) / (fwdMaxMps + 4));
    } else if (state.speed >= 0 && state.speed < 2.2 && input.brake < 0.05) {
      accel += 1.45 * tractionDriveCap;
    }
  } else if (input.gear === "R") {
    if (effectiveThrottle > 0.02) {
      accel -=
        effectiveThrottle *
        reverseForce *
        (1 - Math.max(0, -state.speed) / (REVERSE_MAX_MPS + 2));
    } else if (state.speed <= 0 && state.speed > -1.7 && input.brake < 0.05) {
      accel -= 1.25 * tractionDriveCap;
    }
  } else if (input.gear === "P") {
    if (Math.abs(state.speed) > 0.01) {
      accel -= Math.sign(state.speed) * 18;
    } else {
      state.speed = 0;
    }
  }

  if (input.brake > 0.02 && Math.abs(state.speed) > 0.04) {
    accel -= Math.sign(state.speed) * input.brake * brakePower;
  } else if (input.brake > 0.02 && Math.abs(state.speed) <= 0.18) {
    state.speed = 0;
    accel = 0;
  }

  // Smooth Slope Gravity with Gentle D-gear Hill-Hold Assist when near standstill on an incline
  if (input.gear !== "P" && Math.abs(input.slopeGrade) > 0.004) {
    const gravityPull = input.slopeGrade * 9.81;
    const hillHoldActive =
      input.gear === "D" &&
      input.slopeGrade > 0.01 &&
      state.speed >= -0.05 &&
      state.speed < 0.9 &&
      effectiveThrottle < 0.08 &&
      input.weather !== "snow";
    accel -= hillHoldActive ? gravityPull * 0.28 : gravityPull;
  }

  if (Math.abs(state.speed) > 0.02) {
    const aero = ROAD_AERO_DRAG * state.speed * absSpeed;
    const roll = ROLLING_DRAG * (input.weather === "snow" ? 0.52 : input.weather === "rain" ? 0.78 : 1);
    accel -= Math.sign(state.speed) * (roll + aero);
  }

  const prevSpeed = state.speed;
  state.speed += accel * safeDt;

  if (
    prevSpeed !== 0 &&
    Math.sign(prevSpeed) !== Math.sign(state.speed) &&
    effectiveThrottle < 0.05 &&
    input.brake > 0.05
  ) {
    state.speed = 0;
  }

  if (input.gear === "P") {
    state.speed *= Math.max(0, 1 - safeDt * 14);
    if (Math.abs(state.speed) < 0.08) state.speed = 0;
  } else if (input.gear === "D") {
    state.speed = Math.max(-2.5, Math.min(fwdMaxMps, state.speed));
  } else if (input.gear === "R") {
    state.speed = Math.max(-REVERSE_MAX_MPS, Math.min(0.6, state.speed));
  } else {
    state.speed = Math.max(-REVERSE_MAX_MPS, Math.min(fwdMaxMps, state.speed));
  }

  // 3. Smooth Yaw-Rate Turning + Weather Lateral Skidding / Ice Understeer Physics
  const rawAngularVel =
    Math.abs(state.speed) > 0.02
      ? (state.speed / spec.wheelBase) * Math.tan(state.steerAngle)
      : 0;

  // Centripetal lateral demand vs tire road grip (snow glides wider on fast turns!)
  const centripetalG = Math.abs(state.speed * rawAngularVel) / 9.81;
  const gripLimitG = gripFactor * 0.72;
  const cornerOverload = Math.max(0, centripetalG - gripLimitG);
  const wheelSpinSlip =
    (input.weather === "snow" && ((input.brake > 0.55 && speedKmh > 20) || (effectiveThrottle > 0.7 && speedKmh > 12))) ||
    (input.weather === "rain" && input.brake > 0.85 && speedKmh > 34)
      ? Math.min(1, speedKmh / 48)
      : 0;

  const targetSkid = Math.min(1, cornerOverload * 2.1 + wheelSpinSlip * 0.65);
  state.skidIntensity += (targetSkid - state.skidIntensity) * Math.min(1, safeDt * 6.5);

  // On snow/rain understeer slightly widens the turning radius (realistic skid feel!)
  const understeerScale = 1 - Math.min(0.48, state.skidIntensity * (input.weather === "snow" ? 0.55 : 0.35));
  const yawBlend = input.weather === "snow" ? 4.4 : input.weather === "rain" ? 7.2 : 10.5;
  state.yawRate += (rawAngularVel * understeerScale - state.yawRate) * Math.min(1, safeDt * yawBlend);

  // Sideways drift slip push perpendicular to car heading when sliding on snow/wet
  const desiredLatSlip =
    state.skidIntensity > 0.06
      ? -Math.sign(state.steerAngle || 1) * Math.min(3.8, state.skidIntensity * absSpeed * 0.28)
      : 0;
  state.lateralSlipVel += (desiredLatSlip - state.lateralSlipVel) * Math.min(1, safeDt * 4.2);

  if (Math.abs(state.speed) > 0.02 || Math.abs(state.lateralSlipVel) > 0.04) {
    state.yaw += state.yawRate * safeDt;
    const dist = state.speed * safeDt;
    const latDist = state.lateralSlipVel * safeDt;
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    // Right perpendicular axis (+lat = slide outward from turn)
    const rightX = Math.cos(state.yaw);
    const rightZ = -Math.sin(state.yaw);

    const nextX = state.x + fwdX * dist + rightX * latDist;
    const nextZ = state.z + fwdZ * dist + rightZ * latDist;
    state.wheelSpin += dist / 0.34;

    const bound = input.worldBoundsHalf - 4;
    let blocked = false;
    let hitLabel: string | undefined;

    if (Math.abs(nextX) > bound || Math.abs(nextZ) > bound) {
      blocked = true;
      hitLabel = "Shahar chegarasi to‘sig‘i";
    } else {
      const carRadius = 1.05;
      for (const box of obstacles) {
        if (
          nextX + carRadius > box.minX &&
          nextX - carRadius < box.maxX &&
          nextZ + carRadius > box.minZ &&
          nextZ - carRadius < box.maxZ
        ) {
          blocked = true;
          hitLabel = box.label || "To‘siq bilan to‘qnashuv";
          break;
        }
      }
    }

    if (blocked) {
      const impactKmh = Math.round(absSpeed * 3.6);
      state.speed = -state.speed * 0.2;
      state.lateralSlipVel = 0;
      return {
        collided: true,
        impactSpeedKmh: impactKmh,
        hitLabel,
        speedKmh: Math.abs(state.speed) * 3.6,
        skidIntensity: state.skidIntensity,
        gripFactor,
        brakingDistM: (state.speed * state.speed) / (2 * brakePower),
      };
    }

    state.x = nextX;
    state.z = nextZ;
  } else {
    state.yawRate *= 0.8;
    state.lateralSlipVel *= 0.8;
    state.skidIntensity *= 0.85;
  }

  // 4. Smooth Terrain Height & Damped Pitch/Roll Suspension along Estakada & Hills
  const targetY = input.heightAt(state.x, state.z);
  state.y += (targetY - state.y) * Math.min(1, safeDt * 18);

  const clampedAccelPitch = Math.max(-0.035, Math.min(0.035, -accel * 0.002));
  const targetPitch = clampedAccelPitch - input.slopeGrade * 0.92;
  const targetRoll = Math.max(
    -0.048,
    Math.min(0.048, state.steerAngle * state.speed * 0.004)
  );
  state.pitchVel += (targetPitch - state.pitchVel) * Math.min(1, safeDt * 6.5);
  state.rollAngle += (targetRoll - state.rollAngle) * Math.min(1, safeDt * 7.2);

  return {
    collided: false,
    impactSpeedKmh: 0,
    speedKmh: Math.abs(state.speed) * 3.6,
    skidIntensity: state.skidIntensity,
    gripFactor,
    brakingDistM: Math.round(((state.speed * state.speed) / (2 * brakePower)) * 10) / 10,
  };
}

export function stepWalkerPhysics(
  walker: WalkerState,
  input: { forward: number; steerInput: number; worldBoundsHalf: number },
  obstacles: ObstacleBox[],
  dt: number
) {
  const safeDt = Math.min(dt, 0.05);
  if (Math.abs(input.steerInput) > 0.05) {
    walker.yaw += input.steerInput * 2.55 * safeDt;
  }
  const targetSpeed = input.forward * 4.6;
  walker.speed += (targetSpeed - walker.speed) * Math.min(1, safeDt * 11);

  if (Math.abs(walker.speed) > 0.04) {
    const step = walker.speed * safeDt;
    const nx = walker.x + Math.sin(walker.yaw) * step;
    const nz = walker.z + Math.cos(walker.yaw) * step;
    const bound = input.worldBoundsHalf - 3;

    let blocked = Math.abs(nx) > bound || Math.abs(nz) > bound;
    if (!blocked) {
      const r = 0.42;
      for (const box of obstacles) {
        if (
          nx + r > box.minX &&
          nx - r < box.maxX &&
          nz + r > box.minZ &&
          nz - r < box.maxZ
        ) {
          blocked = true;
          break;
        }
      }
    }
    if (!blocked) {
      walker.x = nx;
      walker.z = nz;
    } else {
      walker.speed = 0;
    }
    walker.walkPhase += Math.abs(step) * 3.8;
  }
}
