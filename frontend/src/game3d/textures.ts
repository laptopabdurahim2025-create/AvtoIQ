import * as THREE from "three";

export function createAsphaltTextures(
  repeatX = 16,
  repeatY = 16
): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colCanvas = document.createElement("canvas");
  colCanvas.width = size;
  colCanvas.height = size;
  const colCtx = colCanvas.getContext("2d")!;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext("2d")!;

  const normCanvas = document.createElement("canvas");
  normCanvas.width = size;
  normCanvas.height = size;
  const normCtx = normCanvas.getContext("2d")!;

  // Rich weathered asphalt base + subtle dual tire wear tracks
  colCtx.fillStyle = "#2b323d";
  colCtx.fillRect(0, 0, size, size);
  colCtx.fillStyle = "rgba(18, 22, 28, 0.28)";
  colCtx.fillRect(108, 0, 74, size);
  colCtx.fillRect(330, 0, 74, size);

  roughCtx.fillStyle = "rgb(205, 205, 205)";
  roughCtx.fillRect(0, 0, size, size);
  // Subtle smoother tire tracks
  roughCtx.fillStyle = "rgb(150, 150, 150)";
  roughCtx.fillRect(108, 0, 74, size);
  roughCtx.fillRect(330, 0, 74, size);

  normCtx.fillStyle = "rgb(128, 128, 255)";
  normCtx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 24000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = rand() > 0.7 ? 3 : 2;
    const shade = 26 + Math.floor(rand() * 44);
    colCtx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 9})`;
    colCtx.fillRect(x, y, w, w);

    const nx = 114 + Math.floor(rand() * 28);
    const ny = 114 + Math.floor(rand() * 28);
    normCtx.fillStyle = `rgb(${nx}, ${ny}, 248)`;
    normCtx.fillRect(x, y, 2, 2);

    const rv = 155 + Math.floor(rand() * 85);
    roughCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    roughCtx.fillRect(x, y, 2, 2);
  }

  // Hairline tarmac tar seams for authentic city road realism
  colCtx.strokeStyle = "rgba(15, 20, 28, 0.55)";
  colCtx.lineWidth = 2;
  for (let s = 0; s < 5; s++) {
    colCtx.beginPath();
    let cx = rand() * size;
    let cy = rand() * size;
    colCtx.moveTo(cx, cy);
    for (let k = 0; k < 6; k++) {
      cx += (rand() - 0.5) * 90;
      cy += 45 + rand() * 50;
      colCtx.lineTo(cx, cy);
    }
    colCtx.stroke();
  }

  const wrap = (c: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: wrap(colCanvas, true),
    normalMap: wrap(normCanvas, false),
    roughnessMap: wrap(roughCanvas, false),
  };
}

export function createGrassTexture(repeatX = 32, repeatY = 32): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#315f35";
  ctx.fillRect(0, 0, 512, 512);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 18000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const g = 76 + Math.floor(rand() * 54);
    const warm = rand() > 0.72 ? 14 : 0;
    ctx.fillStyle = `rgb(${Math.floor(g * 0.46) + warm}, ${g}, ${Math.floor(g * 0.41)})`;
    ctx.fillRect(x, y, 2, rand() > 0.5 ? 4 : 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSidewalkTexture(repeatX = 16, repeatY = 2): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCurbStripeTexture(repeatLen = 10): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(128, 0, 128, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatLen, 1);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHazardStripeTexture(repeatLen = 4): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(64, 0);
  ctx.lineTo(128, 64);
  ctx.lineTo(128, 128);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(64, 128);
  ctx.lineTo(0, 128);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatLen, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChevronFlowTexture(repeatLen = 6): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(22, 92);
  ctx.lineTo(64, 34);
  ctx.lineTo(106, 92);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatLen);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBannerTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, "#101B35");
  grad.addColorStop(0.5, "#1E3A8A");
  grad.addColorStop(1, "#0E7490");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = "#22D3EE";
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 40px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, 48);

  ctx.fillStyle = "#22D3EE";
  ctx.font = "bold 20px Inter, sans-serif";
  ctx.fillText(subtitle, 256, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAsphaltStencilTexture(
  label: string,
  color = "#FFFFFF",
  bg = "rgba(0,0,0,0)"
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext("2d")!;
  if (bg !== "rgba(0,0,0,0)") {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
  }
  ctx.fillStyle = color;
  ctx.font = "900 72px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 82);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
