import assert from 'node:assert/strict';
import { climbPlan, fallPlan } from '../src/components/petMotion.js';

for (const height of [100, 150]) {
  for (const distance of [-390, 510]) {
    const climb = climbPlan(distance, height);
    assert.equal(climb.at(0).grip, 0);
    assert.equal(climb.at(1).grip, 0);
    let last = 0;
    for (let i = 0; i <= 200; i++) {
      const { y, grip, t } = climb.at(i / 200);
      assert.ok(grip >= 0 && grip <= 1 && t >= 0 && t <= 1);
      assert.ok((y - last) * distance >= 0);
      if (y !== 0 && y !== distance) assert.equal(grip, 1);
      last = y;
    }
    assert.equal(last, distance);
  }
}
for (const y of [0, 45, 350, 620]) {
  for (const vy of [-1800, 0, 1800]) {
    const fall = fallPlan({left: 15, top: y}, 320, 620, -1750, vy);
    for (let i = 0; i <= 100; i++) {
      const {x, y} = fall.at(i/100);
      assert.ok(0 <= x && x <= 320 && 0 <= y && y <= 620);
    }
    assert.equal(fall.at(1).y, 620);
  }
}
const drop = fallPlan({left: 100, top: 20}, 320, 620, 320, 0);
assert.ok(drop.at(.5).x > 100);
assert.equal(drop.at(.5).y, 170);
console.log('Climb contacts, gravity, momentum and viewport bounds passed');
