import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const viewport = document.querySelector('#viewport');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0b1021');

const camera = new THREE.PerspectiveCamera(
  60,
  viewport.clientWidth / viewport.clientHeight,
  0.1,
  100
);

camera.position.set(5, 3, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
viewport.appendChild(renderer.domElement);


const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1, 0);
controls.update();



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
    -size * 0.866, 0, -size * 0.5,
    0, height, 0
  ]);
  

  const indices = new Uint16Array([
    0, 1, 2,
    0, 1, 3,
    1, 2, 3,
    2, 0, 3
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

// Часть 2
const gltfLoader = new GLTFLoader();
const loadedModels = [];
let selectedModel = null;
let transformControls = null;
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

transformControls = new TransformControls(camera, renderer.domElement);
scene.add(transformControls);

transformControls.addEventListener('dragging-changed', (e) => {
  controls.enabled = !e.value;
});

transformControls.addEventListener('objectChange', () => {
  if (selectedModel) updateTransformInputs();
});

let usingGizmo = false;
transformControls.addEventListener('mouseDown', () => (usingGizmo = true));
transformControls.addEventListener('mouseUp', () => {
  setTimeout(() => (usingGizmo = false), 0);
});


function loadModel(file) {
  const fileName = file.name;
  const fileExtension = fileName.toLowerCase().split('.').pop();

  if (fileExtension !== 'glb' && fileExtension !== 'gltf') {
    alert('Неподдерживаемый формат файла. Используйте .glb или .gltf');
    return;
  }
  
  const fileSizeMB = file.size / (1024 * 1024);
  if (fileSizeMB > 50) {
    if (!confirm(`Файл довольно большой (${fileSizeMB.toFixed(1)} MB). Продолжить загрузку?`)) {
      return;
    }
  }

  if (fileExtension === 'glb') {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const arrayBuffer = e.target.result;
        
        const view = new DataView(arrayBuffer, 0, 4);
        const magic = view.getUint32(0, true);
        if (magic !== 0x46546C67) {
          throw new Error('Неверный формат GLB файла');
        }
        
        gltfLoader.parse(arrayBuffer, '', (gltf) => {
          if (!gltf || !gltf.scene) {
            throw new Error('Модель не содержит сцену');
          }
          processLoadedModel(gltf.scene, fileName);
        }, (error) => {
          console.error('Ошибка парсинга модели:', error);
          alert('Ошибка загрузки модели .glb:\n' + (error.message || 'Файл поврежден или имеет неверный формат.\nУбедитесь, что файл является валидным GLB файлом.'));
        });
      } catch (error) {
        console.error('Ошибка обработки файла:', error);
        alert('Ошибка обработки файла:\n' + (error.message || 'Не удалось прочитать файл'));
      }
    };
    
    reader.onerror = () => {
      console.error('Ошибка чтения файла');
      alert('Ошибка чтения файла. Файл может быть поврежден.');
    };
    
    reader.readAsArrayBuffer(file);
  } else if (fileExtension === 'gltf') {
    const url = URL.createObjectURL(file);
    
    gltfLoader.load(
      url,
      (gltf) => {
        try {
          if (!gltf || !gltf.scene) {
            throw new Error('Модель не содержит сцену');
          }
          processLoadedModel(gltf.scene, fileName);
          URL.revokeObjectURL(url);
        } catch (error) {
          console.error('Ошибка обработки модели:', error);
          alert('Ошибка обработки модели:\n' + error.message);
          URL.revokeObjectURL(url);
        }
      },
      (progress) => {
        if (progress.lengthComputable) {
          const percentComplete = (progress.loaded / progress.total) * 100;
          console.log(`Загрузка .gltf: ${percentComplete.toFixed(1)}%`);
        }
      },
      (error) => {
        console.error('Ошибка загрузки модели .gltf:', error);
        let errorMessage = 'Ошибка загрузки модели .gltf.\n\n';
        
        if (error.message) {
          errorMessage += 'Детали: ' + error.message + '\n\n';
        }
        
        errorMessage += 'Возможные причины:\n';
        errorMessage += '• Файл поврежден или имеет неверный формат\n';
        errorMessage += '• Модель ссылается на внешние файлы (.bin, текстуры), которые не загружены\n';
        errorMessage += '• Файл не является валидным GLTF файлом\n\n';
        errorMessage += 'Рекомендация: Используйте формат .glb (все ресурсы в одном файле)';
        
        alert(errorMessage);
        URL.revokeObjectURL(url);
      }
    );
  }
}


function processLoadedModel(model, fileName) {

  model.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  
  if (maxDim > 0) {
    const scale = 2 / maxDim;
    model.scale.multiplyScalar(scale);
    model.position.sub(center.multiplyScalar(scale));
  }
  model.position.y += 1;
  
  model.userData.name = fileName.replace(/\.(glb|gltf)$/i, '');
  model.userData.fileName = fileName;
  
  scene.add(model);
  loadedModels.push(model);

  updateModelSelect();

  
  selectModel(model);

  console.log(`Модель "${model.userData.name}" загружена`);
}

function updateModelSelect() {
  const select = document.querySelector('#modelSelect');
  const currentValue = select.value;
  
  if (loadedModels.length === 0) {
    select.innerHTML = '<option value="">-- Загрузите модель сначала --</option>';
  } else {
    select.innerHTML = '<option value="">-- Выберите модель --</option>';
    
    loadedModels.forEach((model, index) => {
      const option = document.createElement('option');
      option.value = index;
      option.textContent = model.userData.name || model.userData.fileName || `Модель ${index + 1}`;
      if (`${index}` === currentValue) {
        option.selected = true;
      }
      select.appendChild(option);
    });
  }
}

// Выбор модели
function selectModel(model) {
  if (selectedModel === model) return;
  
  selectedModel = model;
  
  if (model) {
    transformControls.attach(model);
    transformControls.setMode('translate');
    updateTransformInputs();
    
    document.querySelector('#transformPlaceholder').style.display = 'none';
    document.querySelector('#transformControls').style.display = 'block';
    document.querySelector('#modeIndicator').style.display = 'block';
    
    document.querySelector('#modelSelect').value = loadedModels.indexOf(model).toString();
    
    document.querySelectorAll('.btn-mode').forEach(btn => btn.classList.remove('active'));
    document.querySelector('#modeTranslate').classList.add('active');
    updateModeIndicator('translate');
  } else {
    transformControls.detach();
    
    document.querySelector('#transformPlaceholder').style.display = 'block';
    document.querySelector('#transformControls').style.display = 'none';
    document.querySelector('#modeIndicator').style.display = 'none';
    
    document.querySelector('#modelSelect').value = '';
  }
}

function updateModeIndicator(mode) {
  const indicator = document.querySelector('#modeIndicatorText');
  const modeNames = {
    'translate': 'Перемещение (W)',
    'rotate': 'Вращение (E)',
    'scale': 'Масштаб (R)'
  };
  
  if (indicator && selectedModel) {
    indicator.textContent = `Режим: ${modeNames[mode] || 'Неизвестно'}`;
    document.querySelector('#modeIndicator').style.display = 'block';
  }
}

function showTemporaryIndicator(text) {
  const tempIndicator = document.querySelector('#modeIndicatorText');
  if (tempIndicator) {
    tempIndicator.textContent = text;
    document.querySelector('#modeIndicator').style.display = 'block';
    setTimeout(() => {
      if (!selectedModel) {
        document.querySelector('#modeIndicator').style.display = 'none';
      }
    }, 2000);
  }
}

function updateTransformInputs() {
  if (!selectedModel) return;
  
  const pos = selectedModel.position;
  const rot = selectedModel.rotation;
  const scale = selectedModel.scale;
  
  document.querySelector('#posX').value = pos.x.toFixed(2);
  document.querySelector('#posY').value = pos.y.toFixed(2);
  document.querySelector('#posZ').value = pos.z.toFixed(2);
  
  document.querySelector('#rotX').value = Math.round(THREE.MathUtils.radToDeg(rot.x));
  document.querySelector('#rotY').value = Math.round(THREE.MathUtils.radToDeg(rot.y));
  document.querySelector('#rotZ').value = Math.round(THREE.MathUtils.radToDeg(rot.z));
  
  document.querySelector('#scaleX').value = scale.x.toFixed(2);
  document.querySelector('#scaleY').value = scale.y.toFixed(2);
  document.querySelector('#scaleZ').value = scale.z.toFixed(2);
}

function updateModelFromInputs() {
  if (!selectedModel || transformControls.dragging) return;
  
  const posX = parseFloat(document.querySelector('#posX').value) || 0;
  const posY = parseFloat(document.querySelector('#posY').value) || 0;
  const posZ = parseFloat(document.querySelector('#posZ').value) || 0;
  
  const rotX = THREE.MathUtils.degToRad(parseFloat(document.querySelector('#rotX').value) || 0);
  const rotY = THREE.MathUtils.degToRad(parseFloat(document.querySelector('#rotY').value) || 0);
  const rotZ = THREE.MathUtils.degToRad(parseFloat(document.querySelector('#rotZ').value) || 0);
  
  const scaleX = parseFloat(document.querySelector('#scaleX').value) || 1;
  const scaleY = parseFloat(document.querySelector('#scaleY').value) || 1;
  const scaleZ = parseFloat(document.querySelector('#scaleZ').value) || 1;
  
  selectedModel.position.set(posX, posY, posZ);
  selectedModel.rotation.set(rotX, rotY, rotZ);
  selectedModel.scale.set(scaleX, scaleY, scaleZ);
  
  transformControls.update();
}

function onMouseClick(event) {
  if (transformControls.dragging) return;
  
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  
  raycaster.setFromCamera(mouse, camera);
  
  const intersects = raycaster.intersectObjects(loadedModels, true);
  
  if (intersects.length > 0) {
    let object = intersects[0].object;
    let model = null;
    
    while (object && object !== scene) {
      if (loadedModels.includes(object)) {
        model = object;
        break;
      }
      object = object.parent;
    }
    
    if (model) {
      selectModel(model);
    }
  } else {
    
    if (!event.target.closest('#ui')) {
      selectModel(null);
    }
  }
}

function initPart2UI() {
  const fileInput = document.querySelector('#fileInput');
  const fileInputButton = document.querySelector('#fileInputButton');
  const dropZone = document.querySelector('#dropZone');
  const modelSelect = document.querySelector('#modelSelect');
  
  fileInputButton.addEventListener('click', () => {
    fileInput.click();
  });
  
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
      loadModel(file);
      fileInput.value = '';
    } else {
      alert('Пожалуйста, выберите файл .glb или .gltf');
    }
  });
  
  // Drag and Drop
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });
  
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });
  
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    
    const files = Array.from(e.dataTransfer.files);
    const modelFile = files.find(f => f.name.endsWith('.glb') || f.name.endsWith('.gltf'));
    
    if (modelFile) {
      loadModel(modelFile);
    } else {
      alert('Пожалуйста, перетащите файл .glb или .gltf');
    }
  });
  
  // Выбор модели из списка
  modelSelect.addEventListener('change', (e) => {
    const index = parseInt(e.target.value);
    if (index >= 0 && index < loadedModels.length) {
      selectModel(loadedModels[index]);
    } else {
      selectModel(null);
    }
  });
  
  document.querySelector('#modeTranslate').addEventListener('click', () => {
    if (selectedModel) {
      transformControls.setMode('translate');
      document.querySelectorAll('.btn-mode').forEach(btn => btn.classList.remove('active'));
      document.querySelector('#modeTranslate').classList.add('active');
      updateModeIndicator('translate');
    } else {
      alert('Сначала загрузите и выберите модель');
    }
  });
  
  document.querySelector('#modeRotate').addEventListener('click', () => {
    if (selectedModel) {
      transformControls.setMode('rotate');
      document.querySelectorAll('.btn-mode').forEach(btn => btn.classList.remove('active'));
      document.querySelector('#modeRotate').classList.add('active');
      updateModeIndicator('rotate');
    } else {
      alert('Сначала загрузите и выберите модель');
    }
  });
  
  document.querySelector('#modeScale').addEventListener('click', () => {
    if (selectedModel) {
      transformControls.setMode('scale');
      document.querySelectorAll('.btn-mode').forEach(btn => btn.classList.remove('active'));
      document.querySelector('#modeScale').classList.add('active');
      updateModeIndicator('scale');
    } else {
      alert('Сначала загрузите и выберите модель');
    }
  });
  
  document.querySelector('#deselect').addEventListener('click', () => {
    selectModel(null);
  });

  ['posX', 'posY', 'posZ', 'rotX', 'rotY', 'rotZ', 'scaleX', 'scaleY', 'scaleZ'].forEach(id => {
    const input = document.querySelector(`#${id}`);
    input.addEventListener('input', updateModelFromInputs);
    input.addEventListener('change', updateModelFromInputs);
  });
  
renderer.domElement.addEventListener('click', (event) => {
  if (event.target.closest('#ui')) return;
  if (transformControls.dragging) return;
  if (usingGizmo) return; 
  onMouseClick(event);
});

  // Горячие клавиши
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    
    const key = e.key.toLowerCase();
    
    if (['w', 'e', 'r'].includes(key)) {
      e.preventDefault();
      
      switch (key) {
        case 'w':
          if (selectedModel) {
            transformControls.setMode('translate');
            document.querySelectorAll('.btn-mode').forEach(btn => btn.classList.remove('active'));
            document.querySelector('#modeTranslate').classList.add('active');
            updateModeIndicator('translate');
          } else {
            // Показываем подсказку даже если модель не выбрана
            showTemporaryIndicator('Режим: Перемещение (W) - Сначала выберите модель!');
          }
          break;
        case 'e':
          if (selectedModel) {
            transformControls.setMode('rotate');
            document.querySelectorAll('.btn-mode').forEach(btn => btn.classList.remove('active'));
            document.querySelector('#modeRotate').classList.add('active');
            updateModeIndicator('rotate');
          } else {
            showTemporaryIndicator('Режим: Вращение (E) - Сначала выберите модель!');
          }
          break;
        case 'r':
          if (selectedModel) {
            transformControls.setMode('scale');
            document.querySelectorAll('.btn-mode').forEach(btn => btn.classList.remove('active'));
            document.querySelector('#modeScale').classList.add('active');
            updateModeIndicator('scale');
          } else {
            showTemporaryIndicator('Режим: Масштаб (R) - Сначала выберите модель!');
          }
          break;
      }
    } else if (e.key === 'Escape' || key === 'escape') {
      e.preventDefault();
      selectModel(null);
    }
  });
}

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
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
}


window.addEventListener('resize', resizeRenderer);
updateUIBindings();
initPart2UI();
resizeRenderer();

function animate() {
  requestAnimationFrame(animate);
  
  if (!selectedModel) {
    torus.rotation.x += 0.01;
    torus.rotation.y += 0.008;
    texturedBox.rotation.y += 0.006;
    texturedBox.rotation.x += 0.005;
  }
  
  controls.update();
  renderer.render(scene, camera);
}

animate();

