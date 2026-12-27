'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../app/beacons.js');

test('Daily puzzle deterministic across local restores', () => {
  const daily = B.create(5,20261228);
  const copy = B.create(5,20261228);
  assert.deepEqual(daily,copy);
  assert.notDeepEqual(daily.grid,B.create(5,20261227).grid);
  const idx = daily.order.find(i=>B.movable(daily,i));
  assert.equal(B.turn(daily,idx),true);
  const saved = B.snapshot(daily);
  const restored = B.restore(JSON.parse(JSON.stringify(saved)),5,20261228);
  assert.deepEqual(restored,daily);
  assert.equal(B.restore(saved,5,20261229),null);
  assert.equal(B.undo(restored),idx);
  assert.deepEqual(restored,copy);
  assert.deepEqual(B.snapshot(daily),saved);
});

test('Every generated puzzle starts unsolved, is a tree and is solvable by rotations', () => {
  for (const n of B.sizes) for (let seed=0; seed<1000; seed++) {
    const b=B.create(n,seed);
    assert.ok(!B.solved(b));
    const open = b.grid.reduce((sum,mask)=>sum+mask.toString(2).replaceAll('0','').length,0);
    assert.equal(open,2*(n*n-1));
    assert.equal(B.turn(b,b.root),false);
    for (const i of b.order) {
      let r=B.turns(b.grid[i],b.solution[i]);
      assert.ok(r>=0 && r<=3);
      while(r-- && !B.solved(b)) assert.equal(B.turn(b,i),true);
    }
    assert.ok(B.solved(b));
    assert.equal(B.undo(b),-1);
    assert.equal(B.hint(b),-1);
    assert.equal(B.turn(b,b.order[1]),false);
  }
});

test('Hints always make finite progress and survive undo without becoming unassisted', () => {
  for (const n of B.sizes) for(let seed=0;seed<300;seed++){
    let b=B.create(n,seed+20260000);
    const idx=B.hint(b);
    assert.ok(B.powered(b).has(idx));
    assert.equal(B.undo(b),idx);
    assert.equal(b.hints,1);
    assert.equal(b.moves,0);
    b=B.restore(B.snapshot(b),n);
    for(let i=0;i<n*n&&!B.solved(b);i++){
      const id=B.hint(b);
      assert.ok(id>=0 && B.powered(b).has(id));
    }
    assert.ok(B.solved(b));
  }
});

test('Reject malformed saves, invalid turns and out-of-range board sizes', () => {
  assert.throws(()=>B.create(200,12),RangeError);
  assert.throws(()=>B.create(5,NaN),RangeError);
  for (const n of B.sizes) {
    const b=B.create(n,0xffffffff),s=B.snapshot(b);
    for(const i of [-1,0.1,n*n,NaN,undefined]) assert.equal(B.turn(b,i),false);
    for(const change of [
      {grid:[]},{grid:Array(n*n).fill(0)},{moves:-1},{hints:'1'},
      {seed:1/2},{past:[[2,1]]},{moves:1,past:[[b.root,15]]},{n:0}
    ]) assert.equal(B.restore({...s,...change},n),null);
    for(let i=0;i<111;i++) B.turn(b,b.order.at(-1));
    assert.equal(b.past.length,100);
    assert.deepEqual(B.restore(B.snapshot(b),n),b);
  }
});
