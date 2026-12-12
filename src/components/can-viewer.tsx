import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Pause, Play, Rotate3d } from "lucide-react";
import type * as ThreeTypes from "three";

export type CanViewerProps = {
  front: string;
  back: string;
  illustration: string;
  flavourName: string;
  ingredients: string;
  colour: string;
  label: string;
  size: "250" | "355";
};

/*
 * Real WebGL can viewer (Three.js, lazy-loaded).
 * Label recreated as a high-resolution wrap texture from the locked reference
 * design, with layout parameters that differ per size because the 250 mL and
 * 355 mL cans have different proportions. Working dimensions, to confirm with
 * manufacturer: 250 mL approx. 53 x 134 mm; 355 mL approx. 58 x 145 mm.
 */

const TEX_W = 2048;
const TEX_H = 1344;
const CREAM = "#e8dcbf";
const FOREST = "#1e4634";
const INK = "#2b2b26";

type SizeSpec = {
  radius: number; height: number; diameterMm: number; heightMm: number;
  wordmark: number; descriptor: number; flavourSize: number;
  illustrationWidth: number; ingredientSize: number; panelWidth: number; topMargin: number;
};

const SPECS: Record<"250" | "355", SizeSpec> = {
  "250": { radius: 0.457, height: 2.31, diameterMm: 53, heightMm: 134, wordmark: 150, descriptor: 31, flavourSize: 104, illustrationWidth: 540, ingredientSize: 34, panelWidth: 720, topMargin: 46 },
  "355": { radius: 0.5, height: 2.5, diameterMm: 58, heightMm: 145, wordmark: 164, descriptor: 34, flavourSize: 118, illustrationWidth: 525, ingredientSize: 38, panelWidth: 800, topMargin: 40 },
};

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function drawSpaced(ctx: CanvasRenderingContext2D, text: string, centreX: number, y: number, spacing: number) {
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

async function buildLabelTexture(props: CanViewerProps): Promise<HTMLCanvasElement> {
  const spec = SPECS[props.size];
  const illustration = await loadImage(props.illustration);
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('100px "Instrument Serif"'),
        document.fonts.load('italic 100px "Instrument Serif"'),
        document.fonts.load('600 40px "DM Sans"'),
        document.fonts.load('500 40px "DM Sans"'),
      ]),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
  } catch { /* fallbacks fine */ }

  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d")!;
  const serif = '"Instrument Serif", Georgia, serif';
  const sans = '"DM Sans", Helvetica, Arial, sans-serif';

  const ground = ctx.createLinearGradient(0, 0, 0, TEX_H);
  ground.addColorStop(0, "#eee2c8");
  ground.addColorStop(0.55, CREAM);
  ground.addColorStop(1, "#e2d3b2");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  let seed = 42;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = "rgba(120, 100, 70, 0.05)";
  for (let i = 0; i < 2600; i++) ctx.fillRect(random() * TEX_W, random() * TEX_H, 1.6, 1.6);

  const frontX = TEX_W * 0.25;
  const backX = TEX_W * 0.75;

  const header = (centreX: number, scale: number, top: number) => {
    ctx.fillStyle = FOREST;
    ctx.textAlign = "center";
    ctx.font = `${spec.wordmark * scale}px ${serif}`;
    drawSpaced(ctx, "OAKEN", centreX, top + spec.wordmark * scale, 6 * scale);
    ctx.fillStyle = INK;
    ctx.font = `500 ${spec.descriptor * scale}px ${sans}`;
    drawSpaced(ctx, "BOTANICAL SPARKLING", centreX, top + spec.wordmark * scale + spec.descriptor * scale * 1.7, 7 * scale);
    ctx.strokeStyle = "rgba(43,43,38,0.45)";
    ctx.lineWidth = 1.6;
    const ruleY = top + spec.wordmark * scale + spec.descriptor * scale * 2.25;
    ctx.beginPath();
    ctx.moveTo(centreX - spec.panelWidth * 0.34 * scale, ruleY);
    ctx.lineTo(centreX + spec.panelWidth * 0.34 * scale, ruleY);
    ctx.stroke();
    return ruleY;
  };

  // Front
  {
    const ruleY = header(frontX, 1, spec.topMargin);
    ctx.fillStyle = props.colour;
    ctx.font = `${spec.flavourSize}px ${serif}`;
    ctx.textAlign = "center";
    drawSpaced(ctx, props.flavourName, frontX, ruleY + spec.flavourSize * 1.28, 4);
    const illW = spec.illustrationWidth;
    const illH = (illustration.height / illustration.width) * illW;
    const illY = ruleY + spec.flavourSize * 1.55;
    ctx.drawImage(illustration, frontX - illW / 2, illY, illW, illH);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(illustration, frontX - illW / 2, illY, illW, illH);
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK;
    ctx.font = `600 ${spec.ingredientSize}px ${sans}`;
    props.ingredients.split("·").map((p) => p.trim().toUpperCase()).forEach((line, i) => {
      drawSpaced(ctx, line, frontX, illY + illH + 52 + i * spec.ingredientSize * 1.38, 5);
    });
  }

  // Back
  {
    const ruleY = header(backX, 0.82, spec.topMargin + 6);
    ctx.fillStyle = props.colour;
    ctx.font = `${spec.flavourSize * 0.82}px ${serif}`;
    ctx.textAlign = "center";
    drawSpaced(ctx, props.flavourName, backX, ruleY + spec.flavourSize * 1.12, 4);
    ctx.fillStyle = INK;
    ctx.font = `italic ${spec.flavourSize * 0.52}px ${serif}`;
    ctx.fillText("Nature, with", backX, ruleY + spec.flavourSize * 1.95);
    ctx.fillText("a little sparkle.", backX, ruleY + spec.flavourSize * 2.55);
    ctx.font = `500 ${spec.ingredientSize * 0.9}px ${sans}`;
    ctx.fillText("Enjoy responsibly.", backX, ruleY + spec.flavourSize * 3.15);

    const zone = (x: number, y: number, w: number, h: number, caption: string) => {
      ctx.strokeStyle = "rgba(43,43,38,0.4)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 6]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(43,43,38,0.55)";
      ctx.font = `600 21px ${sans}`;
      drawSpaced(ctx, caption, x + w / 2, y + 34, 3);
    };
    const zoneW = spec.panelWidth * 0.62;
    const zoneX = backX - zoneW / 2;
    let zoneY = ruleY + spec.flavourSize * 3.55;
    zone(zoneX, zoneY, zoneW, 150, "LEGAL COPY TO FINALISE");
    zoneY += 176;
    zone(zoneX, zoneY, zoneW * 0.58, 190, "NUTRITION");
    const barX = zoneX + zoneW * 0.64;
    const barW = zoneW * 0.36;
    zone(barX, zoneY, barW, 190, "BARCODE");
    ctx.fillStyle = "rgba(43,43,38,0.8)";
    let bx = barX + 18;
    let barSeed = 7;
    while (bx < barX + barW - 22) {
      barSeed = (barSeed * 48271) % 2147483647;
      const bw = 2 + (barSeed % 5);
      if (barSeed % 3 !== 0) ctx.fillRect(bx, zoneY + 58, bw, 96);
      bx += bw + 3;
    }
    ctx.font = `500 ${spec.ingredientSize * 0.82}px ${sans}`;
    ctx.fillStyle = "rgba(43,43,38,0.75)";
    drawSpaced(ctx, `${props.size} mL`, backX, TEX_H - 52, 4);
  }

  // Sides
  for (const sideX of [0, TEX_W / 2, TEX_W]) {
    ctx.save();
    ctx.translate(sideX, TEX_H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = FOREST;
    ctx.font = `${spec.wordmark * 0.42}px ${serif}`;
    ctx.textAlign = "center";
    drawSpaced(ctx, "OAKEN", 0, -26, 10);
    ctx.fillStyle = props.colour;
    ctx.font = `${spec.flavourSize * 0.4}px ${serif}`;
    drawSpaced(ctx, props.flavourName, 0, 42, 8);
    ctx.restore();

    ctx.save();
    ctx.translate(sideX, TEX_H * 0.2);
    ctx.strokeStyle = props.colour;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 90);
    ctx.quadraticCurveTo(6, 0, 0, -90);
    ctx.stroke();
    ctx.fillStyle = props.colour;
    for (let i = 0; i < 5; i++) {
      const y = -64 + i * 34;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(0, y);
        ctx.rotate(dir * 0.7);
        ctx.beginPath();
        ctx.ellipse(dir * 20, 0, 21, 7, dir * 0.35, 0, Math.PI * 2);
        ctx.globalAlpha = 0.75;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  return canvas;
}

type ViewerState = {
  angle: number; tilt: number; distance: number;
  targetAngle: number; targetTilt: number; targetDistance: number;
  velocity: number; autoRotate: boolean;
};

export function CanViewer(props: CanViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<ViewerState>({
    angle: -18, tilt: 0.32, distance: 6.4,
    targetAngle: -18, targetTilt: 0.32, targetDistance: 6.4,
    velocity: 0, autoRotate: false,
  });
  const [angleUi, setAngleUi] = useState(342);
  const [tiltUi, setTiltUi] = useState(32);
  const [autoRotate, setAutoRotate] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const propsRef = useRef(props);
  propsRef.current = props;
  const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const applyTextureRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    buildLabelTexture(props)
      .then((canvas) => {
        if (cancelled) return;
        textureCanvasRef.current = canvas;
        applyTextureRef.current?.();
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.illustration, props.flavourName, props.size, props.colour, props.ingredients]);

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (disposed || !mountRef.current) return;
      const mount = mountRef.current;
      const spec = SPECS[propsRef.current.size];

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.94;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.55;

      const camera = new THREE.PerspectiveCamera(31, 4 / 5, 0.1, 60);

      const key = new THREE.DirectionalLight(0xfff2e0, 1.7);
      key.position.set(1.4, 6.4, 3.2);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.radius = 7;
      key.shadow.bias = -0.0004;
      key.shadow.camera.left = -2.4;
      key.shadow.camera.right = 2.4;
      key.shadow.camera.top = 4;
      key.shadow.camera.bottom = -1;
      scene.add(key);
      const rimLight = new THREE.DirectionalLight(0xdfe8ff, 0.9);
      rimLight.position.set(-4, 2.5, -3.5);
      scene.add(rimLight);

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.ShadowMaterial({ opacity: 0.09 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      const can = new THREE.Group();
      scene.add(can);
      const R = spec.radius;
      const H = spec.height;
      const bodyTop = H * 0.885;
      const bodyBottom = H * 0.016;

      const labelMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, roughness: 0.38, metalness: 0.04,
        clearcoat: 0.65, clearcoatRoughness: 0.24, envMapIntensity: 0.55,
      });
      const creamMaterial = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(CREAM), roughness: 0.4, metalness: 0.04,
        clearcoat: 0.6, clearcoatRoughness: 0.26, envMapIntensity: 0.55,
      });
      const aluminium = new THREE.MeshStandardMaterial({
        color: 0xc9cdcb, metalness: 1, roughness: 0.27, envMapIntensity: 1.5,
      });
      const aluminiumDark = new THREE.MeshStandardMaterial({
        color: 0xb9beba, metalness: 1, roughness: 0.46, envMapIntensity: 1.1,
      });

      const addMesh = (geometry: ThreeTypes.BufferGeometry, material: ThreeTypes.Material) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        can.add(mesh);
        return mesh;
      };

      const body = addMesh(
        new THREE.CylinderGeometry(R, R, bodyTop - bodyBottom, 160, 1, true),
        labelMaterial,
      );
      body.position.y = (bodyTop + bodyBottom) / 2;

      const shoulderPoints: ThreeTypes.Vector2[] = [new THREE.Vector2(R, bodyTop - 0.02)];
      const steps = 26;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ease = t * t * (3 - 2 * t);
        shoulderPoints.push(new THREE.Vector2(
          R + (R * 0.84 - R) * ease,
          bodyTop + (H - 0.055 - bodyTop) * t,
        ));
      }
      shoulderPoints.push(new THREE.Vector2(R * 0.84, H - 0.028));
      addMesh(new THREE.LatheGeometry(shoulderPoints, 160), creamMaterial);

      addMesh(new THREE.LatheGeometry([
        new THREE.Vector2(0.001, 0.028),
        new THREE.Vector2(R * 0.62, 0.028),
        new THREE.Vector2(R * 0.86, 0.012),
        new THREE.Vector2(R * 0.97, 0.004),
        new THREE.Vector2(R, 0.02),
        new THREE.Vector2(R, bodyBottom + 0.02),
      ], 160), creamMaterial);

      const rimRing = addMesh(new THREE.TorusGeometry(R * 0.84, 0.016, 24, 140), aluminium);
      rimRing.rotation.x = Math.PI / 2;
      rimRing.position.y = H - 0.012;

      const lidCanvas = document.createElement("canvas");
      lidCanvas.width = 512;
      lidCanvas.height = 512;
      const lidCtx = lidCanvas.getContext("2d")!;
      lidCtx.fillStyle = "#c7cbc9";
      lidCtx.fillRect(0, 0, 512, 512);
      let lidSeed = 11;
      for (let r = 8; r < 360; r += 2) {
        lidSeed = (lidSeed * 48271) % 2147483647;
        const shade = 178 + (lidSeed % 42);
        lidCtx.strokeStyle = `rgba(${shade},${shade + 3},${shade + 1},0.5)`;
        lidCtx.lineWidth = 1.4;
        lidCtx.beginPath();
        lidCtx.arc(256, 256, r, 0, Math.PI * 2);
        lidCtx.stroke();
      }
      const lidTexture = new THREE.CanvasTexture(lidCanvas);
      lidTexture.colorSpace = THREE.SRGBColorSpace;
      lidTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const lidTop = new THREE.MeshStandardMaterial({
        map: lidTexture, metalness: 0.92, roughness: 0.38, envMapIntensity: 1.35,
      });
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(R * 0.835, R * 0.835, 0.016, 140),
        [aluminium, lidTop, aluminium],
      );
      lid.castShadow = true;
      lid.receiveShadow = true;
      can.add(lid);
      lid.position.y = H - 0.03;

      for (const [ringRadius, tube] of [[R * 0.68, 0.006], [R * 0.52, 0.005]] as const) {
        const ring = addMesh(new THREE.TorusGeometry(ringRadius, tube, 12, 120), aluminiumDark);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = H - 0.02;
      }

      const tabShape = new THREE.Shape();
      const tabW = R * 0.42;
      const tabL = R * 0.78;
      tabShape.moveTo(-tabW / 2, -tabL / 2 + tabW / 2);
      tabShape.absarc(0, -tabL / 2 + tabW / 2, tabW / 2, Math.PI, 0, true);
      tabShape.lineTo(tabW / 2, tabL / 2 - tabW / 2);
      tabShape.absarc(0, tabL / 2 - tabW / 2, tabW / 2, 0, Math.PI, true);
      tabShape.closePath();
      const tabHole = new THREE.Path();
      tabHole.absarc(0, tabL * 0.26, tabW * 0.3, 0, Math.PI * 2, true);
      tabShape.holes.push(tabHole);
      const tab = addMesh(new THREE.ExtrudeGeometry(tabShape, {
        depth: 0.012, bevelEnabled: true, bevelThickness: 0.004,
        bevelSize: 0.004, bevelSegments: 2, curveSegments: 36,
      }), aluminiumDark);
      tab.rotation.x = -Math.PI / 2;
      tab.position.set(0, H - 0.01, -R * 0.08);

      const rivet = addMesh(new THREE.CylinderGeometry(R * 0.085, R * 0.095, 0.02, 40), aluminiumDark);
      rivet.position.set(0, H - 0.012, -R * 0.3);

      const applyTexture = () => {
        const canvas = textureCanvasRef.current;
        if (!canvas) return;
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.offset.x = 0.25;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const previous = labelMaterial.map;
        labelMaterial.map = texture;
        labelMaterial.needsUpdate = true;
        previous?.dispose();
        stateRef.current.velocity += 0.2;
        setReady(true);
      };
      applyTextureRef.current = applyTexture;
      applyTexture();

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
        can.rotation.y = THREE.MathUtils.degToRad(state.angle);
        const elevation = THREE.MathUtils.degToRad(7 + state.tilt * 46);
        const lookY = H * 0.48;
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
        applyTextureRef.current = null;
        scene.traverse((object) => {
          const mesh = object as ThreeTypes.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          const material = mesh.material as ThreeTypes.MeshPhysicalMaterial | undefined;
          if (material) {
            material.map?.dispose();
            material.dispose();
          }
        });
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => { if (!disposed) setFailed(true); });

    return () => {
      disposed = true;
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.size]);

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
        state.targetDistance = Math.max(4.4, Math.min(8.6, state.targetDistance * (pinchRef.current / distance)));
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
    state.targetDistance = Math.max(4.4, Math.min(8.6, state.targetDistance + Math.sign(event.deltaY) * 0.35));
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

  const spec = SPECS[props.size];

  return (
    <div className="can-viewer">
      <div
        className="can-viewer-stage"
        tabIndex={0}
        role="application"
        aria-label={`${props.label}. Drag to rotate the can in 3D. Scroll or pinch to zoom. Use arrow keys to rotate and tilt.`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onWheel={onWheel}
      >
        <div ref={mountRef} className="can-viewer-mount" aria-hidden="true" />
        {!ready && !failed && <p className="can-viewer-loading">Preparing the can…</p>}
        {failed && <img className="can-viewer-fallback" src={props.front} alt={props.label} />}
        <span className="can-viewer-badge">
          {props.size} mL · {spec.diameterMm} × {spec.heightMm} mm working size
        </span>
      </div>
      <div className="can-viewer-controls">
        <div className="can-viewer-presets" aria-label="Can views">
          <button type="button" onClick={() => goTo(0, 0.32)}>Front</button>
          <button type="button" onClick={() => goTo(90, 0.32)}>Side</button>
          <button type="button" onClick={() => goTo(180, 0.32)}>Back</button>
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
            aria-label="Can rotation in degrees"
          />
        </label>
        <label>
          <span>Tilt to top</span>
          <input
            type="range" min="0" max="100" value={tiltUi}
            onChange={(event) => { stateRef.current.targetTilt = Number(event.target.value) / 100; }}
            aria-label="Can tilt"
          />
        </label>
        <p>
          Drag to turn the can. Drag down or use Top to see the lid. Scroll or pinch to zoom.
          Working dimensions {spec.diameterMm} mm diameter by {spec.heightMm} mm tall, to confirm
          with the manufacturer.
        </p>
      </div>
    </div>
  );
}
