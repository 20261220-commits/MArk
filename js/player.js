// Player: movement physics (Java Edition constants, 20 TPS), survival stats, mining, combat, item use.
const PL = {
  x: 0.5, y: 80, z: 0.5, px: 0.5, py: 80, pz: 0.5, vx: 0, vy: 0, vz: 0, w: 0.3, h: 1.8, yaw: 0, pitch: 0, onGround: false,
  mode: 'survival', hardcore: false, difficulty: 2, flying: false, sprinting: false, sneaking: false, eye: 1.62, eyeH: 1.62,
  health: 20, food: 20, sat: 5, exh: 0, air: 300, level: 0, xpP: 0, xpTotal: 0, fallDist: 0, fire: 0, hurtT: 0, inv: 0, dead: false,
  foodTimer: 0, spawn: null, regen: 0, sleeping: 0, absorb: 0, attackT: 100, lastHurtBy: null, cam: 0, bob: 0, bobPrev: 0, walkDist: 0, stepDist: 0,
};
PL.held = () => INV.slots[INV.sel];
const IN = { f: 0, s: 0, jump: false, sneak: false, sprintKey: false, attack: false, use: false, lastSpace: 0, lastW: 0, wTap: false };
const MINE = { x: 0, y: 0, z: 0, id: -1, prog: 0, cd: 0, ticks: 0 };
const USE = { t: 0, kind: null, placeCd: 0 };
const creative = () => PL.mode === 'creative';
const spectator = () => PL.mode === 'spectator';

// a box authored pointing up, turned to point along DIR6 index f
function rot6Box(b, f) {
  const [x0, y0, z0, x1, y1, z1] = b, P = (x, y, z) => f === 1 ? [x, y, z] : f === 0 ? [x, 16 - y, z] : f === 2 ? [x, z, 16 - y] : f === 3 ? [x, z, y] : f === 4 ? [16 - y, x, z] : [y, x, z];
  const a = P(x0, y0, z0), c = P(x1, y1, z1); return [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.max(a[2], c[2])];
}
function selShape(id, m) {
  const rt = RTYPE[id];
  if (id === BID.banner) return [[4, 0, 4, 12, 16, 12]];
  if (id === BID.wall_banner) { const f = (m >> 4) & 3; return [[[0, 0, 14, 16, 16, 16], [0, 0, 0, 2, 16, 16], [0, 0, 0, 16, 16, 2], [14, 0, 0, 16, 16, 16]][f]]; }
  if (rt === RT.CROSS) { if (id === BID.sugar_cane) return [[2, 0, 2, 14, 16, 14]]; if (id === BID.cobweb) return null; if (S.BUD[id]) { const h = [3, 4, 5, 7][S.BUD[id] - 1]; return [rot6Box([3, 0, 3, 13, h, 13], m ? m - 1 : 1)]; } if (id === BID.pointed_dripstone) return [[5, 0, 5, 11, 16, 11]]; return [[3, 0, 3, 13, 13, 13]]; }
  if (rt === RT.TORCH) { if (m >= 1 && m <= 4) { const d = DIRS[m - 1]; const ox = d[0] * 5, oz = d[2] * 5; return [[5.5 + ox, 3, 5.5 + oz, 10.5 + ox, 13, 10.5 + oz]]; } return [[6, 0, 6, 10, 10, 10]]; }
  if (rt === RT.CROP) return [[0, 0, 0, 16, 2 + (m & 7) * 2, 16]];
  if (rt === RT.BOX) return S.shapes(id, m);
  if (rt === RT.WIRE) { const sh = S.isRail(id) ? S.railShape(id, m) : 0; return [[0, 0, 0, 16, sh >= 2 && sh <= 5 ? 8 : S.isRail(id) ? 2 : 1, 16]]; }
  return null;
}
// ray vs axis-aligned box: returns [t, face] or null
function rayBox(ox, oy, oz, dx, dy, dz, b) {
  let tmin = -Infinity, tmax = Infinity, face = -1;
  const o = [ox, oy, oz], d = [dx, dy, dz], lo = [b[0], b[1], b[2]], hi = [b[3], b[4], b[5]];
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) return null; continue; }
    let t1 = (lo[a] - o[a]) / d[a], t2 = (hi[a] - o[a]) / d[a], f1 = a * 2 + 1, f2 = a * 2;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; const f = f1; f1 = f2; f2 = f; }
    if (t1 > tmin) { tmin = t1; face = f1; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (tmax < 0) return null;
  return [Math.max(0, tmin), face];
}
const FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; // face idx from rayBox: a*2+1 = min side (negative normal)
// where a torch goes (Java's StandingAndWallBlockItem): first against the face clicked (unless the clicked block is
// being replaced, like grass or snow), then the other ways in the order the player is looking: down onto the floor,
// or against a wall; up is never a way. -> 0 standing, 1-4 on a wall (toward it: north, east, south, west), -1 nowhere
const TORCH_WALLS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function torchPlace(t, x, y, z, replaced) {
  const l = lookDir(), dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].sort((a, b) => (b[0] * l[0] + b[1] * l[1] + b[2] * l[2]) - (a[0] * l[0] + a[1] * l[1] + a[2] * l[2]));
  if (!replaced) dirs.unshift([-t.nx, -t.ny, -t.nz]);
  for (const [dx, dy, dz] of dirs) {
    if (dy === 1) continue;
    if (dy === -1) { if (supportedBy(getBlock(x, y - 1, z))) return 0; continue; }
    if (torchWallOK(getBlock(x + dx, y, z + dz))) return TORCH_WALLS.findIndex(([a, c]) => a === dx && c === dz) + 1;
  }
  return -1;
}
function lookDir() { const cp = Math.cos(PL.pitch); return [-Math.sin(PL.yaw) * cp, Math.sin(PL.pitch), -Math.cos(PL.yaw) * cp]; }
function raycast(reach, fluids) {
  const [dx, dy, dz] = lookDir();
  const ox = PL.x, oy = PL.y + PL.eyeH, oz = PL.z;
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
  const tdx = Math.abs(1 / dx), tdy = Math.abs(1 / dy), tdz = Math.abs(1 / dz);
  let tx = dx ? (sx > 0 ? x + 1 - ox : ox - x) * tdx : Infinity, ty = dy ? (sy > 0 ? y + 1 - oy : oy - y) * tdy : Infinity, tz = dz ? (sz > 0 ? z + 1 - oz : oz - z) * tdz : Infinity;
  let best = null;
  for (let i = 0; i < 64; i++) {
    const id = getBlock(x, y, z);
    if (id && (!FLUID[id] || (fluids && (fluids === 'any' || getMeta(x, y, z) === 0)))) { // 'any': flowing water too (boats)
      const m = getMeta(x, y, z), boxes = FLUID[id] ? [[0, 0, 0, 16, 14, 16]] : (selShape(id, m) || [[0, 0, 0, 16, 16, 16]]);
      for (const b of boxes) {
        const h = rayBox(ox, oy, oz, dx, dy, dz, [x + b[0] / 16, y + b[1] / 16, z + b[2] / 16, x + b[3] / 16, y + b[4] / 16, z + b[5] / 16]);
        if (h && h[0] <= reach && (!best || h[0] < best.t)) { const n = FACE_N[h[1]]; const hn = [h[1] % 2 ? -Math.abs(n[0]) : Math.abs(n[0]), h[1] % 2 ? -Math.abs(n[1]) : Math.abs(n[1]), h[1] % 2 ? -Math.abs(n[2]) : Math.abs(n[2])]; best = { type: 'block', x, y, z, id, m, nx: hn[0], ny: hn[1], nz: hn[2], t: h[0], hy: oy + dy * h[0] - y }; }
      }
      if (best) break;
    }
    const tn = Math.min(tx, ty, tz); if (tn > reach) break;
    if (tx <= ty && tx <= tz) { x += sx; tx += tdx; } else if (ty <= tz) { y += sy; ty += tdy; } else { z += sz; tz += tdz; }
  }
  // entities
  for (const e of ENT) {
    if ((e.kind !== 'mob' && !e.hittable) || e.dead || e.deathT || e === PL.riding) continue;
    const lim = creative() ? 6 : 3; // (Java: 3 blocks to hit a mob, 6 in creative)
    if (e.boxes) { for (let i = 0; i < e.boxes.length; i++) { const h = rayBox(ox, oy, oz, dx, dy, dz, e.boxes[i]); const pt = e.boxParts && e.boxParts[i]; if (h && h[0] <= lim && (!best || (h[0] < best.t && !(pt === 'neck' && best.e === e && best.part === 'head')) || (pt === 'head' && best.e === e && best.part === 'neck'))) best = { type: 'ent', e, t: h[0], part: pt }; } continue; } // (the neck's box wraps round the head's: a look that goes through the head is aimed at the head) // (a body of several parts: the ender dragon's)
    const pr = e.pickR || 0, h = rayBox(ox, oy, oz, dx, dy, dz, e.box || [e.x - e.w - .05 - pr, e.y - pr, e.z - e.w - .05 - pr, e.x + e.w + .05 + pr, e.y + e.h + pr, e.z + e.w + .05 + pr]);
    if (h && h[0] <= lim && (!best || h[0] < best.t)) best = { type: 'ent', e, t: h[0] };
  }
  return best;
}

// ---------- damage & stats ----------
function armorPoints() { let p = 0, t = 0; for (const s of INV.armor) if (s) { const a = ITEMS[s.id].armor; p += a.pts; t += a.tough; } return [p, t]; }
const ARMORED = { mob: 1, arrow: 1, explosion: 1, player: 1, fire: 1, lava: 1, cactus: 1, berry: 1, lightning: 1, stalactite: 1, firework: 1, thorns: 1 };
// the highest level of an enchantment on any piece worn (Java's getEnchantmentLevel for an entity: fire and blast protection)
function armorMaxLv(k) { return INV.armor.reduce((a, s) => Math.max(a, enchLv(s, k)), 0); }
// fire protection shortens burning by 15% a level, blast protection pushes back 15% less a level
function plFireDamp(t) { const l = armorMaxLv('fire_protection'); return l ? t - Math.floor(t * l * 0.15) : t; }
function plBlastKb() { return Math.max(0, 1 - armorMaxLv('blast_protection') * 0.15); }
// thorns (Java's ThornsEnchantment.doPostHurt): every piece with it rolls 15% a level; a hit does 1-4 (level - 10 above 10)
// to whoever was behind it (the shooter of an arrow too), and costs a random thorns piece 2 more durability
function plThorns(attacker) {
  if (!attacker || attacker.dead || !(attacker.kind === 'mob' || attacker.kind === 'peer')) return;
  const th = []; for (let i = 0; i < 4; i++) if (enchLv(INV.armor[i], 'thorns')) th.push(i);
  for (const i of th.slice()) { const lv = enchLv(INV.armor[i], 'thorns'); if (!(Math.random() < 0.15 * lv)) continue;
    const dmg = lv > 10 ? lv - 10 : 1 + Math.floor(Math.random() * 4);
    if (attacker.kind === 'mob') hurtMob(attacker, dmg, PL, attacker.x - PL.x, attacker.z - PL.z, 'thorns'); else if (typeof mpThorns === 'function') mpThorns(attacker, dmg);
    const live = th.filter(j => INV.armor[j]); if (live.length) damageItem(INV.armor, live[Math.floor(Math.random() * live.length)], 2); }
}
// caves & cliffs: from the build limit to the bottom of the world, landing alive (in water too)
function fallLanded() { if (PL.fallDist > 0 && PL.fallFrom >= 319 && PL.y < -58.5 && typeof advGrant === 'function') setTimeout(() => { if (PL.health > 0) advGrant('adventure/fall_from_world_height'); }, 0); }
// Java's knockback on the player: half its motion plus the push; up only from the ground; netherite armour resists 10% a piece
// how charged the next attack is (Java's getAttackStrengthScale): 0 just after a swing, 1 when full
function plAttackScale() { const h = PL.held(), t = h && ITEMS[h.id] && ITEMS[h.id].tool, as = t ? t.as : 4; return Math.min(1, (PL.attackT + 0.5) / (20 / as)); }
function plKnock(s, dx, dz) { const l = Math.hypot(dx, dz) || 1, res = INV.armor.reduce((a, q) => a + (q && ITEMS[q.id] && /^netherite_/.test(ITEMS[q.id].key) ? 0.1 : 0), 0); s *= 1 - Math.min(1, res); if (s <= 0) return; PL.vx = PL.vx / 2 + dx / l * s; PL.vz = PL.vz / 2 + dz / l * s; if (PL.onGround) PL.vy = Math.min(0.4, PL.vy / 2 + s); }
function hurtPlayer(dmg, cause, attacker, from) { // from: the projectile or explosion position, for shields
  if (PL.dead || spectator()) return false;
  if (creative() && cause !== 'void' && cause !== 'kill') return false;
  // Java: 60 ticks of safety after respawning; after a hit 20 ticks, in the first half of which only a harder hit lands,
  // by the difference (and without knockback)
  PL.hitPartial = false;
  if (cause !== 'void' && cause !== 'kill') { if (PL.inv > 20) return false; if (PL.inv > 10) { if (dmg <= (PL.lastDmg || 0)) return false; const d0 = dmg; dmg -= PL.lastDmg || 0; PL.lastDmg = d0; PL.hitPartial = true; } else PL.lastDmg = dmg; }
  if (dmg <= 0) return false;
  if (PL.sleeping) wakeUp(); // being hurt wakes you
  if ((cause === 'fall' && !gr('fallDamage')) || (cause === 'drown' && !gr('drowningDamage')) || ((cause === 'fire' || cause === 'lava' || cause === 'burn') && !gr('fireDamage')) || (cause === 'freeze' && !gr('freezeDamage'))) return false;
  if (shieldBlocks(dmg, cause, attacker, from)) return false;
  if (effLv(PL, 'fire_resistance') && (cause === 'fire' || cause === 'lava' || cause === 'burn')) return false;
  const res = effLv(PL, 'resistance'); if (res && cause !== 'void' && cause !== 'kill' && cause !== 'starve') { dmg *= Math.max(0, 1 - 0.2 * res); if (dmg <= 0) return false; }
  // the damage armour takes (Java: every source but those that bypass armour: falling, burning, drowning, starving,
  // magic, wither, suffocation, freezing, the void); each piece wears by a quarter of the damage before armour, at least 1
  if (ARMORED[cause]) {
    for (let i = 0; i < 4; i++) if (INV.armor[i] && ITEMS[INV.armor[i].id].armor && !ITEMS[INV.armor[i].id].elytra) damageItem(INV.armor, i, Math.max(1, Math.floor(dmg / 4))); // armour only: an elytra wears by flying
    const [pts, tough] = armorPoints();
    dmg = dmg * (1 - Math.min(20, Math.max(pts / 5, pts - dmg / (2 + tough / 4))) / 25);
  }
  // protection, and the kinds that guard against one cause (Java: everything but the void, /kill and starving; drowning,
  // magic and falling too; feather falling counts three a level, the others two)
  if (cause !== 'void' && cause !== 'kill' && cause !== 'starve') {
    const sp = cause === 'fire' || cause === 'lava' || cause === 'burn' ? 'fire_protection' : cause === 'explosion' || cause === 'firework' ? 'blast_protection' : cause === 'arrow' ? 'projectile_protection' : cause === 'fall' || cause === 'stalagmite' ? 'feather_falling' : null;
    const epf = INV.armor.reduce((a, s) => a + enchLv(s, 'protection') + (sp ? enchLv(s, sp) * (sp === 'feather_falling' ? 3 : 2) : 0), 0); dmg *= 1 - Math.min(20, epf) * 0.04;
  }
  if (ARMORED[cause]) plThorns(attacker);
  if (PL.absorb > 0) { const a = Math.min(PL.absorb, dmg); PL.absorb -= a; dmg -= a; }
  stat('damage_taken', Math.round(Math.min(dmg, PL.health) * 10));
  PL.health = Math.max(0, PL.health - dmg); if (!PL.hitPartial) { PL.hurtT = 10; PL.inv = 20; } PL.exh += 0.1; PL.lastHurtBy = cause;
  if (attacker) PL.hurtDir = Math.atan2(attacker.z - PL.z, attacker.x - PL.x) - PL.yaw; else PL.hurtDir = 0;
  if (attacker && attacker.kind === 'mob') PL.lastAttacked = attacker;
  if (attacker && (attacker.kind === 'mob' || cause === 'player')) PL.credit = { e: attacker, at: W.tickN, name: cause === 'player' ? (typeof MP !== 'undefined' && MP.lastHitBy) || null : null, item: cause === 'player' ? (typeof MP !== 'undefined' && MP.lastHitWeapon) || null : null }; // who gets the credit for a death soon after (Java's combat tracker)
  if (cause === 'fall') PL.lastFall = PL.fallDist || 0;
  play('hurt');
  if (PL.health <= 0 && cause !== 'void' && cause !== 'kill') { // totem of undying, in either hand
    offUnswap(); const k = PL.held() && PL.held().id === IID.totem_of_undying ? INV.sel : INV.off && INV.off.id === IID.totem_of_undying ? 'off' : -1;
    if (k !== -1) { if (typeof advGrant === 'function') advGrant('adventure/totem_of_undying'); if (k === 'off') INV.off = null; else INV.slots[k] = null; PL.health = 1; clearEffects(PL); addEffect(PL, 'regeneration', 900, 1); addEffect(PL, 'absorption', 100, 1); addEffect(PL, 'fire_resistance', 800, 0); PL.fire = 0; play('levelup'); for (let i = 0; i < 40; i++) R.simpleParticle(PL.x, PL.y + 1, PL.z, [0.4 + Math.random() * 0.4, 0.9, 0.2], { kind: 'happy', size: 0.15, vy: 2 + Math.random() * 2, vx: (Math.random() - .5) * 3, vz: (Math.random() - .5) * 3, grav: 0.4, life: 1.5 }); UI.flash('불사의 토템이 발동했습니다!'); UI.hudDirty = true; return true; }
  }
  if (PL.health <= 0) { PL.lastAttacker = attacker; if (attacker && typeof ADVT !== 'undefined') ADVT.killedBy(attacker); PL.deathMsg = deathMessage(cause, attacker, from); die(cause); }
  UI.hudDirty = true;
  return true;
}
// ---------- death messages, as Java words them (with who did it, their named weapon, and "while fighting" or
// "trying to escape" when something hurt the player in the last 5 seconds) ----------
const josa = (w, a, b) => { w = String(w); const c = w.charCodeAt(w.length - 1), d = /\d$/.test(w) ? '0136780'.includes(w[w.length - 1]) : null; // 이/가, 와/과, 을/를 after the last letter (a number as it is read: 일, 삼, 육...)
  return w + (c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : d != null ? (d ? a : b) : a + '(' + b + ')'); };
const MOB_KO = { creeper: '크리퍼', ender_dragon: '엔더 드래곤', wither: '위더', iron_golem: '철 골렘', snow_golem: '눈 골렘', enderman: '엔더맨', blaze: '블레이즈', ghast: '가스트', drowned: '드라운드', elder_guardian: '엘더 가디언', evoker: '소환사', bee: '벌', cave_spider: '동굴 거미', dolphin: '돌고래', endermite: '엔더마이트', goat: '염소', llama: '라마', fox: '여우', panda: '판다', piglin_brute: '피글린 야수', shulker_bullet: '셜커 탄환', evoker_fangs: '소환사의 송곳니', player: '플레이어' };
function entKo(e) {
  if (!e) return null; if (e.name) return String(e.name); if (e.kind === 'peer' || e.s) return e.name || '플레이어';
  const t = e.type, egg = typeof IID !== 'undefined' && IID[t + '_spawn_egg'] != null && ITEMS[IID[t + '_spawn_egg']]; return egg ? egg.name.replace(/ 생성 알$/, '') : MOB_KO[t] || t || '무언가';
}
function deathMessage(cause, attacker, proj) {
  const me = (typeof accName === 'function' && accName()) || '플레이어', S = josa(me, '이', '가');
  const cr = !attacker && PL.credit && W.tickN - PL.credit.at < 100 ? PL.credit : null, who = attacker ? (cause === 'player' || cause === 'thorns' ? (MP.lastHitBy || '플레이어') : entKo(attacker)) : cr ? (cr.name || entKo(cr.e)) : null;
  const held = attacker && attacker.held && attacker.held.name ? attacker.held.name : cause === 'player' && MP.lastHitWeapon ? MP.lastHitWeapon : null; // only a named weapon is told (as Java)
  const by = (direct, alone, fight) => who ? (fight ? fight(who) : direct(who)) : alone;
  switch (cause) {
    case 'mob': case 'player': return held ? `${S} ${josa(held, '을', '를')} 사용한 ${who}에게 살해당했습니다` : by(w => `${S} ${w}에게 살해당했습니다`, `${S} 살해당했습니다`);
    case 'thorns': return by(w => `${S} ${josa(w, '을', '를')} 해치려다 살해당했습니다`, `${S} 살해당했습니다`);
    case 'arrow': if (proj && proj.trident) return by(w => `${S} ${w}에게 꿰뚫렸습니다`, `${S} 꿰뚫렸습니다`); return held ? `${S} ${josa(held, '을', '를')} 사용한 ${who}에게 저격당했습니다` : by(w => `${S} ${w}에게 저격당했습니다`, `${S} 저격당했습니다`);
    case 'explosion': if (who && attacker && attacker.type === 'ghast') return `${S} ${who}의 화염구에 맞았습니다`; return by(w => `${S} ${w}에 의해 폭파당했습니다`, `${S} 폭파당했습니다`);
    case 'firework': return `${S} 펑 하고 터졌습니다`;
    case 'magic': return by(w => `${S} ${w}의 마법에 의해 죽었습니다`, `${S} 마법으로 죽었습니다`);
    case 'wither': return attacker ? `${S} ${josa(who, "이", "가")} 쏜 해골에 맞았습니다` : by(null, `${S} 말라 죽었습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 말라 죽었습니다`);
    case 'fall': { const high = (PL.lastFall || 0) > 5; return cr ? (high ? `${S} ${w2(who)} 때문에 추락사했습니다` : `${S} ${who}에게서 도망치다 땅에 너무 세게 떨어졌습니다`) : high ? `${S} 높은 곳에서 떨어졌습니다` : `${S} 땅에 너무 세게 떨어졌습니다`; }
    case 'drown': return by(null, `${S} 익사했습니다`, w => `${S} ${w}에게서 도망치다 익사했습니다`);
    case 'lava': return by(null, `${S} 용암에서 수영하려 했습니다`, w => `${S} ${w}에게서 도망치려고 용암에서 수영하려 했습니다`);
    case 'fire': return attacker ? `${S} ${who}의 화염구에 맞았습니다` : by(null, `${S} 불길에 휩싸였습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 불 속으로 걸어 들어갔습니다`);
    case 'burn': return by(null, `${S} 불에 타 죽었습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 바삭하게 구워졌습니다`);
    case 'cactus': return by(null, `${S} 찔려 죽었습니다`, w => `${S} ${w}에게서 도망치다 선인장에 찔렸습니다`);
    case 'berry': return by(null, `${S} 달콤한 열매 덤불에 찔려 죽었습니다`, w => `${S} ${w}에게서 도망치다 달콤한 열매 덤불에 찔려 죽었습니다`);
    case 'suffocate': return by(null, `${S} 벽 속에서 질식했습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 벽 속에서 질식했습니다`);
    case 'starve': return by(null, `${S} 굶어 죽었습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 굶어 죽었습니다`);
    case 'void': return by(null, `${S} 세계 밖으로 떨어졌습니다`, w => `${S} ${josa(w, '와', '과')} 같은 세계에 있고 싶지 않았습니다`);
    case 'freeze': return by(null, `${S} 얼어 죽었습니다`, w => `${S} ${w}에 의해 얼어 죽었습니다`);
    case 'lightning': return by(null, `${S} 벼락에 맞았습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 벼락에 맞았습니다`);
    case 'stalagmite': return by(null, `${S} 석순에 찔렸습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 석순에 찔렸습니다`);
    case 'stalactite': return by(null, `${S} 떨어지는 종유석에 꿰뚫렸습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 떨어지는 종유석에 꿰뚫렸습니다`);
    case 'poison': return by(null, `${S} 독으로 죽었습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 독으로 죽었습니다`);
    case 'kill': return `${S} 죽었습니다`;
    default: return by(null, `${S} 죽었습니다`, w => `${S} ${josa(w, '와', '과')} 싸우다 죽었습니다`);
  }
  function w2(w) { return w; }
}
function die(cause) {
  stat('deaths'); if (W.meta && W.meta.stats) W.meta.stats.c.time_since_death = 0; if (PL.lastAttacker && PL.lastAttacker.type) statOf('killed_by', PL.lastAttacker.type);
  PL.dead = true; PL.sleeping = 0; PL.rest = 0;
  // death ends every effect (Java: removeAllEffects on respawn) and the fire; whatever was after you lets go, and the
  // neutral ones forgive you (Java's forgiveDeadPlayers)
  if (typeof clearEffects === 'function') clearEffects(PL); PL.absorb = 0; PL.fire = 0; PL.freeze = 0; if (typeof renderEffects === 'function') renderEffects();
  for (const e of ENT) if (e.kind === 'mob') { if (e.target === PL) { e.target = null; e.path = null; e.unseen = 0; } if (e.angry) e.angry = 0; if (e.angerT) e.angerT = 0; if (e.fuse > 0) e.fuse = 0; if (e.spitAt === PL) e.spitAt = null; }
  if (UI.screen) UI.closeScreen(); // what was on the cursor or in a crafting grid goes back first, then falls with the rest
  if (!W.keepInv && !gr('keepInventory')) {
    offUnswap(); const all = [...INV.slots, ...INV.armor, INV.off]; INV.slots.fill(null); INV.armor.fill(null); INV.off = null;
    for (const s of all) if (s && !enchLv(s, 'vanishing_curse')) dropStack(PL.x, PL.y + 1, PL.z, s, [(Math.random() - .5) * .4, .2, (Math.random() - .5) * .4], 40);
    const xp = Math.min(100, PL.level * 7); if (xp) spawnXP(PL.x, PL.y + 1, PL.z, xp);
    PL.level = 0; PL.xpP = 0; PL.xpTotal = 0;
  }
  UI.showDeath(PL.deathMsg || deathMessage(cause, null)); PL.deathMsg = null; PL.credit = null;
}
function respawn() {
  if (PL.spawn && PL.spawnBed && PL.spawnDim === 0) { // a bed: there still, and somewhere to stand beside it (else the world spawn)
    const [bx, by, bz] = PL.spawn, c = W.dim === 0 && chunkAt(bx >> 4, bz >> 4);
    if (c && getBlock(bx, by - 1, bz) !== BID.red_bed) { PL.spawn = null; PL.spawnBed = false; UI.flash('집 침대가 없거나 막혀 있습니다'); }
    else if (c) { const w = bedWakeSpot(bx, by - 1, bz); PL.respawnAt = [w[0] - .5, w[1], w[2] - .5]; }
  }
  const sp = PL.respawnAt || PL.spawn || W.worldSpawn; PL.respawnAt = null;
  if (PL.spawnDim === -1 && PL.spawn) { // a respawn anchor in the Nether
    PL.health = 20; PL.food = 20; PL.sat = 5; PL.exh = 0; PL.air = 300; PL.fire = 0; PL.fallDist = 0; PL.dead = false; PL.inv = 60; PL.vx = PL.vy = PL.vz = 0; UI.hudDirty = true;
    if (W.dim !== -1) switchDim(-1, sp[0] + .5, sp[1] + 1, sp[2] + .5, 'anchor'); else anchorArrive();
    return;
  }
  if (W.dim !== 0) { PL.health = 20; PL.food = 20; PL.sat = 5; PL.air = 300; PL.fire = 0; PL.dead = false; PL.inv = 60; if (PL.spawn && PL.spawnBed && !PL.respawnAt) switchDim(0, PL.spawn[0] + .5, PL.spawn[1], PL.spawn[2] + .5, 'bedspawn'); else switchDim(0, sp[0] + .5, sp[1], sp[2] + .5, 'spawn'); UI.hudDirty = true; return; } // (a bed: beside it once its chunk is here)
  PL.x = sp[0] + .5; PL.y = sp[1]; PL.z = sp[2] + .5; PL.vx = PL.vy = PL.vz = 0;
  PL.health = 20; PL.food = 20; PL.sat = 5; PL.exh = 0; PL.air = 300; PL.fire = 0; PL.fallDist = 0; PL.dead = false; PL.inv = 60;
  PL.px = PL.x; PL.py = PL.y; PL.pz = PL.z;
  UI.hudDirty = true;
}
function xpNeeded(l) { return l < 16 ? 2 * l + 7 : l < 31 ? 5 * l - 38 : 9 * l - 158; }
function addXP(v) {
  PL.xpTotal += v; PL.xpP += v / xpNeeded(PL.level);
  let up = false; while (PL.xpP >= 1) { PL.xpP = (PL.xpP - 1) * xpNeeded(PL.level); PL.level++; PL.xpP /= xpNeeded(PL.level); up = true; }
  play(up && PL.level % 5 === 0 ? 'levelup' : 'xp'); UI.hudDirty = true;
}
function damageItem(arr, i, n = 1) {
  if (creative()) return;
  const s = arr[i]; if (!s) return; const d = ITEMS[s.id]; if (!d.dur) return;
  const ub = enchLv(s, 'unbreaking'); if (ub) { let k = 0; for (let j = 0; j < n; j++) if (Math.random() < (d.armor ? 0.6 + 0.4 / (ub + 1) : 1 / (ub + 1))) k++; n = k; if (!n) return; } // unbreaking: each point of wear has its own chance (Java)
  s.d = (s.d || 0) + n; statOf('used', s.id);
  if (s.d >= d.dur) { statOf('broken', s.id); arr[i] = null; play('break', { mat: 'metal' }); UI.flash(d.name + ' 부서짐'); }
  UI.hudDirty = true;
}

// ---------- movement ----------
function blockUnder() { return getBlock(Math.floor(PL.x), Math.floor(PL.y - 0.2), Math.floor(PL.z)); }
function inBlock(f) { return boxBlocks(PL, f); }
// poses (Java's EntityPose): standing 1.8 tall, crouching 1.5 (fits under a 1.5-block gap), swimming / crawling 0.6;
// a pose the space can't hold is forced down to the next one, as when crawling out from under a trapdoor
function roomFor(h, x = PL.x, y = PL.y, z = PL.z) { const n = gatherBoxes(x - PL.w, y, z - PL.w, x + PL.w, y + h, z + PL.w); for (let i = 0; i < n * 6; i += 6) if (BX[i + 3] > x - PL.w && BX[i] < x + PL.w && BX[i + 4] > y + 1e-4 && BX[i + 1] < y + h && BX[i + 5] > z - PL.w && BX[i + 2] < z + PL.w) return false; return true; }
const POSE_H = { stand: 1.8, crouch: 1.5, swim: 0.6 }, POSE_EYE = { stand: 1.62, crouch: 1.27, swim: 0.4 };
function updatePose(inWater, eyeF, spec) {
  PL.swimming = !spec && !PL.flying && PL.sprinting && inWater && eyeF === 1 || (PL.swimming && inWater && PL.sprinting); // sprinting under water: swim
  let pose = PL.swimming || PL.gliding ? 'swim' : PL.sneaking ? 'crouch' : 'stand';
  if (!spec && !PL.flying && !PL.sleeping) { if (pose === 'stand' && !roomFor(1.8)) pose = roomFor(1.5) ? 'crouch' : 'swim'; else if (pose === 'crouch' && !roomFor(1.5)) pose = 'swim'; }
  PL.pose = pose; PL.h = POSE_H[pose];
  return pose;
}
function noCollision(x, y, z) { const n = gatherBoxes(x - PL.w, y, z - PL.w, x + PL.w, y + PL.h, z + PL.w); for (let i = 0; i < n * 6; i += 6) if (BX[i + 3] > x - PL.w && BX[i] < x + PL.w && BX[i + 4] > y && BX[i + 1] < y + PL.h && BX[i + 5] > z - PL.w && BX[i + 2] < z + PL.w) return false; return true; }
function playerTick() {
  advTick();
  PL.px = PL.x; PL.py = PL.y; PL.pz = PL.z; PL.bobPrev = PL.bob;
  if (PL.attackT < 1000) PL.attackT++;
  // riptide's spin attack (Java's autoSpinAttack): 20 ticks in which the first mob run into takes 8 and the player bounces back off it
  if (PL.riptideT > 0) { PL.riptideT--; for (const o of ENT) if (o.kind === 'mob' && !o.dead && !o.deathT && Math.abs(o.x - PL.x) < o.w + PL.w + 0.2 && Math.abs(o.z - PL.z) < o.w + PL.w + 0.2 && o.y < PL.y + PL.h && o.y + o.h > PL.y) { const h2 = PL.held(); hurtMob(o, 8 + (h2 && AQUATIC.has(o.type) ? 2.5 * enchLv(h2, 'impaling') : 0), PL, PL.vx, PL.vz, 'player'); PL.vx *= -0.2; PL.vy *= -0.2; PL.vz *= -0.2; PL.riptideT = 0; break; }
    if (PL.riptideT % 2 === 0) R.simpleParticle(PL.x, PL.y + 1, PL.z, [0.6, 0.8, 1], { kind: 'splash', size: 0.15, vy: 0.5, life: 0.4 }); }
  { const h = PL.held(), hid = h ? h.id : -1; if (hid !== PL.heldId) { if (PL.heldId !== undefined) PL.attackT = 0; PL.heldId = hid; } } // (Java: a different item in the hand starts the attack charge again)
  if (PL.dead) return;
  if (PL.inv > 0) PL.inv--; if (PL.hurtT > 0) PL.hurtT--;
  if (PL.sleeping) {
    const b = PL.bedAt, tod = ((W.time % 24000) + 24000) % 24000;
    if (IN.sneak || (b && getBlock(b[0], b[1], b[2]) !== BID.red_bed)) { wakeUp(); return; } // sneaking gets you out (and a bed that's gone)
    if (PL.sleeping > 20 && tod > 23460 || (PL.sleeping > 20 && tod < 12542 && W.thunder < 0.5)) { wakeUp(); return; } // the night ended without you
    PL.sleeping = Math.min(101, PL.sleeping + 1);
    if (PL.sleeping > 100 && (typeof mpCanSkipNight !== 'function' || mpCanSkipNight())) { W.time = Math.ceil(W.time / 24000) * 24000; W.rain = 0; W.rainTarget = 0; W.thunderOn = false; W.thunder = 0; PL.rest = 0; wakeUp('좋은 아침이에요!'); catGifts(); UI.advance('sleep'); }
    return;
  }
  const spec = spectator();
  const feet = fluidAt(PL.x, PL.y + 0.05, PL.z), waist = fluidAt(PL.x, PL.y + 0.6, PL.z), eyeF = fluidAt(PL.x, PL.y + PL.eyeH, PL.z);
  const inWater = !spec && (feet === 1 || waist === 1), inLava = !spec && (feet === 2 || waist === 2);
  PL.inWater = inWater; PL.eyeFluid = spec ? 0 : eyeF;
  if (PL.riding) { rideTick(); if (!spec) survivalTick(false, false, 0); interactTick(); return; }
  let web = false, snowB = false, ladder = false, scaf = false;
  if (!spec) inBlock(b => { if (b === BID.cobweb) web = true; if (b === BID.powder_snow) snowB = true; if (BLOCKS[b].climb || b === BID.vine) ladder = true; if (b === BID.scaffolding) scaf = true; });
  if (snowB && INV.armor[3] && INV.armor[3].id === IID.leather_boots && !PL.sneaking && getBlock(Math.floor(PL.x), Math.floor(PL.y - 0.01), Math.floor(PL.z)) === BID.powder_snow) { snowB = false; UI.advance('snow'); }
  PL.inSnowBody = snowB;
  PL.inSnow = snowB && getBlock(Math.floor(PL.x), Math.floor(PL.y + PL.eyeH), Math.floor(PL.z)) === BID.powder_snow;
  // input
  let f = IN.f, s = IN.s;
  const using = USE.kind === 'eat' || USE.kind === 'bow' || USE.kind === 'shield' || USE.kind === 'crossbow' || USE.kind === 'trident';
  if (PL.shieldCd > 0) PL.shieldCd--;
  PL.sneaking = IN.sneak && !PL.flying && !spec;
  const pose = updatePose(inWater, eyeF, spec);
  if (PL.sneaking || (pose === 'crouch') || (pose === 'swim' && !inWater && !PL.gliding)) { f *= 0.3; s *= 0.3; } // crouching or crawling: slow
  if (using) { f *= 0.2; s *= 0.2; }
  const canSprint = (PL.food > 6 || creative()) && !PL.sneaking && !using && f > 0.8 && !web;
  if ((IN.sprintKey || IN.wTap) && canSprint) PL.sprinting = true;
  if (PL.sprinting && (f < 0.8 || !canSprint || (PL.hitH && !inWater))) PL.sprinting = false;
  if (f <= 0) IN.wTap = false;
  const sp = 0.1 * (PL.sprinting ? 1.3 : 1) * speedMul();
  const len = Math.hypot(f, s), fn = len > 1 ? f / len : f, sn = len > 1 ? s / len : s;
  const sin = Math.sin(PL.yaw), cos = Math.cos(PL.yaw);
  const accel = (a) => { PL.vx += (-sin * fn + cos * sn) * a * 0.98; PL.vz += (-cos * fn - sin * sn) * a * 0.98; };
  if (spec || (PL.flying && (creative() || spec))) {
    accel(PL.sprinting ? 0.1 : 0.05);
    if (IN.jump) PL.vy += 0.15; if (IN.sneak) PL.vy -= 0.15;
    if (spec) { PL.x += PL.vx; PL.y += PL.vy; PL.z += PL.vz; PL.onGround = false; }
    else { physMove(PL, PL.vx, PL.vy, PL.vz, 0); if (PL.onGround && !spec) PL.flying = false; }
    PL.vx *= 0.91; PL.vz *= 0.91; PL.vy *= 0.6; PL.fallDist = 0;
  } else if (elytraTick()) { // gliding handled entirely there
  } else if (inWater || inLava) {
    const ds = inWater ? enchLv(INV.armor[3], 'depth_strider') : 0;
    accel(0.02 * (inWater && PL.sprinting ? 2 : 1) * (inWater && effLv(PL, 'dolphins_grace') ? 2.5 : 1) * (1 + ds * 0.6));
    if (PL.swimming) { const d = Math.sin(PL.pitch); if (d <= 0 || IN.jump || fluidAt(PL.x, PL.y + 0.9, PL.z)) PL.vy += (d - PL.vy) * (d < -0.2 ? 0.085 : 0.06); } // swimming goes where you look (PlayerEntity.travel)
    if (IN.jump) PL.vy += 0.04;
    physMove(PL, PL.vx, PL.vy, PL.vz, 0.6);
    const fr = inWater ? 0.8 + ds * 0.035 : 0.5;
    PL.vx *= fr; PL.vz *= fr; PL.vy *= fr; PL.vy -= 0.02;
    if (PL.hitH && noCollision(PL.x + PL.vx, PL.y + 0.6, PL.z + PL.vz) && !fluidAt(PL.x, PL.y + 1.2, PL.z)) PL.vy = 0.3; // climb out of water onto a ledge
    fallLanded(); PL.fallDist = 0;
  } else {
    const slipB = blockUnder(), sl = BLOCKS[slipB] && BLOCKS[slipB].slip, slip = PL.onGround ? (sl === 2 ? 0.989 : sl ? 0.98 : 0.6) : 1;
    const fr = slip * 0.91;
    accel(PL.onGround ? sp * (0.21600002 / (slip * slip * slip)) : (PL.sprinting ? 0.026 : 0.02)); // LivingEntity.getMovementSpeed: the block's slipperiness cubed (not the friction): walking 4.317 m/s
    if (ladder) { PL.vx = Math.max(-0.15, Math.min(0.15, PL.vx)); PL.vz = Math.max(-0.15, Math.min(0.15, PL.vz)); PL.vy = Math.max(PL.vy, PL.sneaking ? 0 : -0.15); PL.fallDist = 0; }
    if (scaf) { if (IN.jump) PL.vy = 0.2; else if (PL.sneaking) PL.vy = -0.15; }
    if (IN.jump && PL.onGround && USE.jumpCd <= 0) {
      stat('jump'); PL.vy = (0.42 + 0.1 * effLv(PL, 'jump_boost')) * (blockUnder() === BID.honey_block ? 0.5 : 1); USE.jumpCd = 10;
      if (PL.sprinting) { PL.vx += -sin * 0.2; PL.vz += -cos * 0.2; PL.exh += 0.2; } else PL.exh += 0.05;
    }
    let mx = PL.vx, my = PL.vy, mz = PL.vz;
    const ssp = (slipB === BID.soul_sand || slipB === BID.soul_soil) && enchLv(INV.armor[3], 'soul_speed');
    if (PL.onGround && ssp) { mx *= 1.3 + ssp * 0.105; mz *= 1.3 + ssp * 0.105; if (Math.random() < 0.04) damageItem(INV.armor, 3, 1); }
    else if (PL.onGround && (slipB === BID.soul_sand || slipB === BID.honey_block)) { mx *= 0.4; mz *= 0.4; }
    if (!spec && inBerryBush(PL)) { mx *= 0.8; my = Math.max(my, -0.08) * (my > 0 ? 0.75 : 1); mz *= 0.8; if ((Math.abs(PL.x - PL.px) > 0.003 || Math.abs(PL.z - PL.pz) > 0.003) && W.tickN % 10 === 0 && !creative()) hurtPlayer(1, 'berry'); }
    if (web) { mx *= 0.25; my *= 0.05; mz *= 0.25; PL.fallDist = 0; }
    if (snowB) { mx *= 0.9; my *= 1.5; mz *= 0.9; my = Math.max(my, -0.1); PL.fallDist = 0; }
    // sneak edge protection (Java's clipAtLedge: on the ground, or less than a step above it, as when landing or hopping)
    if (PL.sneaking && (PL.onGround || ((PL.fallDist || 0) < 0.6 && !noCollision(PL.x, PL.y + (PL.fallDist || 0) - 0.6, PL.z)))) {
      const step = 0.05, mx0 = mx, mz0 = mz;
      while (mx !== 0 && noCollision(PL.x + mx, PL.y - 0.6, PL.z)) mx = Math.abs(mx) < step ? 0 : mx - Math.sign(mx) * step;
      while (mz !== 0 && noCollision(PL.x, PL.y - 0.6, PL.z + mz)) mz = Math.abs(mz) < step ? 0 : mz - Math.sign(mz) * step;
      while (mx !== 0 && mz !== 0 && noCollision(PL.x + mx, PL.y - 0.6, PL.z + mz)) { mx = Math.abs(mx) < step ? 0 : mx - Math.sign(mx) * step; mz = Math.abs(mz) < step ? 0 : mz - Math.sign(mz) * step; }
      if (mx !== mx0) PL.vx = 0; if (mz !== mz0) PL.vz = 0; // held at the edge: no speed is left over to carry you off when you let go
    }
    const oy = PL.y;
    PHYS.snowSolid = !!(INV.armor[3] && INV.armor[3].id === IID.leather_boots) && !PL.sneaking; PHYS.scafTop = !PL.sneaking;
    physMove(PL, mx, my, mz, 0.6); PHYS.snowSolid = false; PHYS.scafTop = false;
    if (web || snowB) { if (PL.vx) PL.vx = mx; if (PL.vz) PL.vz = mz; }
    if (ladder && PL.hitH) PL.vy = 0.2;
    if (PL.onGround && blockUnder() === BID.slime_block && !PL.sneaking && my < -0.1) { PL.vy = -my * 0.95; PL.fallDist = 0; } // slime blocks bounce
    else if (PL.onGround && blockUnder() === BID.red_bed && !PL.sneaking && my < -0.1) { if (PL.fallDist > 3 && !creative()) { const dmg = Math.ceil((PL.fallDist - 3 - effLv(PL, 'jump_boost')) * 0.5); if (dmg > 0) { hurtPlayer(dmg, 'fall'); play('hit'); } } PL.vy = -my * 0.66; PL.fallDist = 0; } // beds bounce and take half the fall
    else if (PL.onGround) {
      const sgy = [Math.floor(PL.y - 0.01), Math.floor(PL.y + 0.01)].find(yy => getBlock(Math.floor(PL.x), yy, Math.floor(PL.z)) === BID.pointed_dripstone && getMeta(Math.floor(PL.x), yy, Math.floor(PL.z)) === 1);
      if (sgy != null && PL.fallDist > 1 && !creative()) { hurtPlayer(Math.ceil((PL.fallDist - 1) * 2), 'stalagmite'); play('hit'); PL.fallDist = 0; } // a stalagmite doubles fall damage and adds two blocks
      { const fx = Math.floor(PL.x), fy = Math.floor(PL.y - 0.01), fz = Math.floor(PL.z); // landing on farmland can trample it back to dirt (Java: the chance is the fall height less half a block)
        if (PL.fallDist > 0.5 && getBlock(fx, fy, fz) === BID.farmland && Math.random() < PL.fallDist - 0.5) { const cb = getBlock(fx, fy + 1, fz); if (cb && BLOCKS[cb].plant) { for (const [iid, n] of blockDrops(cb, getMeta(fx, fy + 1, fz), null).items) dropItem(fx + .5, fy + 1.3, fz + .5, iid, n); setBlock(fx, fy + 1, fz, 0); } setBlock(fx, fy, fz, 3); } }
      if (PL.fallDist > 3 + effLv(PL, 'jump_boost') && !creative()) { const lb = blockUnder(), dmg = Math.ceil((PL.fallDist - 3 - effLv(PL, 'jump_boost')) * (lb === BID.hay_block || lb === BID.honey_block ? 0.2 : 1)); hurtPlayer(dmg, 'fall'); /* (feather falling and protection: in hurtPlayer) */ if (dmg > 0) play('hit'); }
      fallLanded();
      PL.fallDist = 0;
    } else if (PL.y < oy) { if (!PL.fallDist) PL.fallFrom = oy; PL.fallDist += oy - PL.y; }
    { const lv = !PL.flying && effLv(PL, 'levitation'); if (lv) PL.vy = (PL.vy + (0.05 * lv - PL.vy) * 0.2) * 0.98; /* (levitation instead of gravity, as Java's travel: up about a block a second) */ else if (!(PL.vy > 0 && PL.onGround)) PL.vy = (PL.vy - 0.08) * 0.98; }
    PL.vx *= fr; PL.vz *= fr;
  }
  const lev = effLv(PL, 'levitation'); if (lev && !PL.flying) PL.fallDist = 0; // (shulker bullets: lifted as above)
  else if (effLv(PL, 'slow_falling') && PL.vy < -0.05 && !PL.flying) { PL.vy = Math.max(PL.vy, -0.08); PL.fallDist = 0; }
  IN.jumpWas = IN.jump;
  if (USE.jumpCd > 0) USE.jumpCd--;
  if (!IN.jump) USE.jumpCd = 0;
  // walking stats & sounds
  const moved = Math.hypot(PL.x - PL.px, PL.z - PL.pz);
  if (PL.onGround && !inWater) { PL.bob += moved; PL.stepDist += moved; if (PL.stepDist > 1.7) { PL.stepDist = 0; const b = blockUnder(); if (b) play('step', { mat: soundMat(b), vol: PL.sneaking ? 0.3 : 0.8 }); } }
  if (PL.sprinting && PL.onGround) PL.exh += moved * 0.1; else if (inWater) PL.exh += moved * 0.01;
  // eye height (sneak)
  const targetEye = POSE_EYE[PL.pose || 'stand']; PL.eyeH += (targetEye - PL.eyeH) * 0.5;
  if (!spec) survivalTick(inWater, inLava, eyeF);
  if (PL.onGround && !spec) plateCheck(PL);
  portalTick();
  dripleafStep(); stepVibration();
  interactTick();
}
function survivalTick(inWater, inLava, eyeF) {
  // air
  effectTick(PL);
  if (eyeF === 1 && !effLv(PL, 'water_breathing') && !effLv(PL, 'conduit_power')) { const rs = enchLv(INV.armor[0], 'respiration'); if (!rs || Math.random() < 1 / (rs + 1)) PL.air--; if (PL.air <= -20) { PL.air = 0; hurtPlayer(2, 'drown'); } }
  else PL.air = Math.min(300, PL.air + 4);
  // fire & lava
  campfireStand();
  const cx = Math.floor(PL.x), cy = Math.floor(PL.y + 0.3), cz = Math.floor(PL.z);
  if (getBlock(cx, cy, cz) === BID.cauldron && (getMeta(cx, cy, cz) & 3)) { const k = (getMeta(cx, cy, cz) >> 2) & 3; if (k === 1) inLava = true; else if (k === 0) inWater = true; }
  if (inLava) { PL.fire = 300; if (W.tickN % 10 === 0) hurtPlayer(4, 'lava'); }
  if (PL.fire > (PL.fireSeen || 0)) PL.fire = Math.max(PL.fireSeen || 0, plFireDamp(PL.fire)); /* fire protection: set on fire for less (Java's getFireAfterDampener) */
  if (inWater || (W.rain > 0.5 && (getLight(Math.floor(PL.x), Math.floor(PL.y + 1.8), Math.floor(PL.z)) >> 4) === 15)) PL.fire = 0;
  if (PL.fire > 0) { PL.fire--; if (PL.fire % 20 === 0 && !inLava) hurtPlayer(1, 'burn'); } // on fire: through armour, as Java's onFire
  // contact damage
  inBlock(b => { if (b === BID.cactus) { hurtPlayer(1, 'cactus'); return true; } if (b === BID.fire) { PL.fire = Math.max(PL.fire, plFireDamp(160)); if (W.tickN % 10 === 0) hurtPlayer(1, 'fire'); return true; } });
  PL.fireSeen = PL.fire;
  if (PL.onGround && blockUnder() === BID.magma_block && !PL.sneaking && W.tickN % 20 === 0 && !enchLv(INV.armor[3], 'frost_walker')) hurtPlayer(1, 'fire');
  const around = (dx, dz) => getBlock(Math.floor(PL.x + dx), Math.floor(PL.y + 0.5), Math.floor(PL.z + dz)) === BID.cactus;
  if (around(PL.w + 0.08, 0) || around(-PL.w - 0.08, 0) || around(0, PL.w + 0.08) || around(0, -PL.w - 0.08) || (PL.onGround && blockUnder() === BID.cactus)) hurtPlayer(1, 'cactus'); // its sides are 1/16 in: touching them (or standing on it) hurts
  // suffocation
  const hb = getBlock(Math.floor(PL.x), Math.floor(PL.y + PL.eyeH), Math.floor(PL.z));
  if (OPQ[hb] && SOLID[hb] && hb !== BID.powder_snow && W.tickN % 10 === 0) hurtPlayer(1, 'suffocate');
  if (PL.y < voidY()) hurtPlayer(4, 'void');
  // freezing (1.17): 140 ticks inside powder snow to freeze fully, thaws twice as fast; any leather armour piece or burning prevents it
  const canFreeze = !creative() && PL.fire <= 0 && !INV.armor.some(s => s && ITEMS[s.id].armor.mat === 'leather');
  PL.frozen = PL.inSnowBody && canFreeze ? Math.min(140, (PL.frozen || 0) + 1) : Math.max(0, (PL.frozen || 0) - 2);
  if (PL.frozen >= 140 && W.tickN % 40 === 0) hurtPlayer(1, 'freeze');
  if (creative()) return;
  // hunger
  if (PL.difficulty === 0) { if (W.tickN % 20 === 0 && PL.health < plMaxHp()) PL.health = Math.min(plMaxHp(), PL.health + 1); if (W.tickN % 20 === 0 && PL.food < 20) PL.food++; }
  if (PL.exh >= 4) { PL.exh -= 4; if (PL.sat > 0) PL.sat = Math.max(0, PL.sat - 1); else if (PL.difficulty > 0) PL.food = Math.max(0, PL.food - 1); UI.hudDirty = true; }
  PL.foodTimer++;
  if (!gr('naturalRegeneration') && PL.food > 0) PL.foodTimer = 0;
  else if (PL.food >= 20 && PL.sat > 0 && PL.health < plMaxHp()) { if (PL.foodTimer >= 10) { const a = Math.min(PL.sat, 6); PL.health = Math.min(plMaxHp(), PL.health + a / 6); PL.exh += a; PL.foodTimer = 0; UI.hudDirty = true; } }
  else if (PL.food >= 18 && PL.health < plMaxHp()) { if (PL.foodTimer >= 80) { PL.health = Math.min(plMaxHp(), PL.health + 1); PL.exh += 6; PL.foodTimer = 0; UI.hudDirty = true; } }
  else if (PL.food <= 0) { if (PL.foodTimer >= 80) { if (PL.health > 10 || PL.difficulty === 3 || (PL.health > 1 && PL.difficulty === 2)) hurtPlayer(1, 'starve'); PL.foodTimer = 0; } }
  else PL.foodTimer = 0;
}

// ---------- interaction ----------
let TARGET = null;
function reach() { return creative() ? 5 : 4.5; }
function interactTick() {
  offhandTick();
  const held = PL.held();
  const boat = held && (ITEMS[held.id].boat || held.id === IID.oak_boat);
  TARGET = raycast(boat ? Math.max(5, reach()) : reach(), boat ? 'any' : held && (held.id === IID.bucket || held.id === IID.glass_bottle || held.id === IID.lily_pad)); // a boat aims at any water, 5 blocks as in Java
  if (MINE.cd > 0) MINE.cd--;
  if (USE.placeCd > 0) USE.placeCd--;
  // mining
  if (IN.attack && !PL.sleeping && TARGET && TARGET.type === 'block' && MINE.cd <= 0 && PL.mode !== 'adventure') { // adventure mode: no breaking blocks
    const t = TARGET;
    if (creative()) { breakBlock(t.x, t.y, t.z); MINE.cd = 5; }
    else if (t.id === BID.dragon_egg) { dragonEggTeleport(t.x, t.y, t.z); MINE.prog = 0; MINE.id = -1; MINE.cd = 5; R.hand.swing = Math.max(R.hand.swing, 0.01); } // (Java: hitting the egg sends it off instead of breaking it)
    else {
      if (MINE.x !== t.x || MINE.y !== t.y || MINE.z !== t.z || MINE.id !== t.id) { MINE.x = t.x; MINE.y = t.y; MINE.z = t.z; MINE.id = t.id; MINE.prog = 0; MINE.ticks = 0; }
      const need = breakTicks(t.id, held, PL.onGround || PL.flying, PL.eyeFluid === 1, t.m);
      if (need === Infinity) MINE.prog = 0;
      else {
        MINE.prog += need === 0 ? 1 : 1 / need; MINE.ticks++;
        R.hand.swing = Math.max(R.hand.swing, 0.01);
        if (MINE.ticks % 4 === 1) { play('dig', { mat: soundMat(t.id), vol: 0.5 }); R.blockParticles(t.x, t.y, t.z, t.id, 1, lightBright(t.x + .5, t.y + 1, t.z + .5), t.m); } // the block's own variant (birch planks, spruce wood...)
        if (MINE.prog >= 1) { breakBlock(t.x, t.y, t.z); MINE.prog = 0; MINE.id = -1; MINE.cd = need === 0 ? 0 : 5; }
      }
    }
  } else if (!IN.attack || !TARGET || TARGET.type !== 'block') { MINE.prog = 0; MINE.id = -1; }
  // continuous use
  if (IN.use && !PL.sleeping) {
    if (USE.kind === 'eat') {
      USE.t++; R.hand.eat = 1;
      if (USE.t % 4 === 0 && USE.t > 8) { play('eat', { vol: 0.5 }); const h = PL.held(); if (h) for (let i = 0; i < 3; i++) R.simpleParticle(PL.x - Math.sin(PL.yaw) * .4, PL.y + 1.4, PL.z - Math.cos(PL.yaw) * .4, [0.8, 0.6, 0.4], { size: 0.06, vy: 1, life: 0.4 }); }
      if (USE.t >= 32) finishEat();
    } else if (USE.kind === 'bow') { USE.t++; R.hand.bow = Math.min(1, USE.t / 20); }
    else if (USE.kind === 'shield' || USE.kind === 'trident') USE.t++;
    else if (USE.kind === 'crossbow') { USE.t++; R.hand.bow = Math.min(1, USE.t / Math.max(1, crossbowCharge(PL.held()))); { const cc = Math.max(1, crossbowCharge(PL.held())); if (USE.t === Math.round(cc * 0.2) || USE.t === Math.round(cc * 0.5)) play('click', { pitch: USE.t === Math.round(cc * 0.2) ? 0.9 : 1.1, vol: 0.4 }); } /* (Java: the loading start and middle sounds) */ if (USE.t === crossbowCharge(PL.held())) play('click', { pitch: 1.4 }); }
    else if (USE.kind === 'spy') { R.hand.spy = true; }
    else if (USE.kind === 'place' && USE.placeCd <= 0) { useItem(false); }
  }
}
function swing() { USE.acted = true; if (R.hand.swing <= 0 || R.hand.swing < 0.5) R.hand.swing = 1; }
// Java's DragonEggBlock.teleport: up to 1000 tries at a spot within 15 across and 7 up or down; the first that is air
// takes the egg (which then falls as sand does), portal sparks drawn along the way
function dragonEggTeleport(x, y, z) {
  for (let i = 0; i < 1000; i++) {
    const r = n => Math.floor(Math.random() * n), nx = x + r(16) - r(16), ny = y + r(8) - r(8), nz = z + r(16) - r(16);
    if (ny < MINY || ny >= MAXY || !isLoaded(nx, nz) || getBlock(nx, ny, nz) !== 0) continue;
    const m = getMeta(x, y, z); setBlock(x, y, z, 0); setBlock(nx, ny, nz, BID.dragon_egg, m); schedule(nx, ny, nz, 2); /* (Java's FallingBlock.onPlace: it falls if there's nothing under it) */
    for (let j = 0; j < 128; j++) { const f = j / 127; R.simpleParticle(nx + (x - nx) * f + Math.random() - .5 + .5, ny + (y - ny) * f + Math.random() - .5 + .5, nz + (z - nz) * f + Math.random() - .5 + .5, [0.6, 0.2, 0.9], { kind: 'portal', size: 0.1, vy: (Math.random() - .5) * 0.4, grav: 0, life: 0.8 }); }
    return true;
  }
  return false;
}
function onAttackPress() {
  swing();
  const t = TARGET;
  if (t && t.type === 'ent') { t.e.hitPart = t.part || null; attackEntity(t.e); return; }
  PL.attackT = 0;
}
function attackEntity(e) {
  if (e.kind !== 'mob') { if (e.onHit) e.onHit(e); PL.attackT = 0; return; }
  PL.lastAttacked = e;
  const h = PL.held(), tool = h && ITEMS[h.id] && ITEMS[h.id].tool;
  const sharp = enchLv(h, 'sharpness'), as = tool ? tool.as : 4, ARTH = e.type === 'spider' || e.type === 'cave_spider' || e.type === 'bee' || e.type === 'silverfish' || e.type === 'endermite';
  const base = tool ? tool.dmg : 1, ench = (sharp ? 0.5 * sharp + 0.5 : 0) + (UNDEAD.has(e.type) ? 2.5 * enchLv(h, 'smite') : 0) + (ARTH ? 2.5 * enchLv(h, 'bane_of_arthropods') : 0) + (typeof AQUATIC !== 'undefined' && AQUATIC.has(e.type) ? 2.5 * enchLv(h, 'impaling') : 0); // (impaling counts on a trident's stab too)
  const p = Math.min(1, (PL.attackT + 0.5) / (20 / as));
  let dmg = Math.max(0, base + meleeBonus()) * (0.2 + p * p * 0.8); // (Java: the weapon's damage by the square of the charge, its enchantment's by the charge, and a critical hit only on the first)
  const crit = p > 0.9 && PL.vy < 0 && !PL.onGround && !PL.inWater && !PL.sprinting && !PL.riding && !effLv(PL, 'blindness') && !(() => { const b = getBlock(Math.floor(PL.x), Math.floor(PL.y), Math.floor(PL.z)); return BLOCKS[b] && (BLOCKS[b].climb || b === BID.vine); })(); // (Java: not while sprinting, blind, riding or on a ladder or vines)
  const enchDmg = ench * p;
  if (crit) { dmg *= 1.5; for (let i = 0; i < 10; i++) R.simpleParticle(e.x + (Math.random() - .5) * .6, e.y + e.h * .6, e.z + (Math.random() - .5) * .6, [0.9, 0.9, 0.8], { kind: 'crit', size: 0.08, vy: 1 }); }
  dmg += enchDmg; PL.attackT = 0;
  const kb = 1, kbExtra = (PL.sprinting && p > 0.9 ? 1 : 0) + enchLv(h, 'knockback'); // (Java: a level of knockback each, the sprint counting as one)
  const s = Math.sin(PL.yaw), c = Math.cos(PL.yaw);
  const fa = enchLv(h, 'fire_aspect'); if (fa && !e.def.fireproof) e.fire = Math.max(e.fire || 0, 80 * fa);
  if (ARTH && enchLv(h, 'bane_of_arthropods')) addEffect(e, 'slowness', 20 + Math.floor(Math.random() * 10 * enchLv(h, 'bane_of_arthropods')), 3);
  const sweepOk = tool && tool.type === S.TOOL.SWORD && p > 0.9 && PL.onGround && !PL.sprinting && !crit; // (Java: a full swing of a sword on the ground, not sprinting, not a critical)
  if (sweepOk) for (const o of ENT) if (o !== e && o.kind === 'mob' && !o.dead && !(o.owner === 'player') && Math.abs(o.x - e.x) < 1 + e.w + o.w && Math.abs(o.z - e.z) < 1 + e.w + o.w && Math.abs(o.y - e.y) < 0.5 && Math.hypot(o.x - PL.x, o.y - PL.y, o.z - PL.z) < 3) { const sw = enchLv(h, 'sweeping'); hurtMob(o, 1 + dmg * (sw / (sw + 1)), PL, -s * 0.4, -c * 0.4, 'player'); } // sweep attack
  HURT_KB.extra = kbExtra; let landed; try { landed = hurtMob(e, dmg, PL, -s * kb, -c * kb, 'player'); } finally { HURT_KB.extra = 0; }
  if (landed && sweepOk) { play('sweep'); const fx = PL.x - s, fz = PL.z - c, fy = PL.y + PL.h * 0.5; R.simpleParticle(fx, fy, fz, [1, 1, 1], { kind: 'sweep', size: 0.9, vx: 0, vy: 0, vz: 0, grav: 0, life: 0.35 }); const pp = R.particles[R.particles.length - 1];
    if (pp && !pp.frames) { pp.life = 0; for (let i = -4; i <= 4; i++) { const a2 = PL.yaw + i * 0.18; R.simpleParticle(PL.x - Math.sin(a2) * 1.1, fy + (i % 2) * 0.03, PL.z - Math.cos(a2) * 1.1, [0.95, 0.95, 0.95], { size: 0.09, vx: 0, vy: 0, vz: 0, grav: 0, life: 0.25 }); } } } // (the sweep sprite from the jar; an arc of specks without it)
  if (landed) { if (e.def.thorns && e.def.thorns(e)) hurtPlayer(2, 'magic', e); /* guardian spikes */ PL.exh += 0.1; if (kbExtra > 0) { PL.vx *= 0.6; PL.vz *= 0.6; } /* (Java: a knockback hit slows you) */ if (PL.sprinting) PL.sprinting = false; play('hit', { pitch: crit ? 0.8 : p > 0.9 ? 1 : 1.3, vol: p > 0.9 ? 1 : 0.6 }); }
  if (tool && landed) damageItem(INV.slots, INV.sel, tool.type === S.TOOL.SWORD || h.id === IID.trident ? 1 : 2); // only a hit that lands wears the weapon (Java: not one into a mob's moment of invulnerability); a trident's stab wears it by 1, like a sword
}
function breakBlock(x, y, z) {
  { const bb = getBlock(x, y, z); if (bb === BID.gold_block || bb === BID.gilded_blackstone || bb === BID.nether_gold_ore) piglinAnger(x, y, z); } // piglins guard their gold
  const id = getBlock(x, y, z), m = getMeta(x, y, z); if (!id || BLOCKS[id].hard < 0 && !creative()) return;
  if (BLOCKS[id].hard < 0) return;
  vibrate(x + .5, y + .5, z + .5);
  const held = PL.held();
  play('break', { mat: soundMat(id) });
  R.blockParticles(x, y, z, id, 24, lightBright(x + .5, y + 1, z + .5), m);
  // multi-block
  if (S.DOOR[id]) { const oy = m & 8 ? -1 : 1; if (getBlock(x, y + oy, z) === id) setBlock(x, y + oy, z, 0, 0, { noUpdate: true }); }
  if (id === BID.red_bed) { const d = DIRS[m & 3], s = (m & 4) ? -1 : 1; if (getBlock(x + d[0] * s, y, z + d[2] * s) === id) setBlock(x + d[0] * s, y, z + d[2] * s, 0, 0, { noUpdate: true }); }
  if ((id === BID.piston || id === BID.sticky_piston) && (m & 8)) { const d = S.DIR6[m & 7]; if (getBlock(x + d[0], y + d[1], z + d[2]) === BID.piston_head) setBlock(x + d[0], y + d[1], z + d[2], 0, 0, { noUpdate: true }); }
  if (id === BID.piston_head) { const d = S.DIR6[m & 7], bx = x - d[0], by = y - d[1], bz = z - d[2], bb = getBlock(bx, by, bz); if (bb === BID.piston || bb === BID.sticky_piston) { setBlock(bx, by, bz, 0); if (!creative()) dropItem(bx + .5, by + .3, bz + .5, bb, 1); } }
  blocks6Break(x, y, z, id, m);
  if (id === BID.infested && !creative() && !enchLv(held, 'silk_touch')) spawnMob('silverfish', x + .5, y, z + .5);
  if ((id === BID.bee_nest || id === BID.beehive) && !creative() && enchLv(held, 'silk_touch')) HIVE_KEEP.on = { honey: m >> 2 }; // the bees stay inside (W.onTileRemoved)
  let repl = 0;
  if (id === BID.ice && !creative() && SOLID[getBlock(x, y - 1, z)] && W.dim !== -1) repl = 27; // (in the Nether it just vanishes)
  setBlock(x, y, z, repl);
  statOf('mined', itemOfBlock(id, m) || id);
  if (!creative() && gr('doTileDrops')) {
    const d = blockDrops(id, m, held);
    if (S.DOOR[id] && (m & 8)) d.items.length = 0, d.items.push([itemOfBlock(id, m), 1]);
    for (const [iid, n] of d.items) { const keep = HIVE_KEEP.on && (iid === BID.bee_nest || iid === BID.beehive) ? HIVE_KEEP.on : null; dropItem(x + .5, y + .3, z + .5, iid, n, null, 10, undefined, keep && keep.bees && keep.bees.length ? { bees: keep.bees, honey: keep.honey } : undefined); }
    HIVE_KEEP.on = null;
    if (d.xp) spawnXP(x + .5, y + .5, z + .5, d.xp);
    PL.exh += 0.005;
  }
  // the tool wears whether or not blocks drop (Java: diggers 1, swords 2, for any block that isn't broken at once; shears 1 for any but fire)
  if (!creative()) { const tool = held && ITEMS[held.id].tool; if (tool && BLOCKS[id].hard > 0) damageItem(INV.slots, INV.sel, tool.type === S.TOOL.SWORD ? 2 : 1);
    if (held && held.id === IID.shears && id !== BID.fire) damageItem(INV.slots, INV.sel, 1); }
  // water flows into the gap
  for (const [dx, dy, dz] of N6) { const b = getBlock(x + dx, y + dy, z + dz); if (FLUID[b]) schedule(x + dx, y + dy, z + dz, b === 27 ? 5 : W.dim === -1 ? 10 : 30); }
}
function finishEat() {
  const h = PL.held(); USE.kind = null; USE.t = 0; R.hand.eat = 0;
  if (!h) return;
  const d = ITEMS[h.id];
  if (typeof ADVT !== 'undefined' && (d.food || d.drink)) ADVT.ate(h.id);
  if (d.drink) { drinkPotion(h); return; }
  if (h.id === IID.milk_bucket) { clearEffects(PL); INV.slots[INV.sel] = creative() ? h : { id: IID.bucket, n: 1 }; play('burp'); return; }
  if (!d.food) return;
  PL.food = Math.min(20, PL.food + d.food[0]); PL.sat = Math.min(PL.food, PL.sat + d.food[0] * d.food[1] / d.food[0] * 1);
  if (h.stew) addEffect(PL, h.stew[0], h.stew[1], 0); // suspicious stew
  PL.sat = Math.min(PL.food, PL.sat);
  if (d.cures && PL.eff && PL.eff[d.cures]) { delete PL.eff[d.cures]; UI.hudDirty = true; }
  if (d.eff) for (const [k, dur, lv, ch] of d.eff) if (ch == null || Math.random() < ch) addEffect(PL, k, dur, lv);
  if (d.chorusTp) chorusTeleport();
  if (h.id === IID.rotten_flesh && Math.random() < 0.8) PL.exh += 4;
  play('burp');
  if (!creative()) { h.n--; if (h.n <= 0) INV.slots[INV.sel] = d.leaves ? { id: IID[d.leaves], n: 1 } : null; else if (d.leaves) INV.add({ id: IID[d.leaves], n: 1 }); }
  UI.hudDirty = true;
}
function onUsePress() {
  if (offhandUse(onUsePress)) return; // the off hand takes the click when the main hand has nothing to do
  const h = PL.held(), d = h && ITEMS[h.id];
  if (PL.sleeping) return;
  // a creature aimed at comes before eating (Java's Player.interactOn, then the item's own use): fish fed to a cat, wheat
  // to a cow, a bucket of milk taken from a cow, though the player is hungry; when it takes nothing, the food is eaten
  if (d && (d.food || d.drink || h.id === IID.milk_bucket) && TARGET && TARGET.type === 'ent') { USE.acted = false; useItem(true); if (USE.acted) { USE.kind = 'place'; return; } }
  // eat / drink
  const plantBerries = d && h.id === IID.glow_berries && TARGET && TARGET.type === 'block' && (TARGET.ny === -1 || TARGET.id === BID.cave_vines); // aimed at a ceiling: plant instead of eating
  if (d && d.drink) { if (!(TARGET && TARGET.type === 'block' && (TARGET.id === BID.cauldron && h.id === POTION.water.items.potion || interactBlock(TARGET, true)))) { USE.kind = 'eat'; USE.t = 0; } return; }
  if (d && !plantBerries && (d.food || h.id === IID.milk_bucket) && (PL.food < 20 || d.always || creative() || h.id === IID.milk_bucket || PL.difficulty === 0)) {
    if (!(TARGET && TARGET.type === 'block' && interactBlock(TARGET, true))) { USE.kind = 'eat'; USE.t = 0; return; }
  }
  if (d && h.id === IID.bow) { if (creative() || arrowSlot() >= 0) { USE.kind = 'bow'; USE.t = 0; } return; }
  if (d && h.id === IID.shield) { if (!(PL.shieldCd > 0)) { USE.kind = 'shield'; USE.t = 0; } return; }
  if (d && h.id === IID.crossbow) { if (h.ch) crossbowFire(h); else if (creative() || arrowSlot() >= 0) { USE.kind = 'crossbow'; USE.t = 0; } return; }
  if (d && h.id === IID.trident) { USE.kind = 'trident'; USE.t = 0; return; }
  if (d && h.id === IID.spyglass) { USE.kind = 'spy'; return; }
  USE.kind = 'place';
  useItem(true);
}
function onUseRelease() {
  if (USE.kind === 'bow') {
    const charge = Math.min(1, USE.t / 20), f = (charge * charge + charge * 2) / 3;
    if (f >= 0.1) {
      const [dx, dy, dz] = lookDir(); const v = f * 3;
      const bowSt = PL.held(), pw = enchLv(bowSt, 'power');
      const ai = arrowSlot(), ast = ai >= 0 ? INV.slots[ai] : null;
      const [ax, ay, az] = projVel(dx, dy, dz, v, 1, true); const arr = shootArrow(PL.x + dx * 0.4, PL.y + PL.eyeH - 0.1, PL.z + dz * 0.4, ax, ay, az, PL, 2 * (pw ? 1 + 0.25 * (pw + 1) : 1));
      if (ast && ITEMS[ast.id].tipped != null) { arr.potion = ITEMS[ast.id].tipped; arr.item = ast.id; }
      arr.flame = enchLv(bowSt, 'flame') > 0; arr.punch = enchLv(bowSt, 'punch'); arr.crit = charge >= 1; // a fully drawn bow's arrow is critical
      if (!creative()) { if (ast && (!enchLv(bowSt, 'infinity') || ast.id !== IID.arrow)) { ast.n--; if (!ast.n) INV.slots[ai] = null; } else if (enchLv(bowSt, 'infinity')) arr.noPickup = true; damageItem(INV.slots, INV.sel, 1); }
    }
  }
  if (USE.kind === 'crossbow' && PL.held() && PL.held().id === IID.crossbow) crossbowRelease(PL.held());
  if (USE.kind === 'trident' && PL.held() && PL.held().id === IID.trident) tridentRelease(PL.held());
  if (USE.kind === 'eat') R.hand.eat = 0;
  USE.kind = null; USE.t = 0; R.hand.bow = 0; R.hand.spy = false; R.hand.eat = 0; offUnswap();
}
function interactBlock(t, dry) {
  if (PL.sneaking && PL.held()) return false;
  const { x, y, z, id, m } = t;
  if (isHive(id)) { const h = PL.held(); if ((m >> 2) >= 5 && h && (h.id === IID.glass_bottle || h.id === IID.shears)) { if (!dry) hiveUse(t, h); return true; } return false; }
  if (id === BID.sweet_berry_bush && (m & 3) >= 2 && !(PL.held() && PL.held().id === IID.bone_meal)) { if (!dry) berryUse(t); return true; }
  { const r = blocks6Use(t, PL.held(), dry); if (r !== null) return r; }
  if (id === BID.dragon_egg && PL.mode !== 'spectator') { if (!dry) { dragonEggTeleport(x, y, z); swing(); } return true; } // (Java: using the egg sends it off too)
  switch (id) {
    case 198: case 246: { const cd = S.candleOf(id, m); if (!cd || !cd.lit || PL.held()) return false; if (!dry) { setBlock(x, y, z, ...S.candleBlock(cd.c, cd.n, 0)); play('fizz', { vol: 0.4 }); } return true; }
    case BID.cauldron: { // buckets fill and empty it (water, lava, powder snow)
      const h = PL.held(), lv = m & 3, k = (m >> 2) & 3; if (!h) return false;
      const FILL = { [IID.water_bucket]: 0, [IID.lava_bucket]: 1, [IID.powder_snow_bucket]: 2 }, OUT = [IID.water_bucket, IID.lava_bucket, IID.powder_snow_bucket];
      if (FILL[h.id] != null) { if (!dry) { setMeta(x, y, z, 3 | (FILL[h.id] << 2)); if (!creative()) INV.slots[INV.sel] = { id: IID.bucket, n: 1 }; play('splash'); } return true; }
      if (h.col != null && lv > 0 && k === 0) { if (!dry) { delete h.col; setMeta(x, y, z, lv - 1 ? (m & ~3) | (lv - 1) : 0); play('splash', { vol: 0.5 }); UI.hudDirty = true; } return true; } // dyed leather is washed out
      if (h.id === IID.bucket && lv === 3) { if (!dry) { setMeta(x, y, z, 0); const it = { id: OUT[k], n: 1 }; if (!creative()) { consume(); if (!PL.held()) INV.slots[INV.sel] = it; else if (INV.add(it)) dropStack(PL.x, PL.y + 1, PL.z, it); } play('splash'); } return true; }
      return false;
    }
    case BID.flower_pot: { const h = PL.held(); if (m ? h : !(h && S.POT_PLANTS.some(p => p && IID[p[0]] === h.id))) return false; if (!dry) potUse(t, h); return true; }
    case BID.loom: if (!dry) UI.openScreen('loom', { x, y, z }); return true;
    case BID.campfire: case BID.soul_campfire: { const h = PL.held(); if (dry) return !!(h && (campfireFood(h.id) || (ITEMS[h.id].tool && ITEMS[h.id].tool.type === S.TOOL.SHOVEL && (m & 4)) || ((h.id === IID.flint_and_steel || h.id === IID.fire_charge) && !(m & 4)))); return campfireUse(x, y, z, m, h); }
    case BID.bell: if (!dry) ringBell(x, y, z); return true;
    case BID.jukebox: { const h = PL.held(), t = getTile(x, y, z); if (dry) return !!((t && t.items && t.items[0]) || (h && ITEMS[h.id].disc)); return jukeboxUse(x, y, z, h); }
    case BID.beacon: if (!dry) { if (!getTile(x, y, z)) setTile(x, y, z, { type: 'beacon' }); UI.openScreen('beacon', { x, y, z }); } return true;
    case BID.brewing_stand: if (!dry) { if (!getTile(x, y, z)) setTile(x, y, z, newBrewing()); UI.openScreen('brewing', { x, y, z }); } return true;
    case BID.crafting_table: if (!dry) UI.openScreen('craft', { x, y, z }); return true;
    case BID.enchanting_table: if (!dry) UI.openScreen('enchant', { x, y, z }); return true;
    case BID.blast_furnace: case BID.smoker: if (!dry) { if (!getTile(x, y, z)) setTile(x, y, z, newFurnace(BLOCKS[id].furnace)); UI.openScreen('furnace', { x, y, z }); } return true;
    case BID.barrel: if (!dry) { if (!getTile(x, y, z)) setTile(x, y, z, { type: 'chest', items: new Array(27).fill(null) }); UI.openScreen('chest', { x, y, z, title: '통' }); play('door', { vol: 0.4 }); } return true;
    case BID.hopper: if (!dry) { if (!getTile(x, y, z)) setTile(x, y, z, { type: 'hopper', items: new Array(5).fill(null), cd: 0 }); UI.openScreen('hopper', { x, y, z }); } return true;
    case BID.dispenser: case BID.dropper: if (!dry) { if (!getTile(x, y, z)) setTile(x, y, z, { type: 'dispenser', items: new Array(9).fill(null) }); UI.openScreen('dispenser', { x, y, z, title: BLOCKS[id].name }); } return true;
    case BID.daylight_detector: if (!dry) { setMeta(x, y, z, m ^ 16); if (!getTile(x, y, z)) setTile(x, y, z, { type: 'daylight' }); play('click'); } return true;
    case BID.oak_trapdoor: if (((m >> 4) & 15) === 8) return false; if (!dry) { setMeta(x, y, z, m ^ 4); play('door', { vol: 0.6 }); } return true; // iron trapdoors only open with redstone
    case BID.note_block: if (!dry) { const tile = getTile(x, y, z) || { type: 'note', n: 0 }; tile.n = ((tile.n || 0) + 1) % 25; setTile(x, y, z, tile); playNote(x, y, z, tile.n); } return true;
    case BID.comparator: if (!dry) { setMeta(x, y, z, m ^ 4); play('click', { pitch: 0.55 }); rsMark(x, y, z); } return true;
    case BID.composter: { const h = PL.held(); if (!dry) composterUse(x, y, z, m, h); return true; }
    case BID.grindstone: if (!dry) UI.openScreen('grindstone', { x, y, z }); return true;
    case BID.stonecutter: if (!dry) UI.openScreen('stonecutter', { x, y, z }); return true;
    case BID.cartography_table: if (!dry) UI.openScreen('cartography', { x, y, z }); return true;
    case BID.furnace: case BID.lit_furnace: if (!dry) { if (!getTile(x, y, z)) setTile(x, y, z, newFurnace()); UI.openScreen('furnace', { x, y, z }); } return true;
    case BID.trapped_chest: if (!dry && !catBlocksChest(x, y, z)) openChest(x, y, z, true); return true;
    case BID.chest: if (!dry && !catBlocksChest(x, y, z)) { piglinAnger(x, y, z); openChest(x, y, z, false); } return true;
    case BID.iron_door: return false;
    case BID.oak_door: if (!dry) { const oy = m & 8 ? -1 : 1; setMeta(x, y, z, m ^ 4); if (getBlock(x, y + oy, z) === id) setMeta(x, y + oy, z, getMeta(x, y + oy, z) ^ 4); play('door'); } return true;
    case BID.red_bed: if (!dry) trySleep(x, y, z); return true;
    case BID.lever: case BID.stone_button: case BID.repeater: if (!dry) useSwitch(x, y, z, id, m); return true;
    case BID.anvil: if (!dry) UI.openScreen('anvil', { x, y, z }); return true;
    case BID.smithing_table: if (!dry) UI.openScreen('smithing', { x, y, z }); return true;
    case BID.end_portal_frame: { const h = PL.held(); if (h && h.id === IID.ender_eye && !(m & 4)) { if (!dry) { setMeta(x, y, z, m | 4); consume(); play('portal', { vol: 0.4 }); checkEndPortal(x, y, z); } return true; } return false; }
    case BID.tnt: { const h = PL.held(); if (h && h.id === IID.flint_and_steel) { if (!dry) { setBlock(x, y, z, 0); primeTNT(x, y, z); damageItem(INV.slots, INV.sel, 1); } return true; } return false; }
  }
  return false;
}
// beds (Java's BedBlock / ServerPlayerEntity.trySleep): meta & 3 the facing, & 4 the head half
// two chests of a kind facing the same way side by side make one large chest (Java): a chest placed beside a single one joins
// it (not while sneaking), and the pair is kept in the blocks (meta 4: the other half is to the left as seen from the front,
// 8: to the right), so a third chest beside a large one stays single. Each half keeps its own 27 slots.
function chestLeftOf(x, y, z) { const d = DIRS[getMeta(x, y, z) & 3]; return [-d[2], d[0]]; }
function chestPair(x, y, z) {
  const b = getBlock(x, y, z); if (b !== BID.chest && b !== BID.trapped_chest) return null;
  const m = getMeta(x, y, z), f = m & 3, L = chestLeftOf(x, y, z), side = m & 4 ? 1 : m & 8 ? -1 : 0; if (!side) return null;
  const px = x + L[0] * side, pz = z + L[1] * side, pm = getMeta(px, y, pz);
  if (getBlock(px, y, pz) !== b || (pm & 3) !== f || !(pm & (side > 0 ? 8 : 4))) return null;
  return side > 0 ? { left: [px, y, pz], right: [x, y, z] } : { left: [x, y, z], right: [px, y, pz] };
}
function chestJoin(x, y, z) {
  const b = getBlock(x, y, z), f = getMeta(x, y, z) & 3, L = chestLeftOf(x, y, z);
  for (const side of [1, -1]) { const px = x + L[0] * side, pz = z + L[1] * side, pm = getMeta(px, y, pz);
    if (getBlock(px, y, pz) !== b || (pm & 3) !== f || chestPair(px, y, pz)) continue;
    setMeta(px, y, pz, (pm & ~12) | (side > 0 ? 8 : 4)); setMeta(x, y, z, (getMeta(x, y, z) & ~12) | (side > 0 ? 4 : 8)); return; }
}
// a cat sitting on the chest (or on its other half) keeps it shut
function catBlocksChest(x, y, z) { if (typeof catOnChest !== 'function') return false; const pr = chestPair(x, y, z); return (pr ? [pr.left, pr.right] : [[x, y, z]]).some(([a, b, c]) => catOnChest(a, b, c)); }
function openChest(x, y, z, trapped) {
  const pr = chestPair(x, y, z), parts = pr ? [pr.left, pr.right] : [[x, y, z]];
  for (const [a, b, c] of parts) { if (!getTile(a, b, c)) setTile(a, b, c, { type: 'chest', items: new Array(27).fill(null) }); if (trapped) { setMeta(a, b, c, getMeta(a, b, c) | 32); rsNotify(a, b, c); rsNotify(a, b - 1, c); } }
  const [a, b, c] = parts[0];
  UI.openScreen('chest', pr ? { x: a, y: b, z: c, pair: pr.right, title: trapped ? '큰 덫 상자' : '큰 상자' } : { x, y, z, title: trapped ? '덫 상자' : undefined });
}
function bedParts(x, y, z) { const m = getMeta(x, y, z), d = DIRS[m & 3], s = (m & 4) ? -1 : 1; const o = [x + d[0] * s, y, z + d[2] * s]; return m & 4 ? { head: [x, y, z], foot: o, f: m & 3 } : { head: o, foot: [x, y, z], f: m & 3 }; }
// where someone getting out of a bed stands: a free spot around it with a floor (BedBlock.findWakeUpPosition), or on top
function bedWakeSpot(x, y, z) {
  const { head, foot } = bedParts(x, y, z), free = (cx, cy, cz) => !SOLID[getBlock(cx, cy, cz)] && !SOLID[getBlock(cx, cy + 1, cz)] && !FLUID[getBlock(cx, cy, cz)];
  for (const [bx, by, bz] of [head, foot]) for (const dy of [0, -1, 1]) for (const [dx, dz] of [[0, -1], [-1, 0], [0, 1], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cx = bx + dx, cy = by + dy, cz = bz + dz; if (getBlock(cx, cy, cz) === BID.red_bed) continue;
    if (free(cx, cy, cz) && SOLID[getBlock(cx, cy - 1, cz)]) return [cx + .5, cy, cz + .5];
  }
  return [head[0] + .5, head[1] + 0.5625, head[2] + .5];
}
function trySleep(x, y, z) {
  if (W.dim !== 0) { setBlock(x, y, z, 0); explode(x + .5, y + .5, z + .5, 5, true); return; } // beds explode outside the Overworld
  const { head, foot } = bedParts(x, y, z), t = ((W.time % 24000) + 24000) % 24000;
  const near = ([bx, by, bz]) => Math.abs(PL.x - (bx + .5)) <= 3 && Math.abs(PL.y - by) <= 2 && Math.abs(PL.z - (bz + .5)) <= 3;
  if (!near(head) && !near(foot)) { UI.flash('침대가 너무 멀리 있어 쉴 수 없습니다'); return; }
  if (OPQ[getBlock(head[0], head[1] + 1, head[2])] && SOLID[getBlock(head[0], head[1] + 1, head[2])]) { UI.flash('침대가 막혀 있습니다'); return; }
  const taken = ENT.some(e => e.kind === 'mob' && !e.dead && e.sleeping && Math.floor(e.x) === head[0] && Math.floor(e.z) === head[2] && Math.abs(e.y - head[1]) < 1.5) || (typeof MP !== 'undefined' && MP.on && [...MP.peers.values()].some(p => p.s && p.s.sleep && p.s.dim === W.dim && Math.floor(p.s.x) === head[0] && Math.floor(p.s.z) === head[2] && Math.abs(p.s.y - head[1]) < 1.5));
  if (taken) { UI.flash('이 침대는 사용 중입니다'); return; }
  const sp = [head[0], head[1] + 1, head[2]]; if (!PL.spawn || PL.spawnDim !== 0 || PL.spawn.join() !== sp.join()) UI.flash('리스폰 지점이 설정되었습니다');
  PL.spawn = sp; PL.spawnDim = 0; PL.spawnBed = true;
  if (t < 12542 || t > 23460) { if (W.thunder < 0.5) { UI.flash('밤이나 뇌우 때만 잘 수 있어요'); return; } } // plain rain is not enough (Java)
  if (!creative() && ENT.some(e => e.kind === 'mob' && !e.dead && e.def.hostile && Math.abs(e.x - (head[0] + .5)) < 8 && Math.abs(e.y - head[1]) < 5 && Math.abs(e.z - (head[2] + .5)) < 8)) { UI.flash('주변에 몬스터가 있어 잠들 수 없어요'); return; }
  if (PL.riding) dismount();
  PL.sleeping = 1; PL.bedAt = head; PL.x = head[0] + .5; PL.z = head[2] + .5; PL.y = head[1] + 0.5625; PL.vx = PL.vy = PL.vz = 0; PL.fallDist = 0; advGrant('adventure/sleep_in_bed'); stat('sleep_in_bed'); if (W.meta && W.meta.stats) W.meta.stats.c.time_since_rest = 0;
}
// getting out: sneaking, being hurt, the bed going, or the morning coming while others are still up
function wakeUp(msg) {
  if (!PL.sleeping) return; const b = PL.bedAt; PL.sleeping = 0; PL.bedAt = null;
  if (b && getBlock(b[0], b[1], b[2]) === BID.red_bed) { const w = bedWakeSpot(b[0], b[1], b[2]); PL.x = w[0]; PL.y = w[1]; PL.z = w[2]; } else PL.y = Math.max(PL.y, Math.floor(PL.y) + 0.6);
  PL.px = PL.x; PL.py = PL.y; PL.pz = PL.z; PL.vx = PL.vy = PL.vz = 0; if (msg) UI.flash(msg);
}
const BLAST_OK = id => { const k = ITEMS[id].key; return k.startsWith('raw_') || k.endsWith('_ore') || k.startsWith('iron_') || k.startsWith('golden_') || k === 'ancient_debris'; };
function newFurnace(kind) { return { type: 'furnace', kind: kind || null, items: [null, null, null], burn: 0, burnMax: 0, cook: 0, xp: 0 }; }
// composter: compostable items raise the level; at 8 it yields bone meal
const COMPOST = { wheat_seeds: 0.3, beetroot_seeds: 0.3, pumpkin_seeds: 0.3, melon_seeds: 0.3, short_grass: 0.3, oak_leaves: 0.3, spruce_leaves: 0.3, birch_leaves: 0.3, jungle_leaves: 0.3, acacia_leaves: 0.3, dark_oak_leaves: 0.3, oak_sapling: 0.3, spruce_sapling: 0.3, birch_sapling: 0.3,
  vine: 0.5, melon_slice: 0.5, sugar_cane: 0.5, cactus: 0.5, apple: 0.65, carrot: 0.65, potato: 0.65, beetroot: 0.65, wheat: 0.65, fern: 0.65, dandelion: 0.65, poppy: 0.65, pumpkin: 0.65, lily_pad: 0.65, brown_mushroom: 0.65, red_mushroom: 0.65,
  baked_potato: 0.85, bread: 0.85, cookie: 0.85, hay_block: 0.85, pumpkin_pie: 1 };
function composterUse(x, y, z, m, h) {
  if ((m & 15) >= 8) { setMeta(x, y, z, 0); dropItem(x + .5, y + 1, z + .5, IID.bone_meal, 1); play('pop'); return; }
  const c = h && COMPOST[ITEMS[h.id].key]; if (!c) return;
  consume(); swing();
  if (Math.random() < c) { const lv = (m & 15) + 1; setMeta(x, y, z, lv); for (let i = 0; i < 6; i++) R.simpleParticle(x + .3 + Math.random() * .4, y + 1, z + .3 + Math.random() * .4, [0.3, 0.8, 0.2], { kind: 'happy', size: 0.08, vy: 0.5 }); }
  play('place', { mat: 'grass', vol: 0.6 });
}
function playNote(x, y, z, n) { const b = getBlock(x, y - 1, z), inst = b === BID.sand || b === BID.gravel ? 'snare' : OPQ[b] && BLOCKS[b].tool === S.TOOL.PICK ? 'bass' : 'harp'; play('note', { pitch: Math.pow(2, (n - 12) / 12), inst }); R.simpleParticle(x + .5, y + 1.2, z + .5, [n / 24, 1 - n / 24, 0.5], { kind: 'note', size: 0.2, vy: 0.5, grav: 0, life: 0.6 }); }
// horizontal facing of the player: 0 north (-z), 1 east, 2 south, 3 west
function facingDir() { const a = ((PL.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return [0, 3, 2, 1][Math.round(a / (Math.PI / 2)) % 4]; }
function entityBlocks(x, y, z) {
  if (x + 1 > PL.x - PL.w && x < PL.x + PL.w && z + 1 > PL.z - PL.w && z < PL.z + PL.w && y + 1 > PL.y && y < PL.y + PL.h && !spectator()) return true;
  for (const e of ENT) if (e.kind === 'mob' && !e.dead && x + 1 > e.x - e.w && x < e.x + e.w && z + 1 > e.z - e.w && z < e.z + e.w && y + 1 > e.y && y < e.y + e.h) return true;
  return false;
}
function consume(n = 1) { const h0 = PL.held(); if (h0) statOf('used', h0.id); if (creative()) return; const h = PL.held(); if (!h) return; h.n -= n; if (h.n <= 0) INV.slots[INV.sel] = null; UI.hudDirty = true; }
function useItem(first) {
  USE.placeCd = 4;
  const t = TARGET, h = PL.held(), d = h && ITEMS[h.id];
  if (d && h.id === IID.map && !(t && t.type === 'block' && interactBlock(t, true))) { useEmptyMap(); return; }
  if (first && items6Use(t, h, d)) return;
  // armour, the elytra, a head or a carved pumpkin in hand, right-clicked: put on, and what was worn there comes to the
  // hand in its place (Java's Equipable.swapWithEquipmentSlot: not off a curse of binding outside creative, not for the
  // very same item; in creative the held one stays and is copied on). A block that does something on a click, or a
  // creature, comes first.
  const wearSlot = d ? (d.armor ? d.armor.slot : typeof isHeadwear === 'function' && isHeadwear(h.id) ? 0 : -1) : -1;
  if (first && wearSlot >= 0 && (d.armor || !t) /* (a head or pumpkin aimed at a block is placed) */ && !(t && t.type === 'ent') && !(t && t.type === 'block' && interactBlock(t, true))) {
    const worn = INV.armor[wearSlot], same = worn && JSON.stringify({ ...worn, n: 1 }) === JSON.stringify({ ...h, n: 1 });
    if (!same && !(worn && !creative() && enchLv(worn, 'binding_curse'))) {
      INV.armor[wearSlot] = { ...h, n: 1 };
      if (creative()) { if (worn) INV.slots[INV.sel] = worn; }
      else if (h.n > 1) { h.n--; if (worn) INV.giveOrDrop(worn); }
      else INV.slots[INV.sel] = worn || null;
      play('place', { mat: d.armor && (d.armor.mat === 'leather' || d.elytra) ? 'wool' : d.armor ? 'metal' : 'stone', vol: 0.7 }); swing(); UI.hudDirty = true; return; } }
  if (d && h.id === IID.goat_horn && !(t && t.type === 'block' && interactBlock(t, true)) && !(t && t.type === 'ent')) { if (first && !(PL.hornT > performance.now())) { PL.hornT = performance.now() + 7000; play('goat_horn'); swing(); UI.flash('염소 뿔을 불었습니다'); } else if (first) UI.flash('염소 뿔을 다시 불려면 잠시 기다리세요'); return; } // 7 seconds between calls (Java)
  if (d && d.egg && MOBDEF[d.egg] && t) {
    if (t.type === 'ent' && t.e.kind === 'mob' && t.e.type === d.egg) { const b = spawnMob(d.egg, t.e.x, t.e.y, t.e.z, { baby: true }); if (b) b.baby = true; }
    else if (t.type === 'block' && t.id === BID.spawner) { const tile = getTile(t.x, t.y, t.z); if (tile) { tile.mob = d.egg; tile.delay = 200; } else setTile(t.x, t.y, t.z, { type: 'spawner', mob: d.egg, delay: 200 }); }
    else if (t.type === 'block') { const x = t.x + t.nx, y = t.y + t.ny, z = t.z + t.nz; spawnMob(d.egg, x + .5, y, z + .5); }
    else return;
    if (!creative()) consume(); swing(); return;
  }
  if (t && t.type === 'ent') {
    const e = t.e;
    if (e.kind === 'frame') { frameUse(e, h); return; }
    if (e.kind === 'armor_stand') { const [, ldy] = lookDir(); standUse(e, h, PL.y + PL.eyeH + ldy * t.t); return; }
    if (e.kind === 'boat') { if (!PL.sneaking) mount(e); return; }
    if (e.kind === 'minecart') { cartUse(e, h); return; }
    if (d && h.id === IID.water_bucket && MOB_BUCKET[e.type] && !e.dead) {
      removeEnt(e); const it = { id: IID[MOB_BUCKET[e.type]], n: 1, v: e.variant || 0 }; ADVT.bucketed(MOB_BUCKET[e.type]);
      if (creative()) { if (INV.add(it)) dropStack(PL.x, PL.y + 1, PL.z, it); } else INV.slots[INV.sel] = it;
      play('splash'); swing(); UI.hudDirty = true; return;
    }
    if (e.kind === 'mob' && mobInteract(e, h, d)) return;
    if (e.type === 'villager' && (e.prof === 'none' || e.prof === 'nitwit') && !e.baby && !(d && h.id === IID.name_tag)) { play('hmm', { pitch: 0.7 }); swing(); return; } // no job, no trades: it shakes its head
    if (e.type === 'villager' && !(d && h.id === IID.name_tag)) { if (e.baby || e.prof === 'none' || e.prof === 'nitwit' || e.sleeping) { e.shake = 40; play('hmm', { pitch: 0.7 }); return; } UI.openScreen('trade', { e }); e.trading = true; play('hmm'); return; } // (Java: a child, a jobless villager or a nitwit shakes its head)
    if (e.kind !== 'mob') return;
    if (d && h.id === IID.name_tag && h.name && !e.def.boss) { e.name = String(h.name).slice(0, 50); e.persistent = true; consume(); swing(); play('pop', { vol: 0.4 }); return; } // a renamed name tag names the mob (and keeps it from despawning)
    if (d && h.id === IID.shears && e.type === 'sheep' && !e.sheared && !e.baby) { setSheared(e); dropItem(e.x, e.y + 1, e.z, BID.white_wool, 1 + Math.floor(Math.random() * 3)); damageItem(INV.slots, INV.sel, 1); swing(); return; }
    if (d && h.id === IID.bucket && (e.type === 'cow' || e.type === 'goat') && !e.baby) { consume(); INV.add({ id: IID.milk_bucket, n: 1 }) && dropItem(PL.x, PL.y + 1, PL.z, IID.milk_bucket, 1); swing(); return; }
    if (d && e.def.food && isFood(e.def, h.id) && !e.baby && e.love <= 0 && (!e.def.tameFirst || e.owner === 'player')) { e.love = 600; consume(); if (h.id === IID.tropical_fish_bucket && !creative()) INV.slots[INV.sel] = { id: IID.water_bucket, n: 1 }; for (let i = 0; i < 5; i++) R.simpleParticle(e.x, e.y + e.h + .3, e.z, [1, 0.3, 0.4], { kind: 'heart', size: 0.15, vy: 1, grav: 0 }); swing(); return; }
    return;
  }
  if (t && t.type === 'block') {
    if (first && interactBlock(t, false)) { swing(); vibrate(t.x + .5, t.y + .5, t.z + .5); return; }
    if (d && (h.id === IID.item_frame || h.id === IID.glow_item_frame)) { placeFrame(t, h.id === IID.glow_item_frame); return; }
    if (d && h.id === IID.painting) { placePainting(t); return; }
    if (d && h.id === IID.armor_stand) { if (t.ny === 1 && !SOLID[getBlock(t.x, t.y + 1, t.z)]) { spawnArmorStand(t.x + .5, t.y + 1, t.z + .5, Math.round(PL.yaw / (Math.PI / 4)) * Math.PI / 4 + Math.PI); consume(); swing(); play('place', { mat: 'wood' }); } return; }
    if (d && d.place === BID.banner) { placeBanner(t, h); return; }
    if (first && lushUse(t, h, d)) return;
    if (first && oceanUse(t, h, d)) return;
    if (first && biomeUse(t, h, d)) return;
    if (first && d && bottleUse(t, h)) return;
    const { x, y, z, id } = t;
    if (d) {
      // candles: stack up to four of the same colour, or light one with flint and steel
      const cdT = S.candleOf(id, t.m);
      if (d.candle != null && cdT && cdT.c === d.candle && cdT.n < 4) { setBlock(x, y, z, ...S.candleBlock(cdT.c, cdT.n + 1, cdT.lit)); consume(); play('place', { mat: 'wool' }); swing(); return; }
      if (d.candle != null && id === BID.cake && t.m === 0 && t.ny === 1) { setBlock(x, y, z, BID.candle_cake, d.candle + 1); consume(); play('place', { mat: 'wool' }); swing(); return; } // a candle on an uneaten cake
      if (d.candle != null) { placeCandle(t, d.candle); return; }
      if (cdT && !cdT.lit && (h.id === IID.flint_and_steel || h.id === IID.fire_charge) && !FLUID[getBlock(x, y + 1, z)]) { setBlock(x, y, z, ...S.candleBlock(cdT.c, cdT.n, 1)); play('ignite'); if (h.id === IID.fire_charge) consume(); else damageItem(INV.slots, INV.sel, 1); swing(); return; }
      // copper (1.17): honeycomb waxes it (no more oxidation), an axe scrapes the wax off before any oxidation
      if (h.id === IID.honeycomb && BLOCKS[id].wax && !(t.m & BLOCKS[id].wax)) { setMeta(x, y, z, t.m | BLOCKS[id].wax); for (let i = 0; i < 8; i++) R.simpleParticle(x + Math.random(), y + 1.05, z + Math.random(), [1, 0.7, 0.2], { size: 0.08, vy: 0.5 }); consume(); advGrant('husbandry/wax_on'); play('place', { mat: 'wool' }); swing(); return; }
      const tool = d.tool;
      if (tool && tool.type === S.TOOL.AXE && BLOCKS[id].wax && (t.m & BLOCKS[id].wax)) { setMeta(x, y, z, t.m & ~BLOCKS[id].wax); for (let i = 0; i < 8; i++) R.simpleParticle(x + Math.random(), y + 1.05, z + Math.random(), [1, 1, 1], { size: 0.08, vy: 0.5 }); damageItem(INV.slots, INV.sel, 1); swing(); advGrant('husbandry/wax_off'); return; }
      if (tool && tool.type === S.TOOL.HOE && id === BID.coarse_dirt && t.ny !== -1 && getBlock(x, y + 1, z) === 0) { setBlock(x, y, z, 3); play('place', { mat: 'gravel' }); damageItem(INV.slots, INV.sel, 1); swing(); return; } // coarse dirt is tilled to dirt first (Java)
      if (tool && tool.type === S.TOOL.HOE && (id === 2 || id === 3 || id === BID.dirt_path) && t.ny !== -1 && getBlock(x, y + 1, z) === 0) { setBlock(x, y, z, BID.farmland); play('place', { mat: 'gravel' }); damageItem(INV.slots, INV.sel, 1); swing(); return; }
      if (tool && tool.type === S.TOOL.SHOVEL && t.ny !== -1 && [2, 3, BID.podzol, BID.mycelium, BID.coarse_dirt, BID.rooted_dirt].includes(id) && !getBlock(x, y + 1, z)) { setBlock(x, y, z, BID.dirt_path); play('place', { mat: 'gravel' }); damageItem(INV.slots, INV.sel, 1); swing(); return; } // a shovel makes a path (Java: not from below, nothing on top)
      if (tool && tool.type === S.TOOL.AXE && STRIP()[id] != null) { // axes strip logs, wood, stems and hyphae (the axis / kind stays)
        const to = STRIP()[id]; setBlock(x, y, z, to, id === BID.wood ? t.m : t.m & 3); play('place', { mat: 'wood' }); swing(); if (!creative()) damageItem(INV.slots, INV.sel, 1); return;
      }
      if (tool && tool.type === S.TOOL.AXE && BLOCKS[id].scrape) { setBlock(x, y, z, BLOCKS[id].scrape, BLOCKS[id].wax ? t.m : 0); for (let i = 0; i < 8; i++) R.simpleParticle(x + Math.random(), y + 1.05, z + Math.random(), [0.9, 0.9, 0.9], { size: 0.08, vy: 0.5 }); damageItem(INV.slots, INV.sel, 1); swing(); return; }
      if (h.id === IID.bone_meal) { if (boneMeal(x, y, z, id)) { consume(); swing(); } return; }
      if (h.id === IID.flint_and_steel || h.id === IID.fire_charge) {
        const px = x + t.nx, py = y + t.ny, pz = z + t.nz, cur = getBlock(px, py, pz);
        if (id === BID.tnt) return;
        if (cur && !REPL[cur]) return;
        if (!tryLightPortal(px, py, pz)) { if (!SOLID[getBlock(px, py - 1, pz)] && !N6.some(([a, b2, c]) => BLOCKS[getBlock(px + a, py + b2, pz + c)].log)) return; setBlock(px, py, pz, BID.fire); }
        play(h.id === IID.fire_charge ? 'fireball' : 'ignite'); if (h.id === IID.fire_charge) consume(); else damageItem(INV.slots, INV.sel, 1); swing(); return;
      }
      if (h.id === IID.oak_boat) { if (useBoat(t, 'oak')) { consume(); swing(); } return; }
      if (h.id === IID.ender_pearl) { throwItem(h.id); USE.placeCd = 20; return; }
      if (h.id === IID.end_crystal) { if (placeEndCrystal(t)) { consume(); swing(); } return; }
      if (h.id === IID.ender_eye) { if (throwEye()) consume(); swing(); return; }
      if (h.id === IID.bucket) { if (FLUID[id] && getMeta(x, y, z) === 0) { setBlock(x, y, z, 0); consume(); const it = { id: id === 27 ? IID.water_bucket : IID.lava_bucket, n: 1 }; if (creative()) {} else if (!PL.held()) INV.slots[INV.sel] = it; else if (INV.add(it)) dropStack(PL.x, PL.y + 1, PL.z, it); play('splash'); swing(); } else if (id === BID.powder_snow) { setBlock(x, y, z, 0); consume(); const it = { id: IID.powder_snow_bucket, n: 1 }; if (!PL.held()) INV.slots[INV.sel] = it; else INV.add(it); swing(); } return; }
      if (h.id === IID.water_bucket || h.id === IID.lava_bucket || h.id === IID.powder_snow_bucket || BUCKET_MOB[h.id]) {
        const [px, py, pz] = REPL[id] && !FLUID[id] ? [x, y, z] : [x + t.nx, y + t.ny, z + t.nz];
        const cur = getBlock(px, py, pz); if (cur && !REPL[cur] && !FLUID[cur]) return;
        const fl = h.id === IID.lava_bucket ? 28 : h.id === IID.powder_snow_bucket ? BID.powder_snow : 27;
        if (fl === 27 && W.dim === -1) { if (!creative()) INV.slots[INV.sel] = { id: IID.bucket, n: 1 }; play('fizz', { vol: 0.6 }); swing(); for (let k = 0; k < 8; k++) R.simpleParticle(px + Math.random(), py + Math.random(), pz + Math.random(), [0.8, 0.8, 0.8], { kind: 'smoke', vy: 0.6, grav: 0, size: 0.12, life: 0.8 }); return; } // water boils away in the Nether (fish too)
        setBlock(px, py, pz, fl, 0); schedule(px, py, pz, 1);
        if (BUCKET_MOB[h.id]) { const m = spawnMob(BUCKET_MOB[h.id], px + .5, py + .1, pz + .5, { variant: h.v || 0, fromBucket: true }); if (m) m.persistent = true; } // released fish never despawn
        if (!creative()) INV.slots[INV.sel] = { id: IID.bucket, n: 1 };
        play('splash'); swing(); return;
      }
      if (h.id === IID.snowball || h.id === IID.egg || h.id === IID.experience_bottle || d.splash || d.lingering) { throwItem(h.id); return; }
      if (h.id === IID.fishing_rod) { useRod(); return; }
      if (d.cart) { placeMinecart(t, d); return; }
      if (ITEMS[h.id].boat) { if (useBoat(t, ITEMS[h.id].boat)) { consume(); swing(); } return; }
      if (d.place != null) { placeBlock(t, d); return; }
    }
  } else if (d && h.id === IID.fishing_rod) { useRod(); return; }
  else if (d && bottleUse(null, h)) return;
  else if (d && (h.id === IID.snowball || h.id === IID.egg || h.id === IID.ender_pearl || h.id === IID.experience_bottle || d.splash || d.lingering)) { throwItem(h.id); USE.placeCd = h.id === IID.ender_pearl ? 20 : 4; return; }
  else if (d && h.id === IID.ender_eye) { if (throwEye()) consume(); swing(); return; }
}
// a boat goes where the player looks (Java): on the water's surface, or on the face that was hit, facing the player's
// way, and only if it fits there without being inside a block
function useBoat(t, wood) {
  const [dx, dy, dz] = lookDir(), ey = PL.y + PL.eyeH;
  let px = PL.x + dx * t.t, py = ey + dy * t.t, pz = PL.z + dz * t.t;
  if (FLUID[t.id]) { let wy = t.y; while (FLUID[getBlock(t.x, wy + 1, t.z)] === 1) wy++; if (FLUID[t.id] !== 1) return false; py = wy + 0.88; } // floats on top of the column, never under it
  else if (t.ny === 1) py = t.y + 1;
  else if (t.ny === -1) return false;
  const hw = FLUID[t.id] ? 0.25 : 0.6, cell = v => Math.floor(v); // on water only its middle must be free: the bank pushes it off
  for (let bx = cell(px - hw); bx <= cell(px + hw); bx++) for (let by = cell(py + 0.05); by <= cell(py + 0.5); by++) for (let bz = cell(pz - hw); bz <= cell(pz + hw); bz++) {
    const b = getBlock(bx, by, bz); if (b && SOLID[b] && !FLUID[b]) return false;
  }
  placeBoat(px, py, pz, PL.yaw, wood);
  return true;
}
function throwItem(id) {
  const [dx, dy, dz] = lookDir();
  const v = ITEMS[id].splash || ITEMS[id].lingering ? 0.75 : 1.5; // potions are thrown softer
  const e = shootArrow(PL.x + dx * .4, PL.y + PL.eyeH - .1, PL.z + dz * .4, dx * v, dy * v + 0.1, dz * v, PL, 0);
  e.thrown = id; scene.remove(e.mesh); e.mesh = R.itemMesh(id); e.mesh.scale.setScalar(0.3); scene.add(e.mesh);
  consume(); swing();
}
// mobs a water bucket can scoop up, and back
const MOB_BUCKET = { axolotl: 'axolotl_bucket', tropical_fish: 'tropical_fish_bucket', pufferfish: 'pufferfish_bucket', cod: 'cod_bucket', salmon: 'salmon_bucket' };
const BUCKET_MOB = {}; for (const k in MOB_BUCKET) BUCKET_MOB[IID[MOB_BUCKET[k]]] = k;
const STRIP = () => STRIP.m || (STRIP.m = { [BID.oak_log]: BID.stripped_oak_log, [BID.spruce_log]: BID.stripped_spruce_log, [BID.birch_log]: BID.stripped_birch_log, [BID.jungle_log]: BID.stripped_jungle_log,
  [BID.acacia_log]: BID.stripped_acacia_log, [BID.dark_oak_log]: BID.stripped_dark_oak_log, [BID.crimson_stem]: BID.stripped_crimson_stem, [BID.warped_stem]: BID.stripped_warped_stem, [BID.wood]: BID.stripped_wood });
// end crystals go on obsidian or bedrock; four on the exit portal's sides summon the dragon again
function placeEndCrystal(t) {
  const b = getBlock(t.x, t.y, t.z); if ((b !== BID.obsidian && b !== BID.bedrock) || t.ny !== 1 || getBlock(t.x, t.y + 1, t.z) || getBlock(t.x, t.y + 2, t.z)) return false;
  if (ENT.some(e => !e.dead && e.type === 'end_crystal' && Math.abs(e.x - t.x - .5) < 1 && Math.abs(e.z - t.z - .5) < 1 && Math.abs(e.y - t.y - 1) < 1)) return false;
  const c = spawnMob('end_crystal', t.x + .5, t.y + 1, t.z + .5); c.persistent = true; c.placed = true;
  if (W.dim === 1 && W.meta.dragonKilled && !ENT.some(o => o.type === 'ender_dragon' && !o.dead)) {
    const near = ENT.filter(e => !e.dead && e.type === 'end_crystal' && e.placed && Math.hypot(e.x, e.z) < 4.5 && Math.abs(e.y - c.y) < 2);
    const sides = new Set(near.map(e => Math.abs(e.x) > Math.abs(e.z) ? (e.x > 0 ? 'e' : 'w') : (e.z > 0 ? 's' : 'n')));
    if (sides.size === 4) setTimeout(() => { for (const e of near) if (!e.dead) { removeEnt(e); explode(e.x, e.y + 1, e.z, 0); } W.meta.dragonKilled = false; W.meta.dragon = null; endRespawnPillars(); ensureDragon(); advGrant('end/respawn_dragon'); chatMsg('엔더 드래곤이 다시 나타났습니다!', '#ff55ff'); }, 3000);
  }
  return true;
}
function boneMeal(x, y, z, id) {
  for (let i = 0; i < 8; i++) R.simpleParticle(x + Math.random(), y + 0.5 + Math.random() * .5, z + Math.random(), [0.4, 0.9, 0.3], { kind: 'happy', size: 0.08, vy: 0.4, grav: 0 });
  const lb = lushBoneMeal(x, y, z, id); if (lb != null) return lb;
  if (id === BID.wheat) { setMeta(x, y, z, Math.min(7, getMeta(x, y, z) + 2 + Math.floor(Math.random() * 4))); return true; }
  if (id === BID.stem) { const m = getMeta(x, y, z); if (m & 16 || (m & 7) === 7) return false; setMeta(x, y, z, (m & ~7) | Math.min(7, (m & 7) + 2 + Math.floor(Math.random() * 4))); return true; }
  if (id === BID.crops2) { const m = getMeta(x, y, z); setMeta(x, y, z, (m & ~7) | Math.min(7, (m & 7) + 2 + Math.floor(Math.random() * 4))); return true; }
  const sap = { 38: 0, 39: 3, 40: 2, [BID.jungle_sapling]: 4, [BID.acacia_sapling]: 5, [BID.dark_oak_sapling]: 6 }[id];
  if (sap != null) { if (Math.random() < 0.45) growTreeAt(x, y, z, sap); return true; }
  if ((id === BID.short_grass || id === BID.fern) && getBlock(x, y + 1, z) === 0) { const tall = id === BID.short_grass ? BID.tall_grass : BID.large_fern; setBlock(x, y, z, tall, 0, { noUpdate: true }); setBlock(x, y + 1, z, tall, 8); return true; } // grass grows into tall grass
  if (id === 2) { for (let k = 0; k < 40; k++) { const tx = x + Math.floor((Math.random() - .5) * 7), tz = z + Math.floor((Math.random() - .5) * 7); for (let ty = y + 2; ty >= y - 2; ty--) if (getBlock(tx, ty, tz) === 2 && getBlock(tx, ty + 1, tz) === 0) { setBlock(tx, ty + 1, tz, Math.random() < 0.85 ? 29 : [31, 32, 33, 34][Math.floor(Math.random() * 4)]); break; } } return true; }
  return false;
}
function placeCandle(t, c) {
  let x = t.x + t.nx, y = t.y + t.ny, z = t.z + t.nz;
  const tgt = getBlock(t.x, t.y, t.z); if (REPL[tgt] && !FLUID[tgt]) { x = t.x; y = t.y; z = t.z; }
  const cur = getBlock(x, y, z); if ((cur && !REPL[cur]) || FLUID[cur] === 2 || !supportedBy(getBlock(x, y - 1, z)) || y < MINY || y >= MAXY) return;
  setBlock(x, y, z, ...S.candleBlock(c, 1, 0)); consume(); play('place', { mat: 'wool' }); swing();
}
function placeBlock(t, d) {
  if (PL.mode === 'adventure') return; // adventure mode: no placing blocks
  let id = d.place, meta = d.pmeta || 0;
  const vi = d.vi != null ? d.vi : null, vsh = S.VSH[id];
  let x = t.x + t.nx, y = t.y + t.ny, z = t.z + t.nz;
  const tgt = getBlock(t.x, t.y, t.z);
  if (REPL[tgt] && !FLUID[tgt] && !(tgt === BID.snow && id === BID.snow)) { x = t.x; y = t.y; z = t.z; }
  // slab merging / snow stacking
  // slab merging keeps the wax: a waxed copper slab doubles into waxed cut copper
  const slabF = BLOCKS[id].slab || (BLOCKS[id].slabv && BLOCKS[id].full[vi]), [slabFull, slabFm] = typeof slabF === 'string' ? VKEY[slabF] || [0, 0] : [slabF, 0]; // full block: an id, or a (variant) key
  const sameSlab = m => !BLOCKS[id].slabv || (m >> 1) === vi;
  if (d.block && slabFull && tgt === id && sameSlab(t.m) && ((t.ny === 1 && !(t.m & 1)) || (t.ny === -1 && (t.m & 1)))) { setBlock(t.x, t.y, t.z, slabFull, slabFm || (BLOCKS[id].wax && (t.m & BLOCKS[id].wax) ? 1 : 0)); consume(); play('place', { mat: soundMat(id) }); swing(); return; }
  if (id === BID.snow && tgt === BID.snow && (t.m & 7) < 7) { setBlock(t.x, t.y, t.z, BID.snow, t.m + 1); consume(); swing(); return; }
  if (y < MINY || y >= MAXY) { if (y >= MAXY) UI.flash('건축 높이 제한은 ' + MAXY + '입니다'); return; }
  const cur = getBlock(x, y, z); if (cur && !REPL[cur]) return;
  if (cur === id && slabFull && sameSlab(getMeta(x, y, z))) { setBlock(x, y, z, slabFull, slabFm || (BLOCKS[id].wax && (getMeta(x, y, z) & BLOCKS[id].wax) ? 1 : 0)); consume(); swing(); return; }
  const below = getBlock(x, y - 1, z), fd = facingDir();
  const b = BLOCKS[id];
  // placement rules
  if (b.plant) {
    const ok = b.plant === 1 ? (below === 2 || below === 3 || below === BID.farmland || below === BID.moss_block) : b.plant === 2 ? (below === 9 || below === 3 || below === 2 || below === BID.red_sand || below === BID.terracotta || below === BID.stained_terracotta || below === BID.podzol || below === BID.coarse_dirt) : b.plant === 3 ? (below === id || ((below === 2 || below === 3 || below === 9 || below === BID.red_sand || below === BID.podzol || below === BID.coarse_dirt || below === BID.moss_block || below === BID.rooted_dirt) && N6.some(([dx, dy, dz]) => !dy && getBlock(x + dx, y - 1, z + dz) === 27))) : b.plant === 4 ? (below === id || below === 9 || below === BID.red_sand) : b.plant === 5 ? below === BID.farmland : b.plant === 7 ? (OPQ[below] || below === BID.soul_sand) : b.plant === 8 ? below === BID.soul_sand : b.plant === 9 ? below === 27 : b.plant === 11 ? OPQ[getBlock(x, y + 1, z)] : b.plant >= 15 ? true : OPQ[below]; // 11: hangs under a block (spore blossom, hanging roots) // 15+: sea plants, checked by oceanPlace
    if (!ok) return;
    if (id === BID.cactus && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => SOLID[getBlock(x + dx, y, z + dz)])) return;
  }
  if (id === BID.torch || id === BID.soul_torch || id === BID.redstone_torch) { const tm = torchPlace(t, x, y, z, x === t.x && y === t.y && z === t.z); if (tm < 0) return; meta = tm; }
  if (id === BID.ladder) { if (t.ny !== 0) return; meta = [[0, -1], [1, 0], [0, 1], [-1, 0]].findIndex(([dx, dz]) => dx === -t.nx && dz === -t.nz); if (!OPQ[getBlock(x - t.nx, y, z - t.nz)]) return; }
  if (id === BID.lantern || id === BID.soul_lantern) meta = t.ny === -1 ? 1 : 0;
  if (isCampfire(id)) meta = fd | 4; // placed lit
  if (id === BID.bell) { meta = bellAttach(t, fd); if (!bellSupported(x, y, z, meta)) return; }
  if (id === BID.end_rod || (id === BID.chain && vi === 1)) meta = S.DIR6.findIndex(v => v[0] === t.nx && v[1] === t.ny && v[2] === t.nz);
  if (S.BUD[id]) { const f = S.DIR6.findIndex(v => v[0] === t.nx && v[1] === t.ny && v[2] === t.nz); if (f < 0 || !OPQ[getBlock(x - t.nx, y - t.ny, z - t.nz)]) return; meta = 1 + f; }
  if (id === BID.observer || id === BID.dispenser || id === BID.dropper) meta = PL.pitch < -0.85 ? 1 : PL.pitch > 0.85 ? 0 : [3, 4, 2, 5][fd];
  if (id === BID.comparator) { if (!supportedBy(below)) return; meta = fd; }
  if (id === BID.hopper) meta = t.ny === 0 ? S.DIR6.findIndex(v => v[0] === -t.nx && v[1] === 0 && v[2] === -t.nz) : 0; // against a block's side it points into that block (Java), else down
  if (id === BID.oak_trapdoor) meta = ((fd + 2) & 3) | (t.ny === -1 || (t.ny === 0 && t.hy > 0.5) ? 8 : 0);
  if (id === BID.vine && (t.ny !== 0 || !OPQ[getBlock(x - t.nx, y, z - t.nz)])) return;
  if (id === BID.lily_pad && below !== 27) return;
  if (id === BID.lever || id === BID.stone_button) { const a = S.DIR6.findIndex(v => v[0] === -t.nx && v[1] === -t.ny && v[2] === -t.nz); if (a < 0 || !SOLID[getBlock(x - t.nx, y - t.ny, z - t.nz)]) return; meta = a; }
  if ((id === BID.redstone_wire || id === BID.repeater || id === BID.stone_pressure_plate || S.isRail(id)) && !supportedBy(below)) return;
  if (id === BID.repeater) meta = fd;
  if (id === BID.piston || id === BID.sticky_piston) meta = PL.pitch < -0.85 ? 1 : PL.pitch > 0.85 ? 0 : [3, 4, 2, 5][fd];
  if (id === BID.nether_wart && below !== BID.soul_sand) return;
  if (id === BID.glow_lichen || id === BID.vine) { meta = t.ny === 1 ? 0 : t.ny === -1 ? 1 : t.nz === 1 ? 2 : t.nz === -1 ? 3 : t.nx === 1 ? 4 : 5; }
  if (b.facing) meta = (fd + 2) & 3;
  if (S.LOGAX[id]) meta = t.nx ? 1 : t.nz ? 2 : 0;
  if (b.slab || b.slabv) meta = t.ny === -1 || (t.ny === 0 && t.hy > 0.5) ? 1 : 0;
  if (b.stairs) meta = fd | (t.ny === -1 || (t.ny === 0 && t.hy > 0.5) ? 4 : 0);
  if (b.leaves) meta = 1;
  if (vi != null && S.HASV[id]) meta = (meta & ((1 << vsh) - 1)) | (vi << vsh); // colour / material lives above the shape bits
  if (id === BID.pointed_dripstone) meta = t.ny === -1 ? 0 : 1;
  { const tm = tripPlace(t, d, x, y, z, fd); if (tm === false) return; if (tm != null) meta = tm; }
  if (typeof oceanPlace === 'function') { const om = oceanPlace(x, y, z, id, meta); if (om === false) return; meta = om; }
  { const bm = biomePlace(x, y, z, id, meta); if (bm === false) return; meta = bm; }
  { const bm = blocks6Place(t, x, y, z, id, meta, fd); if (bm === false) return; meta = bm; }
  if (S.DOOR[id]) {
    if (getBlock(x, y + 1, z) && !REPL[getBlock(x, y + 1, z)] || !supportedBy(below)) return;
    if (entityBlocks(x, y, z) || entityBlocks(x, y + 1, z)) return;
    meta = ((fd + 2) & 3) | (meta & 0xf0);
    setBlock(x, y, z, id, meta, { noUpdate: true }); setBlock(x, y + 1, z, id, meta | 8);
    consume(); play('place', { mat: id === BID.iron_door ? 'stone' : 'wood' }); swing(); return;
  }
  if (id === BID.red_bed) {
    const dir = DIRS[fd], hx = x + dir[0], hz = z + dir[2], hb = getBlock(hx, y, hz);
    if ((hb && !REPL[hb]) || entityBlocks(x, y, z) || entityBlocks(hx, y, hz)) return; // (no floor needed, as in Java)
    setBlock(x, y, z, id, fd | (meta & 0xf0), { noUpdate: true }); setBlock(hx, y, hz, id, fd | 4 | (meta & 0xf0));
    consume(); play('place', { mat: 'wool' }); swing(); return;
  }
  if (SOLID[id] && entityBlocks(x, y, z)) return;
  setBlock(x, y, z, id, meta);
  ADVT.planted(id);
  { const hs = PL.held(); if ((id === BID.bee_nest || id === BID.beehive) && hs && hs.bees) { setTile(x, y, z, { type: 'hive', bees: hs.bees.map(b => ({ ...b })) }); setMeta(x, y, z, (meta & 3) | (Math.min(5, hs.honey || 0) << 2)); } } // a silk-touched nest keeps its bees and honey
  if (b.fall) schedule(x, y, z, 2);
  if (FLUID[getBlock(x, y + 1, z)] || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => FLUID[getBlock(x + dx, y, z + dz)])) for (const [dx, dy, dz] of N6) if (FLUID[getBlock(x + dx, y + dy, z + dz)]) schedule(x + dx, y + dy, z + dz, 5);
  if (id === BID.furnace) setTile(x, y, z, newFurnace());
  if (id === BID.blast_furnace || id === BID.smoker) setTile(x, y, z, newFurnace(BLOCKS[id].furnace));
  if (id === BID.barrel) setTile(x, y, z, { type: 'chest', items: new Array(27).fill(null) });
  if (id === BID.brewing_stand) setTile(x, y, z, newBrewing());
  if (id === BID.beacon) setTile(x, y, z, { type: 'beacon' });
  if (isCampfire(id)) setTile(x, y, z, newCampfire());
  if (id === BID.jukebox) setTile(x, y, z, { type: 'jukebox', items: [null] });
  if (id === BID.hopper) setTile(x, y, z, { type: 'hopper', items: new Array(5).fill(null), cd: 0 });
  if (id === BID.dispenser || id === BID.dropper) setTile(x, y, z, { type: 'dispenser', items: new Array(9).fill(null) });
  if (id === BID.daylight_detector) setTile(x, y, z, { type: 'daylight' });
  if (id === BID.concrete_powder) neighborUpdate(x, y, z);
  if (S.isRail(id)) railPlaced(x, y, z, fd);
  if (id === BID.wither_skeleton_skull) witherCheck(x, y, z);
  biomePlaced(x, y, z, id, meta); blocks6Placed(x, y, z, id, meta, PL.held());
  if (id === BID.tripwire || id === BID.tripwire_hook_block) tripRefresh(x, y, z);
  if (id === BID.chest || id === BID.trapped_chest) { setTile(x, y, z, { type: 'chest', items: new Array(27).fill(null) }); if (!PL.sneaking) chestJoin(x, y, z); }
  consume(); play('place', { mat: soundMat(id) }); swing(); vibrate(x + .5, y + .5, z + .5);
}
function pickBlock() {
  const t = TARGET; if (!t || t.type !== 'block') return;
  let id = itemOfBlock(t.id, t.m); if (t.id === BID.crops2) id = [IID.carrot, IID.potato, IID.beetroot_seeds][(t.m >> 3) & 3] || IID.carrot; if (id === BID.lit_furnace) id = BID.furnace; if (id === BID.redstone_wire) id = IID.redstone; if (id === BID.unlit_redstone_torch) id = BID.redstone_torch; if (id === BID.lit_redstone_lamp) id = BID.redstone_lamp; if (id === BID.nether_wart) id = IID.nether_wart; if (id === BID.wheat) id = IID.wheat_seeds; if (t.id === BID.stem) id = t.m & 8 ? IID.melon_seeds : IID.pumpkin_seeds; if (id === BID.farmland) id = BID.dirt;
  if (!ITEMS[id]) return;
  const i = INV.slots.findIndex(s => s && s.id === id);
  if (i >= 0 && i < 9) { INV.sel = i; }
  else if (creative()) { if (INV.slots[INV.sel] && INV.slots.slice(0, 9).some(s => !s)) INV.sel = INV.slots.findIndex((s, k) => k < 9 && !s); INV.slots[INV.sel] = { id, n: maxStack(id) }; }
  else if (i >= 9) { const tmp = INV.slots[INV.sel]; INV.slots[INV.sel] = INV.slots[i]; INV.slots[i] = tmp; }
  UI.hudDirty = true;
}
function dropHeld(all) {
  const h = PL.held(); if (!h) return;
  const n = all ? h.n : 1; const [dx, dy, dz] = lookDir();
  const thrownIt = dropItem(PL.x, PL.y + PL.eyeH - 0.3, PL.z, h.id, n, [dx * 0.3, dy * 0.3 + 0.1, dz * 0.3], 40, h.d, h); if (thrownIt) thrownIt.byPlayer = true; statOf('dropped', h.id, n); stat('drop');
  h.n -= n; if (h.n <= 0) INV.slots[INV.sel] = null; swing(); UI.hudDirty = true;
}
// ---------- furnaces ----------
function furnaceTick() {
  for (const c of W.chunks.values()) if (c.hasFurnace !== false) for (const [i, t] of c.tiles) {
    if (c.hasFurnace === undefined) c.hasFurnace = false; // re-flagged below (or by setTile) when a furnace exists
    if (t.type === 'brewing') { c.hasFurnace = true; brewTick(c, i, t); continue; }
    if (t.type === 'campfire') { c.hasFurnace = true; campfireTick(c, i, t); continue; }
    if (t.type !== 'furnace') continue;
    c.hasFurnace = true;
    const [inp, fuel, out] = t.items;
    let r = inp && SMELT[inp.id];
    if (r && t.kind === 'blast' && !BLAST_OK(inp.id)) r = null;
    if (r && t.kind === 'smoker' && !ITEMS[inp.id].food) r = null;
    const cookT = t.kind ? 100 : 200;
    const canOut = r && (!out || (out.id === r[0] && out.n < maxStack(r[0])));
    const wasLit = t.burn > 0;
    if (t.burn > 0) t.burn--;
    if (t.burn <= 0 && canOut && fuel && ITEMS[fuel.id].fuel) {
      t.burn = t.burnMax = ITEMS[fuel.id].fuel; fuel.n--;
      if (fuel.n <= 0) t.items[1] = fuel.id === IID.lava_bucket ? { id: IID.bucket, n: 1 } : null;
      c.modified = c.edited = true;
    }
    if (t.burn > 0 && canOut) { t.cook++; if (t.cook >= cookT) { t.cook = 0; inp.n--; if (inp.n <= 0) t.items[0] = null; if (out) out.n++; else t.items[2] = { id: r[0], n: 1 }; t.xp += r[1]; c.modified = c.edited = true; } }
    else if (t.cook > 0) t.cook = Math.max(0, t.cook - 2);
    const lit = t.burn > 0;
    if (lit !== wasLit) { const x = c.cx * 16 + (i & 15), y = (i >> 8) + MINY, z = c.cz * 16 + ((i >> 4) & 15); const b = c.blocks[i]; if (b === BID.furnace || b === BID.lit_furnace) setBlock(x, y, z, lit ? BID.lit_furnace : BID.furnace, c.meta[i], { keepTile: true }); else setMeta(x, y, z, lit ? c.meta[i] | 4 : c.meta[i] & ~4); }
  }
}

// ---------- chorus fruit, fishing, elytra ----------
function chorusTeleport() {
  for (let k = 0; k < 16; k++) {
    const x = Math.floor(PL.x + (Math.random() - .5) * 16), z = Math.floor(PL.z + (Math.random() - .5) * 16); let y = Math.floor(PL.y + (Math.random() - .5) * 16);
    while (y > MINY + 1 && !SOLID[getBlock(x, y - 1, z)]) y--;
    if (!SOLID[getBlock(x, y - 1, z)] || SOLID[getBlock(x, y, z)] || SOLID[getBlock(x, y + 1, z)] || FLUID[getBlock(x, y, z)]) continue;
    PL.x = PL.px = x + .5; PL.y = PL.py = y; PL.z = PL.pz = z + .5; PL.fallDist = 0; play('teleport'); return;
  }
}
function useRod() {
  swing();
  const b = ENT.find(e => e.kind === 'bobber' && !e.dead);
  if (b) { // reel in
    if (b.hooked) { const h = b.hooked; if (!h.dead) { const dx = PL.x - h.x, dy = PL.y - h.y, dz = PL.z - h.z; fishPull(h, dx * 0.1, dy * 0.1 + Math.sqrt(Math.hypot(dx, dy, dz)) * 0.08, dz * 0.1); } removeEnt(b); damageItem(INV.slots, INV.sel, 5); return; } // a hooked mob is pulled in (Java: 5 durability)
    if (b.bite > 0) {
      const r = Math.min(0.9999, Math.random() + enchLv(PL.held(), 'luck_of_the_sea') * 0.021), loot = r < 0.51 ? 'cod' : r < 0.7225 ? 'salmon' : r < 0.7395 ? 'tropical_fish' : r < 0.85 ? 'pufferfish' : r < 0.95 ? ['bowl', 'leather', 'string', 'bone', 'stick', 'rotten_flesh', 'ink_sac'][Math.floor(Math.random() * 7)] : ['name_tag', 'saddle', 'bow', 'enchanted_book', 'nautilus_shell'][Math.floor(Math.random() * 5)];
      const it = dropItem(b.x, b.y + 0.3, b.z, IID[loot], 1, [(PL.x - b.x) * 0.1, 0.35 + Math.hypot(PL.x - b.x, PL.z - b.z) * 0.02, (PL.z - b.z) * 0.1], 0);
      ADVT.fished(IID[loot]);
      if (it && loot === 'enchanted_book') { const keys = Object.keys(ENCH), k = keys[Math.floor(Math.random() * keys.length)]; it.stack.e = { [k]: 1 + Math.floor(Math.random() * ENCH[k][1]) }; }
      spawnXP(PL.x, PL.y + 1, PL.z, 1 + Math.floor(Math.random() * 6)); play('splash', { vol: 0.5 });
    }
    removeEnt(b); damageItem(INV.slots, INV.sel, 1); return;
  }
  const [dx, dy, dz] = lookDir();
  const e = Ent('bobber', PL.x + dx * .4, PL.y + PL.eyeH - .1, PL.z + dz * .4); e.kind = 'bobber'; e.w = 0.12; e.h = 0.25; e.vx = dx * 0.6; e.vy = dy * 0.6 + 0.15; e.vz = dz * 0.6; e.bite = 0; e.wait = Math.max(20, 100 + Math.floor(Math.random() * 400) - 100 * enchLv(PL.held(), 'lure'));
  e.mesh = new THREE.Group(); e.mesh.add(fishHookMesh());
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x101010 })); line.frustumCulled = false; e.mesh.add(line);
  e.tick = bobberTick; e.render = (e, x, y, z) => { e.mesh.position.set(x, y + 0.06, z); // the line runs from the rod tip to the hook
    const yw = PL.yaw, fp = typeof view === 'undefined' || view === 0, c = camera.position;
    const hx = fp ? c.x - Math.sin(yw) * 0.7 + Math.cos(yw) * 0.3 : PL.x - Math.sin(yw) * 0.6 + Math.cos(yw) * 0.35, hy = fp ? c.y - 0.2 : PL.y + 1.45, hz = fp ? c.z - Math.cos(yw) * 0.7 - Math.sin(yw) * 0.3 : PL.z - Math.cos(yw) * 0.6 - Math.sin(yw) * 0.35;
    const a = line.geometry.attributes.position; a.setXYZ(1, hx - x, hy - y - 0.06, hz - z); a.needsUpdate = true; };
  addEnt(e); play('bow', { vol: 0.3 });
}
function fishHookMesh() { // the hook from the pack (a sprite), or a red float
  const hook = PACKPX.ent.fishing_hook && entCanvas('fishing_hook');
  if (hook) { const t = new THREE.CanvasTexture(hook); t.magFilter = t.minFilter = THREE.NearestFilter; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, alphaTest: 0.5 })); m.scale.setScalar(0.5); return m; }
  return new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0xd83030 }));
}
function fishPull(h, vx, vy, vz) { h.vx = (h.vx || 0) + vx; h.vy = (h.vy || 0) + vy; h.vz = (h.vz || 0) + vz; }
function bobberTick(e) {
  if (e.hooked) { const h = e.hooked; if (h.dead || h.deathT) e.hooked = null; else { e.x = h.x; e.y = h.y + h.h * 0.8; e.z = h.z; e.vx = e.vy = e.vz = 0; const hd = PL.held(); if (!hd || hd.id !== IID.fishing_rod || Math.hypot(e.x - PL.x, e.z - PL.z) > 32 || PL.dead) removeEnt(e); return; } } // stuck in a mob, it rides along
  if (!e.hooked && e.age > 2) for (const o of ENT) if (o.kind === 'mob' && !o.dead && !o.deathT && Math.abs(o.x - e.x) < o.w + 0.1 && Math.abs(o.z - e.z) < o.w + 0.1 && e.y > o.y - 0.1 && e.y < o.y + o.h) { e.hooked = o; play('hit', { vol: 0.4 }); return; }
  const inW = fluidAt(e.x, e.y + 0.1, e.z) === 1;
  if (inW) { e.vy += 0.05; e.vy *= 0.6; e.vx *= 0.8; e.vz *= 0.8; if (--e.wait <= 0 && !e.bite) { e.bite = 30; play('splash', { vol: 0.4 }); for (let i = 0; i < 8; i++) R.simpleParticle(e.x, e.y + 0.3, e.z, [0.8, 0.9, 1], { kind: 'splash', size: 0.08, vy: 1.5 }); e.vy = -0.2; } if (e.bite > 0 && --e.bite === 0) e.wait = 100 + Math.floor(Math.random() * 400); }
  else e.vy -= 0.04;
  physMove(e, e.vx, e.vy, e.vz); e.vx *= 0.92; e.vz *= 0.92;
  const h = PL.held(); if (!h || h.id !== IID.fishing_rod || Math.hypot(e.x - PL.x, e.z - PL.z) > 32 || PL.dead) removeEnt(e);
}
function elytraTick() {
  const el = INV.armor[1] && INV.armor[1].id === IID.elytra && (INV.armor[1].d || 0) < ITEMS[IID.elytra].dur - 1;
  if (!el || PL.onGround || PL.inWater || PL.flying || PL.riding) { PL.gliding = false; return false; }
  if (!PL.gliding) { if (IN.jump && !IN.jumpWas && PL.vy < 0) { PL.gliding = true; play('bow', { vol: 0.2 }); } return false; }
  // Java's elytra flight model (pitch positive = looking down there)
  const [lx, ly, lz] = lookDir(), pitch = -PL.pitch, hor = Math.hypot(lx, lz), spd = Math.hypot(PL.vx, PL.vz);
  let f = Math.cos(pitch); f = f * f * Math.min(1, Math.hypot(lx, ly, lz) / 0.4);
  PL.vy += -0.08 + f * 0.06;
  if (PL.vy < 0 && hor > 0) { const d = PL.vy * -0.1 * f; PL.vx += lx * d / hor; PL.vy += d; PL.vz += lz * d / hor; }
  if (pitch < 0 && hor > 0) { const d = spd * -Math.sin(pitch) * 0.04; PL.vy += d * 3.2; PL.vx -= lx * d / hor; PL.vz -= lz * d / hor; }
  if (hor > 0) { PL.vx += (lx / hor * spd - PL.vx) * 0.1; PL.vz += (lz / hor * spd - PL.vz) * 0.1; }
  PL.vx *= 0.99; PL.vy *= 0.98; PL.vz *= 0.99;
  fireworkBoost();
  physMove(PL, PL.vx, PL.vy, PL.vz, 0);
  if (PL.hitH && spd > 0.5) hurtPlayer(Math.floor((spd - 0.5) * 10), 'fall');
  PL.fallDist = 0;
  if (W.tickN % 20 === 0 && !creative()) damageItem(INV.armor, 1, 1);
  return true;
}
// a path turned into dirt under someone standing on it: up the sixteenth it grew (Java pushes entities out of the block)
W.onPathToDirt = (x, y, z) => { for (const e of [PL, ...ENT.filter(q => q.kind === 'mob' && !q.dead)]) if (Math.floor(e.x) === x && Math.floor(e.z) === z && e.y >= y && e.y < y + 1) e.y = y + 1; };
