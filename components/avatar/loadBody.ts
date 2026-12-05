import { Asset } from 'expo-asset';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { preloadFacePresets } from '@/components/avatar/loadFace';
import { preloadQuaterniusHair } from '@/components/avatar/loadHair';
import { createMorphBodyRoot } from '@/components/avatar/morphBody';
import type { AvatarGender } from '@/lib/avatar';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const maleModule = require('../../assets/avatar/body-male.glb');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const femaleModule = require('../../assets/avatar/body-female.glb');

function ensureMorphNames(mesh: THREE.Mesh) {
  const extras = (mesh.geometry as THREE.BufferGeometry & { userData?: { targetNames?: string[] } }).userData;
  const names = extras?.targetNames ?? (mesh.userData as { targetNames?: string[] }).targetNames;
  if (!names || !mesh.morphTargetInfluences) return;
  if (!mesh.morphTargetDictionary) mesh.morphTargetDictionary = {};
  names.forEach((name, index) => {
    if (mesh.morphTargetDictionary && mesh.morphTargetDictionary[name] == null) {
      mesh.morphTargetDictionary[name] = index;
    }
  });
}

function prepareRoot(root: THREE.Object3D) {
  root.name = 'AvatarBody';
  const morphMeshes: THREE.Mesh[] = [];
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    if ((!mesh.name || /^mesh_\d+$/i.test(mesh.name)) && mesh.parent?.name) {
      mesh.name = mesh.parent.name;
    }
    ensureMorphNames(mesh);
    if (mesh.morphTargetInfluences && mesh.morphTargetDictionary) morphMeshes.push(mesh);
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    materials.forEach((material) => {
      if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial) {
        material.side = THREE.FrontSide;
        material.depthWrite = true;
        if (material.map) {
          material.map.colorSpace = THREE.SRGBColorSpace;
        }
      }
    });
    if (mesh.name === 'Wolf3D_Head') {
      const skin = materials.find(
        (material) =>
          material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial,
      ) as THREE.MeshStandardMaterial | undefined;
      if (skin?.map) {
        mesh.userData.originalSkinMap = skin.map;
        mesh.userData.originalSkinMat = skin;
      }
    }
  });
  root.userData.morphMeshes = morphMeshes;
  root.userData.human = Boolean(root.getObjectByName('Wolf3D_Head') || root.getObjectByName('Wolf3D_Body'));
  const glasses = root.getObjectByName('Wolf3D_Glasses');
  if (glasses) glasses.visible = false;
  return root;
}

function centerOnGround(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0.01) {
    root.position.y -= box.min.y;
  }
  return root;
}

async function loadGlbModule(moduleId: number): Promise<THREE.Group> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  if (!uri) throw new Error('missing avatar body uri');
  const response = await fetch(uri);
  const buffer = await response.arrayBuffer();
  return new Promise<THREE.Group>((resolve, reject) => {
    new GLTFLoader().parse(
      buffer,
      '',
      (result) => {
        const root = result.scene as THREE.Group;
        resolve(centerOnGround(prepareRoot(root)) as THREE.Group);
      },
      reject,
    );
  });
}

export async function loadHumanBody(gender: AvatarGender = 'male'): Promise<THREE.Group> {
  const moduleId = gender === 'female' ? femaleModule : maleModule;
  try {
    const [root] = await Promise.all([loadGlbModule(moduleId), preloadQuaterniusHair(), preloadFacePresets()]);
    root.userData.gender = gender;
    return root;
  } catch {
    await Promise.all([preloadQuaterniusHair().catch(() => undefined), preloadFacePresets()]);
    const fallback = prepareRoot(createMorphBodyRoot()) as THREE.Group;
    fallback.userData.gender = gender;
    return fallback;
  }
}

export async function loadMaleBody(): Promise<THREE.Group> {
  return loadHumanBody('male');
}

export function buildFallbackBody() {
  return prepareRoot(createMorphBodyRoot()) as THREE.Group;
}
