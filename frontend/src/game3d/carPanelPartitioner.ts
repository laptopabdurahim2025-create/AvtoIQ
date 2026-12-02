import * as THREE from "three";
import type { VehicleId } from "./types";

export interface ExtractedCarPanels {
  doors: {
    fl?: THREE.Object3D;
    fr?: THREE.Object3D;
    rl?: THREE.Object3D;
    rr?: THREE.Object3D;
  };
  trunk?: THREE.Object3D;
  hood?: THREE.Object3D;
  lights: {
    front: THREE.MeshStandardMaterial[];
    brake: THREE.MeshStandardMaterial[];
    turnLeft: THREE.MeshStandardMaterial[];
    turnRight: THREE.MeshStandardMaterial[];
  };
}

type PanelKey = "fl" | "fr" | "rl" | "rr" | "trunk" | "hood";

interface WorldBoxRule {
  panel: PanelKey;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

function getBoxRulesForCar(vehicleId: VehicleId): WorldBoxRule[] {
  if (vehicleId === "cobalt") {
    return [
      { panel: "trunk", minX: -0.74, maxX: 0.74, minY: 0.78, maxY: 1.48, minZ: -2.02, maxZ: -1.16 },
      { panel: "hood", minX: -0.74, maxX: 0.74, minY: 0.76, maxY: 1.38, minZ: 1.05, maxZ: 2.0 },
    ];
  }
  if (vehicleId === "spark") {
    return [
      { panel: "fl", minX: 0.54, maxX: 1.1, minY: 0.22, maxY: 1.56, minZ: -0.28, maxZ: 0.96 },
      { panel: "fr", minX: -1.1, maxX: -0.54, minY: 0.22, maxY: 1.56, minZ: -0.28, maxZ: 0.96 },
      { panel: "rl", minX: 0.44, maxX: 1.0, minY: 0.22, maxY: 1.56, minZ: -1.46, maxZ: -0.28 },
      { panel: "rr", minX: -1.0, maxX: -0.44, minY: 0.22, maxY: 1.56, minZ: -1.46, maxZ: -0.28 },
      { panel: "trunk", minX: -0.76, maxX: 0.76, minY: 0.58, maxY: 1.66, minZ: -2.02, maxZ: -1.42 },
      { panel: "hood", minX: -0.76, maxX: 0.76, minY: 0.66, maxY: 1.25, minZ: 1.16, maxZ: 2.0 },
    ];
  }
  if (vehicleId === "byd") {
    return [
      { panel: "fl", minX: 0.62, maxX: 1.12, minY: 0.22, maxY: 1.58, minZ: -0.14, maxZ: 0.88 },
      { panel: "fr", minX: -1.12, maxX: -0.62, minY: 0.22, maxY: 1.58, minZ: -0.14, maxZ: 0.88 },
      { panel: "rl", minX: 0.58, maxX: 1.06, minY: 0.22, maxY: 1.58, minZ: -1.26, maxZ: -0.14 },
      { panel: "rr", minX: -1.06, maxX: -0.58, minY: 0.22, maxY: 1.58, minZ: -1.26, maxZ: -0.14 },
      { panel: "trunk", minX: -0.74, maxX: 0.74, minY: 0.60, maxY: 1.68, minZ: -2.02, maxZ: -1.32 },
      { panel: "hood", minX: -0.82, maxX: 0.82, minY: 0.74, maxY: 1.26, minZ: 1.05, maxZ: 1.92 },
    ];
  }
  if (vehicleId === "police") {
    return [
      { panel: "fl", minX: 0.58, maxX: 1.08, minY: 0.22, maxY: 1.54, minZ: -0.22, maxZ: 0.92 },
      { panel: "fr", minX: -1.08, maxX: -0.58, minY: 0.22, maxY: 1.54, minZ: -0.22, maxZ: 0.92 },
      { panel: "rl", minX: 0.58, maxX: 1.04, minY: 0.22, maxY: 1.54, minZ: -1.22, maxZ: -0.22 },
      { panel: "rr", minX: -1.04, maxX: -0.58, minY: 0.22, maxY: 1.54, minZ: -1.22, maxZ: -0.22 },
      { panel: "trunk", minX: -0.78, maxX: 0.78, minY: 0.68, maxY: 1.44, minZ: -2.4, maxZ: -1.36 },
      { panel: "hood", minX: -0.78, maxX: 0.78, minY: 0.68, maxY: 1.38, minZ: 1.08, maxZ: 2.34 },
    ];
  }
  return [];
}

function pointInRule(x: number, y: number, z: number, r: WorldBoxRule): boolean {
  return (
    x >= r.minX &&
    x <= r.maxX &&
    y >= r.minY &&
    y <= r.maxY &&
    z >= r.minZ &&
    z <= r.maxZ
  );
}

function buildSubGeometryFromTris(
  srcGeo: THREE.BufferGeometry,
  triIndices: number[]
): THREE.BufferGeometry | null {
  if (triIndices.length === 0) return null;
  const srcIndex = srcGeo.getIndex();
  const srcAttrs = srcGeo.attributes;
  const oldToNew = new Map<number, number>();
  const newIndices: number[] = [];
  const usedVerts: number[] = [];

  for (let i = 0; i < triIndices.length; i++) {
    const tBase = triIndices[i] * 3;
    for (let k = 0; k < 3; k++) {
      const oldV = srcIndex ? srcIndex.getX(tBase + k) : tBase + k;
      let mapped = oldToNew.get(oldV);
      if (mapped === undefined) {
        mapped = usedVerts.length;
        oldToNew.set(oldV, mapped);
        usedVerts.push(oldV);
      }
      newIndices.push(mapped);
    }
  }

  const out = new THREE.BufferGeometry();
  for (const attrName of Object.keys(srcAttrs)) {
    const attr = srcAttrs[attrName] as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
    if (!attr) continue;
    const itemSize = attr.itemSize;
    if (itemSize < 1 || itemSize > 4) continue;
    // Use BufferAttribute accessors (.getX/Y/Z/W) so both packed InterleavedBufferAttribute & quantized GLTF attributes decode cleanly without NaNs!
    const dstArr = new Float32Array(usedVerts.length * itemSize);
    for (let i = 0; i < usedVerts.length; i++) {
      const ov = usedVerts[i];
      const base = i * itemSize;
      dstArr[base] = attr.getX(ov);
      if (itemSize >= 2) dstArr[base + 1] = attr.getY(ov);
      if (itemSize >= 3) dstArr[base + 2] = attr.getZ(ov);
      if (itemSize >= 4) dstArr[base + 3] = attr.getW(ov);
    }
    out.setAttribute(attrName, new THREE.BufferAttribute(dstArr, itemSize));
  }
  out.setIndex(newIndices);
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function splitMeshTrianglesByPredicate(
  mesh: THREE.Mesh,
  fittedRootInv: THREE.Matrix4,
  classifyTri: (cx: number, cy: number, cz: number, islandSpanZ: number) => string | null
): Map<string, number[]> | null {
  const geo = mesh.geometry;
  const pos = geo.getAttribute("position") as THREE.BufferAttribute | undefined;
  if (!pos) return null;
  const idx = geo.getIndex();
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  if (triCount === 0) return null;

  const toFitted = new THREE.Matrix4().multiplyMatrices(fittedRootInv, mesh.matrixWorld);

  // Connected vertex islands in local mesh space so whole sub-assemblies stay intact when possible
  const vCount = pos.count;
  const parent = new Int32Array(vCount);
  const posHash = new Map<string, number>();
  for (let i = 0; i < vCount; i++) {
    parent[i] = i;
    const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    const existing = posHash.get(k);
    if (existing !== undefined) parent[i] = existing;
    else posHash.set(k, i);
  }
  const find = (x: number) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const unite = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let t = 0; t < triCount; t++) {
    const b = t * 3;
    const a = idx ? idx.getX(b) : b;
    const c1 = idx ? idx.getX(b + 1) : b + 1;
    const c2 = idx ? idx.getX(b + 2) : b + 2;
    unite(a, c1);
    unite(a, c2);
  }

  const islMinZ = new Map<number, number>();
  const islMaxZ = new Map<number, number>();
  const vTmp = new THREE.Vector3();
  for (let i = 0; i < vCount; i++) {
    const r = find(i);
    vTmp.fromBufferAttribute(pos, i).applyMatrix4(toFitted);
    const curMin = islMinZ.get(r);
    const curMax = islMaxZ.get(r);
    if (curMin === undefined || vTmp.z < curMin) islMinZ.set(r, vTmp.z);
    if (curMax === undefined || vTmp.z > curMax) islMaxZ.set(r, vTmp.z);
  }

  const buckets = new Map<string, number[]>();
  let movedCount = 0;
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const b = t * 3;
    const i0 = idx ? idx.getX(b) : b;
    const i1 = idx ? idx.getX(b + 1) : b + 1;
    const i2 = idx ? idx.getX(b + 2) : b + 2;

    v0.fromBufferAttribute(pos, i0).applyMatrix4(toFitted);
    v1.fromBufferAttribute(pos, i1).applyMatrix4(toFitted);
    v2.fromBufferAttribute(pos, i2).applyMatrix4(toFitted);

    const triMinZ = Math.min(v0.z, v1.z, v2.z);
    const triMaxZ = Math.max(v0.z, v1.z, v2.z);
    // Reject overly long structural sheet triangles (> 0.65m Z span) on high-poly Sketchfab shells so floorboards don't attach to doors
    if (triCount > 1500 && triMaxZ - triMinZ > 0.65) {
      const keepArr = buckets.get("__keep__");
      if (keepArr) keepArr.push(t);
      else buckets.set("__keep__", [t]);
      continue;
    }

    const cx = (v0.x + v1.x + v2.x) / 3;
    const cy = (v0.y + v1.y + v2.y) / 3;
    const cz = (v0.z + v1.z + v2.z) / 3;
    const r = find(i0);
    const spanZ = (islMaxZ.get(r) ?? 0) - (islMinZ.get(r) ?? 0);

    const tag = classifyTri(cx, cy, cz, spanZ) ?? "__keep__";
    if (tag !== "__keep__") movedCount++;
    const arr = buckets.get(tag);
    if (arr) arr.push(t);
    else buckets.set(tag, [t]);
  }

  return movedCount > 0 ? buckets : null;
}

function makeGlowMaterial(base: THREE.Material | THREE.Material[], emissiveHex: number): THREE.MeshStandardMaterial[] {
  const arr = Array.isArray(base) ? base : [base];
  const out: THREE.MeshStandardMaterial[] = [];
  for (const m of arr) {
    const cloned = m.clone() as THREE.MeshStandardMaterial;
    if ("emissive" in cloned) {
      cloned.emissive = new THREE.Color(emissiveHex);
      cloned.emissiveIntensity = 0;
      out.push(cloned);
    }
  }
  return out;
}

function attachSplitChildMeshes(
  originalMesh: THREE.Mesh,
  buckets: Map<string, number[]>,
  panelGroups: Record<PanelKey, THREE.Group>,
  fittedSpace: THREE.Object3D,
  keepInParentOnly = true
) {
  const sourceGeo = originalMesh.geometry;
  const mat = originalMesh.material;
  originalMesh.updateMatrixWorld(true);
  const worldPos = originalMesh.matrixWorld.clone();
  const invFitted = new THREE.Matrix4().copy(fittedSpace.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4().multiplyMatrices(invFitted, worldPos);

  let replacementKeepGeo: THREE.BufferGeometry | null = null;

  for (const [key, tris] of buckets.entries()) {
    const subGeo = buildSubGeometryFromTris(sourceGeo, tris);
    if (!subGeo) continue;

    if (key === "__keep__") {
      if (keepInParentOnly) replacementKeepGeo = subGeo;
      continue;
    }

    const subMesh = new THREE.Mesh(subGeo, mat);
    subMesh.castShadow = originalMesh.castShadow;
    subMesh.receiveShadow = originalMesh.receiveShadow;
    subMesh.applyMatrix4(relMatrix);
    panelGroups[key as PanelKey].add(subMesh);
  }

  if (keepInParentOnly) {
    if (replacementKeepGeo) {
      originalMesh.geometry = replacementKeepGeo;
    } else {
      originalMesh.visible = false;
    }
    sourceGeo.dispose();
  }
}

function shouldSkipPartitioningMesh(vehicleId: VehicleId, meshName: string, matName: string): boolean {
  const s = `${meshName} ${matName}`.toLowerCase();
  if (/wheel|tire|rim|brakedisk|brake_disc|bolt|steer|leather|carpet|stitch|button|console|seat|engine|pipe|rail|antenna/.test(s)) {
    return true;
  }
  if (vehicleId === "cobalt") {
    return !meshName.includes("Chassis_Chassis");
  }
  if (vehicleId === "spark") {
    return /_door|back_lights_glass|back_turn_glass|lights_glass|turn_glass|head_light|front_light|grill|plane01|object12|base_/.test(s);
  }
  if (vehicleId === "byd") {
    return /blackout|ceiling|map_2|mat1|plástico|plastico_int|map_1/i.test(s);
  }
  if (vehicleId === "police") {
    return /decal|logo|tire/.test(s);
  }
  return false;
}

export function extractInteractiveCarPanels(
  fittedSpace: THREE.Object3D,
  vehicleId: VehicleId
): ExtractedCarPanels {
  fittedSpace.updateMatrixWorld(true);
  const fittedInv = new THREE.Matrix4().copy(fittedSpace.matrixWorld).invert();

  const panelGroups: Record<PanelKey, THREE.Group> = {
    fl: new THREE.Group(),
    fr: new THREE.Group(),
    rl: new THREE.Group(),
    rr: new THREE.Group(),
    trunk: new THREE.Group(),
    hood: new THREE.Group(),
  };

  const rules = getBoxRulesForCar(vehicleId);
  const candidateMeshes: THREE.Mesh[] = [];

  fittedSpace.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    candidateMeshes.push(mesh);
  });

  if (rules.length > 0) {
    for (const mesh of candidateMeshes) {
      const mName = mesh.name || "";
      const matName = Array.isArray(mesh.material)
        ? mesh.material.map((m) => m.name).join(" ")
        : mesh.material?.name || "";
      if (shouldSkipPartitioningMesh(vehicleId, mName, matName)) continue;

      const buckets = splitMeshTrianglesByPredicate(mesh, fittedInv, (cx, cy, cz, spanZ) => {
        if (vehicleId === "spark" && mName.includes("body_") && spanZ > 1.5) {
          // Keep full outer side quarter+rocker island mostly fixed; only split exact door cutouts if needed
          for (const r of rules) {
            if ((r.panel === "trunk" || r.panel === "hood") && pointInRule(cx, cy, cz, r)) return r.panel;
          }
          return null;
        }
        for (const r of rules) {
          if (pointInRule(cx, cy, cz, r)) return r.panel;
        }
        return null;
      });

      if (buckets) {
        attachSplitChildMeshes(mesh, buckets, panelGroups, fittedSpace, true);
      }
    }

    // Add interior dark cabin cavity liner on sliced cars so opening doors/trunk reveals clean solid backing
    if (vehicleId === "police" || vehicleId === "cobalt") {
      const linerMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.9,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });
      const cabinLiner = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.72, 2.05),
        linerMat
      );
      cabinLiner.position.set(0, 0.72, -0.15);
      const trunkLiner = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.36, 0.65),
        linerMat
      );
      trunkLiner.position.set(0, 0.74, -1.72);
      fittedSpace.add(cabinLiner, trunkLiner);
    }
  }

  for (const key of Object.keys(panelGroups) as PanelKey[]) {
    if (panelGroups[key].children.length > 0) {
      fittedSpace.add(panelGroups[key]);
    }
  }

  // Native Emissive Lights extraction (ZERO protruding external bumper cubes!)
  const lights: ExtractedCarPanels["lights"] = {
    front: [],
    brake: [],
    turnLeft: [],
    turnRight: [],
  };

  fittedSpace.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible) return;
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    if (box.isEmpty()) return;
    const center = new THREE.Vector3();
    box.getCenter(center);
    fittedSpace.worldToLocal(center);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = `${mesh.name} ${Array.isArray(mesh.material) ? mesh.material.map((m) => m.name).join(" ") : mesh.material?.name || ""}`.toLowerCase();

    const assignWhole = (target: THREE.MeshStandardMaterial[], hex: number) => {
      const ms = makeGlowMaterial(mesh.material, hex);
      mesh.material = ms.length === 1 ? ms[0] : ms;
      target.push(...ms);
    };

    if (vehicleId === "matiz") {
      if (s.includes("lights_body") || s.includes("lights_chassis")) {
        assignWhole(lights.front, 0xfef9c3);
      } else if (s.includes("rear_brake") || s.includes("rear brake") || s.includes("rear_lamp") || s.includes("rear lamp")) {
        assignWhole(lights.brake, 0xef4444);
      } else if (s.includes("turn_signal") || s.includes("turn signal")) {
        splitTurnBySide(mesh, fittedInv, lights);
      }
    } else if (vehicleId === "spark") {
      if (s.includes("head_light") || (s.includes("reflector") && center.z > 1.0)) {
        assignWhole(lights.front, 0xfef9c3);
      } else if (s.includes("back_lights") || s.includes("lights_glass_chevrolet_beat_2010_redglass")) {
        assignWhole(lights.brake, 0xef4444);
      } else if (s.includes("turn_glass")) {
        splitTurnBySide(mesh, fittedInv, lights);
      }
    } else if (vehicleId === "byd") {
      if (s.includes("farol")) {
        assignWhole(lights.front, 0xfef9c3);
      } else if (s.includes("light_mat")) {
        assignWhole(lights.brake, 0xef4444);
      } else if (s.includes("laranja")) {
        splitTurnBySide(mesh, fittedInv, lights);
      }
    } else if (vehicleId === "police") {
      if (s.includes("transparent_material") && mesh.children.length === 0) {
        // Partition front lamps vs rear brake & left/right turn corners
        const lightBuckets = splitMeshTrianglesByPredicate(mesh, fittedInv, (cx, cy, cz) => {
          if (cz > 1.35 && cy < 1.05) return Math.abs(cx) > 0.72 ? (cx > 0 ? "tl" : "tr") : "fl";
          if (cz < -1.55 && cy < 1.08) return Math.abs(cx) > 0.65 ? (cx > 0 ? "tl" : "tr") : "br";
          return null;
        });
        if (lightBuckets) {
          const sourceGeo = mesh.geometry;
          const baseMat = mesh.material;
          const worldMat = mesh.matrixWorld.clone();
          const invF = new THREE.Matrix4().copy(fittedSpace.matrixWorld).invert();
          const relM = new THREE.Matrix4().multiplyMatrices(invF, worldMat);
          let replacementKeepGeo: THREE.BufferGeometry | null = null;

          for (const [k, tris] of lightBuckets.entries()) {
            const sg = buildSubGeometryFromTris(sourceGeo, tris);
            if (!sg) continue;
            if (k === "__keep__") {
              replacementKeepGeo = sg;
              continue;
            }
            const hex = k === "fl" ? 0xfef9c3 : k === "br" ? 0xef4444 : 0xf59e0b;
            const ms = makeGlowMaterial(baseMat, hex);
            const sub = new THREE.Mesh(sg, ms.length === 1 ? ms[0] : ms);
            sub.applyMatrix4(relM);
            fittedSpace.add(sub);
            if (k === "fl") lights.front.push(...ms);
            else if (k === "br") lights.brake.push(...ms);
            else if (k === "tl") lights.turnLeft.push(...ms);
            else if (k === "tr") lights.turnRight.push(...ms);
          }
          if (replacementKeepGeo) {
            mesh.geometry = replacementKeepGeo;
          } else {
            mesh.visible = false;
          }
          sourceGeo.dispose();
        }
      }
    }
  });

  return {
    doors: {
      fl: panelGroups.fl.children.length ? panelGroups.fl : undefined,
      fr: panelGroups.fr.children.length ? panelGroups.fr : undefined,
      rl: panelGroups.rl.children.length ? panelGroups.rl : undefined,
      rr: panelGroups.rr.children.length ? panelGroups.rr : undefined,
    },
    trunk: panelGroups.trunk.children.length ? panelGroups.trunk : undefined,
    hood: panelGroups.hood.children.length ? panelGroups.hood : undefined,
    lights,
  };
}

function splitTurnBySide(
  mesh: THREE.Mesh,
  fittedInv: THREE.Matrix4,
  lights: ExtractedCarPanels["lights"]
) {
  const turnBuckets = splitMeshTrianglesByPredicate(mesh, fittedInv, (cx) => (cx >= 0 ? "tl" : "tr"));
  if (!turnBuckets) return;
  const parentObj = mesh.parent;
  if (!parentObj) return;
  const localMat = mesh.matrix.clone();
  const sourceGeo = mesh.geometry;
  for (const [side, tris] of turnBuckets.entries()) {
    const sg = buildSubGeometryFromTris(sourceGeo, tris);
    if (!sg) continue;
    const ms = makeGlowMaterial(mesh.material, 0xf59e0b);
    const sub = new THREE.Mesh(sg, ms.length === 1 ? ms[0] : ms);
    sub.applyMatrix4(localMat);
    parentObj.add(sub);
    if (side === "tl") lights.turnLeft.push(...ms);
    else if (side === "tr") lights.turnRight.push(...ms);
  }
  mesh.visible = false;
  sourceGeo.dispose();
}

export interface ExtractedWheelAssemblies {
  fl?: THREE.Group;
  fr?: THREE.Group;
  rl?: THREE.Group;
  rr?: THREE.Group;
}

type WheelQuad = "fl" | "fr" | "rl" | "rr";

/**
 * Extracts and separates ALL 4 wheels (tires, rims, discs) into FL/FR/RL/RR groups
 * cleanly centered inside `fittedSpace` (+Z front, +X left) so merged Sketchfab meshes
 * (like BYD Seagull or Spark Beat rims) rotate smoothly on their true axles!
 */
export function extractFourCornerWheels(
  fittedSpace: THREE.Object3D,
  vehicleId: VehicleId
): ExtractedWheelAssemblies {
  fittedSpace.updateMatrixWorld(true);
  const fittedInv = new THREE.Matrix4().copy(fittedSpace.matrixWorld).invert();

  const wheelGroups: Record<WheelQuad, THREE.Group> = {
    fl: new THREE.Group(),
    fr: new THREE.Group(),
    rl: new THREE.Group(),
    rr: new THREE.Group(),
  };
  fittedSpace.add(wheelGroups.fl, wheelGroups.fr, wheelGroups.rl, wheelGroups.rr);
  fittedSpace.updateMatrixWorld(true);

  // First pass: detect approximate front/rear axle Z from any tire/wheel meshes
  let frontZ = 1.24;
  let rearZ = -1.24;
  let maxHalfWidth = 0.85;
  const candidateMeshes: THREE.Mesh[] = [];
  const primaryWheelMeshes: THREE.Mesh[] = [];

  fittedSpace.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible) return;
    const matName = Array.isArray(mesh.material)
      ? mesh.material.map((m) => m.name).join(" ")
      : mesh.material?.name || "";
    const sig = `${mesh.name} ${mesh.parent?.name || ""} ${matName}`.toLowerCase();
    if (/steer|leather|carpet|glass|light|lamp|door|trunk|hood|ceiling|interior/.test(sig)) {
      return;
    }
    const isWheelPart =
      /wheel|tire|tyre|rim|brakedisk|brake_disc|brake\d|bolt|alloy|kolo|shin|amdb11_brake|amdb11_misc/.test(sig) ||
      (vehicleId === "byd" && /mat_0|black_c|mk_brake_discs/.test(sig));

    if (isWheelPart) {
      candidateMeshes.push(mesh);
      if (/tire|wheel|tyre/.test(sig)) primaryWheelMeshes.push(mesh);
    }
  });

  if (primaryWheelMeshes.length > 0) {
    let frontAccZ = 0, frontCnt = 0, rearAccZ = 0, rearCnt = 0;
    const v = new THREE.Vector3();
    for (const pm of primaryWheelMeshes) {
      pm.updateMatrixWorld(true);
      const pos = pm.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
      if (!pos) continue;
      const mat = new THREE.Matrix4().multiplyMatrices(fittedInv, pm.matrixWorld);
      const step = Math.max(1, Math.floor(pos.count / 400));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mat);
        if (Math.abs(v.x) > 0.45 && v.y < 0.72) {
          maxHalfWidth = Math.max(maxHalfWidth, Math.abs(v.x));
          if (v.z > 0.55) {
            frontAccZ += v.z;
            frontCnt++;
          } else if (v.z < -0.55) {
            rearAccZ += v.z;
            rearCnt++;
          }
        }
      }
    }
    if (frontCnt > 10) frontZ = frontAccZ / frontCnt;
    if (rearCnt > 10) rearZ = rearAccZ / rearCnt;
  }

  const classifyWheelTri = (cx: number, cy: number, cz: number): WheelQuad | null => {
    if (cy > 0.72 || Math.abs(cx) < 0.46) return null;
    if (Math.abs(cz - frontZ) < 0.44) return cx > 0 ? "fl" : "fr";
    if (Math.abs(cz - rearZ) < 0.44) return cx > 0 ? "rl" : "rr";
    return null;
  };

  for (const mesh of candidateMeshes) {
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    if (box.isEmpty()) continue;
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = new THREE.Vector3();
    box.getCenter(center);
    fittedSpace.worldToLocal(center);

    // Whole individual wheel mesh fitting cleanly inside one wheel well
    if (size.x < 0.55 && size.y < 0.92 && size.z < 1.08) {
      const q = classifyWheelTri(center.x, center.y, center.z);
      if (q) {
        wheelGroups[q].attach(mesh);
        continue;
      }
    }

    // Merged multi-wheel mesh (e.g. BYD mk_tires / Spark rim / BYD rims) -> split per quadrant!
    const matName = Array.isArray(mesh.material)
      ? mesh.material.map((m) => m.name).join(" ")
      : mesh.material?.name || "";
    const sig = `${mesh.name} ${matName}`.toLowerCase();
    const minWheelX = /black_c|mat_0/.test(sig) ? Math.max(0.58, maxHalfWidth - 0.34) : 0.46;

    const buckets = splitMeshTrianglesByPredicate(mesh, fittedInv, (cx, cy, cz) => {
      if (Math.abs(cx) < minWheelX || cy > 0.70 || cy < 0.01) return null;
      if (Math.abs(cz - frontZ) < 0.41) return cx > 0 ? "fl" : "fr";
      if (Math.abs(cz - rearZ) < 0.41) return cx > 0 ? "rl" : "rr";
      return null;
    });

    if (buckets) {
      attachSplitChildMeshes(
        mesh,
        buckets,
        wheelGroups as unknown as Record<PanelKey, THREE.Group>,
        fittedSpace,
        true
      );
    }
  }

  for (const q of ["fl", "fr", "rl", "rr"] as WheelQuad[]) {
    if (wheelGroups[q].children.length > 0) {
      fittedSpace.add(wheelGroups[q]);
    }
  }

  return {
    fl: wheelGroups.fl.children.length ? wheelGroups.fl : undefined,
    fr: wheelGroups.fr.children.length ? wheelGroups.fr : undefined,
    rl: wheelGroups.rl.children.length ? wheelGroups.rl : undefined,
    rr: wheelGroups.rr.children.length ? wheelGroups.rr : undefined,
  };
}
