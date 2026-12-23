import { profile, options, colors, outfit } from '../shared/style.js';
import { LOOKS, VENUES } from '../shared/career.js';
import { mix, POSES } from './gymnast.js';

const node = (tag, text = '') => {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
};
function button(label, run) {
  const b = node('button', label);
  b.onclick = run;
  return b;
}
const tabs = {
  Gymnast: ['skin','face','eye','hair','hairdo','accessory','tie'],
  Design: ['main','trim','legs','pattern','crystals','emblem'],
  Kit: ['wrist','bag','warmup','training','practice'],
  Finish: ['finish'],
  Medals: []
};
const labels = { bag:'Gym bag', warmup:'Warm-up top', training:'Free practice outfit', practice:'Practice fabric', wrist:'Wrists', hairdo:'Hair style', eye:'Eyes', tie:'Ribbon', main:'Fabric', trim:'Accent', legs:'Leggings', emblem:'Team badge', finish:'Landing pose' };
const shades = {
  skin: ['#ffe0c6','#ebb58c','#c98f6d','#a56947','#79432e','#512e24'],
  hair: ['#171417','#2a170d','#76422b','#ab502d','#c99554','#f3d697'],
  eye: ['#362117','#5a3a1e','#8f783f','#56856e','#4973a3','#8d979c']
};
const palette = ['#16255e','#138578','#962eac','#de2863','#ffbc35','#f9ede6','#10131f'];

export function studio(career) {
  const { c, girl } = career;
  const draft = career.appearance();
  let tab = 'Gymnast', custom = c.look === 'custom';
  const preset = LOOKS.find(l => l.id === c.look) ?? LOOKS[0];
  const root = node('section'), panel = node('div'), fields = node('div'), view = node('div');
  root.id = 'studio'; fields.className = 'fields'; view.className = 'portrait';
  const state = { view, angle: .12, zoom: true, pose: false };
  career.preview = state;
  const apply = () => {
    const p = outfit(draft, custom ? null : preset);
    girl.wear(tab === 'Kit' ? { ...p, jacket: !state.training, showBag: true, main: state.training && p.training === 'Practice kit' ? p.practice : p.main } : p);
  };
  const cancel = () => career.closet();
  function save() {
    c.profile = profile(draft);
    career.wear(custom ? 'custom' : preset.id);
    if (career.save() === false) {
      status.textContent = 'Storage unavailable. Changes last for this session.';
      return;
    }
    career.closet();
  }
  const top = node('div'), status = node('small'), nav = node('div');
  top.className = 'studioTop'; nav.className = 'tabs';
  status.setAttribute('role','status');
  const done = button('Save', save); done.className = 'hot';
  top.append(button('Back',cancel),node('h2','My gymnast'),done);
  const zoom = button('Full body', () => { state.zoom = !state.zoom; syncZoom(); });
  function syncZoom() { zoom.textContent = state.zoom ? 'Full body' : 'Close up'; }
  const turn = button('Turn',() => { state.angle += Math.PI/2; });
  view.append(turn,zoom);
  let drag;
  view.onpointerdown=e=>{
    if(e.target!==view)return;
    view.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,angle:state.angle};
  };
  view.onpointermove=e=>{
    if(drag?.id===e.pointerId) state.angle=drag.angle+(e.clientX-drag.x)*.013;
  };
  view.onlostpointercapture=()=>{ drag=null; };
  const choices = [];
  function update() {
    for (const [b,k,v] of choices) b.setAttribute('aria-pressed',draft[k] === v);
    apply();
  }
  function draw() {
    fields.replaceChildren(); fields.scrollTop = 0; choices.length = 0;
    for (const b of nav.children) b.setAttribute('aria-pressed',b.textContent === tab);
    state.pose = tab === 'Finish'; state.zoom = tab === 'Gymnast'; state.angle = .12; syncZoom();
    if (tab === 'Gymnast') {
      const name = node('input'); name.placeholder = 'Choose a nickname'; name.maxLength = 16;
      name.value = draft.nickname; name.autocomplete = 'off';
      name.oninput = () => { draft.nickname = name.value; };
      const label = node('label','Nickname · stored on this device');
      label.append(name); fields.append(label);
    }
    if (tab === 'Design') {
      fields.append(node('p', custom ? 'Your custom leotard' : 'Editing a design equips it when you save.'));
      if (!custom) fields.append(button('Wear my design', () => { custom = true; draw(); }));
    }
    if (tab === 'Kit') {
      state.training = false;
      const toggle = button('Preview practice outfit', () => {
        state.training = !state.training;
        toggle.textContent = state.training ? 'Preview warm-up top' : 'Preview practice outfit';
        apply();
      });
      fields.append(toggle);
    }
    if (tab === 'Medals') {
      fields.append(node('h3', (draft.nickname.trim() || 'My') + ' · Trophy case'));
      for (const v of VENUES.filter(v=>v.kind==='meet')) {
        const n = c.medals[v.id] || 0, score = c.best[v.id];
        const card = node('article');
        card.append(node('strong',v.name),node('span',['No medal yet','🥉 Bronze','🥈 Silver','🥇 Gold'][n]));
        if (score) card.append(node('small','Best score '+Number(score).toFixed(2)));
        fields.append(card);
      }
    }
    for (const key of tabs[tab]) {
      const row = node('fieldset'), title = labels[key] ?? key[0].toUpperCase()+key.slice(1);
      row.append(node('legend', title));
      const color = key in colors;
      const pick = v => {
        draft[key] = v;
        if (tab === 'Kit' && ['training','practice','warmup'].includes(key)) {
          state.training = key !== 'warmup';
          if (key === 'practice') {
            draft.training = 'Practice kit';
          }
          fields.querySelector('button').textContent = state.training ? 'Preview warm-up top' : 'Preview practice outfit';
        }
        if (tab === 'Design' && !custom) {
          custom = true;
          fields.querySelector('button')?.remove();
          fields.querySelector('p').textContent = 'Your custom leotard';
        }
        if (key === 'hairdo' || key === 'accessory' || key === 'tie') state.angle = 2.6;
        if (['face','skin','eye'].includes(key)) state.angle = .12;
        update();
      };
      const input = node('input');
      for (const v of options[key] ?? shades[key] ?? palette) {
        const b = button(color ? '' : v, () => { if (color) input.value = v; pick(v); });
        if (color) { b.style.backgroundColor = v; b.className = 'chip'; b.setAttribute('aria-label',title+' '+v); }
        choices.push([b,key,v]); row.append(b);
      }
      if (color) {
        input.type = 'color'; input.value = draft[key]; input.setAttribute('aria-label','Custom '+title);
        input.oninput = () => pick(input.value);
        row.append(input);
      }
      fields.append(row);
    }
    if (tab === 'Design') fields.append(button('Reset fabric', () => {
      for (const k of tabs.Design) draft[k] = profile()[k];
      custom = true; draw();
    }));
    update();
  }
  for (const t of Object.keys(tabs)) nav.append(button(t,()=>{ tab=t; draw(); }));
  panel.append(top,nav,status,fields); root.append(panel,view);
  career.page('studio',root); draw();
}

// Use an off-centre projection so the preview fits beside or above the controls.
export function previewFrame(state, girl, cam, time) {
  const rect = state.view.getBoundingClientRect(), w = innerWidth, h = innerHeight;
  const height = Math.max(80,rect.height-56), width = Math.max(80,rect.width);
  const size = state.zoom ? Math.max(.52,.47*height/width) : Math.max(2.05,1.6*height/width);
  const y = state.zoom ? 1.397 : 1.01;
  const t = state.pose ? .72+.28*Math.sin(time*2) : .035+.025*Math.sin(time*1.4);
  girl.set(mix(POSES.stand, state.pose ? girl.finishPose : POSES.proud, t));
  girl.place(4,.9,-10.2,state.angle);
  girl.place(4,.9+.122-girl.sole(),-10.2,state.angle);
  if (girl.duffel.visible) {
    girl.duffel.position.set(.4*Math.cos(state.angle),.232-girl.root.position.y,.4*Math.sin(state.angle));
    girl.duffel.rotation.y = -state.angle;
  }
  const camera = state.camera ??= cam.clone();
  camera.position.set(4,y,-10.2+size*1.7);
  camera.lookAt(4,y,-10.2);
  camera.fov = 2*Math.atan(h/(3.4*height))*180/Math.PI;
  camera.setViewOffset(w,h,w/2-rect.left-width/2,h/2-rect.top-height/2,w,h);
  return camera;
}
