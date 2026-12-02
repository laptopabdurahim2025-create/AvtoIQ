import {
  AlertTriangle,
  Award,
  Camera,
  Car,
  CheckCircle2,
  CloudFog,
  CloudRain,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Fuel,
  Gauge,
  Keyboard,
  MapPin,
  Medal,
  Moon,
  Mountain,
  Navigation,
  Package,
  Play,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Siren,
  Smartphone,
  Snowflake,
  Sparkles,
  Sun,
  Timer,
  TrainFront,
  Trophy,
  User,
  Video,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { DriveMiniMap } from "../components/DriveMiniMap";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { GarageModal } from "../components/GarageModal";
import { TouchDriveControls } from "../components/TouchDriveControls";
import { useAuth } from "../context/AuthContext";
import { createDriveWorld, type WorldController } from "../game3d/avtodromWorld";
import { driveAudio } from "../game3d/carAudio";
import {
  createInitialCarState,
  stepCarPhysics,
  stepWalkerPhysics,
  type CarPhysicsState,
  type WalkerState,
} from "../game3d/carPhysics";
import { loadCharacterRig, type CharacterRig } from "../game3d/characterLoader";
import type {
  CameraMode,
  CustomMapPropSpec,
  DriveControlsInput,
  DriveGameMode,
  DriveHudSnapshot,
  GearMode,
  SignalState,
  SteeringStyle,
  VehicleId,
  VehicleSpec,
  WeatherMode,
} from "../game3d/types";
import {
  buildMergedVehicleCatalog,
  getVehicleSpec,
  VEHICLE_CATALOG,
  type ServerCustomVehicleRow,
} from "../game3d/vehicleCatalog";
import { loadVehicleRig, type LoadedVehicleRig } from "../game3d/vehicleLoader";
import { api } from "../lib/api";
import type { TestQuestionItem } from "../types/api";

interface DriveLeaderboardRow {
  id: string;
  score: number;
  elapsedSec: number;
  vehicleName: string;
  quizCorrect: number;
  quizTotal: number;
  user: { id: string; name: string; avatar: string | null };
}

function detectTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(pointer: coarse)").matches ||
    window.innerWidth < 900
  );
}

export function Drive3DPage() {
  const { user, refreshUser } = useAuth();
  const mountRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<DriveGameMode>("avtodrom");
  const [cameraMode, setCameraMode] = useState<CameraMode>("chase");
  const [steeringStyle, setSteeringStyle] = useState<SteeringStyle>("wheel");
  // Default touch controls OFF on desktop PC so screen stays clean & uncluttered; ON on phones/tablets
  const [showTouchHud, setShowTouchHud] = useState<boolean>(() => detectTouchDevice());
  const [isNight, setIsNight] = useState(false);
  const [weather, setWeather] = useState<WeatherMode>("clear");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [rearMirrorForced, setRearMirrorForced] = useState(false);
  const [runSeed, setRunSeed] = useState(0);
  const [modelReady, setModelReady] = useState(false);

  // Dynamic Catalog & Map Props loaded from Admin 3D Studio CMS
  const [vehiclesCatalog, setVehiclesCatalog] = useState<VehicleSpec[]>(VEHICLE_CATALOG);
  const vehiclesCatalogRef = useRef<VehicleSpec[]>(VEHICLE_CATALOG);
  const customPropsRef = useRef<CustomMapPropSpec[]>([]);

  // Mobile portrait orientation guard
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [portraitDismissed, setPortraitDismissed] = useState(false);

  // Garage, Paint, Plate & Vehicle selection
  const [garageOpen, setGarageOpen] = useState(false);
  const [selectedCarId, setSelectedCarId] = useState<VehicleId>("cobalt");
  const [customPaintHex, setCustomPaintHex] = useState<string | null>(() => {
    try {
      return localStorage.getItem("avtoiq_car_paint") || null;
    } catch {
      return null;
    }
  });
  const [plateText, setPlateText] = useState<string>(() => {
    try {
      return localStorage.getItem("avtoiq_car_plate") || "01 A 777 AA";
    } catch {
      return "01 A 777 AA";
    }
  });
  const [unlockedCustomIds, setUnlockedCustomIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("avtoiq_unlocked_cars");
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Discrete car & feature switches
  const [gear, setGear] = useState<GearMode>("P");
  const [signal, setSignal] = useState<SignalState>("off");
  const [headlights, setHeadlights] = useState(false);
  const [highBeam, setHighBeam] = useState(false);
  const [wipersOn, setWipersOn] = useState(false);
  const [seatbelt, setSeatbelt] = useState(false);
  const [driverDoorOpen, setDriverDoorOpen] = useState(false);
  const [allDoorsOpen, setAllDoorsOpen] = useState(false);
  const [trunkOpen, setTrunkOpen] = useState(false);
  const [sirenOn, setSirenOn] = useState(false);
  const [cruiseOn, setCruiseOn] = useState(false);
  const [taxiMode, setTaxiMode] = useState(false);
  const [nitroHeld, setNitroHeld] = useState(false);
  const [walkNotice, setWalkNotice] = useState<string | null>(null);

  // Live Auto-Pause YHQ Quiz Modal State
  const [pausedQuiz, setPausedQuiz] = useState<{
    loading: boolean;
    question: TestQuestionItem | null;
    selected: "A" | "B" | "C" | "D" | null;
    result: {
      isCorrect: boolean;
      correctOption: "A" | "B" | "C" | "D";
      explanation: string;
    } | null;
  } | null>(null);
  const pausedRef = useRef(false);
  const quizFetchingRef = useRef(false);
  const quizStatsRef = useRef({ correct: 0, total: 0 });

  // Leaderboard Modal State
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardRows, setLeaderboardRows] = useState<DriveLeaderboardRow[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const recordSavedRef = useRef(false);

  // Touch visual states
  const [touchSteer, setTouchSteer] = useState(0);
  const [throttleDown, setThrottleDown] = useState(false);
  const [brakeDown, setBrakeDown] = useState(false);

  // Mouse / Touch free-look camera orbit & cockpit head look (pitch + yaw + chase zoom)
  const lookOrbitRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    yawOffset: 0,
    pitchOffset: 0,
    chaseZoomOffset: 0,
    idleTimer: 0,
  });

  const envRefs = useRef<{
    scene: THREE.Scene;
    hemi: THREE.HemisphereLight;
    dir: THREE.DirectionalLight;
    world: WorldController;
  } | null>(null);

  const simRef = useRef<{
    scene: THREE.Scene;
    carState: CarPhysicsState;
    walkerState: WalkerState;
    isOnFoot: boolean;
    vehicleRig: LoadedVehicleRig | null;
    driverRig: CharacterRig | null;
    world: WorldController;
  } | null>(null);

  const [hud, setHud] = useState<DriveHudSnapshot>({
    speedKmh: 0,
    speedLimitKmh: 40,
    score: 100,
    elapsedSec: 0,
    stageIndex: 0,
    stages: [],
    violations: [],
    latestToast: null,
    radarFlashMsg: null,
    finished: false,
    passed: null,
    trafficLightPhase: null,
    parkSensorDistM: null,
    carX: -44,
    carZ: -56,
    carYaw: 0,
    steerAngleRad: 0,
    vehicleId: "cobalt",
    isOnFoot: false,
    driverX: -44,
    driverZ: -56,
    nearCarDoor: true,
    nearInspector: false,
    inspectorMessage: null,
    sessionBonusCoins: 0,
    sessionBonusXp: 0,
    pickups: [],
    traffic: [],
    weather: "clear",
    isSkidding: false,
    slipAmount: 0,
    brakingDistM: 0,
    surfaceGripPct: 100,
    weatherCoachTip: null,
    slopePct: 0,
    fuelPct: 100,
    refueling: false,
    railwayClosed: false,
    ambulanceNear: false,
    strictSpeedCapKmh: null,
    carHealthPct: 100,
    crashed: false,
    crashReason: null,
    nitroPct: 100,
    nitroActive: false,
    raceState: null,
    taxiState: null,
  });

  const controlsRef = useRef<DriveControlsInput>({
    throttle: 0,
    brake: 0,
    steerInput: 0,
    gear: "P",
    signal: "off",
    headlights: false,
    highBeam: false,
    wipersOn: false,
    horn: false,
    seatbelt: false,
    driverDoorOpen: false,
    allDoorsOpen: false,
    trunkOpen: false,
    sirenOn: false,
    cruiseTargetKmh: null,
    nitro: false,
    taxiMode: false,
    isCockpit: false,
  });
  const cameraModeRef = useRef<CameraMode>("chase");
  const rearMirrorRef = useRef(false);
  const weatherRef = useRef<WeatherMode>("clear");
  const selectedCarRef = useRef<VehicleId>("cobalt");
  const soundEnabledRef = useRef(true);
  const nitroHeldRef = useRef(false);
  const taxiModeRef = useRef(false);
  const crashShakeRef = useRef(0);
  const lockRaceStartRef = useRef(false);
  const crashedRef = useRef(false);
  const taxiForceDoorsRef = useRef(false);
  const taxiForceTrunkRef = useRef(false);
  const nitroActiveRef = useRef(false);
  const doorWalkAnimRef = useRef<{
    phase: "none" | "exiting" | "entering";
    progress: number;
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
  }>({ phase: "none", progress: 0, startX: 0, startZ: 0, endX: 0, endZ: 0 });
  const keyStateRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const touchInputRef = useRef({
    throttle: 0,
    brake: 0,
    steer: 0,
  });
  const rewardedRef = useRef(false);
  const syncedBonusCoinsRef = useRef(0);
  const syncedBonusXpRef = useRef(0);
  const askedQuizIdsRef = useRef<number[]>([]);

  // Keep user & refreshUser in refs so Three.js scene NEVER tears down & resets to Start on coin/quiz reward!
  const userRef = useRef(user);
  const refreshUserRef = useRef(refreshUser);
  useEffect(() => {
    userRef.current = user;
    refreshUserRef.current = refreshUser;
  }, [user, refreshUser]);

  const fetchNextRandomQuiz = useCallback((topic?: string) => {
    if (quizFetchingRef.current || pausedRef.current) return;
    pausedRef.current = true;
    quizFetchingRef.current = true;
    keyStateRef.current = { up: false, down: false, left: false, right: false };
    touchInputRef.current.throttle = 0;
    touchInputRef.current.brake = 0;
    setPausedQuiz({ loading: true, question: null, selected: null, result: null });

    const params = new URLSearchParams();
    if (topic) params.set("topic", topic);
    if (askedQuizIdsRef.current.length > 0) {
      params.set("exclude", askedQuizIdsRef.current.join(","));
    }

    void api
      .get(`/drive3d/quiz?${params.toString()}`)
      .then(({ data }) => {
        if (data?.question?.id) {
          askedQuizIdsRef.current = [
            ...askedQuizIdsRef.current.slice(-300),
            Number(data.question.id),
          ];
        }
        setPausedQuiz({
          loading: false,
          question: data.question,
          selected: null,
          result: null,
        });
      })
      .catch(() => {
        pausedRef.current = false;
        setPausedQuiz(null);
      })
      .finally(() => {
        quizFetchingRef.current = false;
      });
  }, []);

  useEffect(() => {
    document.title = "AvtoIQ Drive 3D — Realistik YHQ Simulyator";
  }, []);

  // Load Admin 3D Studio config (custom GLB cars & custom map props)
  useEffect(() => {
    let active = true;
    void api
      .get("/drive3d/config")
      .then(({ data }) => {
        if (!active) return;
        const rows: ServerCustomVehicleRow[] = data.customVehicles || [];
        const merged = buildMergedVehicleCatalog(rows);
        vehiclesCatalogRef.current = merged;
        setVehiclesCatalog(merged);
        const props: CustomMapPropSpec[] = data.customProps || [];
        customPropsRef.current = props;
        if (props.length > 0) {
          setRunSeed((s) => s + 1);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      if (customPaintHex) localStorage.setItem("avtoiq_car_paint", customPaintHex);
      else localStorage.removeItem("avtoiq_car_paint");
    } catch {}
  }, [customPaintHex]);

  useEffect(() => {
    try {
      localStorage.setItem("avtoiq_car_plate", plateText);
    } catch {}
  }, [plateText]);

  const customPaintRef = useRef<string | null>(customPaintHex);
  const plateTextRef = useRef<string>(plateText);
  useEffect(() => {
    customPaintRef.current = customPaintHex;
    plateTextRef.current = plateText;
  }, [customPaintHex, plateText]);

  // Orientation watch: remind portrait mobile players to rotate horizontally!
  useEffect(() => {
    const checkOrient = () => {
      const portrait = window.innerWidth < 820 && window.innerHeight > window.innerWidth;
      setIsPortraitMobile(portrait);
      if (!portrait) setPortraitDismissed(false);
    };
    checkOrient();
    window.addEventListener("resize", checkOrient);
    window.addEventListener("orientationchange", checkOrient);
    return () => {
      window.removeEventListener("resize", checkOrient);
      window.removeEventListener("orientationchange", checkOrient);
    };
  }, []);

  const requestLandscapeLock = async () => {
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) await el.requestFullscreen();
      const ori = (screen as unknown as { orientation?: { lock?: (m: string) => Promise<void> } }).orientation;
      if (ori?.lock) await ori.lock("landscape");
    } catch {
      setPortraitDismissed(true);
    }
  };

  useEffect(() => {
    cameraModeRef.current = cameraMode;
    lookOrbitRef.current.yawOffset = 0;
    lookOrbitRef.current.pitchOffset = 0;
  }, [cameraMode]);

  useEffect(() => {
    rearMirrorRef.current = rearMirrorForced;
  }, [rearMirrorForced]);

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  useEffect(() => {
    selectedCarRef.current = selectedCarId;
    setDriverDoorOpen(false);
    setAllDoorsOpen(false);
    setTrunkOpen(false);
    if (!getVehicleSpec(selectedCarId, vehiclesCatalogRef.current).isPolice) {
      setSirenOn(false);
      driveAudio.stopSiren();
    }
  }, [selectedCarId]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    driveAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (sirenOn && getVehicleSpec(selectedCarId, vehiclesCatalogRef.current).isPolice && soundEnabled) {
      driveAudio.startSiren();
    } else {
      driveAudio.stopSiren();
    }
  }, [sirenOn, selectedCarId, soundEnabled]);

  useEffect(() => {
    taxiModeRef.current = taxiMode;
    controlsRef.current.gear = gear;
    controlsRef.current.signal = signal;
    controlsRef.current.headlights = headlights;
    controlsRef.current.highBeam = highBeam;
    controlsRef.current.wipersOn = wipersOn;
    controlsRef.current.seatbelt = seatbelt;
    controlsRef.current.driverDoorOpen = driverDoorOpen;
    controlsRef.current.allDoorsOpen = allDoorsOpen;
    controlsRef.current.trunkOpen = trunkOpen;
    controlsRef.current.sirenOn = sirenOn;
    controlsRef.current.taxiMode = taxiMode;
    controlsRef.current.isCockpit = cameraMode === "cockpit";
    controlsRef.current.cruiseTargetKmh = cruiseOn ? hud.speedLimitKmh : null;
  }, [
    gear,
    signal,
    headlights,
    highBeam,
    wipersOn,
    seatbelt,
    driverDoorOpen,
    allDoorsOpen,
    trunkOpen,
    sirenOn,
    taxiMode,
    cameraMode,
    cruiseOn,
    hud.speedLimitKmh,
  ]);

  const showNotice = useCallback((msg: string) => {
    setWalkNotice(msg);
    window.setTimeout(() => {
      setWalkNotice((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  const toggleSignal = useCallback((target: "left" | "right" | "hazard") => {
    setSignal((prev) => (prev === target ? "off" : target));
  }, []);

  const toggleDriverDoor = useCallback(() => {
    if (simRef.current?.vehicleRig && !simRef.current.vehicleRig.hasAnimatedDoors) {
      showNotice("Bu 3D modelda eshiklar kuzov bilan birlashtirilgan (Matiz va Cobalt da ochiladi)");
      return;
    }
    setDriverDoorOpen((prev) => {
      const next = !prev;
      driveAudio.playDoorSound(next);
      return next;
    });
  }, [showNotice]);

  const toggleAllDoors = useCallback(() => {
    if (simRef.current?.vehicleRig && !simRef.current.vehicleRig.hasAnimatedDoors) {
      showNotice("Bu 3D modelda eshiklar kuzov bilan birlashtirilgan (Matiz va Cobalt da ochiladi)");
      return;
    }
    setAllDoorsOpen((prev) => {
      const next = !prev;
      setDriverDoorOpen(next);
      driveAudio.playDoorSound(next);
      return next;
    });
  }, [showNotice]);

  const toggleTrunk = useCallback(() => {
    if (simRef.current?.vehicleRig && !simRef.current.vehicleRig.hasAnimatedTrunk) {
      showNotice("Bu 3D modelda bagaj kuzov bilan birlashtirilgan (Daewoo Matiz da bagaj va kapot ochiladi)");
      return;
    }
    setTrunkOpen((prev) => {
      const next = !prev;
      driveAudio.playDoorSound(next);
      return next;
    });
  }, [showNotice]);

  const toggleWalkMode = useCallback(() => {
    const sim = simRef.current;
    if (!sim || doorWalkAnimRef.current.phase !== "none") return;

    if (!sim.isOnFoot) {
      const kmh = Math.abs(sim.carState.speed) * 3.6;
      if (kmh > 5) {
        showNotice("Avval mashinani to‘liq to‘xtating (< 5 km/s)!");
        return;
      }
      sim.carState.speed = 0;
      if (mode !== "race" && controlsRef.current.gear !== "P") {
        showNotice("Mashinadan P (Parkovka) qo‘ymay tushdingiz — imtihon qoidasi: -5 ball!");
      }
      const seatX = sim.carState.x + Math.cos(sim.carState.yaw) * 0.55;
      const seatZ = sim.carState.z - Math.sin(sim.carState.yaw) * 0.55;
      const outX = sim.carState.x + Math.cos(sim.carState.yaw) * 1.8;
      const outZ = sim.carState.z - Math.sin(sim.carState.yaw) * 1.8;

      sim.isOnFoot = true;
      sim.walkerState.x = seatX;
      sim.walkerState.z = seatZ;
      sim.walkerState.yaw = Math.atan2(outX - seatX, outZ - seatZ);
      sim.walkerState.speed = 0;
      setDriverDoorOpen(true);
      driveAudio.playDoorSound(true);
      doorWalkAnimRef.current = {
        phase: "exiting",
        progress: 0,
        startX: seatX,
        startZ: seatZ,
        endX: outX,
        endZ: outZ,
      };
    } else {
      const dist = Math.hypot(
        sim.walkerState.x - sim.carState.x,
        sim.walkerState.z - sim.carState.z
      );
      if (dist > 4.4) {
        showNotice("Mashinaga chiqish uchun unga yaqinroq boring (< 4.4 m)!");
        return;
      }
      const seatX = sim.carState.x + Math.cos(sim.carState.yaw) * 0.52;
      const seatZ = sim.carState.z - Math.sin(sim.carState.yaw) * 0.52;
      setDriverDoorOpen(true);
      driveAudio.playDoorSound(true);
      doorWalkAnimRef.current = {
        phase: "entering",
        progress: 0,
        startX: sim.walkerState.x,
        startZ: sim.walkerState.z,
        endX: seatX,
        endZ: seatZ,
      };
    }
  }, [mode, showNotice]);

  const handleUnlockCustomCar = useCallback(
    (car: VehicleSpec) => {
      if (!car.isCustom || car.priceCoins <= 0) {
        setSelectedCarId(car.id);
        return;
      }
      setUnlockedCustomIds((prev) => {
        if (prev.includes(car.id)) return prev;
        const next = [...prev, car.id];
        try {
          localStorage.setItem("avtoiq_unlocked_cars", JSON.stringify(next));
        } catch {}
        return next;
      });
      setSelectedCarId(car.id);
      showNotice(`${car.name} muvaffaqiyatli ochildi!`);
    },
    [showNotice]
  );

  const openLeaderboard = useCallback(async () => {
    setLeaderboardOpen(true);
    setLeaderboardLoading(true);
    try {
      const { data } = await api.get(`/drive3d/leaderboard?mode=${mode}`);
      setLeaderboardRows(data.records || []);
    } catch {
      setLeaderboardRows([]);
    } finally {
      setLeaderboardLoading(false);
    }
  }, [mode]);

  const handleQuizSelect = useCallback(
    async (opt: "A" | "B" | "C" | "D") => {
      if (!pausedQuiz?.question || pausedQuiz.result) return;
      setPausedQuiz((prev) => (prev ? { ...prev, selected: opt } : prev));
      try {
        const { data } = await api.post("/drive3d/quiz/verify", {
          questionId: pausedQuiz.question.id,
          selectedAnswer: opt,
        });
        quizStatsRef.current.total += 1;
        if (data.isCorrect) quizStatsRef.current.correct += 1;
        simRef.current?.world.applyQuizOutcome(Boolean(data.isCorrect));
        if (data.wallet) void refreshUserRef.current();
        setPausedQuiz((prev) =>
          prev
            ? {
                ...prev,
                result: {
                  isCorrect: Boolean(data.isCorrect),
                  correctOption: data.correctOption,
                  explanation: data.explanation,
                },
              }
            : prev
        );
      } catch {
        pausedRef.current = false;
        setPausedQuiz(null);
      }
    },
    [pausedQuiz]
  );

  const handleQuizResume = useCallback(() => {
    pausedRef.current = false;
    setPausedQuiz(null);
  }, []);

  const resetRun = useCallback((nextMode?: DriveGameMode) => {
    const activeMode = nextMode || mode;
    if (nextMode) setMode(nextMode);
    rewardedRef.current = false;
    recordSavedRef.current = false;
    syncedBonusCoinsRef.current = 0;
    syncedBonusXpRef.current = 0;
    quizStatsRef.current = { correct: 0, total: 0 };
    askedQuizIdsRef.current = [];
    pausedRef.current = false;
    quizFetchingRef.current = false;
    lockRaceStartRef.current = false;
    crashedRef.current = false;
    crashShakeRef.current = 0;
    taxiForceDoorsRef.current = false;
    taxiForceTrunkRef.current = false;
    nitroActiveRef.current = false;
    nitroHeldRef.current = false;
    doorWalkAnimRef.current.phase = "none";
    setPausedQuiz(null);
    setGear(activeMode === "race" ? "D" : "P");
    if (activeMode === "race") {
      setTaxiMode(false);
      setHeadlights(true);
      setSeatbelt(true);
    } else {
      setHeadlights(false);
      setSeatbelt(false);
    }
    setSignal("off");
    setHighBeam(false);
    setWipersOn(false);
    setDriverDoorOpen(false);
    setAllDoorsOpen(false);
    setTrunkOpen(false);
    setSirenOn(false);
    setCruiseOn(false);
    setNitroHeld(false);
    setTouchSteer(0);
    lookOrbitRef.current.yawOffset = 0;
    lookOrbitRef.current.pitchOffset = 0;
    touchInputRef.current = { throttle: 0, brake: 0, steer: 0 };
    driveAudio.stopHorn();
    driveAudio.stopSiren();
    setRunSeed((s) => s + 1);
  }, [mode]);

  // PC Keyboard Controls + Camera Look Tilt (PageUp / R / Drag)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        pausedRef.current ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      driveAudio.unlockFromGesture();
      const code = e.code;
      if (code === "KeyW" || code === "ArrowUp") {
        e.preventDefault();
        keyStateRef.current.up = true;
      } else if (code === "KeyS" || code === "ArrowDown" || code === "Space") {
        e.preventDefault();
        keyStateRef.current.down = true;
      } else if (code === "KeyA" || code === "ArrowLeft") {
        e.preventDefault();
        keyStateRef.current.left = true;
      } else if (code === "KeyD" || code === "ArrowRight") {
        e.preventDefault();
        keyStateRef.current.right = true;
      } else if (code === "KeyQ") {
        toggleSignal("left");
      } else if (code === "KeyE") {
        toggleSignal("right");
      } else if (code === "KeyX") {
        toggleSignal("hazard");
      } else if (code === "KeyL") {
        setHeadlights((h) => !h);
      } else if (code === "KeyI") {
        setHighBeam((b) => !b);
      } else if (code === "KeyH") {
        setWipersOn((w) => !w);
      } else if (code === "KeyB") {
        setSeatbelt((s) => !s);
      } else if (code === "KeyO") {
        toggleDriverDoor();
      } else if (code === "KeyK") {
        toggleAllDoors();
      } else if (code === "KeyJ") {
        toggleTrunk();
      } else if (code === "KeyF") {
        toggleWalkMode();
      } else if (code === "KeyY") {
        fetchNextRandomQuiz();
      } else if (code === "KeyU") {
        if (getVehicleSpec(selectedCarRef.current, vehiclesCatalogRef.current).isPolice) {
          setSirenOn((s) => !s);
        }
      } else if (code === "KeyT") {
        setCruiseOn((c) => !c);
      } else if (code === "KeyG") {
        driveAudio.startHorn();
      } else if (code === "KeyV") {
        setRearMirrorForced((v) => !v);
      } else if (code === "KeyM") {
        setSoundEnabled((s) => !s);
      } else if (code === "Digit1") {
        setGear("P");
      } else if (code === "Digit2") {
        setGear("R");
      } else if (code === "Digit3") {
        setGear("N");
      } else if (code === "Digit4") {
        setGear("D");
      } else if (code === "KeyC") {
        setCameraMode((prev) =>
          prev === "chase" ? "cockpit" : prev === "cockpit" ? "top" : "chase"
        );
      } else if (code === "ShiftLeft" || code === "ShiftRight") {
        nitroHeldRef.current = true;
        setNitroHeld(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === "KeyW" || code === "ArrowUp") keyStateRef.current.up = false;
      else if (code === "KeyS" || code === "ArrowDown" || code === "Space")
        keyStateRef.current.down = false;
      else if (code === "KeyA" || code === "ArrowLeft") keyStateRef.current.left = false;
      else if (code === "KeyD" || code === "ArrowRight") keyStateRef.current.right = false;
      else if (code === "KeyG") driveAudio.stopHorn();
      else if (code === "ShiftLeft" || code === "ShiftRight") {
        nitroHeldRef.current = false;
        setNitroHeld(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      driveAudio.stopHorn();
      driveAudio.stopSiren();
      driveAudio.stopEngine();
    };
  }, [toggleSignal, toggleDriverDoor, toggleAllDoors, toggleTrunk, toggleWalkMode, fetchNextRandomQuiz]);

  // Swap 3D vehicle GLB cleanly when user picks another car, paint, or UZ license plate
  useEffect(() => {
    const sim = simRef.current;
    if (!sim) return;
    let cancelled = false;
    setModelReady(false);

    const spec = getVehicleSpec(selectedCarId, vehiclesCatalog);
    void loadVehicleRig(selectedCarId, {
      spec,
      customPaintHex,
      plateText,
    }).then((newRig) => {
      if (cancelled || !simRef.current) return;
      if (simRef.current.vehicleRig) {
        simRef.current.scene.remove(simRef.current.vehicleRig.root);
      }
      newRig.root.position.set(
        simRef.current.carState.x,
        simRef.current.carState.y,
        simRef.current.carState.z
      );
      newRig.root.rotation.y = simRef.current.carState.yaw;
      simRef.current.scene.add(newRig.root);
      simRef.current.vehicleRig = newRig;
      setModelReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedCarId, customPaintHex, plateText, vehiclesCatalog, runSeed]);

  // Three.js Engine Lifecycle (Realistic PBR + IBL + Bloom + Sky + Mouse Look!)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(isNight ? 0x0b1529 : 0xc6dff2, isNight ? 0.0032 : 0.00085);

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;
    const camera = new THREE.PerspectiveCamera(62, width / height, 0.15, 700);
    const rearCam = new THREE.PerspectiveCamera(82, 2.0, 0.2, 180);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.72;

    // Gentle Physical IBL Environment Map for clean glass & car paint reflections without washout
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(
      isNight ? 0x94a3b8 : 0xdbeafe,
      isNight ? 0x1e293b : 0x3f6212,
      isNight ? 0.45 : 0.58
    );
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(
      isNight ? 0xc7d2fe : 0xfff8e7,
      isNight ? 0.8 : 1.38
    );
    dirLight.position.set(42, 68, 34);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 210;
    dirLight.shadow.camera.left = -70;
    dirLight.shadow.camera.right = 70;
    dirLight.shadow.camera.top = 70;
    dirLight.shadow.camera.bottom = -70;
    scene.add(dirLight);
    scene.add(dirLight.target);

    const world: WorldController = createDriveWorld(scene, mode, customPropsRef.current);
    world.setEnvironmentLook(isNight, weather);
    envRefs.current = { scene, hemi: hemiLight, dir: dirLight, world };

    const carState = createInitialCarState(
      world.spawnPose.x,
      world.spawnPose.z,
      world.spawnPose.yaw
    );
    const walkerState: WalkerState = {
      x: world.spawnPose.x + 1.65,
      z: world.spawnPose.z,
      yaw: 0,
      speed: 0,
      walkPhase: 0,
    };

    simRef.current = {
      scene,
      carState,
      walkerState,
      isOnFoot: false,
      vehicleRig: null,
      driverRig: null,
      world,
    };

    let disposed = false;
    void loadVehicleRig(selectedCarRef.current, {
      spec: getVehicleSpec(selectedCarRef.current, vehiclesCatalogRef.current),
      customPaintHex: customPaintRef.current,
      plateText: plateTextRef.current,
    }).then((rig) => {
      if (disposed || !simRef.current) return;
      rig.root.position.set(carState.x, carState.y, carState.z);
      rig.root.rotation.y = carState.yaw;
      scene.add(rig.root);
      simRef.current.vehicleRig = rig;
      setModelReady(true);
    });

    void loadCharacterRig("driver", 1.74).then((dRig) => {
      if (disposed || !simRef.current) return;
      dRig.root.visible = false;
      scene.add(dRig.root);
      simRef.current.driverRig = dRig;
    });

    const smoothCamPos = new THREE.Vector3(world.spawnPose.x, 3.6, world.spawnPose.z - 8.5);
    const smoothLookAt = new THREE.Vector3(world.spawnPose.x, 1.0, world.spawnPose.z + 5);

    const onResize = () => {
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let lastTs = performance.now();
    let elapsedTotal = 0;
    let hudTimer = 0;
    let lastBlinkOn = false;
    let prevHealth = 100;
    let rafId = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const sim = simRef.current;
      if (!sim) return;

      // Pause simulation cleanly while Live Auto-Pause YHQ Quiz Modal is open
      if (pausedRef.current) {
        driveAudio.updateEngineRpm(0, 0, false, false);
        renderer.setScissorTest(false);
        renderer.render(scene, camera);
        return;
      }

      elapsedTotal += dt;
      const timeSec = elapsedTotal;

      const blinkOn = Math.floor(timeSec * 4) % 2 === 0;
      if (controlsRef.current.signal !== "off" && blinkOn !== lastBlinkOn) {
        driveAudio.playBlinkerTick(blinkOn);
      }
      lastBlinkOn = blinkOn;

      const ks = keyStateRef.current;
      const ti = touchInputRef.current;
      const throttle = lockRaceStartRef.current || crashedRef.current ? 0 : Math.max(ks.up ? 1 : 0, ti.throttle);
      const brake = lockRaceStartRef.current || crashedRef.current ? 1 : Math.max(ks.down ? 1 : 0, ti.brake);
      let steerTarget = ti.steer;
      if (ks.left) steerTarget = 1;
      else if (ks.right) steerTarget = -1;

      controlsRef.current.throttle = throttle;
      controlsRef.current.brake = brake;
      controlsRef.current.steerInput = steerTarget;
      controlsRef.current.nitro =
        nitroHeldRef.current &&
        !lockRaceStartRef.current &&
        !crashedRef.current &&
        world.isNitroAvailable();
      controlsRef.current.isCockpit = cameraModeRef.current === "cockpit";

      const spec = getVehicleSpec(selectedCarRef.current, vehiclesCatalogRef.current);

      if (sim.isOnFoot) {
        const anim = doorWalkAnimRef.current;
        if (anim.phase !== "none") {
          anim.progress = Math.min(1, anim.progress + dt / 0.65);
          const t = anim.progress;
          sim.walkerState.x = THREE.MathUtils.lerp(anim.startX, anim.endX, t);
          sim.walkerState.z = THREE.MathUtils.lerp(anim.startZ, anim.endZ, t);
          sim.walkerState.yaw = Math.atan2(anim.endX - anim.startX, anim.endZ - anim.startZ);
          if (sim.driverRig) {
            sim.driverRig.root.visible = true;
            sim.driverRig.root.position.set(
              sim.walkerState.x,
              world.heightAt(sim.walkerState.x, sim.walkerState.z),
              sim.walkerState.z
            );
            sim.driverRig.root.rotation.y = sim.walkerState.yaw;
            sim.driverRig.updateAnimation(dt, 2.2, false);
          }
          if (anim.progress >= 1) {
            const finishedPhase = anim.phase;
            anim.phase = "none";
            setDriverDoorOpen(false);
            driveAudio.playDoorSound(false);
            if (finishedPhase === "entering") {
              sim.isOnFoot = false;
              if (sim.driverRig) sim.driverRig.root.visible = false;
            }
          }
        } else {
          const forward = throttle - brake;
          stepWalkerPhysics(
            sim.walkerState,
            { forward, steerInput: steerTarget, worldBoundsHalf: world.worldBoundsHalf },
            world.getObstacles(),
            dt
          );
          if (sim.driverRig) {
            sim.driverRig.root.visible = true;
            sim.driverRig.root.position.set(
              sim.walkerState.x,
              world.heightAt(sim.walkerState.x, sim.walkerState.z),
              sim.walkerState.z
            );
            sim.driverRig.root.rotation.y = sim.walkerState.yaw;
            sim.driverRig.updateAnimation(dt, sim.walkerState.speed, false);
          }
        }
        driveAudio.updateEngineRpm(0, 0, false, false);
      } else {
        if (sim.driverRig) sim.driverRig.root.visible = false;
        const phys = stepCarPhysics(
          sim.carState,
          {
            throttle,
            brake,
            steerInput: steerTarget,
            gear: controlsRef.current.gear,
            weather: weatherRef.current,
            slopeGrade: world.slopeAt(sim.carState.x, sim.carState.z, sim.carState.yaw),
            heightAt: world.heightAt,
            worldBoundsHalf: world.worldBoundsHalf,
            cruiseTargetKmh: controlsRef.current.cruiseTargetKmh,
            maxSpeedCapKmh: world.getMaxSpeedCapKmh(),
            nitro: controlsRef.current.nitro,
          },
          spec,
          world.getObstacles(),
          dt
        );
        if (phys.collided && phys.impactSpeedKmh >= 12) {
          world.notifyCrash(phys.impactSpeedKmh, phys.hitLabel, controlsRef.current.seatbelt);
          crashShakeRef.current = Math.min(
            0.68,
            Math.max(crashShakeRef.current, phys.impactSpeedKmh / 85)
          );
        }
        driveAudio.updateEngineRpm(
          Math.abs(sim.carState.speed) * 3.6,
          throttle,
          spec.isElectric,
          soundEnabledRef.current
        );
      }

      const focusX = sim.isOnFoot ? sim.walkerState.x : sim.carState.x;
      const focusZ = sim.isOnFoot ? sim.walkerState.z : sim.carState.z;
      const focusY = sim.isOnFoot
        ? world.heightAt(sim.walkerState.x, sim.walkerState.z)
        : sim.carState.y;

      dirLight.position.set(focusX + 42, 68, focusZ + 34);
      dirLight.target.position.set(focusX, focusY, focusZ);

      if (sim.vehicleRig) {
        sim.vehicleRig.root.position.set(sim.carState.x, sim.carState.y, sim.carState.z);
        sim.vehicleRig.root.rotation.set(0, sim.carState.yaw, 0);
        sim.vehicleRig.updateVisuals({
          steerAngle: sim.carState.steerAngle,
          wheelSpin: sim.carState.wheelSpin,
          pitchVel: sim.carState.pitchVel,
          rollAngle: sim.carState.rollAngle,
          braking: brake > 0.05 || controlsRef.current.gear === "P",
          reversing: controlsRef.current.gear === "R",
          gear: controlsRef.current.gear,
          headlights: controlsRef.current.headlights,
          highBeam: controlsRef.current.highBeam,
          wipersOn: controlsRef.current.wipersOn,
          signal: controlsRef.current.signal,
          driverDoorOpen: controlsRef.current.driverDoorOpen || taxiForceDoorsRef.current,
          allDoorsOpen: controlsRef.current.allDoorsOpen || taxiForceDoorsRef.current,
          trunkOpen: controlsRef.current.trunkOpen || taxiForceTrunkRef.current,
          sirenOn: controlsRef.current.sirenOn,
          isCockpit: cameraModeRef.current === "cockpit",
          nitroActive: nitroActiveRef.current,
          taxiMode: taxiModeRef.current,
          dt,
          timeSec,
        });
      }

      // Gently re-center camera orbit when actively driving after releasing mouse drag
      const orb = lookOrbitRef.current;
      if (!orb.dragging) {
        orb.idleTimer += dt;
        if (orb.idleTimer > 2.4 && Math.abs(sim.carState.speed) > 1.8) {
          orb.yawOffset *= Math.max(0, 1 - dt * 1.4);
          orb.pitchOffset *= Math.max(0, 1 - dt * 1.4);
        }
      } else {
        orb.idleTimer = 0;
      }

      const fwdX = Math.sin(sim.carState.yaw);
      const fwdZ = Math.cos(sim.carState.yaw);
      const activeCam = cameraModeRef.current;

      // Subtle Speed FOV Warp for dynamic speed sensation
      const targetFov = activeCam === "cockpit" ? 68 : Math.min(72, 60 + Math.abs(sim.carState.speed) * 0.25);
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
        camera.updateProjectionMatrix();
      }

      if (sim.isOnFoot) {
        const wYaw = sim.walkerState.yaw + orb.yawOffset;
        const wFwdX = Math.sin(wYaw);
        const wFwdZ = Math.cos(wYaw);
        const pitchH = 2.1 + orb.pitchOffset * 1.8;
        const desired = new THREE.Vector3(
          sim.walkerState.x - wFwdX * 3.8,
          focusY + Math.max(0.8, pitchH),
          sim.walkerState.z - wFwdZ * 3.8
        );
        const lookGoal = new THREE.Vector3(
          sim.walkerState.x + wFwdX * 2.5,
          focusY + 1.3 + orb.pitchOffset * 2.5,
          sim.walkerState.z + wFwdZ * 2.5
        );
        smoothCamPos.lerp(desired, Math.min(1, dt * 8));
        smoothLookAt.lerp(lookGoal, Math.min(1, dt * 10));
        camera.position.copy(smoothCamPos);
        camera.lookAt(smoothLookAt);
      } else if (activeCam === "cockpit" && sim.vehicleRig) {
        const worldCockpit = new THREE.Vector3();
        sim.vehicleRig.cockpitAnchor.getWorldPosition(worldCockpit);
        camera.position.copy(worldCockpit);

        // Cockpit Free Look: mouse drag looks left/right AND UP/DOWN over dashboard!
        const lookYaw = sim.carState.yaw + orb.yawOffset;
        const lookPitchY = worldCockpit.y + orb.pitchOffset * 14.0 - 0.15;
        camera.lookAt(
          worldCockpit.x + Math.sin(lookYaw) * 16,
          lookPitchY,
          worldCockpit.z + Math.cos(lookYaw) * 16
        );
      } else if (activeCam === "top") {
        const desired = new THREE.Vector3(
          sim.carState.x,
          sim.carState.y + 42 + orb.chaseZoomOffset * 2,
          sim.carState.z - 8
        );
        smoothCamPos.lerp(desired, Math.min(1, dt * 6));
        camera.position.copy(smoothCamPos);
        camera.lookAt(sim.carState.x, sim.carState.y, sim.carState.z + 2);
      } else {
        const isReversing = controlsRef.current.gear === "R";
        const orbitYaw = sim.carState.yaw + orb.yawOffset;
        const oFwdX = Math.sin(orbitYaw);
        const oFwdZ = Math.cos(orbitYaw);
        const baseBack = (isReversing ? 8.6 : 7.5) + orb.chaseZoomOffset;
        const baseUp = (isReversing ? 3.95 : 3.25) + orb.pitchOffset * 3.8;
        const desired = new THREE.Vector3(
          sim.carState.x - oFwdX * Math.max(4.5, baseBack),
          sim.carState.y + Math.max(1.25, baseUp),
          sim.carState.z - oFwdZ * Math.max(4.5, baseBack)
        );
        const lookGoal = new THREE.Vector3(
          sim.carState.x + oFwdX * (isReversing ? 1.5 : 5.5),
          sim.carState.y + 0.92 + orb.pitchOffset * 1.4,
          sim.carState.z + oFwdZ * (isReversing ? 1.5 : 5.5)
        );
        smoothCamPos.lerp(desired, Math.min(1, dt * 7));
        smoothLookAt.lerp(lookGoal, Math.min(1, dt * 9));
        camera.position.copy(smoothCamPos);
        camera.lookAt(smoothLookAt);
      }

      const res = world.update(
        sim.carState,
        sim.walkerState,
        sim.isOnFoot,
        controlsRef.current,
        dt,
        timeSec
      );

      lockRaceStartRef.current = res.lockRaceStart;
      crashedRef.current = res.crashed;
      taxiForceDoorsRef.current = res.forceOpenDoors;
      taxiForceTrunkRef.current = res.forceOpenTrunk;
      nitroActiveRef.current = res.nitroActive;
      if (res.carHealthPct < prevHealth) {
        crashShakeRef.current = Math.max(
          crashShakeRef.current,
          Math.min(0.65, (prevHealth - res.carHealthPct) / 38)
        );
      }
      prevHealth = res.carHealthPct;

      if (res.quizTriggerTopic && !quizFetchingRef.current && !pausedRef.current) {
        fetchNextRandomQuiz(res.quizTriggerTopic);
      }

      if (
        res.sessionBonusCoins > syncedBonusCoinsRef.current ||
        res.sessionBonusXp > syncedBonusXpRef.current
      ) {
        const deltaCoins = res.sessionBonusCoins - syncedBonusCoinsRef.current;
        const deltaXp = res.sessionBonusXp - syncedBonusXpRef.current;
        syncedBonusCoinsRef.current = res.sessionBonusCoins;
        syncedBonusXpRef.current = res.sessionBonusXp;
        if (userRef.current) {
          void api
            .post("/user/drive-reward", {
              mode: "pickup",
              earnedXp: Math.max(1, deltaXp),
              earnedCoins: Math.max(1, deltaCoins),
            })
            .then(() => refreshUserRef.current())
            .catch(() => {});
        }
      }

      if (res.finished && res.passed && !rewardedRef.current) {
        rewardedRef.current = true;
        if (userRef.current) {
          void api
            .post("/user/drive-reward", {
              mode,
              earnedXp: 40,
              earnedCoins: 25,
            })
            .then(() => refreshUserRef.current())
            .catch(() => {});
        }
      }

      if (res.finished && !recordSavedRef.current && userRef.current) {
        recordSavedRef.current = true;
        void api
          .post("/drive3d/records", {
            mode,
            vehicleId: spec.id,
            vehicleName: spec.name,
            score: res.score,
            elapsedSec: Math.max(1, Math.round(res.elapsedSec)),
            passed: Boolean(res.passed),
            violationsCount: res.violations.length,
            quizCorrect: quizStatsRef.current.correct,
            quizTotal: quizStatsRef.current.total,
          })
          .catch(() => {});
      }

      hudTimer += dt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        const nearCarDoor =
          Math.hypot(
            sim.walkerState.x - sim.carState.x,
            sim.walkerState.z - sim.carState.z
          ) <= 4.4;

        setHud({
          speedKmh: Math.round(Math.abs(sim.carState.speed) * 3.6),
          speedLimitKmh: res.activeSpeedLimit,
          score: res.score,
          elapsedSec: res.elapsedSec,
          stageIndex: res.stages.findIndex((s) => !s.done),
          stages: res.stages,
          violations: res.violations,
          latestToast: res.latestToast,
          radarFlashMsg: res.radarFlashMsg,
          finished: res.finished,
          passed: res.passed,
          trafficLightPhase: res.trafficLightPhase,
          parkSensorDistM: res.parkSensorDistM,
          carX: sim.carState.x,
          carZ: sim.carState.z,
          carYaw: sim.carState.yaw,
          steerAngleRad: sim.carState.steerAngle,
          vehicleId: selectedCarRef.current,
          isOnFoot: sim.isOnFoot,
          driverX: sim.walkerState.x,
          driverZ: sim.walkerState.z,
          nearCarDoor,
          nearInspector: res.nearInspector,
          inspectorMessage: res.inspectorMessage,
          sessionBonusCoins: res.sessionBonusCoins,
          sessionBonusXp: res.sessionBonusXp,
          pickups: res.pickups,
          traffic: res.traffic,
          weather: weatherRef.current,
          isSkidding: res.isSkidding,
          slipAmount: res.slipAmount,
          brakingDistM: res.brakingDistM,
          surfaceGripPct: res.surfaceGripPct,
          weatherCoachTip: res.weatherCoachTip,
          slopePct: res.slopePct,
          fuelPct: res.fuelPct,
          refueling: res.refueling,
          railwayClosed: res.railwayClosed,
          ambulanceNear: res.ambulanceNear,
          strictSpeedCapKmh: res.strictSpeedCapKmh,
          carHealthPct: res.carHealthPct,
          crashed: res.crashed,
          crashReason: res.crashReason,
          nitroPct: res.nitroPct,
          nitroActive: res.nitroActive,
          raceState: res.raceState,
          taxiState: res.taxiState,
        });
      }

      if (crashShakeRef.current > 0.004) {
        camera.position.x += (Math.random() - 0.5) * crashShakeRef.current;
        camera.position.y += (Math.random() - 0.5) * crashShakeRef.current * 0.7;
        camera.position.z += (Math.random() - 0.5) * crashShakeRef.current;
        crashShakeRef.current = Math.max(0, crashShakeRef.current - dt * 1.9);
      }

      const curW = container.clientWidth || width;
      const curH = container.clientHeight || height;
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, curW, curH);
      renderer.render(scene, camera);

      const showPip =
        !sim.isOnFoot &&
        (controlsRef.current.gear === "R" || rearMirrorRef.current) &&
        !res.finished &&
        sim.vehicleRig &&
        curW >= 540;
      if (showPip && sim.vehicleRig) {
        const pipW = 264;
        const pipH = 132;
        const pipX = Math.round((curW - pipW) / 2);
        const pipY = Math.max(12, curH - pipH - 14);

        const rearWorldPos = new THREE.Vector3();
        sim.vehicleRig.rearCameraAnchor.getWorldPosition(rearWorldPos);
        rearCam.position.copy(rearWorldPos);
        rearCam.lookAt(
          sim.carState.x - fwdX * 14,
          sim.carState.y + 0.35,
          sim.carState.z - fwdZ * 14
        );

        renderer.setScissorTest(true);
        renderer.setViewport(pipX, pipY, pipW, pipH);
        renderer.setScissor(pipX, pipY, pipW, pipH);
        renderer.clearDepth();
        renderer.render(scene, rearCam);
        renderer.setScissorTest(false);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      envRefs.current = null;
      simRef.current = null;
      world.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [mode, runSeed]);

  // Dynamic Day/Night, Rain, Snow & Fog Atmosphere update
  useEffect(() => {
    const refs = envRefs.current;
    if (!refs) return;
    const fogHex = isNight
      ? weather === "fog"
        ? 0x0f172a
        : 0x0b1529
      : weather === "fog"
        ? 0xdbe4ee
        : weather === "snow"
          ? 0xdce8f5
          : weather === "rain"
            ? 0x94a3b8
            : 0xc6dff2;
    const fogDensity =
      weather === "fog"
        ? isNight
          ? 0.014
          : 0.018
        : isNight
          ? 0.0032
          : weather === "snow"
            ? 0.0038
            : weather === "rain"
              ? 0.0034
              : 0.00085;

    refs.scene.fog = new THREE.FogExp2(fogHex, fogDensity);
    refs.hemi.color.setHex(
      isNight
        ? 0x94a3b8
        : weather === "snow" || weather === "fog"
          ? 0xe2e8f0
          : weather === "rain"
            ? 0xcbd5e1
            : 0xdbeafe
    );
    refs.hemi.groundColor.setHex(
      isNight ? 0x1e293b : weather === "snow" ? 0xcbd5e1 : 0x3f6212
    );
    refs.hemi.intensity = isNight
      ? 0.45
      : weather === "snow" || weather === "fog"
        ? 0.72
        : weather === "rain"
          ? 0.65
          : 0.58;
    refs.dir.color.setHex(isNight ? 0xc7d2fe : weather === "snow" ? 0xf1f5f9 : 0xfff8e7);
    refs.dir.intensity = isNight
      ? 0.8
      : weather === "fog"
        ? 0.88
        : weather === "snow"
          ? 1.05
          : weather === "rain"
            ? 0.95
            : 1.38;
    refs.world.setEnvironmentLook(isNight, weather);
  }, [isNight, weather]);

  const currentStage = hud.stages.find((s) => !s.done);
  const currentSpec = getVehicleSpec(selectedCarId, vehiclesCatalog);
  const rearPipActive = !hud.isOnFoot && (gear === "R" || rearMirrorForced) && !hud.finished;
  const steerBendPx = Math.max(-44, Math.min(44, -hud.steerAngleRad * 85));

  return (
    <div className="min-h-screen bg-mesh-light py-5 dark:bg-mesh-dark">
      {/* Mobile Portrait Rotation Prompt */}
      {isPortraitMobile && !portraitDismissed && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center text-white backdrop-blur-md">
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#2563EB] to-[#22D3EE] shadow-xl">
            <Smartphone className="h-10 w-10 animate-pulse rotate-90" />
          </div>
          <h2 className="flex items-center justify-center gap-2 text-xl font-extrabold">
            <RotateCcw className="h-5 w-5 text-[#22D3EE]" />
            <span>Telefonni gorizontal aylantiring</span>
          </h2>
          <p className="mt-2 max-w-xs text-sm text-slate-300">
            3D simulyator keng ekranda (albom / gorizontal ko‘rinishda) rul va pedallar bilan ancha qulay ishlaydi.
          </p>
          <button
            type="button"
            onClick={() => void requestLandscapeLock()}
            className="mt-5 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] px-6 py-3 text-sm font-extrabold text-white shadow-lg"
          >
            Gorizontal rejimga o‘tish
          </button>
          <button
            type="button"
            onClick={() => setPortraitDismissed(true)}
            className="mt-3 text-xs font-semibold text-slate-400 underline hover:text-slate-200"
          >
            Tik holatda davom etish
          </button>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        {/* Top Game Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm dark:border-slate-800 dark:bg-[#101B35]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#22D3EE] text-white shadow-md">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
                AvtoIQ Drive{" "}
                <span className="font-editorial italic font-normal text-[#2563EB] dark:text-[#22D3EE]">
                  3D Realistik
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentSpec.name} • {modelReady ? "Tayyor" : "Yuklanmoqda..."} • {vehiclesCatalog.length} ta mashina •{" "}
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{plateText}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-[#0B1224]">
              <button
                type="button"
                onClick={() => resetRun("avtodrom")}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                  mode === "avtodrom"
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Katta Avtodrom (5)
              </button>
              <button
                type="button"
                onClick={() => resetRun("city")}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                  mode === "city"
                    ? "bg-[#10B981] text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Shahar
              </button>
              <button
                type="button"
                onClick={() => resetRun("freeroam")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                  mode === "freeroam"
                    ? "bg-amber-500 text-slate-950 shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Ochiq Xarita</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!currentSpec.isSport) {
                    setSelectedCarId("porsche");
                  }
                  resetRun("race");
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                  mode === "race"
                    ? "bg-rose-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                <span>Poyga Arena</span>
              </button>
            </div>

            {mode !== "race" && (
              <button
                type="button"
                onClick={() => setTaxiMode((t) => !t)}
                title="Taksi buyurtmalari: mijoz yukini bagajga soladi va manzilga olib boradi"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                  taxiMode
                    ? "border-amber-400 bg-amber-400 text-slate-950 shadow-md shadow-amber-500/25"
                    : "border-amber-400/50 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
                }`}
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>{taxiMode ? "Taksi: FAOL" : "Taksi"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setGarageOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2 text-xs font-extrabold text-slate-950 shadow-sm transition hover:brightness-105"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Avtosalon</span>
            </button>

            <button
              type="button"
              onClick={() => void openLeaderboard()}
              title="Rekordlar & Reyting jadvali"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-50 px-2.5 py-2 text-xs font-extrabold text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <Medal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Rekordlar</span>
            </button>

            <button
              type="button"
              onClick={() => fetchNextRandomQuiz()}
              title="1200 ta YHQ bazasidan tasodifiy savol (Y)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-50 px-2.5 py-2 text-xs font-extrabold text-[#0284C7] hover:bg-cyan-100 dark:bg-cyan-950/40 dark:text-[#22D3EE]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Savol (Y)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setCameraMode((prev) =>
                  prev === "chase" ? "cockpit" : prev === "cockpit" ? "top" : "chase"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:border-[#2563EB] dark:border-slate-700 dark:bg-[#0B1224] dark:text-slate-200"
            >
              <Camera className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#22D3EE]" />
              {cameraMode === "chase" ? "Orqadan" : cameraMode === "cockpit" ? "Salon" : "Tepadan"} (C)
            </button>

            <button
              type="button"
              onClick={() => setRearMirrorForced((v) => !v)}
              title="Orqa kamera (V)"
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                rearPipActive
                  ? "border-[#22D3EE] bg-cyan-50 text-[#0284C7] dark:bg-cyan-950/60 dark:text-[#22D3EE]"
                  : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-[#0B1224] dark:text-slate-200"
              }`}
            >
              <Video className="h-3.5 w-3.5" />
            </button>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-[#0B1224]">
              {(
                [
                  { k: "clear", label: "Quyosh", Icon: Sun, cls: "bg-amber-400 text-slate-950" },
                  { k: "rain", label: "Yomg‘ir", Icon: CloudRain, cls: "bg-sky-500 text-white" },
                  { k: "snow", label: "Qor", Icon: Snowflake, cls: "bg-cyan-300 text-slate-950" },
                  { k: "fog", label: "Tuman", Icon: CloudFog, cls: "bg-slate-600 text-white" },
                ] as const
              ).map(({ k, label, Icon, cls }) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setWeather(k);
                    if ((k === "rain" || k === "snow") && !wipersOn) {
                      showNotice("Oyna tozalagich (Dvornik) ni H tugmasi bilan yoqing!");
                    }
                  }}
                  title={`${label} ob-havosi & xavfsizlik mashqi`}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-extrabold transition ${
                    weather === k
                      ? `${cls} shadow-sm`
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsNight((n) => !n)}
              title="Kunduzgi / Tungi"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-[#2563EB] dark:border-slate-700 dark:bg-[#0B1224] dark:text-slate-200"
            >
              {isNight ? (
                <Moon className="h-4 w-4 text-[#22D3EE]" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              title="Ovoz (M)"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-[#2563EB] dark:border-slate-700 dark:bg-[#0B1224] dark:text-slate-200"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-[#10B981]" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
            </button>

            <button
              type="button"
              onClick={() => setShowTouchHud((s) => !s)}
              title="Ekran ruli va pedallarini ko‘rsatish / berkitish"
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                showTouchHud
                  ? "border-[#2563EB] bg-blue-50 text-[#2563EB] dark:bg-blue-950/50 dark:text-[#22D3EE]"
                  : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-[#0B1224] dark:text-slate-200"
              }`}
            >
              {showTouchHud ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden xl:inline">Ekran Ruli</span>
            </button>

            <button
              type="button"
              onClick={() => resetRun()}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-[#2563EB]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Qayta
            </button>
          </div>
        </div>

        {/* 3D Canvas Stage with Drag Free-Look Camera & Scroll Zoom */}
        <div
          className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[#0B1224] shadow-2xl dark:border-cyan-500/20"
          onPointerDown={(e) => {
            driveAudio.unlockFromGesture();
            lookOrbitRef.current.dragging = true;
            lookOrbitRef.current.lastX = e.clientX;
            lookOrbitRef.current.lastY = e.clientY;
          }}
          onPointerMove={(e) => {
            const orb = lookOrbitRef.current;
            if (!orb.dragging) return;
            const dx = e.clientX - orb.lastX;
            const dy = e.clientY - orb.lastY;
            orb.lastX = e.clientX;
            orb.lastY = e.clientY;
            orb.yawOffset = Math.max(-2.4, Math.min(2.4, orb.yawOffset - dx * 0.0055));
            orb.pitchOffset = Math.max(-0.28, Math.min(0.85, orb.pitchOffset + dy * 0.0045));
          }}
          onPointerUp={() => {
            lookOrbitRef.current.dragging = false;
          }}
          onPointerCancel={() => {
            lookOrbitRef.current.dragging = false;
          }}
          onDoubleClick={() => {
            lookOrbitRef.current.yawOffset = 0;
            lookOrbitRef.current.pitchOffset = 0;
            lookOrbitRef.current.chaseZoomOffset = 0;
          }}
          onWheel={(e) => {
            lookOrbitRef.current.chaseZoomOffset = Math.max(
              -2.5,
              Math.min(7.5, lookOrbitRef.current.chaseZoomOffset + e.deltaY * 0.004)
            );
          }}
        >
          <div
            ref={mountRef}
            className="h-[540px] w-full cursor-grab touch-none select-none active:cursor-grabbing sm:h-[620px] lg:h-[670px]"
          />

          {/* Top-Left Clean Telemetry Strip */}
          <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-start gap-2 sm:left-4 sm:top-4">
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0B1224]/85 px-3.5 py-2 text-white shadow-lg backdrop-blur-md">
              <div>
                <p className="font-mono text-2xl font-black leading-none text-[#22D3EE]">
                  {hud.isOnFoot ? "PIYODA" : hud.speedKmh}
                </p>
                <p className="mt-0.5 text-[10px] font-bold uppercase text-slate-400">
                  {hud.isOnFoot ? "F -> O‘tirish" : "km/soat"}
                </p>
              </div>
              <div className="h-8 w-px bg-white/15" />
              <div className="text-center">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#2563EB] font-mono text-sm font-black text-white">
                  {hud.isOnFoot ? <User className="h-4 w-4" /> : gear}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#0B1224]/85 px-3.5 py-2 text-white shadow-lg backdrop-blur-md">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                {mode === "race" ? "Poyga holati" : "Imtihon bali"}
              </p>
              {mode === "race" && hud.raceState ? (
                <div className="flex items-center gap-2 font-mono text-sm font-black text-emerald-400">
                  <Flag className="h-3.5 w-3.5 text-rose-400" />
                  <span>
                    {hud.raceState.lap}/{hud.raceState.totalLaps}-aylana • #{hud.raceState.position}/
                    {hud.raceState.totalRacers}
                  </span>
                </div>
              ) : (
                <p
                  className={`font-mono text-xl font-black leading-tight ${
                    hud.score >= 80 ? "text-[#10B981]" : "text-rose-400"
                  }`}
                >
                  {hud.score} / 100
                </p>
              )}
            </div>

            {mode === "race" && hud.raceState ? (
              <div className="flex items-center gap-2 rounded-2xl border border-cyan-400/35 bg-[#0B1224]/88 px-3 py-2 text-xs text-white shadow-lg backdrop-blur-md">
                <Timer className="h-3.5 w-3.5 text-[#22D3EE]" />
                <div className="font-mono">
                  <p className="font-black leading-none text-[#22D3EE]">
                    {hud.raceState.lapTimeSec.toFixed(1)}s
                  </p>
                  <p className="mt-0.5 text-[9px] text-slate-400">
                    {hud.raceState.bestLapSec
                      ? `Rekord: ${hud.raceState.bestLapSec}s`
                      : hud.raceState.ghostActive
                        ? "Ghost FAOL"
                        : "1-aylana yozilmoqda"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-rose-600 bg-white font-mono text-sm font-black text-slate-900 shadow-lg">
                {hud.speedLimitKmh}
              </div>
            )}

            {/* Body Durability (Kuzov) & Nitro Gauges */}
            <div
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-extrabold shadow-lg backdrop-blur-md ${
                (hud.carHealthPct ?? 100) <= 35
                  ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200"
                  : "border-white/15 bg-[#0B1224]/85 text-white"
              }`}
            >
              <Gauge className="h-3.5 w-3.5 text-emerald-400" />
              <div>
                <p className="text-[9px] uppercase text-slate-400">Kuzov</p>
                <p className="font-mono text-xs font-black leading-none">
                  {hud.carHealthPct ?? 100}%
                </p>
              </div>
            </div>

            <div
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-extrabold shadow-lg backdrop-blur-md ${
                hud.nitroActive
                  ? "animate-pulse border-cyan-400 bg-cyan-950/90 text-cyan-200"
                  : "border-white/15 bg-[#0B1224]/85 text-white"
              }`}
            >
              <Flame
                className={`h-3.5 w-3.5 ${
                  hud.nitroActive ? "text-cyan-300" : "text-orange-400"
                }`}
              />
              <div>
                <p className="text-[9px] uppercase text-slate-400">Nitro (Shift)</p>
                <p className="font-mono text-xs font-black leading-none">
                  {hud.nitroPct ?? 100}%
                </p>
              </div>
            </div>

            {/* Fuel / EV Battery Gauge */}
            <div
              className={`pointer-events-auto flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-extrabold shadow-lg backdrop-blur-md ${
                hud.refueling
                  ? "animate-pulse border-emerald-400 bg-emerald-950/90 text-emerald-200"
                  : (hud.fuelPct ?? 100) <= 15
                    ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200"
                    : "border-white/15 bg-[#0B1224]/85 text-white"
              }`}
            >
              <Fuel className="h-3.5 w-3.5 text-amber-300" />
              <div>
                <p className="text-[9px] uppercase text-slate-400">
                  {currentSpec.isElectric ? "EV Batareya" : "Benzin"}
                </p>
                <p className="font-mono text-xs font-black leading-none">
                  {hud.fuelPct ?? 100}%
                </p>
              </div>
              {(hud.fuelPct ?? 100) <= 5 && (
                <button
                  type="button"
                  onClick={() => simRef.current?.world.emergencyRefuel()}
                  className="ml-1 inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2 py-1 text-[10px] font-black text-slate-950 hover:bg-amber-300"
                >
                  <Wrench className="h-3 w-3" />
                  Zapravka
                </button>
              )}
            </div>

            {hud.strictSpeedCapKmh && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-amber-400/60 bg-amber-950/90 px-3 py-2 text-xs font-extrabold text-amber-200 shadow-lg backdrop-blur-md">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                <span>Cheklov: {hud.strictSpeedCapKmh} km/s</span>
              </div>
            )}

            {Math.abs(hud.slopePct ?? 0) >= 2 && (
              <div className="flex items-center gap-1 rounded-2xl border border-amber-400/40 bg-[#0B1224]/85 px-2.5 py-2 text-xs font-extrabold text-amber-300 backdrop-blur-md">
                <Mountain className="h-3.5 w-3.5" />
                <span>
                  {(hud.slopePct ?? 0) > 0 ? `+${hud.slopePct}%` : `${hud.slopePct}%`}
                </span>
              </div>
            )}

            {(weather !== "clear" || hud.isSkidding) && (
              <div
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-extrabold shadow-lg backdrop-blur-md ${
                  hud.isSkidding
                    ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200"
                    : weather === "snow"
                      ? "border-cyan-300/40 bg-[#0B1224]/85 text-cyan-200"
                      : weather === "fog"
                        ? "border-slate-400/40 bg-[#0B1224]/85 text-slate-200"
                        : "border-sky-400/40 bg-[#0B1224]/85 text-sky-200"
                }`}
              >
                {weather === "snow" ? (
                  <Snowflake className="h-3.5 w-3.5 text-cyan-300" />
                ) : weather === "fog" ? (
                  <CloudFog className="h-3.5 w-3.5 text-slate-300" />
                ) : (
                  <CloudRain className="h-3.5 w-3.5 text-sky-400" />
                )}
                <span className="flex items-center gap-1">
                  {hud.isSkidding ? (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-300" />
                      <span>SIRPANISH!</span>
                    </>
                  ) : (
                    `${weather === "snow" ? "Qor/Muz" : weather === "fog" ? "Tuman" : "Ho‘l yo‘l"} ${hud.surfaceGripPct ?? 100}%`
                  )}
                </span>
                <span className="font-mono text-amber-300">
                  • Tormoz: {hud.brakingDistM ?? 0} m
                </span>
              </div>
            )}

            {hud.trafficLightPhase && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#0B1224]/85 px-3 py-2 text-xs font-bold text-white backdrop-blur-md">
                <span
                  className={`h-3.5 w-3.5 rounded-full ${
                    hud.trafficLightPhase === "green"
                      ? "bg-emerald-500 shadow-sm shadow-emerald-400"
                      : hud.trafficLightPhase === "yellow"
                        ? "bg-amber-400"
                        : "bg-rose-500 shadow-sm shadow-rose-500"
                  }`}
                />
                <span>
                  {hud.trafficLightPhase === "green"
                    ? "Yashil"
                    : hud.trafficLightPhase === "yellow"
                      ? "Sariq"
                      : "Qizil"}
                </span>
              </div>
            )}

            {hud.parkSensorDistM !== null && (
              <div className="rounded-2xl border border-cyan-400/40 bg-[#0B1224]/90 px-3.5 py-2 text-white shadow-lg backdrop-blur-md">
                <p className="text-[10px] font-bold uppercase text-[#22D3EE]">Orqa Parktronik</p>
                <p className="font-mono text-lg font-black text-amber-300">
                  {hud.parkSensorDistM.toFixed(1)} m
                </p>
              </div>
            )}
          </div>

          {/* Enlarged 264x132 Rear Backup PIP Frame (placed neatly top-center) */}
          {rearPipActive && (
            <div className="pointer-events-none absolute left-1/2 top-3 hidden h-[132px] w-[264px] -translate-x-1/2 overflow-hidden rounded-xl border-2 border-[#22D3EE] shadow-2xl md:block">
              <div className="flex items-center justify-between bg-[#0B1224]/80 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#22D3EE]">
                <span>Orqa Kamera HD</span>
                <span className="text-rose-400">R {steerBendPx !== 0 ? "• Rul" : ""}</span>
              </div>
              <svg viewBox="0 0 264 114" className="h-full w-full">
                <path
                  d={`M 52 110 Q ${66 + steerBendPx * 0.55} 60 ${82 + steerBendPx} 22`}
                  stroke="#10B981"
                  strokeWidth="2.4"
                  strokeDasharray="6 4"
                  fill="none"
                />
                <path
                  d={`M 212 110 Q ${198 + steerBendPx * 0.55} 60 ${182 + steerBendPx} 22`}
                  stroke="#10B981"
                  strokeWidth="2.4"
                  strokeDasharray="6 4"
                  fill="none"
                />
                <line x1="70" y1="82" x2="194" y2="82" stroke="#F59E0B" strokeWidth="1.6" />
                <line x1="64" y1="100" x2="200" y2="100" stroke="#EF4444" strokeWidth="2.2" />
              </svg>
            </div>
          )}

          {/* Race Start 3-2-1 Countdown Overlay */}
          {mode === "race" && hud.raceState && hud.raceState.countdownSec > 0 && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-rose-500/60 bg-slate-950/85 px-10 py-6 text-center text-white shadow-2xl backdrop-blur-md">
                <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-rose-400">
                  <Flag className="h-4 w-4" />
                  <span>Poyga Starti</span>
                </p>
                <p className="font-mono text-6xl font-black text-amber-400">
                  {hud.raceState.countdownSec}
                </p>
                <p className="text-xs text-slate-300">Shift = Nitro • Start signalini kuting</p>
              </div>
            </div>
          )}

          {/* Mission Stage Banner & Live Hazards Notifications */}
          <div
            className={`pointer-events-none absolute inset-x-4 flex flex-col items-center gap-2 ${
              rearPipActive ? "top-[156px]" : "top-[76px]"
            }`}
          >
            {walkNotice && (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-950/90 px-4 py-2 text-xs font-extrabold text-amber-200 shadow-xl backdrop-blur-md">
                {walkNotice}
              </div>
            )}

            {hud.taxiState?.enabled && hud.taxiState.hint && (
              <div className="flex items-center gap-2 rounded-2xl border border-amber-400/60 bg-amber-950/92 px-4 py-2 text-xs font-extrabold text-amber-200 shadow-xl backdrop-blur-md">
                <Navigation className="h-4 w-4 shrink-0 text-amber-400" />
                <span>{hud.taxiState.hint}</span>
                <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                  {hud.taxiState.passengersDelivered} buyurtma
                </span>
              </div>
            )}

            {hud.railwayClosed && (
              <div className="flex animate-pulse items-center gap-2 rounded-2xl border-2 border-rose-500 bg-rose-950/95 px-4 py-2 text-xs font-black text-white shadow-xl">
                <TrainFront className="h-4 w-4 text-rose-300" />
                <span>SHLAGBAUM YOPIQ! Poezd o‘tmoqda — temir yo‘l oldida to‘xtang!</span>
              </div>
            )}

            {hud.ambulanceNear && (
              <div className="flex animate-pulse items-center gap-2 rounded-2xl border-2 border-sky-400 bg-blue-950/95 px-4 py-2 text-xs font-black text-white shadow-xl">
                <Siren className="h-4 w-4 text-sky-300" />
                <span>103 TEZ YORDAM yaqinlashmoqda! O‘ngga chekinib yo‘l bering (+10 XP / +10 Tanga)</span>
              </div>
            )}

            {hud.radarFlashMsg && (
              <div className="flex animate-pulse items-center gap-2 rounded-2xl border-2 border-rose-400 bg-rose-950/95 px-4 py-2 text-xs font-black text-white shadow-xl">
                <Camera className="h-4 w-4 text-rose-300" />
                <span>{hud.radarFlashMsg}</span>
              </div>
            )}

            {hud.inspectorMessage && (
              <div className="flex max-w-lg items-center gap-2 rounded-2xl border border-lime-400/50 bg-[#0B1224]/92 px-4 py-2.5 text-center text-xs font-bold text-lime-200 shadow-xl backdrop-blur-md">
                <ShieldAlert className="h-4 w-4 shrink-0 text-lime-400" />
                <span>{hud.inspectorMessage}</span>
              </div>
            )}

            {hud.latestToast ? (
              <div
                className={`rounded-2xl border px-4 py-2 text-xs font-extrabold shadow-xl backdrop-blur-md sm:text-sm ${
                  hud.latestToast.tone === "ok"
                    ? "border-emerald-400/40 bg-emerald-950/90 text-emerald-200"
                    : "border-rose-400/50 bg-rose-950/90 text-rose-200"
                }`}
              >
                {hud.latestToast.text}
              </div>
            ) : hud.weatherCoachTip ? (
              <div
                className={`rounded-2xl border px-4 py-2 text-center text-xs font-extrabold shadow-lg backdrop-blur-md ${
                  hud.isSkidding
                    ? "animate-pulse border-rose-400/60 bg-rose-950/90 text-rose-100"
                    : weather === "snow"
                      ? "border-cyan-300/45 bg-slate-900/90 text-cyan-100"
                      : "border-sky-400/45 bg-slate-900/90 text-sky-100"
                }`}
              >
                {hud.weatherCoachTip}
              </div>
            ) : (
              currentStage && (
                <div className="hidden rounded-2xl border border-cyan-400/25 bg-[#0B1224]/80 px-4 py-2 text-center text-xs font-semibold text-slate-100 backdrop-blur-md md:block">
                  <span className="font-extrabold text-[#22D3EE]">{currentStage.title}: </span>
                  {currentStage.hint}
                </div>
              )
            )}
          </div>

          {/* Top-Right Compact Checklist + GPS Mini-Map Radar */}
          <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-end gap-2">
            <DriveMiniMap
              mode={mode}
              carX={hud.carX}
              carZ={hud.carZ}
              carYaw={hud.carYaw}
              isOnFoot={hud.isOnFoot}
              driverX={hud.driverX}
              driverZ={hud.driverZ}
              stages={hud.stages}
              pickups={hud.pickups}
              traffic={hud.traffic}
              taxiPickup={
                hud.taxiState?.enabled && hud.taxiState.pickupX !== undefined && hud.taxiState.pickupZ !== undefined
                  ? { x: hud.taxiState.pickupX, z: hud.taxiState.pickupZ }
                  : null
              }
              taxiDropoff={
                hud.taxiState?.enabled && hud.taxiState.dropoffX !== undefined && hud.taxiState.dropoffZ !== undefined
                  ? { x: hud.taxiState.dropoffX, z: hud.taxiState.dropoffZ }
                  : null
              }
            />

            <div className="hidden w-56 space-y-1.5 rounded-2xl border border-white/15 bg-[#0B1224]/80 p-3 text-white shadow-xl backdrop-blur-md lg:block">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#22D3EE]">
                <MapPin className="h-3.5 w-3.5" />
                Topshiriqlar
              </p>
              {hud.stages.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center gap-2 text-[11px] ${
                    s.done ? "text-emerald-400 line-through opacity-75" : "text-slate-200"
                  }`}
                >
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      s.done ? "text-emerald-400" : "text-slate-500"
                    }`}
                  />
                  <span className="truncate">{s.title}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Slim PC Dashboard Strip when Touch Controls are hidden */}
          {!showTouchHud && !hud.finished && (
            <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#0B1224]/85 px-3.5 py-2 text-[11px] font-bold text-slate-200 shadow-xl backdrop-blur-md">
              <span className={`rounded-lg px-2 py-0.5 ${seatbelt ? "bg-emerald-500/25 text-emerald-300" : "bg-rose-500/30 text-rose-200"}`}>
                B: {seatbelt ? "Kamar" : "Kamar !"}
              </span>
              <span className={`rounded-lg px-2 py-0.5 ${headlights ? "bg-cyan-500/25 text-cyan-300" : "bg-white/10 text-slate-300"}`}>
                L: {headlights ? "Fara ON" : "Fara"}
              </span>
              <span className={`rounded-lg px-2 py-0.5 ${highBeam ? "bg-sky-400 text-slate-950" : "bg-white/10 text-slate-300"}`}>
                I: {highBeam ? "Dalniy ON" : "Dalniy"}
              </span>
              <span className={`rounded-lg px-2 py-0.5 ${wipersOn ? "bg-cyan-500/35 text-cyan-200" : "bg-white/10 text-slate-300"}`}>
                H: {wipersOn ? "Dvornik ON" : "Dvornik"}
              </span>
              <span className={`rounded-lg px-2 py-0.5 ${signal !== "off" ? "bg-amber-500/30 text-amber-300" : "bg-white/10 text-slate-300"}`}>
                Q/E: {signal === "off" ? "Signal" : signal}
              </span>
              <button
                type="button"
                onClick={toggleDriverDoor}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 transition ${driverDoorOpen ? "bg-blue-500/35 text-blue-200" : "bg-white/10 text-slate-300 hover:bg-white/20"}`}
              >
                <DoorOpen className="h-3 w-3" />
                <span>O: Eshik</span>
              </button>
              <button
                type="button"
                onClick={toggleTrunk}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 transition ${trunkOpen ? "bg-amber-500/35 text-amber-200" : "bg-white/10 text-slate-300 hover:bg-white/20"}`}
              >
                <Package className="h-3 w-3" />
                <span>J: Bagaj</span>
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  nitroHeldRef.current = true;
                  setNitroHeld(true);
                }}
                onPointerUp={() => {
                  nitroHeldRef.current = false;
                  setNitroHeld(false);
                }}
                onPointerLeave={() => {
                  nitroHeldRef.current = false;
                  setNitroHeld(false);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 transition ${
                  nitroHeld || hud.nitroActive
                    ? "bg-cyan-400 text-slate-950"
                    : "bg-orange-500/20 text-orange-300 hover:bg-orange-500/35"
                }`}
              >
                <Flame className="h-3 w-3" />
                <span>Shift: Nitro</span>
              </button>
              <button
                type="button"
                onClick={toggleWalkMode}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-500/20 px-2 py-0.5 text-sky-300 hover:bg-sky-500/35"
              >
                <User className="h-3 w-3" />
                <span>F: {hud.isOnFoot ? "O‘tirish" : "Tushish"}</span>
              </button>
              {currentSpec.isPolice && (
                <button
                  type="button"
                  onClick={() => setSirenOn((s) => !s)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 ${sirenOn ? "bg-rose-500 text-white" : "bg-white/10 text-rose-300"}`}
                >
                  <Siren className="h-3 w-3" />
                  <span>U: Sirena</span>
                </button>
              )}
              <span className="hidden text-slate-400 xl:inline">
                • Sichqoncha bilan tepaga/yonga qarang
              </span>
            </div>
          )}

          {/* Touch & Cockpit Controls Overlay */}
          {showTouchHud && !hud.finished && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0">
              <TouchDriveControls
                steeringStyle={steeringStyle}
                onChangeSteeringStyle={setSteeringStyle}
                steerValue={touchSteer}
                onSteerChange={(val) => {
                  touchInputRef.current.steer = val;
                  setTouchSteer(val);
                }}
                onThrottleChange={(val) => {
                  touchInputRef.current.throttle = val;
                  setThrottleDown(val > 0);
                }}
                onBrakeChange={(val) => {
                  touchInputRef.current.brake = val;
                  setBrakeDown(val > 0);
                }}
                gear={gear}
                onGearChange={(g) => setGear(g)}
                signal={signal}
                onSignalToggle={toggleSignal}
                headlights={headlights}
                onHeadlightsToggle={() => setHeadlights((h) => !h)}
                highBeam={highBeam}
                onHighBeamToggle={() => setHighBeam((b) => !b)}
                wipersOn={wipersOn}
                onWipersToggle={() => setWipersOn((w) => !w)}
                seatbelt={seatbelt}
                onSeatbeltToggle={() => setSeatbelt((s) => !s)}
                driverDoorOpen={driverDoorOpen}
                allDoorsOpen={allDoorsOpen}
                trunkOpen={trunkOpen}
                onDriverDoorToggle={toggleDriverDoor}
                onAllDoorsToggle={toggleAllDoors}
                onTrunkToggle={toggleTrunk}
                onHornStart={() => driveAudio.startHorn()}
                onHornStop={() => driveAudio.stopHorn()}
                throttlePressed={throttleDown}
                brakePressed={brakeDown}
                isOnFoot={hud.isOnFoot}
                nearCarDoor={hud.nearCarDoor}
                onWalkToggle={toggleWalkMode}
                isPoliceCar={currentSpec.isPolice}
                sirenOn={sirenOn}
                onSirenToggle={() => setSirenOn((s) => !s)}
                cruiseOn={cruiseOn}
                onCruiseToggle={() => setCruiseOn((c) => !c)}
                nitroActive={nitroHeld}
                onNitroChange={(active) => {
                  nitroHeldRef.current = active;
                  setNitroHeld(active);
                }}
                taxiMode={taxiMode}
                onTaxiToggle={mode === "race" ? undefined : () => setTaxiMode((t) => !t)}
              />
            </div>
          )}

          {/* DTP / Heavy Crash Repair Modal */}
          {hud.crashed && !hud.finished && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-rose-950/75 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-3xl border-2 border-rose-500/60 bg-[#0B1224] p-6 text-center text-white shadow-2xl">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-600/25 text-rose-400">
                  <AlertTriangle className="h-9 w-9" />
                </div>
                <h2 className="mt-4 text-xl font-black text-rose-300">
                  DTP — Avtomobil shikastlandi!
                </h2>
                <p className="mt-1.5 text-xs text-slate-300">
                  {hud.crashReason || "Kuchli to‘qnashuv oqibatida dvigatel va kuzov ishdan chiqdi."}
                </p>
                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => simRef.current?.world.repairCar()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-105"
                  >
                    <Wrench className="h-4 w-4" />
                    <span>Ta’mirlash (100%)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetRun()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-extrabold text-white hover:bg-white/20"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Qayta</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Auto-Pause Live Real-Situation YHQ Quiz Modal */}
          {pausedQuiz && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
              <div className="max-h-[92%] w-full max-w-lg overflow-y-auto rounded-3xl border border-cyan-400/40 bg-[#0F1B35] p-5 text-white shadow-2xl">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-extrabold text-amber-300">
                    <Zap className="h-3.5 w-3.5 text-amber-400" />
                    <span>Kutilmagan YHQ Imtihon Savoli (Pauza)</span>
                  </span>
                  <span className="text-[11px] text-slate-400">+5 XP / -10 Ball</span>
                </div>

                {pausedQuiz.loading || !pausedQuiz.question ? (
                  <div className="py-12 text-center text-xs font-bold text-slate-300">
                    YHQ savoli yuklanmoqda...
                  </div>
                ) : (
                  <ExamContentGuard label="YHQ 3D Savol himoyalangan" className="mt-3">
                    <div className="space-y-3">
                      {pausedQuiz.question.image && (
                        <img
                          src={pausedQuiz.question.image}
                          alt="YHQ vaziyat"
                          className="mx-auto max-h-36 rounded-2xl border border-white/15 object-contain"
                        />
                      )}
                      <p className="text-sm font-bold leading-snug text-white">
                        {pausedQuiz.question.question}
                      </p>
                      <div className="space-y-2">
                        {pausedQuiz.question.options.map((opt) => {
                          const res = pausedQuiz.result;
                          const picked = pausedQuiz.selected === opt.id;
                          const isRight = res?.correctOption === opt.id;
                          let btnStyle =
                            "border-white/15 bg-[#0B1224] text-slate-200 hover:border-[#22D3EE]";
                          if (res) {
                            if (isRight) {
                              btnStyle = "border-emerald-400 bg-emerald-500/25 text-emerald-200";
                            } else if (picked && !res.isCorrect) {
                              btnStyle = "border-rose-400 bg-rose-500/25 text-rose-200";
                            } else {
                              btnStyle = "border-white/10 bg-[#0B1224]/60 text-slate-400";
                            }
                          }
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={Boolean(pausedQuiz.result)}
                              onClick={() => void handleQuizSelect(opt.id)}
                              className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${btnStyle}`}
                            >
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/10 font-mono text-[11px] font-black">
                                {opt.id}
                              </span>
                              <span>{opt.text}</span>
                            </button>
                          );
                        })}
                      </div>

                      {pausedQuiz.result && (
                        <div className="space-y-3 pt-1">
                          <div
                            className={`rounded-2xl border p-3 text-xs leading-relaxed ${
                              pausedQuiz.result.isCorrect
                                ? "border-emerald-400/40 bg-emerald-950/60 text-emerald-200"
                                : "border-rose-400/40 bg-rose-950/60 text-rose-200"
                            }`}
                          >
                            <p className="flex items-center gap-1.5 font-extrabold">
                              {pausedQuiz.result.isCorrect ? (
                                <>
                                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                                  <span>To‘g‘ri javob! +5 XP va +5 Tanga qo‘shildi.</span>
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                                  <span>
                                    Noto‘g‘ri (-10 ball). To‘g‘ri javob: {pausedQuiz.result.correctOption}. 8 soniya 30 km/s ehtiyot cheklovi!
                                  </span>
                                </>
                              )}
                            </p>
                            <p className="mt-1 text-slate-200">{pausedQuiz.result.explanation}</p>
                          </div>
                          <button
                            type="button"
                            onClick={handleQuizResume}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#22D3EE] py-2.5 text-xs font-extrabold text-slate-950 shadow-lg hover:brightness-105"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>Haydashni davom ettirish</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </ExamContentGuard>
                )}
              </div>
            </div>
          )}

          {/* Exam Completed Modal */}
          {hud.finished && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#101B35] p-6 text-center text-white shadow-2xl">
                <div
                  className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
                    hud.passed
                      ? "bg-gradient-to-br from-[#10B981] to-[#22D3EE]"
                      : "bg-rose-600"
                  }`}
                >
                  {hud.passed ? <Trophy className="h-8 w-8" /> : <AlertTriangle className="h-8 w-8" />}
                </div>

                <h2 className="mt-4 text-2xl font-extrabold">
                  {hud.passed ? "Imtihondan o‘tdingiz!" : "Qayta urinib ko‘ring"}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Yakuniy intizom bali:{" "}
                  <span className="font-mono font-extrabold text-[#22D3EE]">
                    {hud.score} / 100
                  </span>
                </p>

                {hud.passed && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    +40 XP va +25 Tanga mukofot berildi!
                  </p>
                )}

                {hud.violations.length > 0 && (
                  <div className="mt-4 max-h-36 space-y-1.5 overflow-y-auto rounded-2xl bg-[#0B1224] p-3 text-left text-xs">
                    {hud.violations.map((v) => (
                      <div key={v.id} className="flex items-center justify-between text-rose-300">
                        <span>{v.title}</span>
                        <span className="font-mono font-bold">-{v.penalty}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => resetRun()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] py-3 text-sm font-extrabold text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Qayta
                  </button>
                  <button
                    type="button"
                    onClick={() => void openLeaderboard()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-cyan-400/40 bg-cyan-500/15 py-3 text-sm font-extrabold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    <Trophy className="h-4 w-4 text-amber-400" />
                    <span>Rekordlar</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom PC Controls & Violations Log */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-[#101B35]">
            <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Keyboard className="h-4 w-4 text-[#2563EB] dark:text-[#22D3EE]" />
              Klaviatura & Sichqoncha boshqaruvi (PC)
            </h2>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-700 dark:text-slate-300">
              {[
                ["W / ↑", "Gaz / Yurish"],
                ["S / ↓ / Space", "Stop / Orqaga"],
                ["A / D", "Chap / O‘ng rul"],
                ["Shift", "Nitro Boost (Tezlanish)"],
                ["Sichqoncha", "Tepa / Yonbosh qarash (Salon va Chase)"],
                ["F", "Mashinadan tushish / o‘tirish"],
                ["Y", "1200 ta YHQ bazasidan savol"],
                ["Q / E", "Pavarotnik"],
                ["L / I", "Fara / Dalniy (Uzoq chiroq)"],
                ["H", "Dvornik (Oyna tozalagich)"],
                ["B", "Kamar"],
                ["O / K / J", "Eshik / 4 Eshik / Bagaj"],
                ["U", "Sirena (Police)"],
                ["T", "Kruiz nazorati"],
                ["1-4", "P / R / N / D"],
                ["V", "Orqa kamera"],
                ["C", "Salon / Orqadan / Tepadan"],
              ].map(([k, lbl]) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-[#0B1224]"
                >
                  <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#2563EB] shadow-sm dark:bg-slate-800 dark:text-[#22D3EE]">
                    {k}
                  </kbd>
                  <span>{lbl}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-[#101B35]">
            <h2 className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <Award className="h-4 w-4 text-rose-500" />
                Qoidabuzarliklar jurnali
              </span>
              <span className="font-mono text-slate-400">{hud.violations.length} ta</span>
            </h2>
            {hud.violations.length === 0 ? (
              <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">
                Hozircha birorta ham jarima yo‘q — YHQ ga mukammal amal qilyapsiz!
              </p>
            ) : (
              <div className="mt-2.5 max-h-24 space-y-1.5 overflow-y-auto text-xs">
                {hud.violations.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-xl bg-rose-50 px-3 py-1.5 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    <span>
                      [{v.code}] {v.title}
                    </span>
                    <span className="font-mono font-bold">-{v.penalty}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Leaderboard Modal */}
      {leaderboardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0B1224] p-5 text-white shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-5 w-5 text-amber-400" />
                <h2 className="text-base font-extrabold">
                  3D Imtihon Rekordlari ({mode.toUpperCase()})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(false)}
                className="rounded-xl bg-white/10 px-3 py-1 text-xs font-bold hover:bg-white/20"
              >
                Yopish
              </button>
            </div>
            {leaderboardLoading ? (
              <p className="py-8 text-center text-xs text-slate-400">Yuklanmoqda...</p>
            ) : leaderboardRows.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Ushbu rejimda hali rekord qayd etilmagan. Birinchi bo‘ling!
              </p>
            ) : (
              <div className="mt-4 space-y-2 text-xs">
                {leaderboardRows.map((row, idx) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#101B35] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-500/20 font-mono text-xs font-black text-amber-300">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="font-extrabold text-white">{row.user?.name || "Haydovchi"}</p>
                        <p className="text-[11px] text-slate-400">
                          {row.vehicleName} • Savollar: {row.quizCorrect}/{row.quizTotal}
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <p className="text-sm font-black text-emerald-400">{row.score} / 100</p>
                      <p className="text-[11px] text-slate-400">{row.elapsedSec} sek</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Avtosalon & Custom Paint/Plate Modal */}
      <GarageModal
        open={garageOpen}
        onClose={() => setGarageOpen(false)}
        vehicles={vehiclesCatalog}
        selectedCarId={selectedCarId}
        onSelectCar={(id) => setSelectedCarId(id)}
        customPaintHex={customPaintHex}
        onChangePaint={setCustomPaintHex}
        plateText={plateText}
        onChangePlate={setPlateText}
        userCoins={user?.coins ?? 0}
        isPro={Boolean(user?.isPremium)}
        unlockedCustomIds={unlockedCustomIds}
        onUnlockCustomCar={handleUnlockCustomCar}
      />
    </div>
  );
}
