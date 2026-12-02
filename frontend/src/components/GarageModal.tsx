import { Car, Check, Crown, Flame, Palette, Sparkles, Tag, X, Zap } from "lucide-react";
import type { VehicleId, VehicleSpec } from "../game3d/types";
import { CAR_PAINT_PRESETS, VEHICLE_CATALOG } from "../game3d/vehicleCatalog";

interface GarageModalProps {
  open: boolean;
  onClose: () => void;
  vehicles?: VehicleSpec[];
  selectedCarId: VehicleId;
  onSelectCar: (id: VehicleId) => void;
  customPaintHex?: string | null;
  onChangePaint?: (hex: string | null) => void;
  plateText?: string;
  onChangePlate?: (plate: string) => void;
  userCoins?: number;
  isPro?: boolean;
  unlockedCustomIds?: string[];
  onUnlockCustomCar?: (car: VehicleSpec) => void;
}

export function GarageModal({
  open,
  onClose,
  vehicles = VEHICLE_CATALOG,
  selectedCarId,
  onSelectCar,
  customPaintHex = null,
  onChangePaint,
  plateText = "01 A 777 AA",
  onChangePlate,
  userCoins = 0,
  isPro = false,
  unlockedCustomIds = [],
  onUnlockCustomCar,
}: GarageModalProps) {
  if (!open) return null;

  const normalizePlate = (raw: string) =>
    raw.toUpperCase().replace(/[^0-9A-Z ]/g, "").slice(0, 12);

  const isCarUnlocked = (car: VehicleSpec) => {
    if (!car.isCustom) return true;
    if (car.priceCoins <= 0 && !car.isPremium) return true;
    if (car.isPremium && isPro) return true;
    if (unlockedCustomIds.includes(car.id)) return true;
    return false;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0B1224] p-5 text-white shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-slate-950 shadow-lg">
              <Car className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold sm:text-xl">
                Avtosalon & 3D Tyuning Studiyasi
              </h2>
              <p className="text-xs text-slate-400">
                Barcha 9 ta tayyor avtomobil (Porsche, GT-R R35, Ferrari 458, Hypercar va shahar mashinalari) bepul • Rang va UZ davlat raqamini moslang
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-1.5 text-xs font-extrabold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              {userCoins} Tanga
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white/10 p-2 text-slate-300 transition hover:bg-white/20 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Custom Paint & License Plate Customization Strip */}
        <div className="mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-cyan-500/20 bg-[#101B35]/90 p-4 md:grid-cols-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#22D3EE]">
              <Palette className="h-3.5 w-3.5" />
              Kuzov rangi (Bo‘yoq)
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {CAR_PAINT_PRESETS.map((preset) => {
                const active = customPaintHex === preset.hex;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangePaint?.(preset.hex)}
                    title={preset.label}
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                      active
                        ? "border-[#22D3EE] bg-cyan-500/20 text-white shadow-sm"
                        : "border-white/10 bg-[#0B1224] text-slate-300 hover:border-white/30"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/30"
                      style={{
                        background:
                          preset.hex ??
                          "linear-gradient(135deg, #38bdf8 0%, #34d399 100%)",
                      }}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#22D3EE]">
              <Tag className="h-3.5 w-3.5" />
              3D UZ Davlat Raqami (Old / Orqa bamper)
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <div className="flex items-center overflow-hidden rounded-lg border-2 border-slate-900 bg-white font-mono text-sm font-black tracking-wider text-slate-950 shadow-md">
                <span className="border-r border-slate-300 bg-slate-100 px-2 py-1 text-xs">
                  UZ
                </span>
                <span className="px-3 py-1">{plateText || "01 A 777 AA"}</span>
              </div>
              <input
                type="text"
                value={plateText}
                onChange={(e) => onChangePlate?.(normalizePlate(e.target.value))}
                placeholder="01 A 777 AA"
                maxLength={12}
                className="w-40 rounded-xl border border-white/15 bg-[#0B1224] px-3 py-1.5 font-mono text-xs font-bold uppercase text-white outline-none focus:border-[#22D3EE]"
              />
            </div>
          </div>
        </div>

        {/* Cars Grid */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((car) => {
            const isSelected = car.id === selectedCarId;
            const unlocked = isCarUnlocked(car);
            const canAffordCoins = car.priceCoins > 0 && userCoins >= car.priceCoins;

            return (
              <div
                key={car.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  isSelected
                    ? "border-[#22D3EE] bg-gradient-to-b from-[#16274B] to-[#101B35] shadow-lg shadow-cyan-500/15"
                    : "border-white/10 bg-[#101B35]/80 hover:border-white/25"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950"
                        style={{ backgroundColor: car.accentHex || "#38bdf8" }}
                      >
                        {car.isPremium && <Crown className="h-3 w-3" />}
                        {car.badge}
                      </span>
                      <h3 className="mt-2 text-base font-extrabold text-white">
                        {car.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#22D3EE]">
                        {car.subtitle}
                      </p>
                    </div>
                    {car.isElectric && (
                      <span
                        title="Elektromobil"
                        className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300"
                      >
                        <Zap className="h-4 w-4" />
                      </span>
                    )}
                    {car.isSport && (
                      <span
                        title="Poyga Sportkari"
                        className="rounded-lg bg-rose-500/20 p-1.5 text-rose-400"
                      >
                        <Flame className="h-4 w-4" />
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                    {car.description}
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#0B1224] p-2.5 text-center text-[11px]">
                    <div>
                      <p className="text-slate-400">Tezlik</p>
                      <p className="font-mono font-bold text-white">
                        {car.maxSpeedKmh} km/s
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Dinamika</p>
                      <p className="font-mono font-bold text-amber-300">
                        {car.accelForce.toFixed(1)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Narx</p>
                      <p className="font-mono font-bold text-emerald-300">
                        {car.isPremium
                          ? "PRO"
                          : car.priceCoins > 0
                            ? `${car.priceCoins} Tanga`
                            : "Bepul"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCar(car.id);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                        isSelected
                          ? "border border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                          : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-4 w-4" />
                          Hozirgi avtomobil
                        </>
                      ) : (
                        "Haydashga tanlash"
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAffordCoins && !car.isPremium}
                      onClick={() => {
                        if (onUnlockCustomCar && canAffordCoins) {
                          onUnlockCustomCar(car);
                          onClose();
                        }
                      }}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                        canAffordCoins
                          ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                          : "cursor-not-allowed border border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {car.isPremium
                        ? "AvtoIQ PRO obunachilar uchun"
                        : canAffordCoins
                          ? `${car.priceCoins} Tangaga ochish`
                          : `Kerak: ${car.priceCoins} Tanga`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
