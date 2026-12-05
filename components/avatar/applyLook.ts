import * as THREE from 'three';

import { applyFacePreset, concealStockFace, tintFace } from '@/components/avatar/loadFace';
import type { AvatarLook } from '@/lib/avatar';

function setMorph(mesh: THREE.Mesh, name: string, value: number) {
  const dict = mesh.morphTargetDictionary;
  const influences = mesh.morphTargetInfluences;
  if (!dict || !influences) return;
  const index = dict[name];
  if (index == null) return;
  influences[index] = Math.min(1, Math.max(0, value));
}

type StdMat = THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;

function asStd(material: THREE.Material): StdMat | null {
  if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial) {
    return material;
  }
  return null;
}

function tint(material: THREE.Material, color: string, intensity = 1) {
  const std = asStd(material);
  if (!std) return;
  std.color.set(color);
  if (intensity !== 1) std.color.multiplyScalar(intensity);
  std.needsUpdate = true;
}

const skinRoughness = 0.62;
const skinMetalness = 0.02;
const bakedHeadSkin = {
  male: '#E4A48C',
  female: '#CC8C6C',
} as const;
const skinTintTarget = new THREE.Color();
const skinTintBase = new THREE.Color();

function matchSkinColor(color: THREE.Color, skin: string, baked: string) {
  skinTintTarget.set(skin);
  skinTintBase.set(baked);
  color.setRGB(
    skinTintTarget.r / Math.max(skinTintBase.r, 1e-4),
    skinTintTarget.g / Math.max(skinTintBase.g, 1e-4),
    skinTintTarget.b / Math.max(skinTintBase.b, 1e-4),
  );
}

function blocksSkin(meshName: string, matName: string) {
  if (meshName === 'Wolf3D_Teeth' || matName.includes('Teeth')) return true;
  if (meshName.startsWith('Eye') || matName === 'Wolf3D_Eye' || matName.includes('Eye')) return true;
  if (meshName.startsWith('Wolf3D_Outfit') || matName.includes('Outfit')) return true;
  if (meshName === 'Wolf3D_Hair' || matName.includes('Hair')) return true;
  if (meshName === 'Wolf3D_Glasses' || matName.includes('Glasses')) return true;
  return false;
}

function isHeadSkin(meshName: string, matName: string) {
  return meshName === 'Wolf3D_Head';
}

function isBodySkin(meshName: string, matName: string) {
  return (
    meshName === 'Wolf3D_Body' ||
    matName === 'Wolf3D_Body' ||
    meshName === 'Body' ||
    meshName === 'Head' ||
    meshName === 'Neck' ||
    meshName === 'Pelvis' ||
    meshName.startsWith('Arm') ||
    meshName.startsWith('Hand') ||
    meshName.startsWith('Thigh') ||
    meshName.startsWith('Shin')
  );
}

function flatSkinMaterial(root: THREE.Object3D, color: string) {
  let mat = root.userData.flatSkinMat as THREE.MeshStandardMaterial | undefined;
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness: skinRoughness,
      metalness: skinMetalness,
    });
    root.userData.flatSkinMat = mat;
  }
  mat.color.set(color);
  mat.map = null;
  mat.normalMap = null;
  mat.aoMap = null;
  mat.emissive.set('#000000');
  mat.emissiveIntensity = 0;
  mat.roughness = skinRoughness;
  mat.metalness = skinMetalness;
  mat.transparent = false;
  mat.opacity = 1;
  mat.needsUpdate = true;
  return mat;
}

function hexBytes(color: string) {
  const hex = color.replace('#', '');
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)] as const;
}

function contrastHair(hair: string, skin: string) {
  const [hr, hg, hb] = hexBytes(hair);
  const [sr, sg, sb] = hexBytes(skin);
  const hairL = 0.2126 * hr + 0.7152 * hg + 0.0722 * hb;
  const skinL = 0.2126 * sr + 0.7152 * sg + 0.0722 * sb;
  if (Math.abs(hairL - skinL) >= 55) return hair;
  if (skinL > 140) return '#1A1410';
  return '#F2E6D8';
}

function contrastLip(lip: string, skin: string) {
  const [lr, lg, lb] = hexBytes(lip);
  const [sr, sg, sb] = hexBytes(skin);
  const lipL = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  const skinL = 0.2126 * sr + 0.7152 * sg + 0.0722 * sb;
  if (Math.abs(lipL - skinL) >= 28 && (lr > sr + 12 || lr > lg + 10)) return lip;
  const boost = skinL > 120 ? 0.72 : 1.15;
  return `#${[Math.min(255, Math.round(lr * boost + 40)), Math.min(255, Math.round(lg * 0.75)), Math.min(255, Math.round(lb * 0.78))]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

function mixRgb(a: readonly [number, number, number], b: readonly [number, number, number], t: number) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ] as const;
}

function fillRect(data: Uint8Array, width: number, height: number, color: readonly [number, number, number]) {
  for (let i = 0; i < width * height; i += 1) {
    const p = i * 4;
    data[p] = color[0];
    data[p + 1] = color[1];
    data[p + 2] = color[2];
    data[p + 3] = 255;
  }
}

function stampEllipse(
  data: Uint8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: readonly [number, number, number],
  alpha = 1,
) {
  const x0 = Math.max(0, Math.floor(cx - rx - 1));
  const x1 = Math.min(width - 1, Math.ceil(cx + rx + 1));
  const y0 = Math.max(0, Math.floor(cy - ry - 1));
  const y1 = Math.min(height - 1, Math.ceil(cy + ry + 1));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x - cx) / Math.max(rx, 0.001);
      const ny = (y - cy) / Math.max(ry, 0.001);
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      const edge = Math.min(1, (1 - d) * 3);
      const a = alpha * edge;
      if (a <= 0.01) continue;
      const p = (y * width + x) * 4;
      data[p] = Math.round(data[p] * (1 - a) + color[0] * a);
      data[p + 1] = Math.round(data[p + 1] * (1 - a) + color[1] * a);
      data[p + 2] = Math.round(data[p + 2] * (1 - a) + color[2] * a);
    }
  }
}

function headSkinMaterial(mesh: THREE.Mesh, look: AvatarLook) {
  const current = asStd(Array.isArray(mesh.material) ? mesh.material[0] : mesh.material);
  const originalMap =
    (mesh.userData.originalSkinMap as THREE.Texture | undefined) ||
    (current?.name !== 'HeadSkin' ? current?.map : undefined) ||
    null;
  if (originalMap) {
    mesh.userData.originalSkinMap = originalMap;
    originalMap.flipY = true;
    originalMap.wrapS = THREE.ClampToEdgeWrapping;
    originalMap.wrapT = THREE.ClampToEdgeWrapping;
    originalMap.offset.set(0, 0);
    originalMap.repeat.set(1, 1);
    originalMap.needsUpdate = true;
  }

  if (mesh.userData.skinDataMap) {
    (mesh.userData.skinDataMap as THREE.DataTexture).dispose();
    mesh.userData.skinDataMap = undefined;
    mesh.userData.skinPixels = undefined;
  }
  if (mesh.userData.skinCanvasMap) {
    (mesh.userData.skinCanvasMap as THREE.CanvasTexture).dispose();
    mesh.userData.skinCanvasMap = undefined;
    mesh.userData.skinCanvas = undefined;
  }
  mesh.userData.bakedSkin = '';

  let mat = mesh.userData.headSkinMat as THREE.MeshStandardMaterial | undefined;
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      map: originalMap,
      color: '#ffffff',
      roughness: skinRoughness,
      metalness: skinMetalness,
    });
    mat.name = 'HeadSkin';
    mesh.userData.headSkinMat = mat;
  }

  mat.map = originalMap;
  if (originalMap) matchSkinColor(mat.color, look.skin, bakedHeadSkin[look.gender]);
  else mat.color.set(look.skin);
  mat.roughness = skinRoughness;
  mat.metalness = skinMetalness;
  mat.needsUpdate = true;
  return mat;
}

function eyeBakeKey(look: AvatarLook) {
  return ['eye3', look.eye].join('|');
}

function paintEyeBuffer(data: Uint8Array, size: number, eye: string) {
  const iris = hexBytes(eye);
  const sclera = [245, 242, 236] as const;
  const pupil = [12, 10, 12] as const;
  const limbus = mixRgb(iris, [20, 16, 14], 0.55);
  fillRect(data, size, size, sclera);
  const cx = size * 0.5;
  const cy = size * 0.5;
  stampEllipse(data, size, size, cx, cy, size * 0.34, size * 0.34, limbus, 1);
  stampEllipse(data, size, size, cx, cy, size * 0.28, size * 0.28, iris, 1);
  const highlight = mixRgb(iris, [255, 255, 255], 0.35);
  stampEllipse(data, size, size, cx - size * 0.08, cy - size * 0.1, size * 0.08, size * 0.08, highlight, 0.55);
  stampEllipse(data, size, size, cx, cy, size * 0.11, size * 0.11, pupil, 1);
  stampEllipse(data, size, size, cx - size * 0.05, cy - size * 0.06, size * 0.035, size * 0.035, [255, 255, 255], 0.9);
}

function eyeMaterial(mesh: THREE.Mesh, look: AvatarLook) {
  let mat = mesh.userData.eyeMat as THREE.MeshStandardMaterial | undefined;
  let map = mesh.userData.eyeMap as THREE.DataTexture | undefined;
  let pixels = mesh.userData.eyePixels as Uint8Array | undefined;
  const size = 128;
  if (!mat || !map || !pixels) {
    pixels = new Uint8Array(size * size * 4);
    map = new THREE.DataTexture(pixels, size, size);
    map.colorSpace = THREE.SRGBColorSpace;
    map.flipY = false;
    map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.needsUpdate = true;
    mat = new THREE.MeshStandardMaterial({
      map,
      color: '#ffffff',
      roughness: 0.18,
      metalness: 0.02,
    });
    mat.name = 'EyeCustom';
    mesh.userData.eyeMat = mat;
    mesh.userData.eyeMap = map;
    mesh.userData.eyePixels = pixels;
    mesh.userData.bakedEye = '';
  }
  const key = eyeBakeKey(look);
  if (mesh.userData.bakedEye !== key) {
    paintEyeBuffer(pixels, size, look.eye);
    map.needsUpdate = true;
    mesh.userData.bakedEye = key;
  }
  return mat;
}

function applyClothOutfit(material: THREE.Material, color: string) {
  const std = asStd(material);
  if (!std) return;
  if (!std.map && std.userData.outfitMap) {
    std.map = std.userData.outfitMap as THREE.Texture;
  }
  if (std.map) {
    std.userData.outfitMap = std.userData.outfitMap ?? std.map;
  }
  tint(std, color);
  std.roughness = 0.55;
  std.metalness = 0.02;
  std.transparent = false;
  std.opacity = 1;
  std.needsUpdate = true;
}

export function isHumanAvatar(root: THREE.Object3D) {
  return Boolean(root.getObjectByName('Wolf3D_Head') || root.getObjectByName('Wolf3D_Body'));
}

function centered(value: number, amount: number) {
  return 1 + (value - 0.5) * amount;
}

export function applyMorphs(root: THREE.Object3D, look: AvatarLook) {
  const base = typeof root.userData.baseScale === 'number' ? root.userData.baseScale : 0.78;
  const heightScale = centered(look.height, 0.36);
  root.scale.setScalar(base * heightScale);

  if (isHumanAvatar(root)) {
    applyHumanBodyBones(root, look);
    const head = root.getObjectByName('Head');
    if (head) head.scale.set(1, 1, 1);
    for (const name of ['LeftEye', 'RightEye'] as const) {
      const bone = root.getObjectByName(name);
      if (!bone) continue;
      bone.scale.set(1, 1, 1);
      const bind = bone.userData.bindPos as THREE.Vector3 | undefined;
      if (bind) bone.position.copy(bind);
    }
    applyFacePreset(root, look);
    return;
  }

  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
    setMorph(mesh, 'muscle', look.muscle);
    setMorph(mesh, 'abs', look.abs);
    setMorph(mesh, 'bodyFat', look.bodyFat);
    setMorph(mesh, 'shoulders', look.shoulders);
    setMorph(mesh, 'waist', look.waist);
    setMorph(mesh, 'hips', look.hips);
    setMorph(mesh, 'head', look.head);
    setMorph(mesh, 'faceWidth', look.faceWidth);
    setMorph(mesh, 'jaw', look.jaw);
    setMorph(mesh, 'chin', look.chin);
    setMorph(mesh, 'cheeks', look.cheeks);
    setMorph(mesh, 'brow', look.brow);
    setMorph(mesh, 'nose', look.nose);
    setMorph(mesh, 'lips', look.lips);
    setMorph(mesh, 'smile', look.smile);
    setMorph(mesh, 'ears', look.ears);
  });
}


function limit(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}


export function hairFit(_look: AvatarLook) {
  return 1;
}


function resetBoneScale(root: THREE.Object3D, names: readonly string[]) {
  names.forEach((name) => {
    const bone = root.getObjectByName(name);
    if (bone) bone.scale.set(1, 1, 1);
  });
}

const idleTo = new THREE.Vector3();
const idleTwist = new THREE.Quaternion();
const idleAim = new THREE.Quaternion();

function ensureBindPose(bone: THREE.Object3D) {
  if (!bone.userData.bindQuaternion) {
    bone.userData.bindQuaternion = bone.quaternion.clone();
  }
  bone.quaternion.copy(bone.userData.bindQuaternion as THREE.Quaternion);
}

function aimAxis(axis: THREE.Vector3, direction: THREE.Vector3) {
  idleAim.setFromUnitVectors(axis, direction);
  return idleAim;
}

function twistBone(bone: THREE.Object3D | undefined, axis: THREE.Vector3, radians: number) {
  if (!bone) return;
  idleTwist.setFromAxisAngle(axis, radians);
  bone.quaternion.multiply(idleTwist);
}

function applyIdlePose(root: THREE.Object3D) {
  for (const name of [
    'LeftShoulder',
    'RightShoulder',
    'LeftArm',
    'RightArm',
    'LeftForeArm',
    'RightForeArm',
    'LeftHand',
    'RightHand',
    'LeftUpLeg',
    'RightUpLeg',
    'LeftLeg',
    'RightLeg',
  ]) {
    const bone = root.getObjectByName(name);
    if (bone) ensureBindPose(bone);
  }

  const leftArm = root.getObjectByName('LeftArm');
  const rightArm = root.getObjectByName('RightArm');
  const leftFore = root.getObjectByName('LeftForeArm');
  const rightFore = root.getObjectByName('RightForeArm');
  const leftAxis = new THREE.Vector3(1, 0, 0);
  const rightAxis = new THREE.Vector3(-1, 0, 0);
  if (leftArm) leftArm.quaternion.copy(aimAxis(leftAxis, idleTo.set(0.18, -0.98, 0.04).normalize()));
  const leftArmQuat = leftArm ? leftArm.quaternion.clone() : idleAim.clone();
  if (leftFore) {
    const local = new THREE.Vector3(0.08, -0.99, 0.1).normalize().applyQuaternion(leftArmQuat.clone().invert());
    leftFore.quaternion.copy(aimAxis(leftAxis, local));
  }
  if (rightArm) rightArm.quaternion.copy(aimAxis(rightAxis, idleTo.set(-0.18, -0.98, 0.04).normalize()));
  const rightArmQuat = rightArm ? rightArm.quaternion.clone() : idleAim.clone();
  if (rightFore) {
    const local = new THREE.Vector3(-0.08, -0.99, 0.1).normalize().applyQuaternion(rightArmQuat.clone().invert());
    rightFore.quaternion.copy(aimAxis(rightAxis, local));
  }

  twistBone(root.getObjectByName('LeftHand'), leftAxis, -0.12);
  twistBone(root.getObjectByName('RightHand'), rightAxis, 0.12);
}

function applyHumanBodyBones(root: THREE.Object3D, look: AvatarLook) {
  const frame =
    look.gender === 'female'
      ? { shoulder: -0.02, waist: -0.015, hip: 0.04, neck: -0.015 }
      : { shoulder: 0.02, waist: 0, hip: -0.025, neck: 0.015 };
  const shoulder = limit(centered(look.shoulders, 0.38) + frame.shoulder, 0.82, 1.18);
  const hip = limit(centered(look.hips, 0.36) + frame.hip, 0.84, 1.16);
  const waist = limit(centered(look.waist, 0.38) + frame.waist, 0.82, 1.18);
  const chest = limit(shoulder * 0.62 + waist * 0.38, 0.84, 1.16);
  const low = limit(waist * 0.45 + hip * 0.55, 0.84, 1.16);
  const leg = limit(1 + (look.muscle - 0.5) * 0.1 + (look.hips - 0.5) * 0.04, 0.92, 1.08);
  const armBulk = limit(1 + (look.muscle - 0.5) * 0.14, 0.92, 1.08);
  const foreBulk = 1 + (armBulk - 1) * 0.6;

  applyIdlePose(root);

  resetBoneScale(root, [
    'LeftArm',
    'RightArm',
    'LeftForeArm',
    'RightForeArm',
    'LeftHand',
    'RightHand',
    'LeftHandThumb1',
    'LeftHandThumb2',
    'LeftHandThumb3',
    'RightHandThumb1',
    'RightHandThumb2',
    'RightHandThumb3',
    'LeftHandIndex1',
    'LeftHandIndex2',
    'LeftHandIndex3',
    'RightHandIndex1',
    'RightHandIndex2',
    'RightHandIndex3',
    'LeftHandMiddle1',
    'LeftHandMiddle2',
    'LeftHandMiddle3',
    'RightHandMiddle1',
    'RightHandMiddle2',
    'RightHandMiddle3',
    'LeftHandRing1',
    'LeftHandRing2',
    'LeftHandRing3',
    'RightHandRing1',
    'RightHandRing2',
    'RightHandRing3',
    'LeftHandPinky1',
    'LeftHandPinky2',
    'LeftHandPinky3',
    'RightHandPinky1',
    'RightHandPinky2',
    'RightHandPinky3',
  ]);

  const spread = (look.shoulders - 0.5) * 0.01;
  for (const name of ['LeftShoulder', 'RightShoulder'] as const) {
    const bone = root.getObjectByName(name);
    if (!bone) continue;
    if (!bone.userData.bindPos) bone.userData.bindPos = bone.position.clone();
    const bind = bone.userData.bindPos as THREE.Vector3;
    const dir = bind.x < 0 ? -1 : 1;
    bone.position.set(bind.x + dir * spread, bind.y, bind.z);
    bone.scale.set(shoulder, 1, limit(1 + (shoulder - 1) * 0.35, 0.96, 1.05));
  }

  for (const name of ['LeftArm', 'RightArm'] as const) {
    const bone = root.getObjectByName(name);
    if (bone) bone.scale.set(1, armBulk, armBulk);
  }
  for (const name of ['LeftForeArm', 'RightForeArm'] as const) {
    const bone = root.getObjectByName(name);
    if (bone) bone.scale.set(1, foreBulk, foreBulk);
  }

  for (const name of ['LeftUpLeg', 'RightUpLeg'] as const) {
    const bone = root.getObjectByName(name);
    if (bone) bone.scale.set(leg, 1, leg);
  }
  resetBoneScale(root, ['LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase']);

  const hips = root.getObjectByName('Hips');
  if (hips) hips.scale.set(hip, 1, limit(1 + (hip - 1) * 0.45 + (look.bodyFat - 0.5) * 0.03, 0.92, 1.08));

  const spineWidth = { Spine: low, Spine1: waist, Spine2: chest };
  for (const name of ['Spine', 'Spine1', 'Spine2'] as const) {
    const bone = root.getObjectByName(name);
    if (!bone) continue;
    const w = spineWidth[name];
    const depth = limit(1 + (w - 1) * 0.5 + (look.bodyFat - 0.5) * 0.03, 0.92, 1.08);
    bone.scale.set(w, 1, depth);
  }

  const neck = root.getObjectByName('Neck');
  if (neck) {
    const neckS = limit(centered(look.neck, 0.14) + frame.neck, 0.92, 1.08);
    neck.scale.set(neckS, 1, neckS);
  }
}

function partNameOf(mesh: THREE.Mesh) {
  if (mesh.name && !/^mesh_\d+$/i.test(mesh.name)) return mesh.name;
  return mesh.parent?.name || mesh.name;
}

export function applyMaterials(root: THREE.Object3D, look: AvatarLook) {
  const skinMat = flatSkinMaterial(root, look.skin);
  tintFace(root, look, contrastLip(look.lip, look.skin), contrastHair(look.hairColor, look.skin));

  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const name = partNameOf(mesh);
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const firstName = asStd(materials[0] as THREE.Material)?.name || '';

    if (name.startsWith('Face') && !name.startsWith('FaceGlass')) return;
    if (name === 'FaceGlassLens' || name === 'FaceGlassFrame') return;

    if (name === 'Wolf3D_Glasses' || (name.includes('Glasses') && !name.startsWith('FaceGlass'))) {
      const procedural = Boolean(root.getObjectByName('FaceGlasses'));
      const showGlasses = (look.accessory === 'glasses' || look.accessory === 'sunglasses') && !procedural;
      mesh.visible = showGlasses;
      materials.forEach((material) => {
        const std = asStd(material);
        if (!std) return;
        const physical = std as THREE.MeshPhysicalMaterial;
        if (typeof physical.transmission === 'number') physical.transmission = 0;
        std.map = null;
        if (look.accessory === 'sunglasses') {
          std.color.set('#05060A');
          std.opacity = 1;
          std.transparent = false;
          std.depthWrite = true;
          std.metalness = 0.45;
          std.roughness = 0.12;
        } else {
          std.color.set('#D7E4F2');
          std.opacity = 0.32;
          std.transparent = true;
          std.depthWrite = false;
          std.metalness = 0.08;
          std.roughness = 0.08;
        }
        std.needsUpdate = true;
      });
      return;
    }

    if (name === 'Wolf3D_Hair' || (name.startsWith('Wolf3D_') && name.includes('Hair'))) {
      mesh.visible = look.hair === 'short' || look.hair === 'undercut';
    }
    if (mesh.userData.quaterniusHair || name === 'QuaterniusHair') {
      mesh.visible = true;
    }
    if (name.startsWith('Wolf3D_Outfit') || name === 'Wolf3D_Body') mesh.visible = true;
    if (name.startsWith('Nude')) mesh.visible = false;

    if (name === 'EyeWhite' || name === 'EyeIris' || name === 'EyePupil' || name === 'Brow' || name.startsWith('Lip')) {
      materials.forEach((material) => {
        const std = asStd(material);
        if (!std) return;
        if (name === 'Brow') tint(std, contrastHair(look.hairColor, look.skin));
        else if (name.startsWith('Lip')) tint(std, contrastLip(look.lip, look.skin));
        else if (name === 'EyeIris') tint(std, look.eye);
        else if (name === 'EyeWhite') tint(std, '#F8F5F0');
        else if (name === 'EyePupil') tint(std, '#121014');
        std.needsUpdate = true;
      });
      return;
    }

    if (name === 'EyeLeft' || name === 'EyeRight') {
      mesh.visible = true;
      mesh.material = eyeMaterial(mesh, look);
      return;
    }

    if (isHeadSkin(name, firstName)) {
      if (!root.getObjectByName('FacePreset')) mesh.material = headSkinMaterial(mesh, look);
      return;
    }
    if (!blocksSkin(name, firstName) && isBodySkin(name, firstName)) {
      mesh.material = skinMat;
      return;
    }

    materials.forEach((material) => {
      const std = asStd(material);
      if (!std) return;
      const matName = std.name || '';

      if (
        name === 'Wolf3D_Hair' ||
        mesh.userData.quaterniusHair ||
        name === 'QuaterniusHair' ||
        matName.includes('Hair') ||
        name.startsWith('Hair')
      ) {
        tint(std, look.hairColor);
        std.map = null;
        std.normalMap = null;
        std.roughness = 0.42;
        std.metalness = 0.02;
        std.needsUpdate = true;
        return;
      }
      if (
        name.startsWith('Wolf3D_Outfit') ||
        matName.includes('Outfit') ||
        name.startsWith('Cloth') ||
        name.startsWith('Outfit') ||
        name === 'AccessoryAccent'
      ) {
        applyClothOutfit(std, look.cloth);
        return;
      }
      if (matName === 'Wolf3D_Eye' || name.startsWith('Eye') || matName.includes('Eye')) {
        if (!matName.includes('Socket') && name !== 'Wolf3D_Teeth') {
          mesh.material = eyeMaterial(mesh, look);
        }
        return;
      }
    });
  });
  concealStockFace(root, look.skin);
}

export function catalogKey(look: AvatarLook) {
  return [
    look.gender,
    look.hair,
    look.outfit,
    look.accessory,
    look.faceType,
    look.eyeStyle,
    look.browStyle,
    look.noseStyle,
    look.head,
    look.faceWidth,
    look.eyeSize,
    look.eyeGap,
    look.brow,
    look.nose,
    look.lips,
    look.smile,
    look.skin,
    look.hairColor,
    look.eye,
    look.lip,
    look.cloth,
  ].join('|');
}
