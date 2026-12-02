import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type PropFile =
  | "grass-trees.glb"
  | "grass-trees-tall.glb"
  | "building-small-a.glb"
  | "building-small-b.glb"
  | "building-small-c.glb"
  | "building-garage.glb"
  | "building1-large.glb"
  | "building2-large.glb"
  | "city-tower-6.glb"
  | "city-block-4.glb"
  | "tree-oak.glb"
  | "tree-birch.glb"
  | "bus-stop.glb"
  | "roads/light-square-double.glb"
  | "roads/sign-highway-wide.glb"
  | "roads/construction-barrier.glb"
  | "roads/construction-cone.glb"
  | "world/tree.glb"
  | "world/building1.glb";

export interface PropPlacement {
  file?: PropFile;
  modelUrl?: string;
  x: number;
  z: number;
  y?: number;
  scale?: number;
  targetHeight?: number;
  rotY?: number;
}

export function resolveModelAssetUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/uploads/")) {
    const apiBase = import.meta.env.VITE_API_URL || "/api/v1";
    if (/^https?:\/\//i.test(apiBase)) {
      const origin = new URL(apiBase).origin;
      return `${origin}${url}`;
    }
    return url;
  }
  return url;
}

const sharedPropCache = new Map<string, Promise<THREE.Group | null>>();

export function loadCachedPropTemplate(url: string): Promise<THREE.Group | null> {
  const cached = sharedPropCache.get(url);
  if (cached) return cached;

  const loader = new GLTFLoader();
  const promise = new Promise<THREE.Group | null>((resolve) => {
    loader.load(
      url,
      (gltf) => {
        const template = gltf.scene;
        template.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) {
              if (!m) continue;
              const std = m as THREE.MeshStandardMaterial;
              // Prevent black/alpha cutout halos on realistic foliage leaves
              if ("alphaTest" in std && std.map && std.transparent) {
                std.alphaTest = Math.max(std.alphaTest, 0.35);
                std.side = THREE.DoubleSide;
              }
            }
          }
        });
        template.updateMatrixWorld(true);
        resolve(template);
      },
      undefined,
      () => resolve(null)
    );
  });

  sharedPropCache.set(url, promise);
  return promise;
}

export function loadCityAndNatureProps(
  parent: THREE.Group,
  placements: PropPlacement[]
): () => void {
  let cancelled = false;

  const grouped = new Map<string, PropPlacement[]>();
  for (const p of placements) {
    const rawUrl = p.modelUrl
      ? resolveModelAssetUrl(p.modelUrl)
      : p.file
        ? p.file.startsWith("roads/") || p.file.startsWith("world/")
          ? `/models/${p.file}`
          : `/models/props/${p.file}`
        : "";
    if (!rawUrl) continue;
    const arr = grouped.get(rawUrl) || [];
    arr.push(p);
    grouped.set(rawUrl, arr);
  }

  for (const [modelUrl, items] of grouped.entries()) {
    void loadCachedPropTemplate(modelUrl).then((template) => {
      if (cancelled || !template) return;
      const box = new THREE.Box3().setFromObject(template);
      const size = new THREE.Vector3();
      box.getSize(size);
      const rawHeight = Math.max(0.001, size.y);

      for (const item of items) {
        const clone = template.clone(true);
        if (item.targetHeight && item.targetHeight > 0) {
          const factor =
            (item.targetHeight / rawHeight) *
            (item.scale && item.scale !== 1 ? item.scale : 1);
          clone.scale.multiplyScalar(factor);
        } else {
          clone.scale.multiplyScalar(item.scale ?? 8);
        }
        clone.rotation.y = item.rotY ?? 0;
        clone.updateMatrixWorld(true);
        const sb = new THREE.Box3().setFromObject(clone);
        const center = new THREE.Vector3();
        sb.getCenter(center);
        clone.position.set(
          item.x + (item.x - center.x),
          (item.y ?? 0) - sb.min.y,
          item.z + (item.z - center.z)
        );
        parent.add(clone);
      }
    });
  }

  return () => {
    cancelled = true;
  };
}
