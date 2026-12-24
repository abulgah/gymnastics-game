import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LONG, TOP } from '../shared/beam.js';

test('beam supports sit on the mat and meet the underside of the rail', async () => {
  const bytes = await readFile(new URL('../client/models/beam.glb', import.meta.url));
  const {scene} = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '');
  const {min, max} = new Box3().setFromObject(scene);
  assert.ok(Math.abs(min.y) < .001);
  assert.ok(Math.abs(max.y - (TOP - .17)) < .01);
  assert.ok(min.x > -LONG && max.x < LONG && min.x < -1.75 && max.x > 1.75);
  assert.ok(min.z > -1.3 && max.z < 1.3);
  assert.equal(scene.children.length, 4);
});
