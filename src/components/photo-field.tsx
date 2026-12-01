"use client";

import { useState, type ChangeEvent } from "react";

async function comprimir(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const maxSide = 1280;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let url = canvas.toDataURL("image/jpeg", 0.72);
    if (url.length > 1_200_000) url = canvas.toDataURL("image/jpeg", 0.5);
    return url;
  } finally {
    bitmap.close();
  }
}

export function PhotoField() {
  const [preview, setPreview] = useState("");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");

  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPreview("");
      setNombre("");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Elegí una imagen.");
      setPreview("");
      return;
    }
    try {
      const url = await comprimir(file);
      if (url.length > 1_300_000) {
        setError("La foto sigue siendo muy pesada. Probá con otra.");
        setPreview("");
        return;
      }
      setPreview(url);
      setNombre(file.name.slice(0, 180));
      setError("");
    } catch {
      setError("No se pudo leer la foto.");
      setPreview("");
    }
  }

  return (
    <div className="foto-field">
      <label>
        Foto
        <input type="file" accept="image/*" onChange={onChange} />
      </label>
      <input type="hidden" name="foto_data" value={preview} />
      <input type="hidden" name="foto_nombre" value={nombre} />
      <p className="hint">En el celular podés sacarla ahora. Se guarda achicada con el desvío.</p>
      {error ? <p className="form-error">{error}</p> : null}
      {preview ? <img src={preview} alt="Vista previa de la foto del desvío" /> : null}
    </div>
  );
}
