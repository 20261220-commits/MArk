// A book goes into the enchanting table (Java's EnchantmentMenu takes anything, one at a time) and gets offers; a held
// item renamed on the anvil shows its name; the dragon egg can't be mined: hitting or using it sends it to an empty spot
// nearby (Java's DragonEggBlock.teleport), it falls like sand and breaks into an item on a torch; a dragon head is
// Java's dragon head model, not a box
module.exports = async ({ ok, srv, b, lib }) => {
  const p = await lib.page(b, srv); await lib.newWorld(p, 'survival');
  const r = await p.evaluate(async () => { const o = {}, X = Math.floor(PL.x), Y = 150, Z = Math.floor(PL.z);
    for (let a = -20; a <= 20; a++) for (let c = -20; c <= 20; c++) { for (let k = 1; k <= 9; k++) setBlock(X + a, Y - k, Z + c, BID.stone); for (let k = 0; k < 10; k++) setBlock(X + a, Y + k, Z + c, 0); }
    for (const e of [...ENT]) if (e !== PL && e.kind === 'mob') removeEnt(e); PL.x = X + .5; PL.y = Y; PL.z = Z + .5; PL.mode = 'survival'; UI.paused = false;
    const run = async n => { for (let i = 0; i < n; i++) { UI.paused = false; gameTick(); if (i % 5 === 0) await new Promise(r => setTimeout(r, 1)); } };
    // the enchanting table: a book from the cursor into its slot
    setBlock(X + 3, Y, Z, BID.enchanting_table); PL.level = 30; UI.openScreen('enchant', { x: X + 3, y: Y, z: Z });
    INV.cursor = { id: IID.book, n: 3 }; const si = GUI.slots.findIndex(s => s.group === 'ein'); clickSlot(si, 0, false);
    o.book = [GUI.ctx.items[0] && GUI.ctx.items[0].id === IID.book && GUI.ctx.items[0].n, INV.cursor && INV.cursor.n];
    GUI.ctx.items[1] = { id: IID.lapis_lazuli, n: 3 }; o.offers = enchantOptions().list.filter(x => x.cost).length;
    GUI.ctx.items = [null, null]; INV.cursor = null; UI.openScreen(null); showMenu(null);
    // a renamed sword in the hand
    INV.slots[INV.sel] = { id: IID.iron_sword, n: 1, name: '용 사냥꾼' }; await run(2); o.held = [document.getElementById('heldName').textContent, document.getElementById('heldName').style.fontStyle];
    INV.slots[INV.sel] = null;
    // the egg: hit, then used
    const ex = X, ey = Y, ez = Z + 1; setBlock(ex, ey, ez, BID.dragon_egg); const find = () => { for (let a = -16; a <= 16; a++) for (let c = -16; c <= 16; c++) for (let k = -8; k <= 9; k++) if (getBlock(ex + a, ey + k, ez + c) === BID.dragon_egg) return [a, k, c]; return null; };
    TARGET = { type: 'block', x: ex, y: ey, z: ez, id: BID.dragon_egg, m: 0 }; MINE.cd = 0; IN.attack = true; const rc = window.raycast; window.raycast = () => TARGET; interactTick(); window.raycast = rc; IN.attack = false;
    const items0 = ENT.filter(e => e.kind === 'item').length; o.hit = { gone: getBlock(ex, ey, ez) !== BID.dragon_egg }; await run(80); o.hit.at = find();
    const at = o.hit.at; if (at) { setBlock(ex + at[0], ey + at[1], ez + at[2], 0); setBlock(ex, ey, ez, BID.dragon_egg); const x1 = ex, y1 = ey, z1 = ez; interactBlock({ x: x1, y: y1, z: z1, id: BID.dragon_egg, m: 0 }, false); o.used = getBlock(x1, y1, z1) !== BID.dragon_egg; }
    await run(80); const f = find(); o.landed = !!f && getBlock(ex + f[0], ey + f[1] - 1, ez + f[2]) !== 0; o.items = ENT.filter(e => e.kind === 'item').length - items0;
    // falling onto a torch: an item
    for (let a = -16; a <= 16; a++) for (let c = -16; c <= 16; c++) for (let k = -8; k <= 9; k++) if (getBlock(ex + a, ey + k, ez + c) === BID.dragon_egg) setBlock(ex + a, ey + k, ez + c, 0);
    setBlock(X + 6, Y, Z + 6, BID.torch, 0); setBlock(X + 6, Y + 4, Z + 6, BID.dragon_egg); await run(60);
    o.torch = { egg: !!ENT.find(e => e.kind === 'item' && !e.dead && e.stack && e.stack.id === itemOfBlock(BID.dragon_egg, 0)), torch: getBlock(X + 6, Y, Z + 6) === BID.torch };
    // a dragon head
    setBlock(X - 4, Y, Z + 4, BID.mob_head, (3 << 2) | 2); for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 300)); if (typeof enchTableRender === 'function') enchTableRender(0); }
    o.head = DHM.has((X - 4) + ',' + Y + ',' + (Z + 4));
    // the items: a dragon head as its model, end and lightning rods as their standing 3D models (tip up)
    o.models = { head: !!R.itemMesh(IID.dragon_head).userData.dragonHead };
    for (const k of ['end_rod', 'lightning_rod']) { const g = R.blockGeometry(IID[k]), P = g.attributes.position.array; let top = 0, bot = 0, ymin = 1, ymax = -1;
      for (let i = 0; i < P.length; i += 3) { ymin = Math.min(ymin, P[i + 1]); ymax = Math.max(ymax, P[i + 1]); }
      for (let i = 0; i < P.length; i += 3) { const w = Math.abs(P[i]); if (P[i + 1] > ymax - 0.01) top = Math.max(top, w); if (P[i + 1] < ymin + 0.01) bot = Math.max(bot, w); }
      o.models[k] = { flat: !!ITEMS[IID[k]].sprite, tall: +(ymax - ymin).toFixed(2), topWide: top > bot }; }
    return o; });
  console.log(JSON.stringify(r));
  ok(r.book[0] === 1 && r.book[1] === 2 && r.offers > 0, 'a book goes into the enchanting table, one at a time, and gets offers', r);
  ok(r.held[0] === '용 사냥꾼' && r.held[1] === 'italic', 'a renamed item in the hand shows its name', r.held);
  ok(r.hit.gone && r.hit.at && r.used, 'the dragon egg jumps away when hit or used instead of being mined', r);
  ok(r.landed && r.items === 0, 'it lands on the ground (falling like sand), no item dropped', r);
  ok(r.torch.egg, 'falling onto a torch, it breaks into an item', r.torch);
  ok(r.head, 'a dragon head is drawn as the dragon head model', r.head);
  ok(r.models.head, 'the dragon head item is the dragon head model (icon and hand)', r.models);
  ok(!r.models.end_rod.flat && r.models.end_rod.tall > 0.9 && !r.models.end_rod.topWide, 'an end rod item is its standing model, the base at the bottom', r.models.end_rod);
  ok(!r.models.lightning_rod.flat && r.models.lightning_rod.tall > 0.9 && r.models.lightning_rod.topWide, 'a lightning rod item is its standing model, the head at the top', r.models.lightning_rod);
  ok(!p.errs.length, 'no page errors', p.errs);
};
