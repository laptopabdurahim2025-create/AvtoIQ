import {
  Box,
  Car,
  Compass,
  Crown,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
  Trees,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";

interface GlbFileEntry {
  name: string;
  url: string;
  sizeBytes: number;
}

interface AdminCustomVehicle {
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
  isActive: boolean;
}

interface AdminMapProp {
  id: string;
  mode: "avtodrom" | "city" | "freeroam" | "all";
  category: "nature" | "building" | "sign" | "custom";
  label: string;
  modelUrl: string;
  x: number;
  z: number;
  y: number;
  rotY: number;
  scale: number;
  targetHeight: number;
  isActive: boolean;
}

export function Admin3DStudioTab() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [vehicles, setVehicles] = useState<AdminCustomVehicle[]>([]);
  const [propsList, setPropsList] = useState<AdminMapProp[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<GlbFileEntry[]>([]);
  const [builtinNature, setBuiltinNature] = useState<GlbFileEntry[]>([]);

  // Upload state
  const [uploadKind, setUploadKind] = useState<"car" | "prop">("car");
  const [uploading, setUploading] = useState(false);

  // New Vehicle form
  const [vName, setVName] = useState("");
  const [vSubtitle, setVSubtitle] = useState("Startap Premium Avtomobil • 3D GLB");
  const [vBadge, setVBadge] = useState("Yangi GLB");
  const [vDescription, setVDescription] = useState(
    "Admin panel orqali qo‘shilgan maxsus 3D GLB avtomobil."
  );
  const [vModelUrl, setVModelUrl] = useState("");
  const [vPriceCoins, setVPriceCoins] = useState(150);
  const [vIsPremium, setVIsPremium] = useState(false);
  const [vMaxSpeed, setVMaxSpeed] = useState(125);
  const [vAccel, setVAccel] = useState(11.5);
  const [vIsElectric, setVIsElectric] = useState(false);
  const [vIsPolice, setVIsPolice] = useState(false);
  const [vTargetWidth, setVTargetWidth] = useState(1.98);
  const [vTargetHeight, setVTargetHeight] = useState(1.62);
  const [vTargetLength, setVTargetLength] = useState(4.4);
  const [savingVehicle, setSavingVehicle] = useState(false);

  // New / Edit Map Prop form
  const [editingPropId, setEditingPropId] = useState<string | null>(null);
  const [pLabel, setPLabel] = useState("Yangi Chinor Daraxti");
  const [pMode, setPMode] = useState<"all" | "avtodrom" | "city" | "freeroam">("all");
  const [pCategory, setPCategory] = useState<"nature" | "building" | "sign" | "custom">(
    "nature"
  );
  const [pModelUrl, setPModelUrl] = useState("/models/props/grass-trees.glb");
  const [pX, setPX] = useState(28);
  const [pZ, setPZ] = useState(-16);
  const [pY, setPY] = useState(0);
  const [pRotDeg, setPRotDeg] = useState(0);
  const [pTargetHeight, setPTargetHeight] = useState(7.5);
  const [pScale, setPScale] = useState(1);
  const [savingProp, setSavingProp] = useState(false);

  const loadStudio = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/3d/studio");
      setVehicles(data.vehicles || []);
      setPropsList(data.props || []);
      const uploaded: GlbFileEntry[] = data.files?.uploaded || [];
      const builtin: GlbFileEntry[] = data.files?.builtinNature || [];
      setUploadedFiles(uploaded);
      setBuiltinNature(builtin);
      setVModelUrl((cur) => cur || uploaded.find((f) => f.url.includes("/cars/"))?.url || uploaded[0]?.url || "/models/cars/byd.glb");
      setPModelUrl((cur) => cur || builtin[0]?.url || "/models/props/grass-trees.glb");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadStudio();
  }, [loadStudio]);

  const handleGlbUpload = async (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".glb")) {
      showToast("Faqat .glb (binary glTF 2.0) fayl yuklang!", "error");
      return;
    }
    setUploading(true);
    try {
      const buffer = await file.arrayBuffer();
      const { data } = await api.post(
        `/admin/3d/upload?kind=${uploadKind}&name=${encodeURIComponent(file.name)}`,
        buffer,
        {
          headers: { "Content-Type": "application/octet-stream" },
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
        }
      );
      showToast(
        `3D fayl yuklandi: ${data.fileName} (${Math.round(data.sizeBytes / 1024)} KB)`,
        "success"
      );
      if (uploadKind === "car") {
        setVModelUrl(data.url);
      } else {
        setPModelUrl(data.url);
      }
      await loadStudio();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim() || !vModelUrl.trim()) {
      showToast("Avtomobil nomi va GLB manzilini kiriting.", "error");
      return;
    }
    setSavingVehicle(true);
    try {
      await api.post("/admin/3d/vehicles", {
        name: vName.trim(),
        subtitle: vSubtitle.trim(),
        badge: vBadge.trim() || "Yangi GLB",
        description: vDescription.trim(),
        modelUrl: vModelUrl.trim(),
        priceCoins: Number(vPriceCoins) || 0,
        isPremium: vIsPremium,
        maxSpeedKmh: Number(vMaxSpeed) || 115,
        accelForce: Number(vAccel) || 10.5,
        isElectric: vIsElectric,
        isPolice: vIsPolice,
        targetWidth: Number(vTargetWidth) || 1.98,
        targetHeight: Number(vTargetHeight) || 1.62,
        targetLength: Number(vTargetLength) || 4.4,
      });
      showToast("Yangi 3D avtomobil Avtosalonga qo‘shildi!", "success");
      setVName("");
      await loadStudio();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleToggleVehicle = async (v: AdminCustomVehicle) => {
    try {
      await api.patch(`/admin/3d/vehicles/${v.id}`, { isActive: !v.isActive });
      showToast(v.isActive ? "Avtomobil vaqtincha yashirildi." : "Avtomobil faollashtirildi.", "info");
      await loadStudio();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    try {
      await api.delete(`/admin/3d/vehicles/${id}`);
      showToast("Custom avtomobil o‘chirildi.", "info");
      await loadStudio();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleSaveProp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProp(true);
    const payload = {
      mode: pMode,
      category: pCategory,
      label: pLabel.trim() || "3D Obyekt",
      modelUrl: pModelUrl.trim(),
      x: Number(pX),
      z: Number(pZ),
      y: Number(pY),
      rotY: (Number(pRotDeg) * Math.PI) / 180,
      scale: Number(pScale) || 1,
      targetHeight: Number(pTargetHeight) || 7.5,
    };
    try {
      if (editingPropId) {
        await api.patch(`/admin/3d/props/${editingPropId}`, payload);
        showToast("Xarita obyekti joylashuvi yangilandi!", "success");
        setEditingPropId(null);
      } else {
        await api.post("/admin/3d/props", payload);
        showToast("Xaritaga yangi 3D obyekt qo‘shildi!", "success");
      }
      await loadStudio();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setSavingProp(false);
    }
  };

  const startEditProp = (prop: AdminMapProp) => {
    setEditingPropId(prop.id);
    setPLabel(prop.label);
    setPMode(prop.mode);
    setPCategory(prop.category);
    setPModelUrl(prop.modelUrl);
    setPX(Math.round(prop.x * 10) / 10);
    setPZ(Math.round(prop.z * 10) / 10);
    setPY(Math.round(prop.y * 10) / 10);
    setPRotDeg(Math.round((prop.rotY * 180) / Math.PI));
    setPTargetHeight(prop.targetHeight);
    setPScale(prop.scale);
  };

  const handleDeleteProp = async (id: string) => {
    try {
      await api.delete(`/admin/3d/props/${id}`);
      if (editingPropId === id) setEditingPropId(null);
      showToast("3D obyekt xaritadan o‘chirildi.", "info");
      await loadStudio();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleMapSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    // Match 3D world orientation: left=+X? Let's use clean direct map: X = (nx - 0.5)*320, Z = (ny - 0.5)*320
    const worldX = Math.round((nx - 0.5) * 320);
    const worldZ = Math.round((ny - 0.5) * 320);
    setPX(Math.max(-210, Math.min(210, worldX)));
    setPZ(Math.max(-210, Math.min(210, worldZ)));
  };

  const allPropModelOptions = [
    ...uploadedFiles.map((f) => ({ label: `[Yuklangan] ${f.name}`, url: f.url })),
    ...builtinNature.map((f) => ({ label: `[Tayyor GLB] ${f.name}`, url: f.url })),
  ];

  const allCarModelOptions = [
    ...uploadedFiles.map((f) => ({
      label: `[Yuklangan] ${f.name} (${Math.round(f.sizeBytes / 1024)} KB)`,
      url: f.url,
    })),
    { label: "[Standart] /models/cars/matiz.glb", url: "/models/cars/matiz.glb" },
    { label: "[Standart] /models/cars/spark.glb", url: "/models/cars/spark.glb" },
    { label: "[Standart] /models/cars/byd.glb", url: "/models/cars/byd.glb" },
    { label: "[Standart] /models/cars/police.glb", url: "/models/cars/police.glb" },
    { label: "[Standart] /models/low-poly_sedan_car.glb", url: "/models/low-poly_sedan_car.glb" },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md">
            <Box className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              3D Studio CMS — Mashinalar, Monetizatsiya & Xarita Muharriri
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Yangi .glb avtomobil yuklang, Tanga/PRO narx qo‘ying yoki xaritada daraxt/binolarni joylashtiring.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadStudio()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Yangilash
        </button>
      </div>

      {/* 1. Binary GLB Uploader */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
          <Upload className="h-4 w-4 text-brand-600" />
          1. Serverga Yangi 3D Model (.glb) Yuklash (45 MB gacha)
        </h3>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setUploadKind("car")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                uploadKind === "car"
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Avtomobil (.glb)
            </button>
            <button
              type="button"
              onClick={() => setUploadKind("prop")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                uploadKind === "prop"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Tabiat / Bino / Obyekt (.glb)
            </button>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-cyan-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>{uploading ? "Yuklanmoqda..." : ".GLB Fayl Tanlash va Yuklash"}</span>
            <input
              type="file"
              accept=".glb"
              disabled={uploading}
              onChange={(e) => void handleGlbUpload(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <span className="text-xs text-slate-500">
            Yuklangan fayllar: <strong>{uploadedFiles.length} ta</strong> • Tayyor tabiat/yo‘l:{" "}
            <strong>{builtinNature.length} ta</strong>
          </span>
        </div>
      </div>

      {/* 2. Vehicles & Monetization CMS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateVehicle}
          className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 text-xs shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Car className="h-4 w-4 text-amber-500" />
            2. Avtosalonga 3D Mashina Qo‘shish (Pullik / PRO)
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">Mashina nomi *</label>
              <input
                type="text"
                required
                value={vName}
                onChange={(e) => setVName(e.target.value)}
                placeholder="Malibu 2 Turbo"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Badge</label>
              <input
                type="text"
                value={vBadge}
                onChange={(e) => setVBadge(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold">Qisqa sarlavha *</label>
            <input
              type="text"
              required
              value={vSubtitle}
              onChange={(e) => setVSubtitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold">3D GLB Model fayli</label>
            <select
              value={vModelUrl}
              onChange={(e) => setVModelUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
            >
              {allCarModelOptions.map((o) => (
                <option key={o.url} value={o.url}>
                  {o.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={vModelUrl}
              onChange={(e) => setVModelUrl(e.target.value)}
              placeholder="/uploads/3d/cars/..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block font-bold">Narx (Tanga)</label>
              <input
                type="number"
                min={0}
                max={50000}
                value={vPriceCoins}
                onChange={(e) => setVPriceCoins(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Tezlik (km/s)</label>
              <input
                type="number"
                min={40}
                max={240}
                value={vMaxSpeed}
                onChange={(e) => setVMaxSpeed(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Tezlanish</label>
              <input
                type="number"
                step="0.5"
                min={3}
                max={25}
                value={vAccel}
                onChange={(e) => setVAccel(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block font-bold">Eni (m)</label>
              <input
                type="number"
                step="0.05"
                value={vTargetWidth}
                onChange={(e) => setVTargetWidth(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Bo‘yi (m)</label>
              <input
                type="number"
                step="0.05"
                value={vTargetHeight}
                onChange={(e) => setVTargetHeight(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Uzunligi (m)</label>
              <input
                type="number"
                step="0.05"
                value={vTargetLength}
                onChange={(e) => setVTargetLength(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold">Tavsif</label>
            <textarea
              rows={2}
              required
              value={vDescription}
              onChange={(e) => setVDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
              <input
                type="checkbox"
                checked={vIsPremium}
                onChange={(e) => setVIsPremium(e.target.checked)}
              />
              <Crown className="h-3.5 w-3.5" /> Faqat PRO (Pullik)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold">
              <input
                type="checkbox"
                checked={vIsElectric}
                onChange={(e) => setVIsElectric(e.target.checked)}
              />
              Elektromobil (EV)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold">
              <input
                type="checkbox"
                checked={vIsPolice}
                onChange={(e) => setVIsPolice(e.target.checked)}
              />
              Patrul / Sirena
            </label>
          </div>

          <button
            type="submit"
            disabled={savingVehicle}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-xs font-extrabold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {savingVehicle ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Avtosalonga Qo‘shish
          </button>
        </form>

        {/* Custom Vehicles List */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Admin Mashinalari ({vehicles.length} ta)
          </h3>
          {vehicles.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              Hali admin paneldan maxsus avtomobil qo‘shilmagan. Chap tomondan .glb mashina yarating.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-3.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {v.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          v.isPremium
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            : v.priceCoins > 0
                              ? "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300"
                              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                        }`}
                      >
                        {v.isPremium
                          ? "PRO Obuna"
                          : v.priceCoins > 0
                            ? `${v.priceCoins} Tanga`
                            : "Bepul"}
                      </span>
                      {!v.isActive && (
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          Yashirilgan
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">{v.modelUrl}</p>
                    <p className="text-[11px] text-slate-500">
                      {v.maxSpeedKmh} km/s • Dinamika: {v.accelForce} • O‘lcham: {v.targetWidth}×{v.targetHeight}×{v.targetLength}m
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleVehicle(v)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      {v.isActive ? "Yashirish" : "Faollashtirish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteVehicle(v.id)}
                      className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Map & Nature Prop Editor */}
      <div className="grid grid-cols-1 gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-3 lg:col-span-5">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Trees className="h-4 w-4 text-emerald-500" />
            3. Xarita & Tabiat GLB Joylashtirish (Bosib Koordinata Tanlang)
          </h3>
          <p className="text-xs text-slate-500">
            Pastdagi 2D xaritaga bosing — tanlangan <code className="font-mono">X / Z</code> koordinata avtomatik to‘ldiriladi!
          </p>

          <svg
            viewBox="-160 -160 320 320"
            onClick={handleMapSvgClick}
            className="h-72 w-full cursor-crosshair rounded-2xl border border-slate-300 bg-[#0B1224] shadow-inner dark:border-slate-700"
          >
            {/* Grid lines */}
            {[-120, -60, 0, 60, 120].map((v) => (
              <g key={v}>
                <line x1={v} y1={-160} x2={v} y2={160} stroke="#1e293b" strokeWidth="1" />
                <line x1={-160} y1={v} x2={160} y2={v} stroke="#1e293b" strokeWidth="1" />
              </g>
            ))}
            {/* Schematic City Roads & Avtodrom */}
            <rect x={-56} y={-68} width={112} height={112} fill="none" stroke="#334155" strokeWidth="4" />
            <circle cx={0} cy={44} r={18} fill="none" stroke="#0284c7" strokeWidth="3" />
            <line x1={-145} y1={-24} x2={145} y2={-24} stroke="#475569" strokeWidth="4" />
            <line x1={-145} y1={72} x2={145} y2={72} stroke="#475569" strokeWidth="4" />
            <line x1={0} y1={-145} x2={0} y2={145} stroke="#475569" strokeWidth="4" />
            <line x1={64} y1={-145} x2={64} y2={145} stroke="#78350f" strokeWidth="2.5" strokeDasharray="4 4" />
            <text x={-100} y={-32} fill="#22d3ee" fontSize="8" fontWeight="bold">EV</text>
            <text x={-35} y={-102} fill="#f43f5e" fontSize="8" fontWeight="bold">AZS</text>
            <text x={5} y={96} fill="#facc15" fontSize="8" fontWeight="bold">RADAR</text>

            {/* Saved Custom Props Pins */}
            {propsList.map((pr) => (
              <circle
                key={pr.id}
                cx={pr.x}
                cy={pr.z}
                r={editingPropId === pr.id ? 5 : 3.5}
                fill={pr.isActive ? "#10b981" : "#64748b"}
                stroke="#ffffff"
                strokeWidth="1"
              />
            ))}

            {/* Current Editor Target Crosshair */}
            <g transform={`translate(${pX}, ${pZ})`}>
              <circle r={6} fill="rgba(34, 211, 238, 0.25)" stroke="#22d3ee" strokeWidth="1.5" />
              <line x1={-8} y1={0} x2={8} y2={0} stroke="#22d3ee" strokeWidth="1.2" />
              <line x1={0} y1={-8} x2={0} y2={8} stroke="#22d3ee" strokeWidth="1.2" />
            </g>
          </svg>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <form onSubmit={handleSaveProp} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold">Obyekt nomi *</label>
              <input
                type="text"
                required
                value={pLabel}
                onChange={(e) => setPLabel(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold">3D Model (.glb)</label>
              <select
                value={pModelUrl}
                onChange={(e) => setPModelUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                {allPropModelOptions.map((o) => (
                  <option key={o.url} value={o.url}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold">Xarita rejimi</label>
              <select
                value={pMode}
                onChange={(e) => setPMode(e.target.value as AdminMapProp["mode"])}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">Barcha rejimlar</option>
                <option value="avtodrom">Avtodrom</option>
                <option value="city">Shahar</option>
                <option value="freeroam">Ochiq xarita</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold">Turkum</label>
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value as AdminMapProp["category"])}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="nature">Tabiat / Daraxt / Maysa</option>
                <option value="building">Bino / Inshoot</option>
                <option value="sign">Belgi / Chiroq</option>
                <option value="custom">Maxsus obyekt</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block font-bold">X (-220..220)</label>
                <input
                  type="number"
                  step="0.5"
                  value={pX}
                  onChange={(e) => setPX(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Z (-220..220)</label>
                <input
                  type="number"
                  step="0.5"
                  value={pZ}
                  onChange={(e) => setPZ(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Balandlik (m)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={50}
                  value={pTargetHeight}
                  onChange={(e) => setPTargetHeight(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-bold">Burilish (°)</label>
                <input
                  type="number"
                  value={pRotDeg}
                  onChange={(e) => setPRotDeg(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Y siljish</label>
                <input
                  type="number"
                  step="0.2"
                  value={pY}
                  onChange={(e) => setPY(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={savingProp}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {savingProp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
                {editingPropId ? "Joylashuvni Yangilash" : "Xaritaga Joylashtirish"}
              </button>
              {editingPropId && (
                <button
                  type="button"
                  onClick={() => setEditingPropId(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold dark:border-slate-700"
                >
                  Bekor
                </button>
              )}
            </div>
          </form>

          {/* Saved Map Props List */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              <Compass className="h-3.5 w-3.5 text-emerald-500" />
              Xaritadagi Custom Obyektlar ({propsList.length} ta)
            </p>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {propsList.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Hali xaritaga custom obyekt qo‘shilmagan. Xaritani bosib birinchi daraxt yoki binoni qo‘ying.
                </p>
              ) : (
                propsList.map((pr) => (
                  <div
                    key={pr.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">
                        {pr.label}{" "}
                        <span className="font-mono text-[10px] text-emerald-600">
                          ({Math.round(pr.x)}, {Math.round(pr.z)}) • {pr.mode}
                        </span>
                      </p>
                      <p className="truncate font-mono text-[10px] text-slate-500">{pr.modelUrl}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditProp(pr)}
                        className="rounded-lg border border-slate-200 px-2 py-1 font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        Ko‘chirish
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProp(pr.id)}
                        className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
