import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Pause, Play, Rotate3d } from "lucide-react";

type CanViewerProps = {
  front: string;
  back: string;
  label: string;
  size: "250" | "355";
};

const TEXTURE_WIDTH = 1024;
const TEXTURE_HEIGHT = 1024;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function buildTexture(front: string, back: string) {
  const [frontImage, backImage] = await Promise.all([loadImage(front), loadImage(back)]);
  const texture = document.createElement("canvas");
  texture.width = TEXTURE_WIDTH;
  texture.height = TEXTURE_HEIGHT;
  const context = texture.getContext("2d");
  if (!context) return texture;
  context.fillStyle = "#eadfc9";
  context.fillRect(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT);

  const panelWidth = 430;
  const drawPanel = (image: HTMLImageElement, centre: number) => {
    for (const offset of [-TEXTURE_WIDTH, 0, TEXTURE_WIDTH]) {
      context.drawImage(image, centre - panelWidth / 2 + offset, 0, panelWidth, TEXTURE_HEIGHT);
    }
  };
  drawPanel(frontImage, 0);
  drawPanel(backImage, TEXTURE_WIDTH / 2);
  return texture;
}

export function CanViewer({ front, back, label, size }: CanViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textureRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; angle: number; tilt: number } | null>(null);
  const [angle, setAngle] = useState(0);
  const [tilt, setTilt] = useState(0.28);
  const [autoRotate, setAutoRotate] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    buildTexture(front, back).then((texture) => {
      if (cancelled) return;
      textureRef.current = texture;
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [front, back]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const texture = textureRef.current;
    if (!canvas || !texture) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const width = canvas.width;
    const height = canvas.height;
    context.clearRect(0, 0, width, height);

    const radius = size === "250" ? 150 : 172;
    const bodyHeight = (size === "250" ? 690 : 650) * (1 - tilt * 0.08);
    const centreX = width / 2;
    const topY = 105 + tilt * 55;
    const bottomY = topY + bodyHeight;
    const topRy = 13 + tilt * 62;

    // Ground shadow.
    context.save();
    context.fillStyle = "rgba(36, 45, 38, 0.18)";
    context.beginPath();
    context.ellipse(centreX, bottomY + 42, radius * 1.12, 24, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();

    // Can body, one vertical slice at a time for cylindrical projection.
    context.save();
    context.beginPath();
    context.moveTo(centreX - radius, topY);
    context.ellipse(centreX, topY, radius, topRy, 0, Math.PI, 0, true);
    context.lineTo(centreX + radius, bottomY - 18);
    context.quadraticCurveTo(centreX + radius, bottomY, centreX + radius - 22, bottomY);
    context.lineTo(centreX - radius + 22, bottomY);
    context.quadraticCurveTo(centreX - radius, bottomY, centreX - radius, bottomY - 18);
    context.closePath();
    context.clip();

    const angleRad = (angle * Math.PI) / 180;
    for (let x = -radius; x < radius; x += 2) {
      const theta = Math.asin(Math.max(-1, Math.min(1, x / radius)));
      let u = (angleRad + theta) / (Math.PI * 2);
      u = ((u % 1) + 1) % 1;
      const sourceX = u * TEXTURE_WIDTH;
      context.drawImage(
        texture,
        sourceX,
        0,
        3,
        TEXTURE_HEIGHT,
        centreX + x,
        topY - topRy,
        2.4,
        bodyHeight + topRy + 4,
      );
    }

    // Cylindrical shading and a soft studio highlight.
    const shade = context.createLinearGradient(centreX - radius, 0, centreX + radius, 0);
    shade.addColorStop(0, "rgba(38, 32, 22, 0.42)");
    shade.addColorStop(0.14, "rgba(38, 32, 22, 0.12)");
    shade.addColorStop(0.34, "rgba(255, 255, 255, 0.20)");
    shade.addColorStop(0.52, "rgba(255, 255, 255, 0.02)");
    shade.addColorStop(0.82, "rgba(38, 32, 22, 0.14)");
    shade.addColorStop(1, "rgba(38, 32, 22, 0.46)");
    context.fillStyle = shade;
    context.fillRect(centreX - radius, topY - topRy, radius * 2, bodyHeight + topRy + 4);
    context.restore();

    // Aluminium top lid and rim.
    const lidGradient = context.createLinearGradient(centreX - radius, topY - topRy, centreX + radius, topY + topRy);
    lidGradient.addColorStop(0, "#8f9692");
    lidGradient.addColorStop(0.35, "#e8ebe8");
    lidGradient.addColorStop(0.62, "#b9beb9");
    lidGradient.addColorStop(1, "#7e8681");
    context.save();
    context.beginPath();
    context.ellipse(centreX, topY, radius, topRy, 0, 0, Math.PI * 2);
    context.fillStyle = lidGradient;
    context.fill();
    context.strokeStyle = "rgba(70, 78, 74, 0.75)";
    context.lineWidth = 3;
    context.stroke();

    context.beginPath();
    context.ellipse(centreX, topY, radius * 0.82, Math.max(5, topRy * 0.78), 0, 0, Math.PI * 2);
    context.strokeStyle = "rgba(90, 98, 94, 0.55)";
    context.lineWidth = 2;
    context.stroke();

    if (tilt > 0.12) {
      const tabWidth = radius * 0.34;
      const tabHeight = Math.max(8, topRy * 0.72);
      context.beginPath();
      context.roundRect(centreX - tabWidth / 2, topY - tabHeight / 2, tabWidth, tabHeight, tabHeight / 2);
      context.fillStyle = "rgba(210, 215, 211, 0.92)";
      context.fill();
      context.strokeStyle = "rgba(82, 90, 86, 0.8)";
      context.stroke();
      context.beginPath();
      context.ellipse(centreX, topY, radius * 0.07, Math.max(3, topRy * 0.18), 0, 0, Math.PI * 2);
      context.fillStyle = "#9aa19c";
      context.fill();
    }
    context.restore();

    // Bottom rim.
    context.save();
    context.beginPath();
    context.ellipse(centreX, bottomY - 4, radius - 8, 13 + tilt * 5, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    context.strokeStyle = "rgba(92, 96, 90, 0.65)";
    context.lineWidth = 5;
    context.stroke();
    context.restore();
  }, [angle, tilt, size, ready]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (!autoRotate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAutoRotate(false);
      return;
    }
    let frame = 0;
    let previous = performance.now();
    const step = (now: number) => {
      const elapsed = now - previous;
      previous = now;
      setAngle((value) => (value + elapsed * 0.035) % 360);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [autoRotate]);

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, angle, tilt };
    setAutoRotate(false);
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    setAngle(((drag.angle + (event.clientX - drag.x) * 0.55) % 360 + 360) % 360);
    setTilt(Math.max(0, Math.min(1, drag.tilt + (event.clientY - drag.y) / 260)));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setAngle((value) => (value + 355) % 360);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setAngle((value) => (value + 5) % 360);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setTilt((value) => Math.min(1, value + 0.08));
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setTilt((value) => Math.max(0, value - 0.08));
    }
  }

  const presets = [
    { name: "Front", action: () => { setAngle(0); setTilt(0.28); } },
    { name: "Side", action: () => { setAngle(90); setTilt(0.28); } },
    { name: "Back", action: () => { setAngle(180); setTilt(0.28); } },
    { name: "Top", action: () => { setAngle(0); setTilt(1); } },
  ];

  return (
    <div className="can-viewer">
      <div
        className="can-viewer-stage"
        tabIndex={0}
        role="application"
        aria-label={`${label}. Drag to rotate the can. Use arrow keys to rotate and tilt.`}
        onKeyDown={onKeyDown}
      >
        <canvas
          ref={canvasRef}
          width={720}
          height={900}
          aria-hidden="true"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => { dragRef.current = null; }}
          onPointerCancel={() => { dragRef.current = null; }}
        />
        {!ready && <p className="can-viewer-loading">Preparing the can…</p>}
      </div>
      <div className="can-viewer-controls">
        <div className="can-viewer-presets" aria-label="Can views">
          {presets.map((preset) => (
            <button key={preset.name} type="button" onClick={preset.action}>
              {preset.name}
            </button>
          ))}
          <button type="button" onClick={() => setAutoRotate((value) => !value)} aria-pressed={autoRotate}>
            {autoRotate ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {autoRotate ? "Pause" : "Rotate"}
          </button>
        </div>
        <label>
          <span><Rotate3d aria-hidden="true" /> Rotation {Math.round(angle)}°</span>
          <input
            type="range"
            min="0"
            max="360"
            value={Math.round(angle)}
            onChange={(event) => setAngle(Number(event.target.value))}
            aria-label="Can rotation in degrees"
          />
        </label>
        <label>
          <span>Tilt to top</span>
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(tilt * 100)}
            onChange={(event) => setTilt(Number(event.target.value) / 100)}
            aria-label="Can tilt"
          />
        </label>
        <p>Drag sideways to turn the can. Drag down, or use Top, to see the lid.</p>
      </div>
    </div>
  );
}
