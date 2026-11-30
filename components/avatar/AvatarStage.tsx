import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import * as THREE from 'three';

import { syncCharacter } from '@/components/avatar/character';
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
    const camera = new THREE.PerspectiveCamera(26, width / Math.max(height, 1), 0.1, 40);
    camera.position.set(0.1, 0.95, 3.4);
    camera.lookAt(0, 0.85, 0);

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

    function captureFraming(target: THREE.Object3D) {
      target.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(target);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      if (size.y < 0.01) return;

      const padding = 1.18;
      const fitHeight = size.y * padding;
      const fitWidth = size.x * padding;
      const dist = Math.max(
        fitHeight / (2 * Math.tan((camera.fov * Math.PI) / 360)),
        fitWidth / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect),
        2.2,
      );
      bodyCam.position.set(center.x + 0.08, center.y + size.y * 0.02, center.z + dist);
      bodyCam.target.set(center.x, center.y + size.y * 0.04, center.z);

      const head =
        target.getObjectByName('Wolf3D_Head') ||
        target.getObjectByName('Head') ||
        target.getObjectByName('HeadSocket');
      const headBox = new THREE.Box3();
      if (head) headBox.setFromObject(head);
      const headSize = new THREE.Vector3();
      const headCenter = new THREE.Vector3();
      if (head && !headBox.isEmpty()) {
        headBox.getSize(headSize);
        headBox.getCenter(headCenter);
        headCenter.y = headBox.min.y + headSize.y * 0.62;
      } else {
        headSize.set(size.x * 0.34, size.y * 0.22, size.z * 0.3);
        headCenter.set(center.x, box.max.y - headSize.y * 0.38, center.z);
      }
      const faceDist = Math.max(headSize.y * 2.85, headSize.x * 2.45, 0.9);
      faceCam.target.copy(headCenter);
      faceCam.position.set(headCenter.x + 0.02, headCenter.y + headSize.y * 0.02, headCenter.z + faceDist);
      shadow.scale.setScalar(Math.max(0.7, size.x * 0.55));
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
      renderer.render(scene, camera);
      gl.endFrameEXP();
    };
    loop();
  }

  return (
    <View style={[styles.stage, style]}>
      <GLView style={styles.gl} onContextCreate={onContextCreate} />
      {interactive ? (
        <View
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
