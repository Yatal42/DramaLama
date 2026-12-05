import { Asset } from 'expo-asset';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import type { AvatarLook, BrowStyle, EyeStyle, FaceType, NoseStyle } from '@/lib/avatar';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const faceModule = require('../../assets/avatar/faces/presets.glb');

const shapeMorph: Record<FaceType, string> = {
  oval: 'shapeOval',
  round: 'shapeRound',
  square: 'shapeSquare',
  heart: 'shapeHeart',
  long: 'shapeLong',
  wide: 'shapeWide',
};

const noseMorph: Record<NoseStyle, string | null> = {
  button: 'noseButton',
  straight: null,
  narrow: 'noseNarrow',
  wide: 'noseWide',
  bold: 'noseBold',
  upturned: 'noseUpturned',
};

const browMorph: Record<BrowStyle, string | null> = {
  soft: 'browSoft',
  straight: null,
  arched: 'browArched',
  thick: 'browThick',
  angled: 'browAngled',
  thin: 'browThin',
};

const eyeMorph: Record<EyeStyle, string> = {
  round: 'eyeRound',
  almond: 'eyeAlmond',
  wide: 'eyeWide',
  narrow: 'eyeNarrow',
  doe: 'eyeDoe',
  hooded: 'eyeHooded',
};

const seatLeft = new THREE.Vector3();
const seatRight = new THREE.Vector3();
const seatTop = new THREE.Vector3();
const seatMid = new THREE.Vector3();
const seatQuat = new THREE.Quaternion();
const seatNudge = new THREE.Vector3();
let template: THREE.Object3D | null = null;
let loading: Promise<THREE.Object3D | null> | null = null;

function setMorph(mesh: THREE.Mesh, name: string, value: number) {
  const dict = mesh.morphTargetDictionary;
  const influences = mesh.morphTargetInfluences;
  if (!dict || !influences) return;
  const index = dict[name];
  if (index == null) return;
  influences[index] = value;
}

function materialFor(name: string) {
  const mat = new THREE.MeshStandardMaterial({
    color: '#E8C39E',
    roughness: name.startsWith('FaceEye') || name === 'FaceIris' ? 0.22 : 0.62,
    metalness: 0.02,
  });
  if (name === 'FaceLashes' || name === 'FaceBrows') {
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -2;
    mat.polygonOffsetUnits = -2;
  }
  if (name === 'FaceLashes' || name === 'FaceHead') mat.side = THREE.DoubleSide;
  if (name === 'FaceHead') {
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -1;
    mat.polygonOffsetUnits = -1;
  }
  mat.name = name;
  return mat;
}

function prepareTemplate(root: THREE.Object3D) {
  const face = root.getObjectByName('FacePreset') ?? root;
  face.name = 'FacePreset';
  face.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.material = materialFor(mesh.name);
    if (mesh.name === 'FaceHead') dropNeckTube(mesh);
  });
  return face;
}

async function loadTemplate() {
  const asset = Asset.fromModule(faceModule);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  if (!uri) throw new Error('missing face preset uri');
  const response = await fetch(uri);
  const buffer = await response.arrayBuffer();
  const scene = await new Promise<THREE.Group>((resolve, reject) => {
    new GLTFLoader().parse(buffer, '', (result) => resolve(result.scene as THREE.Group), reject);
  });
  return prepareTemplate(scene);
}

export function preloadFacePresets() {
  if (template) return Promise.resolve(template);
  if (!loading) {
    loading = loadTemplate()
      .then((face) => {
        template = face;
        return face;
      })
      .catch(() => {
        loading = null;
        return null;
      });
  }
  return loading;
}

function cloneFace(source: THREE.Object3D) {
  const group = new THREE.Group();
  group.name = 'FacePreset';
  group.userData.crownY = source.userData.crownY;
  group.userData.neckBottom = source.userData.neckBottom;
  source.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || mesh.name === 'FaceBrows' || mesh.name === 'FaceLips' || mesh.name === 'FaceTeeth') return;
    const copy = mesh.clone();
    copy.geometry = mesh.geometry.clone();
    const material = mesh.material as THREE.MeshStandardMaterial;
    copy.material = material.clone();
    group.add(copy);
  });
  return group;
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

const neckTube = 64;

function dropNeckTube(mesh: THREE.Mesh) {
  if (mesh.userData.neckTubeDropped) return;
  const geometry = mesh.geometry;
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  if (!position || !index || position.count <= neckTube) return;
  const start = position.count - neckTube;
  const kept: number[] = [];
  for (let tri = 0; tri < index.count; tri += 3) {
    const a = index.getX(tri);
    const b = index.getX(tri + 1);
    const c = index.getX(tri + 2);
    if (a >= start || b >= start || c >= start) continue;
    kept.push(a, b, c);
  }
  geometry.setIndex(kept);
  mesh.userData.neckTubeDropped = true;
  sealNeck(mesh);
}

function growAttribute(attribute: THREE.BufferAttribute, extras: number[][]) {
  const width = attribute.itemSize;
  const next = new Float32Array((attribute.count + extras.length) * width);
  next.set(attribute.array as ArrayLike<number>);
  extras.forEach((values, extra) => {
    const offset = (attribute.count + extra) * width;
    for (let channel = 0; channel < width; channel += 1) next[offset + channel] = values[channel] ?? 0;
  });
  return new THREE.BufferAttribute(next, width);
}

function sealNeck(mesh: THREE.Mesh) {
  const geometry = mesh.geometry;
  const position = geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  const normal = geometry.getAttribute('normal') as THREE.BufferAttribute | undefined;
  const index = geometry.getIndex();
  if (!position || !normal || !index) return;
  const edge = new Map<string, { a: number; b: number; n: number }>();
  for (let tri = 0; tri < index.count; tri += 3) {
    const ids = [index.getX(tri), index.getX(tri + 1), index.getX(tri + 2)];
    for (let corner = 0; corner < 3; corner += 1) {
      const a = ids[corner];
      const b = ids[(corner + 1) % 3];
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      const found = edge.get(key);
      if (found) found.n += 1;
      else edge.set(key, { a, b, n: 1 });
    }
  }
  const next = new Map<number, number>();
  for (const item of edge.values()) {
    if (item.n === 1) next.set(item.a, item.b);
  }
  const seen = new Set<number>();
  const loops: number[][] = [];
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop: number[] = [];
    let cursor = start;
    let y = 0;
    while (!seen.has(cursor) && next.has(cursor)) {
      seen.add(cursor);
      loop.push(cursor);
      y += position.getY(cursor);
      cursor = next.get(cursor) ?? cursor;
    }
    if (loop.length >= 8 && y / loop.length <= -0.04) loops.push(loop);
  }
  if (!loops.length) return;
  const centers = loops.map((loop) => {
    const point = [0, 0, 0];
    const aim = [0, 0, 0];
    for (const vertex of loop) {
      point[0] += position.getX(vertex);
      point[1] += position.getY(vertex);
      point[2] += position.getZ(vertex);
      aim[0] += normal.getX(vertex);
      aim[1] += normal.getY(vertex);
      aim[2] += normal.getZ(vertex);
    }
    const span = loop.length;
    point[0] /= span;
    point[1] /= span;
    point[2] /= span;
    const length = Math.hypot(aim[0], aim[1], aim[2]) || 1;
    return { point, aim: aim.map((value) => value / length) };
  });
  geometry.setAttribute('position', growAttribute(position, centers.map((center) => center.point)));
  geometry.setAttribute('normal', growAttribute(normal, centers.map((center) => center.aim)));
  for (const key of ['position', 'normal'] as const) {
    const morphs = geometry.morphAttributes[key] as THREE.BufferAttribute[] | undefined;
    if (!morphs) continue;
    geometry.morphAttributes[key] = morphs.map((morph) => {
      const extras = loops.map((loop) => {
        const value = [0, 0, 0];
        for (const vertex of loop) {
          value[0] += morph.getX(vertex);
          value[1] += morph.getY(vertex);
          value[2] += morph.getZ(vertex);
        }
        const span = loop.length;
        return value.map((channel) => channel / span);
      });
      return growAttribute(morph, extras);
    });
  }
  const tris: number[] = [];
  for (let cursor = 0; cursor < index.count; cursor += 1) tris.push(index.getX(cursor));
  const base = position.count;
  loops.forEach((loop, loopIndex) => {
    const hub = base + loopIndex;
    for (let corner = 0; corner < loop.length; corner += 1) {
      tris.push(hub, loop[corner], loop[(corner + 1) % loop.length]);
    }
  });
  geometry.setIndex(tris);
  geometry.computeBoundingSphere();
}


function seatFace(root: THREE.Object3D, face: THREE.Object3D) {
  const head = root.getObjectByName('Head');
  const left = head?.getObjectByName('LeftEye');
  const right = head?.getObjectByName('RightEye');
  const top = head?.getObjectByName('HeadTop_End');
  if (!head || !left || !right || !top) return;
  if (face.parent !== root) root.add(face);
  root.updateWorldMatrix(true, true);
  left.getWorldPosition(seatLeft);
  right.getWorldPosition(seatRight);
  top.getWorldPosition(seatTop);
  root.worldToLocal(seatLeft);
  root.worldToLocal(seatRight);
  root.worldToLocal(seatTop);
  seatMid.copy(seatLeft).add(seatRight).multiplyScalar(0.5);
  const crownY = typeof face.userData.crownY === 'number' ? face.userData.crownY : 0.12;
  const up = Math.abs(seatTop.y - seatMid.y);
  const fromBones = up / Math.max(crownY, 0.04);
  const scale = Math.min(1.02, Math.max(0.84, fromBones * 0.92));
  rotationFromRoot(head, root, seatQuat);
  if (!head.userData.bindPos) head.userData.bindPos = head.position.clone();
  const bind = head.userData.bindPos as THREE.Vector3;
  head.position.copy(bind);
  root.updateWorldMatrix(true, true);
  left.getWorldPosition(seatLeft);
  right.getWorldPosition(seatRight);
  root.worldToLocal(seatLeft);
  root.worldToLocal(seatRight);
  seatMid.copy(seatLeft).add(seatRight).multiplyScalar(0.5);
  const outfit = root.getObjectByName('Wolf3D_Outfit_Top') as THREE.Mesh | null;
  let collar = seatMid.y - 0.09;
  if (outfit?.isMesh) {
    outfit.geometry.computeBoundingBox();
    const box = outfit.geometry.boundingBox;
    if (box && !box.isEmpty()) {
      seatNudge.set(0, box.max.y, 0);
      outfit.localToWorld(seatNudge);
      root.worldToLocal(seatNudge);
      collar = seatNudge.y - 0.012;
    }
  }
  const drop = Math.min(0.1, Math.max(0, seatMid.y - 0.05 * scale - collar));
  head.position.y = bind.y - drop;
  root.updateWorldMatrix(true, true);
  left.getWorldPosition(seatLeft);
  right.getWorldPosition(seatRight);
  root.worldToLocal(seatLeft);
  root.worldToLocal(seatRight);
  seatMid.copy(seatLeft).add(seatRight).multiplyScalar(0.5);
  seatNudge.set(0, 0, -0.018).applyQuaternion(seatQuat);
  face.position.copy(seatMid).add(seatNudge);
  face.quaternion.copy(seatQuat);
  face.scale.setScalar(scale);
  face.userData.seatTuck = 0;
}

function applyFaceMorphs(face: THREE.Object3D, look: AvatarLook) {
  const active = new Set(
    [shapeMorph[look.faceType], noseMorph[look.noseStyle], browMorph[look.browStyle], eyeMorph[look.eyeStyle]].filter(
      (name): name is string => Boolean(name),
    ),
  );
  face.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || !mesh.morphTargetDictionary) return;
    for (const name of Object.keys(mesh.morphTargetDictionary)) {
      setMorph(mesh, name, active.has(name) ? 1 : 0);
    }
  });
}

export function concealStockFace(root: THREE.Object3D, _skin?: string) {
  if (!root.getObjectByName('FacePreset')) return;
  for (const name of ['Wolf3D_Head', 'Wolf3D_Teeth', 'EyeLeft', 'EyeRight']) {
    const node = root.getObjectByName(name);
    if (node) node.visible = false;
  }
}

export function applyFacePreset(root: THREE.Object3D, look: AvatarLook) {
  if (!template) return false;
  let face = root.getObjectByName('FacePreset');
  if (!face) {
    face = cloneFace(template);
    root.add(face);
  }
  applyFaceMorphs(face, look);
  seatFace(root, face);
  concealStockFace(root, look.skin);
  return true;
}

export function tintFace(root: THREE.Object3D, look: AvatarLook, lip: string, hair: string) {
  const face = root.getObjectByName('FacePreset');
  if (!face) return;
  face.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (!mat?.color) return;
    if (mesh.name === 'FaceHead') mat.color.set(look.skin);
    else if (mesh.name === 'FaceLips') mat.color.set(lip);
    else if (mesh.name === 'FaceBrows' || mesh.name === 'FaceLashes') mat.color.set(hair);
    else if (mesh.name === 'FaceIris') mat.color.set(look.eye);
    else if (mesh.name === 'FaceSclera') mat.color.set('#F7F4EF');
    else if (mesh.name === 'FacePupil') mat.color.set('#141218');
    else if (mesh.name === 'FaceTeeth') mat.color.set('#F3EFE8');
  });
}
