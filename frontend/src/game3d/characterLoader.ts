import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface CharacterRig {
  root: THREE.Group;
  updateAnimation: (dt: number, speedMps: number, wave?: boolean) => void;
}

function buildFallbackCharacter(shirtHex: number): THREE.Group {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const legGeo = new THREE.BoxGeometry(0.16, 0.72, 0.18);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(0.11, 0.36, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(-0.11, 0.36, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.24), shirtMat);
  torso.position.set(0, 1.0, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
  head.position.set(0, 1.48, 0);

  group.add(leftLeg, rightLeg, torso, head);
  return group;
}

export function loadCharacterRig(
  role: "driver" | "inspector",
  targetHeight = 1.75
): Promise<CharacterRig> {
  const url =
    role === "inspector"
      ? "/models/chars/inspector-real.glb"
      : "/models/chars/driver-real.glb";
  const loader = new GLTFLoader();

  return new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        const root = new THREE.Group();
        const modelRoot = gltf.scene;

        // Soldier.glb natively faces -Z; Xbot.glb natively faces +Z
        if (role === "inspector") {
          modelRoot.rotation.y = Math.PI;
        }

        modelRoot.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(modelRoot);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = targetHeight / Math.max(0.01, size.y);
        modelRoot.scale.multiplyScalar(scale);

        modelRoot.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(modelRoot);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        modelRoot.position.x -= center.x;
        modelRoot.position.z -= center.z;
        modelRoot.position.y -= scaledBox.min.y;

        modelRoot.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.isMesh) {
            m.castShadow = true;
            m.receiveShadow = true;
          }
        });

        root.add(modelRoot);

        if (role === "inspector") {
          const vest = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.19, 0.26, 12),
            new THREE.MeshStandardMaterial({
              color: 0xa3e635,
              emissive: 0x65a30d,
              emissiveIntensity: 0.65,
              roughness: 0.4,
            })
          );
          vest.position.set(0, 1.18, 0);
          root.add(vest);
        }

        const mixer = new THREE.AnimationMixer(modelRoot);
        const idleClip = gltf.animations.find((a) => /^idle$/i.test(a.name)) || gltf.animations[0];
        const walkClip = gltf.animations.find((a) => /^walk$/i.test(a.name)) || idleClip;
        const runClip = gltf.animations.find((a) => /^run$/i.test(a.name)) || walkClip;

        const idleAction = idleClip ? mixer.clipAction(idleClip) : null;
        const walkAction = walkClip ? mixer.clipAction(walkClip) : null;
        const runAction = runClip ? mixer.clipAction(runClip) : null;

        let activeAction: THREE.AnimationAction | null = null;
        if (idleAction) {
          idleAction.play();
          activeAction = idleAction;
        }

        resolve({
          root,
          updateAnimation: (dt: number, speedMps: number) => {
            const safeDt = Math.min(dt, 0.05);
            const absSpd = Math.abs(speedMps);

            let desired = idleAction;
            if (absSpd > 3.9 && runAction) {
              desired = runAction;
              runAction.timeScale = absSpd / 4.2;
            } else if (absSpd > 0.22 && walkAction) {
              desired = walkAction;
              walkAction.timeScale = Math.max(0.7, absSpd / 1.8) * (speedMps < 0 ? -1 : 1);
            }

            if (desired && desired !== activeAction) {
              if (activeAction) {
                desired.reset();
                desired.play();
                activeAction.crossFadeTo(desired, 0.2, true);
              } else {
                desired.play();
              }
              activeAction = desired;
            }

            mixer.update(safeDt);
          },
        });
      },
      undefined,
      () => {
        const fbRoot = new THREE.Group();
        fbRoot.add(buildFallbackCharacter(role === "inspector" ? 0x1e3a8a : 0x0284c7));
        resolve({
          root: fbRoot,
          updateAnimation: () => {},
        });
      }
    );
  });
}
