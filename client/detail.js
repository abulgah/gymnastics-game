// Rest-space coordinates are in metres. Fade subpixel detail before it can shimmer.
export const skinDetail = `
  vec3 e=vec3(abs(r.x)-uEye.x,r.y-uEye.y,r.z-uEye.z);
  float front=smoothstep(-.018,.002,e.z);
  float px=max(fwidth(r.x),fwidth(r.y));
  float detail=1.-smoothstep(.0007,.0028,px);
  float grain=n3(r*530.);
  col*=.978+.044*grain;
  rough+=detail*(grain-.5)*.13;
  vec2 cheek=(e.xy-vec2(.012,-.026))*vec2(.84,1.2);
  float warm=exp(-dot(cheek,cheek)/.00052)*front;
  col*=mix(vec3(1.),vec3(1.075,.815,.78),warm);
  if(front>0. && abs(e.y)<.065) {
    // Short tapered hairs follow the brow arch. Keep the outer ends fine.
    float x=(e.x+.017)/.041;
    float arch=.017+.0044*sin(x*3.45)-.0022*x;
    float dy=e.y-arch;
    float span=smoothstep(-.05,.12,x)*(1.-smoothstep(.77,1.06,x));
    float fibers=n3(vec3((e.x-dy*(.4+1.55*x))*1320.,dy*108.,1.));
    float thickness=(.0038-.0022*clamp(x,0.,1.))*(.74+.54*fibers);
    float brow=span*(1.-smoothstep(thickness*.35,thickness+px,abs(dy)));
    col=mix(col,uB*.55,brow*(.55+.39*fibers)*front);
    float lid=.0047-.0043*pow(min(1.4,abs(e.x)/.013),2.)+.06*e.x;
    float lash=(1.-smoothstep(.00035,.0016+px,abs(e.y-lid)))*(1.-smoothstep(.010,.015,abs(e.x)));
    col*=1.-front*(.62*lash+.12*exp(-abs(e.y-lid-.004)*450.));
    vec2 cell=r.xy*315.;
    float seed=h1(vec3(floor(cell),3.));
    float spot=length(fract(cell)-vec2(.26+.45*seed,.25+.5*fract(seed*37.)));
    col*=1.-.24*warm*detail*smoothstep(.76,.95,seed)*(1.-smoothstep(.035,.20,spot));
  }
  vec3 q=r-uMouth;
  float t=abs(q.x)/.021;
  float seam=q.y+.0007-.0026*t*t;
  float h=max(0.,1.-t*t);
  float contour=seam>0. ? .005+.002*exp(-pow(abs(t-.31)*6.,2.)) : .007;
  float lip=(1.-smoothstep(h*contour*.62,h*contour+.0014,abs(seam)))*(1.-smoothstep(.86,1.07,t))*smoothstep(-.018,-.003,q.z);
  col=mix(col,col*vec3(1.02,.46,.53),lip*.83);
  col*=1.-.48*lip*exp(-abs(seam)*900.);
  rough=mix(rough,.39,lip);
`;

export const eyeDetail = `
  vec2 d=vec2(r.x-sign(r.x)*uEye.x,r.y-uEye.y-.0007);
  float radius=length(d)/.0065;
  float edge=clamp(fwidth(radius),.018,.33);
  float angle=atan(d.y,d.x);
  float fibers=n3(vec3(39.*cos(angle),39.*sin(angle),radius*3.));
  vec3 iris=uA*(.59+.86*fibers)*(.78+.33*max(0.,-d.y/.0065));
  iris=mix(iris,vec3(.009,.006,.004),smoothstep(.73,1.,radius)*.82);
  iris=mix(vec3(.003,.002,.003),iris,smoothstep(.4-edge,.4+edge,radius));
  col=mix(iris,vec3(.69,.655,.60),smoothstep(1.-edge,1.+edge,radius));
  col*=1.-.56*smoothstep(.0001,.005,d.y);
  float lid=.0048-.004*pow(abs(d.x)/.014,2.)-uBlink*.0097;
  float cover=smoothstep(lid-.0005,lid+.0002,d.y);
  vec2 glint=(d-vec2(-.0024,.0021))*vec2(.78,1.);
  col+=vec3(1.45)*exp(-dot(glint,glint)/.00000066);
  col=mix(col,uB*.86,cover);
  col*=1.-.75*(1.-smoothstep(.0002,.00085,abs(d.y-lid)));
  rough=mix(.14,.57,cover);
`;

export const scalpDetail = `
  vec3 k=r-uCrown;
  float a=atan(k.x,k.y*.6-k.z*.8);
  float arc=length(k);
  float bands=a+.017*sin(a*7.+arc*32.)+.008*sin(arc*63.+a*17.);
  float fine=1.-smoothstep(.006,.04,fwidth(a));
  float strand=n3(vec3(bands*184.,arc*13.,7.));
  float clump=n3(vec3(bands*41.,arc*7.,4.));
  float back=clamp((-r.z+uEye.z)*5.75-.12,0.,1.);
  float temples=smoothstep(.033,.069,abs(r.x));
  float line=r.y-uEye.y-.047+.158*back+.013*temples-.003*sin(r.x*68.)-.002*cos(r.x*136.);
  if(abs(r.x)>.062 && length((r.yz-vec2(uEye.y-.016,.033))*vec2(.77,1.))<.017) discard;
  float hairline=line+.0025*(strand-.5)+.002*(clump-.5);
  if(hairline<0.) discard;
  col*=.43+.72*clump+fine*(strand-.45)*.73;
  col=mix(uA*.79,col,smoothstep(.0,.0026,hairline));
  rough=.48-.15*clump+.11*(strand-.5)*fine;
`;

export const cut = `
  float neckline=uNeck.y+.006+.032*smoothstep(.0,.083,abs(r.x))-.023*(1.-smoothstep(.0,.079,abs(r.x)))*smoothstep(-.005,.04,r.z-uNeck.z);
`;

export const sparkle = `
  // Rhinestones follow two curved rows with a separate scattered field.
  float pitch=.010;
  vec2 uvGem=vec2(r.x,sweep-.044)/pitch;
  float row=floor(uvGem.y);
  uvGem.x+=.5*mod(row,2.);
  vec2 tile=floor(uvGem);
  vec2 pt=fract(uvGem)-.5;
  float seed=h1(vec3(tile,1.));
  float width=clamp(fwidth(uvGem.x)+fwidth(uvGem.y),.03,.84);
  float radius=row<1. ? .205 : .135;
  float gem=(1.-smoothstep(radius-width*.34,radius+width*.34,length(pt)));
  gem*=step(0.,row)*step(row,7.)*(row<2. ? 1. : step(.42+.064*row,seed));
  gem*=1.-smoothstep(.55,.83,width);
  if(uStyle.y==1. || uJacket>.5) gem=0.;
  if(uStyle.y<.5 && row>0.) gem*=step(.8,seed);
  float glint=pow(max(0.,cos(seed*36.+dot(normalize(vViewPosition),vec3(19.,12.,6.)))),12.);
  float facet=step(.0,pt.x+pt.y);
  lo=mix(lo,vec3(.42,.49,.59)+.24*facet+glint*1.9,gem);
  rough=mix(rough,.13,gem);
`;

export const knit = `
  float mm=max(fwidth(r.x),fwidth(r.y));
  float nearCloth=1.-smoothstep(.00035,.00155,mm);
  float weave=sin((r.x+r.y)*3100.)*sin((r.x-r.y)*2800.);
  float stitch=abs(abs(r.x)-(.119+.014*sin(13.*r.y)));
  float seam=(1.-smoothstep(.0003,.0015+mm,stitch))*smoothstep(.78,.83,r.y)*(1.-smoothstep(1.,1.1,r.y));
  col*=1.+.052*weave*nearCloth-.19*seam;
  rough+=.038*weave*nearCloth;
`;
