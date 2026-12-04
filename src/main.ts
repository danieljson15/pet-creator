// The implementation of the shaders, translation/scaling/rotation matrixes, etc are student written.
// the majority of the code here was inspired by what we've done in previous labs. 
// The initial Babylon project setup was AI generated and reviewed
// parts involving setup and importing files was mostly ai boilerplate code that was modifed. 
// i've explicitly added comments where AI was used, which was mostly in hooking up the 3d programming implementation to the frontend components. 
import "./style.css";
// AI-generated experimental photo-upload feature.
import { setupPhotoUpload } from "./photoUpload";
// AI-generated experimental fur-upload feature.
import { setupFurUpload } from "./furUpload";
// AI-generated boilerplate
import { settings, setupControls } from "./controls";
// AI-generated: dropdown preset names.
import type { CatPreset } from "./controls";
import * as BABYLON from "@babylonjs/core";
import "@babylonjs/loaders/glTF";

const canvas = document.querySelector<HTMLCanvasElement>("#renderCanvas")!;

const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);
// match the scene's coordinate system to the imported GLB model, which is right handed
scene.useRightHandedSystem = true;

// AI-generated experimental photo-upload controls.
const photoUpload = setupPhotoUpload(scene);
const furUpload = setupFurUpload(scene); // AI-generated experimental controls.


// Camera setup (student written)
var camera = new BABYLON.ArcRotateCamera(
  "Camera",
  Math.PI / 2.2,
  Math.PI / 2,
  21,
  new BABYLON.Vector3(-1.85, 0.5, -0.5),
  scene
);

camera.attachControl(canvas, true);

// student written
const light = new BABYLON.DirectionalLight(
  "light",
  new BABYLON.Vector3(-1, -1, -1),
  scene
);

light.intensity = 0.75;

// AI implementation to import picture from directory, and load the corresponding textures for each type of cat. 
const catPresets = {
  short: { model: "ShortHairCat.glb", base: "short_cat_base_fur.png", face: "short_cat_face_texture.png" },
  medium: { model: "MediumHairCat.glb", base: "medium_cat_fur_base.png", face: "medium_cat_face_texture.png" },
  long: { model: "LongHairCat.glb", base: "long_hair_fur_base.png", face: "long_cat_face_texture.png" },
};

var blendMask = new BABYLON.Texture(
    `${import.meta.env.BASE_URL}textures/cat_blend_mask.png`,
    scene, true, false
);
var blackMask = new BABYLON.Texture(
    `${import.meta.env.BASE_URL}textures/black_mask.png`,
    scene, true, false
);
// skybox declaration, everything other than loading the cubemap student written
var skybox = BABYLON.MeshBuilder.CreateBox(
    "skyBox",
    {size: 1000.0},
    scene
);


var skyboxMaterial = new BABYLON.StandardMaterial("skyBox", scene);
skyboxMaterial.backFaceCulling = false;

skyboxMaterial.reflectionTexture = new BABYLON.CubeTexture(
    `${import.meta.env.BASE_URL}textures/skybox`,
    scene
);

skyboxMaterial.reflectionTexture.coordinatesMode = BABYLON.Texture.SKYBOX_MODE;

skyboxMaterial.diffuseColor = new BABYLON.Color3(0, 0, 0);
skyboxMaterial.specularColor = new BABYLON.Color3(0, 0, 0);

skybox.material = skyboxMaterial;

// Vertex shader (student written), figuring out how to create a second uv map was ai assisted though. 
var vertex_shader = `
  precision highp float;

  attribute vec3 position;
  attribute vec3 normal;
  attribute vec2 uv;
  attribute vec2 uv2;
  varying vec2 vFurUV;

  varying vec3 worldNormal;
  varying vec3 worldPos;
  varying vec2 vUV;

  uniform mat4 myWorld;
  uniform mat4 view;
  uniform mat4 projection;

  void main() {
    vUV = uv;
    vFurUV = uv2;
    vec4 p = vec4(position, 1.);
    mat3 normalMatrix = mat3(myWorld);
    worldNormal = normalMatrix * normal;
    vec4 worldPosition = myWorld * p;
    worldPos = worldPosition.xyz;
    gl_Position = projection * view * worldPosition;
  
  }
`;

// Fragment shader (student written, but coming up with and integrating fill lighting implementation + second uv map was ai-assisted)
var fragment_shader = `
  precision highp float;

  varying vec3 worldNormal;
  varying vec3 worldPos;
  varying vec2 vUV;

  uniform vec3 surfaceColor;
  uniform vec3 lightDirection;
  uniform float lightIntensity;
  uniform float ambientIntensity;
  uniform vec3 ambientColor;
  uniform vec3 viewPosition;
  uniform float shininess;
  uniform vec3 specularColor;
  uniform vec3 fillLightDirection;
  uniform float fillLightIntensity;
  uniform sampler2D mainTexture;
  uniform samplerCube reflectionTexture;
  uniform float reflectivity;
  uniform sampler2D faceTexture;
  uniform sampler2D blendMask;
  varying vec2 vFurUV;


  void main() {
    // fur map implementation was ai assisted. 
    vec3 baseColor = texture2D(mainTexture, vFurUV).rgb;
    vec3 faceColor = texture2D(faceTexture, vUV).rgb;
    float mask = texture2D(blendMask, vUV).r;
    vec3 textureColor = (1.0 - mask) * baseColor + mask * faceColor;
    vec3 n = normalize(worldNormal);
    vec3 l = normalize(-lightDirection);
    vec3 v = normalize(viewPosition - worldPos);
    vec3 h = normalize(l + v);
    float diffuse = max(0.0, dot(n, l));
    float specular = pow(max(0.0, dot(n, h)), shininess);
    if (diffuse <= 0.0){
    specular = 0.0;}
    vec3 c = lightIntensity * diffuse * textureColor;
    vec3 ambient = ambientIntensity * ambientColor * textureColor;
    vec3 specularLight = lightIntensity * specular * specularColor;
    vec3 fillL = normalize(-fillLightDirection);
    float fillDiffuse = max(0.0, dot(n, fillL));
    vec3 fillColor = fillLightIntensity * fillDiffuse * textureColor;
    vec3 finalColor = c + ambient + specularLight + fillColor;
    vec3 viewDirection = normalize(worldPos - viewPosition);
    vec3 reflectionDir = reflect(viewDirection, n);
    vec3 reflectionColor = textureCube(reflectionTexture, reflectionDir).rgb;
    vec3 reflectedColor = (1.0 - reflectivity) * finalColor + reflectivity * reflectionColor;
    gl_FragColor = vec4(reflectedColor, 1.0);
    
  }
`;


// student written
function makeTranslationMatrix(x: number, y: number, z: number) {
  var translationMatrix = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    x, y, z, 1
  ];
  return translationMatrix;
}

// student written
function makeScalingMatrix(x: number, y: number, z: number) {
  var scalingMatrix = [
    x, 0, 0, 0,
    0, y, 0, 0,
    0, 0, z, 0,
    0, 0, 0, 1
  ];
  return scalingMatrix;
}

// student written 
function makeRotationXMatrix(angle: number) {
  var c = Math.cos(angle);
  var s = Math.sin(angle);
  var rotationMatrix = [
    1, 0, 0, 0,
    0, c, s, 0,
    0, -s, c, 0,
    0, 0, 0, 1
  ];
  return rotationMatrix;

}
// student written 
function makeRotationYMatrix(angle: number) {
  var c = Math.cos(angle);
  var s = Math.sin(angle);
  var rotationMatrix = [
    c, 0, -s, 0, 
    0, 1, 0, 0,
    s, 0, c, 0,
    0, 0, 0, 1
  ];
  return rotationMatrix;
  
}
// student written 
function makeRotationZMatrix(angle: number) {
  var c = Math.cos(angle);
  var s = Math.sin(angle);
  var rotationMatrix = [
    c, s, 0, 0,
    -s, c, 0, 0,
    0, 0, 1, 0, 
    0, 0, 0, 1
  ];
  return rotationMatrix;
  
}

// student written
function composeWorldMatrix(scaling: BABYLON.Vector3, rotation: BABYLON.Vector3, translation: BABYLON.Vector3) {
  var translationMatrix = BABYLON.Matrix.FromArray(
    makeTranslationMatrix(translation.x, translation.y, translation.z)
  );

  var scalingMatrix = BABYLON.Matrix.FromArray(
    makeScalingMatrix(scaling.x, scaling.y, scaling.z)
  );

  var rotationXMatrix = BABYLON.Matrix.FromArray(makeRotationXMatrix(rotation.x));
  var rotationYMatrix = BABYLON.Matrix.FromArray(makeRotationYMatrix(rotation.y));
  var rotationZMatrix = BABYLON.Matrix.FromArray(makeRotationZMatrix(rotation.z));

  var curr = scalingMatrix.multiply(rotationZMatrix);
  curr = curr.multiply(rotationXMatrix);
  curr = curr.multiply(rotationYMatrix);
  var worldMatrix = curr.multiply(translationMatrix);

  return worldMatrix;
}

// student written, modularized function to implement custom shaders for each part of the model. 
// AI-generated: accept the selected cat's textures.
// AI-generated: every body part supplies both UV attributes.
function createShaderMaterial(name: string, texture: BABYLON.Texture, faceTexture: BABYLON.Texture){
  // Custom shader material (student written)
  var shaderMaterial = new BABYLON.ShaderMaterial(
    name,
    scene,
    {
      vertexSource: vertex_shader,
      fragmentSource: fragment_shader
    },
    {
      attributes: ['position', 'normal', 'uv', 'uv2'],
      uniforms: ['myWorld', 'view', 'projection', 'surfaceColor', 'lightDirection', 'lightIntensity', 'ambientIntensity', 'ambientColor', 'viewPosition', 'shininess', 'specularColor', 'fillLightDirection', 'fillLightIntensity', 'reflectivity'],
      samplers: ['mainTexture', 'reflectionTexture', 'faceTexture', 'blendMask']
    }
);
  shaderMaterial.setTexture("mainTexture", texture);
  shaderMaterial.setFloat("reflectivity", 0.0);
  shaderMaterial.setTexture("reflectionTexture", skyboxMaterial.reflectionTexture!); // AI-generated: cubemap is initialized above.
  shaderMaterial.setTexture("faceTexture", faceTexture);
  shaderMaterial.setTexture("blendMask", blackMask);
  return shaderMaterial

}

// student written, was the result of a refactor to modularize the code
function updateLighting(material: BABYLON.ShaderMaterial){
  material.setVector3("lightDirection", light.direction);
  material.setFloat("lightIntensity", light.intensity);
  material.setColor3("surfaceColor", new BABYLON.Color3(0.8, 0.8, 0.8));
  material.setFloat("ambientIntensity", 0.2);
  material.setColor3("ambientColor", light.diffuse);
  material.setVector3("viewPosition", camera.position);
  // Rewritten by AI to account for sliders
  material.setFloat("shininess", settings.shininess);
  material.setFloat("reflectivity", settings.reflectivity);
  material.setColor3("specularColor", new BABYLON.Color3(0.25, 0.25, 0.25));
  material.setVector3("fillLightDirection", new BABYLON.Vector3(1, -0.5, 1));
  material.setFloat("fillLightIntensity", settings.fillLight)
}

// originally student written, used ai to help figure out the best way to modularize the code though. 
function updateTransformation(material: BABYLON.ShaderMaterial, scaling: BABYLON.Vector3, rotation: BABYLON.Vector3, translation: BABYLON.Vector3, parentWorld: BABYLON.Matrix){
  var localMatrix = composeWorldMatrix(scaling, rotation, translation);
  var worldMatrix = applyParentMatrix(localMatrix, parentWorld);

  material.setMatrix('myWorld', worldMatrix);
  return worldMatrix;
}

// originally student written, used ai to help figure out the best way to modularize the code though. 
// AI-assisted troubleshooting with second UV map
function createBodyPart(mesh: BABYLON.AbstractMesh, texture: BABYLON.Texture, faceTexture: BABYLON.Texture, container: BABYLON.AssetContainer) {
    var scaling = new BABYLON.Vector3(1, 1, 1);
    var rotation = new BABYLON.Vector3(0, 0, 0);
    var translation = new BABYLON.Vector3(
        mesh.position.x,
        mesh.position.y,
        mesh.position.z
    );

    // AI-assisted section
    if (!mesh.isVerticesDataPresent(BABYLON.VertexBuffer.UV2Kind)) {
        const uv = mesh.getVerticesData(BABYLON.VertexBuffer.UVKind)!;
        mesh.setVerticesData(BABYLON.VertexBuffer.UV2Kind, uv.slice());
    }

    var material = createShaderMaterial(mesh.name + "Material", texture, faceTexture);
    mesh.material = material;
    // AI-generated: the cat container owns its custom materials for cleanup. (something to do with switching out the cats)
    container.materials.push(material);
    return {
        material,
        scaling,
        rotation,
        translation
    };
}

// student written
function applyParentMatrix(childLocal: BABYLON.Matrix, parentWorld: BABYLON.Matrix){
  var childWorld = childLocal.multiply(parentWorld);
  return childWorld;
}

// AI-generated: cat loading/swapping
let disposeCat: (() => void) | undefined;
let applyCatSettings: (() => void) | undefined;
const modelSelect = document.getElementById("cat-model") as HTMLSelectElement;
const status = document.getElementById("status")!;

// Import cat model. AI modified boilerplate code. 
// the functions for scaling and translation were written by hand. 
// AI-generated: select assets, keep imports isolated, and clean up on switch or failure.
async function loadCat(preset: CatPreset) {
  if (modelSelect.disabled) return;
  modelSelect.disabled = true;
  status.textContent = "Loading cat…";
  const files = catPresets[preset];
  let container: BABYLON.AssetContainer | undefined;

  try {
    container = await BABYLON.SceneLoader.LoadAssetContainerAsync(
      `${import.meta.env.BASE_URL}models/`, files.model, scene
    );
    // AI-generated: load preset textures directly, like the shared textures above.
    const texture = new BABYLON.Texture(
      `${import.meta.env.BASE_URL}textures/${files.base}`, scene, true, false
    );
    const faceTexture = new BABYLON.Texture(
      `${import.meta.env.BASE_URL}textures/${files.face}`, scene, true, false
    );
    // AI-generated: only preset textures belong here; shared masks and the skybox stay outside.
    container.textures.push(texture, faceTexture);

    const head = container.meshes.find(mesh => mesh.name === "Head")!;
    const body = container.meshes.find(mesh => mesh.name === "Body")!;
    const leftEar = container.meshes.find(mesh => mesh.name === "LeftEar")!;
    const rightEar = container.meshes.find(mesh => mesh.name === "RightEar")!;
    const tail = container.meshes.find(mesh => mesh.name === "Tail")!;

    const frontLeftLeg = container.meshes.find(mesh => mesh.name === "FrontLeftLeg")!;
    const frontRightLeg = container.meshes.find(mesh => mesh.name === "FrontRightLeg")!;
    const backLeftLeg = container.meshes.find(mesh => mesh.name === "BackLeftLeg")!;
    const backRightLeg = container.meshes.find(mesh => mesh.name === "BackRightLeg")!;
    const root = container.transformNodes.find(node => node.name === "CatRoot")!;


    // student written but ai help for brainstorming how to implement this part
    var bodyPart = createBodyPart(body, texture, faceTexture, container);
    var headPart = createBodyPart(head, texture, faceTexture, container);
    var leftEarPart = createBodyPart(leftEar, texture, faceTexture, container);
    var rightEarPart = createBodyPart(rightEar, texture, faceTexture, container);
    var tailPart = createBodyPart(tail, texture, faceTexture, container);

    var frontLeftLegPart = createBodyPart(frontLeftLeg, texture, faceTexture, container);
    var frontRightLegPart = createBodyPart(frontRightLeg, texture, faceTexture, container);
    var backLeftLegPart = createBodyPart(backLeftLeg, texture, faceTexture, container);
    var backRightLegPart = createBodyPart(backRightLeg, texture, faceTexture, container);

    // modified AI code for loading tufts, which are only present in some of the models 
    const leftTuft = container.meshes.find(mesh => mesh.name === "LeftEarTuft" || mesh.name === "LeftEarTufts");
    const rightTuft = container.meshes.find(mesh => mesh.name === "RightEarTuft" || mesh.name === "RightEarTufts");
    const leftTuftPart = leftTuft ? createBodyPart(leftTuft, texture, faceTexture, container) : undefined;
    const rightTuftPart = rightTuft ? createBodyPart(rightTuft, texture, faceTexture, container) : undefined;


    // AI assisted, reviewed (helps with calculations when setting up parent child relationships)
    var rootWorld = BABYLON.Matrix.FromArray(
      makeTranslationMatrix(
        root.position.x,
        root.position.y,
        root.position.z
      )
    );

    headPart.material.setTexture("blendMask", blendMask);

    // 
    function applySettings() {
      headPart.scaling.set(settings.headSize, settings.headSize, settings.headSize);
      bodyPart.scaling.set(settings.bodySize, settings.bodySize, settings.bodySize);
      leftEarPart.scaling.set(settings.earSize, settings.earSize, settings.earSize);
      rightEarPart.scaling.set(settings.earSize, settings.earSize, settings.earSize);
      tailPart.scaling.set(settings.tailSize, settings.tailSize, settings.tailSize);
    }

    // mix of student written and ai code
    function update() {
      var time = performance.now() / 1000;

      // AI generated code for adjusting rotation speed and size
      var animationTime = time * settings.animationSpeed;
      // original animation idea using sine waves was student written, but to make it adjustable ai assistance was used. 
      var headAngle = Math.sin(animationTime * 3) * 0.1;
      var tailAngle = Math.sin(animationTime * 4) * 0.3;
      var walkAngle = Math.sin(animationTime * 5) * 0.3;

      headAngle = headAngle * settings.animationAmplitude;
      tailAngle = tailAngle * settings.animationAmplitude;
      walkAngle = walkAngle * settings.animationAmplitude;

      if (settings.headAnimation) {
        headPart.rotation.z = headAngle;
      } else {
        headPart.rotation.z = 0;
      }

      if (settings.tailAnimation) {
        tailPart.rotation.x = tailAngle;
      } else {
        tailPart.rotation.x = 0;
      }

      if (settings.walkAnimation) {
        frontLeftLegPart.rotation.x = walkAngle;
        frontRightLegPart.rotation.x = -walkAngle;
        backLeftLegPart.rotation.x = -walkAngle;
        backRightLegPart.rotation.x = walkAngle;
      } else {
        frontLeftLegPart.rotation.x = 0;
        frontRightLegPart.rotation.x = 0;
        backLeftLegPart.rotation.x = 0;
        backRightLegPart.rotation.x = 0;
      }

      // student written, establishes parent-child hierarchies
      var bodyWorld = updateTransformation(bodyPart.material, bodyPart.scaling, bodyPart.rotation, bodyPart.translation, rootWorld);

      var headWorld = updateTransformation(headPart.material, headPart.scaling, headPart.rotation, headPart.translation, bodyWorld);

      var leftEarWorld = updateTransformation(leftEarPart.material, leftEarPart.scaling, leftEarPart.rotation, leftEarPart.translation, headWorld);

      var rightEarWorld = updateTransformation(rightEarPart.material, rightEarPart.scaling, rightEarPart.rotation, rightEarPart.translation, headWorld);

      var tailWorld = updateTransformation(tailPart.material, tailPart.scaling, tailPart.rotation, tailPart.translation, bodyWorld);

      var frontLeftLegWorld = updateTransformation(frontLeftLegPart.material, frontLeftLegPart.scaling, frontLeftLegPart.rotation, frontLeftLegPart.translation, bodyWorld);

      var frontRightLegWorld = updateTransformation(frontRightLegPart.material, frontRightLegPart.scaling, frontRightLegPart.rotation, frontRightLegPart.translation, bodyWorld);

      var backLeftLegWorld = updateTransformation(backLeftLegPart.material, backLeftLegPart.scaling, backLeftLegPart.rotation, backLeftLegPart.translation, bodyWorld);

      var backRightLegWorld = updateTransformation(backRightLegPart.material, backRightLegPart.scaling, backRightLegPart.rotation, backRightLegPart.translation, bodyWorld);

      // AI-assisted code, debugging so build is successful
      void tailWorld;
      void frontLeftLegWorld; void frontRightLegWorld;
      void backLeftLegWorld; void backRightLegWorld;

      // Only certain cat models have tufts 
      if (leftTuftPart) {
        updateTransformation(leftTuftPart.material, leftTuftPart.scaling, leftTuftPart.rotation, leftTuftPart.translation, leftEarWorld);
        updateLighting(leftTuftPart.material);
      }
      if (rightTuftPart) {
        updateTransformation(rightTuftPart.material, rightTuftPart.scaling, rightTuftPart.rotation, rightTuftPart.translation, rightEarWorld);
        updateLighting(rightTuftPart.material);
      }

      updateLighting(bodyPart.material);
      updateLighting(headPart.material);
      updateLighting(leftEarPart.material);
      updateLighting(rightEarPart.material);
      updateLighting(tailPart.material);
      updateLighting(frontLeftLegPart.material);
      updateLighting(frontRightLegPart.material);
      updateLighting(backLeftLegPart.material);
      updateLighting(backRightLegPart.material);
    }

    // AI-generated to help w model loading
    applySettings();
    update();
    disposeCat?.();
    // AI-generated to avoid registering newly created materials/textures twice.
    container.removeAllFromScene();
    container.addAllToScene();
    // AI-generated: connect the optional upload to the newly loaded head.
    photoUpload.attach(headPart.material, faceTexture);
    // AI-generated: replace the fur input for cat materials only, including the head and tufts.
    const furMaterials = [bodyPart.material, headPart.material, leftEarPart.material,
      rightEarPart.material, tailPart.material, frontLeftLegPart.material,
      frontRightLegPart.material, backLeftLegPart.material, backRightLegPart.material];
    if (leftTuftPart) furMaterials.push(leftTuftPart.material);
    if (rightTuftPart) furMaterials.push(rightTuftPart.material);
    furUpload.attach(furMaterials, texture);
    scene.registerBeforeRender(update);
    applyCatSettings = applySettings;
    disposeCat = () => {
      scene.unregisterBeforeRender(update);
      container!.dispose();
    };
    modelSelect.value = preset;
    status.textContent = "";
  } finally {
    modelSelect.disabled = false;
  }
}

// AI-generated code for frontend backend connection
function updateCustomization() {
  applyCatSettings?.();
  light.intensity = settings.mainLight;
  skybox.setEnabled(settings.skybox); // Keep the cubemap alive for reflections.
}

// AI-generated: a named handler keeps the camera reset separate from UI setup.
function resetCamera() {
  camera.inertialAlphaOffset = 0;
  camera.inertialBetaOffset = 0;
  camera.inertialRadiusOffset = 0;
  camera.inertialPanningX = 0;
  camera.inertialPanningY = 0;
  // AI-generated: reset to the current camera setup above.
  camera.setTarget(new BABYLON.Vector3(-1.85, 0.5, -0.5));
  camera.alpha = Math.PI / 2.2;
  camera.beta = Math.PI / 2;
  camera.radius = 21;
}

// AI-generated: connect the controls once. Model switches replace only the active cat.
setupControls(updateCustomization, resetCamera, loadCat);
void loadCat("medium");

// Render the scene continuously
engine.runRenderLoop(() => {
  scene.render();
});

// Resize the canvas when the window changes size
window.addEventListener("resize", () => {
  engine.resize();
});

