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
  "250": { radius: 0.457, height: 2.31, diameterMm: 53, heightMm: 134, wordmark: 138, descriptor: 29, flavourSize: 112, illustrationWidth: 545, ingredientSize: 27, panelWidth: 720, topMargin: 92 },
  "355": { radius: 0.5, height: 2.5, diameterMm: 58, heightMm: 145, wordmark: 146, descriptor: 31, flavourSize: 118, illustrationWidth: 575, ingredientSize: 29, panelWidth: 760, topMargin: 92 },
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

/* Draw letter-spaced text scaled horizontally to an exact target width in
 * texture pixels, so wordmark/descriptor widths match the reference photo
 * proportions regardless of which serif/sans actually loaded. Optional
 * stroke pass adds the weight the photo type carries. */
function drawSpacedFit(
  ctx: CanvasRenderingContext2D,
  text: string,
  centreX: number,
  y: number,
  spacing: number,
  targetWidth: number,
  strokeWidth = 0,
) {
  let total = -spacing;
  for (const ch of text) total += ctx.measureText(ch).width + spacing;
  ctx.save();
  ctx.translate(centreX, 0);
  ctx.scale(targetWidth / total, 1);
  if (strokeWidth > 0) {
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineJoin = "round";
    let x = -total / 2;
    ctx.textAlign = "left";
    for (const ch of text) {
      ctx.strokeText(ch, x, y);
      x += ctx.measureText(ch).width + spacing;
    }
  }
  drawSpaced(ctx, text, 0, y, spacing);
  ctx.restore();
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

async function buildLabelTexture(props: CanViewerProps): Promise<HTMLCanvasElement> {
  const spec = SPECS[props.size];
  const is355 = props.size === "355";
  const volume = props.size;
  // The 355 replicates the finished 250 design, appropriated to its
  // wider face (58 mm against 53 mm, about 9% more circumference):
  // type and illustration widths open out about 6%, the illustration
  // height and vertical gaps compress slightly for the shorter
  // relative height, and the back grid widens its centre column.
  // Every factor is 1 for the 250, so that can is unchanged.
  const typeScale = is355 ? 1.06 : 1;
  const illScale = is355 ? 1.05 : 1;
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

  /* Can label measured from the right-hand can photography
   * (bloom.webp, can body x 128-392, cream body y 182-775 of 512x1024).
   * Photo fractions of can width / cream body height: OAKEN width 0.80,
   * cap height 0.074, baseline 0.159; descriptor width 0.84, baseline
   * 0.212; rule width 0.64 at 0.236; blend width 0.61-0.78, cap height
   * 0.066, baseline 0.337; illustration width 0.81-0.87, height 0.40,
   * top 0.376, bottom 0.781; ingredients cap height 0.025 of body
   * (0.057 of can width), longest line 0.57 of can width, baselines
   * 0.862 / 0.904 / 0.946. Texture widths convert projected fractions
   * to wrap arc (arc = 2048 * 2*asin(fraction) / 2pi), then everything
   * is scaled about 8% quieter than the photo per user feedback that
   * the 3D elements felt oversized, holding more cream breathing space.
   * The extracted illustration asset is taller than the photo artwork,
   * so it is drawn into the measured photo box (wide, shorter) rather
   * than at its native aspect, which was making the flower dominate.
   * Colour change from photo: exposed aluminium shoulder is blend
   * colour (geometry material, lid stays silver), slim blend band low
   * at the very bottom above the silver base rim. */
  ctx.fillStyle = desaturate(props.colour, 0.05);
  ctx.fillRect(0, TEX_H * 0.978, TEX_W, TEX_H * 0.022);

  const frontX = TEX_W * 0.25;
  const backX = TEX_W * 0.75;
  const deepGreen = "#173d2a";
  const blendWidths: Record<string, number> = { BLOOM: 455, SUNWILD: 555, ROOT: 410 };
  const illustrationWidths: Record<string, number> = { BLOOM: 720, SUNWILD: 655, ROOT: 700 };

  const header = (centreX: number, scale: number, oakenBaseline: number) => {
    ctx.textAlign = "center";
    ctx.fillStyle = deepGreen;
    ctx.font = `${138 * scale}px ${serif}`;
    drawSpacedFit(ctx, "OAKEN", centreX, oakenBaseline, 8 * scale, 565 * scale, 2.6 * scale);
    ctx.fillStyle = "#2e2a24";
    ctx.font = `600 ${36 * scale}px ${sans}`;
    drawSpacedFit(
      ctx, "BOTANICAL SPARKLING", centreX, oakenBaseline + 68 * scale,
      5 * scale, 610 * scale, 1 * scale,
    );
    const ruleY = oakenBaseline + 104 * scale;
    ctx.strokeStyle = "rgba(90,70,50,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(centreX - 210 * scale, ruleY);
    ctx.lineTo(centreX + 210 * scale, ruleY);
    ctx.stroke();
    return ruleY;
  };

  const blendName = (centreX: number, scale: number, baseline: number) => {
    ctx.fillStyle = props.colour;
    ctx.textAlign = "center";
    ctx.font = `${116 * scale}px ${serif}`;
    drawSpacedFit(
      ctx, props.flavourName, centreX, baseline, 4 * scale,
      (blendWidths[props.flavourName] ?? 435) * scale, 2 * scale,
    );
  };

  const ingredientLines = (centreX: number, firstBaseline: number, scale = 1) => {
    // Small and quiet, as in the right-hand photo: the longest line
    // spans well under half the can width, much narrower than OAKEN
    // and the blend name above. Set in the full blend colour, the
    // same colour as the blend name, a touch thicker but still small.
    ctx.fillStyle = props.colour;
    ctx.textAlign = "center";
    ctx.font = `600 ${30 * scale}px ${sans}`;
    props.ingredients
      .split("·")
      .map((part) => part.trim().toUpperCase())
      .forEach((line, index) => {
        drawSpaced(ctx, line, centreX, firstBaseline + index * 44 * scale, 3.5 * scale);
      });
  };

  // Front
  {
    header(frontX, typeScale, TEX_H * (is355 ? 0.15 : 0.155));
    blendName(frontX, typeScale, TEX_H * (is355 ? 0.322 : 0.33));
    const illW = (illustrationWidths[props.flavourName] ?? 605) * illScale;
    const illH = TEX_H * (is355 ? 0.39 : 0.4);
    const illY = TEX_H * (is355 ? 0.358 : 0.365);
    // Colour pop matched to the right-hand can photography: the
    // extracted illustration is flat-field corrected and reads muted
    // on cream, so saturation, contrast and depth are lifted per
    // flavour until the hibiscus burgundy, pineapple gold and root
    // terracotta carry the same intensity as the photo, without
    // clipping or a halo at the transparent edges.
    const pop: Record<string, string> = {
      BLOOM: "saturate(1.35) contrast(1.28) brightness(0.8)",
      SUNWILD: "saturate(1.42) contrast(1.24) brightness(0.83)",
      ROOT: "saturate(1.32) contrast(1.26) brightness(0.78)",
    };
    ctx.filter = pop[props.flavourName] ?? "saturate(1.65) contrast(1.2)";
    ctx.drawImage(illustration, frontX - illW / 2, illY, illW, illH);
    ctx.globalAlpha = 0.42;
    ctx.drawImage(illustration, frontX - illW / 2, illY, illW, illH);
    ctx.globalAlpha = 1;
    ctx.filter = "none";
    // Centred in the gap between the illustration bottom (0.765) and
    // the alcohol line (baseline 0.955): block centre at 0.848, so
    // the first of three baselines (44px apart) sits at 0.815.
    ingredientLines(frontX, TEX_H * (is355 ? 0.808 : 0.815), is355 ? 1.08 : 1);
    // Alcohol statement and net quantity, centred below ingredients,
    // above the bottom blend band.
    ctx.fillStyle = "#2e2a24";
    ctx.textAlign = "center";
    ctx.font = `600 ${is355 ? 36 : 34}px ${sans}`;
    drawSpaced(ctx, `5% ALC./VOL. · ${volume} ML`, frontX, TEX_H * 0.955, 4);
  }

  // Back: layout replicated from the user's reference can photograph,
  // set on a strict grid so nothing runs over anything else.
  // No OAKEN logo, tree or wordmark lockup on the back. The name and
  // flavour stay only as vertical side-panel text (drawn below).
  // Grid (texture px, back centre 1536): ingredients columns x 1252
  // and 1288, centre column (nutrition, warning, barcode) x 1320 to
  // 1720, barcode numbers x 1694, manufacturer columns x 1760 and
  // 1796. Vertical text is fitted to its segment length so paired
  // EN/FR columns start and end together and never cross into the
  // recycle block, barcode or bottom legal lines. Values, formula,
  // manufacturer and barcode are placeholders to confirm.
  {
    const dark = "#1c1c1a";
    // Faint bubble artwork on the far sides only, clear of every text
    // column, as in the reference.
    ctx.strokeStyle = desaturate(props.colour, 0.45);
    ctx.globalAlpha = 0.3;
    const bubbles: Array<[number, number, number]> = [
      [1108, 300, 34], [1096, 560, 52], [1112, 860, 28], [1104, 1120, 44],
      [1964, 300, 44], [1976, 620, 30], [1958, 920, 54], [1968, 1180, 32],
    ];
    for (const [bx, by, br] of bubbles) {
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx - br * 0.35, by - br * 0.35, br * 0.28, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Top colour extension: no blend name at the top. The blend
    // colour segment follows the best served cold text, English and
    // French, centred on the back panel, with comfortable padding
    // inside the segment before the English start and after the
    // French end so the text never touches the colour edges.
    const servedCold = "Best served cold · Servir bien frais";
    ctx.font = `600 22px ${sans}`;
    const servedColdWidth = ctx.measureText(servedCold).width;
    const servedColdPad = 42; // roughly two character widths each side
    ctx.fillStyle = desaturate(props.colour, 0.18);
    ctx.fillRect(
      backX - servedColdWidth / 2 - servedColdPad, 0,
      servedColdWidth + servedColdPad * 2, 66,
    );
    ctx.fillStyle = "#f4ecd8";
    ctx.textAlign = "center";
    ctx.fillText(servedCold, backX, 42);

    // Vertical text fitted to an exact segment length: font size
    // scales so the string spans maxLength, paired columns align at
    // both ends, and nothing spills past its segment.
    const verticalFit = (
      text: string, x: number, centreY: number, maxLength: number,
      baseSize: number, weight: number, fill: string, spacing = 0,
    ) => {
      ctx.font = `${weight} ${baseSize}px ${sans}`;
      let width = -spacing;
      for (const ch of text) width += ctx.measureText(ch).width + spacing;
      const size = baseSize * Math.min(1.2, Math.max(0.62, maxLength / width));
      ctx.save();
      ctx.translate(x, centreY);
      ctx.rotate(-Math.PI / 2); // reads bottom to top, as the reference
      ctx.font = `${weight} ${size}px ${sans}`;
      ctx.fillStyle = fill;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (spacing > 0) drawSpaced(ctx, text, 0, 0, spacing * (size / baseSize));
      else ctx.fillText(text, 0, 0);
      ctx.restore();
      ctx.textBaseline = "alphabetic";
    };

    // Vertical text at one fixed size, condensed along its length
    // like the reference can's narrow legal columns. Ingredients and
    // manufacturing share this exact size and weight so neither reads
    // larger than the other.
    const verticalFixed = (
      text: string, x: number, centreY: number,
      size: number, weight: number, fill: string,
    ) => {
      ctx.save();
      ctx.translate(x, centreY);
      ctx.rotate(-Math.PI / 2); // reads bottom to top, as the reference
      ctx.scale(0.8, 1);
      ctx.font = `${weight} ${size}px ${sans}`;
      ctx.fillStyle = fill;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 0, 0);
      ctx.restore();
      ctx.textBaseline = "alphabetic";
    };
    // Semibold dark charcoal: noticeable, a little thick, not heavy
    // black. Same size for ingredients and manufacturing details.
    const legalSize = is355 ? 23 : 22;
    const legalWeight = 600;
    const legalFill = "#262622";

    // Nutrition Facts box, upper centre column.
    const boxX = is355 ? 1305 : 1320;
    const boxY = 86;
    const boxW = is355 ? 430 : 400;
    const boxH = 540;
    ctx.fillStyle = "#fdfcf8";
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.fillStyle = dark;
    ctx.textAlign = "left";
    let ny = boxY + 52;
    ctx.font = `800 44px ${sans}`;
    ctx.fillText("Nutrition Facts", boxX + 14, ny);
    ny += 30;
    ctx.font = `700 25px ${sans}`;
    ctx.fillText("Valeur nutritive", boxX + 14, ny);
    ny += 30;
    ctx.font = `500 24px ${sans}`;
    ctx.fillText(`Serving size  1 can (${volume} mL)`, boxX + 14, ny);
    ny += 25;
    ctx.font = `500 22px ${sans}`;
    ctx.fillText(`Portion  1 canette (${volume} mL)`, boxX + 14, ny);
    ny += 14;
    ctx.fillRect(boxX + 12, ny, boxW - 24, 15);
    ny += 36;
    ctx.font = `500 20px ${sans}`;
    ctx.fillText("Amount per serving / Teneur par portion", boxX + 14, ny);
    ny += 42;
    ctx.font = `800 44px ${sans}`;
    ctx.fillText("Calories", boxX + 14, ny);
    ctx.textAlign = "right";
    ctx.fillText("—", boxX + boxW - 18, ny);
    ctx.textAlign = "left";
    ny += 14;
    ctx.fillRect(boxX + 12, ny, boxW - 24, 6);
    ny += 28;
    ctx.font = `600 19px ${sans}`;
    ctx.textAlign = "right";
    ctx.fillText("% Daily Value* / % valeur quotidienne*", boxX + boxW - 14, ny);
    ctx.textAlign = "left";
    const rows: Array<[string, string]> = [
      ["Fat / Lipides", "— g"],
      ["Sodium", "— mg"],
      ["Carbohydrate / Glucides", "— g"],
      ["Sugars / Sucres", "— g"],
      ["Protein / Protéines", "— g"],
    ];
    for (const [label, value] of rows) {
      ny += 12;
      ctx.fillRect(boxX + 12, ny, boxW - 24, 1.6);
      ny += 29;
      ctx.font = `700 23px ${sans}`;
      ctx.fillText(label, boxX + 14, ny);
      ctx.font = `500 23px ${sans}`;
      ctx.textAlign = "right";
      ctx.fillText(`${value}   —%`, boxX + boxW - 14, ny);
      ctx.textAlign = "left";
    }
    ny += 14;
    ctx.fillRect(boxX + 12, ny, boxW - 24, 12);
    ny += 30;
    ctx.font = `500 20px ${sans}`;
    ctx.fillText("*Values to confirm. / Valeurs à confirmer.", boxX + 14, ny);

    // Ingredients, vertical EN/FR columns left of the nutrition box,
    // all caps as in the reference, at the shared legal size.
    verticalFixed(
      "INGREDIENTS: FULL LIST, FORMULA AND ALLERGENS TO CONFIRM.",
      (is355 ? 1278 : 1288), boxY + boxH / 2, legalSize, legalWeight, legalFill,
    );
    verticalFixed(
      "INGRÉDIENTS : LISTE COMPLÈTE ET ALLERGÈNES À CONFIRMER.",
      (is355 ? 1240 : 1252), boxY + boxH / 2, legalSize, legalWeight, legalFill,
    );

    // Manufacturer, vertical EN/FR columns down the right side at
    // the same size and weight as the ingredients, centred on the
    // panel height, aligned with the top of the nutrition box and
    // the bottom of the barcode.
    const panelTop = boxY;
    const panelBottom = 1128;
    verticalFixed(
      "Produced and distributed by [company, address, city, province to confirm] · Lot code to confirm",
      (is355 ? 1785 : 1760), (panelTop + panelBottom) / 2, legalSize, legalWeight, legalFill,
    );
    verticalFixed(
      "Produit et distribué par [entreprise, adresse, ville, province à confirmer] · Code de lot à confirmer",
      (is355 ? 1823 : 1796), (panelTop + panelBottom) / 2, legalSize, legalWeight, legalFill,
    );

    // Pregnancy warning, boxed in the centre column between the
    // nutrition box and the barcode, clear of both.
    const warnX = boxX;
    const warnY = boxY + boxH + 24;
    const warnH = 140;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    ctx.strokeRect(warnX, warnY, boxW, warnH);
    ctx.fillStyle = dark;
    ctx.textAlign = "left";
    ctx.font = `700 20px ${sans}`;
    ctx.fillText("WARNING: Drinking alcohol during", warnX + 14, warnY + 32);
    ctx.fillText("pregnancy can cause birth defects.", warnX + 14, warnY + 60);
    ctx.font = `600 19px ${sans}`;
    ctx.fillText("AVERTISSEMENT : L'alcool pendant la", warnX + 14, warnY + 90);
    ctx.fillText("grossesse peut causer des malformations", warnX + 14, warnY + 116);
    ctx.fillText("congénitales.", warnX + 14, warnY + 140 - 8);

    // PLEASE RECYCLE, vertical bold bottom-left on the same axis as
    // the ingredients columns, recycle symbol below it on the same
    // axis, clear of the text, the ingredients and the bottom band.
    const recycleX = is355 ? 1259 : 1270;
    verticalFit("PLEASE RECYCLE", recycleX, 872, 262, 30, 800, dark, 4);
    ctx.save();
    ctx.translate(recycleX, 1078);
    ctx.strokeStyle = dark;
    ctx.fillStyle = dark;
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(0, 0, 21, -Math.PI * 0.42, Math.PI * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(21, 7);
      ctx.lineTo(11, -3);
      ctx.lineTo(27, -5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Very large barcode, lower centre column. Numbers are a
    // realistic 12-digit UPC placeholder fitted exactly to the
    // barcode height along its right edge, clear of the bars, the
    // manufacturer columns and the bottom legal lines.
    const barX = boxX + 14;
    const barY = warnY + warnH + 26;
    const barW = is355 ? 355 : 330;
    const barH = panelBottom - barY;
    ctx.fillStyle = dark;
    let bx = barX;
    let barSeed = 11;
    while (bx < barX + barW - 8) {
      barSeed = (barSeed * 48271) % 2147483647;
      const bw = 2 + (barSeed % 7);
      if (barSeed % 5 !== 0) ctx.fillRect(bx, barY, Math.min(bw, barX + barW - bx), barH);
      bx += bw + 3;
    }
    verticalFit(
      "0 00000 00000 0", barX + barW + 30, barY + barH / 2, barH - 8, 34, 700, dark, 4,
    );

    // Alcohol statement and legal drinking age lines anchored at the
    // very bottom of the back panel, below the barcode, above the
    // blend band, clear of the barcode numbers and recycle symbol.
    ctx.fillStyle = dark;
    ctx.textAlign = "center";
    ctx.font = `700 30px ${sans}`;
    drawSpaced(ctx, `5% ALC./VOL. · ${volume} ML`, backX, 1176, 4);
    ctx.font = `500 22px ${sans}`;
    ctx.fillText("Enjoy responsibly. Legal drinking age only.", backX, 1210);
    ctx.fillText("À consommer avec modération. Âge légal seulement.", backX, 1242);
    ctx.font = `500 18px ${sans}`;
    ctx.fillStyle = "rgba(43,43,38,0.6)";
    ctx.fillText("Barcode to confirm", backX, 1272);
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
      renderer.shadowMap.type = THREE.PCFShadowMap;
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
      // Both cans share the finished design: a thin exposed aluminium
      // neck between lid and cream body, proportions appropriated to
      // each can size.
      const bodyTop = H * 0.94;
      const bodyBottom = H * 0.028;
      // Photo lid/neck width is about 0.91 of body diameter.
      const neck = 0.9;

      const matte = false;
      const labelMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, roughness: matte ? 0.52 : 0.38, metalness: 0.04,
        clearcoat: matte ? 0.28 : 0.65, clearcoatRoughness: matte ? 0.42 : 0.24,
        envMapIntensity: matte ? 0.42 : 0.55,
      });
      // Shoulder (exposed aluminium neck) and base rim get separate
      // The shoulder takes the blend colour while the lid and base rim
      // stay aluminium. Colours are set in applyTexture per flavour.
      const shoulderMaterial = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(CREAM), roughness: 0.4, metalness: 0.04,
        clearcoat: 0.6, clearcoatRoughness: 0.26, envMapIntensity: 0.55,
      });
      const baseMaterial = new THREE.MeshPhysicalMaterial({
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

      const shoulderPoints: ThreeTypes.Vector2[] = [
        new THREE.Vector2(R, bodyTop),
      ];
      const steps = 26;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ease = t * t * (3 - 2 * t);
        shoulderPoints.push(new THREE.Vector2(
          R + (R * neck - R) * ease,
          bodyTop + (H - 0.055 - bodyTop) * t,
        ));
      }
      shoulderPoints.push(new THREE.Vector2(R * neck, H - 0.028));
      addMesh(new THREE.LatheGeometry(shoulderPoints, 160), shoulderMaterial);

      addMesh(new THREE.LatheGeometry([
        new THREE.Vector2(0.001, 0.028),
        new THREE.Vector2(R * 0.62, 0.028),
        new THREE.Vector2(R * 0.86, 0.012),
        new THREE.Vector2(R * 0.97, 0.004),
        new THREE.Vector2(R, 0.02),
        new THREE.Vector2(R, bodyBottom),
      ], 160), baseMaterial);

      const rimRing = addMesh(new THREE.TorusGeometry(R * neck, 0.016, 24, 140), aluminium);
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
        new THREE.CylinderGeometry(R * (neck - 0.005), R * (neck - 0.005), 0.016, 140),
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
        // Exposed aluminium shoulder in blend colour, lid tip and base
        // rim remain aluminium silver, as instructed.
        shoulderMaterial.color.set(propsRef.current.colour);
        shoulderMaterial.metalness = 0.55;
        shoulderMaterial.roughness = 0.34;
        baseMaterial.color.set(0xc9cdcb);
        baseMaterial.metalness = 0.9;
        baseMaterial.roughness = 0.38;
        shoulderMaterial.needsUpdate = true;
        baseMaterial.needsUpdate = true;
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
