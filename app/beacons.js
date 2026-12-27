"use strict";

/* Connectivity and persistence for Маяки. No DOM, time, network or wallet access.
 * Bits 1, 2, 4 and 8 are the exits north, east, south and west respectively.
 * The initial tree carries exactly N-1 links, so connecting every tile is enough:
 * a connected graph needs all of those links and cannot leave any stray ends.
 */
const Beacons = (() => {
  const sizes = [4, 5, 6];
  const dailySize = 5;
  const rotate = mask => (mask << 1 & 15) | (mask >>> 3);
  const validSeed = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
  const count = x => Number.isSafeInteger(x) && x >= 0 && x < 1e9;
  const direction = [1, 2, 4, 8];
  const opposite = [4, 8, 1, 2];

  function adjacent(i, n) {
    return [i >= n ? i-n : -1, i%n < n-1 ? i+1 : -1,
      i < n*(n-1) ? i+n : -1, i%n ? i-1 : -1];
  }

  function powered({root, n, grid}) {
    const lit = new Set([root]);
    for (const i of lit) {
      adjacent(i,n).forEach((j,d) => {
        if (j >= 0 && (grid[i] & direction[d]) && (grid[j] & opposite[d])) lit.add(j);
      });
    }
    return lit;
  }

  function random(seed) {
    let state = seed;
    return max => {
      state = (Math.imul(1664525,state) + 1013904223) >>> 0;
      return Math.floor(state * max / 4294967296);
    };
  }

  function create(n, seed) {
    if (!sizes.includes(n) || !validSeed(seed)) throw new RangeError("Invalid board");
    const pick = random(seed);
    const root = Math.floor(n/2) * (n+1);
    const solution = Array(n*n).fill(0), order = [root], edges = [];
    function add(i) {
      adjacent(i,n).forEach((j,d) => {
        if (j >= 0 && !solution[j] && j !== root) edges.push([i,j,d]);
      });
    }
    add(root);
    // Root always has at least two exits so the first turn is easy to spot.
    while (order.length < n*n) {
      const target = order.length === 2 ? edges.filter(e => e[0] === root) : edges;
      const edge = target[pick(target.length)];
      edges.splice(edges.indexOf(edge),1);
      const [i,j,d] = edge;
      if (solution[j]) continue;
      solution[i] |= direction[d];
      solution[j] = opposite[d];
      order.push(j);
      add(j);
    }

    const grid = solution.slice();
    const board = {n, seed, root, grid, solution, order, moves:0, hints:0, past:[]};
    for (let k = 0; k < 20; k++) {
      for (let i = 0; i < grid.length; i++) {
        if (i === root) continue;
        grid[i] = solution[i];
        for (let r = pick(4); r > 0; r--) grid[i] = rotate(grid[i]);
      }
      const initial = powered(board).size;
      if (initial > 1 && initial <= Math.ceil(grid.length/3) &&
          grid.filter((x,i) => x !== solution[i]).length >= grid.length/2) break;
    }
    if (powered(board).size === grid.length) {
      const leaf = order.at(-1);
      grid[leaf] = rotate(grid[leaf]);
    }
    return board;
  }

  function turns(a,b) {
    for (let r=0; r<4; r++, a=rotate(a)) if (a === b) return r;
    return -1;
  }
  function movable(b,i) {
    return Number.isInteger(i) && i >= 0 && i < b.grid.length && i !== b.root && b.grid[i] !== 15;
  }
  function change(b,i,target,hint) {
    if (!movable(b,i) || b.grid[i] === target || solved(b)) return false;
    b.past.push([i,b.grid[i]]);
    if (b.past.length > 100) b.past.shift();
    b.grid[i] = target;
    b.moves++;
    if (hint) b.hints++;
    return true;
  }
  function turn(b,i) { return change(b,i,rotate(b.grid[i]),false); }
  function hint(b) {
    // Parent-before-child order connects the corrected tile to the source.
    const i = b.order.find(p => b.grid[p] !== b.solution[p]);
    return i !== undefined && change(b,i,b.solution[i],true) ? i : -1;
  }
  function undo(b) {
    if (!b.past.length || solved(b)) return -1;
    const [i,mask] = b.past.pop();
    b.grid[i] = mask;
    b.moves--;
    // A hint remains counted even when the move itself is undone.
    return i;
  }
  function solved(board) { return powered(board).size === board.grid.length; }

  function snapshot({n,seed,grid,moves,hints,past}) {
    return {n,seed,grid:grid.slice(),moves,hints,past:past.map(step=>step.slice())};
  }
  function restore(data,n,seed) {
    if (!data || data.n !== n || !validSeed(data.seed) || (seed !== undefined && seed !== data.seed) ||
        !sizes.includes(n) || !Array.isArray(data.grid) || data.grid.length !== n*n ||
        !count(data.moves) || !count(data.hints) || !Array.isArray(data.past) ||
        data.past.length > Math.min(data.moves,100)) return null;
    const board = create(n,data.seed);
    function legal(mask,i) {
      return Number.isInteger(mask) && mask >= 1 && mask <= 15 &&
        (mask === board.solution[i] || (i !== board.root && turns(board.solution[i],mask) > 0));
    }
    if (!data.grid.every(legal) || !data.past.every(step => Array.isArray(step) && step.length === 2 &&
        movable(board,step[0]) && legal(step[1],step[0]))) return null;
    return Object.assign(board,snapshot(data));
  }

  return Object.freeze({create,powered,turn,hint,undo,movable,solved,snapshot,restore,
    adjacent,turns,sizes:Object.freeze(sizes),dailySize});
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Beacons;
