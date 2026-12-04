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

// Temporary lighting for default materials
const light = new BABYLON.DirectionalLight(
  "light",
  new BABYLON.Vector3(1, -1, -1),
  scene
);

light.intensity = 1;

// Vertex shader (student written)
var vertex_shader = `
  precision highp float;

  attribute vec3 position;
  attribute vec3 normal;

  varying vec3 worldNormal;
  varying vec3 worldPos;

  uniform mat4 myWorld;
  uniform mat4 view;
  uniform mat4 projection;

  void main() {
    vec4 p = vec4(position, 1.);
    mat3 normalMatrix = mat3(myWorld);
    worldNormal = normalMatrix * normal;
    vec4 worldPosition = myWorld * p;
    worldPos = worldPosition.xyz;
    gl_Position = projection * view * worldPosition;
  
  }
`;

// Fragment shader (student written)
var fragment_shader = `
  precision highp float;

  varying vec3 worldNormal;
  varying vec3 worldPos;

  uniform vec3 surfaceColor;
  uniform vec3 lightDirection;
  uniform float lightIntensity;
  uniform float ambientIntensity;
  uniform vec3 ambientColor;
  uniform vec3 viewPosition;
  uniform float shininess;
  uniform vec3 specularColor;


  void main() {
    vec3 n = normalize(worldNormal);
    vec3 l = normalize(-lightDirection);
    vec3 v = normalize(viewPosition - worldPos);
    vec3 h = normalize(l + v);
    float diffuse = max(0.0, dot(n, l));
    float specular = pow(max(0.0, dot(n, h)), shininess);
    if (diffuse <= 0.0){
    specular = 0.0;}
    vec3 c = lightIntensity * diffuse * surfaceColor;
    vec3 ambient = ambientIntensity * ambientColor;
    vec3 specularLight = lightIntensity * specular * specularColor;
    vec3 finalColor = c + ambient + specularLight;
    gl_FragColor = vec4(finalColor, 1.0);
    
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
      attributes: ["position", 'normal'],
      uniforms: ['myWorld', 'view', 'projection', 'surfaceColor', 'lightDirection', 'lightIntensity', 'ambientIntensity', 'ambientColor', 'viewPosition', 'shininess', 'specularColor']
    }
);
  return shaderMaterial

}

// originally student written, used ai to help figure out the best way to modularize the code though. 
function updateLighting(material: BABYLON.ShaderMaterial){
  material.setVector3("lightDirection", light.direction);
  material.setFloat("lightIntensity", light.intensity);
  material.setColor3("surfaceColor", new BABYLON.Color3(0.8, 0.6, 0.4));
  material.setFloat("ambientIntensity", 0.1);
  material.setColor3("ambientColor", light.diffuse);
  material.setVector3("viewPosition", camera.position);
  material.setFloat("shininess", 50.0);
  material.setColor3("specularColor", new BABYLON.Color3(1, 1, 1));
}

// originally student written, used ai to help figure out the best way to modularize the code though. 
function updateTransformation(material: BABYLON.ShaderMaterial, scaling: BABYLON.Vector3, rotation: BABYLON.Vector3, translation: BABYLON.Vector3){
  var myWorld = composeWorldMatrix(scaling, rotation, translation);
  material.setMatrix('myWorld', myWorld);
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

// Import cat model. AI assisted boilerplate code. 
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


  // parent child hierarchy, lab 5 bonus was main inspiration
  // NEED TO IMPLEMENT, EASIER TO DO IN BLENDER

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

  // student written
  function update() {
    var time = performance.now() / 1000;

  }
  scene.registerBeforeRender(update)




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
