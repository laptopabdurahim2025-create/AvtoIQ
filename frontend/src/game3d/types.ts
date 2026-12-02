export type GearMode = "P" | "R" | "N" | "D";

export type SteeringStyle = "wheel" | "arrows" | "joystick";

export type CameraMode = "chase" | "cockpit" | "top";

export type DriveGameMode = "avtodrom" | "city" | "freeroam" | "race";

export type SignalState = "off" | "left" | "right" | "hazard";

export type WeatherMode = "clear" | "rain" | "snow" | "fog";

export type BuiltinVehicleId =
  | "cobalt"
  | "matiz"
  | "spark"
  | "byd"
  | "police"
  | "porsche"
  | "gtr"
  | "ferrari"
  | "concept";
export type VehicleId = string;

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  subtitle: string;
  badge: string;
  priceCoins: number;
  isPremium?: boolean;
  isCustom?: boolean;
  isSport?: boolean;
  maxSpeedKmh: number;
  accelForce: number;
  maxSteerRad: number;
  wheelBase: number;
  isElectric: boolean;
  isPolice: boolean;
  accentHex: string;
  description: string;
  modelUrl: string;
  licenseNote: string;
  targetDims: { width: number; height: number; length: number };
}

export interface CustomMapPropSpec {
  id: string;
  mode: string;
  category: string;
  label: string;
  modelUrl: string;
  x: number;
  z: number;
  y: number;
  rotY: number;
  scale: number;
  targetHeight: number;
}

export interface DriveControlsInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steerInput: number; // -1 (right) .. +1 (left)
  gear: GearMode;
  signal: SignalState;
  headlights: boolean;
  highBeam: boolean;
  wipersOn: boolean;
  horn: boolean;
  seatbelt: boolean;
  driverDoorOpen: boolean;
  allDoorsOpen: boolean;
  trunkOpen: boolean;
  sirenOn: boolean;
  nitro?: boolean;
  taxiMode?: boolean;
  isCockpit?: boolean;
  cruiseTargetKmh: number | null;
}

export interface ViolationEvent {
  id: string;
  code: string;
  title: string;
  penalty: number;
  timeLabel: string;
}

export interface MissionStage {
  id: string;
  title: string;
  hint: string;
  done: boolean;
}

export interface PickupItemState {
  id: string;
  kind: "coin" | "xp";
  x: number;
  z: number;
  collected: boolean;
}

export interface TrafficMiniPose {
  x: number;
  z: number;
  heading: number;
  kind?: "traffic" | "ambulance" | "racer" | "ghost";
}

export interface RaceHudState {
  countdownSec: number;
  lap: number;
  totalLaps: number;
  position: number;
  totalRacers: number;
  lapTimeSec: number;
  bestLapSec: number | null;
  finishedRace: boolean;
  ghostActive: boolean;
}

export interface TaxiHudState {
  enabled: boolean;
  status: "searching" | "boarding" | "driving" | "dropping" | "idle";
  fareCoins: number;
  passengersDelivered: number;
  hint: string | null;
  pickupX?: number;
  pickupZ?: number;
  dropoffX?: number;
  dropoffZ?: number;
}

export interface DriveHudSnapshot {
  speedKmh: number;
  speedLimitKmh: number;
  score: number;
  elapsedSec: number;
  stageIndex: number;
  stages: MissionStage[];
  violations: ViolationEvent[];
  latestToast: { text: string; tone: "ok" | "warn" | "bad" } | null;
  radarFlashMsg: string | null;
  finished: boolean;
  passed: boolean | null;
  trafficLightPhase: "green" | "yellow" | "red" | null;
  parkSensorDistM: number | null;
  carX: number;
  carZ: number;
  carYaw: number;
  steerAngleRad: number;
  vehicleId: VehicleId;
  isOnFoot: boolean;
  driverX: number;
  driverZ: number;
  nearCarDoor: boolean;
  nearInspector: boolean;
  inspectorMessage: string | null;
  sessionBonusCoins: number;
  sessionBonusXp: number;
  pickups: PickupItemState[];
  traffic: TrafficMiniPose[];
  weather?: WeatherMode;
  isSkidding?: boolean;
  slipAmount?: number;
  brakingDistM?: number;
  surfaceGripPct?: number;
  weatherCoachTip?: string | null;
  slopePct?: number;
  fuelPct?: number;
  refueling?: boolean;
  railwayClosed?: boolean;
  ambulanceNear?: boolean;
  strictSpeedCapKmh?: number | null;
  carHealthPct?: number;
  crashed?: boolean;
  crashReason?: string | null;
  nitroPct?: number;
  nitroActive?: boolean;
  raceState?: RaceHudState | null;
  taxiState?: TaxiHudState | null;
}
