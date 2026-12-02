import {
  AlertTriangle,
  Archive,
  BellRing,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Disc,
  DoorOpen,
  Flame,
  Gauge,
  Lightbulb,
  MapPin,
  ShieldCheck,
  Sun,
  User,
  Volume2,
} from "lucide-react";
import { useRef, useState } from "react";
import type { GearMode, SignalState, SteeringStyle } from "../game3d/types";

interface TouchDriveControlsProps {
  steeringStyle: SteeringStyle;
  onChangeSteeringStyle: (s: SteeringStyle) => void;
  steerValue: number; // -1 right .. +1 left
  onSteerChange: (val: number) => void;
  onThrottleChange: (val: number) => void;
  onBrakeChange: (val: number) => void;
  gear: GearMode;
  onGearChange: (g: GearMode) => void;
  signal: SignalState;
  onSignalToggle: (target: "left" | "right" | "hazard") => void;
  headlights: boolean;
  onHeadlightsToggle: () => void;
  highBeam: boolean;
  onHighBeamToggle: () => void;
  wipersOn: boolean;
  onWipersToggle: () => void;
  seatbelt: boolean;
  onSeatbeltToggle: () => void;
  driverDoorOpen: boolean;
  allDoorsOpen: boolean;
  trunkOpen: boolean;
  onDriverDoorToggle: () => void;
  onAllDoorsToggle: () => void;
  onTrunkToggle: () => void;
  onHornStart: () => void;
  onHornStop: () => void;
  throttlePressed: boolean;
  brakePressed: boolean;
  isOnFoot: boolean;
  nearCarDoor: boolean;
  onWalkToggle: () => void;
  isPoliceCar: boolean;
  sirenOn: boolean;
  onSirenToggle: () => void;
  cruiseOn: boolean;
  onCruiseToggle: () => void;
  nitroActive?: boolean;
  onNitroChange?: (active: boolean) => void;
  taxiMode?: boolean;
  onTaxiToggle?: () => void;
}

export function TouchDriveControls({
  steeringStyle,
  onChangeSteeringStyle,
  steerValue,
  onSteerChange,
  onThrottleChange,
  onBrakeChange,
  gear,
  onGearChange,
  signal,
  onSignalToggle,
  headlights,
  onHeadlightsToggle,
  highBeam,
  onHighBeamToggle,
  wipersOn,
  onWipersToggle,
  seatbelt,
  onSeatbeltToggle,
  driverDoorOpen,
  allDoorsOpen,
  trunkOpen,
  onDriverDoorToggle,
  onAllDoorsToggle,
  onTrunkToggle,
  onHornStart,
  onHornStop,
  throttlePressed,
  brakePressed,
  isOnFoot,
  nearCarDoor,
  onWalkToggle,
  isPoliceCar,
  sirenOn,
  onSirenToggle,
  cruiseOn,
  onCruiseToggle,
  nitroActive = false,
  onNitroChange,
  taxiMode = false,
  onTaxiToggle,
}: TouchDriveControlsProps) {
  const wheelRef = useRef<HTMLDivElement>(null);
  const wheelDragging = useRef(false);
  const startAngleRef = useRef(0);

  const joyRef = useRef<HTMLDivElement>(null);
  const joyDragging = useRef(false);
  const [joyKnobX, setJoyKnobX] = useState(0);

  const getPointerAngleDeg = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handleWheelDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    wheelDragging.current = true;
    startAngleRef.current = getPointerAngleDeg(e.clientX, e.clientY) + steerValue * 95;
  };

  const handleWheelMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelDragging.current) return;
    let delta = getPointerAngleDeg(e.clientX, e.clientY) - startAngleRef.current;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    const norm = Math.max(-1, Math.min(1, -delta / 95));
    onSteerChange(norm);
  };

  const handleWheelUp = () => {
    wheelDragging.current = false;
    onSteerChange(0);
  };

  const updateJoystick = (clientX: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const maxOffset = rect.width / 2 - 22;
    const dx = Math.max(-maxOffset, Math.min(maxOffset, clientX - cx));
    setJoyKnobX(dx);
    onSteerChange(-dx / maxOffset);
  };

  const wheelDeg = -steerValue * 115;

  return (
    <div className="pointer-events-none flex flex-col-reverse items-center gap-1.5 px-2 pb-2 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:px-3 sm:pb-2.5">
      {/* BOTTOM-CENTER: Compact Signal, Lights, Doors, Trunk & Horn Strip tucked flush at bottom edge */}
      <div className="pointer-events-auto sm:order-2 mx-auto mb-0.5 flex max-w-[460px] lg:max-w-[600px] flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/15 bg-[#0B1224]/82 px-2 py-1 shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => onSignalToggle("left")}
          title="Chap pavarotnik (Q)"
          className={`flex h-7 items-center gap-0.5 rounded-xl px-2 text-[11px] font-extrabold transition ${
            signal === "left" || signal === "hazard"
              ? "animate-pulse bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/40"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Q</span>
        </button>

        <button
          type="button"
          onClick={() => onSignalToggle("hazard")}
          title="Avariya signali (X)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            signal === "hazard"
              ? "animate-pulse bg-rose-500 text-white"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <AlertTriangle className="h-3 w-3" />
          <span className="hidden md:inline">Avariya</span>
        </button>

        <button
          type="button"
          onClick={onHeadlightsToggle}
          title="Chiroqlar (L)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            headlights
              ? "bg-[#22D3EE] text-[#0B1224] shadow-sm shadow-cyan-400/40"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <Lightbulb className="h-3 w-3" />
          <span className="hidden md:inline">Fara</span>
        </button>

        <button
          type="button"
          onClick={onHighBeamToggle}
          title="Uzoq yorug‘lik / Dalniy (I)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            highBeam
              ? "bg-sky-400 text-slate-950 shadow-sm shadow-sky-400/50"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <Sun className="h-3 w-3" />
          <span className="hidden lg:inline">Dalniy</span>
        </button>

        <button
          type="button"
          onClick={onWipersToggle}
          title="Oyna tozalagich / Dvornik (H)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            wipersOn
              ? "bg-cyan-500/90 text-slate-950"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <CloudRain className="h-3 w-3" />
          <span className="hidden lg:inline">Dvornik</span>
        </button>

        <button
          type="button"
          onClick={onSeatbeltToggle}
          title="Xavfsizlik kamari (B)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            seatbelt
              ? "bg-[#10B981] text-white"
              : "animate-pulse bg-rose-500/80 text-white"
          }`}
        >
          <ShieldCheck className="h-3 w-3" />
          <span className="hidden md:inline">{seatbelt ? "Kamar ✓" : "Kamar !"}</span>
        </button>

        <button
          type="button"
          onClick={onDriverDoorToggle}
          title="Haydovchi eshigi (O)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            driverDoorOpen && !allDoorsOpen
              ? "bg-blue-600 text-white"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <DoorOpen className="h-3 w-3" />
          <span>Eshik</span>
        </button>

        <button
          type="button"
          onClick={onAllDoorsToggle}
          title="4 ta eshikni ochish/yopish (K)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            allDoorsOpen
              ? "bg-indigo-600 text-white"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <span>4 Eshik</span>
        </button>

        <button
          type="button"
          onClick={onTrunkToggle}
          title="Orqa bagaj va kapotni ochish/yopish (J)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            trunkOpen
              ? "bg-amber-500 text-slate-950"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <Archive className="h-3 w-3" />
          <span>Bagaj</span>
        </button>

        <button
          type="button"
          onClick={onWalkToggle}
          title="Mashinadan tushish / o‘tirish (F)"
          className={`flex h-7 items-center gap-1 rounded-xl px-2 text-[11px] font-extrabold transition ${
            isOnFoot
              ? nearCarDoor
                ? "animate-pulse bg-emerald-500 text-white"
                : "bg-sky-500 text-slate-950"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <User className="h-3 w-3" />
          <span className="hidden sm:inline">
            {isOnFoot ? (nearCarDoor ? "O‘tirish (F)" : "Piyoda (F)") : "Tushish (F)"}
          </span>
        </button>

        <button
          type="button"
          onClick={onCruiseToggle}
          title="Kruiz nazorati (T)"
          className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
            cruiseOn
              ? "bg-teal-500 text-slate-950"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <Gauge className="h-3 w-3" />
          <span className="hidden lg:inline">Kruiz</span>
        </button>

        {onNitroChange && (
          <button
            type="button"
            onPointerDown={() => onNitroChange(true)}
            onPointerUp={() => onNitroChange(false)}
            onPointerLeave={() => onNitroChange(false)}
            onPointerCancel={() => onNitroChange(false)}
            title="Nitro Tezlanish (Shift)"
            className={`flex h-7 touch-none select-none items-center gap-1 rounded-xl px-2 text-[11px] font-extrabold transition ${
              nitroActive
                ? "animate-pulse bg-sky-400 text-slate-950 shadow-sm shadow-sky-400/50"
                : "bg-sky-500/20 text-sky-200 hover:bg-sky-500/35"
            }`}
          >
            <Flame className="h-3 w-3" />
            <span>Nitro</span>
          </button>
        )}

        {onTaxiToggle && (
          <button
            type="button"
            onClick={onTaxiToggle}
            title="Taksi Rejimi — yo‘lovchi tashib tanga ishlash"
            className={`flex h-7 items-center gap-1 rounded-xl px-2 text-[11px] font-extrabold transition ${
              taxiMode
                ? "bg-amber-400 text-slate-950 shadow-sm shadow-amber-400/50"
                : "bg-white/10 text-amber-200 hover:bg-white/20"
            }`}
          >
            <MapPin className="h-3 w-3" />
            <span>Taksi</span>
          </button>
        )}

        {isPoliceCar && (
          <button
            type="button"
            onClick={onSirenToggle}
            title="Politsiya sirenasi (U)"
            className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[11px] font-extrabold transition ${
              sirenOn
                ? "animate-pulse bg-gradient-to-r from-rose-600 to-blue-600 text-white"
                : "bg-rose-500/20 text-rose-200 hover:bg-rose-500/35"
            }`}
          >
            <BellRing className="h-3 w-3" />
            <span className="hidden sm:inline">Sirena</span>
          </button>
        )}

        <button
          type="button"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            onHornStart();
          }}
          onPointerUp={onHornStop}
          onPointerCancel={onHornStop}
          title="Signal / Klakson (G)"
          className="flex h-7 touch-none select-none items-center gap-1 rounded-xl bg-amber-400/20 px-2 text-[11px] font-extrabold text-amber-300 transition hover:bg-amber-400/35 active:scale-95 active:bg-amber-400 active:text-slate-950"
        >
          <Volume2 className="h-3 w-3" />
          <span className="hidden sm:inline">Signal</span>
        </button>

        <button
          type="button"
          onClick={() => onSignalToggle("right")}
          title="O‘ng pavarotnik (E)"
          className={`flex h-7 items-center gap-0.5 rounded-xl px-2 text-[11px] font-extrabold transition ${
            signal === "right" || signal === "hazard"
              ? "animate-pulse bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/40"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          <span className="hidden sm:inline">E</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* BOTTOM-LEFT (Steering) */}
      <div className="pointer-events-auto sm:order-1 shrink-0 flex flex-col items-center gap-1.5">
          <div className="flex rounded-xl border border-white/15 bg-[#0B1224]/85 p-0.5 text-[10px] font-extrabold text-slate-300 backdrop-blur-md">
            {(
              [
                { k: "wheel", label: "Rul" },
                { k: "arrows", label: "< >" },
                { k: "joystick", label: "Joystick" },
              ] as Array<{ k: SteeringStyle; label: string }>
            ).map((opt) => (
              <button
                key={opt.k}
                type="button"
                onClick={() => onChangeSteeringStyle(opt.k)}
                className={`rounded-lg px-2 py-1 transition ${
                  steeringStyle === opt.k
                    ? "bg-[#2563EB] text-white"
                    : "hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {steeringStyle === "wheel" && (
            <div
              ref={wheelRef}
              onPointerDown={handleWheelDown}
              onPointerMove={handleWheelMove}
              onPointerUp={handleWheelUp}
              onPointerCancel={handleWheelUp}
              style={{ transform: `rotate(${wheelDeg}deg)` }}
              className="flex h-24 w-24 touch-none select-none cursor-grab items-center justify-center rounded-full border-[9px] border-slate-800 bg-[#101B35]/90 text-[#22D3EE] shadow-2xl ring-2 ring-[#22D3EE]/40 active:cursor-grabbing sm:h-28 sm:w-28"
            >
              <div className="relative flex h-full w-full items-center justify-center">
                <div className="h-1.5 w-full bg-slate-700" />
                <div className="absolute bottom-0 h-1/2 w-2 bg-slate-700" />
                <div className="z-10 flex h-10 w-10 items-center justify-center rounded-full border border-cyan-400/50 bg-[#0B1224] text-[10px] font-black text-white">
                  <Disc className="h-5 w-5 text-[#22D3EE]" />
                </div>
              </div>
            </div>
          )}

          {steeringStyle === "arrows" && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onSteerChange(1);
                }}
                onPointerUp={() => onSteerChange(0)}
                onPointerCancel={() => onSteerChange(0)}
                className={`flex h-20 w-16 touch-none select-none items-center justify-center rounded-2xl border-2 text-white shadow-xl backdrop-blur-md transition active:scale-95 sm:h-22 sm:w-20 ${
                  steerValue > 0.3
                    ? "border-[#22D3EE] bg-[#2563EB]"
                    : "border-white/20 bg-[#101B35]/85"
                }`}
              >
                <ChevronLeft className="h-9 w-9" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onSteerChange(-1);
                }}
                onPointerUp={() => onSteerChange(0)}
                onPointerCancel={() => onSteerChange(0)}
                className={`flex h-20 w-16 touch-none select-none items-center justify-center rounded-2xl border-2 text-white shadow-xl backdrop-blur-md transition active:scale-95 sm:h-22 sm:w-20 ${
                  steerValue < -0.3
                    ? "border-[#22D3EE] bg-[#2563EB]"
                    : "border-white/20 bg-[#101B35]/85"
                }`}
              >
                <ChevronRight className="h-9 w-9" />
              </button>
            </div>
          )}

          {steeringStyle === "joystick" && (
            <div
              ref={joyRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                joyDragging.current = true;
                updateJoystick(e.clientX);
              }}
              onPointerMove={(e) => {
                if (joyDragging.current) updateJoystick(e.clientX);
              }}
              onPointerUp={() => {
                joyDragging.current = false;
                setJoyKnobX(0);
                onSteerChange(0);
              }}
              onPointerCancel={() => {
                joyDragging.current = false;
                setJoyKnobX(0);
                onSteerChange(0);
              }}
              className="relative flex h-20 w-36 touch-none select-none items-center justify-center rounded-full border-2 border-white/20 bg-[#101B35]/85 shadow-xl backdrop-blur-md sm:w-40"
            >
              <div className="h-1 w-24 rounded-full bg-white/15" />
              <div
                style={{ transform: `translateX(${joyKnobX}px)` }}
                className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#22D3EE] text-xs font-black text-white shadow-lg"
              >
                ↔
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM-RIGHT: PRND Automatic Gearbox + STOP & GAZ Pedals */}
        <div className="pointer-events-auto sm:order-3 shrink-0 flex items-end gap-1.5">
          {!isOnFoot ? (
            <div className="flex flex-col gap-1 rounded-2xl border border-white/15 bg-[#0B1224]/90 p-1.5 shadow-xl backdrop-blur-md">
              {(["P", "R", "N", "D"] as GearMode[]).map((g) => {
                const active = gear === g;
                let activeCls = "bg-[#2563EB] text-white";
                if (g === "P") activeCls = "bg-emerald-500 text-white";
                if (g === "R") activeCls = "bg-rose-500 text-white";
                if (g === "N") activeCls = "bg-amber-500 text-slate-950";
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onGearChange(g)}
                    className={`flex h-8 w-9 items-center justify-center rounded-xl font-mono text-xs font-black transition sm:h-9 sm:w-10 ${
                      active ? `${activeCls} shadow-md` : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex h-20 items-center justify-center rounded-2xl border border-sky-400/40 bg-[#0B1224]/90 px-3 text-center text-xs font-black text-sky-300 backdrop-blur-md">
              PIYODA
            </div>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onBrakeChange(1);
            }}
            onPointerUp={() => onBrakeChange(0)}
            onPointerCancel={() => onBrakeChange(0)}
            className={`flex h-24 w-16 touch-none select-none flex-col items-center justify-center rounded-2xl border-2 text-white shadow-xl transition active:scale-95 sm:h-28 sm:w-20 ${
              brakePressed
                ? "border-rose-300 bg-rose-600 shadow-rose-500/40"
                : "border-rose-500/40 bg-rose-950/85 hover:bg-rose-900"
            }`}
          >
            <span className="font-mono text-sm font-black tracking-wider">
              {isOnFoot ? "ORQA" : "STOP"}
            </span>
            <span className="mt-1 text-[10px] font-semibold text-rose-200">
              {isOnFoot ? "Qadam" : "Tormoz"}
            </span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onThrottleChange(1);
            }}
            onPointerUp={() => onThrottleChange(0)}
            onPointerCancel={() => onThrottleChange(0)}
            className={`flex h-28 w-16 touch-none select-none flex-col items-center justify-center rounded-2xl border-2 text-white shadow-xl transition active:scale-95 sm:h-32 sm:w-20 ${
              throttlePressed
                ? "border-[#22D3EE] bg-gradient-to-t from-[#2563EB] to-[#10B981] shadow-cyan-500/40"
                : "border-emerald-400/40 bg-emerald-950/85 hover:bg-emerald-900"
            }`}
          >
            <span className="font-mono text-sm font-black tracking-wider">
              {isOnFoot ? "OLDIN" : "GAZ"}
            </span>
            <span className="mt-1 text-[10px] font-semibold text-emerald-200">
              {isOnFoot ? "Yurish" : gear === "R" ? "Orqaga" : gear === "P" ? "Park" : "Yurish"}
            </span>
          </button>
        </div>
    </div>
  );
}
