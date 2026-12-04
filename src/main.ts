// The initial Babylon project setup (AI generated, reviewed)
// The implementation of the shaders, translation/scaling/rotation matrixes, etc are student written.
import "./style.css";
import * as BABYLON from "@babylonjs/core";
import "@babylonjs/loaders/glTF";

const canvas = document.querySelector<HTMLCanvasElement>("#renderCanvas")!;

const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);
// match the scene's coordinate system to the imported GLB model, which is right handed
scene.useRightHandedSystem = true;

scene.clearColor = new BABYLON.Color4(0.9, 0.9, 0.9, 1);

// Camera setup (student written)
var camera = new BABYLON.ArcRotateCamera(
  "Camera",
  0.9,
  Math.PI / 3,
  25,
  new BABYLON.Vector3(0, 0, 0),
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

// AI implementation to import picture from directory. 
var texture = new BABYLON.Texture(
    `${import.meta.env.BASE_URL}textures/cat_base_texture.jpeg`,
    scene, true, false
);

var faceTexture = new BABYLON.Texture(
    `${import.meta.env.BASE_URL}textures/cat_face_texture.jpeg`,
    scene, true, false
);

var blendMask = new BABYLON.Texture(
    `${import.meta.env.BASE_URL}textures/cat_blend_mask.jpeg`,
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

// Vertex shader (student written)
var vertex_shader = `
  precision highp float;

  attribute vec3 position;
  attribute vec3 normal;
  attribute vec2 uv;

  varying vec3 worldNormal;
  varying vec3 worldPos;
  varying vec2 vUV;

  uniform mat4 myWorld;
  uniform mat4 view;
  uniform mat4 projection;

  void main() {
    vUV = uv;
    vec4 p = vec4(position, 1.);
    mat3 normalMatrix = mat3(myWorld);
    worldNormal = normalMatrix * normal;
    vec4 worldPosition = myWorld * p;
    worldPos = worldPosition.xyz;
    gl_Position = projection * view * worldPosition;
  
  }
`;

// Fragment shader (student written, but fill lighting implementation was ai-assisted)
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


  void main() {
    vec3 baseColor = texture2D(mainTexture, vUV).rgb;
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
function createShaderMaterial(name: string){
  // Custom shader material (student written)
  var shaderMaterial = new BABYLON.ShaderMaterial(
    name,
    scene,
    {
      vertexSource: vertex_shader,
      fragmentSource: fragment_shader
    },
    {
      attributes: ['position', 'normal', 'uv'],
      uniforms: ['myWorld', 'view', 'projection', 'surfaceColor', 'lightDirection', 'lightIntensity', 'ambientIntensity', 'ambientColor', 'viewPosition', 'shininess', 'specularColor', 'fillLightDirection', 'fillLightIntensity'],
      samplers: ['mainTexture', 'reflectionTexture', 'faceTexture', 'blendMask']
    }
);
  shaderMaterial.setTexture("mainTexture", texture);
  shaderMaterial.setFloat("reflectivity", 0.0);
  shaderMaterial.setTexture("reflectionTexture", skyboxMaterial.reflectionTexture);
  shaderMaterial.setTexture("faceTexture", faceTexture);
  shaderMaterial.setTexture("blendMask", blackMask);
  return shaderMaterial

}

// originally student written, used ai to help figure out the best way to modularize the code though. 
function updateLighting(material: BABYLON.ShaderMaterial){
  material.setVector3("lightDirection", light.direction);
  material.setFloat("lightIntensity", light.intensity);
  material.setColor3("surfaceColor", new BABYLON.Color3(0.8, 0.8, 0.8));
  material.setFloat("ambientIntensity", 0.2);
  material.setColor3("ambientColor", light.diffuse);
  material.setVector3("viewPosition", camera.position);
  material.setFloat("shininess", 25.0);
  material.setColor3("specularColor", new BABYLON.Color3(0.25, 0.25, 0.25));
  material.setVector3("fillLightDirection", new BABYLON.Vector3(1, -0.5, 1));
  material.setFloat("fillLightIntensity", 0.25);
}

// originally student written, used ai to help figure out the best way to modularize the code though. 
function updateTransformation(material: BABYLON.ShaderMaterial, scaling: BABYLON.Vector3, rotation: BABYLON.Vector3, translation: BABYLON.Vector3, parentWorld: BABYLON.Matrix){
  var localMatrix = composeWorldMatrix(scaling, rotation, translation);
  var worldMatrix = applyParentMatrix(localMatrix, parentWorld);

  material.setMatrix('myWorld', worldMatrix);
  return worldMatrix;
}

// originally student written, used ai to help figure out the best way to modularize the code though. 
function createBodyPart(mesh: BABYLON.AbstractMesh) {
    var scaling = new BABYLON.Vector3(1, 1, 1);
    var rotation = new BABYLON.Vector3(0, 0, 0);
    var translation = new BABYLON.Vector3(
        mesh.position.x,
        mesh.position.y,
        mesh.position.z
    );

    var material = createShaderMaterial(mesh.name + "Material");
    mesh.material = material;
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

// Import cat model. AI modified boilerplate code. 
// the functions for scaling and translation were written by hand. 
async function loadCat() {
  await BABYLON.SceneLoader.ImportMeshAsync(
    "",
    `${import.meta.env.BASE_URL}models/`,
    "cat.glb",
    scene
  );

  const head = scene.getMeshByName("Head")!;
  const body = scene.getMeshByName("Body")!;
  const leftEar = scene.getMeshByName("LeftEar")!;
  const rightEar = scene.getMeshByName("RightEar")!;
  const tail = scene.getMeshByName("Tail")!;

  const frontLeftLeg = scene.getMeshByName("FrontLeftLeg")!;
  const frontRightLeg = scene.getMeshByName("FrontRightLeg")!;
  const backLeftLeg = scene.getMeshByName("BackLeftLeg")!;
  const backRightLeg = scene.getMeshByName("BackRightLeg")!;
  const root = scene.getTransformNodeByName("CatRoot")!;


  // student written, look at comments for helper functions to see how ai was used. 
  var bodyPart = createBodyPart(body);
  var headPart = createBodyPart(head);
  var leftEarPart = createBodyPart(leftEar);
  var rightEarPart = createBodyPart(rightEar);
  var tailPart = createBodyPart(tail);

  var frontLeftLegPart = createBodyPart(frontLeftLeg);
  var frontRightLegPart = createBodyPart(frontRightLeg);
  var backLeftLegPart = createBodyPart(backLeftLeg);
  var backRightLegPart = createBodyPart(backRightLeg);

  // AI assisted, reviewed (helps with calculations when setting up parent child relationships)
  var rootWorld = BABYLON.Matrix.FromArray(
    makeTranslationMatrix(
        root.position.x,
        root.position.y,
        root.position.z
    )
);

  headPart.scaling.x = 1.3;
  headPart.scaling.y = 1.3;
  headPart.scaling.z = 1.3;
  headPart.material.setTexture("blendMask", blendMask);

    // student written, look at comments for helper functions to see how ai was used. 
  function update() {
    var time = performance.now() / 1000;

    headPart.rotation.z = Math.sin(time * 3) * 0.1;
    tailPart.rotation.x = Math.sin(time * 4) * 0.3;

    var bodyWorld = updateTransformation(bodyPart.material, bodyPart.scaling, bodyPart.rotation, bodyPart.translation, rootWorld);

    var headWorld = updateTransformation(headPart.material, headPart.scaling, headPart.rotation, headPart.translation, bodyWorld);

    var leftEarWorld = updateTransformation(leftEarPart.material, leftEarPart.scaling, leftEarPart.rotation, leftEarPart.translation, headWorld);

    var rightEarWorld = updateTransformation(rightEarPart.material, rightEarPart.scaling, rightEarPart.rotation, rightEarPart.translation, headWorld);

    var tailWorld = updateTransformation(tailPart.material, tailPart.scaling, tailPart.rotation, tailPart.translation, bodyWorld);

    var frontLeftLegWorld = updateTransformation(frontLeftLegPart.material, frontLeftLegPart.scaling, frontLeftLegPart.rotation, frontLeftLegPart.translation, bodyWorld);

    var frontRightLegWorld = updateTransformation(frontRightLegPart.material, frontRightLegPart.scaling, frontRightLegPart.rotation, frontRightLegPart.translation, bodyWorld);

    var backLeftLegWorld = updateTransformation(backLeftLegPart.material, backLeftLegPart.scaling, backLeftLegPart.rotation, backLeftLegPart.translation, bodyWorld);

    var backRightLegWorld = updateTransformation(backRightLegPart.material, backRightLegPart.scaling, backRightLegPart.rotation, backRightLegPart.translation, bodyWorld);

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

scene.registerBeforeRender(update);

}

loadCat();

// Render the scene continuously
engine.runRenderLoop(() => {
  scene.render();
});

// Resize the canvas when the window changes size
window.addEventListener("resize", () => {
  engine.resize();
});
