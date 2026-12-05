import * as THREE from 'three';

import {
  attachQuaterniusHair,
  clearQuaterniusHair,
  ensureQuaterniusHair,
  isQuaterniusHair,
} from '@/components/avatar/loadHair';
import { hairFit } from '@/components/avatar/applyLook';
import type { AvatarLook, HairStyle } from '@/lib/avatar';

function mat(color: string, extra?: THREE.MeshStandardMaterialParameters) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.02, ...extra });
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string) {
  const item = new THREE.Mesh(geometry, material);
  item.name = name;
  item.userData.catalog = true;
  return item;
}

export function clearCatalog(root: THREE.Object3D) {
  const doomed: THREE.Object3D[] = [];
  root.traverse((node) => {
    if (node.userData.catalog) doomed.push(node);
  });
  doomed.forEach((node) => {
    node.parent?.remove(node);
    const item = node as THREE.Mesh;
    item.geometry?.dispose();
    if (Array.isArray(item.material)) item.material.forEach((m) => m.dispose());
    else item.material?.dispose();
  });
}

export function attachCatalog(root: THREE.Object3D, look: AvatarLook) {
  clearCatalog(root);
  const layer = new THREE.Group();
  layer.name = 'Catalog';
  layer.userData.catalog = true;
  root.add(layer);

  const socketHead = root.getObjectByName('HeadSocket')?.position;
  const socketChest = root.getObjectByName('ChestSocket')?.position;
  const socketNeck = root.getObjectByName('NeckSocket')?.position;
  const head = socketHead?.clone() ?? new THREE.Vector3(0, 1.55, 0);
  const chest = socketChest?.clone() ?? new THREE.Vector3(0, 1.08, 0);
  const neck = socketNeck?.clone() ?? new THREE.Vector3(0, 1.36, 0);
  const headSize = 0.23 + look.head * 0.04;
  const hair = mat(look.hairColor, { roughness: 0.45 });
  const cloth = mat(look.cloth, { roughness: 0.55 });

  addFace(layer, look, head, headSize);
  addHair(layer, look, hair, head, headSize);
  addOutfit(layer, look, cloth, chest, neck);
  addAccessory(layer, look, cloth, hair, head, headSize, neck);
}

function clearStrayOverlays(root: THREE.Object3D) {
  clearCatalog(root);
  clearQuaterniusHair(root);
  const doomed: THREE.Object3D[] = [];
  root.traverse((node) => {
    if (node.userData.quaterniusHair) return;
    if (node.name.startsWith('Wolf3D_')) return;
    if (node.name === 'EyeLeft' || node.name === 'EyeRight') return;
    if (
      node.name === 'Catalog' ||
      node.name.startsWith('Nude') ||
      node.name.startsWith('Hair') ||
      node.name.startsWith('Outfit') ||
      node.name.startsWith('Accessory') ||
      node.name === 'Nose' ||
      node.name === 'Brow' ||
      node.name.startsWith('Lip') ||
      node.name === 'EyeWhite' ||
      node.name === 'EyeIris' ||
      node.name === 'EyePupil'
    ) {
      doomed.push(node);
    }
  });
  doomed.forEach((node) => {
    node.parent?.remove(node);
    const item = node as THREE.Mesh;
    item.geometry?.dispose();
    if (Array.isArray(item.material)) item.material.forEach((m) => m.dispose());
    else item.material?.dispose();
  });
}

const builtInHairStyles: HairStyle[] = ['short', 'undercut'];

function clearFaceGlasses(root: THREE.Object3D) {
  const existing = root.getObjectByName('FaceGlasses');
  if (!existing) return;
  const materials = new Set<THREE.Material>();
  existing.traverse((node) => {
    const mesh = node as THREE.Mesh;
    mesh.geometry?.dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach((material) => materials.add(material));
    else if (mesh.material) materials.add(mesh.material);
  });
  materials.forEach((material) => material.dispose());
  existing.parent?.remove(existing);
}

function attachFaceGlasses(root: THREE.Object3D, look: AvatarLook) {
  clearFaceGlasses(root);
  root.traverse((node) => {
    if (node.name === 'Wolf3D_Glasses') node.visible = false;
  });
  if (look.accessory !== 'glasses' && look.accessory !== 'sunglasses') return;
  const head = root.getObjectByName('Head');
  if (!head) return;

  const left = head.getObjectByName('LeftEye')?.position ?? new THREE.Vector3(0.034, 0.09, 0.1);
  const right = head.getObjectByName('RightEye')?.position ?? new THREE.Vector3(-0.034, 0.09, 0.1);
  const span = Math.max(left.distanceTo(right), 0.05);
  const radius = span * 0.38;
  const forward = 0.038;
  const sunglasses = look.accessory === 'sunglasses';
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#12141A',
    roughness: 0.3,
    metalness: 0.62,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: sunglasses ? '#05060A' : '#D5E4F2',
    roughness: sunglasses ? 0.08 : 0.05,
    metalness: sunglasses ? 0.55 : 0.04,
    transparent: !sunglasses,
    opacity: sunglasses ? 1 : 0.3,
    depthWrite: sunglasses,
    side: THREE.DoubleSide,
  });
  frameMat.name = 'FaceGlassFrame';
  lensMat.name = 'FaceGlassLens';

  const face = root.getObjectByName('FacePreset');
  const fit = face ? 1 / Math.max(face.scale.x, 0.5) : 1;
  const group = new THREE.Group();
  group.name = 'FaceGlasses';
  const eyes = face
    ? [new THREE.Vector3(-span * fit * 0.5, 0, forward * fit), new THREE.Vector3(span * fit * 0.5, 0, forward * fit)]
    : [left, right].map((eye) => new THREE.Vector3(eye.x, eye.y, eye.z + forward));
  const lensRadius = radius * fit;
  for (const eye of eyes) {
    const lens = new THREE.Mesh(new THREE.CircleGeometry(lensRadius * 0.92, 24), lensMat);
    lens.name = 'FaceGlassLens';
    lens.position.copy(eye);
    lens.renderOrder = 2;
    group.add(lens);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(lensRadius, lensRadius * 0.11, 8, 24), frameMat);
    ring.name = 'FaceGlassFrame';
    ring.position.copy(lens.position);
    ring.renderOrder = 3;
    group.add(ring);
  }
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(span * fit - lensRadius * 1.7, lensRadius * 0.35), lensRadius * 0.16, lensRadius * 0.1),
    frameMat,
  );
  bridge.name = 'FaceGlassFrame';
  bridge.position.set((eyes[0].x + eyes[1].x) / 2, (eyes[0].y + eyes[1].y) / 2, (eyes[0].z + eyes[1].z) / 2);
  group.add(bridge);
  (face ?? head).add(group);
}

function scaleAroundCenter(node: THREE.Object3D, x: number, y: number, z: number) {
  if (!node.userData.hairCenter) {
    const box = new THREE.Box3().setFromObject(node);
    const center = new THREE.Vector3();
    box.getCenter(center);
    node.parent?.worldToLocal(center);
    node.userData.hairCenter = center;
  }
  const center = node.userData.hairCenter as THREE.Vector3;
  node.scale.set(x, y, z);
  node.position.set(center.x * (1 - x), center.y * (1 - y), center.z * (1 - z));
}

export function attachHumanGear(root: THREE.Object3D, look: AvatarLook, onHairReady?: () => void) {
  clearStrayOverlays(root);
  root.userData.nudeSkinMat = null;
  root.userData.useRealNudeBody = false;

  const useBuiltInHair = builtInHairStyles.includes(look.hair);
  const quaterniusStyle = isQuaterniusHair(look.hair) ? look.hair : null;

  root.traverse((node) => {
    const name = node.name;
    if (name === 'Wolf3D_Hair' || (name.startsWith('Wolf3D_') && name.includes('Hair'))) {
      node.visible = useBuiltInHair;
      const nested = Boolean(node.parent && /Hair/i.test(node.parent.name));
      const fit = nested ? 1 : hairFit(look);
      if (!useBuiltInHair || nested) {
        node.scale.set(1, 1, 1);
        if (!nested) node.position.set(0, 0, 0);
      } else scaleAroundCenter(node, fit, fit, fit);
    }
    if (
      name === 'Wolf3D_Outfit_Top' ||
      name === 'Wolf3D_Outfit_Bottom' ||
      name === 'Wolf3D_Outfit_Footwear' ||
      name === 'Wolf3D_Body'
    ) {
      node.visible = true;
    }
    if (name === 'Wolf3D_Glasses') node.visible = false;
  });
  attachFaceGlasses(root, look);

  if (!quaterniusStyle) {
    root.userData.pendingHair = null;
    return;
  }

  root.userData.pendingHair = quaterniusStyle;
  try {
    if (attachQuaterniusHair(root, quaterniusStyle)) {
      root.userData.pendingHair = null;
      return;
    }
  } catch {
    clearQuaterniusHair(root);
  }

  void ensureQuaterniusHair(quaterniusStyle)
    .then(() => {
      if (root.userData.pendingHair !== quaterniusStyle) return;
      try {
        attachQuaterniusHair(root, quaterniusStyle);
      } catch {
        clearQuaterniusHair(root);
      }
      root.userData.pendingHair = null;
      onHairReady?.();
    })
    .catch(() => {
      if (root.userData.pendingHair === quaterniusStyle) root.userData.pendingHair = null;
    });
}

function addFace(layer: THREE.Group, look: AvatarLook, head: THREE.Vector3, headSize: number) {
  const white = mat('#F8F5F0', { roughness: 0.22 });
  const iris = mat(look.eye, { roughness: 0.18 });
  const pupil = mat('#121014');
  const lip = mat(look.lip, { roughness: 0.38 });
  const brow = mat(look.hairColor, { roughness: 0.45 });
  const eyeRadius = 0.018 + look.eyeSize * 0.01;
  const gap = 0.028 + look.eyeGap * 0.07;
  const eyeStretch =
    look.eyeStyle === 'almond' || look.eyeStyle === 'hooded' || look.eyeStyle === 'narrow'
      ? 0.62
      : look.eyeStyle === 'doe'
        ? 1.25
        : look.eyeStyle === 'wide'
          ? 0.9
          : 1.05;
  const eyeY = head.y + headSize * 0.06;
  const eyeZ = head.z + headSize * 0.78;

  for (const side of [-1, 1] as const) {
    const ball = mesh(new THREE.SphereGeometry(eyeRadius, 16, 12), white, 'EyeWhite');
    ball.scale.set(1, eyeStretch, 0.9);
    ball.position.set(head.x + side * (gap + eyeRadius * 0.15), eyeY, eyeZ);
    const color = mesh(new THREE.SphereGeometry(eyeRadius * 0.58, 12, 10), iris, 'EyeIris');
    color.position.z = eyeRadius * 0.42;
    const dot = mesh(new THREE.SphereGeometry(eyeRadius * 0.3, 10, 8), pupil, 'EyePupil');
    dot.position.z = eyeRadius * 0.28;
    color.add(dot);
    ball.add(color);
    layer.add(ball);

    const browThick =
      look.browStyle === 'thick' ? 0.02 : look.browStyle === 'thin' ? 0.004 : 0.008 + look.brow * 0.01;
    const browMesh = mesh(new THREE.CapsuleGeometry(browThick, 0.045 + look.brow * 0.02, 4, 8), brow, 'Brow');
    const browTilt =
      look.browStyle === 'angled' ? 0.55 : look.browStyle === 'arched' || look.browStyle === 'thin' ? -0.35 : -0.12;
    browMesh.rotation.z = side * browTilt;
    browMesh.position.set(
      head.x + side * (gap + eyeRadius * 0.12),
      eyeY + eyeRadius * (look.browStyle === 'thin' || look.browStyle === 'arched' ? 2.1 : 1.45),
      eyeZ + 0.01,
    );
    layer.add(browMesh);
  }

  const noseWide = look.noseStyle === 'wide' ? 1.18 : look.noseStyle === 'narrow' ? 0.82 : look.noseStyle === 'bold' ? 1.1 : 1;
  const noseLong = look.noseStyle === 'bold' ? 1.22 : look.noseStyle === 'button' ? 0.9 : look.noseStyle === 'upturned' ? 1.06 : 1.08;
  const nose = mesh(new THREE.SphereGeometry(0.014 + look.nose * 0.036, 12, 10), mat(look.skin), 'Nose');
  nose.scale.set(noseWide, look.noseStyle === 'upturned' ? 1.25 : 0.95, noseLong);
  nose.position.set(head.x, head.y - headSize * 0.05, head.z + headSize * 0.9);
  layer.add(nose);

  const upper = mesh(new THREE.SphereGeometry(headSize * (0.04 + look.lips * 0.03), 12, 10), lip, 'LipUpper');
  upper.scale.set(1.7 + look.smile * 0.3, 0.45, 0.7);
  upper.position.set(head.x, head.y - headSize * 0.32, head.z + headSize * 0.74);
  layer.add(upper);

  const lower = mesh(new THREE.SphereGeometry(headSize * (0.045 + look.lips * 0.03), 12, 10), lip, 'LipLower');
  lower.scale.set(1.55 + look.smile * 0.2, 0.55, 0.75);
  lower.position.set(head.x, head.y - headSize * 0.36, head.z + headSize * 0.745);
  layer.add(lower);
}

function addHair(
  layer: THREE.Group,
  look: AvatarLook,
  hair: THREE.Material,
  head: THREE.Vector3,
  headSize: number,
) {
  if (look.hair !== 'short' && look.hair !== 'undercut') return;
  const faceW = 0.86 + look.faceWidth * 0.22;
  const cap = mesh(
    new THREE.SphereGeometry(headSize * 1.03, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hair,
    'HairCap',
  );
  cap.scale.set(faceW, look.hair === 'undercut' ? 1.08 : 1, 1);
  cap.position.set(head.x, head.y + headSize * 0.08, head.z);
  layer.add(cap);
}

function addOutfit(
  layer: THREE.Group,
  look: AvatarLook,
  cloth: THREE.Material,
  chest: THREE.Vector3,
  neck: THREE.Vector3,
) {
  const shoulderW = 0.95 + 0.2;
  const waistW = 0.9;
  const torsoH = 0.42;
  const hipY = 0.62;

  if (look.outfit === 'tee' || look.outfit === 'hoodie' || look.outfit === 'jacket' || look.outfit === 'formal') {
    const shirt = mesh(
      new THREE.CylinderGeometry(0.15 * shoulderW, 0.16 * waistW, torsoH, 22),
      cloth,
      'OutfitShirt',
    );
    shirt.position.y = hipY + torsoH * 0.35;
    layer.add(shirt);
  }

  if (look.outfit === 'hoodie') {
    const hood = mesh(new THREE.SphereGeometry(0.19, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), cloth, 'OutfitHood');
    hood.scale.set(1.05, 0.88, 0.82);
    hood.position.set(0, neck.y, -0.07);
    layer.add(hood);
  }

  if (look.outfit === 'dress') {
    const top = mesh(new THREE.CylinderGeometry(0.145 * shoulderW, 0.155 * waistW, 0.28, 22), cloth, 'OutfitTop');
    top.position.y = hipY + 0.28;
    layer.add(top);
    const skirt = mesh(new THREE.CylinderGeometry(0.14 * waistW, 0.3, 0.36, 24), cloth, 'OutfitSkirt');
    skirt.position.y = hipY - 0.04;
    layer.add(skirt);
  }

  if (look.outfit === 'formal') {
    const pants = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.42, 16), cloth, 'OutfitPants');
    pants.position.y = hipY - 0.2;
    layer.add(pants);
    const tie = mesh(new THREE.BoxGeometry(0.032, 0.13, 0.018), mat('#FFC34D'), 'OutfitTie');
    tie.position.set(0, chest.y - 0.08, 0.16);
    layer.add(tie);
  }

  if (look.outfit === 'jacket') {
    const collar = mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 16), cloth, 'OutfitCollar');
    collar.rotation.x = Math.PI / 2.2;
    collar.position.y = neck.y;
    layer.add(collar);
  }
}

function addAccessory(
  layer: THREE.Group,
  look: AvatarLook,
  cloth: THREE.Material,
  hair: THREE.Material,
  head: THREE.Vector3,
  headSize: number,
  neck: THREE.Vector3,
) {
  if (look.accessory === 'none') return;
  const eyeRadius = headSize * 0.14;
  const gap = headSize * 0.22;
  const eyeY = head.y + headSize * 0.02;
  const eyeZ = head.z + headSize * 0.72;

  if (look.accessory === 'glasses' || look.accessory === 'sunglasses') {
    const frame = mat('#24222A', { roughness: 0.25, metalness: 0.45 });
    const lens =
      look.accessory === 'sunglasses'
        ? mat('#1A1A22', { transparent: true, opacity: 0.78 })
        : mat('#D7E4F2', { transparent: true, opacity: 0.28 });
    for (const side of [-1, 1] as const) {
      const ring = mesh(new THREE.TorusGeometry(eyeRadius * 1.35, headSize * 0.035, 8, 20), frame, 'AccessoryGlasses');
      ring.position.set(head.x + side * (gap * 0.55), eyeY, eyeZ);
      layer.add(ring);
      const glass = mesh(new THREE.CircleGeometry(eyeRadius * 1.2, 18), lens, 'AccessoryLens');
      glass.position.copy(ring.position);
      glass.position.z += 0.004;
      layer.add(glass);
    }
  }

  if (look.accessory === 'bow') {
    for (const side of [-1, 1] as const) {
      const wing = mesh(new THREE.SphereGeometry(headSize * 0.22, 12, 10), cloth, 'AccessoryAccent');
      wing.scale.set(1.35, 0.6, 0.38);
      wing.position.set(head.x + side * headSize * 0.22, head.y + headSize * 0.75, head.z - headSize * 0.1);
      layer.add(wing);
    }
  }

  if (look.accessory === 'hat') {
    const brim = mesh(
      new THREE.CylinderGeometry(headSize * 1.15, headSize * 1.15, headSize * 0.08, 28),
      cloth,
      'AccessoryAccent',
    );
    brim.position.set(head.x, head.y + headSize * 0.55, head.z);
    layer.add(brim);
    const crown = mesh(
      new THREE.CylinderGeometry(headSize * 0.7, headSize * 0.75, headSize * 0.55, 22),
      hair,
      'Hair',
    );
    crown.position.set(head.x, brim.position.y + headSize * 0.3, head.z);
    layer.add(crown);
  }

  if (look.accessory === 'necklace') {
    const chain = mesh(
      new THREE.TorusGeometry(headSize * 0.55, headSize * 0.05, 8, 24),
      mat('#FFC34D', { metalness: 0.7, roughness: 0.25 }),
      'AccessoryNecklace',
    );
    chain.rotation.x = Math.PI / 2.1;
    chain.position.set(neck.x, neck.y, neck.z);
    layer.add(chain);
  }
}
