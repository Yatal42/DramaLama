import fs from 'node:fs';
import path from 'node:path';
import { Blob } from 'node:buffer';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

class FileReaderPolyfill {
  result = null;
  onload = null;
  onloadend = null;
  onerror = null;
  readyState = 0;
  readAsArrayBuffer(blob) {
    this.readyState = 1;
    Promise.resolve(blob.arrayBuffer ? blob.arrayBuffer() : Promise.resolve(blob))
      .then((buffer) => {
        this.readyState = 2;
        this.result = buffer;
        const event = { target: this };
        this.onload?.(event);
        this.onloadend?.(event);
      })
      .catch((error) => {
        this.readyState = 2;
        this.onerror?.(error);
        this.onloadend?.({ target: this });
      });
  }
}

globalThis.Blob = Blob;
globalThis.FileReader = FileReaderPolyfill;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '../assets/avatar');
const outFile = path.join(outDir, 'body-primitive.glb');

const morphKeys = [
  'height',
  'shoulders',
  'waist',
  'hips',
  'muscle',
  'abs',
  'bodyFat',
  'neck',
  'head',
  'faceWidth',
  'jaw',
  'chin',
  'cheeks',
  'brow',
  'eyeSize',
  'eyeGap',
  'nose',
  'lips',
  'smile',
  'ears',
];

function skinMat(color = '#F3D0B8') {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.68,
    metalness: 0.02,
    emissive: color,
    emissiveIntensity: 0.03,
  });
}

function zeroMorph(count) {
  return new Float32Array(count * 3);
}

function setDelta(target, index, dx, dy, dz) {
  const i = index * 3;
  target[i] += dx;
  target[i + 1] += dy;
  target[i + 2] += dz;
}

function buildTorsoGeometry() {
  const geo = new THREE.CylinderGeometry(0.16, 0.18, 0.62, 28, 18, false);
  geo.translate(0, 0.95, 0);
  const pos = geo.attributes.position;
  const count = pos.count;
  const base = pos.array;

  for (let i = 0; i < count; i += 1) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = base[i * 3 + 2];
    const t = (y - 0.64) / 0.62;
    const chest = Math.exp(-Math.pow((t - 0.72) / 0.22, 2));
    const waist = Math.exp(-Math.pow((t - 0.28) / 0.18, 2));
    const hip = Math.exp(-Math.pow((t - 0.05) / 0.16, 2));
    const sx = 1 + chest * 0.22 - waist * 0.12 + hip * 0.1;
    const sz = 1 + chest * 0.12 - waist * 0.08 + hip * 0.08;
    base[i * 3] = x * sx;
    base[i * 3 + 2] = z * sz + chest * 0.02;
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const morph = {
    muscle: zeroMorph(count),
    abs: zeroMorph(count),
    bodyFat: zeroMorph(count),
    shoulders: zeroMorph(count),
    waist: zeroMorph(count),
    hips: zeroMorph(count),
  };

  for (let i = 0; i < count; i += 1) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = base[i * 3 + 2];
    const t = (y - 0.64) / 0.62;
    const front = Math.max(0, z);
    const side = Math.abs(x);

    setDelta(morph.muscle, i, x * 0.14, t > 0.55 ? 0.02 : 0, z * 0.1 + (t > 0.6 ? 0.04 : 0));
    if (t > 0.55 && side > 0.08) setDelta(morph.muscle, i, Math.sign(x) * 0.05, 0, 0.02);

    if (front > 0.02 && t > 0.12 && t < 0.62) {
      const col = x > 0.02 ? 1 : x < -0.02 ? -1 : 0;
      const row = Math.floor((t - 0.14) / 0.12);
      const localY = ((t - 0.14) % 0.12) / 0.12;
      const bump =
        Math.exp(-Math.pow((localY - 0.45) / 0.28, 2)) * Math.exp(-Math.pow((Math.abs(x) - 0.05) / 0.045, 2));
      const groove = Math.exp(-Math.pow(x / 0.025, 2)) * 0.012;
      const rowGap = Math.exp(-Math.pow((localY - 0.05) / 0.08, 2)) * 0.01;
      if (row >= 0 && row < 4) {
        setDelta(morph.abs, i, col * bump * 0.01, bump * 0.004, bump * 0.045 - groove - rowGap);
      }
    }

    const belly = Math.exp(-Math.pow((t - 0.3) / 0.25, 2));
    setDelta(morph.bodyFat, i, x * 0.12 * belly, -belly * 0.01, z * 0.16 * belly + belly * 0.05);

    if (t > 0.65) setDelta(morph.shoulders, i, Math.sign(x || 1) * 0.08 + x * 0.12, 0.02, z * 0.05);
    if (t > 0.18 && t < 0.45) setDelta(morph.waist, i, -x * 0.18, 0, -z * 0.12);
    if (t < 0.18) setDelta(morph.hips, i, x * 0.16, 0, z * 0.1);
  }

  geo.morphAttributes.position = [];
  const dictionary = {};
  let index = 0;
  for (const key of morphKeys) {
    if (!morph[key]) continue;
    dictionary[key] = index;
    geo.morphAttributes.position.push(new THREE.Float32BufferAttribute(morph[key], 3));
    index += 1;
  }
  return { geo, dictionary };
}

function buildHeadGeometry() {
  const geo = new THREE.SphereGeometry(0.23, 36, 28);
  geo.scale(0.95, 1.05, 0.95);
  geo.translate(0, 1.55, 0);
  const pos = geo.attributes.position;
  const count = pos.count;
  const base = pos.array;
  const morph = {
    head: zeroMorph(count),
    faceWidth: zeroMorph(count),
    jaw: zeroMorph(count),
    chin: zeroMorph(count),
    cheeks: zeroMorph(count),
    nose: zeroMorph(count),
    lips: zeroMorph(count),
    smile: zeroMorph(count),
    brow: zeroMorph(count),
    ears: zeroMorph(count),
  };

  for (let i = 0; i < count; i += 1) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = base[i * 3 + 2];
    const fy = y - 1.55;
    setDelta(morph.head, i, x * 0.08, fy * 0.1, z * 0.08);
    setDelta(morph.faceWidth, i, x * 0.16, 0, z * 0.04);
    if (fy < -0.05) setDelta(morph.jaw, i, x * 0.14, fy * 0.05, z * 0.06);
    if (fy < -0.12 && Math.abs(x) < 0.08) setDelta(morph.chin, i, 0, -0.05, 0.04);
    if (fy > -0.08 && fy < 0.05 && Math.abs(x) > 0.08) setDelta(morph.cheeks, i, Math.sign(x) * 0.04, 0, 0.03);
    if (Math.abs(x) < 0.05 && z > 0.12 && fy > -0.05 && fy < 0.08) {
      setDelta(morph.nose, i, 0, 0, 0.05 + Math.abs(fy) * 0.02);
    }
    if (Math.abs(x) < 0.07 && z > 0.12 && fy > -0.12 && fy < -0.04) {
      setDelta(morph.lips, i, 0, fy < -0.08 ? -0.015 : 0.01, 0.02);
    }
    if (Math.abs(x) > 0.04 && Math.abs(x) < 0.1 && z > 0.1 && fy > -0.12 && fy < -0.04) {
      setDelta(morph.smile, i, Math.sign(x) * 0.01, 0.02, 0.01);
    }
    if (Math.abs(x) > 0.03 && Math.abs(x) < 0.12 && z > 0.1 && fy > 0.05 && fy < 0.12) {
      setDelta(morph.brow, i, 0, 0.015, 0.01);
    }
    if (Math.abs(x) > 0.18 && Math.abs(z) < 0.08) setDelta(morph.ears, i, Math.sign(x) * 0.04, 0, 0);
  }

  geo.morphAttributes.position = [];
  const dictionary = {};
  let index = 0;
  for (const key of morphKeys) {
    if (!morph[key]) continue;
    dictionary[key] = index;
    geo.morphAttributes.position.push(new THREE.Float32BufferAttribute(morph[key], 3));
    index += 1;
  }
  return { geo, dictionary };
}

function createRoot() {
  const root = new THREE.Group();
  root.name = 'AvatarBody';
  const skin = skinMat();
  const shoe = new THREE.MeshStandardMaterial({ color: '#221E28', roughness: 0.75 });

  const torso = buildTorsoGeometry();
  const torsoMesh = new THREE.Mesh(torso.geo, skin.clone());
  torsoMesh.name = 'Body';
  torsoMesh.morphTargetDictionary = torso.dictionary;
  torsoMesh.morphTargetInfluences = Object.keys(torso.dictionary).map(() => 0);
  root.add(torsoMesh);

  const head = buildHeadGeometry();
  const headMesh = new THREE.Mesh(head.geo, skin.clone());
  headMesh.name = 'Head';
  headMesh.morphTargetDictionary = head.dictionary;
  headMesh.morphTargetInfluences = Object.keys(head.dictionary).map(() => 0);
  root.add(headMesh);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 16), skin.clone());
  neck.name = 'Neck';
  neck.position.set(0, 1.36, 0);
  root.add(neck);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), skin.clone());
  pelvis.name = 'Pelvis';
  pelvis.scale.set(1.15, 0.7, 0.78);
  pelvis.position.set(0, 0.62, 0);
  root.add(pelvis);

  for (const side of [-1, 1]) {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 6, 12), skin.clone());
    upper.name = side < 0 ? 'ArmL' : 'ArmR';
    upper.rotation.z = side * 0.28;
    upper.position.set(side * 0.24, 1.12, 0);
    root.add(upper);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.18, 6, 12), skin.clone());
    lower.name = side < 0 ? 'ForearmL' : 'ForearmR';
    lower.rotation.z = side * 0.12;
    lower.position.set(side * 0.3, 0.88, 0.02);
    root.add(lower);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), skin.clone());
    hand.name = side < 0 ? 'HandL' : 'HandR';
    hand.position.set(side * 0.32, 0.7, 0.02);
    root.add(hand);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 12), skin.clone());
    thigh.name = side < 0 ? 'ThighL' : 'ThighR';
    thigh.position.set(side * 0.09, 0.42, 0);
    root.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 6, 12), skin.clone());
    shin.name = side < 0 ? 'ShinL' : 'ShinR';
    shin.position.set(side * 0.09, 0.16, 0);
    root.add(shin);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), shoe.clone());
    foot.name = side < 0 ? 'FootL' : 'FootR';
    foot.scale.set(1, 0.55, 1.35);
    foot.position.set(side * 0.09, 0.04, 0.03);
    root.add(foot);
  }

  const headSocket = new THREE.Object3D();
  headSocket.name = 'HeadSocket';
  headSocket.position.set(0, 1.55, 0);
  root.add(headSocket);

  const chestSocket = new THREE.Object3D();
  chestSocket.name = 'ChestSocket';
  chestSocket.position.set(0, 1.08, 0);
  root.add(chestSocket);

  const neckSocket = new THREE.Object3D();
  neckSocket.name = 'NeckSocket';
  neckSocket.position.set(0, 1.36, 0);
  root.add(neckSocket);

  return root;
}

fs.mkdirSync(outDir, { recursive: true });
const root = createRoot();
const exporter = new GLTFExporter();

const result = await exporter.parseAsync(root, {
  binary: true,
  onlyVisible: false,
});

fs.writeFileSync(outFile, Buffer.from(result));
console.log(`wrote ${pathToFileURL(outFile).href} (${fs.statSync(outFile).size} bytes)`);
