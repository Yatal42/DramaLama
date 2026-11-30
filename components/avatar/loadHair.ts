import { Asset } from 'expo-asset';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import type { AvatarLook, HairStyle } from '@/lib/avatar';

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

const REF_HEAD = { x: 0.32125, y: 0.34092, z: 0.2426 };

const styleFit: Record<QuaterniusHairStyle, { scale: number; offset: [number, number, number] }> = {
  bob: { scale: 1.35, offset: [0, 0.04, 0.02] },
  long: { scale: 1.28, offset: [0, 0.03, 0.025] },
  bun: { scale: 1.22, offset: [0, 0.045, 0.015] },
  ponytail: { scale: 1.32, offset: [0, 0.01, 0.03] },
  curly: { scale: 1.4, offset: [0, 0.0, 0.02] },
  wavy: { scale: 1.2, offset: [0, 0.03, 0.02] },
};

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

export function attachQuaterniusHair(root: THREE.Object3D, look: AvatarLook, style: QuaterniusHairStyle) {
  clearQuaterniusHair(root);
  const hair = cloneQuaterniusHair(style);
  if (!hair) return false;

  const headMesh = root.getObjectByName('Wolf3D_Head');
  const headBone = root.getObjectByName('Head');
  root.updateMatrixWorld(true);

  const box = new THREE.Box3();
  if (headMesh) box.setFromObject(headMesh);
  if (box.isEmpty() && headBone) box.setFromObject(headBone);

  const fit = styleFit[style];
  const rootScale = new THREE.Vector3();
  root.getWorldScale(rootScale);
  const invRoot = 1 / Math.max(Math.abs(rootScale.x), 0.001);

  root.add(hair);

  if (box.isEmpty()) {
    const fallback = headBone?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(0, 1.45, 0);
    root.worldToLocal(fallback);
    hair.position.set(fallback.x + fit.offset[0], fallback.y + 0.1 + fit.offset[1], fallback.z + fit.offset[2]);
    hair.scale.setScalar(1.15 * fit.scale * invRoot * (0.94 + look.head * 0.12));
    hair.updateMatrixWorld(true);
    return true;
  }

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const ratio = (size.x / REF_HEAD.x + size.y / REF_HEAD.y) * 0.5;
  const scale = Math.max(1.15, Math.min(2.4, ratio * fit.scale * invRoot * (0.96 + look.head * 0.1)));

  const local = center.clone();
  root.worldToLocal(local);
  hair.position.set(local.x + fit.offset[0], local.y + fit.offset[1], local.z + fit.offset[2]);
  hair.scale.setScalar(scale);
  hair.updateMatrixWorld(true);
  return true;
}
