import { Panel } from '@/components/finance-ui';
import { C } from '@/constants/theme';
import { listTransactions, saveTransaction, softDeleteTransaction } from '@/database';
import { useCurrency } from '@/services/currency-context';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import ReAnimated, { cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

const AnimatedG = ReAnimated.createAnimatedComponent(G);
const AnimatedCircle = ReAnimated.createAnimatedComponent(Circle);

const LEAVES = 100;
const LEVEL_AMOUNT = 100 * 100;
const LEVEL_COUNT = 11;
const BUCKETS = 12;
const LABEL = 'Luma · árbol místico';

type Shape = 'leaf' | 'round' | 'heart' | 'fan' | 'needle';
type TreeDef = {
  name: string;
  fact: string;
  shape: Shape;
  scale: number;
  ellipse: [number, number, number, number];
  pal: [string, string, string];
  bw?: number;
  tw?: number;
  fy?: number;
  bg?: number;
  ln?: number;
  roots?: boolean;
  branches?: number;
  seed: number;
  custom?: boolean;
};
type Leaf = { x: number; y: number; rot: number; sc: number; color: string; bucket: number };
type Branch = { d: string; width: number };
type Scene = { leaves: Leaf[]; trunk: string; branches: Branch[]; sparks: { cx: number; cy: number; r: number; fill: string }[]; pal: [string, string, string] };
type Bucket = { color: string; body: string; shine: string; vein: string };
type LeafGeometry = { body: string; shine: string; vein: string };

const TREES: TreeDef[] = [
  { name: 'Árbol del Tule', fact: 'Un ahuehuete de Oaxaca con uno de los troncos más anchos del mundo.', shape: 'leaf', scale: 1, ellipse: [300, 270, 230, 150], pal: ['#2f9e6a', '#8ed17f', '#e0e66a'], bw: 110, tw: 90, fy: 430, bg: 26, branches: 5, seed: 3 },
  { name: 'Sri Maha Bodhi', fact: 'Dicen que desciende del árbol donde Buda alcanzó la iluminación.', shape: 'heart', scale: 1.1, ellipse: [300, 235, 215, 190], pal: ['#74d98f', '#e6d36b', '#f4a259'], bw: 70, tw: 44, fy: 420, bg: 6, ln: 10, branches: 5, seed: 5 },
  { name: 'General Sherman', fact: 'La secuoya con más volumen del planeta.', shape: 'needle', scale: 1.15, ellipse: [300, 215, 125, 235], pal: ['#1f8a68', '#2fb59a', '#9be6b4'], bw: 80, tw: 36, fy: 360, bg: 10, branches: 5, seed: 7 },
  { name: 'Matusalén', fact: 'Un pino que supera los 4,800 años de vida.', shape: 'leaf', scale: 0.85, ellipse: [275, 280, 190, 150], pal: ['#6aa57a', '#b8c98a', '#ecc27a'], bw: 64, tw: 30, fy: 440, bg: -8, ln: -30, branches: 4, seed: 9 },
  { name: 'El árbol místico', fact: 'El árbol original de Luma, de turquesa a rosa.', shape: 'leaf', scale: 1.2, ellipse: [300, 235, 235, 195], pal: ['#2de2c4', '#8fa8f5', '#ff5fa2'], seed: 11, custom: true },
  { name: 'Baobab', fact: 'El gigante de la sabana africana, con tronco de botella.', shape: 'leaf', scale: 1, ellipse: [300, 270, 215, 115], pal: ['#66c27a', '#f2c14e', '#ff7b54'], bw: 120, tw: 56, fy: 400, bg: 40, branches: 5, seed: 13 },
  { name: 'Sangre de dragón', fact: 'La sombrilla mágica de la isla Socotra.', shape: 'needle', scale: 1.25, ellipse: [300, 215, 255, 80], pal: ['#2fb8a0', '#c9dd5a', '#e8604c'], bw: 70, tw: 40, fy: 430, bg: 4, branches: 7, seed: 17 },
  { name: 'Gran Baniano', fact: 'Un solo árbol de la India que parece un bosque entero.', shape: 'leaf', scale: 1.1, ellipse: [300, 260, 265, 145], pal: ['#1f9e7a', '#5fd08a', '#b5e86a'], bw: 90, tw: 70, fy: 430, bg: 12, roots: true, branches: 6, seed: 19 },
  { name: 'Cerezo sakura', fact: 'La belleza efímera de Japón en flor.', shape: 'round', scale: 1.25, ellipse: [300, 240, 235, 185], pal: ['#ffd6e6', '#ff9ec7', '#ff6fa8'], bw: 60, tw: 36, fy: 430, bg: 5, ln: -8, branches: 5, seed: 23 },
  { name: 'Ginkgo', fact: 'Un fósil viviente de más de 200 millones de años.', shape: 'fan', scale: 1.05, ellipse: [300, 230, 190, 200], pal: ['#ffe98a', '#ffc83d', '#f59f00'], bw: 56, tw: 34, fy: 400, bg: 4, branches: 5, seed: 29 },
  { name: 'Yggdrasil', fact: 'El árbol del mundo de la mitología nórdica.', shape: 'leaf', scale: 1.35, ellipse: [300, 215, 265, 210], pal: ['#7b6cff', '#c07bff', '#ffd36b'], bw: 110, tw: 60, fy: 400, bg: 20, roots: true, branches: 7, seed: 31 },
];

const ORIG_TRUNK = 'M252 620C274 565 280 480 284 400L316 400C320 480 326 565 348 620Z';
const ORIG_BRANCHES: Branch[] = [
  { width: 16, d: 'M300 430C300 350 296 300 292 245' },
  { width: 13, d: 'M293 440C250 385 200 345 130 300' },
  { width: 13, d: 'M307 440C350 385 400 345 470 300' },
  { width: 12, d: 'M290 385C268 335 235 295 215 240' },
  { width: 12, d: 'M310 385C332 335 365 295 385 240' },
  { width: 12, d: 'M288 480C220 470 150 480 80 530' },
  { width: 12, d: 'M312 480C380 470 450 480 520 530' },
  { width: 7, d: 'M200 335C185 300 180 270 175 240' },
  { width: 7, d: 'M400 335C415 300 420 270 425 240' },
  { width: 7, d: 'M160 500C130 470 110 440 100 410' },
  { width: 7, d: 'M440 500C470 470 490 440 500 410' },
];

const hexToRgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mixRgb = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c: number[]) => `rgb(${c.join(',')})`;
const round = Math.round;

function makeScene(tree: TreeDef): Scene {
  let seed = tree.seed;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const [cx, cy, rx, ry] = tree.ellipse;
  const palette = tree.pal.map(hexToRgb);
  const leaves: Leaf[] = [];

  for (let i = 0; i < LEAVES; i++) {
    const q = Math.sqrt((i + 0.5) / LEAVES);
    const angle = i * 2.399963;
    const x = cx + Math.cos(angle) * q * rx + (rnd() - 0.5) * 12;
    const y = cy + Math.sin(angle) * q * ry + (rnd() - 0.5) * 12;
    leaves.push({
      x,
      y,
      rot: (Math.atan2(y - cy - ry * 0.1, x - cx) * 180) / Math.PI + 90 + (rnd() - 0.5) * 50,
      sc: (0.85 + rnd() * 0.4) * tree.scale,
      color: '',
      bucket: 0,
    });
  }
  for (let i = LEAVES - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [leaves[i], leaves[j]] = [leaves[j], leaves[i]];
  }
  leaves.forEach(leaf => {
    const u = Math.max(0, Math.min(1, (leaf.x - (cx - rx)) / (2 * rx) + (rnd() - 0.5) * 0.14));
    leaf.color = rgb(u < 0.5 ? mixRgb(palette[0], palette[1], u * 2) : mixRgb(palette[1], palette[2], (u - 0.5) * 2));
    leaf.bucket = Math.min(BUCKETS - 1, Math.floor(u * BUCKETS));
  });

  let trunk = ORIG_TRUNK;
  const branches = [...ORIG_BRANCHES];
  if (!tree.custom) {
    const tx = cx + (tree.ln ?? 0);
    const bend = tree.bg ?? 0;
    const bottomY = 622;
    const forkY = tree.fy ?? 430;
    const drop = (bottomY - forkY) * 0.35;
    const width = Math.max(6, (tree.tw ?? 40) * 0.4);
    branches.length = 0;
    for (let i = 0; i < (tree.branches ?? 5); i++) {
      const u = (tree.branches ?? 5) > 1 ? i / ((tree.branches ?? 5) - 1) : 0.5;
      const angle = Math.PI * (1 - u);
      const targetX = cx + Math.cos(angle) * rx * 0.62;
      const targetY = cy + ry * (0.2 - 0.7 * Math.sin(angle));
      const controlX = tx + (targetX - tx) * 0.2;
      const controlY = forkY + (targetY - forkY) * 0.7;
      const k = 0.55;
      const midX = (1 - k) * (1 - k) * tx + 2 * k * (1 - k) * controlX + k * k * targetX;
      const midY = (1 - k) * (1 - k) * forkY + 2 * k * (1 - k) * controlY + k * k * targetY;
      const endX = targetX + (targetX - cx) * 0.28;
      const endY = targetY - ry * 0.12;
      const innerX = midX + (cx - midX) * 0.35;
      const innerY = midY - ry * 0.25;
      branches.push({ width: round(width), d: `M${round(tx)} ${forkY}Q${round(controlX)} ${round(controlY)} ${round(targetX)} ${round(targetY)}` });
      branches.push({ width: round(width * 0.5), d: `M${round(midX)} ${round(midY)}Q${round(midX + (endX - midX) * 0.3)} ${round(midY + (endY - midY) * 0.8)} ${round(endX)} ${round(endY)}` });
      branches.push({ width: round(width * 0.4), d: `M${round(midX)} ${round(midY)}L${round(innerX)} ${round(innerY)}` });
    }
    if (tree.roots) {
      [-205, -140, -80, 80, 140, 205].forEach(offset => {
        branches.push({ width: 5, d: `M${cx + offset} ${round(cy + ry * 0.4)}Q${cx + offset + 9} ${round(cy + ry * 0.4 + (bottomY - cy - ry * 0.4) / 2)} ${cx + offset} ${bottomY}` });
      });
    }
    const baseHalf = (tree.bw ?? 80) / 2;
    const topHalf = (tree.tw ?? 40) / 2;
    trunk = `M${cx - baseHalf} ${bottomY}C${cx - baseHalf - bend} ${round(bottomY - drop)} ${tx - topHalf - bend * 0.3} ${round(forkY + drop)} ${tx - topHalf} ${forkY}L${tx + topHalf} ${forkY}C${tx + topHalf + bend * 0.3} ${round(forkY + drop)} ${cx + baseHalf + bend} ${round(bottomY - drop)} ${cx + baseHalf} ${bottomY}Z`;
  }

  const sparks = Array.from({ length: 26 }, (_, i) => ({
    cx: 60 + (i * 37) % 480,
    cy: 250 + (i * 53) % 350,
    r: 1 + (i % 4) * 0.6,
    fill: tree.pal[i % 2 ? 2 : 0],
  }));
  return { leaves, trunk, branches, sparks, pal: tree.pal };
}

const sceneCache: (Scene | undefined)[] = Array(TREES.length);
function getScene(index: number) {
  return (sceneCache[index] ??= makeScene(TREES[index]));
}

function shapePaths(shape: Shape, p: (x: number, y: number) => string) {
  switch (shape) {
    case 'round':
      return {
        body: `M${p(0, 0)}C${p(-15, -8)} ${p(-17, -30)} ${p(-7, -40)}L${p(0, -34)}L${p(7, -40)}C${p(17, -30)} ${p(15, -8)} ${p(0, 0)}Z`,
        shine: `M${p(0, 0)}C${p(-7, -4)} ${p(-8, -15)} ${p(-3, -20)}L${p(0, -17)}L${p(3, -20)}C${p(8, -15)} ${p(7, -4)} ${p(0, 0)}Z`,
      };
    case 'heart':
      return {
        body: `M${p(0, 0)}C${p(-21, -4)} ${p(-23, -27)} ${p(-5, -36)}L${p(0, -54)}L${p(5, -36)}C${p(23, -27)} ${p(21, -4)} ${p(0, 0)}Z`,
        shine: `M${p(0, 0)}C${p(-10, -2)} ${p(-11, -13)} ${p(-2, -18)}L${p(0, -27)}L${p(2, -18)}C${p(11, -13)} ${p(10, -2)} ${p(0, 0)}Z`,
      };
    case 'fan':
      return {
        body: `M${p(0, 0)}L${p(-4, -12)}C${p(-22, -16)} ${p(-27, -34)} ${p(-18, -44)}C${p(-8, -37)} ${p(8, -37)} ${p(18, -44)}C${p(27, -34)} ${p(22, -16)} ${p(4, -12)}Z`,
        shine: `M${p(0, 0)}L${p(-2, -6)}C${p(-11, -8)} ${p(-13, -17)} ${p(-9, -22)}C${p(-4, -18)} ${p(4, -18)} ${p(9, -22)}C${p(13, -17)} ${p(11, -8)} ${p(2, -6)}Z`,
      };
    case 'needle':
      return {
        body: `M${p(0, 0)}C${p(-6, -12)} ${p(-6, -30)} ${p(0, -46)}C${p(6, -30)} ${p(6, -12)} ${p(0, 0)}Z`,
        shine: `M${p(0, 0)}C${p(-3, -6)} ${p(-3, -15)} ${p(0, -23)}C${p(3, -15)} ${p(3, -6)} ${p(0, 0)}Z`,
      };
    default:
      return {
        body: `M${p(0, 0)}C${p(-17, -14)} ${p(-15, -36)} ${p(0, -50)}C${p(15, -36)} ${p(17, -14)} ${p(0, 0)}Z`,
        shine: `M${p(0, 0)}C${p(-8, -7)} ${p(-7, -18)} ${p(0, -25)}C${p(7, -18)} ${p(8, -7)} ${p(0, 0)}Z`,
      };
  }
}

function buildBuckets(scene: Scene, shape: Shape, count: number): Bucket[] {
  const groups: Bucket[] = Array.from({ length: BUCKETS }, (_, i) => ({ color: scene.leaves[i]?.color ?? scene.pal[1], body: '', shine: '', vein: '' }));
  let sceneShapes = leafGeometryCache.get(scene);
  if (!sceneShapes) {
    sceneShapes = new Map();
    leafGeometryCache.set(scene, sceneShapes);
  }
  let leafGeometries = sceneShapes.get(shape);
  if (!leafGeometries) {
    leafGeometries = Array(scene.leaves.length);
    sceneShapes.set(shape, leafGeometries);
  }
  for (let i = 0; i < count; i++) {
    const leaf = scene.leaves[i];
    let paths = leafGeometries[i];
    if (!paths) {
      const rad = (leaf.rot * Math.PI) / 180;
      const a = Math.cos(rad) * leaf.sc;
      const b = Math.sin(rad) * leaf.sc;
      const p = (x: number, y: number) => `${(leaf.x + x * a - y * b).toFixed(1)},${(leaf.y + x * b + y * a).toFixed(1)}`;
      const shapePathsForLeaf = shapePaths(shape, p);
      paths = { body: shapePathsForLeaf.body, shine: shapePathsForLeaf.shine, vein: `M${p(0, -4)}L${p(0, -42)}` };
      leafGeometries[i] = paths;
    }
    const group = groups[leaf.bucket];
    group.color = leaf.color;
    group.body += paths.body;
    group.shine += paths.shine;
    group.vein += paths.vein;
  }
  return groups.filter(group => group.body.length > 0);
}

const fullBucketsCache: (Bucket[] | undefined)[] = Array(TREES.length);
const leafGeometryCache = new WeakMap<Scene, Map<Shape, (LeafGeometry | undefined)[]>>();
const growingBucketsCache = new WeakMap<Scene, Map<number, Bucket[]>>();
const MAX_CACHED_GROWTH_BUCKETS = 4;
function getFullBuckets(index: number, scene: Scene, shape: Shape) {
  return (fullBucketsCache[index] ??= buildBuckets(scene, shape, LEAVES));
}

function getGrowingBuckets(scene: Scene, shape: Shape, count: number) {
  let cache = growingBucketsCache.get(scene);
  if (!cache) {
    cache = new Map();
    growingBucketsCache.set(scene, cache);
  }
  const cached = cache.get(count);
  if (cached) {
    cache.delete(count);
    cache.set(count, cached);
    return cached;
  }
  const buckets = buildBuckets(scene, shape, count);
  cache.set(count, buckets);
  if (cache.size > MAX_CACHED_GROWTH_BUCKETS) {
    const oldestCount = cache.keys().next().value;
    if (oldestCount !== undefined) cache.delete(oldestCount);
  }
  return buckets;
}

const TreeDefinitions = memo(function TreeDefinitions({ palette }: { palette: TreeDef['pal'] }) {
  return (
    <Defs>
      <RadialGradient id="mAura">
        <Stop offset="0" stopColor={palette[2]} stopOpacity={0.45} />
        <Stop offset="0.55" stopColor={palette[1]} stopOpacity={0.25} />
        <Stop offset="1" stopColor={palette[0]} stopOpacity={0} />
      </RadialGradient>
      <RadialGradient id="mLight">
        <Stop offset="0" stopColor="#fff" stopOpacity={0.9} />
        <Stop offset="1" stopColor="#8fe9ff" stopOpacity={0} />
      </RadialGradient>
      <LinearGradient id="mHill" x1="0" x2="1">
        <Stop offset="0" stopColor={palette[0]} />
        <Stop offset="1" stopColor={palette[2]} />
      </LinearGradient>
      <LinearGradient id="mAurora" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#75ffd8" stopOpacity={0} />
        <Stop offset="0.25" stopColor="#75ffd8" stopOpacity={0.2} />
        <Stop offset="0.5" stopColor="#83baff" stopOpacity={0.24} />
        <Stop offset="0.76" stopColor="#c879ff" stopOpacity={0.16} />
        <Stop offset="1" stopColor="#75ffd8" stopOpacity={0} />
      </LinearGradient>
    </Defs>
  );
});

const StaticTreeEnvironment = memo(function StaticTreeEnvironment({ scene }: { scene: Scene }) {
  return (
    <>
      <G fill="none" stroke="#fff" strokeOpacity={0.18}>
        <Circle cx="300" cy="235" r="262" strokeDasharray="3 10" />
        <Circle cx="300" cy="235" r="285" strokeDasharray="1 16" />
      </G>
      {scene.sparks.map((spark, i) => <Circle key={i} cx={spark.cx} cy={spark.cy} r={spark.r} fill={spark.fill} opacity={0.72} />)}
      <Ellipse cx="300" cy="618" rx="215" ry="38" fill="url(#mHill)" opacity={0.85} />
    </>
  );
});

const StaticTreeTrunk = memo(function StaticTreeTrunk({ scene }: { scene: Scene }) {
  return (
    <G fill="#161c4a" stroke="#161c4a" strokeLinecap="round" strokeLinejoin="round">
      <Path d={scene.trunk} />
      <G fill="none">
        {scene.branches.map((branch, i) => <Path key={i} d={branch.d} strokeWidth={branch.width} />)}
      </G>
    </G>
  );
});

const MESSAGES = [
  '¡Mira cómo brillan mis hojas!',
  '¡Una hojita más para mi árbol!',
  '¡Sigue así, ya casi florece!',
  '¡Qué bonito está quedando!',
];

function progressOf(balance: number) {
  const value = Math.max(0, Math.floor(balance));
  if (value >= LEVEL_AMOUNT * LEVEL_COUNT) return { level: LEVEL_COUNT, n: LEAVES };
  const completed = Math.floor(value / LEVEL_AMOUNT);
  const rest = value - completed * LEVEL_AMOUNT;
  return { level: Math.min(LEVEL_COUNT, completed + 1), n: Math.min(LEAVES, Math.floor(rest / (LEVEL_AMOUNT / LEAVES))) };
}

function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function FloatingAmount({ id, text, color, onDone }: { id: number; text: string; color: string; onDone: (id: number) => void }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(1, { duration: 1250, easing: Easing.out(Easing.cubic) }, finished => {
      if (finished) scheduleOnRN(onDone, id);
    });
  }, [id, onDone, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ translateY: -96 * progress.value }, { scale: 0.82 + progress.value * 0.3 }],
  }));
  return <ReAnimated.View pointerEvents="none" style={[styles.floating, style]}><Text style={[styles.floatingText, { color }]}>{text}</Text></ReAnimated.View>;
}

export default function ArbolMistico({ balance, onRefresh, active = true }: { balance: number; onRefresh?: () => Promise<void> | void; active?: boolean }) {
  const { formatBase, currency, minorUnits, toBaseMinor } = useCurrency();
  const { level, n } = progressOf(balance);
  const [shownLevel, setShownLevel] = useState(level);
  const [animatedN, setAnimatedN] = useState(n);
  const growthRef = useRef(n);
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);
  const [floats, setFloats] = useState<{ id: number; text: string; color: string }[]>([]);
  const flash = useSharedValue(0);
  const bob = useSharedValue(0);
  const shownN = animatedN;
  const sceneIndex = shownLevel - 1;
  const scene = getScene(sceneIndex);
  const tree = TREES[sceneIndex];
  const buckets = useMemo(() => shownN === LEAVES
    ? getFullBuckets(sceneIndex, scene, tree.shape)
    : getGrowingBuckets(scene, tree.shape, shownN), [scene, tree.shape, sceneIndex, shownN]);

  useEffect(() => {
    if (!active) {
      cancelAnimation(bob);
      return;
    }
    bob.value = withRepeat(withTiming(1, { duration: 4600, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(bob);
  }, [active, bob]);

  useEffect(() => {
    if (level === shownLevel) return;
    flash.value = withSequence(
      withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 900, easing: Easing.in(Easing.quad) }),
    );
    const swap = setTimeout(() => {
      growthRef.current = 0;
      setAnimatedN(0);
      setShownLevel(level);
    }, 900);
    return () => clearTimeout(swap);
  }, [level, shownLevel, flash]);

  useEffect(() => {
    if (!active) return;
    const target = level === shownLevel ? n : LEAVES;
    let current = growthRef.current;
    if (current === target) return;
    const timer = setInterval(() => {
      current = current < target ? Math.min(target, current + 5) : target;
      growthRef.current = current;
      setAnimatedN(current);
      if (current === target) clearInterval(timer);
    }, 36);
    return () => clearInterval(timer);
  }, [active, level, n, shownLevel]);

  const add = useCallback(async (majorAmount: number) => {
    if (busy || !Number.isFinite(majorAmount) || majorAmount <= 0) return;
    setBusy(true);
    try {
      const baseAmount = toBaseMinor(majorAmount, currency);
      const originalAmount = Math.round(majorAmount * minorUnits(currency));
      await saveTransaction({ type: 'income', amount: baseAmount, original_amount: originalAmount, currency, category: 'Regalos', description: LABEL, date: localDate() });
      setFloats(previous => [...previous.slice(-2), { id: Date.now() + Math.random(), text: `+${formatBase(baseAmount)}`, color: tree.pal[2] }]);
      setCustom('');
      await onRefresh?.();
    } catch {
      Alert.alert('No se pudo agregar', 'Revisa el monto e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }, [busy, currency, formatBase, minorUnits, onRefresh, toBaseMinor, tree.pal]);

  const reset = useCallback(() => {
    if (busy) return;
    Alert.alert('Empezar de nuevo', 'Se eliminarán solo los ingresos agregados desde esta mascota.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        setBusy(true);
        try {
          const rows = (await listTransactions()).filter(item => item.description === LABEL);
          for (const row of rows) await softDeleteTransaction(row.id);
          await onRefresh?.();
        } catch {
          Alert.alert('No se pudo reiniciar', 'Inténtalo de nuevo en un momento.');
        } finally {
          setBusy(false);
        }
      } },
    ]);
  }, [busy, onRefresh]);

  const removeFloat = useCallback((id: number) => setFloats(previous => previous.filter(item => item.id !== id)), []);

  const message = shownN >= LEAVES
    ? '¡Lo logramos! ¿Vamos por el siguiente árbol?'
    : shownN > 0
      ? MESSAGES[shownN % MESSAGES.length]
      : '¡Hola! Guarda un poco y veremos crecer mi árbol.';
  const auraProps = useAnimatedProps(() => ({
    r: 275 + bob.value * 48,
    opacity: 0.24 + bob.value * 0.38 + (shownN / LEAVES) * 0.1,
  }));
  const auroraProps = useAnimatedProps(() => ({
    opacity: 0.2 + bob.value * 0.2,
    transform: [{ translateX: bob.value * 18 - 9 }],
  }));
  const foliageProps = useAnimatedProps(() => ({
    transform: [{ translateX: bob.value * 7 - 3.5 }],
  }));
  const bobProps = useAnimatedProps(() => ({ transform: [{ translateY: bob.value * 8 - 4 }] }));
  const flashStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(0.85, flash.value * (1 - flash.value) * 3.4)),
    transform: [{ scale: flash.value }],
  }));

  return (
    <>
      <Text style={styles.heading}>Los árboles místicos de Luma</Text>
      <View style={styles.levelRow}>
        <Text style={styles.level}>Nivel {shownLevel} de {LEVEL_COUNT} · {tree.name}</Text>
        <Text style={styles.fact}>{tree.fact}</Text>
      </View>
      <View style={styles.dots} accessibilityLabel={`Nivel ${shownLevel} de ${LEVEL_COUNT}`}>
        {TREES.map((_, i) => <View key={i} style={[styles.dot, i < shownLevel - 1 && styles.dotDone, i === shownLevel - 1 && styles.dotCurrent]} />)}
      </View>

      <View style={styles.stage}>
        <Svg viewBox="-70 -110 740 820" width="100%" height="100%" style={styles.svg} accessible accessibilityLabel={`${tree.name}, árbol mágico con aura y su mascota Luma`}>
          <TreeDefinitions palette={tree.pal} />

          <AnimatedCircle cx="300" cy="235" fill="url(#mAura)" animatedProps={auraProps} />
          <AnimatedG animatedProps={auroraProps}>
            <Path d="M28 352C93 285 76 165 174 24C145 147 203 242 155 370C125 292 91 282 28 352Z" fill="url(#mAurora)" />
            <Path d="M145 376C207 278 181 145 295 -22C263 127 327 244 277 390C245 292 202 294 145 376Z" fill="url(#mAurora)" opacity={0.72} />
            <Path d="M326 380C397 279 364 145 485 10C450 146 519 265 468 395C435 296 383 294 326 380Z" fill="url(#mAurora)" opacity={0.64} />
            <Path d="M470 356C529 283 507 184 616 50C582 166 646 267 598 375C566 296 525 289 470 356Z" fill="url(#mAurora)" opacity={0.7} />
          </AnimatedG>
          <StaticTreeEnvironment scene={scene} />
          <AnimatedG animatedProps={foliageProps}>
            {buckets.map(bucket => <G key={bucket.color}>
              <Path d={bucket.body} fill={bucket.color} fillOpacity={0.92} />
              <Path d={bucket.shine} fill="#fff" fillOpacity={0.15} />
              <Path d={bucket.vein} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={1.3} />
            </G>)}
          </AnimatedG>
          <StaticTreeTrunk scene={scene} />

          <G transform="translate(440,568)">
            <AnimatedG animatedProps={bobProps}>
            <Circle r={58} cy={-5} fill="url(#mLight)" opacity={0.55} />
            <Path d="M24 10C60 0 66 -38 40 -50" fill="none" stroke="#cdb8ff" strokeWidth={12} strokeLinecap="round" />
            <Circle cx={40} cy={-50} r={8} fill="#ff8ccb" />
            <Ellipse cx={0} cy={10} rx={26} ry={22} fill="#cdb8ff" />
            <Path d="M-24 -28L-24 -58L-6 -37Z" fill="#cdb8ff" />
            <Path d="M20 -28L20 -58L2 -37Z" fill="#cdb8ff" />
            <Path d="M-21 -37L-21 -51L-11 -39Z" fill="#ff9fd2" />
            <Path d="M17 -37L17 -51L7 -39Z" fill="#ff9fd2" />
            <Ellipse cx={-2} cy={-18} rx={25} ry={21} fill="#dccbff" />
            <Circle cx={-2} cy={-34} r={4} fill="#2de2c4" />
            <Ellipse cx={-12} cy={-17} rx={3.6} ry={5.5} fill="#2a1a5e" />
            <Ellipse cx={8} cy={-17} rx={3.6} ry={5.5} fill="#2a1a5e" />
            <Circle cx={-11} cy={-19} r={1.4} fill="#fff" />
            <Circle cx={9} cy={-19} r={1.4} fill="#fff" />
            <Circle cx={-19} cy={-10} r={4} fill="#ff8ccb" opacity={0.6} />
            <Circle cx={15} cy={-10} r={4} fill="#ff8ccb" opacity={0.6} />
            <Path d="M-6 -8Q-2 -4 2 -8" fill="none" stroke="#2a1a5e" strokeWidth={1.6} strokeLinecap="round" />
            </AnimatedG>
          </G>
        </Svg>
        <ReAnimated.View pointerEvents="none" style={[styles.flash, flashStyle]} />
        {floats.map(item => <FloatingAmount key={item.id} id={item.id} text={item.text} color={item.color} onDone={removeFloat} />)}
        <View style={styles.bubble}><Text style={styles.bubbleText}>{message}</Text></View>
      </View>

      <Panel style={styles.panel}>
        <View style={styles.row}>
          <Text style={styles.money}>{formatBase(balance)}</Text>
          <Text style={styles.count}>{shownN} de {LEAVES} hojas</Text>
        </View>
        <View style={styles.track}><View style={[styles.fill, { width: `${(shownN / LEAVES) * 100}%` }]} /></View>
        <View style={styles.buttons}>
          {[10, 100, 500].map(value => <Pressable key={value} accessibilityRole="button" disabled={busy} onPress={() => add(value)} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}><Text style={styles.buttonText}>+{formatBase(toBaseMinor(value, currency))}</Text></Pressable>)}
        </View>
        <View style={styles.custom}>
          <TextInput value={custom} onChangeText={setCustom} keyboardType="decimal-pad" placeholder="Otro monto" placeholderTextColor={C.muted} style={styles.input} aria-label="Otro monto" />
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => add(Number(custom.replace(',', '.')))} style={({ pressed }) => [styles.go, pressed && styles.buttonPressed]}><Text style={styles.goText}>Agregar</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={reset} style={({ pressed }) => [styles.reset, pressed && styles.buttonPressed]}><Text style={styles.resetText}>Empezar de nuevo</Text></Pressable>
        </View>
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { color: '#f4efff', fontSize: 22, textAlign: 'center', marginTop: 6 },
  levelRow: { alignItems: 'center', gap: 2, marginTop: 6 },
  level: { color: '#f4efff', fontSize: 16 },
  fact: { color: '#bdb0dc', fontSize: 13, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: 8 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.18)' },
  dotDone: { backgroundColor: '#8fa8f5' },
  dotCurrent: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#2de2c4' },
  stage: { position: 'relative', width: '100%', aspectRatio: 740 / 820 },
  svg: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'visible' },
  flash: { position: 'absolute', top: '50%', left: '50%', width: 820, height: 820, marginTop: -410, marginLeft: -410, borderRadius: 500, backgroundColor: '#fff' },
  floating: { position: 'absolute', top: '20%', right: '14%', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(25,11,51,0.55)', paddingHorizontal: 12, paddingVertical: 6 },
  floatingText: { fontSize: 24, fontWeight: '800', textShadowColor: 'rgba(255,255,255,0.8)', textShadowRadius: 12 },
  bubble: { position: 'absolute', left: 8, bottom: '5%', maxWidth: '55%', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(24,16,47,0.86)', paddingHorizontal: 11, paddingVertical: 8 },
  bubbleText: { color: '#f4efff', fontSize: 12, lineHeight: 16, textAlign: 'center' },
  panel: { gap: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.2)', borderRadius: 18, padding: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 },
  money: { color: '#f4efff', fontSize: 28, fontWeight: '700' },
  count: { color: '#bdb0dc', fontSize: 12 },
  track: { height: 8, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden', marginVertical: 4 },
  fill: { height: 8, borderRadius: 8, backgroundColor: '#8fa8f5' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 14, paddingVertical: 9 },
  buttonPressed: { opacity: 0.82, transform: [{ scale: 0.96 }] },
  buttonText: { color: '#f4efff', fontSize: 14, fontWeight: '700' },
  custom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 6 },
  input: { minWidth: 110, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(0,0,0,0.25)', color: '#f4efff', paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  go: { borderRadius: 12, backgroundColor: '#8fa8f5', paddingHorizontal: 14, paddingVertical: 9 },
  goText: { color: '#190b33', fontSize: 14, fontWeight: '700' },
  reset: { paddingHorizontal: 4, paddingVertical: 9 },
  resetText: { color: '#bdb0dc', fontSize: 13, textDecorationLine: 'underline' },
});
