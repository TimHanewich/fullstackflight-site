import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';

const $ = id => document.getElementById(id);
const { clamp, radToDeg } = THREE.MathUtils;
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = vec(0, 1, 0);
const DOWN = vec(0, -1, 0);
const SETTINGS = {
  // The park export uses meters, Blender's Z-up maps to glTF's Y-up.
  // Grass just east of the main pavilion, opposite the northern picnic table.
  launchX: (497 - 580) * 0.32,
  launchZ: (299 - 320) * 0.32,
  launchYaw: -Math.PI / 2,
  aircraftWidth: 0.38,
  // The GLB nose points +Z; rotate the model to match the simulator's -Z forward axis.
  modelYaw: Math.PI,
  idleCommand: 0.08,
  maxCommand: 0.25,
  hoverCommand: 0.16,
  maxStickRate: THREE.MathUtils.degToRad(90), // Full-stick pitch, yaw and roll.
  maxThrustRatio: 2.10, // Full-throttle thrust relative to aircraft weight.
  idleThrustRatio: 0.10, // Fraction of level hover thrust at zero trigger.
  terminalFallSpeed: 25, // m/s, estimated for a motors-off descent.
  gravity: 9.81,
  windStrength: 2.7, // 0 = calm, 1 = light park breeze, 2 = breezy
  inputHz: 20, // Match the PC transmitter's controller polling rate.
  step: 1 / 120
};

// Same normalized tanh response and dead zones as the PC transmitter.
function stick(value, deadZone) {
  const travel = clamp((Math.abs(value) - deadZone) / (1 - deadZone), 0, 1);
  const base = Math.tanh(-2);
  return Math.sign(value) * (Math.tanh(2 * (travel - 1)) - base) / -base;
}

function getController() {
  if (!navigator.getGamepads) return { message: 'Gamepad API unavailable.' };
  try {
    const connected = Array.from(navigator.getGamepads()).filter(pad => pad?.connected);
    const standard = connected.filter(pad => pad.mapping === 'standard' && pad.axes.length >= 4 && pad.buttons.length >= 8);
    const pad = standard.find(pad => /xbox|xinput/i.test(pad.id)) ?? standard[0];
    if (pad) return { pad, message: `Controller: ${pad.id || 'Standard gamepad'}` };
    if (connected.length) return { message: 'Nonstandard controller mapping.' };
    return { message: 'Connect a gamepad and press a button.' };
  } catch {
    return { message: 'Gamepad access blocked. Try Chrome or Edge on localhost or HTTPS.' };
  }
}

async function loadModel(loader, filename) {
  try {
    return (await loader.loadAsync(new URL(`../models/${filename}`, import.meta.url).href)).scene;
  } catch (error) {
    throw new Error(`Could not load ${filename}. Check that it is in the models folder.`, { cause: error });
  }
}

function makeAircraft(model) {
  const craft = new THREE.Group();
  const mount = new THREE.Group();
  mount.rotation.y = SETTINGS.modelYaw;
  mount.add(model);
  craft.add(mount);
  const bounds = new THREE.Box3().setFromObject(mount);
  const size = bounds.getSize(vec());
  const width = Math.max(size.x, size.z);
  if (!Number.isFinite(width) || width <= 0) throw new Error('The quadcopter model has no usable mesh bounds.');
  const scale = SETTINGS.aircraftWidth / width;
  const center = bounds.getCenter(vec());
  const visual = new THREE.Group();
  visual.scale.setScalar(scale);
  visual.position.copy(center).multiplyScalar(-scale);
  visual.add(mount);
  craft.add(visual);
  visual.updateMatrixWorld(true);

  const rotors = [];
  const hubs = [];
  for (let n = 1; n <= 4; n++) {
    const hub = model.getObjectByName(`Motor_${n}_prop_central_hub`);
    if (!hub) continue;
    hubs.push(craft.worldToLocal(hub.getWorldPosition(vec())));
    const bladeName = `Motor_${n}_smoked_prop_blade_`;
    const blades = [];
    model.traverse(node => {
      if (node.name.startsWith(bladeName) && !node.parent?.name.startsWith(bladeName)) blades.push(node);
    });
    if (!blades.length) continue;
    const pivot = new THREE.Group();
    pivot.position.copy(visual.worldToLocal(hub.getWorldPosition(vec())));
    visual.add(pivot);
    for (const blade of blades) pivot.attach(blade);
    rotors.push({ pivot, direction: n === 1 || n === 4 ? 1 : -1 });
  }
  // Locate the front motors in flight coordinates, after the model's yaw correction.
  const [left, right] = hubs.sort((a, b) => a.z - b.z).slice(0, 2).sort((a, b) => a.x - b.x);
  const fpvMount = left && right ? {
    center: left.clone().lerp(right, 0.5),
    halfSpan: Math.max((right.x - left.x) / 2, 0.06)
  } : { center: vec(0, 0, -0.11), halfSpan: 0.12 };
  // In FPV keep only the front, outboard details. The camera, antenna,
  // wiring and center frame stay intact for the external views.
  const fpvHidden = [];
  const frontEdge = fpvMount.center.z + fpvMount.halfSpan * 0.8;
  const frontRotors = new Set(rotors.filter(({ pivot }) =>
    craft.worldToLocal(pivot.getWorldPosition(vec())).z < frontEdge
  ).map(({ pivot }) => pivot));
  const partBounds = new THREE.Box3();
  const partCenter = vec();
  craft.updateMatrixWorld(true);
  craft.traverse(part => {
    if (!part.isMesh || !part.visible) return;
    for (let parent = part.parent; parent && parent !== craft; parent = parent.parent) {
      if (frontRotors.has(parent)) return;
    }
    // Classify in the aircraft's neutral pose so banking doesn't change visibility.
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
    partBounds.copy(part.geometry.boundingBox).applyMatrix4(part.matrixWorld).getCenter(partCenter);
    const outboard = Math.abs(partCenter.x - fpvMount.center.x) > fpvMount.halfSpan * 0.48;
    if (!outboard || partCenter.z >= frontEdge) fpvHidden.push(part);
  });
  fpvMount.hiddenParts = fpvHidden;
  return { craft, rotors, fpvMount, clearance: Math.max(0.055, scale * size.y / 2 + 0.016) };
}

function lightPark(renderer, park, bounds, sun) {
  const finishes = new Set();
  park.traverse(mesh => {
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mesh.receiveShadow = true;
    mesh.castShadow = materials.some(mat => !mat.transparent || mat.alphaTest > 0);
    for (const mat of materials) {
      if (finishes.has(mat)) continue;
      finishes.add(mat);
      // Keep authored roughness maps, metal, glass and water as exported.
      if (!mat.isMeshStandardMaterial || mat.roughnessMap || mat.metalnessMap || mat.metalness > 0.2 ||
          mat.transparent || mat.transmission || /glass|water|mirror|chrome/i.test(mat.name)) continue;
      mat.roughness = Math.max(mat.roughness, 0.82);
    }
  });

  // Fit the shadow map to the park in sun space, independent of the flight camera.
  const center = bounds.getCenter(vec());
  const distance = bounds.getSize(vec()).length() + 5;
  sun.position.setLength(distance).add(center);
  sun.target.position.copy(center);
  sun.parent.add(sun.target);
  const camera = sun.shadow.camera;
  camera.position.copy(sun.position);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const box = bounds.clone().applyMatrix4(camera.matrixWorldInverse);
  camera.left = box.min.x - 1;
  camera.right = box.max.x + 1;
  camera.bottom = box.min.y - 1;
  camera.top = box.max.y + 1;
  camera.near = -box.max.z - 1;
  camera.far = -box.min.z + 1;
  camera.updateProjectionMatrix();

  // Only static scenery casts into this map. Keep the moving contact marker separate.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.00015;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
}

export async function start() {
  const canvas = $('scene');
  const notice = $('notice');
  notice.textContent = 'Loading Nokomis Community Park and Centauri…';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  // Keep the horizon color as a fallback while the panorama loads.
  scene.background = new THREE.Color(0xa9d0e9);
  new THREE.TextureLoader().load(new URL('./park-sky.jpg', import.meta.url).href, sky => {
    sky.colorSpace = THREE.SRGBColorSpace;
    sky.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = sky;
  });
  scene.fog = new THREE.FogExp2(0xa9d0e9, 0.0045);
  const camera = new THREE.PerspectiveCamera(64, 1, 0.025, 1800);
  const sun = new THREE.DirectionalLight(0xffeed5, 2.65);
  sun.position.set(-48, 75, 32);
  scene.add(sun, new THREE.HemisphereLight(0xdceeff, 0xb6ab87, 1.45));

  try {
    const loader = new GLTFLoader();
    const [park, model] = await Promise.all([loadModel(loader, 'park.glb'), loadModel(loader, 'quadcopter.glb')]);
    for (const light of park.getObjectsByProperty('isLight', true)) light.removeFromParent();
    for (const light of model.getObjectsByProperty('isLight', true)) light.removeFromParent();
    scene.add(park);
    park.updateMatrixWorld(true);
    // BVHs keep terrain, motion and camera raycasts out of the full triangle scan.
    const obstacles = [];
    park.traverse(object => {
      if (!object.isMesh || !object.geometry.attributes.position?.count) return;
      // Individual grass blades are visual detail, not solid obstacles.
      for (let node = object; node && node !== park; node = node.parent) {
        if (/pavilion verge/i.test(node.name)) return;
      }
      const geometry = object.geometry;
      geometry.boundsTree ??= new MeshBVH(geometry, { indirect: true });
      object.raycast = acceleratedRaycast;
      obstacles.push(object);
    });
    const parkBounds = new THREE.Box3().setFromObject(park);
    if (!obstacles.length || parkBounds.isEmpty()) throw new Error('The park model has no usable mesh bounds.');
    lightPark(renderer, park, parkBounds, sun);
    const { craft, rotors, fpvMount, clearance } = makeAircraft(model);
    scene.add(craft);
    run({ renderer, scene, camera, canvas, craft, rotors, fpvMount, clearance, obstacles, parkBounds, notice });
  } catch (error) {
    renderer.dispose();
    throw error;
  }
}

function run({ renderer, scene, camera, canvas, craft, rotors, fpvMount, clearance, obstacles, parkBounds, notice }) {
  const raycaster = new THREE.Raycaster();
  raycaster.firstHitOnly = true;
  const hits = [];
  const origin = vec();
  const direction = vec();
  const floor = parkBounds.min.y - 0.2;
  const ceiling = parkBounds.max.y + 100;
  function cast(from, toward, distance) {
    if (distance <= 0) return undefined;
    raycaster.set(from, toward);
    raycaster.far = distance;
    hits.length = 0;
    raycaster.intersectObjects(obstacles, false, hits);
    return hits[0];
  }
  function surface(x, y, z) {
    return cast(origin.set(x, y, z), DOWN, y - floor)?.point.y ?? floor;
  }
  const launch = vec(
    clamp(SETTINGS.launchX, parkBounds.min.x, parkBounds.max.x),
    ceiling,
    clamp(SETTINGS.launchZ, parkBounds.min.z, parkBounds.max.z)
  );
  launch.y = surface(launch.x, launch.y, launch.z) + clearance;

  // A soft contact marker makes the aircraft easier to place without shadowing the entire park.
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 64;
  const ctx = shadowCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 3, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(15,24,20,.8)');
  gradient.addColorStop(1, 'rgba(15,24,20,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shadowMap = new THREE.CanvasTexture(shadowCanvas);
  shadowMap.colorSpace = THREE.SRGBColorSpace;
  const marker = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: shadowMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  }));
  marker.rotation.x = -Math.PI / 2;
  scene.add(marker);

  // Air speeds in m/s. Slow shifts set the breeze; shorter eddies disturb a hover.
  const breeze = vec(0.32, 0, -0.18);
  const gust = vec();
  const gustTarget = vec();
  const eddy = vec();
  const eddyTarget = vec();
  const wind = vec();
  const windToggle = $('wind-enabled');
  let gustTime = 0;
  let eddyTime = 0;
  function clearWind() {
    gust.set(0, 0, 0);
    eddy.set(0, 0, 0);
    gustTime = eddyTime = 0;
  }
  windToggle.addEventListener('change', clearWind);
  function updateWind(dt) {
    gustTime -= dt;
    eddyTime -= dt;
    if (gustTime <= 0) {
      gustTime = 1.5 + Math.random() * 2.5;
      gustTarget.randomDirection().multiplyScalar(0.35 + Math.random() * 0.65);
      gustTarget.y *= 0.12;
    }
    if (eddyTime <= 0) {
      eddyTime = 0.18 + Math.random() * 0.32;
      eddyTarget.randomDirection().multiplyScalar(0.32);
      eddyTarget.y *= 0.35;
    }
    gust.lerp(gustTarget, 1 - Math.exp(-dt / 0.85));
    eddy.lerp(eddyTarget, 1 - Math.exp(-dt / 0.13));
    wind.copy(breeze).add(gust).add(eddy).multiplyScalar(SETTINGS.windStrength);
  }

  const velocity = vec();
  const lift = vec();
  const next = vec();
  const cameraEye = vec();
  const cameraTarget = vec();
  const desiredEye = vec();
  const desiredTarget = vec();
  const views = ['Chase', 'FPV', 'Pilot'];
  const inputs = { trigger: 0, pitch: 0, roll: 0, yaw: 0 };
  const gamepadButtons = [0, 1, 3, 8];
  let buttons = new Set();
  let activePad;
  let armed = false;
  let command = 0;
  let grounded = true;
  let crashed = false;
  let view = views.indexOf('FPV');
  const angularRates = vec();
  const bodyStep = new THREE.Quaternion();
  const localGust = vec();
  const inverseAttitude = new THREE.Quaternion();
  let gustPitch = 0;
  let gustRoll = 0;
  function applyBuffet(dt) {
    // Only changing air tilts the quad. Resolve the gust in the quad's own axes.
    localGust.copy(gust).addScaledVector(eddy, 0.65).multiplyScalar(SETTINGS.windStrength)
      .applyQuaternion(inverseAttitude.copy(craft.quaternion).invert());
    const settled = !windToggle.checked && Math.abs(gustPitch) + Math.abs(gustRoll) < 0.00001;
    const response = settled ? 1 : 1 - Math.exp(-dt / 0.17);
    const limit = THREE.MathUtils.degToRad(4.05);
    // Apply just the change in tilt so a sustained gust doesn't keep rolling the quad.
    const pitchStep = (clamp(localGust.z * 0.03, -limit, limit) - gustPitch) * response;
    const rollStep = (clamp(localGust.x * 0.03, -limit, limit) - gustRoll) * response;
    gustPitch += pitchStep;
    gustRoll += rollStep;
    angularRates.x += pitchStep / dt;
    angularRates.z += rollStep / dt;
  }
  const rotationStep = new THREE.Euler(0, 0, 0, 'YXZ');
  let snapCamera = true;
  const inputIntervalMs = 1000 / SETTINGS.inputHz;
  let nextInputTime = 0;
  let previousTime;
  let accumulator = 0;
  let lastHud = -Infinity;
  let stopped = false;
  const setText = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };

  function disarm(message = '') {
    armed = false;
    command = 0;
    updateThrottle(0);
    if (!crashed) notice.textContent = message;
  }
  function arm() {
    if (crashed) return;
    if (inputs.trigger > 0.03) {
      if (!armed) notice.textContent = 'Release the throttle, then arm again.';
      return;
    }
    armed = true;
    notice.textContent = '';
  }
  function reset() {
    crashed = false;
    disarm('Press A to arm, then gently squeeze the right trigger to take off.');
    clearWind();
    craft.position.copy(launch);
    craft.rotation.set(0, SETTINGS.launchYaw, 0, 'YXZ');
    velocity.set(0, 0, 0);
    angularRates.set(0, 0, 0);
    grounded = true;
    snapCamera = true;
    accumulator = 0;
  }
  function applyView() {
    for (const part of fpvMount.hiddenParts) part.visible = views[view] !== 'FPV';
    snapCamera = true;
    canvas.closest('.cockpit').classList.toggle('fpv', views[view] === 'FPV');
  }
  function changeView() {
    view = (view + 1) % views.length;
    applyView();
  }
  function interrupt(message) {
    disarm(message);
    previousTime = undefined;
    accumulator = 0;
    // Keep the last button state so a held A cannot re-arm after tabbing back.
  }
  function capture() {
    const { pad, message } = getController();
    setText('controller', pad ? pad.id || 'Standard gamepad' : message);
    const padId = pad ? `${pad.index}:${pad.id}` : undefined;
    const nextButtons = new Set(pad ? gamepadButtons.filter(i => pad.buttons[i]?.pressed) : []);
    if (padId !== activePad) {
      if (activePad !== undefined) interrupt('Controller lost. The simulator disarmed.');
      // Let the first A used to reveal the controller also arm, but never on a hot swap.
      const freshConnection = activePad === undefined;
      activePad = padId;
      buttons = freshConnection ? new Set() : nextButtons;
    }
    inputs.trigger = pad?.buttons[7]?.value ?? 0;
    inputs.pitch = stick(pad?.axes[1] ?? 0, 0.05);
    inputs.roll = stick(pad?.axes[0] ?? 0, 0.05);
    inputs.yaw = stick(pad?.axes[2] ?? 0, 0.10);
    const edge = i => nextButtons.has(i) && !buttons.has(i);
    if (edge(3)) changeView();
    if (edge(8)) reset();
    else if (edge(1)) disarm(grounded ? 'Disarmed.' : 'Disarmed. Motors off.');
    else if (edge(0)) arm();
    buttons = nextButtons;
  }

  function crash(reason) {
    crashed = true;
    disarm();
    velocity.set(0, 0, 0);
    notice.textContent = `${reason} Press View to reset.`;
  }
  function simulate(dt) {
    angularRates.set(0, 0, 0);
    if (crashed) return;
    command = armed ? SETTINGS.idleCommand + (SETTINGS.maxCommand - SETTINGS.idleCommand) * inputs.trigger : 0;
    const rotation = craft.rotation;
    const windy = !grounded && windToggle.checked && SETTINGS.windStrength > 0;
    if (windy) updateWind(dt);
    if (grounded) gustPitch = gustRoll = 0;
    if (armed) {
      // Rotate about the quad's own axes, including through vertical and inverted flight.
      angularRates.set(inputs.pitch, inputs.yaw, inputs.roll).multiplyScalar(SETTINGS.maxStickRate);
      // Ease out any remaining wind tilt without cancelling the pilot's inputs.
      if (windy || gustPitch || gustRoll) applyBuffet(dt);
      rotationStep.set(angularRates.x * dt, -angularRates.y * dt, -angularRates.z * dt);
      craft.quaternion.multiply(bodyStep.setFromEuler(rotationStep)).normalize();
      angularRates.multiplyScalar(radToDeg(1));
    }
    const { gravity, idleCommand, hoverCommand, maxCommand, idleThrustRatio, maxThrustRatio, terminalFallSpeed } = SETTINGS;
    let thrustRatio = 0;
    if (armed && command < hoverCommand) {
      thrustRatio = idleThrustRatio + (1 - idleThrustRatio) * (command - idleCommand) / (hoverCommand - idleCommand);
    } else if (armed) {
      // Keep the original sensitivity near hover and blend in extra thrust toward full throttle.
      const travel = (command - hoverCommand) / (maxCommand - hoverCommand);
      const baseGain = (maxCommand - hoverCommand) / (hoverCommand - idleCommand * 0.55);
      thrustRatio = 1 + baseGain * travel + (maxThrustRatio - 1 - baseGain) * travel ** 2;
    }
    lift.copy(UP).applyQuaternion(craft.quaternion).multiplyScalar(gravity * thrustRatio);
    lift.y -= gravity;
    // Keep lateral and climb damping. During descent, drag grows with speed squared.
    const damping = Math.exp(-0.78 * dt);
    // Drag pulls the quad toward the local air velocity, not a fixed point on the ground.
    if (windy) {
      velocity.x += (wind.x - velocity.x) * (1 - damping);
      velocity.z += (wind.z - velocity.z) * (1 - damping);
      velocity.y += wind.y * (1 - damping);
    } else {
      velocity.x *= damping;
      velocity.z *= damping;
    }
    if (velocity.y < 0) {
      lift.y += gravity * (velocity.y / terminalFallSpeed) ** 2;
    } else {
      velocity.y *= damping;
    }
    velocity.addScaledVector(lift, dt);
    if (grounded && velocity.y <= 0) {
      velocity.x = velocity.z = 0;
      if (Math.abs(rotation.x) + Math.abs(rotation.z) < 0.01 || !armed) {
        rotation.x = rotation.z = 0;
      }
    }
    next.copy(craft.position).addScaledVector(velocity, dt);
    const contactSurface = surface(next.x, Math.max(next.y, craft.position.y) + 0.02, next.z);
    if (next.y <= contactSurface + clearance) {
      if (!grounded && (velocity.y < -2.7 || Math.hypot(velocity.x, velocity.z) > 3 || Math.abs(rotation.x) + Math.abs(rotation.z) > 0.7)) {
        crash('Hard landing.');
        return;
      }
      next.y = contactSurface + clearance;
      velocity.set(0, 0, 0);
      if (!grounded) rotation.x = rotation.z = 0;
      grounded = true;
    } else {
      grounded = false;
    }
    direction.subVectors(next, craft.position);
    const movement = direction.length();
    if (!grounded && movement > 0.0001) {
      direction.multiplyScalar(1 / movement);
      if (cast(craft.position, direction, movement + Math.min(clearance * 0.65, 0.06))) {
        crash('Centauri hit an obstacle.');
        return;
      }
    }
    if (next.x < parkBounds.min.x || next.x > parkBounds.max.x || next.z < parkBounds.min.z || next.z > parkBounds.max.z || next.y > ceiling) {
      crash('Flight area boundary reached.');
      return;
    }
    craft.position.copy(next);
  }

  function placeCamera(dt) {
    const position = craft.position;
    const yaw = craft.rotation.y;
    camera.up.copy(UP);
    const fpv = view === 1;
    const fov = fpv ? Math.min(100, radToDeg(2 * Math.atan(Math.tan(52 * Math.PI / 180) / camera.aspect))) : 64;
    const near = fpv ? 0.03 : 0.025;
    if (camera.fov !== fov || camera.near !== near) {
      camera.fov = fov;
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    if (fpv) {
      // Put the front motor hubs just outside the lower corners, so only the
      // inner arms and the sweep of the real propeller meshes enter the frame.
      const verticalSpread = Math.tan(fov * Math.PI / 360);
      const depth = fpvMount.halfSpan / (1.03 * verticalSpread * camera.aspect);
      const height = 0.91 * verticalSpread * depth;
      camera.position.copy(desiredEye.set(fpvMount.center.x, fpvMount.center.y + height, fpvMount.center.z + depth)
        .applyQuaternion(craft.quaternion).add(position));
      camera.quaternion.copy(craft.quaternion);
      return;
    }
    if (view === 2) {
      desiredEye.set(-2.8, 1.65, 2.5).add(launch);
      desiredTarget.copy(position);
    } else {
      const speed = Math.hypot(velocity.x, velocity.z);
      desiredEye.set(0, 0.75 + speed * 0.04, 1.85 + speed * 0.12).applyAxisAngle(UP, yaw).add(position);
      desiredTarget.set(0, 0.06, -0.45).applyAxisAngle(UP, yaw).add(position);
    }
    const amount = snapCamera ? 1 : 1 - Math.exp(-12 * dt);
    cameraEye.lerp(desiredEye, amount);
    cameraTarget.lerp(desiredTarget, amount);
    camera.position.copy(cameraEye);
    if (view === 0) {
      direction.subVectors(cameraEye, position);
      const distance = direction.length();
      if (distance > 0.15) {
        direction.multiplyScalar(1 / distance);
        const obstruction = cast(position, direction, distance);
        if (obstruction) camera.position.copy(position).addScaledVector(direction, Math.max(0.12, obstruction.distance - 0.1));
      }
    }
    camera.lookAt(cameraTarget);
    snapCamera = false;
  }

  const gauges = document.querySelector('.rotors');
  const priorVelocity = vec();
  const rotorIdle = 24, rotorMax = 99;
  let loadFactor = 1;
  let nextNoise = 0;
  let offsets = [0, 0, 0, 0];

  function updateThrottle(time) {
    // HUD only: preserve the simulator's calibrated thrust curve.
    const throttle = armed ? Math.round(20 + 80 * inputs.trigger) : 0;
    setText('trigger', `${throttle}%`);
    $('trigger-meter').value = throttle;
    if (!armed) nextNoise = 0;
    if (armed && time >= nextNoise) {
      // Paired offsets keep the four readings centered exactly on throttle.
      const a = 1 + Math.floor(Math.random() * 2);
      const b = 3 + Math.floor(Math.random() * 2);
      offsets = [a, -a, b, -b];
      for (let i = offsets.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [offsets[i], offsets[j]] = [offsets[j], offsets[i]];
      }
      nextNoise = time + 250;
    }
    for (let i = 0; i < gauges.children.length; i++) {
      const gauge = gauges.children[i];
      const spread = Math.min(Math.abs(offsets[i]), 100 - throttle);
      const value = armed ? throttle + Math.sign(offsets[i]) * spread : 0;
      if (gauge.textContent === String(value)) continue;
      gauge.textContent = String(value);
      gauge.style.setProperty('--sweep', `${value * 2.7}deg`);
    }
  }

  function frame(time) {
    if (stopped) return;
    requestAnimationFrame(frame);
    if (document.hidden || !document.hasFocus()) {
      previousTime = undefined;
      return;
    }
    const frameMs = previousTime === undefined ? 0 : time - previousTime;
    const dt = clamp(frameMs / 1000, 0, 0.06);
    // Hold each sample between polls. Skip missed polls rather than replaying stale input.
    if (previousTime === undefined) nextInputTime = time;
    previousTime = time;
    if (time >= nextInputTime) {
      capture();
      nextInputTime += (1 + Math.floor((time - nextInputTime) / inputIntervalMs)) * inputIntervalMs;
    }
    accumulator += dt;
    while (accumulator >= SETTINGS.step) {
      priorVelocity.copy(velocity);
      simulate(SETTINGS.step);
      // Specific force: subtract gravity from the simulated velocity derivative.
      priorVelocity.subVectors(velocity, priorVelocity).divideScalar(SETTINGS.step);
      priorVelocity.y += SETTINGS.gravity;
      loadFactor = priorVelocity.length() / SETTINGS.gravity;
      accumulator -= SETTINGS.step;
    }
    const rotorSpeed = armed ? rotorIdle + (rotorMax - rotorIdle) * inputs.trigger : 0;
    for (const { pivot, direction: spin } of rotors) {
      if (armed) pivot.rotation.y = (pivot.rotation.y + spin * rotorSpeed * dt) % (2 * Math.PI);
    }
    placeCamera(dt);
    const position = craft.position;
    const under = surface(position.x, position.y + 0.02, position.z);
    const altitude = Math.max(0, position.y - under - clearance);
    marker.position.set(position.x, under + 0.025, position.z);
    marker.scale.setScalar(0.6 + Math.min(altitude, 12) * 0.07);
    marker.material.opacity = 0.6 / (1 + altitude * 0.25);
    if (time - lastHud >= 80) {
      lastHud = time;
      setText('arm-state', crashed ? 'CRASHED' : armed ? 'ARMED' : 'DISARMED');
      $('arm-state').dataset.armed = String(armed);
      updateThrottle(time);
      setText('pitch-rate', String(Math.round(angularRates.x)));
      setText('roll-rate', String(Math.round(angularRates.z)));
      setText('yaw-rate', String(Math.round(angularRates.y)));
      setText('pitch-angle', String(Math.round(radToDeg(craft.rotation.x))));
      setText('roll-angle', String(Math.round(-radToDeg(craft.rotation.z))));
      if (views[view] === 'FPV') {
        setText('g-force', grounded || crashed ? '1.0' : loadFactor.toFixed(1));
        setText('frame-ms', frameMs ? String(Math.round(frameMs)) : '—');
      }
      setText('pitch-input', `${Math.round(inputs.pitch * 100)}%`);
      setText('roll-input', `${Math.round(inputs.roll * 100)}%`);
      setText('yaw-input', `${Math.round(inputs.yaw * 100)}%`);
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  window.addEventListener('blur', () => interrupt('Focus lost. The simulator disarmed.'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt('Tab hidden. The simulator disarmed.');
  });
  const viewportObserver = new ResizeObserver(resize);
  viewportObserver.observe(canvas.parentElement);
  canvas.addEventListener('webglcontextlost', () => {
    stopped = true;
    interrupt();
    notice.textContent = 'WebGL was interrupted. Reload the page to try again.';
  });
  resize();
  reset();
  applyView();
  placeCamera(0);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
