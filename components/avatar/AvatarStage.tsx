import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef } from 'react';
import { PixelRatio, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import * as THREE from 'three';

import { syncCharacter } from '@/components/avatar/character';
import { seatQuaterniusHair } from '@/components/avatar/loadHair';
import { loadHumanBody } from '@/components/avatar/loadBody';
import { applyMaterials, applyMorphs, catalogKey, isHumanAvatar } from '@/components/avatar/applyLook';
import type { AvatarGender, AvatarLook } from '@/lib/avatar';

export type AvatarFocus = 'body' | 'face';

type StageApi = {
  look: AvatarLook;
  yaw: number;
  dirty: boolean;
  catalogDirty: boolean;
  bodyDirty: boolean;
  talking: boolean;
  focus: AvatarFocus;
};

function disposeObject(object: THREE.Object3D) {
  const materials = new Set<THREE.Material>();
  object.traverse((node) => {
    const item = node as THREE.Mesh;
    item.geometry?.dispose();
    if (Array.isArray(item.material)) item.material.forEach((material) => materials.add(material));
    else if (item.material) materials.add(item.material);
  });
  materials.forEach((material) => material.dispose());
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function AvatarStage({
  look,
  talking = false,
  interactive = true,
  focus = 'body',
  onTapRegion,
  style,
}: {
  look: AvatarLook;
  talking?: boolean;
  interactive?: boolean;
  focus?: AvatarFocus;
  onTapRegion?: (region: AvatarFocus) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const api = useRef<StageApi>({
    look,
    yaw: 0.15,
    dirty: true,
    catalogDirty: true,
    bodyDirty: false,
    talking,
    focus,
  });
  const alive = useRef(true);
  const lastX = useRef<number | null>(null);
  const grantX = useRef(0);
  const dragged = useRef(false);
  const boxHeight = useRef(1);
  const lastCatalog = useRef('');
  const fitCamera = useRef<(width: number, height: number) => void>(() => {});

  useEffect(() => {
    const prev = api.current.look;
    api.current.look = look;
    api.current.dirty = true;
    if (prev.gender !== look.gender) api.current.bodyDirty = true;
    if (catalogKey(prev) !== catalogKey(look)) api.current.catalogDirty = true;
  }, [look]);

  useEffect(() => {
    api.current.talking = talking;
  }, [talking]);

  useEffect(() => {
    api.current.focus = focus;
  }, [focus]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  function onContextCreate(gl: ExpoWebGLRenderingContext) {
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const canvas = {
      width,
      height,
      style: {},
      clientWidth: width,
      clientHeight: height,
      addEventListener: () => {},
      removeEventListener: () => {},
      getContext: () => gl,
    } as unknown as HTMLCanvasElement;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: true,
      alpha: false,
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor('#1C1C25', 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, width / Math.max(height, 1), 0.08, 40);
    camera.position.set(0, 0.9, 2.4);
    camera.lookAt(0, 0.9, 0);

    fitCamera.current = (nextWidth, nextHeight) => {
      camera.aspect = nextWidth / Math.max(nextHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
      if (ready) captureFraming(character);
    };

    scene.add(new THREE.AmbientLight('#FFF4EC', 0.62));
    const key = new THREE.DirectionalLight('#FFFFFF', 1.7);
    key.position.set(2.2, 3.8, 2.8);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#FFD6C8', 0.7);
    fill.position.set(-2.4, 1.8, -1.2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight('#B8C8FF', 0.4);
    rim.position.set(0.2, 1.2, -2.8);
    scene.add(rim);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 40),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    let character = new THREE.Group();
    scene.add(character);
    let ready = false;
    let loading = false;
    let baseY = 0;
    let loadedGender: AvatarGender | null = null;

    const bodyCam = {
      position: new THREE.Vector3(0.1, 0.95, 3.4),
      target: new THREE.Vector3(0, 0.85, 0),
    };
    const faceCam = {
      position: new THREE.Vector3(0.05, 1.45, 1.15),
      target: new THREE.Vector3(0, 1.42, 0),
    };
    const camPos = bodyCam.position.clone();
    const camTarget = bodyCam.target.clone();
    const lookScratch = new THREE.Vector3();

    function portraitBounds(root: THREE.Object3D) {
      const box = new THREE.Box3();
      const part = new THREE.Box3();
      let found = false;
      for (const name of ['FaceHead', 'Wolf3D_Head', 'Wolf3D_Hair', 'QuaterniusHair']) {
        const node = root.getObjectByName(name);
        if (!node || !node.visible) continue;
        part.makeEmpty();
        part.setFromObject(node);
        if (part.isEmpty()) continue;
        if (!found) box.copy(part);
        else box.union(part);
        found = true;
      }
      return found ? box : null;
    }

    function captureFraming(target: THREE.Object3D) {
      target.updateMatrixWorld(true);
      const headBone = target.getObjectByName('Head') || target.getObjectByName('HeadSocket');
      const hips = target.getObjectByName('Hips');
      const headPos = new THREE.Vector3();
      const hipsPos = new THREE.Vector3();
      if (headBone) headBone.getWorldPosition(headPos);
      else headPos.set(0, 1.35, 0);
      if (hips) hips.getWorldPosition(hipsPos);
      else hipsPos.set(0, headPos.y * 0.55, 0);

      const crown = headPos.y + Math.max(0.12, (headPos.y - hipsPos.y) * 0.22);
      const feet = Math.max(0, hipsPos.y - (crown - hipsPos.y) * 1.05);
      const span = Math.max(crown - feet, 0.8);
      const midY = feet + span * 0.48;
      const halfFov = (camera.fov * Math.PI) / 360;
      const tanHalf = Math.max(Math.tan(halfFov), 0.05);
      const dist = (span * 0.64) / tanHalf;
      bodyCam.position.set(0.04, midY + span * 0.03, dist);
      bodyCam.target.set(0, midY + span * 0.04, 0);

      const portrait = portraitBounds(target);
      const presetFace = target.getObjectByName('FaceHead');
      if (presetFace?.visible) {
        faceCam.target.set(headPos.x, headPos.y + 0.04, 0);
        faceCam.position.set(headPos.x, headPos.y + 0.04, 0.7);
      }
      const headMesh = presetFace?.visible ? null : target.getObjectByName('Wolf3D_Head');
      let skullHeight = 0.22;
      if (portrait && headMesh) {
        const skull = new THREE.Box3().setFromObject(headMesh);
        if (!skull.isEmpty()) {
          skullHeight = Math.max(skull.max.y - skull.min.y, 0.16);
          const above = portrait.max.y - skull.max.y;
          const below = skull.min.y - portrait.min.y;
          const floating = above > skullHeight * 0.9 && above > below + skullHeight * 0.35;
          const preset = headMesh.name === 'FaceHead';
          if (preset || floating || portrait.min.y > portrait.max.y) {
            portrait.copy(skull);
            portrait.max.y += skullHeight * (preset ? 0.16 : 0.42);
            portrait.min.y -= skullHeight * (preset ? 0.06 : 0.08);
          }
        }
      }
      if (presetFace?.visible) {
        shadow.position.y = feet;
        shadow.scale.setScalar(Math.max(0.65, span * 0.28));
        return;
      }
      if (portrait) {
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        portrait.getSize(size);
        portrait.getCenter(center);
        const shortHair = api.current.look.hair === 'undercut';
        const pad = shortHair ? 1.22 : 1.28;
        const aspect = Math.max(camera.aspect, 0.01);
        const distY = (size.y * pad * 0.5) / tanHalf;
        const distX = (size.x * pad * 0.5) / Math.max(tanHalf * aspect, 0.05);
        const faceDist = Math.max(distY, distX, headMesh?.name === 'FaceHead' ? 0.34 : shortHair ? 0.54 : 0.62);
        faceCam.target.set(center.x, center.y, 0);
        faceCam.position.set(center.x + 0.012, center.y, faceDist);
      } else {
        const faceY = headPos.y + (crown - headPos.y) * 0.45;
        const faceDist = Math.max(span * 0.62, 0.7);
        faceCam.target.set(headPos.x, faceY, 0);
        faceCam.position.set(headPos.x + 0.015, faceY, faceDist);
      }
      shadow.position.y = feet;
      shadow.scale.setScalar(Math.max(0.65, span * 0.28));
    }

    function mountBody(body: THREE.Group, gender: AvatarGender) {
      disposeObject(character);
      scene.remove(character);
      character = body;
      character.userData.baseScale = isHumanAvatar(character) ? 0.72 : 0.78;
      character.userData.catalogKey = '';
      character.userData.gender = gender;
      syncCharacter(character, api.current.look);
      lastCatalog.current = catalogKey(api.current.look);
      scene.add(character);
      character.updateMatrixWorld(true);
      baseY = character.position.y;
      captureFraming(character);
      const start = api.current.focus === 'face' ? faceCam : bodyCam;
      camPos.copy(start.position);
      camTarget.copy(start.target);
      camera.position.copy(camPos);
      camera.lookAt(camTarget);
      loadedGender = gender;
      ready = true;
      loading = false;
      api.current.dirty = false;
      api.current.catalogDirty = false;
      api.current.bodyDirty = false;
    }

    function requestBody(gender: AvatarGender) {
      if (loading && loadedGender === gender) return;
      loading = true;
      ready = false;
      loadHumanBody(gender)
        .then((body) => {
          if (!alive.current) {
            disposeObject(body);
            return;
          }
          if (api.current.look.gender !== gender) {
            disposeObject(body);
            loading = false;
            requestBody(api.current.look.gender);
            return;
          }
          mountBody(body, gender);
        })
        .catch(() => {
          loading = false;
          ready = true;
        });
    }

    requestBody(api.current.look.gender);

    const started = performance.now();
    let framedHair = '';

    const loop = () => {
      if (!alive.current) {
        disposeObject(character);
        disposeObject(shadow);
        renderer.dispose();
        return;
      }
      requestAnimationFrame(loop);

      if (api.current.bodyDirty || (loadedGender && api.current.look.gender !== loadedGender)) {
        api.current.bodyDirty = false;
        requestBody(api.current.look.gender);
      }

      if (ready && api.current.dirty) {
        try {
          if (api.current.catalogDirty || isHumanAvatar(character)) {
            if (isHumanAvatar(character) && api.current.catalogDirty) character.userData.catalogKey = '';
            syncCharacter(character, api.current.look);
            lastCatalog.current = catalogKey(api.current.look);
            api.current.catalogDirty = false;
          } else {
            applyMorphs(character, api.current.look);
            applyMaterials(character, api.current.look);
          }
        } catch {
          /* keep rendering previous frame */
        }
        api.current.dirty = false;
        captureFraming(character);
      }
      if (ready) {
        const pending = character.userData.pendingHair;
        const hair = character.getObjectByName('QuaterniusHair') || character.getObjectByName('Wolf3D_Hair');
        const token = pending ? `pending:${String(pending)}` : hair ? `${hair.name}:${hair.visible}` : 'none';
        if (token !== framedHair) {
          captureFraming(character);
          framedHair = token;
        }
      }
      const goal = api.current.focus === 'face' ? faceCam : bodyCam;
      camPos.x = lerp(camPos.x, goal.position.x, 0.08);
      camPos.y = lerp(camPos.y, goal.position.y, 0.08);
      camPos.z = lerp(camPos.z, goal.position.z, 0.08);
      camTarget.x = lerp(camTarget.x, goal.target.x, 0.08);
      camTarget.y = lerp(camTarget.y, goal.target.y, 0.08);
      camTarget.z = lerp(camTarget.z, goal.target.z, 0.08);
      camera.position.copy(camPos);
      lookScratch.copy(camTarget);
      camera.lookAt(lookScratch);

      const t = (performance.now() - started) / 1000;
      const talkingNow = api.current.talking;
      character.rotation.y = api.current.yaw;
      character.position.y = baseY + Math.sin(t * (talkingNow ? 6 : 1.7)) * (talkingNow ? 0.03 : 0.015);
      if (ready) seatQuaterniusHair(character);
      renderer.render(scene, camera);
      gl.endFrameEXP();
    };
    loop();
  }

  return (
    <View style={[styles.stage, style]}>
      <GLView
        style={styles.gl}
        onContextCreate={onContextCreate}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          const ratio = PixelRatio.get();
          fitCamera.current(Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio)));
        }}
      />
      {interactive ? (
        <View
          accessibilityRole="button"
          accessibilityLabel="Turn"
          style={styles.touch}
          onLayout={(event) => {
            boxHeight.current = event.nativeEvent.layout.height;
          }}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(event) => {
            grantX.current = event.nativeEvent.pageX;
            dragged.current = false;
            lastX.current = event.nativeEvent.pageX;
          }}
          onResponderMove={(event) => {
            const x = event.nativeEvent.pageX;
            if (Math.abs(x - grantX.current) > 8) dragged.current = true;
            if (lastX.current != null) api.current.yaw += (x - lastX.current) * 0.012;
            lastX.current = x;
          }}
          onResponderRelease={(event) => {
            lastX.current = null;
            if (dragged.current || !onTapRegion) return;
            const ratio = event.nativeEvent.locationY / Math.max(boxHeight.current, 1);
            onTapRegion(ratio < 0.42 ? 'face' : 'body');
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    backgroundColor: '#1C1C25',
    borderRadius: 20,
    overflow: 'hidden',
  },
  gl: {
    flex: 1,
  },
  touch: {
    ...StyleSheet.absoluteFill,
  },
});
