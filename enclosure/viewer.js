import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
const cv = document.getElementById('c'), stage = document.getElementById('stage');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setClearColor(0xeef2f2);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 2000), ctl = new OrbitControls(cam, cv); ctl.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 1.15)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(60, 120, 80); scene.add(dl);
const d2 = new THREE.DirectionalLight(0xffffff, 0.7); d2.position.set(-80, -60, -40); scene.add(d2);
const root = new THREE.Group(); root.rotation.x = -Math.PI / 2; scene.add(root);   // model is z-up, mm
const COL = { tub: 0xb9c3cc, lid: 0x5f8f96, cable_key: 0xcc9e4d, dog: 0x8e8f96, screw: 0x44464c, cable: 0x222222 };
const parts = {}, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.25, roughness: 0.55, ...o });
const L = new GLTFLoader(), load = u => new Promise((ok, no) => L.load(u, g => ok(g.scene), undefined, no));
const state = { glass: true, lid: false, stack: true, apart: false };
const C = new THREE.Vector3(0, 7.2, 0.6);   // box centre after the z-up turn: (x, z, -y)
function view(az, el, d) { d = d || (stage.clientWidth / stage.clientHeight < 1.1 ? 250 : 160) * (state?.apart ? 1.5 : 1); const a = az * Math.PI / 180, e = el * Math.PI / 180; cam.position.set(C.x + d * Math.cos(e) * Math.sin(a), C.y + d * Math.sin(e), C.z + d * Math.cos(e) * Math.cos(a)); ctl.target.copy(C); ctl.update(); }
function size() { const w = stage.clientWidth, h = stage.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size(); view(55, 28);
(function loop() { ctl.update(); R.render(scene, cam); requestAnimationFrame(loop); })();
function apply() {
  if (parts.tub) { parts.tub.material.transparent = state.glass; parts.tub.material.opacity = state.glass ? 0.32 : 1; parts.tub.material.depthWrite = !state.glass; }
  const A = state.apart; if (parts.lid) parts.lid.position.z = A ? -46 : state.lid ? -14 : 0;
  for (const o of parts.dogs || []) o.position.z = A ? -36 : 0; for (const o of parts.screws || []) o.position.z = A ? -58 : state.lid ? -20 : 0; if (parts.cable) parts.cable.position.z = A ? -20 : 0; if (parts.stack) parts.stack.position.z = A ? -20 : 0;
  C.y = A ? -14 : 7.2; ctl.target.copy(C);
  if (parts.stack) parts.stack.visible = state.stack;
  for (const [id, k] of [['b-glass', 'glass'], ['b-lid', 'lid'], ['b-stack', 'stack'], ['b-apart', 'apart']]) document.getElementById(id).setAttribute('aria-pressed', state[k]);
}
for (const [id, k] of [['b-glass', 'glass'], ['b-lid', 'lid'], ['b-stack', 'stack'], ['b-apart', 'apart']]) document.getElementById(id).onclick = () => { state[k] = !state[k]; apply(); if (k === 'apart') view(55, 22); };
document.getElementById('v-iso').onclick = () => view(55, 28); document.getElementById('v-bottom').onclick = () => view(40, -55);
document.getElementById('v-side').onclick = () => view(90, 2); document.getElementById('v-top').onclick = () => view(0.01, 89.9);
const box = await load('backend-box-v9.glb?v=20261210-e1');
box.traverse(o => { if (!o.isMesh) return; const n = o.name || o.parent.name; const k = n.startsWith('dog') ? 'dog' : n.startsWith('screw') ? 'screw' : n; o.material = mat(COL[k] ?? 0x999999, k === 'tub' ? { side: THREE.DoubleSide } : {}); if (COL[n] !== undefined) parts[n] = o; if (k === 'dog' || k === 'screw') (parts[k + 's'] ??= []).push(o); });
root.add(box); apply();
const info = await (await fetch('box_v9.json?v=20261210-e1')).json(), b = info.box;
document.getElementById('size').innerHTML = [['Height', b.height_mm.toFixed(1) + ' mm'], ['Width', b.width_mm.toFixed(1) + ' mm'], ['Length', b.length_mm.toFixed(1) + ' mm'],
  ['Width over the dog bones', b.width_over_dog_bones_mm.toFixed(1) + ' mm'], ['Titanium', b.titanium_g.toFixed(1) + ' g'],
  ['Boards inside', '22.6 × 47.1 × 13.0 mm']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
try { const st = await load('stack-a-v7-asic1p0.glb?v=20261210-e1'); st.traverse(o => { if (o.isMesh) o.material = mat(0x176849, { metalness: 0.05, roughness: 0.8 }); }); parts.stack = st; root.add(st); apply(); } catch (e) { console.warn('boards not loaded', e); }
document.getElementById('loading').remove();
