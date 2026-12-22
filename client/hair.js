import * as THREE from 'three';

// Attach in the imported rest pose, before the animation rig moves the head.
export function accessories(head, at) {
  const anchor = new THREE.Group();
  anchor.position.set(at.crown[0], at.crown[2] + .01, -at.crown[1] - .014);
  head.attach(anchor);
  const hair = new THREE.MeshStandardMaterial({ roughness: .54 });
  const ribbon = new THREE.MeshStandardMaterial({ roughness: .38 });
  const sphere = new THREE.SphereGeometry(1, 14, 10);
  function piece(group, mat, x,y,z, w,h,d, tilt = 0) {
    const m = new THREE.Mesh(sphere, mat);
    m.position.set(x,y,z); m.scale.set(w,h,d); m.rotation.z = tilt;
    group.add(m);
    return m;
  }
  const bow = new THREE.Group(), braid = new THREE.Group(), pony = new THREE.Group();
  anchor.add(bow, braid, pony);
  for (const side of [-1,1]) {
    piece(bow,ribbon,side*.035,.029,.012,.035,.019,.012,side*.42);
    piece(bow,ribbon,side*.025,.005,.012,.009,.032,.006,side*.7);
  }
  piece(bow,ribbon,0,.019,.015,.014,.013,.014);
  for (let i=0; i<10; i++) {
    const side = i%2 ? 1 : -1, r = .019-i*.0011;
    piece(braid,hair,side*r*.43,.006-i*.018,-.012-.074*(1-Math.exp(-i*.54)),r,.026,r,side*.48);
  }
  piece(braid,ribbon,0,-.17,-.085,.013,.007,.013);
  piece(pony,hair,0,-.004,-.028,.028,.034,.055).rotation.x = -.45;
  piece(pony,hair,0,-.094,-.084,.033,.109,.031).rotation.x = .26;
  return p => {
    hair.color.set(p.hair); ribbon.color.set(p.tie);
    bow.visible = p.accessory === 'Bow';
    braid.visible = p.hairdo === 'Braid'; pony.visible = p.hairdo === 'Ponytail';
  };
}

// Wrist wraps stay on the forearms. The duffel appears only in the kit preview.
export function kit(girl) {
  const duffel = new THREE.Group(), fabric = new THREE.MeshStandardMaterial({roughness:.7});
  const trim = new THREE.MeshStandardMaterial({roughness:.5});
  const cuffs = [];
  for (const s of 'LR') {
    const fore = girl.b['fore'+s], wrist = girl.b['hand'+s].getWorldPosition(new THREE.Vector3());
    const axis = fore.getWorldPosition(new THREE.Vector3()).sub(wrist).normalize();
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.026,.022,.043,18),trim);
    cuff.position.copy(wrist).addScaledVector(axis,.027);
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
    fore.attach(cuff); cuffs.push(cuff);
  }
  girl.root.add(duffel);
  const bag = new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.32,24),fabric);
  bag.rotation.z = Math.PI/2; duffel.add(bag);
  for (const sign of [-1,1]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(.105,.009,8,32),trim);
    band.rotation.y = Math.PI/2; band.position.x = sign*.095; duffel.add(band);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.095,.008,8,20,Math.PI),trim);
    handle.position.set(0,.082,sign*.057); duffel.add(handle);
  }
  duffel.visible = false;
  girl.duffel = duffel;
  return p => {
    for (const cuff of cuffs) cuff.visible = p.wrist === 'Wraps';
    fabric.color.set(p.bag ?? '#16255e'); trim.color.set(p.tie);
  };
}
