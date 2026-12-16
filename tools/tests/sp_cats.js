// Cats as Java's Cat: fish fed to a stray tames it though the player is hungry (a creature aimed at comes before eating),
// fish draws a stray to a player holding still and a step scares it off, strays flee a player with no fish and hunt
// rabbits; a tame cat takes no fall damage, is healed by fish, wears a collar a dye recolours, goes to sit on a nearby
// chest, which then won't open. A villager's offers name what they are (and an enchanted book's enchantment) on hover
module.exports = async ({ ok, srv, b, lib }) => {
  const p = await lib.page(b, srv); await lib.newWorld(p, 'survival');
  const r = await p.evaluate(async () => { const o = {}, X = Math.floor(PL.x), Y = 150, Z = Math.floor(PL.z);
    for (let a = -24; a <= 24; a++) for (let c = -24; c <= 24; c++) { for (let k = 1; k <= 3; k++) setBlock(X + a, Y - k, Z + c, BID.stone); for (let k = 0; k < 16; k++) setBlock(X + a, Y + k, Z + c, 0); }
    const clear = () => { for (const e of [...ENT]) if (e !== PL && e.kind === 'mob') removeEnt(e); };
    clear(); PL.x = X + .5; PL.y = Y; PL.z = Z + .5; PL.mode = 'survival'; UI.paused = false;
    const run = async n => { for (let i = 0; i < n; i++) { UI.paused = false; gameTick(); if (i % 5 === 0) await new Promise(r => setTimeout(r, 1)); } };
    const hold = () => { PL.x = X + .5; PL.y = Y; PL.z = Z + .5; PL.vx = PL.vz = 0; };
    // taming while hungry
    PL.food = 8; let c = spawnMob('cat', X + 2.5, Y, Z + .5); await run(3); INV.slots[INV.sel] = { id: IID.cod, n: 40 };
    o.tame = { tries: 0, ate: false }; for (let i = 0; i < 40 && c.owner !== 'player'; i++) { c.x = X + 2.5; c.z = Z + .5; c.y = Y; hold(); TARGET = { type: 'ent', e: c, t: 2 }; USE.kind = null; onUsePress(); if (USE.kind === 'eat') o.tame.ate = true; USE.kind = null; o.tame.tries++; await run(2); }
    o.tame.owner = c.owner; o.tame.food = PL.food; o.tame.left = INV.slots[INV.sel] && INV.slots[INV.sel].n; o.tame.collar = c.collar; TARGET = null;
    // healed by fish, a dye recolours the collar
    c.sitting = 1; c.hp = 5; TARGET = { type: 'ent', e: c, t: 2 }; useItem(true); o.heal = c.hp;
    INV.slots[INV.sel] = { id: IID.blue_dye, n: 1 }; useItem(true); o.dye = [c.collar, INV.slots[INV.sel]]; TARGET = null;
    o.save = MOBDEF.cat.save(c);
    // no fall damage
    c.sitting = 1; c.x = X + 4.5; c.z = Z + 4.5; c.y = Y + 12; c.vy = 0; const hp0 = c.hp; await run(60); o.fall = [hp0, c.hp, c.onGround];
    // a chest nearby: it goes to sit there, and the chest stays shut
    c.sitting = 0; c.x = X + 2.5; c.z = Z + .5; c.y = Y; setBlock(X + 3, Y, Z + 4, BID.chest); c.perchCd = 1; hold();
    for (let i = 0; i < 400 && !c.perchSit; i++) { hold(); await run(1); }
    o.perch = { at: c.perch, sit: !!c.perchSit, y: +c.y.toFixed(2) }; UI.openScreen(null);
    interactBlock({ x: X + 3, y: Y, z: Z + 4, id: BID.chest, m: getMeta(X + 3, Y, Z + 4) }, false); o.perch.opened = UI.screen === 'chest'; UI.openScreen(null);
    c.sitting = 1; c.perch = null; c.perchSit = 0; c.x = X + 10; c.z = Z + 10; await run(5);
    interactBlock({ x: X + 3, y: Y, z: Z + 4, id: BID.chest, m: getMeta(X + 3, Y, Z + 4) }, false); o.perch.openedAfter = UI.screen === 'chest'; UI.openScreen(null);
    // the owner asleep: the pet lies on the bed beside them, and only a cat that lay there brings a gift
    c.sitting = 0; c.x = X - 5.5; c.z = Z + .5; c.y = Y; setBlock(X + 3, Y, Z + 4, 0); hold(); W.time = 18000; c.follow = 0;
    setBlock(X, Y, Z - 2, BID.red_bed, 0, { noUpdate: true }); setBlock(X, Y, Z - 3, BID.red_bed, 0 | 4); const bp = bedParts(X, Y, Z - 3);
    trySleep(X, Y, Z - 3); o.bed = { sleeping: !!PL.sleeping, head: bp.head, foot: bp.foot };
    let lay = 0 ; for (let i = 0; i < 95 && PL.sleeping; i++) { await run(1); if (c.lying) { if (!lay) { o.bed.at = [Math.floor(c.x), +(c.y - Y).toFixed(2), Math.floor(c.z)]; c.mesh.rotation.z = 0; MOBDEF.cat.anim(c, c.mesh.userData.parts || {}); o.bed.rot = +c.mesh.rotation.z.toFixed(2); } lay++; } }
    o.bed.lay = lay;
    const items0 = ENT.filter(e => e.kind === 'item').length; let gifts = 0;
    for (let k = 0; k < 20; k++) { c.lying = PL.bedAt || [X, Y, Z - 3]; const n0 = ENT.filter(e => e.kind === 'item').length; catGifts(); if (ENT.filter(e => e.kind === 'item').length > n0) gifts++; }
    o.bed.gifts = gifts; c.lying = null; let none = 0; { const n0 = ENT.filter(e => e.kind === 'item').length; for (let k = 0; k < 10; k++) catGifts(); none = ENT.filter(e => e.kind === 'item').length - n0; } o.bed.giftsAwake = none;
    wakeUp(); showMenu(null); UI.paused = false; await run(3); o.bed.up = !c.lying;
    removeEnt(c);
    // tempting: a stray comes to a player standing still with fish, flees one without
    const s = spawnMob('cat', X + 7.5, Y, Z + .5); INV.slots[INV.sel] = { id: IID.cod, n: 5 }; hold(); await run(2); const d0 = Math.hypot(s.x - PL.x, s.z - PL.z);
    for (let i = 0; i < 200; i++) { hold(); await run(1); } o.tempt = [+d0.toFixed(1), +Math.hypot(s.x - PL.x, s.z - PL.z).toFixed(1)];
    for (let i = 0; i < 6; i++) { PL.x += 0.3; await run(1); } o.scared = s.calm > 0;
    INV.slots[INV.sel] = null; s.calm = 0; s.x = X + 4.5; s.z = Z + .5; hold(); await run(2); const d1 = Math.hypot(s.x - PL.x, s.z - PL.z);
    for (let i = 0; i < 80; i++) { hold(); await run(1); } o.flee = [+d1.toFixed(1), +Math.hypot(s.x - PL.x, s.z - PL.z).toFixed(1)];
    // hunting: a rabbit near a stray (the player out of the way, in creative)
    PL.mode = 'creative'; const rx = s.x + 3, rz = s.z, rb = spawnMob('rabbit', rx, Y, rz); s.prey = rb; rb.def0 = 1; const rh = rb.hp;
    for (let i = 0; i < 200 && !rb.dead && !rb.deathT && rb.hp >= rh; i++) { rb.x = rx; rb.z = rz; rb.vx = rb.vz = 0; await run(1); } o.hunt = [rh, rb.hp, !!(rb.dead || rb.deathT)];
    PL.mode = 'survival';
    // a villager's offers named on hover
    clear(); const v = spawnMob('villager', X + 2.5, Y, Z + .5, { prof: 'librarian' }); v.prof = 'librarian'; v.trades = [{ a: IID.emerald, an: 10, b: IID.enchanted_book, bn: 1, e: { sharpness: 3 }, uses: 0, max: 12, xp: 1, mult: 0.05, demand: 0 }]; v.tv = 2; v.vlvl = 1;
    UI.openScreen('trade', { e: v }); await new Promise(r => setTimeout(r, 50));
    const tip = sp => { const el = document.querySelector(`#screen [data-tt="0:${sp}"]`); if (!el) return null; const bb = el.getBoundingClientRect(); screenMouse({ clientX: bb.x + bb.width / 2, clientY: bb.y + bb.height / 2 }); const t = document.getElementById('tooltip'); return t.hidden ? '' : t.textContent; };
    o.tips = { pay: tip('a'), get: tip('b') }; UI.openScreen(null);
    return o; });
  console.log(JSON.stringify(r));
  ok(r.tame.owner === 'player' && !r.tame.ate && r.tame.food === 8, 'a hungry player feeds the fish to the cat and tames it, not eating it', r.tame);
  ok(r.tame.collar === 14, 'a new pet wears a red collar', r.tame.collar);
  ok(r.heal === 7, 'fish heals a hurt pet by 2', r.heal);
  ok(r.dye[0] === 11 && !r.dye[1], 'a blue dye makes the collar blue and is used up', r.dye);
  ok(r.save.collar === 11, 'the collar colour is saved', r.save);
  ok(r.fall[0] === r.fall[1] && r.fall[2], 'no fall damage', r.fall);
  ok(r.perch.sit && r.perch.at && r.perch.at[2] === r.perch.at[2] && r.perch.y > 150.5, 'a pet goes to sit on a nearby chest', r.perch);
  ok(!r.perch.opened && r.perch.openedAfter, 'the chest won\'t open with a cat on it, and does once it is off', r.perch);
  ok(r.bed.sleeping && r.bed.lay > 0 && r.bed.at[0] === r.bed.foot[0] && r.bed.at[2] === r.bed.foot[2] && r.bed.at[1] > 0.5, 'with the owner asleep the pet lies down on the bed beside them', r.bed);
  ok(r.bed.rot > 1.4, 'lying on its side', r.bed.rot);
  ok(r.bed.gifts >= 8 && r.bed.gifts <= 19 && r.bed.giftsAwake === 0, 'a morning gift (70%) only from a cat that lay on the bed', r.bed);
  ok(r.bed.up, 'the owner up, it gets up', r.bed.up);
  ok(r.tempt[1] < r.tempt[0] && r.tempt[1] < 4, 'fish held still draws a stray close', r.tempt);
  ok(r.scared, 'a step scares it off', r.scared);
  ok(r.flee[1] > r.flee[0] + 2, 'without fish a stray keeps away', r.flee);
  ok(r.hunt[1] < r.hunt[0] || r.hunt[2], 'a stray hunts rabbits', r.hunt);
  ok(r.tips.pay && r.tips.pay.includes('에메랄드') && r.tips.get && r.tips.get.includes('날카로움'), 'trade offers show their names (and the book\'s enchantment) on hover', r.tips);
  ok(!p.errs.length, 'no page errors', p.errs);
};
