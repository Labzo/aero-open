import { test } from 'node:test';
import assert from 'node:assert/strict';
import { C, checkSetup, layover, LINES, VEHICLES, route, newGame, playMonth, changeLease, summary, requiredUnits, sanitizeGame, defaultPolicy, capexM, type Setup, type LineSetup, type Game } from './sim.ts';

const TT: LineSetup = { line: 'szhmv', service: 'local', from: 0, to: 13, vehicle: 'chamois', bought: 2, leased: 3, charger: false, depot: 'rented' };
const L75: LineSetup = { line: 'l075', service: 'local', from: 0, to: 14, vehicle: 'chameleon', bought: 1, leased: 4, charger: true, depot: 'rented' };
const S: Setup = { company: 'Teszt Vasút', lines: [TT], seed: 7 };
const year = (g: Game) => { for (let i = 0; i < 12; i++) g = playMonth(g); return g; };

test('setup rules per line', () => {
  assert.equal(checkSetup({ ...S, lines: [{ ...TT, vehicle: 'chameleon' }] })?.err, 'incompatible');
  assert.equal(checkSetup({ ...S, lines: [{ ...L75, charger: false }] })?.err, 'needCharger');
  assert.deepEqual(checkSetup({ ...S, lines: [TT, { ...TT }] }), { err: 'duplicate', at: 1 });
  assert.equal(checkSetup({ ...S, lines: [] })?.err, 'noLine');
  assert.equal(checkSetup({ ...S, lines: [{ ...TT, bought: 0, leased: 0 }] })?.err, 'noFleet');
  assert.equal(checkSetup({ ...S, lines: [{ ...TT, bought: 11 }] })?.err, 'cash');
  assert.equal(checkSetup({ ...S, company: '' })?.err, 'company');
  assert.equal(checkSetup({ ...S, lines: [TT, L75] }), null);
  assert.equal(layover(route(TT), VEHICLES.chamois, false), 10);
  assert.equal(checkSetup({ ...S, lines: [{ ...TT, service: 'express' }] })?.err, 'noService');
  assert.equal(checkSetup({ ...S, lines: [{ ...L75, from: 6, to: 6 }] })?.err, 'section');
  // ugyanazon a vonalon helyi + távolsági, vagy két nem átfedő helyi szakasz megengedett
  assert.equal(checkSetup({ ...S, lines: [L75, { ...L75, service: 'express', bought: 0 }] }), null);
  assert.equal(checkSetup({ ...S, lines: [{ ...L75, to: 6, charger: false }, { ...L75, from: 6, bought: 0 }] }), null);
  assert.equal(checkSetup({ ...S, lines: [{ ...L75, to: 8 }, { ...L75, from: 6, bought: 0 }] })?.err, 'duplicate');
});
test('own depot costs capex', () => {
  assert.equal(capexM({ ...S, lines: [{ ...TT, depot: 'own' }] }) - capexM(S), C.depot.own.capexM);
});
test('routes: sections, express stops, all line profiles valid', () => {
  for (const L of Object.values(LINES)) {
    const kms = L.stations.map(x => x[0]);
    assert.ok(kms.every((k, i) => i === 0 || k > kms[i - 1]), L.id);
    assert.ok(L.sections.every(i => i < L.stations.length) && L.express.every(i => i < L.stations.length), L.id);
  }
  const loc = route(L75), exp = route({ ...L75, service: 'express' }), half = route({ ...L75, to: 6 });
  assert.equal(loc.stops.length, 15); assert.ok(exp.stops.length < loc.stops.length); assert.ok(exp.runMin.chameleon! < loc.runMin.chameleon!);
  assert.equal(half.km, 30); assert.equal(half.stops.at(-1), 'Diósjenő');
  assert.equal(route(TT).runMin.chameleon, null); // a villamosvonalra nem fér be
  assert.equal(route({ line: 'l001', service: 'express', from: 0, to: 9 }).km, 254);
  // a nagysebességű jármű csak a tervezett NSV-n jár; ott a teljes út ~5,5 óra (Telex 2021)
  assert.equal(route(L75).runMin.cheetah, null);
  const nsv = route({ line: 'nsv', service: 'express', from: 0, to: 6 }).runMin.cheetah!;
  assert.ok(nsv >= 300 && nsv <= 345, String(nsv));
  assert.ok(route({ line: 'nsv', service: 'express', from: 0, to: 2 }).runMin.cheetah! < 120);
});
test('required fleet', () => { assert.equal(requiredUnits(TT, 30), 4); assert.equal(requiredUnits(TT, 60), 2); });
test('two-line year is deterministic and sums lines', () => {
  const s = { ...S, lines: [TT, L75] };
  const a = year(newGame(s, defaultPolicy(s))), b = year(newGame(s, defaultPolicy(s)));
  assert.equal(a.over, 'done'); assert.deepEqual(a.log, b.log);
  const m = a.log[5];
  assert.equal(m.lines.length, 2);
  assert.ok(Math.abs(m.passengers - m.lines[0].passengers - m.lines[1].passengers) < 1);
  assert.ok(summary(a).trainKm > 0);
});
test('ads bring revenue', () => {
  const p = defaultPolicy(S), q = { ...defaultPolicy(S), ads: { vehicles: true, stops: true, papers: true } };
  const a = playMonth(newGame(S, p)), b = playMonth(newGame(S, q));
  assert.equal(a.log[0].ads, 0); assert.ok(b.log[0].ads > 5 * C.ads.vehicleEurMonth);
});
test('campaign raises awareness, costs money, resets', () => {
  const g = newGame(S, { ...defaultPolicy(S), campaign: 'tv' });
  const a = playMonth(g);
  assert.equal(a.log[0].campaign, 150000); assert.equal(a.awareness, 0.08); assert.equal(a.policy.campaign, 'none');
  const b = playMonth(a); assert.equal(b.awareness, 0.04);
  const base = playMonth(newGame(S, defaultPolicy(S)));
  assert.ok(a.log[0].passengers >= base.log[0].passengers);
});
test('seasonal action: discount, more passengers, resets', () => {
  const base = playMonth(newGame(S, defaultPolicy(S))), a = playMonth(newGame(S, { ...defaultPolicy(S), seasonal: true }));
  assert.ok(a.log[0].passengers > base.log[0].passengers); assert.equal(a.log[0].campaign, 5000); assert.equal(a.policy.seasonal, false);
  assert.equal(C.themes.length, 12);
});
test('lease change per line and sanitize', () => {
  const s = { ...S, lines: [TT, L75] }; const g = newGame(s, defaultPolicy(s));
  assert.equal(changeLease(g, 1, 1).lines[1].units.length, 6); assert.equal(changeLease(g, 0, -1).lines[0].units.length, 4);
  assert.equal(g.lines[0].units.length, 5);
  assert.deepEqual(sanitizeGame(JSON.parse(JSON.stringify(g))), g);
  assert.equal(sanitizeGame({ v: 1 }), null);
});
test('balance probe', () => {
  for (const [name, s] of [['TT', { ...S }], ['L75', { ...S, lines: [L75] }], ['both', { ...S, lines: [TT, L75] }], ['L75 helyi+távolsági', { ...S, lines: [L75, { ...L75, service: 'express', bought: 0 }] }]] as const) {
    const g = year(newGame(s, defaultPolicy(s))); const x = summary(g);
    console.log(name, Math.round(x.profit / 1e3), 'k€', x.passengers, (x.punctuality * 100).toFixed(1), x.stars);
  }
});
