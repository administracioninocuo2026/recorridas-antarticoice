"use client";

import { useRef, type PointerEvent } from "react";

export function SignaturePad({ name, label }: { name: string; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const drawing = useRef(false);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return [
      (event.clientX - rect.left) * (canvas.width / rect.width),
      (event.clientY - rect.top) * (canvas.height / rect.height),
    ];
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    drawing.current = true;
    const context = canvasRef.current!.getContext("2d");
    if (!context) return;
    const [x, y] = point(event);
    context.beginPath();
    context.moveTo(x, y);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const context = canvasRef.current!.getContext("2d");
    if (!context) return;
    context.lineWidth = 2.4;
    context.lineCap = "round";
    context.strokeStyle = "#173246";
    const [x, y] = point(event);
    context.lineTo(x, y);
    context.stroke();
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    if (hiddenRef.current && canvasRef.current) {
      hiddenRef.current.value = canvasRef.current.toDataURL("image/png");
    }
  }

  function clear() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    if (hiddenRef.current) hiddenRef.current.value = "";
  }

  return (
    <div className="firma-pad">
      <span>{label}</span>
      <canvas
        ref={canvasRef}
        width={640}
        height={180}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      />
      <input ref={hiddenRef} type="hidden" name={name} />
      <button type="button" className="btn btn-ghost" onClick={clear}>
        Borrar trazo
      </button>
    </div>
  );
}
