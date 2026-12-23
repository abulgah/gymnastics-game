import * as THREE from 'three';

const V = THREE.Vector3;

// A soft footprint under each supporting limb closes the gap left by the
// directional light's shadow bias. All four stamps share one draw call.
export function contacts(girl) {
  const material = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1,
    vertexShader:`
      varying vec2 p; varying float strength;
      void main(){
        p=uv*2.-1.; strength=instanceColor.r;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p; varying float strength;
      void main(){
        float a=exp(-dot(p,p)*4.6);
        gl_FragColor=vec4(.008,.012,.026,strength*a);
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material,4);
  mesh.frustumCulled=false;
  mesh.name='Contact shadows';
  const a=new V(), b=new V(), stamp=new THREE.Object3D(), color=new THREE.Color();
  const limbs=[['footL','toesL'],['footR','toesR'],['handL','fingersL'],['handR','fingersR']];
  function update(on) {
    mesh.visible=on;
    if(!on)return;
    for(let i=0;i<4;i++) {
      const [base,end]=limbs[i];
      girl.at(base,a); girl.at(end,b);
      const foot=i<2, h=Math.max(0,Math.min(a.y-(foot ? .058:.015),b.y-.012)-.122);
      stamp.position.lerpVectors(a,b,.6); stamp.position.y=.126;
      const onMat=Math.max(Math.abs(stamp.position.x-4),Math.abs(stamp.position.z+10.2))<6.45;
      stamp.rotation.set(-Math.PI/2,0,Math.atan2(a.z-b.z,b.x-a.x),'YXZ');
      stamp.scale.set((foot ? .48:.32)+h,.25+h,1);
      stamp.updateMatrix(); mesh.setMatrixAt(i,stamp.matrix);
      mesh.setColorAt(i,color.setScalar(onMat ? .38*Math.exp(-10*h):0));
    }
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  update(true);
  return {mesh,update};
}

// Keep the same skinned athlete and environment reflection, but use a seamless
// backdrop and tighter shadow frustum while examining the model in the locker.
export function portraitSet(env) {
  const scene=new THREE.Scene();
  scene.environment=env; scene.environmentIntensity=.37;
  scene.background=new THREE.Color('#18293b');
  const strip=[[4,0],[-.9,0]];
  for(let i=1;i<=18;i++) {
    const a=Math.PI*.5*i/18;
    strip.push([-.9-Math.sin(a),1-Math.cos(a)]);
  }
  strip.push([-1.9,6]);
  const vertices=[],indices=[];
  strip.forEach(([z,y],i)=>{
    for(const x of [-8,8]) vertices.push(x,y,z);
    const k=i*2;
    if(i) indices.push(k-2,k-1,k,k,k-1,k+1);
  });
  const sweep=new THREE.BufferGeometry();
  sweep.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  sweep.setIndex(indices); sweep.computeVertexNormals();
  const backdrop=new THREE.Mesh(sweep,new THREE.MeshStandardMaterial({color:'#354963',roughness:.86}));
  backdrop.position.set(4,.12,-10.2); backdrop.receiveShadow=true;
  scene.add(backdrop);
  function light(x,y,z,tint,power) {
    const l=new THREE.DirectionalLight(tint,power);
    l.position.set(4+x,1+y,-10.2+z);
    l.target.position.set(4,1,-10.2);
    scene.add(l,l.target); return l;
  }
  const key=light(-2,2.5,3,'#fff2de',2.24);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-1.45,right:1.45,bottom:-1.7,top:1.7,near:.4,far:9});
  key.shadow.mapSize.set(1024,1024); key.shadow.normalBias=.002; key.shadow.bias=-.00025;
  light(2.4,1,-2,'#b5dfff',2.6);
  light(2,.5,2.2,'#dae7ff',.68);
  scene.add(new THREE.HemisphereLight('#f0f6ff','#dec0a6',.35));
  return scene;
}

// Window projection on the floor uses the existing material's direct lighting,
// so moving bodies still cast shadows across the bright areas.
export function windowLight(material) {
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 gymPoint;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\ngymPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 gymPoint;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec2 pane=vec2(gymPoint.x-.46*(gymPoint.z+18.5)+27.,gymPoint.z+10.95);
      float x=mod(pane.x+3.,6.)-3.;
      float edge=(1.-smoothstep(1.55,1.86,abs(x)))*(1.-smoothstep(.81,1.10,abs(pane.y)));
      float bars=.48+.52*smoothstep(.025,.108,abs(abs(x)-.54));
      reflectedLight.directDiffuse*=vec3(.89,.91,.95)+vec3(.94,.72,.45)*edge*bars;
    `);
  };
  material.customProgramCacheKey=()=> 'clerestory-v1';
  return material;
}

// Repeated steelwork, lockers, bleachers and hardware share geometry and
// instance colors. No extra shadow passes for background dressing.
export function gymDetails(root) {
  const boxes=[],rods=[];
  const board=(x,y,z,w,h,d,color,rotation=0)=>boxes.push([x,y,z,w,h,d,color,rotation]);
  const steel='#758699', blue='#213455', brass='#c3a16a', dark='#1b2636';
  for(let x=-28;x<19;x+=5.5) {
    board(x,6.94,-5,.105,.12,26.85,steel);
    for(let j=0;j<12;j++) {
      const z=-17.3+2.23*j;
      const beam=new THREE.Matrix4().makeRotationX((j%2?1:-1)*.328);
      beam.scale(new V(.058,.066,2.35)); beam.setPosition(x,7.32,z);
      rods.push(beam);
    }
  }
  for(let x=-27;x<17;x+=6) {
    for(const dx of [-1.67,-.54,.54,1.67]) board(x+dx,6,-18.38,.052,1.29,.082,steel);
    board(x,5.38,-18.34,3.57,.068,.29,steel);
    board(x,6.07,-18.365,3.38,.037,.044,dark);
  }
  // A bank of vented powder-coated lockers on the far wall.
  for(let i=0;i<14;i++) {
    const z=-16.6+i*.49;
    board(18.61,.98,z,.69,1.92,.482,dark);
    board(18.25,1,z,.035,1.8,.464,i%4===0?'#446295':'#334f80');
    board(18.217,1.02,z+.144,.054,.145,.046,steel);
    board(18.227,1.63,z,.014,.052,.119,brass);
    for(let j=0;j<4;j++) board(18.226,1.49-j*.04,z,.015,.018,.27,dark);
  }
  for(let row=0;row<4;row++) {
    const x=14.65+row*.76,y=.29+row*.32;
    for(let i=0;i<3;i++) board(x+.155*i,y,-12,.151,.065,8.8,i===1?'#ab724a':'#bf895f');
    board(x-.08,y-.079,-12,.062,.12,8.8,blue);
    for(let j=0;j<6;j++) board(x+.16,y/2,-16+j*1.6,.098,y,.084,steel);
  }
  for(let i=0;i<6;i++) {
    const x=10.7+i*.99;
    board(x,3.39,-18.38,.92,1.32,.06,dark);
    board(x,3.39,-18.335,.819,1.2,.04,'#e3d8bd');
    for(let j=0;j<4;j++) board(x,3.33-j*.116,-18.305,.56-.04*j,.029,.012,blue);
    board(x,3.71,-18.305,.53,.144,.014,brass);
  }
  const geo=new THREE.BoxGeometry();
  const batch=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:.63}),boxes.length+rods.length);
  const color=new THREE.Color(), tmp=new THREE.Object3D();
  boxes.forEach(([x,y,z,w,h,d,c,r],i)=>{
    tmp.position.set(x,y,z); tmp.scale.set(w,h,d); tmp.rotation.y=r; tmp.updateMatrix();
    batch.setMatrixAt(i,tmp.matrix); batch.setColorAt(i,color.set(c));
  });
  rods.forEach((m,j)=>{batch.setMatrixAt(boxes.length+j,m);batch.setColorAt(boxes.length+j,color.set(steel));});
  batch.receiveShadow=true; root.add(batch);
  return batch;
}
