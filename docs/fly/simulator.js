import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';

const $ = id => document.getElementById(id);
const { clamp, damp, radToDeg, euclideanModulo } = THREE.MathUtils;
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = vec(0, 1, 0);
const DOWN = vec(0, -1, 0);
const SETTINGS = {
  // The park export uses meters, Blender's Z-up maps to glTF's Y-up.
  launchX: (620 - 580) * 0.32,
  launchZ: 0,
  launchYaw: -Math.PI / 2,
  aircraftWidth: 0.38,
  // The GLB nose points +Z; rotate the model to match the simulator's -Z forward axis.
  modelYaw: Math.PI,
  idleCommand: 0.08,
  maxCommand: 0.25,
  hoverCommand: 0.16,
  maxThrustRatio: 2.10, // Full-throttle thrust relative to aircraft weight.
  idleThrustRatio: 0.10, // Fraction of level hover thrust at zero trigger.
  terminalFallSpeed: 25, // m/s, estimated for a motors-off descent.
  gravity: 9.81,
  step: 1 / 120
};

// Same normalized tanh response and dead zones as the PC transmitter.
function stick(value, deadZone) {
  const travel = clamp((Math.abs(value) - deadZone) / (1 - deadZone), 0, 1);
  const base = Math.tanh(-2);
  return Math.sign(value) * (Math.tanh(2 * (travel - 1)) - base) / -base;
}

function getController() {
  if (!navigator.getGamepads) return { message: 'Gamepad API unavailable. Keyboard controls are ready.' };
  try {
    const connected = Array.from(navigator.getGamepads()).filter(pad => pad?.connected);
    const standard = connected.filter(pad => pad.mapping === 'standard' && pad.axes.length >= 4 && pad.buttons.length >= 8);
    const pad = standard.find(pad => /xbox|xinput/i.test(pad.id)) ?? standard[0];
    if (pad) return { pad, message: `Controller: ${pad.id || 'Standard gamepad'}` };
    if (connected.length) return { message: 'Nonstandard controller mapping. Keyboard controls are ready.' };
    return { message: 'Click the page and press A on your Xbox controller, or use the keyboard.' };
  } catch {
    return { message: 'Gamepad access blocked. Try Chrome or Edge on localhost or HTTPS.' };
  }
}

async function loadModel(loader, filename) {
  try {
    return (await loader.loadAsync(new URL(filename, import.meta.url).href)).scene;
  } catch (error) {
    throw new Error(`Could not load ${filename}. Check that it is beside index.html.`, { cause: error });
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

export async function start() {
  const canvas = $('scene');
  const notice = $('notice');
  notice.textContent = 'Loading Nokomis Community Park and Centauri…';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa9d0e9);
  scene.fog = new THREE.FogExp2(0xa9d0e9, 0.0045);
  const camera = new THREE.PerspectiveCamera(64, 1, 0.025, 1800);
  const sun = new THREE.DirectionalLight(0xffeed5, 2.0);
  sun.position.set(-48, 85, 32);
  scene.add(sun, new THREE.HemisphereLight(0xe2f1ff, 0xb6ab87, 1.9));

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

  const velocity = vec();
  const lift = vec();
  const next = vec();
  const cameraEye = vec();
  const cameraTarget = vec();
  const desiredEye = vec();
  const desiredTarget = vec();
  const views = ['Chase', 'FPV', 'Pilot'];
  const inputs = { trigger: 0, pitch: 0, roll: 0, yaw: 0 };
  const keys = new Set();
  const keyCodes = new Set(['Space', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'KeyQ', 'KeyE', 'Enter', 'Escape', 'KeyR', 'KeyV', 'KeyS', 'KeyC']);
  const gamepadButtons = [0, 1, 3, 8];
  let buttons = new Set();
  let activePad;
  let armed = false;
  let command = 0;
  let grounded = true;
  let crashed = false;
  let view = views.indexOf('FPV');
  const angularRates = vec();
  let snapCamera = true;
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
    notice.textContent = 'Ease into the right trigger. Level hover is about 58% on the throttle gauge.';
  }
  function reset() {
    crashed = false;
    disarm('Press A to arm, then gently squeeze the right trigger to take off.');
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
    setText('view', views[view]);
    canvas.closest('.cockpit').classList.toggle('fpv', views[view] === 'FPV');
  }
  function changeView() {
    view = (view + 1) % views.length;
    applyView();
  }
  function interrupt(message) {
    keys.clear();
    disarm(message);
    previousTime = undefined;
    accumulator = 0;
    // Keep the last button state so a held A cannot re-arm after tabbing back.
  }
  function capture() {
    const { pad, message } = getController();
    setText('controller', message);
    const padId = pad ? `${pad.index}:${pad.id}` : undefined;
    const nextButtons = new Set(pad ? gamepadButtons.filter(i => pad.buttons[i]?.pressed) : []);
    if (padId !== activePad) {
      if (activePad !== undefined) interrupt('Controller lost. The simulator disarmed.');
      // Let the first A used to reveal the controller also arm, but never on a hot swap.
      const freshConnection = activePad === undefined;
      activePad = padId;
      buttons = freshConnection ? new Set() : nextButtons;
    }
    const axis = (positive, negative) => Number(keys.has(positive)) - Number(keys.has(negative));
    const stickOrKey = (keyboard, gamepad) => keyboard || gamepad || 0;
    inputs.trigger = Math.max(pad?.buttons[7]?.value ?? 0, keys.has('Space')
      ? (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0.65) : 0);
    inputs.pitch = stick(stickOrKey(axis('ArrowDown', 'ArrowUp') * 0.72, pad?.axes[1]), 0.05);
    inputs.roll = stick(stickOrKey(axis('ArrowRight', 'ArrowLeft') * 0.72, pad?.axes[0]), 0.05);
    inputs.yaw = stick(stickOrKey(axis('KeyE', 'KeyQ') * 0.72, pad?.axes[2]), 0.10);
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
    notice.textContent = `${reason} Press View on Xbox or R to reset.`;
  }
  function simulate(dt) {
    angularRates.set(0, 0, 0);
    if (crashed) return;
    command = armed ? SETTINGS.idleCommand + (SETTINGS.maxCommand - SETTINGS.idleCommand) * inputs.trigger : 0;
    const rotation = craft.rotation;
    const { x: pitchBefore, y: yawBefore, z: rollBefore } = rotation;
    if (armed) {
      rotation.y = euclideanModulo(rotation.y - inputs.yaw * 2.9 * dt + Math.PI, 2 * Math.PI) - Math.PI;
      if ($('assist').checked) {
        rotation.x = damp(rotation.x, inputs.pitch * 0.65, 7, dt);
        rotation.z = damp(rotation.z, -inputs.roll * 0.65, 7, dt);
      } else {
        // Rate mode holds tilt when centered. The sim limits banking to 70 degrees.
        const limit = 70 * Math.PI / 180;
        rotation.x = clamp(rotation.x + inputs.pitch * 2.35 * dt, -limit, limit);
        rotation.z = clamp(rotation.z - inputs.roll * 2.35 * dt, -limit, limit);
      }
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
    velocity.x *= damping;
    velocity.z *= damping;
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
    if (!grounded || armed) {
      angularRates.set(
        radToDeg(rotation.x - pitchBefore) / dt,
        radToDeg(euclideanModulo(yawBefore - rotation.y + Math.PI, 2 * Math.PI) - Math.PI) / dt,
        radToDeg(rollBefore - rotation.z) / dt
      );
    }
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
    previousTime = time;
    capture();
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
      $('disarm').disabled = !armed;
      $('assist').disabled = armed;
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
  $('camera').addEventListener('click', changeView);
  $('reset').addEventListener('click', reset);
  $('disarm').addEventListener('click', () => disarm('Disarmed. Motors off.'));
  $('camera').disabled = $('reset').disabled = $('assist').disabled = false;
  window.addEventListener('keydown', event => {
    const { code } = event;
    if (!keyCodes.has(code) || event.altKey || event.ctrlKey || event.metaKey) return;
    if (code !== 'Escape' && event.target instanceof Element && event.target.closest('a, button, input, summary')) return;
    event.preventDefault();
    keys.add(code);
    if (event.repeat) return;
    if (code === 'Enter') {
      if (keys.has('Space')) notice.textContent = 'Release Space, then arm again.';
      else arm();
    }
    if (code === 'Escape') disarm('Disarmed. Motors off.');
    if (code === 'KeyR') reset();
    if (code === 'KeyV') changeView();
    if (!armed && code === 'KeyS') $('controls').open = !$('controls').open;
    if (!armed && code === 'KeyC' && !crashed) {
      const { pad, message } = getController();
      notice.textContent = pad ? 'Standard controller input is available. No aircraft connection is used.' : message;
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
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
