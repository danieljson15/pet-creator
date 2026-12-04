// AI-generated experimental stretch feature: crop a photograph into a reusable fur texture.
// This module replaces mainTexture on cat materials only; existing GLSL is unchanged.
// Photos are processed locally in the browser. No automatic segmentation or fur reconstruction.
import * as BABYLON from "@babylonjs/core";

export function setupFurUpload(scene: BABYLON.Scene) {
  const size = 512;
  const section = document.createElement("section");
  section.innerHTML = `
    <h2>Custom fur (experimental)</h2>
    <p class="help">Choose a close-up of fur, or crop a fur patch from your cat photo.</p>
    <input id="fur-file" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose a fur photograph" style="width:100%;font:inherit" />
    <div id="fur-editor" hidden>
      <canvas id="fur-preview" width="256" height="256" aria-label="Selected fur patch" style="display:block;width:100%;height:auto;margin:8px 0;border:1px solid #666"></canvas>
      <label for="fur-zoom">Crop zoom</label>
      <input id="fur-zoom" type="range" min="1" max="10" step="0.05" value="2" />
      <label for="fur-x">Crop left / right</label>
      <input id="fur-x" type="range" min="-1" max="1" step="0.01" value="0" />
      <label for="fur-y">Crop up / down</label>
      <input id="fur-y" type="range" min="-1" max="1" step="0.01" value="0" />
      <div class="buttons">
        <button type="button" id="fur-center">Reset crop</button>
        <button type="button" id="fur-reset">Use preset fur</button>
      </div>
    </div>
    <p id="fur-message" class="help" role="status">Pick a patch without eyes, whiskers or background.</p>
  `;
  const fieldset = document.getElementById("live-controls");
  const faceSection = document.getElementById("photo-file")?.closest("section");
  if (faceSection) faceSection.insertAdjacentElement("afterend", section);
  else if (fieldset) fieldset.appendChild(section);
  const fileInput = section.querySelector<HTMLInputElement>("#fur-file")!;
  const editor = section.querySelector<HTMLDivElement>("#fur-editor")!;
  const preview = section.querySelector<HTMLCanvasElement>("#fur-preview")!;
  const message = section.querySelector<HTMLParagraphElement>("#fur-message")!;
  const zoom = section.querySelector<HTMLInputElement>("#fur-zoom")!;
  const x = section.querySelector<HTMLInputElement>("#fur-x")!;
  const y = section.querySelector<HTMLInputElement>("#fur-y")!;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const previewCtx = preview.getContext("2d")!;
  let image: HTMLImageElement | undefined;
  let uploadedTexture: BABYLON.DynamicTexture | undefined;
  let materials: BABYLON.ShaderMaterial[] = [];
  let presetFur: BABYLON.Texture | undefined;
  let loadId = 0;

  function applyTexture(texture: BABYLON.BaseTexture) {
    for (const material of materials) material.setTexture("mainTexture", texture);
  }

  function redraw() {
    if (!image) return;
    // Crop a square inside the source image, never leaving empty borders.
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    const crop = Math.min(w, h) / Number(zoom.value);
    const sx = (w - crop) * (Number(x.value) + 1) / 2;
    const sy = (h - crop) * (Number(y.value) + 1) / 2;
    ctx.fillStyle = "#777";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(image, sx, sy, crop, crop, 0, 0, size, size);
    previewCtx.drawImage(canvas, 0, 0, preview.width, preview.height);
    // Keep one GPU texture for all cat body parts. It is not owned by a cat container.
    if (!uploadedTexture) {
      uploadedTexture = new BABYLON.DynamicTexture("uploaded-cat-fur", canvas, scene, false);
      uploadedTexture.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
      uploadedTexture.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
    }
    // Match the invertY=false used by the preset images.
    uploadedTexture.update(false);
    applyTexture(uploadedTexture);
  }

  function resetCrop() {
    x.value = y.value = "0";
    zoom.value = "2";
    redraw();
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    const id = ++loadId;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 20 * 1024 * 1024) {
      message.textContent = "Choose a JPG, PNG or WebP under 20 MB.";
      return;
    }
    const url = URL.createObjectURL(file);
    const candidate = new Image();
    message.textContent = "Loading fur photo…";
    candidate.onload = () => {
      URL.revokeObjectURL(url);
      if (id !== loadId) return;
      image = candidate;
      editor.hidden = false;
      resetCrop();
      message.textContent = "Zoom and move the crop until it shows only fur.";
    };
    candidate.onerror = () => {
      URL.revokeObjectURL(url);
      if (id === loadId) message.textContent = "Couldn't read that image. Try another one.";
    };
    candidate.src = url;
  });
  for (const slider of [zoom, x, y]) slider.addEventListener("input", redraw);
  section.querySelector("#fur-center")!.addEventListener("click", resetCrop);
  section.querySelector("#fur-reset")!.addEventListener("click", () => {
    ++loadId;
    image = undefined;
    if (presetFur) applyTexture(presetFur);
    uploadedTexture?.dispose();
    uploadedTexture = undefined;
    editor.hidden = true;
    message.textContent = "Preset fur restored.";
  });

  // Call after each successful cat switch. Only the current cat's materials are kept.
  function attach(catMaterials: BABYLON.ShaderMaterial[], originalFur: BABYLON.Texture) {
    materials = catMaterials;
    presetFur = originalFur;
    if (uploadedTexture && image) applyTexture(uploadedTexture);
  }
  return { attach };
}
