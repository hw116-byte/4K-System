import * as THREE from 'three';

// MCN512 probe (colleague's design, shared 9 Dec 2026): longest outline on MCN512-4in-v042-outline-scaled.dxf, layer L9D0,
// simplified to 4 um. Head 3.73 x 7.4 mm, ribbon 1.39 mm wide, 78.06 mm long overall.
// ASSUMED: the head sits on the SC512 die position (back edge 3.13 mm behind the die centre). The real bond position is not on record.
// Same frame as probe.js: [x, z] in mm from the die centre, +z toward the probe edge of the ASIC board.
const OUTLINE = [[-0.9524,-3.13],[-0.9795,-3.1203],[-0.9948,-3.1017],[-1.0032,-3.019],[-1.0247,-2.9737],[-1.0619,-2.9399],[-1.0967,-2.9255],[-1.8074,-2.9218],[-1.8448,-2.9063],[-1.8639,-2.8706],[-1.8645,3.4213],[-1.8535,3.45],[-1.8298,3.4677],[-0.2379,4.3274],[1.4045,4.3598],[1.4189,4.2627],[1.4332,4.2157],[1.8645,3.1744],[1.8645,-2.8647],[1.8588,-2.8875],[1.8448,-2.9063],[1.8074,-2.9218],[1.0967,-2.9255],[1.0619,-2.9399],[1.0247,-2.9737],[1.0032,-3.019],[0.9948,-3.1017],[0.9795,-3.1203],[0.9524,-3.13]];// bond pad only (to 4.4 mm); ribbon and shanks are drawn by makeLead in viewer.js
const DIES = [[130.125, 80.465], [140.515, 80.465]];
export function addMcnBodies(scene, lift = 0){
 const die = new THREE.MeshStandardMaterial({color:0x353c48, roughness:.5, metalness:.2});
 const film = new THREE.MeshStandardMaterial({color:0xc98a2b, roughness:.45, metalness:.25, side:THREE.DoubleSide});
 const geo = new THREE.ExtrudeGeometry(new THREE.Shape(OUTLINE.map(([x, z]) => new THREE.Vector2(x, z))), {depth:.03, bevelEnabled:false});
 geo.rotateX(Math.PI / 2);
 for (const [cx, cz] of DIES){
  const d = new THREE.Mesh(new THREE.BoxGeometry(8.1/1000, .5/1000, 7.0/1000), die);
  d.position.set(cx/1000, (1.05 + lift)/1000, cz/1000); scene.add(d);
  const p = new THREE.Mesh(geo, film);
  p.scale.setScalar(1/1000); p.position.set(cx/1000, (1.35 + lift)/1000, cz/1000); scene.add(p);
 }
 return scene;
}
