import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {addPcb5Bodies} from './pcb5.js?v=3';
import {addProbeBodies} from './probe.js?v=1';

const boards = {
 hdmi_v48: ["HDMI Extension Board · V48", "hdmi-v48.glb?v=20261212r3", "6 layers · R703 now pulls PORT_ENABLE up to the protected FE_5V rail. Confirm cutoff before loading the ports."],
 frontend_v26: ["Frontend FPGA Board · V26", "frontend-v26.glb?v=20261212r3", "14 layers · Shown without frame V15. R9 provides a 22 kΩ pull-up at the U5 power-good output."],
 ldo_v46: ["FPGA-LDO PCB · Option A · Layout V46", "fpga-ldo-a-v46.glb?v=20261212r3", "10 layers · Shown without frame V17. Revised digital return path, TP32–TP35 connections and D11/D12 pads."],
 asic_top_v17: ["ASIC Top Board · V17", "asic-top-v17.glb?v=20261212r3", "10 layers · 0.8 mm PCB with Hirose DF40 connectors. The probe outlines are illustrative."],
 asic_bottom_v17: ["ASIC Bottom Board · V17", "asic-bottom-v17.glb?v=20261212r3", "10 layers · 0.8 mm PCB with Hirose DF40 connectors. The probe outlines are illustrative."],
 gchip_v6: ["G-chip Direct LDO Carrier · V6 · BOM metadata V2", "g-chip-carrier-v6.glb?v=20261212r3", "4 layers · XEM8305 carrier for the existing LDO board."],
 ldob_router_v3_l4: ["Option B Router · V3 · layout V4", "optb-router-v3-l4.glb?v=20261212r3", "6 layers · Connects the ASIC boards to the Option B LDO board or 4K Direct LDO Carrier."],
 ldob_ldo_v3_l20: ["Option B LDO Board · V3 · layout V20", "optb-ldo-v20.glb?v=20261212r3", "10 layers · Unframed review model. The revised ASIC2_DATA1 route shortens its gap over the reference plane."],
 carrier_v7_l15: ["4K Direct LDO Carrier · V7 · layout V15", "carrier-4k-v7-l15.glb?v=20261212r3", "8 layers · XEM8305 carrier for the Option B router or simulator. Check power and reset sequencing before mating."],
 breakout_v5: ["Frontend Breakout Board · V5", "breakout-v5.glb?v=20261212r3", "4 layers · Wider 3.3 V and 5 V power traces."],
 sim_routing_v2: ["Simulator Routing Board · V2", "sim-routing-v2.glb?v=20261212r3", "4 layers · Passive interconnect for the simulator configuration. Use complementary endpoint firmware."],
 hdmi_v47: ["HDMI Extension Board · V47", "hdmi-v47.glb?v=20261212", "6 layers · Wider 5 V input traces at U702 through U708."],
 frontend_v25: ["Frontend FPGA Board · V25", "frontend-v25.glb?v=20261212", "14 layers · Board shown without frame V14. The nominal mated gap is 1.50 mm."],
 ldo_v43: ["FPGA-LDO PCB · Option A · Layout V43", "fpga-ldo-a-v43.glb?v=20261212", "10 layers · Board shown without frame V14. Revised drilling and regulator placement."],
 ldob_ldo_v3_l18: ["Option B LDO Board · V3 · layout V18", "optb-ldo-v18.glb?v=20261212", "10 layers · Unframed review model. C54, C56 and C60 sit closer to the supply contacts on J5."],
 carrier_v7_l14: ["4K Direct LDO Carrier · V7 · layout V14", "carrier-4k-v7-l14.glb?v=20261212", "8 layers · XEM8305 carrier for the Option B router."],
 hdmi: ['HDMI Extension Board · V40','hdmi-extension-v40.glb?v=20261123','V39 copper (20 probe pads) with four stocked-part swaps (V40) · nine voltage test holes at J920'],
 frontend: ['Frontend FPGA Board · 14 layers V14 in test frame V4','frontend-test-frame-v4.glb?v=20261123','The board in its break-off test frame, the fab and assembly panel · 2x8 box header C3406 · 14 layers · pin map V8'],
 ldo: ['FPGA-LDO Option A · V24 in test frame V4','fpga-ldo-a-test-frame-v4.glb?v=20261119','The board in its break-off test frame, the fab and assembly panel · 2x10 box header C3405 · pin map V8 · vendor connector models'],
 asic_top: ['ASIC board · top · V15','asic-top-v15.glb?v=20261119','0.8 mm board · Hirose DF40C-80 connectors · two ASIC dies, each with its SC512 probe'],
 asic_bottom: ['ASIC board · bottom · V15','asic-bottom-v15.glb?v=20261119','0.8 mm board · Hirose DF40C-80 connectors · two ASIC dies, each with its SC512 probe'],
 ldob_router_v3: ['FPGA-LDO Option B · router V3','optb-router-v3-placement.glb?v=202611241613','Stays on the animal · 22.69 × 17.62 mm · J3 top / J4 bottom to the ASIC boards, J6 + J5 DF40C-80DS to the drive board · placement only, not routed'],
 ldob_router_v3_l1: ['Option B Router V3 · layout V1 (routed)','optb-router-v3-layout-v1.glb?v=202611250754','Stays on the animal · 22.69 × 17.62 mm · 6 layers 1+4+1 HDI · all 142 nets routed, DRC 0 · J3 top / J4 bottom to the ASIC boards, J6 + J5 DF40C-80DS to the drive board'],
 ldob_ldo_v3: ['FPGA-LDO Option B · LDO board V3','optb-ldo-board-v3-placement.glb?v=202611241613','Plugs in each session · 22.69 × 40.30 mm · J6 + J5 DF40C-80DP to the router, J1/J2 to the Frontend, regulators on the bottom · placement only, not routed'],
 carrier_v7: ['4K Direct LDO Carrier · V7 layout V2','4k-direct-ldo-carrier-v7-placement.glb?v=202611241955','XEM8305 sockets MC1–MC3 + ASIC-rail regulators + J5/J6 DF40C-80DP to the Option B router on the MC1-edge tongue · 63.85 × 83.05 mm · 203 parts placed, not routed'],
 fe_v17_f7: ['Frontend · 14 layers V17 · test pads on the face · test frame V7','frontend-v17-test-frame-v7.glb?v=202611241116','67 probe pads on the board + 2x8 header on the break-off test frame · new 4 × 3 mm flash U7 · U12 and Y1 have no 3D model'],
 fe_v18_f8: ['Frontend · 14 layers V18 · half-hole test pads · frame V8','frontend-v18-frame-v8.glb?v=202611241115','9 plated half holes on the south edge + the probe pads · new 4 × 3 mm flash U7 · U12 and Y1 have no 3D model'],
 ldo_v26_f6: ['FPGA-LDO A · layout V26 · half-hole test pads · frame V6','fpga-ldo-a-v26-frame-v6.glb?v=202611231013','15 plated half holes on four edges + the probe pads'],
 hdmi_v46: ['HDMI Extension Board · V46','hdmi-extension-v46.glb?v=202612071421','V45 with wider 12 V and 5 V power copper at Q2 and Q3 · edited 7 Dec 2026, 14:21 CST'],
 ldob_ldo_v3_l16: ['Option B LDO board V3 · layout V16','optb-ldo-board-v3-l16.glb?v=202612101440','Plugs in each session · 10 layers, data at the two sides, five power lanes on layer 7, ground tie beside the Frontend ground pin, smaller HDI vias · half-hole test pads · edited 10 Dec 2026, 14:40 CST'],
 ldob_ldo_v3_l11: ['Option B LDO board V3 · layout V11 (test pads on the face)','optb-ldo-board-v3-l11.glb?v=202612071924','Plugs in each session · 8 layers with a layer-4 analog-ground plane · edited 7 Dec 2026, 19:24 CST'],
 hdmi_v45: ['HDMI Extension Board · V45','hdmi-extension-v45.glb?v=202612051945','V44 + 5 V OVP disconnect (U709 LTC4365 + Q3 AO4402 + D709), R510 HOST_TDO 1 kΩ, C762 Q2 Cgs, wider U801–U816 ground lands, closer FT232H bypass caps, common-origin order_V7 · edited 5 Dec 2026, 19:45 CST'],
 frontend_v22: ['Frontend FPGA Board · 14 layers V22 (test pads on the face) in test frame V12','frontend-test-frame-v12.glb?v=202612052001','Primary Frontend release in break-off test frame V12 · adds R66 10 kΩ PG_AUX_1V8 pull-up (C106225), R60 BOM fix, bare-board FE V22 / J1.1 / J2.1 silkscreen; ball T18 kept · edited 5 Dec 2026'],
 hdmi_v44: ['HDMI Extension Board · V44','hdmi-extension-v44.glb?v=202612051050','V42 copper with stocked 18 pF crystal caps (V43) and a 12 V on/off switch SW1 beside the barrel jack J4 (V44) · edited 5 Dec 2026, 10:50 CST'],
 frontend_v20: ['Frontend FPGA Board · 14 layers V20 (test pads on the face) in test frame V10','frontend-test-frame-v10.glb?v=202612051132','The board in its break-off test frame, the fab and assembly panel · 2x8 box header C3406 · 14 layers · pin map V8 · frame edited 5 Dec 2026, 11:32 CST'],
 asic_top_v16: ['ASIC board · top · V16','asic-top-v16.glb?v=202612050948','0.8 mm board · Hirose DF40C-80 connectors · two ASIC dies, each with its SC512 probe · edited 5 Dec 2026, 09:48 CST'],
 asic_bottom_v16: ['ASIC board · bottom · V16','asic-bottom-v16.glb?v=202612050948','0.8 mm board · Hirose DF40C-80 connectors · two ASIC dies, each with its SC512 probe · edited 5 Dec 2026, 09:48 CST'],
 ldob_ldo_v3_l8: ['Option B LDO board V3 · layout V8 (test pads on the face)','optb-ldo-board-v3-l8.glb?v=202612050919','Plugs in each session · 22.74 × 41.15 mm · J6 + J5 DF40C-80DP to the router, J1/J2 to the Frontend · south edge 0.80 mm longer so U7 clears the Frontend · edited 5 Dec 2026, 09:19 CST'],
 carrier_v7_l11: ['4K Direct LDO Carrier · V7 layout V11','4k-direct-ldo-carrier-v7-l11.glb?v=202612051014','XEM8305 sockets MC1–MC3 + ASIC-rail regulators + J5/J6 DF40C-80DP to the Option B router · routed, 12 V on/off switch SW1 · edited 5 Dec 2026, 10:14 CST'],
 hdmi_v41: ['HDMI Extension Board · V41','hdmi-extension-v41.glb?v=202611242142','V40 copper unchanged · 2.00 mm male headers J900–J902, J910, J911 · 2.54 mm rail pins J920–J928 · 12 V fan header J930 on the bottom']
};
const views = {iso:[.8,1.1,1.25],top:[0,1,.001],bottom:[0,-1,.001]};
const key = new URLSearchParams(location.search).get('board');
const config = Object.hasOwn(boards,key) ? boards[key] : boards.hdmi_v48;
const [title,filename,detail] = config;
const loading = document.getElementById('loading');
document.title = title;
document.getElementById('title').textContent = title;
document.getElementById('detail').textContent = detail;

async function showBoard(){
 if(key && !Object.hasOwn(boards,key)){
  document.title = 'Board model unavailable';
  document.getElementById('title').textContent = document.title;
  document.getElementById('detail').textContent = '';
  loading.innerHTML = 'This model is unavailable. <a href="index.html?v=20261212r3#boards">View current boards</a>';
  return;
 }
 const canvas = document.getElementById('canvas');
 const stage = document.getElementById('stage');
 const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.toneMapping = THREE.ACESFilmicToneMapping;
 const scene = new THREE.Scene();
 const camera = new THREE.PerspectiveCamera(35,1,.01,10000);
 const controls = new OrbitControls(camera,canvas);
 const render = () => renderer.render(scene,camera);
 controls.addEventListener('change',render);
 scene.add(new THREE.HemisphereLight(0xffffff,0xa6b8c3,2.3));
 for(const position of [[75,120,80],[-45,-90,-60]]){
  const light = new THREE.DirectionalLight(0xffffff,1.8);
  light.position.set(...position);
  scene.add(light);
 }
 const gltf = await new GLTFLoader().loadAsync('assets/'+filename);
 const board = gltf.scene;
 if(key==='asic') addPcb5Bodies(board);
 if(/^asic_(top|bottom)/.test(key)) addProbeBodies(board);  // SC512 probe per ASIC (14 Nov 2026)  // V7 files are 0.8 mm (V4 files were 1.6 mm, lift 0.8)
 board.scale.setScalar(1000);
 scene.add(board);
 const bounds = new THREE.Box3().setFromObject(board);
 const sphere = bounds.getBoundingSphere(new THREE.Sphere());
 let activeView = 'iso';
 function fit(view){
  activeView = view;
  const halfFov = THREE.MathUtils.degToRad(camera.fov/2);
  const limiting = Math.min(halfFov,Math.atan(Math.tan(halfFov)*camera.aspect));
  const offset = new THREE.Vector3(...(view==='iso' && key==='ldo' && !/test-frame/.test(filename) ? [.8,-1.1,1.25] : views[view])).normalize().multiplyScalar(sphere.radius / Math.sin(limiting) * 1.08);
  controls.target.copy(sphere.center);
  camera.position.copy(sphere.center).add(offset);
  controls.update();
  render();
  document.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.view===view)));
 }
 function resize(){
  const {width,height} = stage.getBoundingClientRect();
  if(width<1 || height<1) return;
  renderer.setSize(width,height,false);
  camera.aspect = width/height;
  camera.updateProjectionMatrix();
  fit(activeView);
 }
 new ResizeObserver(resize).observe(stage);
 document.querySelectorAll('[data-view]').forEach(button => button.onclick = () => fit(button.dataset.view));
 resize();
 loading.hidden = true;
 document.body.dataset.ready = 'true';
}
showBoard().catch(error => {
 loading.textContent = 'The 3D model could not be loaded. Check the connection and WebGL support.';
 console.error(error);
});
