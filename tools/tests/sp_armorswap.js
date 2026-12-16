// Armour right-clicked from the hand: put on when the slot is empty, swapped with what's worn (the old piece to the hand)
// as Java's Equipable.swapWithEquipmentSlot; not off a curse of binding, not for the very same item; a carved pumpkin
// is worn when aimed at nothing
module.exports = async ({ ok, srv, b, lib }) => {
  const p = await lib.page(b, srv); await lib.newWorld(p, 'survival');
  const r = await p.evaluate(() => { const o = {}, use = () => { TARGET = null; const rc = window.raycast; window.raycast = () => null; try { useItem(true); } finally { window.raycast = rc; } };
    PL.mode = 'survival'; INV.armor.fill(null); INV.sel = 0;
    INV.slots[0] = { id: IID.iron_chestplate, n: 1 }; use(); o.put = [INV.armor[1] && ITEMS[INV.armor[1].id].key, INV.slots[0]];
    INV.slots[0] = { id: IID.diamond_chestplate, n: 1 }; use(); o.swap = [INV.armor[1] && ITEMS[INV.armor[1].id].key, INV.slots[0] && ITEMS[INV.slots[0].id].key];
    INV.armor[0] = { id: IID.iron_helmet, n: 1, e: { binding_curse: 1 } }; INV.slots[0] = { id: IID.diamond_helmet, n: 1 }; use(); o.bound = [ITEMS[INV.armor[0].id].key, INV.slots[0] && ITEMS[INV.slots[0].id].key];
    INV.armor[3] = { id: IID.iron_boots, n: 1 }; INV.slots[0] = { id: IID.iron_boots, n: 1 }; use(); o.same = !!INV.slots[0];
    INV.armor[0] = null; INV.slots[0] = { id: IID.carved_pumpkin, n: 2 }; use(); o.pumpkin = [INV.armor[0] && ITEMS[INV.armor[0].id].key, INV.slots[0] && INV.slots[0].n];
    return o; });
  console.log(JSON.stringify(r));
  ok(r.put[0] === 'iron_chestplate' && !r.put[1], 'armour right-clicked goes on', r.put);
  ok(r.swap[0] === 'diamond_chestplate' && r.swap[1] === 'iron_chestplate', 'right-clicked over a worn piece, the two swap', r.swap);
  ok(r.bound[0] === 'iron_helmet' && r.bound[1] === 'diamond_helmet', 'not off a curse of binding', r.bound);
  ok(r.same, 'not for the very same item', r.same);
  ok(r.pumpkin[0] === 'carved_pumpkin' && r.pumpkin[1] === 1, 'a carved pumpkin is worn the same way', r.pumpkin);
  ok(!p.errs.length, 'no page errors', p.errs);
};
