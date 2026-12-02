import type {
  DriveGameMode,
  MissionStage,
  PickupItemState,
  TrafficMiniPose,
} from "../game3d/types";

interface DriveMiniMapProps {
  mode: DriveGameMode;
  carX: number;
  carZ: number;
  carYaw: number;
  isOnFoot: boolean;
  driverX: number;
  driverZ: number;
  stages: MissionStage[];
  pickups: PickupItemState[];
  traffic: TrafficMiniPose[];
  taxiPickup?: { x: number; z: number } | null;
  taxiDropoff?: { x: number; z: number } | null;
}

const AVTODROM_TARGETS = [
  { x: -44, z: -39, label: "1" },
  { x: -44, z: 7.5, label: "2" },
  { x: 34, z: 48, label: "3" },
  { x: 56, z: -4, label: "4" },
  { x: -2, z: -57.5, label: "5" },
];

const CITY_TARGETS = [
  { x: 0, z: -6, label: "1" },
  { x: 0, z: 15, label: "2" },
  { x: -22, z: 34, label: "3" },
  { x: -48, z: 2.5, label: "4" },
  { x: -48, z: -32, label: "5" },
];

const FREEROAM_TARGETS = [
  { x: 0, z: -14, label: "1" },
  { x: 0, z: 44, label: "2" },
  { x: -100, z: -24, label: "3" },
  { x: 0, z: 98, label: "4" },
  { x: 92, z: -24, label: "5" },
];

const RACE_TARGETS = [
  { x: 0, z: 112, label: "1" },
  { x: 100, z: 6, label: "2" },
  { x: -104, z: 6, label: "3" },
];

function worldToSvg(x: number, z: number): { sx: number; sy: number } {
  const sx = 70 - x * 0.4;
  const sy = 70 - z * 0.4;
  return { sx, sy };
}

export function DriveMiniMap({
  mode,
  carX,
  carZ,
  carYaw,
  isOnFoot,
  driverX,
  driverZ,
  stages,
  pickups,
  traffic,
  taxiPickup,
  taxiDropoff,
}: DriveMiniMapProps) {
  const targets =
    mode === "avtodrom"
      ? AVTODROM_TARGETS
      : mode === "city"
        ? CITY_TARGETS
        : mode === "race"
          ? RACE_TARGETS
          : FREEROAM_TARGETS;
  const activeIdx = Math.max(0, stages.findIndex((s) => !s.done));
  const carPos = worldToSvg(carX, carZ);
  const walkerPos = worldToSvg(driverX, driverZ);
  const carDeg = -(carYaw * 180) / Math.PI;

  return (
    <div className="pointer-events-none overflow-hidden rounded-2xl border border-white/20 bg-[#0B1224]/88 p-2 shadow-xl backdrop-blur-md">
      <div className="mb-1 flex items-center justify-between px-1 text-[10px] font-extrabold uppercase tracking-wider text-[#22D3EE]">
        <span>GPS Radar</span>
        <span className="text-slate-300">
          {mode === "avtodrom"
            ? "Avtodrom"
            : mode === "city"
              ? "Shahar"
              : mode === "race"
                ? "Poyga"
                : "Ochiq"}
        </span>
      </div>

      <svg viewBox="0 0 140 140" className="h-28 w-28 rounded-xl bg-[#111e36] sm:h-32 sm:w-32">
        {mode !== "race" ? (
          <>
            <rect
              x={70 - 135 * 0.4}
              y={70 - 135 * 0.4}
              width={270 * 0.4}
              height={270 * 0.4}
              rx="6"
              fill="none"
              stroke="#1e293b"
              strokeWidth="5.5"
            />
            <line x1="16" y1={70 + 24 * 0.4} x2="124" y2={70 + 24 * 0.4} stroke="#1e293b" strokeWidth="4.2" />
            <line x1="70" y1="16" x2="70" y2="124" stroke="#1e293b" strokeWidth="4.2" />
          </>
        ) : (
          <ellipse
            cx="70"
            cy="70"
            rx={106 * 0.4}
            ry={108 * 0.4}
            fill="none"
            stroke="#334155"
            strokeWidth="6.5"
          />
        )}

        {mode === "avtodrom" && (
          <g fill="none" stroke="#334155" strokeWidth="5.2" strokeLinejoin="round">
            <rect
              x={70 - 44 * 0.4}
              y={70 - 48 * 0.4}
              width={88 * 0.4}
              height={104 * 0.4}
            />
          </g>
        )}

        {mode === "city" && (
          <g fill="none" stroke="#334155" strokeWidth="5.2" strokeLinejoin="round">
            <path d={`M 70 92 L 70 ${70 - 34 * 0.4} L ${70 + 48 * 0.4} ${70 - 34 * 0.4} L ${70 + 48 * 0.4} ${70 + 32 * 0.4}`} />
          </g>
        )}

        {mode === "freeroam" && (
          <circle
            cx="70"
            cy={70 - 44 * 0.4}
            r={19 * 0.4}
            fill="none"
            stroke="#334155"
            strokeWidth="5"
          />
        )}

        {taxiPickup && (
          <circle
            cx={worldToSvg(taxiPickup.x, taxiPickup.z).sx}
            cy={worldToSvg(taxiPickup.x, taxiPickup.z).sy}
            r="4.2"
            fill="#FACC15"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
        )}

        {taxiDropoff && (
          <circle
            cx={worldToSvg(taxiDropoff.x, taxiDropoff.z).sx}
            cy={worldToSvg(taxiDropoff.x, taxiDropoff.z).sy}
            r="4.2"
            fill="#10B981"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
        )}

        {pickups
          .filter((p) => !p.collected)
          .map((p) => {
            const pt = worldToSvg(p.x, p.z);
            return (
              <circle
                key={p.id}
                cx={pt.sx}
                cy={pt.sy}
                r="2.0"
                fill={p.kind === "coin" ? "#FACC15" : "#22D3EE"}
              />
            );
          })}

        {traffic.map((t, idx) => {
          const tp = worldToSvg(t.x, t.z);
          const isAmb = t.kind === "ambulance";
          const isGhost = t.kind === "ghost";
          const isRacer = t.kind === "racer";
          return (
            <circle
              key={idx}
              cx={tp.sx}
              cy={tp.sy}
              r={isAmb || isRacer || isGhost ? "3.2" : "2.0"}
              fill={isAmb ? "#EF4444" : isGhost ? "#22D3EE" : isRacer ? "#F97316" : "#94A3B8"}
              fillOpacity={isGhost ? 0.65 : 1}
              stroke={isAmb || isGhost ? "#FFFFFF" : "none"}
              strokeWidth={isAmb || isGhost ? "0.9" : "0"}
            />
          );
        })}

        {targets.map((pt, i) => {
          const p = worldToSvg(pt.x, pt.z);
          const done = stages[i]?.done;
          const isActive = i === activeIdx;
          return (
            <g key={pt.label} transform={`translate(${p.sx}, ${p.sy})`}>
              {isActive && <circle r="7.5" fill="#22D3EE" opacity="0.3" />}
              <circle
                r="4.4"
                fill={done ? "#10B981" : isActive ? "#22D3EE" : "#475569"}
                stroke="#0F172A"
                strokeWidth="1.2"
              />
              <text
                y="2.0"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="5.4"
                fontWeight="900"
              >
                {done ? "✓" : pt.label}
              </text>
            </g>
          );
        })}

        <g transform={`translate(${carPos.sx}, ${carPos.sy}) rotate(${carDeg})`}>
          <polygon
            points="0,-5.8 4.2,4.2 0,2.0 -4.2,4.2"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth="1.2"
          />
        </g>

        {isOnFoot && (
          <circle
            cx={walkerPos.sx}
            cy={walkerPos.sy}
            r="3.0"
            fill="#38BDF8"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
        )}
      </svg>
    </div>
  );
}
