import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const app = document.querySelector('#app');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0b1021');

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(5, 3, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
app.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1, 0);

const textureLoader = new THREE.TextureLoader();
const checkerDataUrl =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAD0lEQVR42mP8z8DwnwENBAB0QQIDzfBV+wAAAABJRU5ErkJggg==';
const boxTexture = textureLoader.load(checkerDataUrl);
boxTexture.colorSpace = THREE.SRGBColorSpace;
boxTexture.wrapS = THREE.RepeatWrapping;
boxTexture.wrapT = THREE.RepeatWrapping;
boxTexture.repeat.set(2, 2);

const ambientLight = new THREE.AmbientLight('#bfd0ff', 0.45);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight('#ffd699', 1.3);
directionalLight.position.set(5, 8, 3);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.set(2048, 2048);
directionalLight.shadow.camera.near = 0.1;
directionalLight.shadow.camera.far = 30;
scene.add(directionalLight);

const pointLight = new THREE.PointLight('#7dd3fc', 1.1, 25, 1.2);
pointLight.position.set(-4, 4, -2);
pointLight.castShadow = true;
pointLight.shadow.mapSize.set(1024, 1024);
scene.add(pointLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.7, metalness: 0.05 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.01;
ground.receiveShadow = true;
scene.add(ground);


function createTriangularPyramidGeometry(size = 1.2, height = 2.2) {
  const geometry = new THREE.BufferGeometry();
  
  const vertices = new Float32Array([
    0, 0, size,           
    size * 0.866, 0, -size * 0.5, 
    0, height, 0
  ]);
  
  const indices = new Uint16Array([
    0, 2, 1,
    0, 1, 3,
    1, 2, 3,
    2, 0, 3
  ]);
  
  const normals = new Float32Array([
    0, -1, 0,     
    0, -1, 0,
    0, -1, 0,
    0.577, 0.577, 0.577,  
    0.577, 0.577, 0.577,
    0.577, 0.577, 0.577,
    0.577, 0.577, 0.577
  ]);
  
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  
  return geometry;
}

const pyramid = new THREE.Mesh(
  createTriangularPyramidGeometry(1.2, 2.2),
  new THREE.MeshStandardMaterial({ color: '#e56b6f', roughness: 0.35, metalness: 0.25 })
);
pyramid.position.set(-2.5, 1.1, 0.5);
pyramid.castShadow = true;
scene.add(pyramid);

const texturedBox = new THREE.Mesh(
  new THREE.BoxGeometry(1.6, 1.6, 1.6),
  new THREE.MeshStandardMaterial({ 
    map: boxTexture, 
    color: '#ffffff',
    roughness: 0.4, 
    metalness: 0.2 
  })
);
texturedBox.position.set(0, 0.8, 0);
texturedBox.castShadow = true;
scene.add(texturedBox);

const sphere = new THREE.Mesh(
  new THREE.SphereGeometry(1, 32, 32),
  new THREE.MeshStandardMaterial({ color: '#60a5fa', roughness: 0.2, metalness: 0.6 })
);
sphere.position.set(3, 1.2, -1.5);
sphere.castShadow = true;
scene.add(sphere);

const torus = new THREE.Mesh(
  new THREE.TorusKnotGeometry(0.8, 0.25, 120, 12),
  new THREE.MeshStandardMaterial({ color: '#a78bfa', roughness: 0.45, metalness: 0.4 })
);
torus.position.set(2.2, 2.2, 2.4);
torus.castShadow = true;
scene.add(torus);

const helpers = new THREE.GridHelper(30, 30, '#2dd4bf', '#0f172a');
helpers.position.y = -0.009;
scene.add(helpers);

const dirIntensityInput = document.querySelector('#dirIntensity');
const dirColorInput = document.querySelector('#dirColor');
const pointIntensityInput = document.querySelector('#pointIntensity');
const boxColorInput = document.querySelector('#boxColor');
const ambientIntensityInput = document.querySelector('#ambientIntensity');

function updateUIBindings() {
  dirIntensityInput.addEventListener('input', () => {
    directionalLight.intensity = Number(dirIntensityInput.value);
  });

  dirColorInput.addEventListener('input', () => {
    directionalLight.color.set(dirColorInput.value);
  });

  pointIntensityInput.addEventListener('input', () => {
    pointLight.intensity = Number(pointIntensityInput.value);
  });

  ambientIntensityInput.addEventListener('input', () => {
    ambientLight.intensity = Number(ambientIntensityInput.value);
  });

  boxColorInput.addEventListener('input', () => {
    const color = new THREE.Color(boxColorInput.value);
    texturedBox.material.color.copy(color);
    texturedBox.material.map = null;
    texturedBox.material.needsUpdate = true;
  });
}

function resizeRenderer() {
  const { innerWidth, innerHeight } = window;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

window.addEventListener('resize', resizeRenderer);
updateUIBindings();
resizeRenderer();

function animate() {
  requestAnimationFrame(animate);
  torus.rotation.x += 0.01;
  torus.rotation.y += 0.008;
  texturedBox.rotation.y += 0.006;
  texturedBox.rotation.x += 0.005;
  controls.update();
  renderer.render(scene, camera);
}

animate();

