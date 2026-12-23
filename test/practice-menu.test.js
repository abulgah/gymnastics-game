import test from 'node:test';
import assert from 'node:assert/strict';
import {goalsOn,VENUES} from '../shared/career.js';
test('Practice menu includes goals for all five drill cards',()=>{
for(const e of ['floor','beam','bars','tramp','pit']) assert.ok(goalsOn(VENUES[0],e).length);
});
