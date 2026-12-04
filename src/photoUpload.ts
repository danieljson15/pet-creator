// AI-generated experimental stretch feature: local photo upload and manual alignment.
// This module does not change the existing GLSL shaders or transformation mathematics.
// Integration: import { setupPhotoUpload } from "./photoUpload";
// After creating the scene: const photoUpload = setupPhotoUpload(scene);
// Inside loadCat(), after container.addAllToScene():
// photoUpload.attach(headPart.material, faceTexture);
// The uploaded image stays in the browser. No network upload or face detection.

import * as BABYLON from "@babylonjs/core";

export function setupPhotoUpload(scene: BABYLON.Scene) {
  const size = 1024;
  // Measured from the supplied 2048x2048 cat_blend_mask.png (red > 15).
  // Coordinates use the same top-left image orientation as the existing PNGs.
  const faceX = (903 + 1916) / 4096;
  const faceY = (198 + 1436) / 4096;
  const faceWidth = (1916 - 903) / 2048;
  const faceHeight = (1436 - 198) / 2048;

  const section = document.createElement("section");
  section.innerHTML = `
    <h2>Custom face (experimental)</h2>
    <input id="photo-file" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose a cat photograph" style="width:100%;font:inherit" />
    <div id="photo-editor" hidden>
      <p class="help">Align the eyes and nose inside the bright mask. Use a straight-on photo.</p>
      <canvas id="photo-preview" width="256" height="256" aria-label="Photo alignment preview" style="display:block;width:100%;height:auto;margin:8px 0;background:#111;border:1px solid #666"></canvas>
      <label for="photo-x">Move left / right</label>
      <input id="photo-x" type="range" min="-0.5" max="0.5" step="0.005" value="0" />
      <label for="photo-y">Move up / down</label>
      <input id="photo-y" type="range" min="-0.5" max="0.5" step="0.005" value="0" />
      <label for="photo-zoom">Photo size</label>
      <input id="photo-zoom" type="range" min="0.6" max="3" step="0.01" value="1" />
      <label for="photo-angle">Photo rotation</label>
      <input id="photo-angle" type="range" min="-45" max="45" step="1" value="0" />
      <div class="buttons">
        <button type="button" id="photo-center">Reset alignment</button>
        <button type="button" id="photo-reset">Use preset face</button>
      </div>
    </div>
    <p id="photo-message" class="help" role="status">Choose a JPG, PNG or WebP. Your photo stays on this device.</p>
  `;
  const fieldset = document.getElementById("live-controls");
  if (!fieldset) throw new Error("Photo upload: missing live-controls fieldset");
  const firstSection = fieldset.querySelector("section");
  if (firstSection) firstSection.insertAdjacentElement("afterend", section);
  else fieldset.appendChild(section);

  const fileInput = section.querySelector<HTMLInputElement>("#photo-file")!;
  const editor = section.querySelector<HTMLDivElement>("#photo-editor")!;
  const preview = section.querySelector<HTMLCanvasElement>("#photo-preview")!;
  const message = section.querySelector<HTMLParagraphElement>("#photo-message")!;
  const x = section.querySelector<HTMLInputElement>("#photo-x")!;
  const y = section.querySelector<HTMLInputElement>("#photo-y")!;
  const zoom = section.querySelector<HTMLInputElement>("#photo-zoom")!;
  const angle = section.querySelector<HTMLInputElement>("#photo-angle")!;
  const previewContext = preview.getContext("2d")!;

  // One reusable texture, owned by this module rather than any cat AssetContainer.
  // This avoids allocating a new GPU texture on every slider movement.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  let uploadedTexture: BABYLON.DynamicTexture | undefined;
  let image: HTMLImageElement | undefined;
  let currentHead: BABYLON.ShaderMaterial | undefined;
  let presetFace: BABYLON.Texture | undefined;
  let loadId = 0;

  // Draw a translucent overlay ONLY on the small preview, never on the real texture.
  const overlay = document.createElement("canvas");
  overlay.width = overlay.height = preview.width;
  const overlayContext = overlay.getContext("2d")!;
  let maskReady = false;
  const maskImage = new Image();
  maskImage.onload = () => {
    overlayContext.drawImage(maskImage, 0, 0, overlay.width, overlay.height);
    const pixels = overlayContext.getImageData(0, 0, overlay.width, overlay.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const mask = pixels.data[i];
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 0;
      pixels.data[i + 3] = Math.round(0.72 * (255 - mask));
    }
    overlayContext.putImageData(pixels, 0, 0);
    maskReady = true;
    if (image) drawPreview();
  };
  maskImage.src = `${import.meta.env.BASE_URL}textures/cat_blend_mask.png`;

  function drawPreview() {
    previewContext.clearRect(0, 0, preview.width, preview.height);
    previewContext.drawImage(canvas, 0, 0, preview.width, preview.height);
    if (maskReady) previewContext.drawImage(overlay, 0, 0);
    else {
      previewContext.strokeStyle = "#fff";
      previewContext.strokeRect((faceX - faceWidth / 2) * preview.width,
        (faceY - faceHeight / 2) * preview.height,
        faceWidth * preview.width, faceHeight * preview.height);
    }
  }

  function redraw() {
    if (!image) return;
    const scale = Math.max(faceWidth * size / image.naturalWidth,
      faceHeight * size / image.naturalHeight) * 1.15 * Number(zoom.value);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.fillStyle = "#333";
    context.fillRect(0, 0, size, size);
    context.save();
    context.translate((faceX + Number(x.value)) * size, (faceY + Number(y.value)) * size);
    context.rotate(Number(angle.value) * Math.PI / 180);
    context.drawImage(image, -width / 2, -height / 2, width, height);
    context.restore();

    if (!uploadedTexture) {
      uploadedTexture = new BABYLON.DynamicTexture("uploaded-cat-face", canvas, scene, false);
      uploadedTexture.wrapU = BABYLON.Texture.CLAMP_ADDRESSMODE;
      uploadedTexture.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;
    }
    // Existing preset face and mask textures load with invertY=false.
    uploadedTexture.update(false);
    currentHead?.setTexture("faceTexture", uploadedTexture);
    drawPreview();
  }

  function resetAlignment() {
    x.value = y.value = angle.value = "0";
    zoom.value = "1";
    redraw();
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    fileInput.value = ""; // Allow choosing the same file again.
    const id = ++loadId;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 20 * 1024 * 1024) {
      message.textContent = "Choose a JPG, PNG or WebP under 20 MB.";
      return;
    }
    const url = URL.createObjectURL(file);
    const candidate = new Image();
    message.textContent = "Loading photo…";
    candidate.onload = () => {
      URL.revokeObjectURL(url);
      if (id !== loadId) return;
      image = candidate;
      editor.hidden = false;
      resetAlignment();
      message.textContent = "Adjust the photo until it fits the face. Avoid gray gaps inside the mask.";
    };
    candidate.onerror = () => {
      URL.revokeObjectURL(url);
      if (id === loadId) message.textContent = "Couldn't read that image. Try another one.";
    };
    candidate.src = url;
  });

  for (const slider of [x, y, zoom, angle]) slider.addEventListener("input", redraw);
  section.querySelector("#photo-center")!.addEventListener("click", resetAlignment);
  section.querySelector("#photo-reset")!.addEventListener("click", () => {
    ++loadId;
    image = undefined;
    if (currentHead && presetFace) currentHead.setTexture("faceTexture", presetFace);
    uploadedTexture?.dispose();
    uploadedTexture = undefined;
    editor.hidden = true;
    message.textContent = "Preset face restored.";
  });

  // Called after each successful cat switch. The new head gets the same custom photo,
  // while reset always returns to THAT cat's original preset face.
  function attach(head: BABYLON.ShaderMaterial, originalFace: BABYLON.Texture) {
    currentHead = head;
    presetFace = originalFace;
    if (image && uploadedTexture) head.setTexture("faceTexture", uploadedTexture);
  }

  return { attach };
}
