import * as THREE from 'three';

import type { AvatarLook, BrowStyle, EyeStyle, FaceType, NoseStyle } from '@/lib/avatar';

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

function browSpec(style: BrowStyle, amount: number) {
  const thick =
    style === 'thick' ? 0.028 : style === 'thin' ? 0.01 : style === 'soft' ? 0.018 : 0.016;
  const length =
    style === 'thin' ? 0.11 : style === 'thick' ? 0.15 : style === 'angled' ? 0.14 : 0.13;
  const arch =
    style === 'arched' || style === 'thin' ? -0.018 : style === 'angled' ? 0.012 : style === 'straight' ? 0 : -0.006;
  const tip =
    style === 'angled' ? 0.022 : style === 'arched' || style === 'thin' ? -0.01 : style === 'soft' ? -0.004 : 0;
  return {
    thick: thick * (0.75 + amount * 0.55),
    length: length * (0.9 + amount * 0.2),
    arch,
    tip,
  };
}

type FacePaintUVs = {
  leftBrow: { u: number; v: number };
  rightBrow: { u: number; v: number };
  lip: { u: number; v: number };
};

function facePaintUVs(mesh: THREE.Mesh): FacePaintUVs | null {
  const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  const uv = mesh.geometry.getAttribute('uv') as THREE.BufferAttribute | undefined;
  if (!pos || !uv || pos.count < 8) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const sx = maxX - minX || 1;
  const sy = maxY - minY || 1;
  const sz = maxZ - minZ || 1;
  let leftU = 0;
  let leftV = 0;
  let leftW = 0;
  let rightU = 0;
  let rightV = 0;
  let rightW = 0;
  let lipU = 0;
  let lipV = 0;
  let lipW = 0;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = (x - minX) / sx;
    const ny = (y - minY) / sy;
    const nz = (z - minZ) / sz;
    const side = Math.abs(nx - 0.5);
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (side > 0.06 && side < 0.28 && ny > 0.7 && ny < 0.86 && nz > 0.7) {
      const w = Math.max(0.05, 1 - Math.hypot(side - 0.15, ny - 0.78, nz - 0.84) * 4);
      if (nx < 0.5) {
        leftU += u * w;
        leftV += v * w;
        leftW += w;
      } else {
        rightU += u * w;
        rightV += v * w;
        rightW += w;
      }
    }
    if (side < 0.18 && ny > 0.46 && ny < 0.56 && nz > 0.75) {
      const w = Math.max(0.05, 1 - Math.hypot(side, ny - 0.51, nz - 0.88) * 3.5);
      lipU += u * w;
      lipV += v * w;
      lipW += w;
    }
  }
  if (leftW < 0.01 || rightW < 0.01 || lipW < 0.01) return null;
  const result = {
    leftBrow: { u: leftU / leftW, v: leftV / leftW },
    rightBrow: { u: rightU / rightW, v: rightV / rightW },
    lip: { u: lipU / lipW, v: lipV / lipW },
  };
  return result;
}

function paintFaceBuffer(
  data: Uint8Array,
  width: number,
  height: number,
  look: AvatarLook,
  source?: { data: Uint8Array; browY: number; lipY: number } | null,
  landmarks?: FacePaintUVs | null,
  recolorSkin = true,
) {
  const skin = hexBytes(look.skin);
  const hair = hexBytes(contrastHair(look.hairColor, look.skin));
  const lip = hexBytes(contrastLip(look.lip, look.skin));

  if (recolorSkin) {
    if (source) {
      for (let p = 0; p < width * height; p += 1) {
        const i = p * 4;
        const sr = source.data[i];
        const sg = source.data[i + 1];
        const sb = source.data[i + 2];
        const l = (0.2126 * sr + 0.7152 * sg + 0.0722 * sb) / 255;
        const shade = 0.72 + l * 0.45;
        data[i] = Math.min(255, Math.round(skin[0] * shade));
        data[i + 1] = Math.min(255, Math.round(skin[1] * shade));
        data[i + 2] = Math.min(255, Math.round(skin[2] * shade));
        data[i + 3] = 255;
      }
    } else {
      fillRect(data, width, height, skin);
    }
  }

  const toPix = (u: number, v: number) => ({ x: u * width, y: v * height });
  const brow = browSpec(look.browStyle, look.brow);
  const browNudgeV = -0.012;
  const lipNudgeV = -0.018;
  const browPoints = landmarks
    ? [
        { ...toPix(landmarks.leftBrow.u, landmarks.leftBrow.v + browNudgeV), side: -1 as const },
        { ...toPix(landmarks.rightBrow.u, landmarks.rightBrow.v + browNudgeV), side: 1 as const },
      ]
    : [
        { x: width * 0.345, y: height * 0.22, side: -1 as const },
        { x: width * 0.655, y: height * 0.22, side: 1 as const },
      ];
  for (const point of browPoints) {
    const steps = 12;
    for (let i = 0; i < steps; i += 1) {
      const t = i / (steps - 1);
      const along = (t - 0.5) * brow.length * width;
      const lift = (1 - Math.abs(t - 0.5) * 2) * brow.arch * height + t * brow.tip * height;
      const taper = 1 - Math.abs(t - 0.35) * 0.5;
      stampEllipse(
        data,
        width,
        height,
        point.x + point.side * along,
        point.y + lift,
        brow.thick * width * 0.48 * Math.max(0.35, taper),
        brow.thick * height * Math.max(0.4, taper),
        hair,
        0.9,
      );
    }
  }
  const lipUV = landmarks
    ? toPix(0.5, landmarks.lip.v + lipNudgeV)
    : { x: width * 0.5, y: height * 0.5 };
  const lipW = width * (0.08 + look.lips * 0.03);
  const lipH = height * (0.014 + look.lips * 0.01);
  stampEllipse(data, width, height, lipUV.x, lipUV.y - lipH * 0.5, lipW * 0.95, lipH * 0.7, lip, 0.9);
  stampEllipse(data, width, height, lipUV.x, lipUV.y + lipH * 0.35, lipW, lipH * 0.85, lip, 0.92);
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
    for (const name of ['LeftEye', 'RightEye', 'EyeLeft', 'EyeRight'] as const) {
      const node = root.getObjectByName(name);
      if (!node) continue;
      node.scale.set(1, 1, 1);
      if (node.userData.bindPos) {
        const bind = node.userData.bindPos as THREE.Vector3;
        node.position.copy(bind);
      }
    }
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

function span(value: number) {
  return (value - 0.5) * 2;
}

function limit(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const faceSilhouette: Record<FaceType, { x: number; y: number; z: number; jaw: number; cheek: number; chin: number }> = {
  oval: { x: 1, y: 1.02, z: 1, jaw: 0.05, cheek: 0.08, chin: 0 },
  round: { x: 1.1, y: 0.96, z: 1.04, jaw: -0.35, cheek: 0.55, chin: -0.25 },
  square: { x: 1.08, y: 1, z: 0.98, jaw: 0.6, cheek: -0.2, chin: 0.28 },
  heart: { x: 1.04, y: 1.06, z: 1, jaw: -0.45, cheek: 0.22, chin: -0.3 },
  long: { x: 0.9, y: 1.1, z: 0.98, jaw: 0.12, cheek: -0.12, chin: 0.45 },
  wide: { x: 1.14, y: 0.95, z: 1.04, jaw: 0.4, cheek: 0.28, chin: -0.08 },
};

const noseShape: Record<NoseStyle, { width: number; proj: number; up: number; bridge: number }> = {
  button: { width: 0.3, proj: -0.28, up: 0.28, bridge: 0.3 },
  straight: { width: 0, proj: 0.16, up: 0, bridge: 0.08 },
  narrow: { width: -0.55, proj: 0.12, up: 0.06, bridge: -0.28 },
  wide: { width: 0.7, proj: 0.08, up: 0, bridge: 0.4 },
  bold: { width: 0.28, proj: 0.72, up: -0.08, bridge: 0.32 },
  upturned: { width: 0.12, proj: 0.2, up: 0.7, bridge: -0.1 },
};

const eyeShape: Record<EyeStyle, { x: number; y: number; z: number; open: number; squint: number; lift: number; gap: number }> = {
  round: { x: 1, y: 1.16, z: 1, open: 0.35, squint: 0, lift: 0.002, gap: 0 },
  almond: { x: 1.14, y: 0.76, z: 1, open: 0.04, squint: 0.28, lift: 0, gap: 0.06 },
  wide: { x: 1.2, y: 1.08, z: 1, open: 0.5, squint: 0, lift: 0.002, gap: 0.1 },
  narrow: { x: 0.86, y: 0.66, z: 1, open: 0, squint: 0.42, lift: 0, gap: -0.06 },
  doe: { x: 1.04, y: 1.22, z: 1, open: 0.42, squint: 0, lift: 0.003, gap: 0.04 },
  hooded: { x: 1, y: 0.68, z: 1, open: 0, squint: 0.58, lift: -0.002, gap: 0 },
};

const browShape: Record<BrowStyle, { up: number; down: number; lift: number }> = {
  soft: { up: 0.35, down: 0, lift: 0.22 },
  straight: { up: 0.04, down: 0.12, lift: 0 },
  arched: { up: 0.72, down: 0, lift: 0.55 },
  thick: { up: 0, down: 0.22, lift: -0.08 },
  angled: { up: 0, down: 0.62, lift: -0.28 },
  thin: { up: 0.42, down: 0, lift: 0.35 },
};

type FaceProfile = {
  sx: number;
  sy: number;
  sz: number;
  jaw: number;
  cheek: number;
  chin: number;
  ear: number;
  noseWidth: number;
  noseProj: number;
  noseUp: number;
  noseBridge: number;
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  eyeOpen: number;
  eyeSquint: number;
  eyeLift: number;
  eyeGap: number;
  browUp: number;
  browOuter: number;
  browDown: number;
  browLift: number;
};

function faceProfile(look: AvatarLook): FaceProfile {
  const sil = faceSilhouette[look.faceType];
  const nose = noseShape[look.noseStyle];
  const eye = eyeShape[look.eyeStyle];
  const brow = browShape[look.browStyle];
  const noseSize = 0.82 + (look.nose - 0.5) * 0.45;
  const eyeSize = 0.9 + (look.eyeSize - 0.5) * 0.32;
  const browWeight = 0.7 + (look.brow - 0.5) * 0.45;
  return {
    sx: limit(sil.x * centered(look.faceWidth, 0.12), 0.88, 1.14),
    sy: limit(sil.y * centered(look.head, 0.1) * centered(look.chin, 0.04), 0.93, 1.1),
    sz: limit(sil.z * centered(look.head, 0.06) * (1 + nose.proj * noseSize * 0.05), 0.96, 1.08),
    jaw: limit(sil.jaw * 0.7 + span(look.jaw) * 0.22, -0.6, 0.6),
    cheek: limit(sil.cheek * 0.65 + span(look.cheeks) * 0.22, -0.6, 0.6),
    chin: limit(sil.chin * 0.65 + span(look.chin) * 0.22, -0.6, 0.6),
    ear: span(look.ears) * 0.35,
    noseWidth: nose.width * noseSize,
    noseProj: nose.proj * noseSize,
    noseUp: nose.up * noseSize,
    noseBridge: nose.bridge * noseSize,
    eyeX: limit(eye.x * eyeSize, 0.74, 1.22),
    eyeY: limit(eye.y * eyeSize, 0.62, 1.24),
    eyeZ: limit(eye.z * eyeSize, 0.94, 1.06),
    eyeOpen: eye.open,
    eyeSquint: eye.squint,
    eyeLift: eye.lift,
    eyeGap: (look.eyeGap - 0.5) * 0.006 + eye.gap * 0.004,
    browUp: brow.up * browWeight,
    browOuter: Math.max(brow.up, brow.lift) * browWeight,
    browDown: brow.down * (0.55 + (0.5 - look.brow) * 0.25),
    browLift: brow.lift * 0.65,
  };
}

function applyHumanFaceMorphs(root: THREE.Object3D, profile: FaceProfile) {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || !mesh.morphTargetDictionary) return;

    setMorph(mesh, 'mouthSmile', 0);
    setMorph(mesh, 'mouthSmileLeft', 0);
    setMorph(mesh, 'mouthSmileRight', 0);
    setMorph(mesh, 'cheekPuff', 0);
    setMorph(mesh, 'cheekSquintLeft', 0);
    setMorph(mesh, 'cheekSquintRight', 0);
    setMorph(mesh, 'jawForward', 0);
    setMorph(mesh, 'mouthStretchLeft', 0);
    setMorph(mesh, 'mouthStretchRight', 0);
    setMorph(mesh, 'jawOpen', 0);
    setMorph(mesh, 'mouthLowerDownLeft', 0);
    setMorph(mesh, 'mouthLowerDownRight', 0);
    setMorph(mesh, 'mouthClose', 0);
    setMorph(mesh, 'mouthPucker', 0);
    setMorph(mesh, 'mouthUpperUpLeft', 0);
    setMorph(mesh, 'mouthUpperUpRight', 0);
    setMorph(mesh, 'mouthFunnel', 0);
    setMorph(mesh, 'mouthRollUpper', 0);
    setMorph(mesh, 'mouthRollLower', 0);

    setMorph(mesh, 'noseSneerLeft', 0);
    setMorph(mesh, 'noseSneerRight', 0);
    setMorph(mesh, 'mouthShrugUpper', 0);
    setMorph(mesh, 'mouthShrugLower', 0);

    setMorph(mesh, 'browInnerUp', profile.browUp);
    setMorph(mesh, 'browOuterUpLeft', profile.browOuter);
    setMorph(mesh, 'browOuterUpRight', profile.browOuter);
    setMorph(mesh, 'browDownLeft', profile.browDown);
    setMorph(mesh, 'browDownRight', profile.browDown);

    setMorph(mesh, 'eyeWideLeft', profile.eyeOpen);
    setMorph(mesh, 'eyeWideRight', profile.eyeOpen);
    setMorph(mesh, 'eyeSquintLeft', profile.eyeSquint);
    setMorph(mesh, 'eyeSquintRight', profile.eyeSquint);
  });
}

type SculptCache = {
  version: number;
  base: Float32Array;
  count: number;
  noseTip: Float32Array;
  noseWing: Float32Array;
  noseBridge: Float32Array;
  jaw: Float32Array;
  chin: Float32Array;
  cheek: Float32Array;
  brow: Float32Array;
  ear: Float32Array;
  lid: Float32Array;
  lidUp: Float32Array;
};

function falloff(dist: number, radius: number) {
  if (dist >= radius || radius <= 0) return 0;
  const t = 1 - dist / radius;
  return t * t;
}

function sculptCache(mesh: THREE.Mesh): SculptCache | null {
  const attr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!attr || attr.count < 8) return null;
  const cached = mesh.userData.sculptCache as SculptCache | undefined;
  if (cached && cached.version === 2 && cached.count === attr.count) return cached;
  const base = new Float32Array(attr.count * 3);
  for (let i = 0; i < attr.count; i += 1) {
    base[i * 3] = attr.getX(i);
    base[i * 3 + 1] = attr.getY(i);
    base[i * 3 + 2] = attr.getZ(i);
  }
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < attr.count; i += 1) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = base[i * 3 + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  const sx = maxX - minX || 1;
  const sy = maxY - minY || 1;
  const sz = maxZ - minZ || 1;
  const count = attr.count;
  const cache: SculptCache = {
    version: 2,
    base,
    count,
    noseTip: new Float32Array(count),
    noseWing: new Float32Array(count),
    noseBridge: new Float32Array(count),
    jaw: new Float32Array(count),
    chin: new Float32Array(count),
    cheek: new Float32Array(count),
    brow: new Float32Array(count),
    ear: new Float32Array(count),
    lid: new Float32Array(count),
    lidUp: new Float32Array(count),
  };
  const eyes = [
    { x: minX + 0.67 * sx, y: minY + 0.66 * sy },
    { x: minX + 0.33 * sx, y: minY + 0.66 * sy },
  ];
  for (let i = 0; i < count; i += 1) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = base[i * 3 + 2];
    const nx = (x - minX) / sx;
    const ny = (y - minY) / sy;
    const nz = (z - minZ) / sz;
    const side = Math.abs(nx - 0.5);
    if (nz > 0.72) {
      cache.noseTip[i] = falloff(Math.hypot((nx - 0.5) * 1.15, ny - 0.55, (nz - 1) * 0.45), 0.14);
      cache.noseWing[i] = Math.max(
        falloff(Math.hypot(Math.abs(nx - 0.5) - 0.08, ny - 0.53, nz - 0.9), 0.11),
        cache.noseTip[i] * 0.65,
      );
      cache.noseBridge[i] = falloff(Math.hypot((nx - 0.5) * 1.5, ny - 0.64, nz - 0.88), 0.1);
    }
    if (ny < 0.36 && ny > 0.2 && nz > 0.55 && side > 0.12 && side < 0.4) {
      cache.jaw[i] = falloff(Math.hypot(side - 0.24, ny - 0.3, (nz - 0.75) * 0.5), 0.12);
    }
    if (side < 0.12 && ny < 0.28 && nz > 0.55) {
      cache.chin[i] = falloff(Math.hypot((nx - 0.5) * 1.4, ny - 0.18, (nz - 0.72) * 0.4), 0.1);
    }
    if (side > 0.18 && side < 0.36 && ny > 0.52 && ny < 0.64 && nz > 0.58) {
      cache.cheek[i] = falloff(Math.hypot(side - 0.26, ny - 0.57, nz - 0.78), 0.1);
    }
    if (side > 0.03 && side < 0.3 && ny > 0.66 && ny < 0.8 && nz > 0.68) {
      cache.brow[i] = falloff(Math.hypot(side - 0.16, ny - 0.72, nz - 0.86), 0.1);
    }
    if (side > 0.4 && ny > 0.42 && ny < 0.78 && nz < 0.62) {
      cache.ear[i] = falloff(Math.hypot(side - 0.48, ny - 0.6, nz - 0.42), 0.14);
    }
    const onLips = side < 0.28 && ny > 0.36 && ny < 0.58 && nz > 0.55;
    if (onLips) {
      cache.jaw[i] = 0;
      cache.chin[i] = 0;
      cache.cheek[i] = 0;
    }
    let lid = 0;
    let up = 0;
    for (const eye of eyes) {
      const dist = Math.hypot(x - eye.x, (y - eye.y) * 0.85);
      const w = falloff(dist, sx * 0.09);
      if (w > lid) {
        lid = w;
        up = y >= eye.y ? 1 : -1;
      }
    }
    cache.lid[i] = lid;
    cache.lidUp[i] = up;
  }
  mesh.userData.sculptCache = cache;
  return cache;
}

function findFaceMesh(root: THREE.Object3D) {
  let found: THREE.Mesh | undefined;
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || !mesh.morphTargetDictionary || mesh.morphTargetDictionary.noseSneerLeft == null) return;
    if (mesh.name.includes('Teeth')) return;
    const count = mesh.geometry.getAttribute('position')?.count ?? 0;
    const best = found?.geometry.getAttribute('position')?.count ?? 0;
    if (count > best) found = mesh;
  });
  return found;
}

function sculptHumanHead(root: THREE.Object3D, profile: FaceProfile) {
  const head = findFaceMesh(root);
  if (!head) return;
  const cache = sculptCache(head);
  const attr = head.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!cache || !attr) return;
  const open = profile.eyeOpen - profile.eyeSquint;
  for (let i = 0; i < cache.count; i += 1) {
    const x = cache.base[i * 3];
    const y = cache.base[i * 3 + 1];
    const z = cache.base[i * 3 + 2];
    let dx = 0;
    let dy = 0;
    let dz = 0;
    const sign = x < -0.001 ? -1 : 1;
    dx += sign * cache.noseWing[i] * 0.026 * profile.noseWidth;
    dx += sign * cache.noseBridge[i] * 0.012 * profile.noseBridge;
    dz += cache.noseTip[i] * 0.03 * profile.noseProj;
    dy += cache.noseTip[i] * 0.018 * profile.noseUp;
    dx += sign * cache.jaw[i] * 0.018 * profile.jaw;
    dy += cache.chin[i] * -0.014 * profile.chin;
    dz += cache.chin[i] * 0.008 * profile.chin;
    dx += sign * cache.cheek[i] * 0.016 * profile.cheek;
    dz += cache.cheek[i] * 0.004 * Math.max(0, profile.cheek);
    dy += cache.brow[i] * 0.005 * profile.browLift;
    dx += sign * cache.ear[i] * 0.008 * profile.ear;
    dy += cache.lid[i] * cache.lidUp[i] * 0.004 * open;
    dx += sign * cache.lid[i] * 0.003 * (profile.eyeX - 1);
    attr.setXYZ(i, x + dx, y + dy, z + dz);
  }
  attr.needsUpdate = true;
  head.geometry.computeVertexNormals();
}

function applyHumanFaceBones(root: THREE.Object3D, profile: FaceProfile) {
  const head = root.getObjectByName('Head');
  if (head) head.scale.set(profile.sx, profile.sy, profile.sz);

  for (const name of ['EyeLeft', 'EyeRight'] as const) {
    const mesh = root.getObjectByName(name);
    if (mesh) mesh.scale.set(1, 1, 1);
  }

  for (const [name, side] of [
    ['LeftEye', 1],
    ['RightEye', -1],
  ] as const) {
    const bone = root.getObjectByName(name);
    if (!bone) continue;
    if (!bone.userData.bindPos) bone.userData.bindPos = bone.position.clone();
    const bind = bone.userData.bindPos as THREE.Vector3;
    bone.position.set(bind.x + side * profile.eyeGap, bind.y + profile.eyeLift, bind.z);
    bone.scale.set(profile.eyeX, profile.eyeY, profile.eyeZ);
  }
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

  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const name = partNameOf(mesh);
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const firstName = asStd(materials[0] as THREE.Material)?.name || '';

    if (name === 'Wolf3D_Glasses' || name.includes('Glasses')) {
      const showGlasses = look.accessory === 'glasses' || look.accessory === 'sunglasses';
      mesh.visible = showGlasses;
      materials.forEach((material) => {
        const std = asStd(material);
        if (!std) return;
        if (look.accessory === 'sunglasses') {
          std.color.set('#1A1A22');
          std.opacity = 0.85;
          std.transparent = true;
          std.metalness = 0.2;
          std.roughness = 0.35;
        } else {
          std.color.set('#D7E4F2');
          std.opacity = 0.35;
          std.transparent = true;
          std.metalness = 0.15;
          std.roughness = 0.2;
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
      mesh.material = headSkinMaterial(mesh, look);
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
