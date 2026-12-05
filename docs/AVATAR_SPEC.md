# Avatar System Spec — Single-Base Architecture

5 בדצמ׳ 2026 · @Tal

## Decision and why

We replace the current avatar (a head downloaded from the internet attached to a separate body) with a single-base character system, the same approach The Sims and most character creators use. Every head, body shape, hair and outfit is derived from one base mesh and one skeleton.

The current approach fails by design, not because of a single bug:

- The downloaded head and our body have different topology, scale, skeleton and rest pose, so the neck never joins cleanly (jagged polygons under the chin, black void inside the collar).
- Every face-shape option deforms a mesh that was never built for it, so each new option creates a new seam bug.
- Each fix is a local patch; the next asset breaks it again.

Rule for the team and for AI coding agents: do not patch the old head pipeline further. All new avatar work follows this spec.

## Core principle: one base, everything derived

There is exactly one base character. Nothing is attached to it unless it was built on it.

1. One base mesh — head, neck and body are one continuous mesh. There is no seam at the neck, ever.
2. One skeleton — every item (hair, clothes, accessories) is skinned to the same bones with the same rest pose.
3. Customization = deformation, not replacement — face shape, nose, body type are morph targets (shape keys) on the base mesh, controlled by sliders or presets.
4. Items follow the body — every clothing item carries the same body morph targets as the base, so it reshapes with the body.
5. Every file passes a contract — an automated validator rejects any asset that does not match the base. Proportions are protected by the pipeline, not by manual fixing.

## Base character spec

The base is defined once and versioned (base_v1). Changing any value below means a new base version and re-validating every item.

| Property | Value |
| --- | --- |
| File format | glTF 2.0 binary (.glb); VRM 1.0 optional (see Open decisions) |
| Units | 1 unit = 1 meter |
| Axes | +Y up, +Z forward (glTF convention) |
| Origin | On the floor, centered between the feet |
| Default height | 1.70 m (height changes by uniform root scale only) |
| Rest pose | A-pose, arms ~45° down; all transforms applied |
| Skeleton | Humanoid; bone names from the VRM humanoid list (hips, spine, chest, upperChest, neck, head, leftUpperArm…); fixed list stored in base.manifest.json |
| Skin weights | Max 4 influences per vertex, normalized |
| Meshes | Body (head + neck + torso + limbs, one continuous mesh), Eyes, Mouth (teeth, tongue), Lashes |
| Body regions | Body split into region submeshes along clothing lines (torso, upper arms, forearms, hands, legs, feet) — never split at the neck |
| Triangle budget | Body ≤ 15k, hair ≤ 8k, outfit item ≤ 10k, full avatar ≤ 40k |
| Textures | Max 2048 px, compressed (KTX2 or WebP); PBR metallic-roughness |
| Facial expressions | ARKit-compatible blendshape names (for future lip-sync and emotion) |

## Customization model

The avatar is fully described by a small JSON state: morph values plus equipped items. The UI only edits this state; the renderer only reads it.

### Shape (morph targets on Body, value 0–1)

| UI option | Morph target(s) | Notes |
| --- | --- | --- |
| Face shape: Oval | none (base) | Base mesh is oval |
| Face shape: Round / Square / Heart | face_round, face_square, face_heart | Presets = one morph at 1.0; sliders can blend |
| Nose | nose_width, nose_length, nose_bridge, nose_tip | Presets map to combinations |
| Body type | body_weight, body_muscle, body_shoulders | Must exist on every clothing item too |
| Height | root uniform scale 0.9–1.1 | Never per-bone scaling |

Morph rule: face morphs may not move any vertex below the jawline region marked neck_lock in the base. This keeps the neck and collar area stable for every face.

Brows, eyes, skin, makeup — texture or material swaps (decal layers on the head UV), not new meshes.

### Slots (separate GLB items on the shared skeleton)

| Slot | Examples | Hides body regions |
| --- | --- | --- |
| hair | short_01, bob_02 | none |
| top | sweater_01 | torso, upper arms (per item) |
| bottom | jeans_01 | legs |
| shoes | sneakers_01 | feet |
| acc_head | cap_01 | none (may compress hair via hair_cap morph) |
| acc_face | glasses_01 | none |

### Avatar state (saved per user)

```json
{
  "baseVersion": "base_v1",
  "morphs": { "face_round": 1.0, "nose_width": 0.3, "body_weight": 0.2 },
  "height": 1.0,
  "materials": { "skin": "skin_04", "eyes": "eyes_blue", "brows": "brows_straight" },
  "slots": { "hair": "hair_short_01", "top": "top_sweater_01" }
}
```

### Item manifest (next to each GLB)

```json
{
  "id": "top_sweater_01",
  "slot": "top",
  "baseVersion": "base_v1",
  "hidesRegions": ["torso", "upper_arms"],
  "requiredMorphs": ["body_weight", "body_muscle", "body_shoulders"],
  "unlock": { "type": "default" },
  "rarity": "common",
  "tags": ["casual"]
}
```

unlock, rarity and tags are the hooks for gamification (unlock by episode watched, streak, purchase, event) without touching the 3D pipeline.

## Asset contract

An asset enters the app only if it passes every rule below. Assets downloaded from the internet must be re-fitted to the base in Blender first; they are never loaded as-is.

Every item GLB must:

1. Declare baseVersion matching the current base.
2. Contain a skeleton whose bone names are identical to base.manifest.json (no extra or missing deforming bones).
3. Have inverse bind matrices equal to the base within 0.001 tolerance (same rest pose).
4. Have all object transforms applied (identity root, scale 1).
5. Fit inside the base bounding box plus 10 cm on each side.
6. Include every morph target listed in its requiredMorphs, with exactly the same names as the base.
7. Use max 4 bone influences per vertex, weights summing to 1.
8. Stay within the triangle budget for its slot.
9. Use textures ≤ 2048 px, in KTX2 or WebP.
10. Have a valid item manifest JSON next to it.

The base itself must additionally:

- Keep head, neck and torso as one continuous mesh.
- Mark the neck_lock vertex group and contain no face morph that moves it.
- Never change silently: any edit bumps baseVersion.

## Validation pipeline

The contract is enforced by code, so a bad file fails in seconds instead of showing up as a visual bug days later.

1. Script — scripts/validate-avatar-asset.ts, built on glTF Transform (@gltf-transform/core) plus the Khronos glTF Validator. It checks every rule in the asset contract and prints a pass/fail report per file.
2. Command — npm run avatar:validate checks all assets; npm run avatar:validate -- path/to/file.glb checks one.
3. Pre-commit hook and CI — commits or PRs that add a failing asset are blocked.
4. Avatar Lab page — a dev-only route (/dev/avatar-lab) that renders every item on the base at morph extremes (all face shapes, min/max body type), side by side, with wireframe and “hide clothes” toggles. Visual QA happens here, not in the production customizer.
5. Import step — npm run avatar:import -- file.glb validates, compresses textures, writes the manifest stub and copies the file into the right folder.

## Folder structure and naming

File names are lowercase snake_case: <slot>_<name>_<nn>.glb, with a matching .json manifest.

```
assets/avatar/
  base/
    base_v1.glb
    base.manifest.json        # bone list, morph list, regions, neck_lock, budgets
  items/
    hair/   hair_short_01.glb   hair_short_01.json
    top/    top_sweater_01.glb  top_sweater_01.json
    bottom/ shoes/ acc_head/ acc_face/
  materials/
    skin/ eyes/ brows/          # texture swaps
  source/                       # .blend files, never loaded by the app
scripts/
  validate-avatar-asset.ts
  import-avatar-asset.ts
docs/
  AVATAR_SPEC.md                # this document, for AI agents and the team
```

## Runtime architecture

The renderer is a pure function of the avatar state: same JSON in, same avatar out.

1. Load base once — load base_v1.glb, keep its skeleton as the single source of truth.
2. Equip item — load the item GLB, take its skinned meshes and bind them to the base skeleton (skinnedMesh.bind(baseSkeleton, bindMatrix)); discard the item's own bones.
3. Apply morphs — for each morph in state, set the influence on Body and on every equipped mesh that has a morph with the same name.
4. Hide regions — hide the body region submeshes listed in the equipped items' hidesRegions (prevents skin poking through clothes).
5. Apply materials — swap skin, eye and brow textures from state.
6. Animate — one shared animation set on the base skeleton (idle, wave, talk); items follow automatically.
7. Persist — save only the state JSON (Undo/Reset = state history); never save meshes per user.

Code boundaries: AvatarState (types + defaults), avatarStore (state, undo history, save), AvatarRenderer (three.js on expo-gl, not React Three Fiber, reads state), itemCatalog (loads manifests, unlock logic). UI components never touch meshes directly.

## Migration plan

The migration runs behind a feature flag (AVATAR_V2), so the current customizer keeps working until v2 is ready.

1. Freeze — stop fixing the old head pipeline; record which files implement it.
2. Audit — the coding agent maps the current avatar code and lists what can be reused (UI tabs, store, save logic) versus replaced (model loading, head attachment, face logic).
3. Contract and validator first — add docs/AVATAR_SPEC.md, base.manifest.json and the validator script, before any new 3D asset is added.
4. Placeholder base — use a temporary base that already meets the contract (e.g. a VRoid Studio export) to build and test the runtime while the final base is made.
5. Runtime v2 — implement AvatarState, avatarStore, AvatarRenderer, itemCatalog per the runtime architecture; wire the existing Body / Face / Hair / Clothes tabs to the new state.
6. Avatar Lab — build the dev page for visual QA.
7. Final base — replace the placeholder with the commissioned base and the first item set; all must pass the validator.
8. Switch — turn on AVATAR_V2, migrate saved looks (map old options to new state), delete the old pipeline.
9. Gamification — add unlock rules and rarity to the catalog.

## Cursor migration prompt

Save this document as docs/AVATAR_SPEC.md in the repo first, then paste the prompt below into a new Cursor Agent chat. Run it one phase at a time.

You are a senior real-time 3D engineer and technical artist (three.js / React Three Fiber, glTF, skinning, morph targets, character customization systems like The Sims).

We are replacing our avatar system. Read docs/AVATAR_SPEC.md fully before doing anything. It is the source of truth. If existing code or my requests conflict with it, stop and tell me.

Hard rules:
- Do NOT patch the old head/neck pipeline. It is being replaced.
- Never load an asset that has not passed scripts/validate-avatar-asset.ts.
- Work only on the current phase. Do not start the next phase until I approve.
- New code goes behind the AVATAR_V2 feature flag. The old customizer must keep working.
- Small, reviewable changes. No unrelated refactors.

Current phase: PHASE 2 — AUDIT (no code changes).
Deliver:
1. A map of the current avatar code: files, what each does, how model loading, face options, hair, clothes, save/undo connect.
2. For each part: reuse / adapt / replace, with one-line reasons based on the spec.
3. Risks and anything in the codebase that conflicts with the spec.
4. A concrete task list for PHASE 3 (contract + validator) with the files you will create.

End with questions you need me to answer. Do not write code yet.

For later phases, change the “Current phase” block to the next step of the migration plan and keep the rest of the prompt the same.

## Open decisions

- [ ] Art style — stylized (Sims-like), anime (fits VRoid/VRM out of the box) or semi-realistic. Drives who builds the base.
- [ ] Format — plain GLB with our manifest, or VRM 1.0 (open glTF-based avatar standard with humanoid rig and blendshapes; loads in three.js via @pixiv/three-vrm).
- [ ] Who builds the base — freelance 3D artist (budget and timeline to quote) or an open base (e.g. MakeHuman/MPFB) re-styled in-house. Check the license of any base asset before use.
- [ ] Buy vs build — hosted avatar platforms exist (Avaturn, Avatar SDK MetaPerson) but add vendor risk; Ready Player Me shut down its public platform on 31 Jan 2026 after Netflix acquired it (TechCrunch). Current recommendation: build.
- [ ] Performance target — lowest supported phone and target FPS for the customizer.
- [ ] Companion vs series characters — should the companion share the base with characters in the micro-drama series, or stay separate?
- [ ] One base or two — one base with sex/body morphs vs. base_v1_f + base_v1_m sharing one skeleton.
- [ ] Legacy asset licenses — confirm rights for the Ready Player Me bodies, MakeHuman head, and Quaternius hair before any reuse.
