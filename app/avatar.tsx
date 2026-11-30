import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AvatarStage, type AvatarFocus } from '@/components/avatar/AvatarStage';
import { Icon, type IconName } from '@/components/Icon';
import { colors } from '@/constants/theme';
import { useAvatar } from '@/context/Avatar';
import { useInventory } from '@/context/Inventory';
import { useWallet } from '@/context/Wallet';
import { equippedLabel } from '@/lib/skins';
import {
  accessoryLabels,
  type Accessory,
  type AvatarGender,
  type AvatarLook,
  facePresets,
  browStyleLabels,
  browStyles,
  type BrowStyle,
  clothColors,
  eyeColors,
  eyeStyleLabels,
  eyeStyles,
  type EyeStyle,
  faceTypeLabels,
  faceTypes,
  type FaceType,
  genderFaceDefaults,
  genderLabels,
  genders,
  hairColors,
  hairLabels,
  type HairStyle,
  lipColors,
  type LookPart,
  type MorphKey,
  noseStyleLabels,
  noseStyles,
  type NoseStyle,
  outfitLabels,
  outfits,
  skinColors,
  visibleHairStyles,
} from '@/lib/avatar';

const tabs: LookPart[] = ['body', 'face', 'skin', 'hair', 'outfit'];
const humanAccessories: Accessory[] = ['none', 'glasses', 'sunglasses'];

const tabMeta: Record<LookPart, { label: string; icon: IconName }> = {
  body: { label: 'Body', icon: 'preferences' },
  face: { label: 'Face', icon: 'profile' },
  eyes: { label: 'Eyes', icon: 'eye' },
  skin: { label: 'Skin', icon: 'sparkles' },
  hair: { label: 'Hair', icon: 'flame' },
  outfit: { label: 'Clothes', icon: 'store' },
  extra: { label: 'Extras', icon: 'gift' },
};

type StyleGroup = 'face' | 'brow' | 'nose' | 'eye';

const bodySliders: { key: MorphKey; label: string; low: string; high: string }[] = [
  { key: 'height', label: 'Height', low: 'Short', high: 'Tall' },
  { key: 'shoulders', label: 'Shoulders', low: 'Narrow', high: 'Wide' },
  { key: 'waist', label: 'Waist', low: 'Tucked', high: 'Full' },
  { key: 'hips', label: 'Hips', low: 'Narrow', high: 'Wide' },
];

function tone(value: number, low: string, high: string) {
  if (value < 0.34) return low;
  if (value > 0.66) return high;
  return 'Mid';
}

function differs(look: AvatarLook, patch: Partial<AvatarLook>) {
  return Object.entries(patch).some(([key, value]) => {
    const current = look[key as keyof AvatarLook];
    if (typeof value === 'number' && typeof current === 'number') return Math.abs(current - value) >= 0.005;
    return current !== value;
  });
}

export default function AvatarScreen() {
  const insets = useSafeAreaInsets();
  const { look, update, randomize, reset } = useAvatar();
  const inventory = useInventory();
  const { points, streak } = useWallet();
  const [tab, setTab] = useState<LookPart>('body');
  const [open, setOpen] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const history = useRef<AvatarLook[]>([]);
  const slideDraft = useRef<AvatarLook | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [popScale] = useState(() => new Animated.Value(1));

  const focus: AvatarFocus = tab === 'body' || tab === 'outfit' ? 'body' : 'face';

  useEffect(() => {
    return () => {
      if (noteTimer.current) clearTimeout(noteTimer.current);
    };
  }, []);

  function pop() {
    popScale.setValue(0.86);
    Animated.spring(popScale, { toValue: 1, friction: 5, tension: 180, useNativeDriver: true }).start();
  }

  function flash(text: string) {
    pop();
    setNote(text);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), 1100);
  }

  function remember(snapshot: AvatarLook) {
    history.current = [...history.current, { ...snapshot }].slice(-24);
    setCanUndo(true);
  }

  function commit(patch: Partial<AvatarLook>, label: string) {
    if (!differs(look, patch)) return;
    remember(look);
    update(patch);
    flash(label);
  }

  function undo() {
    const prev = history.current.pop();
    setCanUndo(history.current.length > 0);
    if (!prev) return;
    update(prev);
    flash('Undone');
  }

  function openTab(next: LookPart) {
    setTab(next);
    setOpen(true);
  }

  function pickTab(next: LookPart) {
    if (next === tab) {
      setOpen((value) => !value);
      return;
    }
    openTab(next);
  }

  function onRegion(region: AvatarFocus) {
    const onFace = tab === 'face' || tab === 'eyes' || tab === 'skin' || tab === 'hair' || tab === 'extra';
    if (region === 'face' && !onFace) openTab('face');
    else if (region === 'body' && onFace) openTab('body');
    else setOpen(true);
  }

  function paint(key: 'skin' | 'hairColor' | 'eye' | 'cloth' | 'lip', color: string, label: string) {
    const patch: Partial<AvatarLook> = {};
    patch[key] = color;
    commit(patch, label);
  }

  function slide(key: MorphKey, value: number) {
    const patch: Partial<AvatarLook> = {};
    patch[key] = value;
    update(patch);
  }

  function pickGender(id: string, label: string) {
    const gender = id as AvatarGender;
    if (look.gender === gender) return;
    const frame = genderFaceDefaults[gender];
    commit(
      {
        gender,
        shoulders: frame.shoulders ?? look.shoulders,
        waist: frame.waist ?? look.waist,
        hips: frame.hips ?? look.hips,
        muscle: frame.muscle ?? look.muscle,
        bodyFat: frame.bodyFat ?? look.bodyFat,
        neck: frame.neck ?? look.neck,
      },
      label,
    );
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconButton} accessibilityLabel="Close">
          <Icon name="back" size={18} color={colors.text} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.title} numberOfLines={1}>
            Create-A-Lama
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {points} points · {streak}-day streak
          </Text>
        </View>
        <Pressable
          onPress={() => {
            remember(look);
            randomize();
            flash('Shuffled');
          }}
          hitSlop={8}
          style={styles.shuffle}
          accessibilityLabel="Shuffle">
          <Icon name="sparkles" size={14} color={colors.onAccent} />
          <Text style={styles.shuffleText}>Shuffle</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.iconButton} accessibilityLabel="Done">
          <Icon name="check" size={18} color={colors.accent} />
        </Pressable>
      </View>

      <View style={styles.stageBlock}>
        <View style={styles.stageFrame}>
          <LinearGradient
            colors={['#4A2030', '#12080C', '#2A141C']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <AvatarStage look={look} focus={focus} onTapRegion={onRegion} style={styles.stage} />
          <View style={styles.platform} pointerEvents="none">
            <View style={styles.platformRing} />
            {note ? (
              <Animated.Text style={[styles.reaction, { transform: [{ scale: popScale }] }]}>{note}</Animated.Text>
            ) : (
              <View style={styles.platformHint}>
                <Icon name="back" size={12} color={colors.faint} />
                <Text style={styles.platformText}>turn</Text>
                <Icon name="forward" size={12} color={colors.faint} />
              </View>
            )}
          </View>
        </View>
      </View>

      <Pressable
        onPress={() => router.push('/skins')}
        style={({ pressed }) => [styles.skinsEntry, pressed && styles.skinsEntryPressed]}
        accessibilityRole="button"
        accessibilityLabel="Skins"
        accessibilityHint="Opens the skins shelf for more looks">
        <View style={styles.skinsIcon}>
          <Icon name="sparkles" size={18} color={colors.onAccent} />
        </View>
        <View style={styles.skinsCopy}>
          <Text style={styles.skinsTitle}>Skins</Text>
          <Text style={styles.skinsDetail} numberOfLines={1}>
            {equippedLabel(inventory.equipped)} · More looks & options
          </Text>
        </View>
        <Text style={styles.skinsCta}>Open</Text>
        <Icon name="forward" size={16} color={colors.blush} />
      </Pressable>

      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Pressable
          onPress={() => setOpen((value) => !value)}
          style={styles.handleHit}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Hide controls' : 'Show controls'}>
          <View style={styles.handle} />
        </Pressable>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}>
          {tabs.map((item) => {
            const selected = item === tab;
            const meta = tabMeta[item];
            return (
              <Pressable
                key={item}
                onPress={() => pickTab(item)}
                style={[styles.cat, selected && styles.catOn]}
                accessibilityRole="button"
                accessibilityState={{ selected }}>
                <Icon name={meta.icon} size={15} color={selected ? colors.onAccent : colors.muted} />
                <Text style={[styles.catText, selected && styles.catTextOn]}>{meta.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {open ? (
          <ScrollView
            key={tab}
            style={styles.panel}
            contentContainerStyle={styles.panelContent}
            nestedScrollEnabled
            scrollEnabled={tab === 'face'}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            {tab === 'body' ? (
              <View style={styles.stack}>
                <ChoiceRow kind="gender" look={look} onPick={pickGender} />
                <View style={styles.sliderList}>
                  {bodySliders.map((item) => (
                    <Meter
                      key={item.key}
                      label={item.label}
                      low={item.low}
                      high={item.high}
                      value={look[item.key]}
                      onBegin={() => {
                        slideDraft.current = { ...look };
                      }}
                      onChange={(value) => slide(item.key, value)}
                      onCommit={(from, to) => {
                        const snapshot = slideDraft.current;
                        slideDraft.current = null;
                        if (!snapshot || Math.abs(from - to) < 0.005) return;
                        remember(snapshot);
                        flash(item.label);
                      }}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            {tab === 'face' ? (
              <View style={styles.stack}>
                <Section title="Shape">
                  <StyleRow group="face" look={look} onPick={(patch, label) => commit(patch, label)} />
                </Section>
                <Section title="Brows">
                  <StyleRow group="brow" look={look} onPick={(patch, label) => commit(patch, label)} />
                </Section>
                <Section title="Nose">
                  <StyleRow group="nose" look={look} onPick={(patch, label) => commit(patch, label)} />
                </Section>
                <Section title="Eyes">
                  <StyleRow group="eye" look={look} onPick={(patch, label) => commit(patch, label)} />
                </Section>
                <Section title="Eye color">
                  <Swatches colors={eyeColors} value={look.eye} onChange={(color) => paint('eye', color, 'Eyes')} />
                </Section>
                <Section title="Lips">
                  <Swatches colors={lipColors} value={look.lip} onChange={(color) => paint('lip', color, 'Lips')} />
                </Section>
              </View>
            ) : null}
            {tab === 'skin' ? (
              <Swatches colors={skinColors} value={look.skin} onChange={(color) => paint('skin', color, 'Skin')} />
            ) : null}
            {tab === 'hair' ? (
              <View style={styles.stack}>
                <Section title="Style">
                  <ChoiceRow
                    kind="hair"
                    look={look}
                    onPick={(id, label) => commit({ hair: id as HairStyle }, label)}
                  />
                </Section>
                <Section title="Color">
                  <Swatches
                    colors={hairColors}
                    value={look.hairColor}
                    onChange={(color) => paint('hairColor', color, 'Hair')}
                  />
                </Section>
              </View>
            ) : null}
            {tab === 'outfit' ? (
              <View style={styles.stack}>
                <Section title="Color">
                  <Swatches colors={clothColors} value={look.cloth} onChange={(color) => paint('cloth', color, 'Clothes')} />
                </Section>
                <Section title="Glasses">
                  <ChoiceRow
                    kind="accessory"
                    look={look}
                    onPick={(id, label) => commit({ accessory: id as Accessory }, label)}
                  />
                </Section>
              </View>
            ) : null}
          </ScrollView>
        ) : null}

        <View style={styles.tools}>
          <Pressable onPress={undo} disabled={!canUndo} hitSlop={8} accessibilityLabel="Undo">
            <Text style={[styles.toolText, !canUndo && styles.toolOff]}>Undo</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              remember(look);
              reset();
              flash('Reset');
            }}
            hitSlop={8}
            accessibilityLabel="Reset">
            <Text style={styles.toolMuted}>Reset</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{title}</Text>
      {children}
    </View>
  );
}

function Meter({
  label,
  low,
  high,
  value,
  onBegin,
  onChange,
  onCommit,
}: {
  label: string;
  low: string;
  high: string;
  value: number;
  onBegin: () => void;
  onChange: (value: number) => void;
  onCommit: (from: number, to: number) => void;
}) {
  const width = useRef(1);
  const origin = useRef(value);
  const latest = useRef(value);

  function setFromX(x: number) {
    const next = Math.min(1, Math.max(0, Math.round((x / width.current) * 100) / 100));
    latest.current = next;
    onChange(next);
  }

  return (
    <View style={styles.meter}>
      <Text style={styles.meterLabel} numberOfLines={1}>
        {label}
      </Text>
      <View
        style={styles.track}
        accessibilityLabel={`${label}, ${tone(value, low, high)}`}
        onLayout={(event) => {
          width.current = event.nativeEvent.layout.width;
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => {
          origin.current = value;
          latest.current = value;
          onBegin();
          setFromX(event.nativeEvent.locationX);
        }}
        onResponderMove={(event) => setFromX(event.nativeEvent.locationX)}
        onResponderRelease={() => onCommit(origin.current, latest.current)}>
        <View style={[styles.fill, { width: `${value * 100}%` }]} />
        <View style={[styles.knob, { left: `${value * 100}%` }]} />
      </View>
      <Text style={styles.meterValue}>{tone(value, low, high)}</Text>
    </View>
  );
}

function Swatches({
  colors: swatches,
  value,
  onChange,
}: {
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
}) {
  const scroller = useRef<ScrollViewInstance>(null);
  const index = Math.max(0, swatches.indexOf(value));
  useEffect(() => {
    scroller.current?.scrollTo({ x: Math.max(0, index * 56 - 28), animated: false });
  }, [index]);
  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.swatches}>
      {swatches.map((color) => {
        const selected = value === color;
        return (
          <Pressable
            key={color}
            onPress={() => onChange(color)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.swatch, { backgroundColor: color }, selected && styles.swatchOn]}
          />
        );
      })}
    </ScrollView>
  );
}

const browLevel: Record<BrowStyle, number> = {
  soft: 0.42,
  straight: 0.55,
  arched: 0.74,
  thick: 0.84,
  angled: 0.72,
  thin: 0.26,
};

const noseLevel: Record<NoseStyle, number> = {
  button: 0.3,
  straight: 0.5,
  narrow: 0.38,
  wide: 0.72,
  bold: 0.8,
  upturned: 0.64,
};

const eyeLevel: Record<EyeStyle, number> = {
  round: 0.58,
  almond: 0.46,
  wide: 0.76,
  narrow: 0.26,
  doe: 0.68,
  hooded: 0.36,
};

function StyleRow({
  group,
  look,
  onPick,
}: {
  group: StyleGroup;
  look: AvatarLook;
  onPick: (patch: Partial<AvatarLook>, label: string) => void;
}) {
  const items =
    group === 'face'
      ? faceTypes.map((id) => ({ id, label: faceTypeLabels[id] }))
      : group === 'brow'
        ? browStyles.map((id) => ({ id, label: browStyleLabels[id] }))
        : group === 'nose'
          ? noseStyles.map((id) => ({ id, label: noseStyleLabels[id] }))
          : eyeStyles.map((id) => ({ id, label: eyeStyleLabels[id] }));
  const selected =
    group === 'face' ? look.faceType : group === 'brow' ? look.browStyle : group === 'nose' ? look.noseStyle : look.eyeStyle;
  return (
    <Cards
      items={items.map((item) => ({ ...item, mark: group }))}
      selected={selected}
      onPress={(id, label) => {
        if (group === 'face') {
          const preset = facePresets.find((item) => item.id === id);
          onPick(preset?.patch ?? { faceType: id as FaceType }, label);
        }
        else if (group === 'brow') onPick({ browStyle: id as BrowStyle, brow: browLevel[id as BrowStyle] }, label);
        else if (group === 'nose') onPick({ noseStyle: id as NoseStyle, nose: noseLevel[id as NoseStyle] }, label);
        else onPick({ eyeStyle: id as EyeStyle, eyeSize: eyeLevel[id as EyeStyle] }, label);
      }}
    />
  );
}

function ChoiceRow({
  kind,
  look,
  onPick,
}: {
  kind: 'gender' | 'hair' | 'outfit' | 'accessory';
  look: AvatarLook;
  onPick: (id: string, label: string) => void;
}) {
  const items =
    kind === 'gender'
      ? genders.map((id) => ({ id, label: genderLabels[id], tint: look.skin }))
      : kind === 'hair'
        ? visibleHairStyles.map((id) => ({ id, label: hairLabels[id], tint: look.hairColor }))
        : kind === 'outfit'
          ? outfits.map((id) => ({ id, label: outfitLabels[id], tint: look.cloth }))
          : humanAccessories.map((id) => ({ id, label: accessoryLabels[id], tint: colors.blush }));
  const selected = kind === 'hair' ? look.hair : look[kind];
  return <Cards items={items} selected={selected} onPress={onPick} />;
}

function StyleMark({ group, id, on }: { group: StyleGroup; id: string; on: boolean }) {
  const color = on ? colors.accent : colors.blush;
  const fill = on ? colors.accentSoft : 'rgba(255,155,180,0.16)';
  const shape =
    group === 'face'
      ? id === 'round'
        ? { w: 34, h: 34, r: 17 }
        : id === 'square'
          ? { w: 30, h: 30, r: 4 }
          : id === 'long'
            ? { w: 18, h: 40, r: 10 }
            : id === 'wide'
              ? { w: 40, h: 24, r: 12 }
              : id === 'heart'
                ? { w: 28, h: 32, r: 14 }
                : { w: 26, h: 36, r: 16 }
      : group === 'eye'
        ? id === 'almond'
          ? { w: 34, h: 14, r: 8 }
          : id === 'wide'
            ? { w: 38, h: 18, r: 9 }
            : id === 'narrow'
              ? { w: 22, h: 10, r: 5 }
              : id === 'doe'
                ? { w: 24, h: 30, r: 12 }
                : id === 'hooded'
                  ? { w: 32, h: 12, r: 6 }
                  : { w: 24, h: 24, r: 12 }
        : group === 'nose'
          ? id === 'button'
            ? { w: 16, h: 16, r: 8 }
            : id === 'narrow'
              ? { w: 6, h: 30, r: 3 }
              : id === 'wide'
                ? { w: 22, h: 22, r: 8 }
                : id === 'bold'
                  ? { w: 16, h: 32, r: 8 }
                  : id === 'upturned'
                    ? { w: 14, h: 26, r: 10 }
                    : { w: 8, h: 30, r: 4 }
          : id === 'thick'
            ? { w: 34, h: 10, r: 3 }
            : id === 'thin'
              ? { w: 30, h: 2, r: 1 }
              : id === 'arched'
                ? { w: 32, h: 8, r: 10 }
                : id === 'angled'
                  ? { w: 32, h: 5, r: 2 }
                  : id === 'soft'
                    ? { w: 28, h: 3, r: 2 }
                    : { w: 34, h: 5, r: 2 };
  const turn = group === 'brow' && id === 'angled' ? '18deg' : group === 'brow' && id === 'soft' ? '-8deg' : group === 'brow' && id === 'thin' ? '-12deg' : group === 'nose' && id === 'upturned' ? '-18deg' : '0deg';
  return (
    <View style={styles.markBox}>
      <View
        style={{
          width: shape.w,
          height: shape.h,
          borderRadius: shape.r,
          borderWidth: group === 'brow' ? 0 : 2,
          borderColor: color,
          backgroundColor: group === 'brow' ? color : fill,
          opacity: group === 'brow' && !on ? 0.85 : 1,
          transform: [{ rotate: turn }],
        }}
      />
    </View>
  );
}

function Cards({
  items,
  selected,
  onPress,
}: {
  items: { id: string; label: string; tint?: string; mark?: StyleGroup }[];
  selected: string;
  onPress: (id: string, label: string) => void;
}) {
  const scroller = useRef<ScrollViewInstance>(null);
  const index = Math.max(0, items.findIndex((item) => item.id === selected));
  useEffect(() => {
    scroller.current?.scrollTo({ x: Math.max(0, index * 122 - 24), animated: false });
  }, [index]);
  return (
    <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cardRow}>
      {items.map((item) => {
        const on = item.id === selected;
        return (
          <Pressable
            key={item.id}
            onPress={() => onPress(item.id, item.label)}
            style={[styles.card, on && styles.cardOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}>
            {item.mark ? (
              <StyleMark group={item.mark} id={item.id} on={on} />
            ) : item.tint ? (
              <View style={[styles.cardTint, { backgroundColor: item.tint }]} />
            ) : (
              <Text style={[styles.cardHero, on && styles.cardHeroOn]}>{item.label}</Text>
            )}
            {item.tint || item.mark ? (
              <Text style={[styles.cardLabel, on && styles.cardLabelOn]} numberOfLines={1}>
                {item.label}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  skinsEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255,155,180,0.42)',
  },
  skinsEntryPressed: {
    opacity: 0.88,
  },
  skinsIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skinsCopy: {
    flex: 1,
    minWidth: 0,
  },
  skinsTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  skinsDetail: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  skinsCta: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
  },
  shuffle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  shuffleText: {
    color: colors.onAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  stageBlock: {
    flex: 1,
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  stageFrame: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255,155,180,0.32)',
  },
  stage: {
    backgroundColor: 'transparent',
    borderRadius: 0,
  },
  platform: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 14,
    alignItems: 'center',
  },
  platformRing: {
    width: 120,
    height: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(255,59,120,0.45)',
    backgroundColor: 'rgba(255,59,120,0.12)',
  },
  platformHint: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  platformText: {
    color: colors.faint,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  reaction: {
    marginTop: 6,
    color: colors.blush,
    fontSize: 13,
    fontWeight: '800',
  },
  sheet: {
    backgroundColor: colors.bgRaised,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255,90,140,0.32)',
    paddingTop: 6,
  },
  handleHit: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.line,
  },
  catRow: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 8,
  },
  cat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(26,10,16,0.88)',
    borderWidth: 1,
    borderColor: colors.line,
  },
  catOn: {
    backgroundColor: colors.accent,
    borderColor: colors.blush,
    shadowColor: colors.accent,
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  catText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  catTextOn: {
    color: colors.onAccent,
  },
  panel: {
    maxHeight: 292,
  },
  panelContent: {
    paddingBottom: 6,
    gap: 14,
  },
  stack: {
    gap: 12,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 16,
  },
  sliderList: {
    gap: 8,
  },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 6,
  },
  toolText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
  },
  toolOff: {
    color: colors.faint,
  },
  toolMuted: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  meter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  meterLabel: {
    width: 84,
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  meterValue: {
    width: 54,
    color: colors.blush,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
  },
  track: {
    flex: 1,
    height: 28,
    borderRadius: 999,
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 999,
    backgroundColor: colors.accentSoft,
  },
  knob: {
    position: 'absolute',
    width: 26,
    height: 26,
    marginLeft: -13,
    borderRadius: 13,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.blush,
  },
  swatches: {
    paddingHorizontal: 16,
    gap: 10,
    alignItems: 'center',
    minHeight: 64,
  },
  swatch: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchOn: {
    borderColor: colors.blush,
    transform: [{ scale: 1.08 }],
    shadowColor: colors.accent,
    shadowOpacity: 0.55,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  cardRow: {
    paddingHorizontal: 16,
    gap: 10,
    alignItems: 'center',
  },
  card: {
    width: 112,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    padding: 8,
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 96,
  },
  cardOn: {
    borderColor: colors.blush,
    backgroundColor: colors.accentSoft,
  },
  cardTint: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,155,180,0.35)',
  },
  markBox: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHero: {
    color: colors.muted,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  cardHeroOn: {
    color: colors.accent,
  },
  cardLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  cardLabelOn: {
    color: colors.accent,
  },
});
