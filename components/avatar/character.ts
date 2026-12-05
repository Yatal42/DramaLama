import * as THREE from 'three';

import { applyMaterials, applyMorphs, catalogKey, isHumanAvatar } from '@/components/avatar/applyLook';
import { attachCatalog, attachHumanGear } from '@/components/avatar/catalog';
import { seatQuaterniusHair } from '@/components/avatar/loadHair';
import { buildFallbackBody } from '@/components/avatar/loadBody';
import type { AvatarLook } from '@/lib/avatar';

export function buildCharacter(look: AvatarLook) {
  const root = buildFallbackBody();
  root.userData.baseScale = isHumanAvatar(root) ? 0.72 : 0.78;
  applyMorphs(root, look);
  applyMaterials(root, look);
  if (isHumanAvatar(root)) {
    attachHumanGear(root, look, () => {
      root.userData.catalogKey = '';
      syncCharacter(root, look);
    });
  } else {
    attachCatalog(root, look);
  }
  applyMaterials(root, look);
  seatQuaterniusHair(root);
  root.userData.catalogKey = catalogKey(look);
  return root;
}

export function syncCharacter(root: THREE.Object3D, look: AvatarLook) {
  applyMorphs(root, look);
  const nextKey = catalogKey(look);
  if (root.userData.catalogKey !== nextKey) {
    root.userData.catalogKey = nextKey;
    if (isHumanAvatar(root)) {
      attachHumanGear(root, look, () => {
        root.userData.catalogKey = '';
        syncCharacter(root, look);
      });
    } else {
      attachCatalog(root, look);
    }
  }
  applyMaterials(root, look);
  seatQuaterniusHair(root);
}
