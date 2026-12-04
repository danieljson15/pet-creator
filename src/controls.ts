// AI-generated for frontend. Decently understood, but could definitely not implement by self.  
// AI-generated: supported model dropdown values.
export type CatPreset = 'short' | 'medium' | 'long';

export const defaults = {
  headSize: 1.3, bodySize: 1, earSize: 1, tailSize: 1,
  headAnimation: true, tailAnimation: true,
  walkAnimation: true, // AI-generated: walking checkbox, enabled to preserve the existing animation.
  animationSpeed: 1, animationAmplitude: 1,
  shininess: 25, reflectivity: 0, mainLight: 0.75, fillLight: 0.25,
  skybox: true,
};

export const settings = { ...defaults };
// AI-generated: these names match the slider IDs in index.html and the settings above.
const sliderNames = [
  'headSize', 'bodySize', 'earSize', 'tailSize',
  'animationSpeed', 'animationAmplitude',
  'shininess', 'reflectivity', 'mainLight', 'fillLight',
] as const;

// Values remain in shader units; scaling and animation values are multipliers.
function updateSliderLabel(input: HTMLInputElement) {
  const output = document.getElementById(input.id + '-value') as HTMLOutputElement;
  const decimalPlaces = input.step === '1' ? 0 : 2;
  output.value = Number(input.value).toFixed(decimalPlaces) + output.dataset.suffix;
}

// AI-generated: setup is called once, including the model selection listener.
export function setupControls(onSettingsChange: () => void, resetCamera: () => void, changeModel: (preset: CatPreset) => void) {
  const form = document.getElementById('customization-form') as HTMLFormElement;
  const modelSelect = document.getElementById('cat-model') as HTMLSelectElement;
  const headAnimation = document.getElementById('head-animation') as HTMLInputElement;
  const tailAnimation = document.getElementById('tail-animation') as HTMLInputElement;
  // AI-generated: walking uses the same checkbox handling as head and tail.
  const walkAnimation = document.getElementById('walk-animation') as HTMLInputElement;
  const skybox = document.getElementById('skybox') as HTMLInputElement;

  modelSelect.addEventListener('change', () => {
    // AI-generated: values come directly from the three fixed dropdown options.
    changeModel(modelSelect.value as CatPreset);
  });

  // AI-generated: each slider writes its value, updates its label, then updates the cat.
  for (const name of sliderNames) {
    const input = document.getElementById(name) as HTMLInputElement;
    input.addEventListener('input', () => {
      settings[name] = Number(input.value);
      updateSliderLabel(input);
      onSettingsChange();
    });
  }

  headAnimation.addEventListener('change', () => {
    settings.headAnimation = headAnimation.checked;
    onSettingsChange();
  });
  tailAnimation.addEventListener('change', () => {
    settings.tailAnimation = tailAnimation.checked;
    onSettingsChange();
  });
  walkAnimation.addEventListener('change', () => {
    settings.walkAnimation = walkAnimation.checked;
    onSettingsChange();
  });
  skybox.addEventListener('change', () => {
    settings.skybox = skybox.checked;
    onSettingsChange();
  });

  // AI-generated: copy settings to the controls at startup and after reset.
  function updateControls() {
    for (const name of sliderNames) {
      const input = document.getElementById(name) as HTMLInputElement;
      input.value = String(settings[name]);
      updateSliderLabel(input);
    }
    headAnimation.checked = settings.headAnimation;
    tailAnimation.checked = settings.tailAnimation;
    walkAnimation.checked = settings.walkAnimation;
    skybox.checked = settings.skybox;
  }

  form.addEventListener('reset', (event) => {
    // AI-generated: reset customization without resetting the selected model.
    event.preventDefault();
    Object.assign(settings, defaults);
    updateControls();
    onSettingsChange();
  });
  document.getElementById('reset-camera')!.addEventListener('click', resetCamera);
  updateControls();
  (document.getElementById('live-controls') as HTMLFieldSetElement).disabled = false;
  onSettingsChange();
}
