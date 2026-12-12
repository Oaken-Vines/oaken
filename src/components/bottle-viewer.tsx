import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Pause, Play, Rotate3d } from "lucide-react";
import type * as ThreeTypes from "three";

export type BottleViewerProps = {
  illustration: string;
  flavourName: string;
  ingredients: string;
  colour: string;
  label: string;
};

/*
 * Real WebGL bottle viewer (Three.js, lazy-loaded).
 * Squat apothecary bottle direction for the 750 mL, 10% alc./vol. bottle:
 * broad rounded shoulders, short neck, thick glass lip and a natural cork
 * stopper. The glass itself is clear and transparent; the colour comes
 * only from the liquid inside, which stops at a fill line below the
 * shoulder so the shoulder and neck stay clear. The front label keeps
 * its content in a new tall arch die-cut shape with a gold edge.
 * Working size to confirm.
 */

const FOREST = "#1e4634";
const GOLD = "#a97a24";
const INK = "#2b2b26";

const LIQUID: Record<string, string> = {
  BLOOM: "#b04016",
  SUNWILD: "#c47a14",
  ROOT: "#94450f",
};

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function seededRandom(seedStart: number) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function drawSpaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  centreX: number,
  y: number,
  spacing: number,
) {
  let total = -spacing;
  for (const ch of text) total += ctx.measureText(ch).width + spacing;
  let x = centreX - total / 2;
  const previous = ctx.textAlign;
  ctx.textAlign = "left";
  for (const ch of text) {
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + spacing;
  }
  ctx.textAlign = previous;
}

function archPath(ctx: CanvasRenderingContext2D, cx: number, top: number, w: number, h: number) {
  const left = cx - w / 2;
  const right = cx + w / 2;
  const bottom = top + h;
  const radius = w / 2;
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, top + radius);
  ctx.arc(cx, top + radius, radius, Math.PI, 0);
  ctx.lineTo(right, bottom);
  ctx.closePath();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
  colour: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.55, -length * 0.34, length, 0);
  ctx.quadraticCurveTo(length * 0.55, length * 0.34, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,250,235,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(length - 5, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colour: string,
) {
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(radius * 0.58, 0, radius * 0.62, radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#e8b64c";
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
}

function drawOrangeSlice(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.fillStyle = "#d97c26";
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f6e3bd";
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e88f2e";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius * 0.76, a + 0.06, a + Math.PI / 4 - 0.06);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTreeInCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.fillStyle = "#fbf6e8";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = "rgba(169,122,36,0.55)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 9, 0, Math.PI * 2);
  ctx.stroke();
  const canopyCy = cy - radius * 0.18;
  ctx.strokeStyle = FOREST;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  const bumps = 18;
  for (let i = 0; i <= bumps; i++) {
    const a = (i / bumps) * Math.PI * 2;
    const wobble = 1 + Math.sin(a * 6) * 0.045;
    const x = cx + Math.cos(a) * radius * 0.52 * wobble;
    const y = canopyCy + Math.sin(a) * radius * 0.44 * wobble;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = 2.4;
  for (const side of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + radius * 0.28);
    ctx.quadraticCurveTo(
      cx + side * radius * 0.18,
      cy - radius * 0.05,
      cx + side * radius * 0.38,
      canopyCy - radius * 0.18,
    );
    ctx.stroke();
  }
  ctx.lineWidth = 3.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * radius * 0.07, cy + radius * 0.58);
    ctx.quadraticCurveTo(cx + side * radius * 0.02, cy + radius * 0.42, cx, cy + radius * 0.26);
    ctx.stroke();
  }
}

async function buildFrontLabel(props: BottleViewerProps): Promise<HTMLCanvasElement> {
  const illustration = await loadImage(props.illustration).catch(() => null);
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('100px "Instrument Serif"'),
        document.fonts.load('600 40px "DM Sans"'),
        document.fonts.load('500 40px "DM Sans"'),
      ]),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
  } catch { /* fallbacks fine */ }

  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1280;
  const ctx = canvas.getContext("2d")!;
  const serif = '"Instrument Serif", Georgia, serif';
  const sans = '"DM Sans", Helvetica, Arial, sans-serif';
  const cx = 512;

  // Same label content, new die-cut shape: a tall arch with rounded top
  // and a gold edge following the silhouette, readable against the liquid.
  const labelTop = 36;
  const labelW = 748;
  const labelH = 1208;
  ctx.save();
  ctx.shadowColor = "rgba(60,30,10,0.3)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  archPath(ctx, cx, labelTop, labelW, labelH);
  const cream = ctx.createLinearGradient(0, labelTop, 0, labelTop + labelH);
  cream.addColorStop(0, "#fdf9ec");
  cream.addColorStop(1, "#f4ead2");
  ctx.fillStyle = cream;
  ctx.fill();
  ctx.restore();

  // Everything else clips inside the arch silhouette.
  ctx.save();
  archPath(ctx, cx, labelTop, labelW, labelH);
  ctx.clip();

  // Botanical wreath inside the arch edge: leaves down both sides and
  // across the base, fruit and flowers in blend colours.
  const random = seededRandom(props.flavourName.length * 977 + 31);
  const greens = ["#2e5b3e", "#47714c", "#6d8a52", "#385f43"];
  for (let i = 0; i < 30; i++) {
    const y = 400 + i * 27;
    drawLeaf(ctx, 168 + random() * 26, y, 66 + random() * 44, -0.9 + random() * 0.7, greens[i % greens.length]!);
    drawLeaf(ctx, 856 - random() * 26, y, 66 + random() * 44, Math.PI + 0.9 - random() * 0.7, greens[(i + 2) % greens.length]!);
  }
  for (let i = 0; i < 16; i++) {
    const x = 210 + i * 40;
    drawLeaf(ctx, x, 1196 - Math.abs(i - 7.5) * 7, 58 + random() * 36, -Math.PI / 2 + (i - 7.5) * 0.16, greens[i % greens.length]!);
  }
  drawOrangeSlice(ctx, 212, 372, 50);
  drawOrangeSlice(ctx, 812, 372, 50);
  drawOrangeSlice(ctx, 224, 1118, 42);
  drawOrangeSlice(ctx, 800, 1118, 42);
  drawFlower(ctx, 206, 1006, 52, props.colour);
  drawFlower(ctx, 818, 946, 46, props.colour);
  drawFlower(ctx, 222, 626, 34, props.colour);
  drawFlower(ctx, 804, 576, 32, "#b8543e");

  // Flavour illustration, softened, low in the label behind the text block.
  if (illustration) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    const w = 520;
    const h = (illustration.height / illustration.width) * w;
    ctx.drawImage(illustration, cx - w / 2, 1210 - h, w, h);
    ctx.restore();
  }
  ctx.restore();

  // Gold edge following the arch, plus a fine inner line.
  archPath(ctx, cx, labelTop, labelW, labelH);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.stroke();
  archPath(ctx, cx, labelTop + 20, labelW - 40, labelH - 40);
  ctx.strokeStyle = "rgba(169,122,36,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawTreeInCircle(ctx, cx, 240, 116);

  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = `600 34px ${sans}`;
  drawSpaced(ctx, "PREMIUM", cx, 438, 12);

  ctx.fillStyle = FOREST;
  ctx.font = `118px ${serif}`;
  drawSpaced(ctx, "OAKEN", cx, 554, 16);

  ctx.fillStyle = "rgba(64,72,58,0.85)";
  ctx.font = `600 31px ${sans}`;
  drawSpaced(ctx, "BOTANICAL SPARKLING", cx, 610, 7);

  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 150, 642);
  ctx.lineTo(cx + 150, 642);
  ctx.stroke();

  ctx.fillStyle = props.colour;
  ctx.font = `92px ${serif}`;
  drawSpaced(ctx, props.flavourName, cx, 744, 10);

  const parts = props.ingredients.split(" · ");
  ctx.fillStyle = INK;
  ctx.font = `600 33px ${sans}`;
  drawSpaced(ctx, "INFUSED WITH", cx, 822, 5);
  ctx.font = `500 36px ${sans}`;
  const infused = `${parts[0] ?? ""}, ${parts[1] ?? ""}`;
  ctx.fillText(infused.toUpperCase(), cx, 874);
  ctx.fillText(`& ${(parts[2] ?? "").toUpperCase()}.`, cx, 924);

  ctx.font = `600 38px ${sans}`;
  ctx.fillStyle = FOREST;
  drawSpaced(ctx, "750 ML", cx, 1014, 6);
  ctx.font = `700 36px ${sans}`;
  ctx.fillStyle = props.colour;
  drawSpaced(ctx, "10% ALC./VOL.", cx, 1072, 4);

  return canvas;
}

function buildBackLabel(props: BottleViewerProps): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 896;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  const serif = '"Instrument Serif", Georgia, serif';
  const sans = '"DM Sans", Helvetica, Arial, sans-serif';
  const cx = 448;

  ctx.save();
  ctx.shadowColor = "rgba(60,30,10,0.28)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.roundRect(70, 60, 756, 904, 36);
  ctx.fillStyle = "#fbf5e4";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(70, 60, 756, 904, 36);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(92, 82, 712, 860, 28);
  ctx.strokeStyle = "rgba(169,122,36,0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = FOREST;
  ctx.font = `58px ${serif}`;
  drawSpaced(ctx, `OAKEN · ${props.flavourName}`, cx, 168, 6);
  ctx.fillStyle = INK;
  ctx.font = `600 27px ${sans}`;
  drawSpaced(ctx, "BOTANICAL SPARKLING", cx, 214, 5);
  ctx.font = `italic 34px ${serif}`;
  ctx.fillText("Nature, with a little sparkle.", cx, 274);
  ctx.font = `600 28px ${sans}`;
  ctx.fillText("Best served cold · Servir bien frais", cx, 330);

  ctx.textAlign = "left";
  ctx.font = `600 24px ${sans}`;
  ctx.fillStyle = "rgba(43,43,38,0.72)";
  const lines = [
    "INGREDIENTS · INGRÉDIENTS",
    "Full bilingual list to confirm.",
    "",
    "ALLERGENS · ALLERGÈNES",
    "Statement if triggered, to confirm.",
    "",
    "Produced and distributed by",
    "[Name, city, province to confirm]",
    "Lot code to confirm.",
  ];
  lines.forEach((line, index) => {
    ctx.fillText(line, 140, 404 + index * 38);
  });

  // Pregnancy warning block.
  ctx.strokeStyle = "rgba(43,43,38,0.65)";
  ctx.lineWidth = 2;
  ctx.strokeRect(132, 700, 632, 104);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = `600 23px ${sans}`;
  ctx.fillText("WARNING: Drinking alcohol during", cx, 740);
  ctx.fillText("pregnancy can cause birth defects.", cx, 772);
  ctx.font = `500 20px ${sans}`;
  ctx.fillText("AVERTISSEMENT : grossesse, voir l'étiquette.", cx, 798);

  // Barcode placeholder.
  const random = seededRandom(4242);
  let bx = cx - 150;
  ctx.fillStyle = INK;
  while (bx < cx + 140) {
    const w = 2 + Math.floor(random() * 6);
    if (random() > 0.32) ctx.fillRect(bx, 820, w, 52);
    bx += w + 3;
  }
  ctx.font = `500 19px ${sans}`;
  ctx.fillText("Barcode to confirm", cx, 896);

  ctx.font = `700 28px ${sans}`;
  ctx.fillStyle = FOREST;
  // Legal line sits above the back label base in the viewer copy; the
  // statement itself is carried on the front label as well.
  drawSpaced(ctx, "10% ALC./VOL. · 750 ML", cx, 940, 3);

  return canvas;
}

function buildCorkTexture(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#d9b98c";
  ctx.fillRect(0, 0, 512, 512);
  const random = seededRandom(9182);
  for (let i = 0; i < 900; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const length = 18 + random() * 70;
    ctx.strokeStyle = random() > 0.5 ? "rgba(150,105,58,0.35)" : "rgba(240,220,180,0.5)";
    ctx.lineWidth = 1 + random() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (random() - 0.5) * 14, y + length / 2, x + (random() - 0.5) * 8, y + length);
    ctx.stroke();
  }
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = "rgba(120,80,42,0.28)";
    ctx.beginPath();
    ctx.ellipse(random() * 512, random() * 512, 2 + random() * 7, 1.4 + random() * 4, random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

type ViewerState = {
  angle: number; tilt: number; distance: number;
  targetAngle: number; targetTilt: number; targetDistance: number;
  velocity: number; autoRotate: boolean;
};

export function BottleViewer(props: BottleViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<ViewerState>({
    angle: -14, tilt: 0.3, distance: 6.9,
    targetAngle: -14, targetTilt: 0.3, targetDistance: 6.9,
    velocity: 0, autoRotate: false,
  });
  const [angleUi, setAngleUi] = useState(346);
  const [tiltUi, setTiltUi] = useState(30);
  const [autoRotate, setAutoRotate] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const propsRef = useRef(props);
  propsRef.current = props;
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const applyRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    buildFrontLabel(props)
      .then((front) => {
        if (cancelled) return;
        frontCanvasRef.current = front;
        backCanvasRef.current = buildBackLabel(props);
        applyRef.current?.();
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.illustration, props.flavourName, props.colour, props.ingredients]);

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (disposed || !mountRef.current) return;
      const mount = mountRef.current;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.6;

      const camera = new THREE.PerspectiveCamera(31, 4 / 5, 0.1, 60);

      const key = new THREE.DirectionalLight(0xfff1dd, 2.1);
      key.position.set(2.2, 6.4, 3.4);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.radius = 7;
      key.shadow.bias = -0.0004;
      key.shadow.camera.left = -2.6;
      key.shadow.camera.right = 2.6;
      key.shadow.camera.top = 4.4;
      key.shadow.camera.bottom = -1;
      scene.add(key);
      const rimLight = new THREE.DirectionalLight(0xdfe8ff, 1.15);
      rimLight.position.set(-4.2, 3.2, -3.6);
      scene.add(rimLight);
      const fill = new THREE.DirectionalLight(0xffe4c4, 0.55);
      fill.position.set(-3, 1.6, 4);
      scene.add(fill);

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.ShadowMaterial({ opacity: 0.11 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      const bottle = new THREE.Group();
      scene.add(bottle);

      const A = 0.79; // half width
      const DEPTH = 0.8; // oval flattening, z scale

      const profile = (topY: number, neckR: number): ThreeTypes.Vector2[] => {
        const points: ThreeTypes.Vector2[] = [
          new THREE.Vector2(0.001, 0.03),
          new THREE.Vector2(A * 0.62, 0.03),
          new THREE.Vector2(A * 0.88, 0.05),
          new THREE.Vector2(A * 0.985, 0.14),
          new THREE.Vector2(A, 0.34),
          new THREE.Vector2(A, 1.68),
        ];
        const steps = 30;
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const ease = t * t * (3 - 2 * t);
          points.push(new THREE.Vector2(
            A + (neckR - A) * ease,
            1.68 + (topY - 1.68) * t,
          ));
        }
        return points;
      };

      const addMesh = (
        geometry: ThreeTypes.BufferGeometry,
        material: ThreeTypes.Material | ThreeTypes.Material[],
      ) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        bottle.add(mesh);
        return mesh;
      };

      // Liquid first, glass shell over it.
      const liquidCanvas = document.createElement("canvas");
      liquidCanvas.width = 512;
      liquidCanvas.height = 512;
      const liquidCtx = liquidCanvas.getContext("2d")!;
      const liquidGradient = liquidCtx.createLinearGradient(0, 0, 0, 512);
      liquidGradient.addColorStop(0, "#fff6ea");
      liquidGradient.addColorStop(0.35, "#f0dcc6");
      liquidGradient.addColorStop(1, "#a8846c");
      liquidCtx.fillStyle = liquidGradient;
      liquidCtx.fillRect(0, 0, 512, 512);
      const liquidTexture = new THREE.CanvasTexture(liquidCanvas);
      liquidTexture.colorSpace = THREE.SRGBColorSpace;
      const liquidMaterial = new THREE.MeshPhysicalMaterial({
        map: liquidTexture,
        color: new THREE.Color(LIQUID[propsRef.current.flavourName] ?? "#7e240e"),
        roughness: 0.08,
        metalness: 0,
        transparent: true,
        opacity: 0.96,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
        envMapIntensity: 0.9,
      });
      // Fill line: liquid stops just into the shoulder, so the shoulder
      // and neck above it are clear glass with no colour.
      const FILL_Y = 1.86;
      const shoulderT = (FILL_Y - 1.68) / (2.42 - 1.68);
      const shoulderEase = shoulderT * shoulderT * (3 - 2 * shoulderT);
      const fillRadius = (A + (0.27 - A) * shoulderEase) * 0.955;
      const liquidPoints = profile(2.42, 0.27)
        .filter((p) => p.y < FILL_Y)
        .map((p) => new THREE.Vector2(Math.max(0.001, p.x * 0.955), p.y));
      liquidPoints.push(new THREE.Vector2(fillRadius, FILL_Y));
      const liquid = addMesh(new THREE.LatheGeometry(liquidPoints, 128), liquidMaterial);
      liquid.scale.z = DEPTH;
      liquid.renderOrder = 1;
      // Flat liquid surface at the fill line, with a bright meniscus ring
      // where the liquid meets the glass.
      const surfaceMaterial = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(LIQUID[propsRef.current.flavourName] ?? "#9e2f16"),
        roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08,
        envMapIntensity: 0.65,
      });
      const surface = addMesh(new THREE.CircleGeometry(fillRadius, 96), surfaceMaterial);
      surface.rotation.x = -Math.PI / 2;
      surface.position.y = FILL_Y;
      surface.scale.set(1, DEPTH, 1);
      surface.renderOrder = 2;
      const meniscus = addMesh(
        new THREE.TorusGeometry(fillRadius * 0.995, 0.008, 12, 128),
        new THREE.MeshPhysicalMaterial({
          color: 0xfff2df, roughness: 0.05, metalness: 0,
          transparent: true, opacity: 0.35, clearcoat: 1, envMapIntensity: 1.2,
        }),
      );
      meniscus.rotation.x = Math.PI / 2;
      meniscus.position.y = FILL_Y + 0.002;
      meniscus.scale.set(1, DEPTH, 1);
      meniscus.renderOrder = 2;

      // Clear transparent glass: no tint of its own, colour comes only
      // from the liquid inside. Reflections carry the glass read,
      // especially on the empty shoulder and neck above the fill line.
      const glassMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.045,
        metalness: 0,
        transparent: true,
        opacity: 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.9,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const glassPoints = [
        ...profile(2.42, 0.27),
        new THREE.Vector2(0.27, 2.5),
      ];
      const glass = addMesh(new THREE.LatheGeometry(glassPoints, 128), glassMaterial);
      glass.scale.z = DEPTH;
      glass.renderOrder = 3;

      // Thick glass lip ring and neck ring.
      const lipMaterial = glassMaterial.clone();
      lipMaterial.opacity = 0.38;
      const lip = addMesh(new THREE.TorusGeometry(0.29, 0.062, 28, 96), lipMaterial);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 2.52;
      lip.scale.set(1, DEPTH, 1);
      lip.renderOrder = 3;
      const neckRing = addMesh(new THREE.TorusGeometry(0.275, 0.032, 22, 96), lipMaterial.clone());
      neckRing.rotation.x = Math.PI / 2;
      neckRing.position.y = 2.4;
      neckRing.scale.set(1, DEPTH, 1);
      neckRing.renderOrder = 3;

      // Natural cork stopper with rounded top.
      const corkTexture = new THREE.CanvasTexture(buildCorkTexture());
      corkTexture.colorSpace = THREE.SRGBColorSpace;
      corkTexture.wrapS = THREE.RepeatWrapping;
      corkTexture.repeat.x = 2;
      corkTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const corkMaterial = new THREE.MeshStandardMaterial({
        map: corkTexture, roughness: 0.82, metalness: 0, envMapIntensity: 0.35,
      });
      const corkPoints: ThreeTypes.Vector2[] = [
        new THREE.Vector2(0.001, 2.5),
        new THREE.Vector2(0.21, 2.5),
        new THREE.Vector2(0.235, 2.56),
        new THREE.Vector2(0.245, 2.78),
        new THREE.Vector2(0.24, 2.9),
      ];
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        const a = t * Math.PI * 0.5;
        corkPoints.push(new THREE.Vector2(
          Math.max(0.001, Math.cos(a) * 0.24),
          2.9 + Math.sin(a) * 0.09,
        ));
      }
      const cork = addMesh(new THREE.LatheGeometry(corkPoints, 96), corkMaterial);
      cork.scale.z = 0.92;

      // Curved labels conforming to the oval front and back.
      const curvedLabel = (width: number, bottom: number, height: number, back: boolean) => {
        const segX = 56;
        const segY = 36;
        const positions: number[] = [];
        const uvs: number[] = [];
        const indices: number[] = [];
        for (let j = 0; j <= segY; j++) {
          for (let i = 0; i <= segX; i++) {
            const u = i / segX;
            const v = j / segY;
            const x = (u - 0.5) * width;
            const zFront = A * DEPTH * Math.sqrt(Math.max(0, 1 - (x / A) ** 2)) + 0.012;
            positions.push(back ? -x : x, bottom + v * height, back ? -zFront : zFront);
            uvs.push(u, v);
          }
        }
        for (let j = 0; j < segY; j++) {
          for (let i = 0; i < segX; i++) {
            const a = j * (segX + 1) + i;
            const b = a + 1;
            const c = a + segX + 1;
            const d = c + 1;
            if (back) indices.push(a, c, b, b, c, d);
            else indices.push(a, b, c, b, d, c);
          }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        return geometry;
      };

      const frontMaterial = new THREE.MeshPhysicalMaterial({
        transparent: true, roughness: 0.42, metalness: 0,
        clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.5,
        polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide,
      });
      const backMaterial = frontMaterial.clone();
      const frontLabel = addMesh(curvedLabel(1.27, 0.23, 1.52, false), frontMaterial);
      frontLabel.renderOrder = 4;
      const backLabel = addMesh(curvedLabel(0.96, 0.42, 1.1, true), backMaterial);
      backLabel.renderOrder = 4;

      const applyFlavour = () => {
        const front = frontCanvasRef.current;
        const back = backCanvasRef.current;
        if (front) {
          const texture = new THREE.CanvasTexture(front);
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
          const previous = frontMaterial.map;
          frontMaterial.map = texture;
          frontMaterial.needsUpdate = true;
          previous?.dispose();
        }
        if (back) {
          const texture = new THREE.CanvasTexture(back);
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
          const previous = backMaterial.map;
          backMaterial.map = texture;
          backMaterial.needsUpdate = true;
          previous?.dispose();
        }
        const tint = LIQUID[propsRef.current.flavourName] ?? "#9e2f16";
        liquidMaterial.color.set(tint);
        surfaceMaterial.color.set(tint).multiplyScalar(0.72);
        stateRef.current.velocity += 0.2;
        setReady(true);
      };
      applyRef.current = applyFlavour;
      applyFlavour();

      const resize = () => {
        const width = mount.clientWidth || 560;
        const height = mount.clientHeight || 700;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        stateRef.current.velocity += 0.2;
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(mount);

      let visible = true;
      const visibility = new IntersectionObserver((entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      });
      visibility.observe(mount);
      let needsRender = true;
      let frame = 0;
      let previous = performance.now();
      let uiTick = 0;
      const H = 3.0;
      const animate = (now: number) => {
        frame = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - previous) / 1000);
        previous = now;
        const state = stateRef.current;
        if (state.autoRotate) state.targetAngle += dt * 26;
        if (Math.abs(state.velocity) > 0.01) {
          state.targetAngle += state.velocity * dt;
          state.velocity *= Math.pow(0.12, dt);
        }
        const blend = 1 - Math.pow(0.0018, dt);
        let delta = ((state.targetAngle - state.angle + 540) % 360) - 180;
        if (state.autoRotate || Math.abs(state.velocity) > 1) delta = state.targetAngle - state.angle;
        state.angle += delta * blend;
        state.tilt += (state.targetTilt - state.tilt) * blend;
        state.distance += (state.targetDistance - state.distance) * blend;

        const moving =
          state.autoRotate ||
          Math.abs(state.velocity) > 0.05 ||
          Math.abs(delta) > 0.02 ||
          Math.abs(state.targetTilt - state.tilt) > 0.0005 ||
          Math.abs(state.targetDistance - state.distance) > 0.001;
        if (!visible || (!moving && !needsRender)) return;
        needsRender = moving;
        bottle.rotation.y = THREE.MathUtils.degToRad(state.angle);
        const elevation = THREE.MathUtils.degToRad(6 + state.tilt * 48);
        const lookY = H * 0.47;
        camera.position.set(0, lookY + Math.sin(elevation) * state.distance, Math.cos(elevation) * state.distance);
        camera.lookAt(0, lookY, 0);
        renderer.render(scene, camera);

        uiTick += dt;
        if (uiTick > 0.12) {
          uiTick = 0;
          setAngleUi(Math.round(((state.angle % 360) + 360) % 360));
          setTiltUi(Math.round(state.tilt * 100));
        }
      };
      frame = requestAnimationFrame(animate);

      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        visibility.disconnect();
        applyRef.current = null;
        const disposedMaterials = new Set<ThreeTypes.Material>();
        scene.traverse((object) => {
          const mesh = object as ThreeTypes.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          const materials = Array.isArray(mesh.material)
            ? mesh.material
            : mesh.material
              ? [mesh.material]
              : [];
          for (const material of materials) {
            if (disposedMaterials.has(material)) continue;
            disposedMaterials.add(material);
            const map = (material as ThreeTypes.MeshPhysicalMaterial).map;
            if (map && typeof map.dispose === "function") map.dispose();
            material.dispose();
          }
        });
        scene.environment?.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => { if (!disposed) setFailed(true); });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  const goTo = (angle: number, tilt: number) => {
    const state = stateRef.current;
    state.velocity = 0;
    state.autoRotate = false;
    setAutoRotate(false);
    const current = ((state.angle % 360) + 360) % 360;
    const delta = ((angle - current + 540) % 360) - 180;
    state.targetAngle = state.angle + delta;
    state.targetTilt = tilt;
  };

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<number | null>(null);
  const lastMove = useRef<{ x: number; time: number } | null>(null);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    lastMove.current = { x: event.clientX, time: performance.now() };
    stateRef.current.velocity = 0;
    if (stateRef.current.autoRotate) {
      stateRef.current.autoRotate = false;
      setAutoRotate(false);
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const previousPoint = pointers.current.get(event.pointerId);
    if (!previousPoint) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const state = stateRef.current;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchRef.current) {
        state.targetDistance = Math.max(4.8, Math.min(9.2, state.targetDistance * (pinchRef.current / distance)));
      }
      pinchRef.current = distance;
      return;
    }
    const dx = event.clientX - previousPoint.x;
    const dy = event.clientY - previousPoint.y;
    state.targetAngle += dx * 0.45;
    state.angle = state.targetAngle;
    state.targetTilt = Math.max(0, Math.min(1, state.targetTilt + dy / 320));
    const now = performance.now();
    if (lastMove.current && now > lastMove.current.time) {
      state.velocity = ((event.clientX - lastMove.current.x) * 0.45 * 1000) / (now - lastMove.current.time);
    }
    lastMove.current = { x: event.clientX, time: now };
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinchRef.current = null;
    const state = stateRef.current;
    state.velocity = Math.max(-260, Math.min(260, state.velocity));
  };

  const onWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const state = stateRef.current;
    state.targetDistance = Math.max(4.8, Math.min(9.2, state.targetDistance + Math.sign(event.deltaY) * 0.35));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const state = stateRef.current;
    if (event.key === "ArrowLeft") { event.preventDefault(); state.targetAngle -= 15; }
    else if (event.key === "ArrowRight") { event.preventDefault(); state.targetAngle += 15; }
    else if (event.key === "ArrowUp") { event.preventDefault(); state.targetTilt = Math.min(1, state.targetTilt + 0.1); }
    else if (event.key === "ArrowDown") { event.preventDefault(); state.targetTilt = Math.max(0, state.targetTilt - 0.1); }
  };

  const toggleAutoRotate = () => {
    if (!autoRotate && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = !autoRotate;
    stateRef.current.autoRotate = next;
    setAutoRotate(next);
  };

  return (
    <div className="can-viewer">
      <div
        className="can-viewer-stage"
        tabIndex={0}
        role="application"
        aria-label={`${props.label}. Drag to rotate the bottle in 3D. Scroll or pinch to zoom. Use arrow keys to rotate and tilt.`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onWheel={onWheel}
      >
        <div ref={mountRef} className="can-viewer-mount" aria-hidden="true" />
        {!ready && !failed && <p className="can-viewer-loading">Preparing the bottle…</p>}
        {failed && <p className="can-viewer-loading">The bottle viewer could not load on this device.</p>}
        <span className="can-viewer-badge">750 mL bottle · 10% alc./vol. · working size</span>
      </div>
      <div className="can-viewer-controls">
        <div className="can-viewer-presets" aria-label="Bottle views">
          <button type="button" onClick={() => goTo(0, 0.3)}>Front</button>
          <button type="button" onClick={() => goTo(90, 0.3)}>Side</button>
          <button type="button" onClick={() => goTo(180, 0.3)}>Back</button>
          <button type="button" onClick={() => goTo(0, 1)}>Top</button>
          <button type="button" onClick={toggleAutoRotate} aria-pressed={autoRotate}>
            {autoRotate ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {autoRotate ? "Pause" : "Rotate"}
          </button>
        </div>
        <label>
          <span><Rotate3d aria-hidden="true" /> Rotation {angleUi}°</span>
          <input
            type="range" min="0" max="360" value={angleUi}
            onChange={(event) => {
              const state = stateRef.current;
              state.velocity = 0;
              const current = ((state.angle % 360) + 360) % 360;
              const delta = ((Number(event.target.value) - current + 540) % 360) - 180;
              state.targetAngle = state.angle + delta;
            }}
            aria-label="Bottle rotation in degrees"
          />
        </label>
        <label>
          <span>Tilt to top</span>
          <input
            type="range" min="0" max="100" value={tiltUi}
            onChange={(event) => { stateRef.current.targetTilt = Number(event.target.value) / 100; }}
            aria-label="Bottle tilt"
          />
        </label>
        <p>
          Drag to turn the bottle. Drag down or use Top to see the cork. Scroll or pinch to zoom.
          Working size 750 mL at 10% alc./vol., bottle dimensions to confirm with the manufacturer.
        </p>
      </div>
    </div>
  );
}
