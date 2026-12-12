import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Pause, Play, Rotate3d } from "lucide-react";
import type * as ThreeTypes from "three";

export type CanViewerProps = {
  front: string;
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

/* ---- 355 mL: lifestyle-can design ----
 * Front composition measured from the home page lifestyle photograph
 * (can body fractions): tree mark 0.23-0.38, OAKEN 0.40-0.47,
 * faint descriptor line 0.52, botanical meadow 0.57-0.93, cream
 * breathing room above the tree and below the meadow.
 */
function seededRandom(seedStart: number) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function desaturate(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const grey = 0x8a8578;
  const mix = (a: number, b: number) => Math.round(a + (b - a) * amount);
  const r = mix((n >> 16) & 255, (grey >> 16) & 255);
  const g = mix((n >> 8) & 255, (grey >> 8) & 255);
  const b = mix(n & 255, grey & 255);
  return `rgb(${r},${g},${b})`;
}

function drawTreeMark(
  ctx: CanvasRenderingContext2D,
  centreX: number,
  top: number,
  height: number,
  seedStart: number,
) {
  const random = seededRandom(seedStart);
  const width = height * 0.98;
  const trunkBase = top + height;
  const canopyTop = top;
  const canopyBottom = top + height * 0.68;
  const ink = "rgba(38,66,48,";

  // Trunk: two converging fine lines with a slight taper.
  ctx.strokeStyle = `${ink}0.92)`;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.lineWidth = Math.max(1.6, height * 0.011);
    ctx.beginPath();
    ctx.moveTo(centreX + side * width * 0.034, trunkBase);
    ctx.quadraticCurveTo(
      centreX + side * width * 0.012,
      top + height * 0.8,
      centreX + side * width * 0.006,
      canopyBottom,
    );
    ctx.stroke();
  }

  // Branches fanning into the canopy.
  const branch = (x: number, y: number, angle: number, length: number, depth: number) => {
    if (depth === 0 || length < 4) return;
    const endX = x + Math.sin(angle) * length;
    const endY = y - Math.cos(angle) * length;
    ctx.strokeStyle = `${ink}${0.55 + depth * 0.1})`;
    ctx.lineWidth = Math.max(0.8, depth * height * 0.004);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.sin(angle) * length * 0.5 + (random() - 0.5) * 4,
      y - Math.cos(angle) * length * 0.55,
      endX,
      endY,
    );
    ctx.stroke();
    const spread = 0.32 + random() * 0.22;
    branch(endX, endY, angle - spread, length * (0.68 + random() * 0.14), depth - 1);
    branch(endX, endY, angle + spread, length * (0.68 + random() * 0.14), depth - 1);
    if (random() > 0.55) branch(endX, endY, angle + (random() - 0.5) * 0.2, length * 0.72, depth - 1);
  };
  branch(centreX, canopyBottom + height * 0.04, 0, height * 0.22, 4);

  // Canopy: hundreds of tiny leaf marks inside a teardrop silhouette,
  // denser toward the edge, airy in the middle, like the reference etching.
  const marks = Math.round(height * 4.2);
  for (let i = 0; i < marks; i++) {
    const t = random(); // 0 top .. 1 bottom of canopy
    const y = canopyTop + t * (canopyBottom - canopyTop);
    // Rounded oak profile: full at the top, widest upper-middle, tapering to trunk.
    const profile = [[0, 0.42], [0.15, 0.82], [0.35, 1], [0.6, 0.92], [0.82, 0.62], [1, 0.2]] as const;
    let shape = 0.2;
    for (let k = 1; k < profile.length; k++) {
      if (t <= profile[k]![0]) {
        const [t0, v0] = profile[k - 1]!;
        const [t1, v1] = profile[k]!;
        shape = v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
        break;
      }
    }
    const halfWidth = (width / 2) * shape;
    const edgeBias = Math.sign(random() - 0.5) * Math.pow(random(), 0.8);
    const x = centreX + edgeBias * halfWidth;
    const size = height * (0.016 + random() * 0.02);
    const angle = random() * Math.PI * 2;
    ctx.strokeStyle = `${ink}${0.5 + random() * 0.45})`;
    ctx.lineWidth = Math.max(0.9, height * 0.005);
    // Small three-stroke leaf cluster.
    for (let petal = -1; petal <= 1; petal++) {
      const a = angle + petal * 0.85;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(a) * size * 0.7,
        y + Math.sin(a) * size * 0.7 - size * 0.25,
        x + Math.cos(a) * size * 1.5,
        y + Math.sin(a) * size * 1.5,
      );
      ctx.stroke();
    }
    if (random() > 0.72) {
      ctx.fillStyle = `${ink}${0.45 + random() * 0.4})`;
      ctx.beginPath();
      ctx.arc(x + (random() - 0.5) * size * 2, y + (random() - 0.5) * size * 2, Math.max(0.9, size * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMeadow(ctx: CanvasRenderingContext2D) {
  const baseY = TEX_H * 0.928;
  const random = seededRandom(20261212);
  const layers = [
    { count: 170, colour: "126,138,104", alpha: 0.3, width: 1.4, tall: 0.66 },
    { count: 195, colour: "102,118,84", alpha: 0.44, width: 1.8, tall: 0.84 },
    { count: 175, colour: "70,90,60", alpha: 0.62, width: 2.2, tall: 1 },
  ];

  const leaf = (x: number, y: number, length: number, angle: number, colour: string, alpha: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = `rgba(${colour},${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.45, -length * 0.22, length, 0);
    ctx.quadraticCurveTo(length * 0.45, length * 0.2, 0, 0);
    ctx.fill();
    ctx.strokeStyle = `rgba(${colour},${Math.min(1, alpha + 0.18)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length * 0.96, 0);
    ctx.stroke();
    ctx.restore();
  };

  const plant = (layer: (typeof layers)[number]) => {
    const x = random() * TEX_W;
    const height = (TEX_H * 0.09 + Math.pow(random(), 1.9) * TEX_H * 0.225) * layer.tall;
    const topY = baseY - height;
    const lean = (random() - 0.5) * 130;
    const alpha = layer.alpha * (0.65 + random() * 0.55);
    const kind = random();

    // Stem, drawn three times for a seamless wrap.
    for (const offset of [-TEX_W, 0, TEX_W]) {
      ctx.strokeStyle = `rgba(${layer.colour},${alpha})`;
      ctx.lineWidth = layer.width * (0.7 + random() * 0.7);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + offset, baseY + 6);
      ctx.bezierCurveTo(
        x + offset + lean * 0.15, baseY - height * 0.38,
        x + offset + lean * 0.75, baseY - height * 0.72,
        x + offset + lean, topY,
      );
      ctx.stroke();

      // Leaves along the stem, larger and denser low down.
      const leafCount = 3 + Math.floor(random() * 6);
      for (let i = 0; i < leafCount; i++) {
        const t = 0.12 + (i / leafCount) * 0.8;
        const stemX = x + offset + lean * t * t;
        const stemY = baseY - height * t;
        const length = (20 + random() * 40) * (1.15 - t * 0.55) * layer.tall;
        const side = random() > 0.5 ? 1 : -1;
        leaf(stemX, stemY, length, side > 0 ? -0.5 - random() * 0.7 : Math.PI + 0.5 + random() * 0.7, layer.colour, alpha * (0.75 + random() * 0.4));
        if (random() > 0.45) {
          leaf(stemX, stemY, length * 0.72, side > 0 ? Math.PI + 0.4 + random() * 0.6 : -0.4 - random() * 0.6, layer.colour, alpha * 0.8);
        }
      }

      // Seed head: fine branching panicle with dots, or a bud cluster.
      if (kind > 0.42) {
        const headX = x + offset + lean;
        for (let b = 0; b < 7; b++) {
          const branchAngle = -Math.PI / 2 + (random() - 0.5) * 1.5;
          const branchLength = 22 + random() * 46;
          const endX = headX + Math.cos(branchAngle) * branchLength;
          const endY = topY + Math.sin(branchAngle) * branchLength;
          ctx.strokeStyle = `rgba(${layer.colour},${alpha * 0.85})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(headX, topY + 8);
          ctx.quadraticCurveTo(headX + (endX - headX) * 0.4, topY - 4, endX, endY);
          ctx.stroke();
          ctx.fillStyle = `rgba(${layer.colour},${Math.min(1, alpha + 0.15)})`;
          for (let d = 0; d < 4; d++) {
            ctx.beginPath();
            ctx.arc(endX + (random() - 0.5) * 14, endY + (random() - 0.5) * 14, 1.6 + random() * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (kind > 0.2) {
        // Grass blade sweeping from the base.
        ctx.strokeStyle = `rgba(${layer.colour},${alpha})`;
        ctx.lineWidth = layer.width * 1.15;
        ctx.beginPath();
        ctx.moveTo(x + offset, baseY + 6);
        ctx.quadraticCurveTo(
          x + offset + lean * 0.4, baseY - height * 0.62,
          x + offset + lean * 1.7, baseY - height * (0.72 + random() * 0.24),
        );
        ctx.stroke();
      }
    }
  };

  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) plant(layer);
  }

  // Low dense undergrowth so the band is solid at the base, wispy at top.
  for (let i = 0; i < 650; i++) {
    const x = random() * TEX_W;
    const y = baseY - Math.pow(random(), 2.2) * TEX_H * 0.13;
    const length = 13 + random() * 30;
    const angle = -0.4 - random() * 2.3;
    for (const offset of [-TEX_W, 0, TEX_W]) {
      leaf(x + offset, y, length, angle, random() > 0.5 ? "88,106,72" : "66,86,58", 0.32 + random() * 0.38);
    }
  }
}

async function build355LabelTexture(props: CanViewerProps): Promise<HTMLCanvasElement> {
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
  const deepGreen = "#264230";

  const ground = ctx.createLinearGradient(0, 0, 0, TEX_H);
  ground.addColorStop(0, "#efe3cb");
  ground.addColorStop(0.5, "#eadbbe");
  ground.addColorStop(1, "#e6d5b4");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  const grain = seededRandom(42);
  ctx.fillStyle = "rgba(120, 100, 70, 0.045)";
  for (let i = 0; i < 2600; i++) ctx.fillRect(grain() * TEX_W, grain() * TEX_H, 1.6, 1.6);

  // Meadow wraps the full circumference, lower band of the body.
  drawMeadow(ctx);

  const frontX = TEX_W * 0.25;
  const backX = TEX_W * 0.75;
  const flavourColour = desaturate(props.colour, 0.42);

  // Front, positions mapped from the lifestyle reference fractions.
  drawTreeMark(ctx, frontX, TEX_H * 0.19, TEX_H * 0.168, 7712);
  ctx.textAlign = "center";
  ctx.fillStyle = deepGreen;
  ctx.font = `${TEX_H * 0.1}px ${serif}`;
  drawSpaced(ctx, "OAKEN", frontX, TEX_H * 0.452, 14);
  // Descriptor at the faint small-text line position of the reference,
  // blend name below it, both fitted in the gap above the meadow.
  ctx.fillStyle = "rgba(64,72,58,0.68)";
  ctx.font = `500 ${TEX_H * 0.019}px ${sans}`;
  drawSpaced(ctx, "BOTANICAL SPARKLING", frontX, TEX_H * 0.5, 9);
  ctx.fillStyle = flavourColour;
  ctx.font = `${TEX_H * 0.037}px ${serif}`;
  drawSpaced(ctx, props.flavourName, frontX, TEX_H * 0.552, 12);
  ctx.fillStyle = "rgba(64,72,58,0.78)";
  ctx.font = `500 ${TEX_H * 0.0165}px ${sans}`;
  drawSpaced(ctx, props.ingredients.toUpperCase(), frontX, TEX_H * 0.972, 4);

  // Back, same minimal green-on-cream language.
  drawTreeMark(ctx, backX, TEX_H * 0.1, TEX_H * 0.105, 4411);
  ctx.fillStyle = deepGreen;
  ctx.font = `${TEX_H * 0.062}px ${serif}`;
  drawSpaced(ctx, "OAKEN", backX, TEX_H * 0.285, 9);
  ctx.fillStyle = "rgba(64,72,58,0.6)";
  ctx.font = `500 ${TEX_H * 0.017}px ${sans}`;
  drawSpaced(ctx, "BOTANICAL SPARKLING", backX, TEX_H * 0.318, 7);
  ctx.fillStyle = flavourColour;
  ctx.font = `600 ${TEX_H * 0.022}px ${sans}`;
  drawSpaced(ctx, props.flavourName, backX, TEX_H * 0.362, 9);
  ctx.fillStyle = deepGreen;
  ctx.font = `italic ${TEX_H * 0.034}px ${serif}`;
  ctx.fillText("Nature, with a little sparkle.", backX, TEX_H * 0.418);
  ctx.fillStyle = "rgba(64,72,58,0.8)";
  ctx.font = `500 ${TEX_H * 0.018}px ${sans}`;
  drawSpaced(ctx, props.ingredients.toUpperCase(), backX, TEX_H * 0.456, 4);
  ctx.fillText("Enjoy responsibly.", backX, TEX_H * 0.49);

  const zone = (x: number, y: number, w: number, h: number, caption: string) => {
    ctx.fillStyle = "rgba(240,231,210,0.82)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(58,78,52,0.45)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 6]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(58,78,52,0.65)";
    ctx.font = `600 20px ${sans}`;
    drawSpaced(ctx, caption, x + w / 2, y + 32, 3);
  };
  const zoneW = 500;
  const zoneX = backX - zoneW / 2;
  zone(zoneX, TEX_H * 0.53, zoneW, 118, "LEGAL COPY TO FINALISE");
  zone(zoneX, TEX_H * 0.53 + 140, zoneW * 0.58, 168, "NUTRITION");
  const barX = zoneX + zoneW * 0.64;
  const barW = zoneW * 0.36;
  const barY = TEX_H * 0.53 + 140;
  zone(barX, barY, barW, 168, "BARCODE");
  ctx.fillStyle = "rgba(43,43,38,0.8)";
  let bx = barX + 16;
  let barSeed = 7;
  while (bx < barX + barW - 20) {
    barSeed = (barSeed * 48271) % 2147483647;
    const bw = 2 + (barSeed % 5);
    if (barSeed % 3 !== 0) ctx.fillRect(bx, barY + 52, bw, 84);
    bx += bw + 3;
  }
  ctx.fillStyle = "rgba(64,72,58,0.8)";
  ctx.font = `500 ${TEX_H * 0.018}px ${sans}`;
  drawSpaced(ctx, "355 mL", backX, TEX_H * 0.982, 4);

  return canvas;
}

async function buildLabelTexture(props: CanViewerProps): Promise<HTMLCanvasElement> {
  if (props.size === "355") return build355LabelTexture(props);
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

      const matte = propsRef.current.size === "355";
      const labelMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, roughness: matte ? 0.52 : 0.38, metalness: 0.04,
        clearcoat: matte ? 0.28 : 0.65, clearcoatRoughness: matte ? 0.42 : 0.24,
        envMapIntensity: matte ? 0.42 : 0.55,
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
