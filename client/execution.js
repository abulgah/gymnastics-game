import {lift} from '../shared/strength.js';
// Presentation only. Physical flight, skill credit and judging stay in shared/.
const unit = x => Math.max(0,Math.min(1,x));
export function control(mode) {
  const stats = mode.stats ?? mode.career?.stats;
  const strength=stats?.strength ?? mode.career?.strength;
  const level = key => key==='power' && strength!=null
    ? unit((lift(strength)-2.2)/7.8) : unit(((stats?.[key] ?? 5)-3)/7);
  return {
    form: .5*level('landing')+.3*level('balance')+.2*level('power'),
    line: .45*level('spin')+.35*level('flex')+.2*level('power')
  };
}

export function flightLine(q, line, fold, prep, time) {
  // Preserve deliberate tucks and the opening for touchdown.
  const loose = (1-line)*(1-fold)*(1-prep)*unit(time/.14);
  for (const s of 'LR') {
    q['ank'+s] -= loose*10;
    q['knee'+s] += loose*(s==='R'?7:5);
    q['out'+s] += loose*2;
    q['elb'+s] += loose*5;
  }
}

export function settle(q, form, t) {
  const effort = 1-form;
  const sway = effort*Math.sin(13*t)*Math.exp(-5*t);
  q.side += 5*sway;
  q.armOutL += 15*sway;
  q.armOutR -= 15*sway;
  q.curl += 5*effort*Math.exp(-6*t);
  return q;
}
