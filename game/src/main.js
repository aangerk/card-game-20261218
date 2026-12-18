// The Beekeeper's Gambit — a complete card duel in one hive.
//
// You keep the hive; the Wasp Queen wants the winter honey. Three garden
// rows hold up to three defenders each. Every round your nectar refills and
// grows; play Bees, Plants and Tricks, then end the turn and your whole
// board strikes down its row. The Queen's hand and her planned plays are
// face-up — the duel is about answering a threat you can see. Playing a
// second card of a suit in one round triggers that suit's Pollination.
// Reduce the Queen to 0 before she empties your hive; an empty deck stings
// its owner harder each round, so no duel drifts forever.
import { CARDS, SUITS, ROWS, PLAYER_DECK, WASP_DECK, makeCard } from './cards.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot'); // title | table | win | loss — screenshot staging
const DIFFS = {
  gentle: { label: 'Gentle', queenHp: 20, queenNectar: -1, blurb: 'a young queen, still learning' },
  standard: { label: 'Standard', queenHp: 24, queenNectar: 0, blurb: 'the duel as intended' },
  fierce: { label: 'Fierce', queenHp: 28, queenNectar: 1, blurb: 'August, and she is hungry' },
};

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, SHOT ? 0 : ms));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let S = null; // game state, rebuilt by newGame()

function shuffled(ids, rng) {
  const deck = ids.map(makeCard);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function newGame(difficulty = 'standard', seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry(seed);
  const diff = DIFFS[difficulty];
  S = {
    screen: 'title', difficulty, diff, seed, rng,
    round: 1, busy: false, over: null,
    playerHp: 24, playerMax: 24, queenHp: diff.queenHp, queenMax: diff.queenHp,
    nectar: 3, nectarMax: 3, queenNectar: 3,
    playerDeck: shuffled(PLAYER_DECK, rng), queenDeck: shuffled(WASP_DECK, rng),
    playerHand: [], queenHand: [],
    rows: ROWS.map(() => ({ mine: [], foes: [] })),
    selected: null, suitsPlayed: {}, log: 'The garden holds its breath.',
    score: 0, combos: 0, cardsPlayed: 0, fatigue: { player: 0, queen: 0 },
    plan: [], anim: {}, floaters: [],
  };
  for (let i = 0; i < 5; i++) { draw('player', true); draw('queen', true); }
  planQueenTurn();
  return S;
}

function draw(who, silent = false) {
  const deck = who === 'player' ? S.playerDeck : S.queenDeck;
  const hand = who === 'player' ? S.playerHand : S.queenHand;
  if (hand.length >= 8) return null;
  if (!deck.length) {
    S.fatigue[who] += 1;
    const dmg = S.fatigue[who];
    if (who === 'player') S.playerHp -= dmg; else S.queenHp -= dmg;
    if (!silent) log(who === 'player'
      ? `The comb is empty — hunger stings your hive for ${dmg}.`
      : `Her nest is empty — hunger stings the Queen for ${dmg}.`);
    checkEnd();
    return null;
  }
  const card = deck.pop();
  hand.push(card);
  return card;
}

function log(msg) { S.log = msg; }

// ---------- the Queen's telegraphed plan ----------
// Greedy planner: spends her nectar on the best value she can field,
// aimed at the row where you are weakest. Locked in at round start and
// shown face-up, so every loss is a threat you saw coming.
function planQueenTurn() {
  let budget = Math.max(1, Math.min(3 + S.round - 1, 7) + S.diff.queenNectar);
  S.queenNectar = budget;
  const hand = [...S.queenHand].sort((a, b) => cardValue(b) - cardValue(a));
  const plan = [];
  const room = S.rows.map((r) => 3 - r.foes.length);
  for (const card of hand) {
    if (card.cost > budget) continue;
    if (card.kind === 'Trick') { plan.push({ uid: card.uid, row: weakestRow('mine') }); budget -= card.cost; continue; }
    const row = weakestRow('mine', room);
    if (row === -1) continue;
    plan.push({ uid: card.uid, row });
    room[row] -= 1;
    budget -= card.cost;
  }
  S.plan = plan;
  // Warned rows: where her plan lands, your new defenders brace (+1 Guard).
  // Reading the telegraph is rewarded, not just allowed.
  S.warned = [...new Set(plan.map((p) => p.row))];
}
function cardValue(c) {
  return c.kind === 'Trick' ? c.cost * 2.2 : c.atk * 1.6 + c.hp + (c.kw?.includes('guard') ? 2 : 0)
    + (c.kw?.includes('swift') ? 1.5 : 0) + (c.kw?.includes('venom') ? 2 : 0);
}
function weakestRow(side, room = null) {
  let best = -1, bestScore = Infinity;
  S.rows.forEach((r, i) => {
    if (room && room[i] <= 0) return;
    const strength = r[side].reduce((n, c) => n + c.atk + c.hp, 0);
    if (strength < bestScore) { bestScore = strength; best = i; }
  });
  return best;
}

// ---------- playing cards ----------
function canAfford(card) { return card.cost <= S.nectar; }

async function playCard(card, rowIdx) {
  if (S.busy || S.over || !canAfford(card)) { sfx.error(); return; }
  const row = S.rows[rowIdx];
  if (card.kind !== 'Trick' && row.mine.length >= 3) { sfx.error(); log('That row is full — three defenders at most.'); render(); return; }
  S.busy = true;
  S.nectar -= card.cost;
  S.playerHand = S.playerHand.filter((c) => c.uid !== card.uid);
  S.selected = null;
  S.cardsPlayed += 1;
  card.justPlayed = true;
  if (card.kind === 'Trick') {
    applyTrick(card, rowIdx, 'player');
    sfx.trick();
  } else {
    const braced = (S.warned || []).includes(rowIdx);
    if (braced) card.hp += 1;
    row.mine.push(card);
    sfx.play();
    log(braced
      ? `${card.name} braces in the warned ${ROWS[rowIdx].name} (+1 Guard).`
      : `${card.name} takes the ${ROWS[rowIdx].name}.`);
    applyOnPlay(card, 'player');
    render();
    await sleep(380);
    if (card.kw.includes('swift') && !S.over) await strike(card, rowIdx, 'player');
  }
  await pollination(card);
  card.justPlayed = false;
  S.busy = false;
  checkEnd();
  render();
}

async function pollination(card) {
  const seen = (S.suitsPlayed[card.suit] = (S.suitsPlayed[card.suit] || 0) + 1);
  if (seen !== 2) return;
  S.combos += 1;
  S.score += 15;
  sfx.combo();
  if (card.suit === 'bloom') { healPlayer(2); log('Pollination — Bloom: your hive heals 2.'); }
  if (card.suit === 'wing') { draw('player'); log('Pollination — Wing: you draw a card.'); }
  if (card.suit === 'honey') { S.nectar += 1; log('Pollination — Honey: +1 nectar.'); }
  if (card.suit === 'thorn') { hurtQueen(2); log('Pollination — Thorn: the Queen is stung for 2.'); }
  render();
  await sleep(420);
}

function applyOnPlay(card, who) {
  if (!card.onPlay) return;
  if (card.onPlay === 'draw' && who === 'player') draw('player');
  if (card.onPlay === 'heal3') healPlayer(3);
  if (card.onPlay === 'rally') {
    S.rows.forEach((r) => r.mine.forEach((c) => { c.atk += 1; }));
    log('The Queen Herself hums — every defender gains +1 Power.');
  }
  if (card.onPlay === 'sting2') hurtPlayer(2);
}

function applyTrick(card, rowIdx, who) {
  const row = S.rows[rowIdx];
  if (card.trick === 'volley') {
    row.foes.forEach((c) => damageCard(c, 3));
    log(`Sting Volley rakes the ${ROWS[rowIdx].name}.`);
  } else if (card.trick === 'shower') {
    healPlayer(4); draw('player');
    log('Petal Shower: the hive breathes again (+4, draw 1).');
  } else if (card.trick === 'smoke') {
    row.foes.forEach((c) => { c.atk = Math.max(0, c.atk - 2); });
    log(`Smoker's Puff settles on the ${ROWS[rowIdx].name} — foes lose 2 Power.`);
  } else if (card.trick === 'feast') {
    S.rows.forEach((r) => r.mine.forEach((c) => { c.atk += 1; c.hp += 1; }));
    draw('player');
    log('Honey Feast: the whole garden stands taller (+1/+1, draw 1).');
  } else if (card.trick === 'raid') {
    row.mine.forEach((c) => damageCard(c, 2));
    log(`Picnic Raid tears through your ${ROWS[rowIdx].name}.`);
  } else if (card.trick === 'venomrain') {
    const all = S.rows.flatMap((r) => r.mine).sort((a, b) => b.atk - a.atk);
    if (all[0]) { damageCard(all[0], 3); log(`Venom Rain finds your ${all[0].name}.`); }
  }
  sweepDead();
}

// ---------- combat ----------
function damageCard(card, amount, source = null) {
  if (amount <= 0) return;
  card.hp -= amount;
  S.anim[card.uid] = 'damaged';
  addFloater(card.uid, `-${amount}`);
  if (source?.kw?.includes('venom') && card.hp > 0) card.hp = 0;
}
function healPlayer(n) {
  S.playerHp = Math.min(S.playerMax, S.playerHp + n);
  sfx.heal();
}
function hurtQueen(n) {
  S.queenHp -= n;
  S.score += n * 10;
  addFloater('queen', `-${n}`);
}
function hurtPlayer(n) {
  S.playerHp -= n;
  addFloater('player', `-${n}`);
}
function addFloater(key, text, cls = '') {
  S.floaters.push({ key, text, cls, id: Math.random() });
}
function sweepDead() {
  for (const row of S.rows) {
    row.mine = row.mine.filter((c) => c.hp > 0);
    row.foes = row.foes.filter((c) => c.hp > 0);
  }
}

// One attacker strikes down its row: Guards first, then the front line,
// then the hive or the Queen herself.
async function strike(card, rowIdx, who) {
  const row = S.rows[rowIdx];
  const defenders = who === 'player' ? row.foes : row.mine;
  S.anim[card.uid] = who === 'player' ? 'attacking-up' : 'attacking-down';
  render();
  await sleep(430);
  delete S.anim[card.uid];
  if (card.atk <= 0) { render(); return; }
  const target = defenders.find((c) => c.kw.includes('guard')) || defenders[0];
  if (target) {
    damageCard(target, card.atk, card);
    sfx.hit();
    if (target.thorns) damageCard(card, target.thorns);
    log(`${card.name} hits ${target.name} for ${card.atk}.`);
  } else if (who === 'player') {
    hurtQueen(card.atk);
    sfx.face();
    log(`${card.name} reaches the Wasp Queen for ${card.atk}!`);
    if (card.kw.includes('bloomheart')) { healPlayer(1); }
  } else {
    hurtPlayer(card.atk);
    sfx.face();
    log(`${card.name} tears at your hive for ${card.atk}!`);
  }
  sweepDead();
  render();
  await sleep(300);
  checkEnd();
}

async function boardStrikes(who) {
  for (let i = 0; i < 3 && !S.over; i++) {
    const attackers = [...S.rows[i][who === 'player' ? 'mine' : 'foes']];
    for (const card of attackers) {
      if (S.over) break;
      if (card.hp <= 0) continue;
      if (!S.rows[i][who === 'player' ? 'mine' : 'foes'].includes(card)) continue;
      await strike(card, i, who);
    }
  }
}

async function endTurn() {
  if (S.busy || S.over) return;
  S.busy = true;
  S.selected = null;
  log('Your garden strikes!');
  render();
  await boardStrikes('player');
  if (!S.over) {
    // The Queen plays exactly the hand she showed you.
    for (const step of S.plan) {
      if (S.over) break;
      const card = S.queenHand.find((c) => c.uid === step.uid);
      if (!card) continue;
      S.queenHand = S.queenHand.filter((c) => c.uid !== card.uid);
      card.justPlayed = true;
      if (card.kind === 'Trick') {
        applyTrick(card, step.row, 'queen');
        log(`The Queen plays ${card.name}.`);
      } else {
        let rowIdx = step.row;
        if (S.rows[rowIdx].foes.length >= 3) rowIdx = weakestRow('mine', S.rows.map((r) => 3 - r.foes.length));
        if (rowIdx === -1) continue;
        S.rows[rowIdx].foes.push(card);
        log(`${card.name} lands in the ${ROWS[rowIdx].name}.`);
        applyOnPlay(card, 'queen');
        sfx.enemy();
        render();
        await sleep(420);
        if (card.kw.includes('swift') && !S.over) await strike(card, rowIdx, 'queen');
      }
      card.justPlayed = false;
      sweepDead();
      render();
      await sleep(340);
      checkEnd();
    }
    S.plan = [];
  }
  if (!S.over) {
    log('The wasps strike back!');
    render();
    await boardStrikes('queen');
  }
  if (!S.over) {
    S.round += 1;
    S.nectarMax = Math.min(3 + S.round - 1, 7);
    S.nectar = S.nectarMax;
    S.suitsPlayed = {};
    draw('player');
    draw('queen');
    planQueenTurn();
    log(`Round ${S.round}. ${S.nectar} nectar, and her plan is face-up again.`);
    checkEnd();
  }
  S.busy = false;
  render();
}

function checkEnd() {
  if (S.over) return;
  if (S.queenHp <= 0) {
    S.over = 'win';
    S.score += 100 + S.playerHp * 5;
    sfx.win();
  } else if (S.playerHp <= 0) {
    S.over = 'loss';
    sfx.lose();
  }
}

// ---------- rendering ----------
function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const kw = (card.kw || []).concat(card.thorns ? [`thorns ${card.thorns}`] : []).join(' · ');
  const planned = opts.planned ? '<span class="planned">PLANNED</span>' : '';
  const stats = card.kind === 'Trick'
    ? '<div class="stats"><span class="atk">✦ trick</span></div>'
    : `<div class="stats"><span class="atk">⚔ ${card.atk}</span>` +
      `<span class="hp ${card.hp < (card.guard ?? 0) ? 'hurt' : ''}">♥ ${card.hp}</span></div>`;
  const anim = S.anim[card.uid] || (card.justPlayed ? 'just-played' : '');
  const floaters = S.floaters.filter((f) => f.key === card.uid)
    .map((f) => `<span class="float-num ${f.cls}" style="left:34%;top:26%">${f.text}</span>`).join('');
  return `<div class="card ${opts.cls || ''} ${anim}" data-uid="${card.uid}"
    style="--suit:${suit.colour}" title="${esc(card.name)} — ${esc(card.text)}">
    <span class="cost">${card.cost}</span>${planned}
    <div class="art"><span class="glyph">${suit.glyph}</span></div>
    <h4>${esc(card.name)}</h4>
    <div class="meta">${suit.glyph} ${suit.name} · ${card.kind}</div>
    ${kw ? `<div class="kw">${kw}</div>` : ''}
    <p class="text">${esc(card.text)}</p>
    ${stats}${floaters}
    ${opts.key ? `<span class="key">${opts.key}</span>` : ''}
  </div>`;
}

function lifeHtml(who) {
  const isQueen = who === 'queen';
  const hp = isQueen ? S.queenHp : S.playerHp;
  const max = isQueen ? S.queenMax : S.playerMax;
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  const floaters = S.floaters.filter((f) => f.key === who)
    .map((f) => `<span class="float-num" style="left:60px;top:-4px">${f.text}</span>`).join('');
  return `<div class="life" style="position:relative">
    <div class="face ${isQueen ? 'queen' : 'keeper'}"></div>
    <div class="who"><b>${isQueen ? 'The Wasp Queen' : 'Your Hive'}</b>
      <div class="hpbar"><i style="width:${pct}%"></i></div></div>
    <span class="hpnum">♥ ${Math.max(0, hp)}</span>${floaters}
  </div>`;
}

function planText() {
  if (!S.plan.length) return 'She holds her hand this round.';
  const names = S.plan.map((p) => {
    const c = S.queenHand.find((x) => x.uid === p.uid);
    return c ? `${c.name}→${ROWS[p.row].name}` : null;
  }).filter(Boolean);
  return names.join(' · ') || 'She holds her hand this round.';
}

function tableHtml() {
  const plannedUids = new Set(S.plan.map((p) => p.uid));
  const selected = S.playerHand.find((c) => c.uid === S.selected);
  const drops = Array.from({ length: Math.max(S.nectarMax, S.nectar) }, (_, i) =>
    `<span class="${i < S.nectar ? '' : 'spent'}">⬡</span>`).join('');
  return `<div class="table">
    <div class="topbar">
      <div class="brand">The Beekeeper's Gambit<small>one hive · one queen · three rows</small></div>
      <span class="pill">Round <b>${S.round}</b></span>
      <span class="pill">Score <b>${S.score}</b></span>
      <span class="pill">Pollinations <b>${S.combos}</b></span>
      <span class="spacer"></span>
      <button class="iconbtn" id="help-btn">? How to play</button>
      <button class="iconbtn" id="mute-btn">${isMuted() ? '♪ Sound off' : '♪ Sound on'}</button>
      <button class="iconbtn" id="restart-btn">↻ New duel</button>
    </div>

    <div class="enemy-zone">
      <div class="enemy-side">
        ${lifeHtml('queen')}
        <div class="intent"><b>⚠ Her plan, face-up</b> · <span style="color:#ffd75e">warned row: +1 Guard</span><br>${esc(planText())}</div>
      </div>
      <div class="hand enemy-hand">
        ${S.queenHand.map((c) => cardHtml(c, { cls: 'enemy-card', planned: plannedUids.has(c.uid) })).join('')
          || '<p style="align-self:center">Her hand is empty.</p>'}
      </div>
      <div class="enemy-side" style="width:150px;text-align:right">
        <span class="pill">Her deck <b>${S.queenDeck.length}</b></span>
      </div>
    </div>

    <div class="garden">
      ${S.rows.map((row, i) => `<section class="row ${selected ? 'targetable' : ''}" data-row="${i}">
        <h3>${ROWS[i].glyph} ${ROWS[i].name} <span>— ${ROWS[i].note}</span></h3>
        <div class="slots">
          ${row.foes.map((c) => cardHtml(c, { cls: 'enemy-card' })).join('')}
          ${'<div class="slot-empty">⬡</div>'.repeat(Math.max(0, 3 - row.foes.length))}
        </div>
        <div class="divider">vs</div>
        <div class="slots">
          ${row.mine.map((c) => cardHtml(c)).join('')}
          ${'<div class="slot-empty">✿</div>'.repeat(Math.max(0, 3 - row.mine.length))}
        </div>
      </section>`).join('')}
    </div>

    <div class="player-zone">
      <div class="player-side">
        ${lifeHtml('player')}
        <div class="nectar">Nectar <span class="drops">${drops}</span> <b>${S.nectar}</b></div>
        <div class="combo-note">${selected
          ? `<b>${esc(selected.name)}</b> — click a glowing row to play it.`
          : 'Play 2 cards of one suit in a round to trigger its Pollination.'}</div>
      </div>
      <div class="hand player-hand">
        ${S.playerHand.map((c, i) => cardHtml(c, {
          cls: `${c.uid === S.selected ? 'selected' : ''} ${canAfford(c) ? '' : 'unaffordable'}`,
          key: String(i + 1),
        })).join('') || '<p style="align-self:center">Your hand is empty — end the turn.</p>'}
      </div>
      <button class="endturn" id="end-btn" ${S.busy || S.over ? 'disabled' : ''}>
        ${S.busy ? 'Striking…' : 'End turn ⚔'}<small>your garden attacks · Enter</small>
      </button>
    </div>
    <div class="logline">${esc(S.log)}</div>
  </div>`;
}

function titleHtml() {
  const heroes = ['royal', 'lancer', 'orchard'].map((id) => cardHtml(makeCard(id))).join('');
  return `<div class="overlay"><div class="title-card">
    <div>
      <div class="kicker">A card duel for one hive</div>
      <h1>The Beekeeper's<br>Gambit</h1>
      <p class="lede">The Wasp Queen has come for your winter honey. Hold three garden
      rows with bees, blossoms and briars — her whole hand and her plan are face-up,
      so the gambit is yours to read.</p>
      <div class="howto">
        <div><b>1 · Spend nectar</b>Play cards into the Meadow, Orchard or Bramble. Costs are in the honeycomb.</div>
        <div><b>2 · Pollinate</b>Two cards of one suit in a round trigger its gift: heal, draw, nectar or a sting.</div>
        <div><b>3 · End the turn</b>Your board strikes down its row, then she plays exactly what she showed you.</div>
      </div>
      <div class="difficulty"><span>Queen:</span>
        ${Object.entries(DIFFS).map(([k, d]) =>
          `<button data-diff="${k}" class="${S.difficulty === k ? 'on' : ''}" title="${d.blurb}">${d.label} · ♥${d.queenHp}</button>`).join('')}
      </div>
      <button class="bigbtn" id="start-btn">Open the hive ⚔</button>
      <p class="keys-note">Mouse: click a card, then a row. Keys: 1–8 pick · Q/W/E rows · Enter end turn · H help · M mute</p>
    </div>
    <div class="hero-fan">${heroes}
      <div class="versus">You ♥24 &nbsp;<b>vs</b>&nbsp; The Wasp Queen ♥${S.queenMax}</div>
    </div>
  </div></div>`;
}

function endHtml() {
  const win = S.over === 'win';
  const petals = win
    ? Array.from({ length: 14 }, (_, i) =>
      `<span class="petal" style="left:${(i * 67) % 600}px;animation-delay:${(i % 7) * 0.45}s">✿</span>`).join('')
    : '';
  return `<div class="overlay"><div class="end-card ${win ? '' : 'lost'}">${petals}
    <div class="glyph-big">${win ? '⬡' : '✳'}</div>
    <h2>${win ? 'WIN — the hive holds!' : 'LOSS — the honey is hers.'}</h2>
    <p>${win
      ? `The Wasp Queen retreats over the fence, and the garden settles back into its long golden hum. Winter is safe — this year.`
      : `Paper wings fold over the combs. The garden is quiet, and somewhere a beekeeper is already planning spring.`}</p>
    <div class="end-stats">
      <div><b>${S.score}</b><span>Score</span></div>
      <div><b>${S.round}</b><span>Rounds</span></div>
      <div><b>${S.combos}</b><span>Pollinations</span></div>
      <div><b>${Math.max(0, S.playerHp)} ♥</b><span>Hive left</span></div>
    </div>
    <div class="row-btns">
      <button class="bigbtn" id="again-btn">Duel again</button>
      <button class="ghostbtn" id="title-btn">Title screen</button>
    </div>
  </div></div>`;
}

function helpHtml() {
  return `<div class="overlay"><div class="help-card">
    <h2>How the gambit works</h2>
    <ul>
      <li><b>Goal:</b> bring the Wasp Queen to ♥0 before she brings your hive to ♥0.</li>
      <li><b>Nectar</b> refills each round and grows 3 → 7. Card costs sit in the honeycomb.</li>
      <li><b>Rows:</b> Meadow, Orchard, Bramble — up to 3 defenders a side. Attackers strike
        Guards first, then the front line, then the hive or Queen behind them.</li>
      <li><b>Keywords:</b> Guard must be attacked first · Swift strikes on play ·
        Thorns reflects damage · Venom destroys whatever it wounds ·
        Bloomheart heals your hive when it reaches the Queen.</li>
      <li><b>Pollination:</b> the 2nd card of a suit each round — ✿ Bloom heals 2,
        ≋ Wing draws, ⬡ Honey grants nectar, ✳ Thorn stings her for 2.</li>
      <li><b>Warned rows:</b> a defender you play into a row her plan targets
        braces for +1 Guard — counter the telegraph, don't just read it.</li>
      <li><b>Her plan is face-up:</b> PLANNED cards and their rows are shown before you
        commit. Block the row she is about to flood, or race her elsewhere.</li>
      <li><b>Keys:</b> 1–8 select a card, Q/W/E choose its row, Enter ends the turn,
        H help, M mute, R new duel.</li>
    </ul>
    <button class="bigbtn" id="help-close">Back to the garden</button>
  </div></div>`;
}

let showHelp = false;
function render() {
  S.floaters = S.floaters.slice(-6);
  app.innerHTML = tableHtml()
    + (S.screen === 'title' ? titleHtml() : '')
    + (S.over ? endHtml() : '')
    + (showHelp ? helpHtml() : '');
  bind();
  if (S.floaters.length) setTimeout(() => { S.floaters = []; }, 1100);
}

function bind() {
  document.querySelectorAll('.player-hand .card').forEach((el) => {
    el.addEventListener('click', () => selectCard(Number(el.dataset.uid)));
  });
  document.querySelectorAll('.row').forEach((el) => {
    el.addEventListener('click', () => {
      const card = S.playerHand.find((c) => c.uid === S.selected);
      if (card) playCard(card, Number(el.dataset.row));
    });
  });
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('end-btn', endTurn);
  on('start-btn', () => { S.screen = 'play'; sfx.play(); render(); });
  on('again-btn', () => { const d = S.difficulty; newGame(d); S.screen = 'play'; render(); });
  on('title-btn', () => { const d = S.difficulty; newGame(d); render(); });
  on('restart-btn', () => { const d = S.difficulty; newGame(d); S.screen = 'play'; render(); });
  on('help-btn', () => { showHelp = true; render(); });
  on('help-close', () => { showHelp = false; render(); });
  on('mute-btn', () => { setMuted(!isMuted()); render(); });
  document.querySelectorAll('[data-diff]').forEach((el) => {
    el.addEventListener('click', () => { newGame(el.dataset.diff); render(); });
  });
}

function selectCard(uid) {
  if (S.busy || S.over || S.screen !== 'play') return;
  const card = S.playerHand.find((c) => c.uid === uid);
  if (!card) return;
  if (!canAfford(card)) {
    sfx.error();
    log(`${card.name} costs ${card.cost} nectar — you have ${S.nectar}.`);
    render();
    return;
  }
  S.selected = S.selected === uid ? null : uid;
  sfx.pick();
  render();
}

document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'h') { showHelp = !showHelp; render(); return; }
  if (k === 'm') { setMuted(!isMuted()); render(); return; }
  if (S.screen === 'title' && (k === 'enter' || k === ' ')) {
    S.screen = 'play'; render(); return;
  }
  if (k === 'r') { const d = S.difficulty; newGame(d); S.screen = 'play'; render(); return; }
  if (S.screen !== 'play' || S.busy || S.over) return;
  if (/^[1-8]$/.test(k)) {
    const card = S.playerHand[Number(k) - 1];
    if (card) selectCard(card.uid);
  } else if (['q', 'w', 'e'].includes(k)) {
    const card = S.playerHand.find((c) => c.uid === S.selected);
    if (card) playCard(card, 'qwe'.indexOf(k));
  } else if (k === 'enter') {
    endTurn();
  } else if (k === 'escape') {
    S.selected = null; showHelp = false; render();
  }
});

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  app.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

// ---------- screenshot staging: real states, seeded ----------
function stageShot(kind) {
  newGame('standard', 20261218);
  if (kind === 'title') { render(); return; }
  S.screen = 'play';
  // A mid-duel table: both boards populated, hands full, plan face-up.
  S.round = 4; S.nectar = 5; S.nectarMax = 6; S.score = 145; S.combos = 2;
  S.playerHp = 19; S.queenHp = 16;
  S.rows[0].mine.push(makeCard('poppy'), makeCard('scout'));
  S.rows[0].foes.push(makeCard('raider'));
  S.rows[1].mine.push(makeCard('keeper'), makeCard('dancer'));
  S.rows[1].foes.push(makeCard('husk'), makeCard('marauder'));
  S.rows[2].mine.push(makeCard('briar'));
  S.rows[2].foes.push(makeCard('assassin'));
  S.rows[1].foes[1].hp = 2;
  S.playerHand = ['lancer', 'medic', 'volley', 'squadron', 'shower'].map(makeCard);
  S.queenHand = ['brute', 'drone', 'raid', 'nest', 'assassin'].map(makeCard);
  S.selected = S.playerHand[0].uid;
  S.log = 'Round 4. Her Brute is coming for the Meadow — your Lancer is ready.';
  planQueenTurn();
  if (kind === 'win') {
    S.queenHp = 0; S.playerHp = 11; S.round = 8; S.score = 485; S.combos = 5;
    S.over = 'win'; S.selected = null;
    S.log = 'The Amber Squadron reaches the Queen for 5!';
  }
  if (kind === 'loss') {
    S.playerHp = 0; S.queenHp = 9; S.round = 9; S.score = 260; S.combos = 3;
    S.over = 'loss'; S.selected = null;
    S.log = 'August Swarm tears at your hive for 7!';
  }
  render();
}

if (SHOT) stageShot(SHOT);
else { newGame('standard'); render(); }
fitStage();
