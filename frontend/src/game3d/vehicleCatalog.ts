import type { VehicleId, VehicleSpec } from "./types";

export const CAR_PAINT_PRESETS: Array<{ id: string; label: string; hex: string | null }> = [
  { id: "factory", label: "Zavod rangi", hex: null },
  { id: "white", label: "Oq marvarid", hex: "#f1f5f9" },
  { id: "black", label: "Qora metallik", hex: "#111827" },
  { id: "silver", label: "Kumushrang", hex: "#94a3b8" },
  { id: "blue", label: "Ko‘k sapfir", hex: "#1d4ed8" },
  { id: "red", label: "Qizil sport", hex: "#dc2626" },
  { id: "emerald", label: "Zumrad", hex: "#059669" },
];

export const VEHICLE_CATALOG: VehicleSpec[] = [
  {
    id: "cobalt",
    name: "Cobalt / Gentra Sedan",
    subtitle: "Standart O‘quv Sedani • 4 Eshik + Bagaj",
    badge: "Bepul • Tezkor yuklash",
    priceCoins: 0,
    maxSpeedKmh: 98,
    accelForce: 8.8,
    maxSteerRad: 0.51,
    wheelBase: 2.75,
    isElectric: false,
    isPolice: false,
    accentHex: "#38bdf8",
    description:
      "Tez ochiladigan, 4 ta eshik (O/K), orqa bagaj va kapot (J) ochiladigan hamda buriluvchi rulli avtodrom sedani.",
    modelUrl: "/models/low-poly_sedan_car.glb",
    licenseNote: "Low-Poly Sedan car (scailman, Sketchfab, CC BY 4.0)",
    targetDims: { width: 1.92, height: 1.54, length: 4.55 },
  },
  {
    id: "matiz",
    name: "Daewoo Matiz",
    subtitle: "4 Eshik + Bagaj + Kapot ochiladi",
    badge: "Bepul • Realistik HD",
    priceCoins: 0,
    maxSpeedKmh: 96,
    accelForce: 8.6,
    maxSteerRad: 0.56,
    wheelBase: 2.4,
    isElectric: false,
    isPolice: false,
    accentHex: "#34d399",
    description:
      "Haqiqiy Daewoo Matiz 3D: 4 eshik (O/K), orqa bagaj va kapot (J) ochiladi, 4 g‘ildiragi buriladi.",
    modelUrl: "/models/cars/matiz.glb",
    licenseNote: "Daewoo Matiz (Sketchfab GLB, user-provided)",
    targetDims: { width: 1.88, height: 1.74, length: 4.08 },
  },
  {
    id: "spark",
    name: "Chevrolet Spark / Beat",
    subtitle: "Realistik 3D • 4 Eshik + Bagaj",
    badge: "Bepul • Realistik HD",
    priceCoins: 0,
    maxSpeedKmh: 112,
    accelForce: 10.6,
    maxSteerRad: 0.54,
    wheelBase: 2.52,
    isElectric: false,
    isPolice: false,
    accentHex: "#f97316",
    description:
      "Kattalashtirilgan Chevrolet Spark (Beat): 4 eshik (O/K), orqa bagaj/kapot (J) ochiladi, salon va chiroqlar bilan.",
    modelUrl: "/models/cars/spark.glb",
    licenseNote: "Chevrolet Spark / Beat (Sketchfab GLB, user-provided)",
    targetDims: { width: 1.94, height: 1.68, length: 4.24 },
  },
  {
    id: "byd",
    name: "BYD Seagull EV",
    subtitle: "Elektromobil • 4 Eshik + Bagaj",
    badge: "Bepul • EV HD",
    priceCoins: 0,
    maxSpeedKmh: 126,
    accelForce: 12.2,
    maxSteerRad: 0.54,
    wheelBase: 2.6,
    isElectric: true,
    isPolice: false,
    accentHex: "#06b6d4",
    description:
      "To‘liq o‘lchamdagi BYD Seagull EV: 4 eshik (O/K), orqa bagaj/kapot (J) ochiladi, shovqinsiz EV motor va rul.",
    modelUrl: "/models/cars/byd.glb",
    licenseNote: "BYD Seagull (Sketchfab GLB, user-provided)",
    targetDims: { width: 2.0, height: 1.66, length: 4.35 },
  },
  {
    id: "police",
    name: "YHXX Police Patrol",
    subtitle: "Patrul Sedani • 4 Eshik + Bagaj",
    badge: "Bepul • Sirena (U)",
    priceCoins: 0,
    maxSpeedKmh: 145,
    accelForce: 13.6,
    maxSteerRad: 0.53,
    wheelBase: 2.75,
    isElectric: false,
    isPolice: true,
    accentHex: "#ef4444",
    description:
      "Yirik patrul sedani: 4 eshik (O/K), orqa bagaj/kapot (J), 4 ta aylanuvchi shina, tom mayoq va Sirena (U) bilan.",
    modelUrl: "/models/cars/police.glb",
    licenseNote: "Police Patrol Car (Sketchfab GLB, user-provided)",
    targetDims: { width: 2.08, height: 1.62, length: 4.82 },
  },
  {
    id: "porsche",
    name: "Porsche 911 GT Sport",
    subtitle: "Sport Poyga Kupe • Nitro (Shift)",
    badge: "Bepul • Sport Arena",
    priceCoins: 0,
    isSport: true,
    maxSpeedKmh: 218,
    accelForce: 18.8,
    maxSteerRad: 0.52,
    wheelBase: 2.48,
    isElectric: false,
    isPolice: false,
    accentHex: "#f43f5e",
    description:
      "Poyga arenasi va shahar uchun super-tezkor Porsche 911 GT: 4 ta aylanuvchi shina/disk, salon rul qo‘llari va Nitro tezlanishi bilan.",
    modelUrl: "/models/Race/porsche.glb",
    licenseNote: "Porsche 911 Sport (Sketchfab GLB, user-provided)",
    targetDims: { width: 1.96, height: 1.32, length: 4.52 },
  },
  {
    id: "gtr",
    name: "Nissan Skyline GT-R R35",
    subtitle: "Twin-Turbo Sport • Eshik & Bagaj",
    badge: "Bepul • Sport Arena",
    priceCoins: 0,
    isSport: true,
    maxSpeedKmh: 226,
    accelForce: 19.6,
    maxSteerRad: 0.52,
    wheelBase: 2.78,
    isElectric: false,
    isPolice: false,
    accentHex: "#6366f1",
    description:
      "Afsonaviy Nissan GT-R R35: ochiluvchi sport eshiklar (O/K), bagaj (J), aylanuvchi 4 shina va yuqori tezlikli poyga boshqaruvi.",
    modelUrl: "/models/Race/nissanskylinegtrr35.glb",
    licenseNote: "Nissan Skyline GT-R R35 (Sketchfab GLB, user-provided)",
    targetDims: { width: 2.02, height: 1.37, length: 4.7 },
  },
  {
    id: "ferrari",
    name: "Ferrari 458 Italia",
    subtitle: "V8 Superkar • 236 km/s",
    badge: "Bepul • Superkar",
    priceCoins: 0,
    isSport: true,
    maxSpeedKmh: 236,
    accelForce: 20.4,
    maxSteerRad: 0.52,
    wheelBase: 2.65,
    isElectric: false,
    isPolice: false,
    accentHex: "#ef4444",
    description:
      "Rasmiy 3D Ferrari 458 Italia: yaltiroq kuzov, 4 ta aylanuvchi sport disk, karbon rul va Nitro (Shift) tezlanishi.",
    modelUrl: "/models/Race/ferrari.glb",
    licenseNote: "Three.js Ferrari 458 Italia (MIT)",
    targetDims: { width: 1.96, height: 1.24, length: 4.54 },
  },
  {
    id: "concept",
    name: "Khronos Hypercar Concept",
    subtitle: "Kelajak Superkari • Eshiklar (O)",
    badge: "Bepul • Hypercar",
    priceCoins: 0,
    isSport: true,
    maxSpeedKmh: 242,
    accelForce: 21.0,
    maxSteerRad: 0.5,
    wheelBase: 2.72,
    isElectric: true,
    isPolice: false,
    accentHex: "#f97316",
    description:
      "Elektro-gibrid giperkar: ochiluvchi poyga eshiklari (O/K), yorqin LED chiroqlar, tormoz disklari va maksimal dinamika.",
    modelUrl: "/models/Race/car_concept.glb",
    licenseNote: "Khronos Group CarConcept (CC-BY)",
    targetDims: { width: 2.08, height: 1.28, length: 4.62 },
  },
];

export interface ServerCustomVehicleRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  badge: string;
  description: string;
  modelUrl: string;
  priceCoins: number;
  isPremium: boolean;
  maxSpeedKmh: number;
  accelForce: number;
  maxSteerRad: number;
  wheelBase: number;
  isElectric: boolean;
  isPolice: boolean;
  accentHex: string;
  targetWidth: number;
  targetHeight: number;
  targetLength: number;
}

export function buildMergedVehicleCatalog(
  customRows: ServerCustomVehicleRow[] = []
): VehicleSpec[] {
  const customSpecs: VehicleSpec[] = customRows.map((c) => ({
    id: `custom:${c.id}`,
    name: c.name,
    subtitle: c.subtitle,
    badge: c.isPremium ? "Premium GLB" : c.badge,
    priceCoins: c.priceCoins,
    isPremium: c.isPremium,
    isCustom: true,
    maxSpeedKmh: c.maxSpeedKmh,
    accelForce: c.accelForce,
    maxSteerRad: c.maxSteerRad,
    wheelBase: c.wheelBase,
    isElectric: c.isElectric,
    isPolice: c.isPolice,
    accentHex: c.accentHex || "#22d3ee",
    description: c.description,
    modelUrl: c.modelUrl,
    licenseNote: "Admin 3D Studio GLB Model",
    targetDims: {
      width: c.targetWidth || 1.96,
      height: c.targetHeight || 1.62,
      length: c.targetLength || 4.35,
    },
  }));
  return [...VEHICLE_CATALOG, ...customSpecs];
}

export function getVehicleSpec(
  id: VehicleId,
  catalog: VehicleSpec[] = VEHICLE_CATALOG
): VehicleSpec {
  return catalog.find((v) => v.id === id) || catalog[0] || VEHICLE_CATALOG[0];
}
