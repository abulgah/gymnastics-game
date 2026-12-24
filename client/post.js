// The finishing pass: soft shade where things meet, a glow round bright lamps, gentle colour. The gym is drawn once, then these cheap screen passes run on it. "Fast" skips all of it.
import * as THREE from 'three';
const VERT = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', val = (value) => ({ value }), make = (frag, uniforms, more = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 u;\n' + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more });
const FAR = 'float far(vec2 p){float z=texture2D(depth,p).r*2.-1.;return 2.*lens.x*lens.y/(lens.y+lens.x-z*(lens.y-lens.x));}';
const SHADE = `uniform sampler2D depth;uniform vec2 px;uniform vec4 lens;${FAR}
vec3 at(vec2 p){p=(floor(p/px)+.5)*px;float d=far(p);return vec3((p*2.-1.)*lens.zw*d,-d);}
void main(){vec2 q=u+.5*px;vec3 P=at(q);float open=1.;if(-P.z<30.){vec3 a=at(q+vec2(px.x,0.))-P,b=P-at(q-vec2(px.x,0.)),c=at(q+vec2(0.,px.y))-P,d=P-at(q-vec2(0.,px.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float spin=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))*6.2832,sum=0.;
 for(int j=0;j<2;j++){float R=j==0?.16:.7,r=min(R/(-P.z*lens.w*2.),.2),s=0.;for(int i=0;i<8;i++){float k=(float(i)+.5)/8.,t=spin+float(i)*2.4+float(j);vec3 v=at(q+vec2(cos(t)*lens.w/lens.z,sin(t))*r*k)-P;float l=dot(v,v);s+=max(0.,dot(v,N)-.006*-P.z)/(sqrt(l)+.01)*smoothstep(R*R*2.,0.,l);}sum+=s/8.*(j==0?1.1:1.25);}
 open=mix(clamp(1.-sum,0.,1.),1.,smoothstep(18.,30.,-P.z));}gl_FragColor=vec4(open);}`;
const SOFT = `uniform sampler2D from,depth;uniform vec2 px;uniform vec4 lens;${FAR}
void main(){float d=far(u),w=0.,s=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 p=u+(vec2(x,y)+.5)*px;float k=1./(.02+abs(far(p)-d)/d*8.);s+=texture2D(from,p).r*k;w+=k;}gl_FragColor=vec4(s/w);}`;
const DOWN = `uniform sampler2D from;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);vec3 c=texture2D(from,u+o*px).rgb;c=clamp(c,vec3(0.),vec3(16.));float l=max(c.r,max(c.g,c.b)),k=1.;if(first>.5){c*=smoothstep(1.5,3.6,l);k=1./(1.+l);}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;
const UP = `uniform sampler2D from;uniform vec2 px;uniform float gain;void main(){vec3 s=texture2D(from,u).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);s+=texture2D(from,u+o*px).rgb;vec2 q=i<2?vec2(i==0?-1.:1.,0.):vec2(0.,i==2?-1.:1.);s+=texture2D(from,u+q*px).rgb*2.;}gl_FragColor=vec4(s/16.*gain,1.);}`;
const LAST = `uniform sampler2D from,shade,bloom,depth;uniform vec3 tint;uniform float sat,con,glow,vig,near,blur,time,crisp;uniform vec2 px,dot1;uniform vec4 lens;uniform vec3 up;${FAR}
// Polished floors say how shiny they are in the picture's alpha. For those, follow the bounce across the screen and see what it hits.
vec3 shine(vec3 c,float g){float d=far(u);vec3 P=vec3((u*2.-1.)*lens.zw*d,-d),I=normalize(P),R=reflect(I,up);if(R.z>.25)return c;float n=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))),t=.05+.05*n,s=.09;
 for(int i=0;i<24;i++){vec3 q=P+R*t;if(q.z>-.1)break;vec2 v=q.xy/(-q.z)/lens.zw*.5+.5;if(v.x<0.||v.x>1.||v.y<0.||v.y>1.)break;float e=far(v),k=-q.z-e;if(k>.02&&k<s*2.2+.2){float was=t,lo=max(0.,t-s/1.2),hi=t;for(int m=0;m<5;m++){float mid=.5*(lo+hi);vec3 y=P+R*mid;if(-y.z-far(y.xy/(-y.z)/lens.zw*.5+.5)>0.)hi=mid;else lo=mid;}t=hi;q=P+R*t;v=q.xy/(-q.z)/lens.zw*.5+.5;if(-q.z-far(v)>.07+.03*t){t=was+s;s*=1.2;continue;}float b=t*.0035*lens.w/.3;vec3 h=vec3(0.);for(int j=0;j<10;j++){float a=float(j)*2.4+n*.9,r=sqrt((float(j)+.5)/10.);h+=min(texture2D(from,v+vec2(cos(a)*lens.w/lens.z,sin(a))*r*b).rgb,vec3(4.));}h/=10.;float f=(.05+.95*pow(1.-max(0.,dot(-I,up)),4.))*g,edge=smoothstep(0.,.08,v.x)*smoothstep(1.,.92,v.x)*smoothstep(1.,.9,v.y);return mix(c,h,clamp(f*1.7,0.,.8)*edge*exp(-t*.06));}t+=s;s*=1.2;}
 return c;}
void main(){vec4 raw=texture2D(from,u);vec3 c=raw.rgb;
 #ifdef LENS
 float d=far(u),r=clamp(abs(1./near-1./d)*blur,0.,1.)*lens.y*0.+clamp(abs(1./near-1./d)*blur,0.,1.);if(r>.03){vec3 s=c;float w=1.;for(int i=1;i<40;i++){float t=float(i)*2.4,k=sqrt(float(i)/40.);vec2 p=u+vec2(cos(t),sin(t))*k*r*18.*px;float e=far(p),q=clamp(abs(1./near-1./e)*blur,0.,1.);float g=e<d-.15?q:1.;s+=min(texture2D(from,p).rgb,vec3(8.))*g;w+=g;}c=s/w;}
 #endif
 if(raw.a<.97&&raw.a>.02){float fade=smoothstep(34.,20.,far(u));if(fade>0.)c=shine(c,(1.-raw.a)*2.*fade);}
 // Crisp edges: push each point away from its neighbours, but never past the brightest or darkest of them.
 if(crisp>0.){vec3 n1=texture2D(from,u+vec2(dot1.x,0.)).rgb,n2=texture2D(from,u-vec2(dot1.x,0.)).rgb,n3_=texture2D(from,u+vec2(0.,dot1.y)).rgb,n4=texture2D(from,u-vec2(0.,dot1.y)).rgb,lo=min(min(n1,n2),min(n3_,n4)),hi=max(max(n1,n2),max(n3_,n4));vec3 s=raw.rgb*(1.+4.*crisp)-(n1+n2+n3_+n4)*crisp;c+=clamp(s,min(lo,raw.rgb),max(hi,raw.rgb))-raw.rgb;}
 float l=dot(c,vec3(.3,.55,.15)),a=texture2D(shade,u).r;a=pow(a,1.5);c*=mix(mix(vec3(a),vec3(1.),vec3(.10,.05,.03)*(1.-a)),vec3(1.),smoothstep(.9,2.4,l));c+=texture2D(bloom,u).rgb*glow;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 c=gl_FragColor.rgb;l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,sat)*tint;c=mix(c,c*c*(3.-2.*c),con);l=dot(c,vec3(.3,.55,.15));c*=mix(vec3(.94,.985,1.07),vec3(1.03,1.005,.96),smoothstep(.12,.72,l));vec2 v=u-.5;c*=1.-smoothstep(.14,.62,dot(v,v)*1.25)*vig;c+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(c,1.);}`;
// 1 while the pass that draws reflections is on.
export const mirror = { value: 1 };
export class Post {
  constructor(renderer) {
    this.r = renderer; this.level = 1; this.size = new THREE.Vector2(); this.w = this.h = 0; this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera(); const v2 = () => val(new THREE.Vector2()), L = this.lens = val(new THREE.Vector4());
    this.shade = make(SHADE, { depth: val(null), px: v2(), lens: L }); this.fine = make(SHADE.replaceAll('i<8', 'i<16').replaceAll('/8.', '/16.'), this.shade.uniforms); this.soft = make(SOFT, { from: val(null), depth: val(null), px: v2(), lens: L }); this.down = make(DOWN, { from: val(null), px: v2(), first: val(0) }); this.up = make(UP, { from: val(null), px: v2(), gain: val(0.8) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    const U = this.u = { from: val(null), shade: val(null), bloom: val(null), depth: val(null), glow: val(0.26), sat: val(1.05), tint: val(new THREE.Vector3(1, 1, 1)), con: val(0.42), vig: val(0.18), near: val(3), blur: val(0), time: val(0), px: v2(), dot1: v2(), crisp: val(0.16), up: val(new THREE.Vector3(0, 1, 0)), lens: L }; this.last = make(LAST, U, { toneMapped: true }); this.sharp = make(LAST, U, { toneMapped: true, defines: { LENS: 1 } });
  }
  free() { for (const t of [this.full, this.half, this.half2, ...(this.mips || [])]) { t?.depthTexture?.dispose(); t?.dispose(); } this.full = null; this.w = 0; }
  fit() { const { x: w, y: h } = this.r.getDrawingBufferSize(this.size); if (this.full && w === this.w && h === this.h) return; this.free(); this.w = w; this.h = h; const rt = (a, b, more) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)), { type: THREE.HalfFloatType, depthBuffer: false, ...more }); this.full = rt(w, h, { depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); this.half = rt(w / 2, h / 2); this.half2 = rt(w / 2, h / 2); this.mips = [2, 4, 8, 16, 32].map((k) => rt(w / k, h / k)); }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  // `focus`: metres to whoever should be sharp; `blur`: how soft everything else goes (0 for none).
  render(scene, cam, { focus = 3, blur = 0, time = 0 } = {}) {
    const r = this.r; mirror.value = this.level ? 1 : 0; if (!this.level) { r.setRenderTarget(null); return r.render(scene, cam); } this.fit(); const { shade, soft, down, up, mips, w, h, u } = this; r.setRenderTarget(this.full); r.render(scene, cam); const auto = r.autoClear; r.autoClear = false; const ty = Math.tan((cam.fov * Math.PI) / 360) / cam.zoom, D = this.full.depthTexture; this.lens.value.set(cam.near, cam.far, ty * cam.aspect, ty);
    shade.uniforms.depth.value = soft.uniforms.depth.value = u.depth.value = D; shade.uniforms.px.value.set(1 / w, 1 / h); this.pass(this.level > 1 ? this.fine : shade, this.half); soft.uniforms.from.value = this.half.texture; soft.uniforms.px.value.set(2 / w, 2 / h); this.pass(soft, this.half2);
    mips.forEach((m, i) => { const s = i ? mips[i - 1] : this.full; down.uniforms.from.value = s.texture; down.uniforms.px.value.set(0.5 / s.width, 0.5 / s.height).multiplyScalar(i ? 1 : 2); down.uniforms.first.value = i ? 0 : 1; this.pass(down, m); }); for (let i = mips.length - 1; i > 0; i--) { up.uniforms.from.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); this.pass(up, mips[i - 1]); }
    u.from.value = this.full.texture; u.shade.value = this.half2.texture; u.bloom.value = mips[0].texture; u.near.value = focus; u.blur.value = blur; u.px.value.set(h / 1080 / w, h / 1080 / h); u.time.value = time; u.dot1.value.set(1 / w, 1 / h); u.up.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); this.pass(blur > 0.01 ? this.sharp : this.last, null); r.autoClear = auto;
  }
}
