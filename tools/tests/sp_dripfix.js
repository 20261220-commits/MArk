// Dripstone caves as Java's features (fewer, shorter spikes; cones by Java's curve) and end cities standing on the
// lowest of their ground, as Java's: a saved chunk takes them too (fix 3), with what a player changed kept
module.exports = async ({ ok, srv, b, lib }) => {
  const p = await lib.page(b, srv); await lib.newWorld(p, 'creative');
  const r = await p.evaluate(() => { const o = {}, seed = W.seed, I = (x, y, z) => ((y + 64) << 8) | (z << 4) | x;
    const fix = (dim, cx, cz, L, fx, edit) => { S.setLegacy(L); const O = S.genChunk(seed, cx, cz, dim, true); S.setLegacy(null); const N = S.genChunk(seed, cx, cz, dim, true);
      const B = O.blocks.slice(), M = O.meta.slice(); edit(B, M); const R = S.fixSaved({ seed, cx, cz, dim, exp: true, fx, blocks: B.slice(), meta: M.slice() });
      let diffON = 0, wrong = 0; for (let i = 0; i < B.length; i++) { if (O.blocks[i] !== N.blocks[i]) diffON++; if (B[i] === O.blocks[i] && M[i] === O.meta[i] && R.blocks[i] !== N.blocks[i]) wrong++; } return { R, B, diffON, wrong }; };
    // the Overworld: a chunk of dripstone cave saved with the old rules and a block a player put in it
    let pd0 = 0, pd1 = 0; for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) { S.setLegacy({ drip: 1 }); const O = S.genChunk(seed, 20 + a, c, 0, true); S.setLegacy(null); const N = S.genChunk(seed, 20 + a, c, 0, true); for (let i = 0; i < O.blocks.length; i++) { if (O.blocks[i] === 86) pd0++; if (N.blocks[i] === 86) pd1++; } }
    o.spikes = [pd0, pd1];
    const e = I(5, 100, 5), f0 = fix(0, 21, 1, { drip: 1 }, 2, B => { B[e] = BID.glass; });
    o.ow = { diff: f0.diffON, changed: f0.R.changed, wrong: f0.wrong, kept: f0.R.blocks[e] === BID.glass };
    // the End: a city's chunk saved before
    const nA = S.makeNoise(seed + 201), nB = S.makeNoise(seed + 202); let city = null, ca = 0; for (let a = 4; a <= 8 && !city; a++) { city = S.endCityAt(seed, a, 0, nA, nB); ca = a; }
    S.setLegacy({ ecy: 1 }); const oldY = S.endCityAt(seed, ca, 0, nA, nB).y; S.setLegacy(null);
    const f1 = fix(1, city.x >> 4, city.z >> 4, { ecy: 1 }, 2, () => {});
    o.end = { y: [oldY, city.y], diff: f1.diffON, changed: f1.R.changed, wrong: f1.wrong };
    return o; });
  console.log(JSON.stringify(r));
  ok(r.spikes[1] < r.spikes[0] / 3, 'dripstone caves: far fewer pointed dripstones, as Java places them', r.spikes);
  ok(r.ow.diff > 0 && r.ow.changed > 0 && r.ow.wrong === 0 && r.ow.kept, 'a saved Overworld chunk takes the new dripstone caves, keeping what a player put there', r.ow);
  ok(r.end.y[1] <= r.end.y[0] - 1 && r.end.wrong === 0 && r.end.changed > 0, 'an end city stands into the lowest of its ground, and a saved End chunk takes it', r.end);
  ok(!p.errs.length, 'no page errors', p.errs);
};
