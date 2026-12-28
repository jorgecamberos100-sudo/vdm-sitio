// Vitrina 3D de VDM: un showroom pequeño que se mueve con el dedo.
// Tres pedestales con lo que hacemos: página web (celular), showroom de departamentos (torre) y apps para ligas (balón).
// Three.js r188 (MIT) va dentro de la página, sin servicios externos. Se carga solo cuando la sección se ve.
import * as THREE from "../vendor/three/build/three.module.js";
import { OrbitControls } from "../vendor/three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "../vendor/three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "../vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js";

const AMBAR = 0xf0b429;

function texturaPantalla() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 1024;
  const g = c.getContext("2d");
  const f = g.createLinearGradient(0, 0, 0, 1024); f.addColorStop(0, "#fbf7ef"); f.addColorStop(1, "#efe7d8");
  g.fillStyle = f; g.fillRect(0, 0, 512, 1024);
  const foto = g.createLinearGradient(0, 160, 512, 520); foto.addColorStop(0, "#f59e0b"); foto.addColorStop(.6, "#c2410c"); foto.addColorStop(1, "#7c2d12");
  g.fillStyle = foto; rr(g, 40, 150, 432, 330, 36); g.fill();
  g.fillStyle = "#c2410c"; rr(g, 40, 70, 56, 56, 16); g.fill();
  g.fillStyle = "#d9d3c6"; rr(g, 112, 86, 180, 22, 11); g.fill();
  g.fillStyle = "#2a2520"; rr(g, 40, 520, 360, 34, 14); g.fill();
  g.fillStyle = "#d9d3c6"; rr(g, 40, 580, 432, 20, 10); g.fill(); rr(g, 40, 616, 300, 20, 10); g.fill();
  g.fillStyle = "#25d366"; rr(g, 40, 680, 205, 70, 35); g.fill();
  g.fillStyle = "#2a2520"; rr(g, 267, 680, 205, 70, 35); g.fill();
  g.fillStyle = "#fff"; g.font = "700 30px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#05210f"; g.fillText("WhatsApp", 142, 716); g.fillStyle = "#fff"; g.fillText("Cómo llegar", 370, 716);
  g.fillStyle = "#dfe8d6"; rr(g, 40, 790, 432, 170, 28); g.fill();
  g.fillStyle = "#fff"; g.fillRect(40, 865, 432, 20); g.fillRect(246, 790, 20, 170);
  g.fillStyle = "#e5484d"; g.beginPath(); g.arc(256, 860, 20, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

function texturaVentanas() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d");
  g.fillStyle = "#e9e4da"; g.fillRect(0, 0, 256, 512);
  for (let p = 0; p < 10; p++) for (let v = 0; v < 4; v++) {
    const luz = (p * 7 + v * 3) % 5 === 0;
    g.fillStyle = luz ? "#ffd27a" : "#3b4a5c"; g.fillRect(18 + v * 58, 16 + p * 50, 44, 34);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function pedestal(mat, matAro) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.32, 64), mat); base.position.y = 0.16; base.castShadow = base.receiveShadow = true;
  const aro = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.025, 12, 96), matAro); aro.rotation.x = Math.PI / 2; aro.position.y = 0.33;
  g.add(base, aro); return g;
}

// Arma la escena sin dibujarla (así también se puede revisar fuera del navegador).
export function armarEscena({ texturas = true } = {}) {
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camara.position.set(0, 3.4, 9.6);

  const sol = new THREE.DirectionalLight(0xfff1d6, 2.4); sol.position.set(4, 8, 5); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.camera.left = -6; sol.shadow.camera.right = 6; sol.shadow.camera.top = 6; sol.shadow.camera.bottom = -6; sol.shadow.radius = 6; sol.shadow.bias = -0.0004;
  const relleno = new THREE.DirectionalLight(0xbfd4ff, 0.6); relleno.position.set(-6, 3, -2);
  escena.add(sol, relleno, new THREE.HemisphereLight(0xffffff, 0x2a2a2a, 0.35));

  // Piso que recibe sombra y se desvanece
  const piso = new THREE.Mesh(new THREE.CircleGeometry(9, 96), new THREE.ShadowMaterial({ opacity: 0.32 }));
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; escena.add(piso);

  const matPed = new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.35, metalness: 0.2 });
  const matAro = new THREE.MeshStandardMaterial({ color: AMBAR, emissive: AMBAR, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.6 });
  const piezas = [];
  const pos = [[-2.6, 0.7], [0, -1.1], [2.6, 0.7]];  // en media luna, como vitrina de tienda

  // 1) Celular con una página web
  {
    const g = new THREE.Group(); g.add(pedestal(matPed, matAro));
    const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(1.1, 2.2, 0.12, 6, 0.14), new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, roughness: 0.25, metalness: 0.7, clearcoat: 1 }));
    cuerpo.castShadow = true;
    const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.98), new THREE.MeshBasicMaterial(texturas ? { map: texturaPantalla(), toneMapped: false } : { color: 0xf1ebe0 }));
    pantalla.position.z = 0.062;
    const cel = new THREE.Group(); cel.add(cuerpo, pantalla); cel.position.y = 1.65; cel.rotation.y = 0.35;
    g.add(cel); g.userData.flota = cel; piezas.push(g);
  }
  // 2) Torre de departamentos
  {
    const g = new THREE.Group(); g.add(pedestal(matPed, matAro));
    const vent = texturas ? texturaVentanas() : null;
    const matT = new THREE.MeshStandardMaterial(vent ? { map: vent, roughness: 0.6, metalness: 0.05, emissive: 0xffc56a, emissiveMap: vent, emissiveIntensity: 0.18 } : { color: 0x8a96a6 });
    const torre = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 0.95), matT); a.position.y = 1.1;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 0.6), matT); b.position.set(0.62, 0.6, 0.25);
    const techo = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 1.02), new THREE.MeshStandardMaterial({ color: AMBAR, roughness: 0.4, metalness: 0.5 })); techo.position.y = 2.24;
    [a, b, techo].forEach((m) => { m.castShadow = m.receiveShadow = true; });
    torre.add(a, b, techo); torre.position.y = 0.34; torre.rotation.y = -0.4;
    g.add(torre); g.userData.gira = torre; piezas.push(g);
  }
  // 3) Balón para apps de ligas y equipos
  {
    const g = new THREE.Group(); g.add(pedestal(matPed, matAro));
    const geo = new THREE.IcosahedronGeometry(0.62, 1).toNonIndexed();
    const col = []; const n = geo.attributes.position.count;
    for (let i = 0; i < n; i += 3) { const os = (i / 3) % 4 === 0; for (let k = 0; k < 3; k++) col.push(...(os ? [0.07, 0.08, 0.1] : [0.96, 0.96, 0.95])); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const balon = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, flatShading: true }));
    balon.castShadow = true; balon.position.y = 1.25;
    g.add(balon); g.userData.flota = balon; g.userData.rueda = balon; piezas.push(g);
  }
  piezas.forEach((p, i) => { p.position.set(pos[i][0], 0, pos[i][1]); p.rotation.y = -pos[i][0] * 0.12; escena.add(p); });
  return { escena, camara, piezas, sol };
}

export function iniciarVitrina(lienzo, { alCambiar } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const { escena, camara, piezas } = armarEscena();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const controles = new OrbitControls(camara, lienzo);
  controles.enableDamping = true; controles.dampingFactor = 0.08;
  controles.enablePan = false; controles.minDistance = 5; controles.maxDistance = 14;
  controles.minPolarAngle = 0.55; controles.maxPolarAngle = 1.45;
  controles.target.set(0, 1.1, 0);
  controles.autoRotate = true; controles.autoRotateSpeed = 0.6;
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (quieto.matches) controles.autoRotate = false;
  let movido = false;
  controles.addEventListener("start", () => { controles.autoRotate = false; movido = true; });

  // Enfocar una pieza con un viaje suave de cámara
  let viaje = null;
  const VISTAS = [
    { t: [-2.6, 1.5, 0.7], c: [-3.5, 2.8, 6.6] },
    { t: [0, 1.4, -1.1], c: [0.9, 2.9, 4.9] },
    { t: [2.6, 1.2, 0.7], c: [3.4, 2.5, 6.2] },
    { t: [0, 1.1, 0], c: [0, 3.4, 9.6] },
  ];
  function enfocar(i) {
    const v = VISTAS[i]; controles.autoRotate = false;
    viaje = { t0: performance.now(), d: quieto.matches ? 1 : 1100, deT: controles.target.clone(), aT: new THREE.Vector3(...v.t), deC: camara.position.clone(), aC: new THREE.Vector3(...v.c) };
    movido = true; alCambiar && alCambiar(i);
  }
  const suave = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // Que las tres piezas quepan siempre a lo ancho, en celular o en computadora
  const encuadre = (aspecto) => { const fov = 38, ancho = 4.2; return Math.max(9.6, ancho / (Math.tan((fov * Math.PI) / 360) * aspecto) + 1.2); };
  function medir() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camara.aspect = w / h; camara.fov = 38; camara.updateProjectionMatrix();
    const d = encuadre(w / h), k = d / 9.6;
    VISTAS[3].c = [0, 3.4 * k, 9.6 * k]; controles.maxDistance = Math.max(14, d * 1.25);
    if (!movido) { camara.position.set(...VISTAS[3].c); controles.update(); }
  }
  const ro = new ResizeObserver(medir); ro.observe(lienzo); medir();

  let visible = true, corriendo = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.01 }); io.observe(lienzo);
  document.addEventListener("visibilitychange", () => { corriendo = !document.hidden; });

  const reloj = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible || !corriendo) return;
    const t = reloj.getElapsedTime();
    if (viaje) {
      const k = Math.min(1, (performance.now() - viaje.t0) / viaje.d), s = suave(k);
      controles.target.lerpVectors(viaje.deT, viaje.aT, s); camara.position.lerpVectors(viaje.deC, viaje.aC, s);
      if (k >= 1) viaje = null;
    }
    if (!quieto.matches) piezas.forEach((p, i) => {
      if (p.userData.flota) p.userData.flota.position.y = (i === 0 ? 1.65 : 1.25) + Math.sin(t * 1.4 + i) * 0.06;
      if (p.userData.rueda) p.userData.rueda.rotation.y = t * 0.6;
      if (p.userData.gira) p.userData.gira.rotation.y = -0.4 + Math.sin(t * 0.5) * 0.25;
    });
    controles.update(); renderer.render(escena, camara);
  });

  return { enfocar };
}
