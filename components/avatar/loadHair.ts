import { Asset } from 'expo-asset';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import type { HairStyle } from '@/lib/avatar';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const bobModule = require('../../assets/avatar/hair/bob.glb');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const longModule = require('../../assets/avatar/hair/long.glb');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const bunModule = require('../../assets/avatar/hair/bun.glb');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ponytailModule = require('../../assets/avatar/hair/ponytail.glb');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const curlyModule = require('../../assets/avatar/hair/curly.glb');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const wavyModule = require('../../assets/avatar/hair/wavy.glb');

export const quaterniusHairStyles = ['bob', 'long', 'bun', 'ponytail', 'curly', 'wavy'] as const;
export type QuaterniusHairStyle = (typeof quaterniusHairStyles)[number];

const hairModules: Record<QuaterniusHairStyle, number> = {
  bob: bobModule,
  long: longModule,
  bun: bunModule,
  ponytail: ponytailModule,
  curly: curlyModule,
  wavy: wavyModule,
};

const meshCenter: Record<QuaterniusHairStyle, [number, number, number]> = {
  bob: [-0.0036, 0.0354, -0.0029],
  long: [-0.0031, 0.0083, -0.0225],
  bun: [-0.0005, 0.0519, -0.0234],
  ponytail: [-0.0007, 0.0769, -0.0728],
  curly: [0.0006, 0.153, -0.0114],
  wavy: [0, 0.0519, -0.0113],
};

const styleFit: Record<QuaterniusHairStyle, { scale: number; crown: number; offset: [number, number, number] }> = {
  bob: { scale: 1.12, crown: 0.55, offset: [0, 0.01, 0.012] },
  long: { scale: 1.08, crown: 0.42, offset: [0, 0, 0.008] },
  bun: { scale: 1.1, crown: 0.58, offset: [0, 0.015, 0.008] },
  ponytail: { scale: 1.12, crown: 0.55, offset: [0, 0.008, 0.015] },
  curly: { scale: 1.16, crown: 0.78, offset: [0, -0.012, 0.018] },
  wavy: { scale: 1.12, crown: 0.55, offset: [0, 0.005, 0.012] },
};

const seatPos = new THREE.Vector3();
const seatQuat = new THREE.Quaternion();
const seatOffset = new THREE.Vector3();

const templates = new Map<QuaterniusHairStyle, THREE.Group>();
const inflight = new Map<QuaterniusHairStyle, Promise<THREE.Group>>();

export function isQuaterniusHair(style: HairStyle): style is QuaterniusHairStyle {
  return (quaterniusHairStyles as readonly string[]).includes(style);
}

async function loadGlbModule(moduleId: number): Promise<THREE.Group> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  if (!uri) throw new Error('missing hair uri');
  const response = await fetch(uri);
  const buffer = await response.arrayBuffer();
  return new Promise<THREE.Group>((resolve, reject) => {
    new GLTFLoader().parse(
      buffer,
      '',
      (result) => resolve(result.scene as THREE.Group),
      reject,
    );
  });
}

function prepareHairTemplate(root: THREE.Group, style: QuaterniusHairStyle) {
  root.name = `HairTemplate_${style}`;
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.userData.quaterniusHair = true;
    mesh.geometry.computeVertexNormals();
    mesh.frustumCulled = false;
  });
  return root;
}

export async function ensureQuaterniusHair(style: QuaterniusHairStyle): Promise<THREE.Group> {
  const cached = templates.get(style);
  if (cached) return cached;
  const pending = inflight.get(style);
  if (pending) return pending;
  const task = loadGlbModule(hairModules[style])
    .then((scene) => {
      const prepared = prepareHairTemplate(scene, style);
      templates.set(style, prepared);
      inflight.delete(style);
      return prepared;
    })
    .catch((error) => {
      inflight.delete(style);
      throw error;
    });
  inflight.set(style, task);
  return task;
}

export async function preloadQuaterniusHair() {
  await Promise.all(quaterniusHairStyles.map((style) => ensureQuaterniusHair(style).catch(() => null)));
}

export function cloneQuaterniusHair(style: QuaterniusHairStyle): THREE.Group | null {
  const template = templates.get(style);
  if (!template) return null;
  const wrap = new THREE.Group();
  wrap.name = 'QuaterniusHair';
  wrap.userData.quaterniusHair = true;
  wrap.userData.hairStyle = style;

  template.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const item = new THREE.Mesh(
      mesh.geometry,
      new THREE.MeshStandardMaterial({
        color: '#B8B4B0',
        roughness: 0.48,
        metalness: 0.02,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    item.name = mesh.name || `Hair_${style}`;
    item.userData.quaterniusHair = true;
    item.frustumCulled = false;
    wrap.add(item);
  });

  return wrap.children.length > 0 ? wrap : null;
}

export function clearQuaterniusHair(root: THREE.Object3D) {
  const doomed: THREE.Object3D[] = [];
  root.traverse((node) => {
    if (node.name === 'QuaterniusHair') doomed.push(node);
  });
  doomed.forEach((node) => {
    node.parent?.remove(node);
    node.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
      else mesh.material?.dispose();
    });
  });
}

function rotationFromRoot(node: THREE.Object3D, root: THREE.Object3D, target: THREE.Quaternion) {
  target.identity();
  const chain: THREE.Quaternion[] = [];
  let current: THREE.Object3D | null = node;
  while (current && current !== root) {
    chain.push(current.quaternion);
    current = current.parent;
  }
  for (let i = chain.length - 1; i >= 0; i -= 1) target.multiply(chain[i]);
  return target;
}

export function seatQuaterniusHair(root: THREE.Object3D) {
  const hair = root.getObjectByName('QuaterniusHair');
  if (!hair) return false;
  const style = hair.userData.hairStyle as QuaterniusHairStyle | undefined;
  const fit = style ? styleFit[style] : undefined;
  if (!fit) return false;
  const head = root.getObjectByName('Head');
  if (!head) return false;
  if (hair.parent !== root) root.add(hair);

  head.updateWorldMatrix(true, false);
  rotationFromRoot(head, root, seatQuat);
  head.getWorldPosition(seatPos);
  root.worldToLocal(seatPos);

  const faceMesh = root.getObjectByName('FaceHead') as THREE.Mesh | null;
  const hx = Math.max(0.5, head.scale.x);
  const hy = Math.max(0.5, head.scale.y);
  const hz = Math.max(0.5, head.scale.z);
  const cover = Math.min(1.05, 1 + Math.max(0, Math.max(hx, hy, hz) - 1) * 0.35);
  let scale = fit.scale * cover;
  const top = head.getObjectByName('HeadTop_End');
  const center = meshCenter[style];
  let drop = 0;
  if (faceMesh) {
    faceMesh.geometry.computeBoundingBox();
    const box = faceMesh.geometry.boundingBox;
    const face = faceMesh.parent;
    if (box && face && !box.isEmpty()) {
      const headW = (box.max.x - box.min.x) * face.scale.x;
      scale = Math.min(scale, Math.max(0.9, headW * 4.2));
      drop = 0.038;
    }
  }
  seatOffset.set(
    (top?.position.x ?? 0) * hx + fit.offset[0] - center[0] * scale,
    (top?.position.y ?? 0.22) * hy * fit.crown + fit.offset[1] - center[1] * scale - drop,
    (top?.position.z ?? 0.04) * hz + fit.offset[2] - center[2] * scale,
  );
  seatOffset.applyQuaternion(seatQuat);
  const faceGroup = root.getObjectByName('FacePreset');
  const seatTuck = typeof faceGroup?.userData.seatTuck === 'number' ? faceGroup.userData.seatTuck : 0;

  const token = [
    style,
    scale.toFixed(4),
    seatOffset.x.toFixed(4),
    seatOffset.y.toFixed(4),
    seatOffset.z.toFixed(4),
    seatPos.x.toFixed(4),
    seatPos.y.toFixed(4),
    seatPos.z.toFixed(4),
    seatQuat.x.toFixed(4),
    seatQuat.y.toFixed(4),
    seatQuat.z.toFixed(4),
    seatQuat.w.toFixed(4),
    seatTuck.toFixed(4),
  ].join('|');
  if (hair.userData.seatToken === token && hair.parent === root) return true;
  hair.userData.seatToken = token;
  hair.position.copy(seatPos).add(seatOffset);
  hair.position.y -= seatTuck;
  hair.quaternion.copy(seatQuat);
  hair.scale.setScalar(scale);
  return true;
}

export function attachQuaterniusHair(root: THREE.Object3D, style: QuaterniusHairStyle) {
  clearQuaterniusHair(root);
  const hair = cloneQuaterniusHair(style);
  if (!hair) return false;
  root.add(hair);
  if (!seatQuaterniusHair(root)) {
    hair.scale.setScalar(styleFit[style].scale);
    hair.position.set(0, 1.55, 0);
  }
  return true;
}
