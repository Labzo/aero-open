import './style.css';
import {
  C, LINES, VEHICLES, route, capexM, changeLease, checkSetup, defaultPolicy, layover, newGame, playMonth, requiredUnits, sanitizeGame, summary,
  type Ads, type Campaign, type DepotKind, type EventId, type Fare, type Game, type Headway, type LineId, type LineResult, type LineSetup, type Maint, type Route, type Service, type MonthResult, type Setup, type SetupError, type VehicleId,
} from './sim';
import { L, lang, locale, setLang } from './i18n';

const KEY = 'aero-v3';
const MONTHS = lang === 'en'
  ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  : ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
const THEMES_EN = ['New Year resolutions', "Valentine's Day", "Women's Day", 'Easter', 'May Day', 'Graduations and start of holidays', 'Summer holidays', 'Summer festivals', 'Back to school', 'Autumn break', "All Saints' Day", 'Advent and Christmas'];
const theme = (m: number) => (lang === 'en' ? THEMES_EN[m] : C.themes[m]);
const ROLE_EN: Record<VehicleId, string> = { chameleon: 'S-Bahn / regional BEMU', chamois: 'tram-train BEMU', cheetah: 'high-speed electric multiple unit (assumption)' };
const role = (id: VehicleId) => (lang === 'en' ? ROLE_EN[id] : VEHICLES[id].role);
const NOTE_EN: Record<LineId, string> = {
  l001: 'approximate: station km and speeds from our own line profile; only the main stations are known, so only express service runs here',
  l005: 'approximate: intermediate stops evenly spaced, unnamed',
  l047: 'approximate: km values to be checked; reopened 2026-08-01',
  l071: 'approximate: electrification of the Vácrátót–Vác section to be checked',
  l075: 'stops: MÁV engineering-works notice (2026); km values evenly spaced',
  l142: 'stop list from the MÁV timetable, km values estimated; current state',
  szhmv: 'approximate: section lengths from MÁV Group and London Reconnections (2021), urban stops evenly spaced',
  m5b: 'PLANNED line. Stops and route: Főmterv map, inner-city section of the north–south regional rapid railway (metros.hu); speed: planned 80 km/h in tunnel, 100 km/h on the surface (Budapesti Fonódó blog, 2024). Assumption: km measured from the map with an estimated scale; the Kolosy tér – Margit Bridge Buda branch is not included',
  m5m: 'PLANNED line. Stops and route: Főmterv map, inner-city section of the north–south regional rapid railway (metros.hu); speed: planned 80 km/h in tunnel, 100 km/h on the surface (Budapesti Fonódó blog, 2024). Assumption: km measured from the map with an estimated scale; the Kolosy tér – Margit Bridge Buda branch is not included',
  nsv: 'PLANNED line. Sources: beruhazas.gov.hu (cities served, 320 km of new alignment), Telex 2018 (Hungarian section 160–170 km), Telex 2021 (350 km/h design, 250–320 km/h operating speed, Bratislava under 2 hours, Warsaw 5.5 hours). The location of Győr and the km and speeds beyond the border are assumptions, with running time tuned to 5.5 hours',
};
const note = (id: LineId) => (lang === 'en' ? NOTE_EN[id] : LINES[id].note);
const lname = (n: string) => (lang === 'en' ? n.replace('(tervezett nagysebességű vasút)', '(planned high-speed railway)').replace('(tervezett)', '(planned)') : n);
const rlabel = (r: Route) => (lang === 'en' ? r.label.replace(' · távolsági · ', ' · express · ').replace(' · helyi · ', ' · local · ').replace(' · teljes vonal', ' · whole line') : r.label);
const ERR: Record<SetupError, string> = {
  company: L('Adj nevet a cégednek (min. 2 karakter).', 'Give your company a name (at least 2 characters).'),
  noLine: L('Legalább egy vonal kell.', 'You need at least one line.'),
  duplicate: L('Ezt a szakaszt ugyanezzel a forgalomtípussal már egy másik sorban vállaltad. Válassz másik szakaszt vagy másik forgalomtípust.', 'You already run this section with the same service type in another row. Pick another section or service type.'),
  section: L('A szakasz eleje legyen a vége előtt.', 'The start of the section must come before its end.'),
  noService: L('Ezen a vonalon ez a forgalomtípus nem érhető el.', 'This service type is not available on this line.'),
  noFleet: L('Legalább egy járművet vegyél vagy lízingelj.', 'Buy or lease at least one vehicle.'),
  incompatible: L('A 75 m-es Chameleon nem fér el a villamosvonal ívein: ezen a vonalon csak a Chamois közlekedhet.', 'The 75 m Chameleon does not fit the tram curves: only the Chamois can run on this line.'),
  needCharger: L('Ezen a vonalon az akku nem elég oda-vissza: építs töltőt a végállomásra.', 'The battery is not enough for a round trip on this line: build a charger at the terminus.'),
  cash: L('Erre nincs elég induló tőkéd: vegyél kevesebbet, a többit lízingeld.', 'Your starting capital is not enough: buy fewer and lease the rest.'),
};
const EVENT: Record<Exclude<EventId, null>, string> = {
  winter: L('❄️ Tél: fűtés miatt több energia, több késés és meghibásodás.', '❄️ Winter: more energy for heating, more delays and breakdowns.'),
  heat: L('🌡️ Hőség: klíma, több meghibásodás, lassújelek.', '🌡️ Heatwave: air conditioning, more breakdowns, speed restrictions.'),
  works: L('🚧 Pályafelújítás: két hétig fele annyi menet.', '🚧 Track renewal: half the trips for two weeks.'),
  festival: L('🎉 Fesztivál a vonal mentén: megugrik az utasszám.', '🎉 Festival along the line: ridership jumps.'),
  vandal: L('🖌️ Rongálás: pár napig több késés.', '🖌️ Vandalism: more delays for a few days.'),
};
const HEADWAY: Record<Headway, string> = { 10: L('10 percenként', 'every 10 min'), 15: L('15 percenként', 'every 15 min'), 30: L('30 percenként', 'every 30 min'), 60: L('óránként', 'hourly'), 120: L('kétóránként', 'every 2 hours') };
const FARE: Record<Fare, string> = { low: L('Alacsony (5 ct/km)', 'Low (5 ct/km)'), mid: L('Közepes (8 ct/km)', 'Medium (8 ct/km)'), high: L('Magas (12 ct/km)', 'High (12 ct/km)') };
const MAINT: Record<Maint, string> = { basic: L('Alap (olcsó, több hiba)', 'Basic (cheap, more faults)'), standard: L('Normál', 'Standard'), premium: L('Prémium (drága, kevés hiba)', 'Premium (expensive, few faults)') };

let game: Game | null = load();
const draft: Setup = { company: '', lines: [{ line: 'szhmv', service: 'local', from: 0, to: 13, vehicle: 'chamois', bought: 2, leased: 2, charger: false, depot: 'rented' }], seed: Math.floor(Math.random() * 1e9) };
const CAMPAIGN: Record<Campaign, string> = {
  none: L('Nincs kampány', 'No campaign'),
  tv: `${L('TV-kampány', 'TV campaign')} (${C.campaigns.tv.costK} k€)`,
  social: `${L('Közösségi média', 'Social media')} (${C.campaigns.social.costK} k€)`,
  internal: `${L('Belső reklám a járműveken és megállókban', 'In-house ads on vehicles and at stops')} (${C.campaigns.internal.costK} k€)`,
  combined: `${L('Összetett kampány: TV + közösségi + belső', 'Combined campaign: TV + social + in-house')} (${C.campaigns.combined.costK} k€)`,
};
const ADS: Record<keyof Ads, string> = {
  vehicles: L(`Reklám a járműveken (${C.ads.vehicleEurMonth} €/jármű/hó, kicsit rontja az utasélményt)`, `Ads on vehicles (${C.ads.vehicleEurMonth} €/vehicle/month, slightly worse passenger experience)`),
  stops: L(`Reklám a megállókban (${C.ads.stopEurMonth} €/megálló/hó)`, `Ads at stops (${C.ads.stopEurMonth} €/stop/month)`),
  papers: L(`Ingyenes reklámújságok beengedése (${C.ads.paperBaseEurMonth} €/hó + utasonként)`, `Allow free ad newspapers (${C.ads.paperBaseEurMonth} €/month + per passenger)`),
};

function load(): Game | null { try { return sanitizeGame(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return null; } }
function save(): void { try { game ? localStorage.setItem(KEY, JSON.stringify(game)) : localStorage.removeItem(KEY); } catch { /* */ } }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e;
}
const eur = (n: number) => `${n < 0 ? '−' : ''}${new Intl.NumberFormat(locale, { maximumFractionDigits: n !== 0 && Math.abs(n) < 1e6 ? 0 : 2 }).format(Math.abs(n) >= 1e6 ? Math.abs(n) / 1e6 : Math.abs(n))} ${Math.abs(n) >= 1e6 ? 'M€' : '€'}`;
const num = (n: number) => new Intl.NumberFormat(locale).format(Math.round(n));
const pct = (x: number) => `${lang === 'en' ? (x * 100).toFixed(1) : (x * 100).toFixed(1).replace('.', ',')}%`;

function radio<T extends string | number>(name: string, opts: Record<string, string>, val: T, on: (v: T) => void, disabled: (k: string) => boolean = () => false): HTMLElement {
  const g = el('div', 'radios'); g.setAttribute('role', 'radiogroup');
  for (const [k, label] of Object.entries(opts)) {
    const l = el('label', 'radio'); const i = el('input'); i.type = 'radio'; i.name = name; i.value = k;
    i.checked = String(val) === k; i.disabled = disabled(k);
    i.onchange = () => on((typeof val === 'number' ? Number(k) : k) as T);
    l.append(i, el('span', '', label)); g.append(l);
  }
  return g;
}
function block(title: string, ...kids: (Element | string)[]): HTMLElement {
  const s = el('section', 'card'); s.append(el('h2', '', title)); for (const k of kids) s.append(typeof k === 'string' ? el('p', 'meta', k) : k); return s;
}
function stepper(label: string, val: number, min: number, max: number, on: (v: number) => void): HTMLElement {
  const w = el('div', 'stepper'); const b1 = el('button', 'alt small', '−'); const b2 = el('button', 'alt small', '+');
  b1.type = b2.type = 'button'; b1.disabled = val <= min; b2.disabled = val >= max;
  b1.onclick = () => on(val - 1); b2.onclick = () => on(val + 1);
  b1.setAttribute('aria-label', `${label} ${L('csökkentése', 'decrease')}`); b2.setAttribute('aria-label', `${label} ${L('növelése', 'increase')}`);
  w.append(el('span', '', label), b1, el('b', '', String(val)), b2); return w;
}

function lineMap(r: Route): SVGSVGElement {
  const line = r.line; const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 1000 120'); svg.setAttribute('class', 'map');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `${rlabel(r)}: ${r.stops.join(' – ')}`);
  const mk = (t: string, a: Record<string, string | number>) => { const e = document.createElementNS(ns, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; };
  const km0 = line.stations[r.from][0], km1 = line.stations[r.to][0];
  const X = (km: number) => 40 + ((km - km0) / (km1 - km0)) * 920;
  svg.append(mk('line', { x1: 40, y1: 50, x2: 960, y2: 50, class: 'track' }));
  for (const [a, b] of line.wire) { const s0 = Math.max(a, km0), s1 = Math.min(b, km1); if (s1 > s0) svg.append(mk('line', { x1: X(s0), y1: 50, x2: X(s1), y2: 50, class: 'wire' })); }
  const served = line.stations.map((st, i) => ({ st, i })).filter(x => r.stops.includes(x.st[1]) && x.i >= r.from && x.i <= r.to);
  const major = new Set([r.from, r.to, ...line.sections, ...line.express]);
  const span = km1 - km0, near = (k: number) => k - km0 < span * 0.06 || km1 - k < span * 0.06;
  const labelled = (served.length <= 10 ? served : served.filter(x => major.has(x.i))).filter(x => x.i === r.from || x.i === r.to || !near(x.st[0]));
  served.forEach(({ st, i }) => { const end = i === r.from || i === r.to; svg.append(mk('circle', { cx: X(st[0]), cy: 50, r: end ? 10 : 6, class: 'stop' })); });
  labelled.forEach(({ st, i }, n) => {
    const t = mk('text', { x: X(st[0]), y: n % 2 ? 92 : 28, 'text-anchor': i === r.from ? 'start' : i === r.to ? 'end' : 'middle', class: 'lbl' }); t.textContent = st[1]; svg.append(t);
  });
  return svg;
}
function select(id: string, opts: [string, string][], val: string, on: (v: string) => void): HTMLSelectElement {
  const s = el('select'); s.id = id; for (const [k, t] of opts) { const o = el('option', '', t); o.value = k; o.selected = k === val; s.append(o); }
  s.onchange = () => on(s.value); return s;
}
function labelled(text: string, ctrl: HTMLElement): HTMLElement { const w = el('label', 'field'); w.append(el('span', 'meta', text), ctrl); return w; }
const SERVICE: Record<Service, string> = { local: L('Helyi forgalom: minden megállóban megáll', 'Local service: stops at every stop'), express: L('Távolsági forgalom: csak a fő állomásokon áll meg, gyorsabb, drágább jegy (nagysebességű vonalon még drágább), kevesebb közszolgáltatási díj', 'Express service: main stations only, faster, higher fare (even higher on high-speed lines), less public service payment') };
function fixLine(l: LineSetup): void {
  const line = LINES[l.line];
  if (l.service === 'local' && !line.local) l.service = 'express';
  if (l.service === 'express' && !line.express.length) l.service = 'local';
  if (!line.sections.includes(l.from)) l.from = line.sections[0];
  if (!line.sections.includes(l.to) || l.to <= l.from) l.to = line.sections.find(x => x > l.from) ?? line.sections.at(-1)!;
  if (route(l).runMin[l.vehicle] === null) l.vehicle = 'chamois';
  if (layover(route(l), VEHICLES[l.vehicle], false) === null) l.charger = true; // töltő nélkül nem járható
}

// ---------- beállítás ----------
const DEPOT: Record<DepotKind, string> = {
  rented: L(`Bérelt telephely a vonal mentén (${C.depot.rented.monthlyK} e€/hó, ${C.depot.rented.tracks} javítóvágány)`, `Rented depot along the line (${C.depot.rented.monthlyK} k€/month, ${C.depot.rented.tracks} repair tracks)`),
  own: L(`Saját telephely (${C.depot.own.capexM} M€ beruházás, ${C.depot.own.monthlyK} e€/hó, ${C.depot.own.tracks} javítóvágány, gyorsabb nagyjavítás)`, `Own depot (${C.depot.own.capexM} M€ investment, ${C.depot.own.monthlyK} k€/month, ${C.depot.own.tracks} repair tracks, faster overhauls)`),
};
const dec = (n: number) => (lang === 'en' ? String(n) : String(n).replace('.', ','));

function lineCard(i: number): HTMLElement {
  const l = draft.lines[i]; const line = LINES[l.line], v = VEHICLES[l.vehicle], r = route(l);
  const c = el('section', 'card'); const h = el('div', 'cardhead'); h.append(el('h2', '', L(`${i + 1}. vonal`, `Line ${i + 1}`)));
  if (draft.lines.length > 1) { const rm = el('button', 'alt small danger', L('Vonal törlése', 'Remove line')); rm.type = 'button'; rm.onclick = () => { draft.lines.splice(i, 1); setupScreen(); }; h.append(rm); }
  c.append(h);
  const lineOpts: [string, string][] = Object.values(LINES).map(x => [x.id, `${x.num} · ${lname(x.name)} (${dec(x.stations.at(-1)![0])} km)`]);
  const secOpts = (from: boolean): [string, string][] => line.sections.filter(k => (from ? k < line.stations.length - 1 : k > l.from)).map(k => [String(k), line.stations[k][1]]);
  const sec = el('div', 'row');
  sec.append(
    labelled(L('Honnan', 'From'), select(`from${i}`, secOpts(true), String(l.from), x => { l.from = Number(x); fixLine(l); setupScreen(); })),
    labelled(L('Hová', 'To'), select(`to${i}`, secOpts(false), String(l.to), x => { l.to = Number(x); fixLine(l); setupScreen(); })),
  );
  c.append(el('h3', '', L('Vonal', 'Line')), labelled(L('Vonal', 'Line'), select(`line${i}`, lineOpts, l.line, x => { l.line = x as LineId; l.service = 'local'; l.from = 0; l.to = LINES[l.line].stations.length - 1; fixLine(l); setupScreen(); })),
    el('p', 'meta', `${L('Adatminőség', 'Data quality')}: ${note(line.id)}.`));
  c.append(el('h3', '', L('Szakasz', 'Section')), line.sections.length > 2 ? sec : el('p', 'meta', L('Ezen a vonalon csak a teljes vonal vállalható.', 'Only the whole line can be operated here.')));
  c.append(el('h3', '', L('Forgalom típusa', 'Service type')), radio<Service>(`svc${i}`, SERVICE, l.service, x => { l.service = x; fixLine(l); setupScreen(); }, k => (k === 'local' ? !line.local : !line.express.length)), lineMap(r));
  const vehOpts: Record<string, string> = {};
  for (const x of Object.values(VEHICLES)) vehOpts[x.id] = `${x.name} (${L('Vízió', 'Vision')}) · ${role(x.id)} · ${x.lengthM} m, ${x.vmax} km/h, ${x.capacity} ${L('fő', 'pax')}, ${L('akku', 'battery')} ${x.batteryKwh} kWh · ${dec(x.priceM)} M€ ${L('vagy', 'or')} ${x.leaseK} ${L('e€/hó', 'k€/month')}`;
  c.append(el('h3', '', L('Jármű', 'Vehicle')), radio<VehicleId>(`veh${i}`, vehOpts, l.vehicle, x => { l.vehicle = x; fixLine(l); setupScreen(); }, k => r.runMin[k as VehicleId] === null));
  const fleet = el('div', 'row');
  fleet.append(stepper(L('Vásárolt', 'Bought'), l.bought, 0, 10, x => { l.bought = x; setupScreen(); }), stepper(L('Lízingelt', 'Leased'), l.leased, 0, 20, x => { l.leased = x; setupScreen(); }));
  const ch = el('label', 'check'); const ci = el('input'); ci.type = 'checkbox'; ci.checked = l.charger; ci.onchange = () => { l.charger = ci.checked; setupScreen(); };
  ch.append(ci, el('span', '', `${L('Töltőállomás a végállomáson', 'Charger at the terminus')} (${dec(C.chargerM)} M€)`));
  c.append(el('h3', '', L('Flotta', 'Fleet')), fleet, ch, el('h3', '', L('Járműtelephely', 'Depot')), radio<DepotKind>(`dep${i}`, DEPOT, l.depot, x => { l.depot = x; setupScreen(); }));
  const lay = layover(r, v, l.charger);
  const facts = el('ul', 'facts');
  facts.append(el('li', '', L(`${dec(r.km)} km, ${r.stops.length} megálló, ebből villamosított: ${dec(r.electrifiedKm)} km`, `${dec(r.km)} km, ${r.stops.length} stops, electrified: ${dec(r.electrifiedKm)} km`)));
  if (r.runMin[v.id] !== null) {
    facts.append(el('li', '', L(`Menetidő egy irányban: ${r.runMin[v.id]} perc, forduló: ${lay ?? '–'} perc`, `Running time one way: ${r.runMin[v.id]} min, layover: ${lay ?? '–'} min`)));
    facts.append(el('li', '', L(`Forgalomban kell (óránként): ${requiredUnits(l, 60)} jármű, 30 percenként: ${requiredUnits(l, 30)}. Ajánlott tartalék: +1–2`, `Needed in service (hourly): ${requiredUnits(l, 60)} vehicles, every 30 min: ${requiredUnits(l, 30)}. Recommended spare: +1–2`)));
  }
  c.append(facts);
  return c;
}

function setupScreen(): void {
  const m = $('main'); m.replaceChildren();
  const chk = checkSetup(draft);
  const name = el('input'); name.id = 'company'; name.maxLength = 40; name.placeholder = L('pl. Ipoly Expressz Zrt.', 'e.g. Ipoly Express Ltd.'); name.value = draft.company;
  name.oninput = () => { draft.company = name.value; const e = checkSetup(draft); $('setupErr').textContent = e && e.err !== 'company' ? errText(e) : ''; ($('start') as HTMLButtonElement).disabled = !!e; };
  const nameL = el('label', '', L('Cégnév', 'Company name')); nameL.htmlFor = 'company';
  m.append(el('p', 'intro', L('Te vezeted egy magánvasúti operátor első évét: vonalakat indítasz, járműveket és telephelyet szerzel be, menetrendet és jegyárat állítasz, reklámfelületet adsz el, kampányolsz, és a végén kiderül, nyereséges-e a cég. A járművek „Vízió” koncepciók. Minden összeg euróban, 2025-ös árszinten.', 'You run the first year of a private rail operator: you open lines, get vehicles and depots, set timetables and fares, sell advertising, run campaigns, and at the end you find out whether the company made a profit. The vehicles are "Vision" concepts. All amounts are in euros at 2025 prices.')));
  const company = el('section', 'card'); company.append(nameL, name); m.append(company);
  draft.lines.forEach((_, i) => m.append(lineCard(i)));
  if (draft.lines.length < C.maxLines) {
    const add = el('button', 'alt', L('+ Új vonal hozzáadása', '+ Add a line')); add.type = 'button'; add.id = 'addLine';
    add.onclick = () => {
      const free = (Object.keys(LINES) as LineId[]).find(k => !draft.lines.some(x => x.line === k)) ?? 'l075';
      const nl: LineSetup = { line: free, service: 'local', from: 0, to: LINES[free].stations.length - 1, vehicle: 'chameleon', bought: 0, leased: 0, charger: false, depot: 'rented' };
      fixLine(nl); nl.charger = layover(route(nl), VEHICLES[nl.vehicle], false) === null; nl.leased = requiredUnits(nl, 60) + 1; draft.lines.push(nl); setupScreen();
    };
    const r = el('div', 'row'); r.append(add); m.append(r);
  }
  const facts = el('ul', 'facts');
  facts.append(el('li', '', L(`Induló tőke: ${C.startCashM} M€, ebből beruházás: ${dec(Math.round(capexM(draft) * 10) / 10)} M€`, `Starting capital: ${C.startCashM} M€, of which investment: ${dec(Math.round(capexM(draft) * 10) / 10)} M€`)), el('li', '', `${L('Vonalak', 'Lines')}: ${draft.lines.length}`));
  const startB = el('button', '', L('▶ Indul az év', '▶ Start the year')); startB.id = 'start'; startB.type = 'button'; startB.disabled = !!chk;
  startB.onclick = () => { if (checkSetup(draft)) return; game = newGame(draft, defaultPolicy(draft)); save(); playScreen(); };
  const errP = el('p', 'err', chk && chk.err !== 'company' ? errText(chk) : ''); errP.id = 'setupErr'; errP.setAttribute('role', 'alert');
  m.append(block(L('Összegzés', 'Summary'), facts, errP, startB));
}
function errText(e: { err: SetupError; at?: number }): string { return (e.at !== undefined ? L(`${e.at + 1}. vonal: `, `Line ${e.at + 1}: `) : '') + ERR[e.err]; }

// ---------- játék ----------
function kpi(label: string, val: string, cls = ''): HTMLElement { const d = el('div', `stat ${cls}`); d.append(el('span', 'meta', label), el('b', '', val)); return d; }
function check(label: string, val: boolean, on: (v: boolean) => void): HTMLElement {
  const l = el('label', 'check'); const i = el('input'); i.type = 'checkbox'; i.checked = val; i.onchange = () => on(i.checked); l.append(i, el('span', '', label)); return l;
}

function playScreen(): void {
  if (!game) return setupScreen();
  if (game.over) return endScreen();
  const g = game; const m = $('main'); m.replaceChildren();
  const last = g.log.at(-1);
  const head = el('div', 'gamehead');
  head.append(el('h2', '', lang === 'en' ? `${g.setup.company} · ${MONTHS[g.month]} 2030` : `${g.setup.company} · 2030. ${MONTHS[g.month]}`), el('p', 'meta', L(`${g.lines.length} vonal · ${g.lines.reduce((a, x) => a + x.units.length, 0)} jármű`, `${g.lines.length} line${g.lines.length === 1 ? '' : 's'} · ${g.lines.reduce((a, x) => a + x.units.length, 0)} vehicles`)));
  const k = el('div', 'sum');
  k.append(
    kpi(L('Pénzeszköz', 'Cash'), eur(g.cash), g.cash < 0 ? 'bad' : ''),
    kpi(L('Előző havi eredmény', 'Last month result'), last ? eur(last.profit) : '–', last && last.profit < 0 ? 'bad' : ''),
    kpi(L('Pontosság', 'Punctuality'), last ? pct(last.punctuality) : '–', last && last.punctuality < C.punctTarget ? 'bad' : ''),
    kpi(L('Ismertség (PR)', 'Awareness (PR)'), `+${pct(g.awareness)}`),
  );
  const set = (f: (x: Game) => void) => { const n = structuredClone(g); f(n); game = n; save(); playScreen(); };
  m.append(head, k);
  g.lines.forEach((ls, i) => {
    const l = g.setup.lines[i], r = route(l), v = VEHICLES[l.vehicle], lp = g.policy.lines[i];
    const need = requiredUnits(l, lp.headway), leased = ls.units.filter(u => u.leased).length;
    const c = el('section', 'card');
    c.append(el('h2', '', rlabel(r)), el('p', 'meta', L(`${r.line.name} · ${dec(r.km)} km · ${v.name} (Vízió) · ${ls.units.length} jármű (${leased} lízingelt) · ${l.depot === 'own' ? 'saját' : 'bérelt'} telephely`, `${lname(r.line.name)} · ${dec(r.km)} km · ${v.name} (Vision) · ${ls.units.length} vehicles (${leased} leased) · ${l.depot === 'own' ? 'own' : 'rented'} depot`)), lineMap(r));
    const grid = el('div', 'ctrl');
    const col = (t: string, x: HTMLElement) => { const d = el('div'); d.append(el('h3', '', t), x); return d; };
    grid.append(
      col(L('Követési idő', 'Headway'), radio<Headway>(`hw${i}`, HEADWAY as Record<string, string>, lp.headway, x => set(n => { n.policy.lines[i].headway = x; }))),
      col(L('Jegyár', 'Fare'), radio<Fare>(`fare${i}`, FARE, lp.fare, x => set(n => { n.policy.lines[i].fare = x; }))),
    );
    const row = el('div', 'row');
    const add = el('button', 'alt', L(`+1 lízing (${v.leaseK} e€/hó)`, `+1 lease (${v.leaseK} k€/month)`)); add.type = 'button'; add.onclick = () => { game = changeLease(g, i, 1); save(); playScreen(); };
    const rem = el('button', 'alt', L('−1 lízing visszaadása', '−1 return lease')); rem.type = 'button'; rem.disabled = !leased || ls.units.length <= 1;
    rem.onclick = () => { game = changeLease(g, i, -1); save(); playScreen(); };
    row.append(add, rem, el('span', ls.units.length < need ? 'warn' : 'meta', L(`Forgalomban kell: ${need}, van: ${ls.units.length}${ls.units.length < need ? ' – kevés, menetek maradnak ki!' : ls.units.length === need ? ' – nincs tartalék' : ''}`, `Needed: ${need}, have: ${ls.units.length}${ls.units.length < need ? ' – too few, trips will be cancelled!' : ls.units.length === need ? ' – no spare' : ''}`)));
    c.append(grid, row); m.append(c);
  });
  const co = el('section', 'card'); co.append(el('h2', '', L('Cégszintű döntések erre a hónapra', 'Company decisions for this month')));
  const grid = el('div', 'ctrl');
  const col = (t: string, ...x: HTMLElement[]) => { const d = el('div'); d.append(el('h3', '', t), ...x); return d; };
  const th = theme(g.month);
  grid.append(
    col(L('Karbantartás', 'Maintenance'), radio<Maint>('maint', MAINT, g.policy.maint, x => set(n => { n.policy.maint = x; }))),
    col(L('Reklámbevétel', 'Ad revenue'), ...(Object.keys(ADS) as (keyof Ads)[]).map(key => check(ADS[key], g.policy.ads[key], x => set(n => { n.policy.ads[key] = x; })))),
    col(L('PR-kampány (csak erre a hónapra)', 'PR campaign (this month only)'), radio<Campaign>('camp', CAMPAIGN, g.policy.campaign, x => set(n => { n.policy.campaign = x; })),
      check(L(`Csatlakozás a havi akcióhoz: ${th} (−${C.seasonal.discount * 100}% jegyár, ${C.seasonal.costK} e€)`, `Join the monthly promotion: ${th} (−${C.seasonal.discount * 100}% fare, ${C.seasonal.costK} k€)`), g.policy.seasonal, x => set(n => { n.policy.seasonal = x; }))),
  );
  const go = el('button', 'big', L(`▶ ${MONTHS[g.month]} lejátszása`, `▶ Play ${MONTHS[g.month]}`)); go.type = 'button';
  go.onclick = () => { game = playMonth(g); save(); playScreen(); };
  co.append(grid, go); m.append(co);
  if (last) m.append(monthCard(last));
  if (g.log.length) m.append(logTable(g.log));
  m.append(restartRow());
}

function monthCard(r: MonthResult): HTMLElement {
  const setup = game!.setup.lines;
  const c = el('section', 'card'); c.append(el('h2', '', L(`${MONTHS[r.month]} eredménye`, `${MONTHS[r.month]} results`)));
  if (r.event) c.append(el('p', 'event', EVENT[r.event]));
  if (r.seasonal) c.append(el('p', 'event', `🎁 ${L('Havi akció', 'Monthly promotion')}: ${theme(r.month)}`));
  const t = el('table', 'pl'); const rows: [string, number][] = [
    [L('Jegybevétel', 'Fare revenue'), r.revenue], [L('Közszolgáltatási díj', 'Public service payment'), r.subsidy], [L('Reklámbevétel', 'Ad revenue'), r.ads], [L('Pontatlansági kötbér', 'Punctuality penalty'), -r.penalty], [L('Energia', 'Energy'), -r.energy], [L('Pályahasználat', 'Track access'), -r.track],
    [L('Személyzet', 'Crew'), -r.crew], [L('Karbantartás', 'Maintenance'), -r.maint], [L('Javítások', 'Repairs'), -r.repairs], [L('Lízingdíj', 'Leasing'), -r.lease], [L('Telephely', 'Depot'), -r.depot], [L('PR és akció', 'PR and promotions'), -r.campaign], [L('Értékcsökkenés', 'Depreciation'), -r.depreciation],
  ];
  for (const [k, v] of rows) { if (!v) continue; const tr = el('tr'); tr.append(el('td', '', k), el('td', v < 0 ? 'num neg' : 'num', eur(v))); t.append(tr); }
  const tot = el('tr', 'total'); tot.append(el('td', '', L('Havi eredmény', 'Monthly result')), el('td', r.profit < 0 ? 'num neg' : 'num', eur(r.profit))); t.append(tot);
  const side = el('div');
  r.lines.forEach((x, i) => side.append(lineFacts(x, setup[i] ? rlabel(route(setup[i])) : x.line)));
  const row = el('div', 'two'); row.append(t, side); c.append(row); return c;
}
function lineFacts(x: LineResult, label: string): HTMLElement {
  const d = el('div', 'linefacts'); d.append(el('h3', '', label));
  const ul = el('ul', 'facts');
  for (const f of [`${L('Utasok', 'Passengers')}: ${num(x.passengers)}`, `${L('Pontosság', 'Punctuality')}: ${pct(x.punctuality)}`, `${L('Elmaradt menetek', 'Cancelled trips')}: ${num(x.cancelled)}`, `${L('Vonal eredménye', 'Line result')}: ${eur(x.profit)}`,
    x.capacityShare > 1 ? L(`Zsúfolt: a kereslet ${pct(x.capacityShare - 1)}-kal több a helynél`, `Crowded: demand exceeds capacity by ${pct(x.capacityShare - 1)}`) : `${L('Kihasználtság', 'Load factor')}: ${pct(x.capacityShare)}`]) ul.append(el('li', '', f));
  d.append(ul); return d;
}

function logTable(log: MonthResult[]): HTMLElement {
  const c = el('section', 'card'); c.append(el('h2', '', L('Eddigi hónapok', 'Months so far')));
  const wrap = el('div', 'table-wrap'); const t = el('table');
  const h = el('tr'); for (const x of lang === 'en' ? ['Month', 'Passengers', 'Punctuality', 'Available', 'Result', 'Cash'] : ['Hónap', 'Utas', 'Pontosság', 'Elérhető', 'Eredmény', 'Pénz']) h.append(el('th', '', x)); t.append(h);
  for (const r of log) { const tr = el('tr'); tr.append(el('td', '', MONTHS[r.month]), el('td', 'num', num(r.passengers)), el('td', 'num', pct(r.punctuality)), el('td', 'num', pct(r.availability)), el('td', r.profit < 0 ? 'num neg' : 'num', eur(r.profit)), el('td', 'num', eur(r.cash))); t.append(tr); }
  wrap.append(t); c.append(wrap); return c;
}

function restartRow(): HTMLElement {
  const r = el('div', 'row'); const b = el('button', 'alt danger', L('↺ Új játék', '↺ New game')); b.type = 'button';
  b.onclick = () => { const d = el('dialog', 'ask'); const ok = el('button', 'danger', L('Igen, új játék', 'Yes, new game')); const no = el('button', 'alt', L('Mégse', 'Cancel')); ok.type = no.type = 'button';
    const row = el('div', 'row'); row.append(ok, no); d.append(el('p', '', L('Biztosan új játékot kezdesz? A mostani állás elvész.', 'Start a new game? The current game will be lost.')), row); document.body.append(d); d.showModal(); no.focus();
    no.onclick = () => { d.close(); d.remove(); }; d.addEventListener('cancel', () => d.remove());
    ok.onclick = () => { d.close(); d.remove(); game = null; save(); draft.seed = Math.floor(Math.random() * 1e9); setupScreen(); }; };
  r.append(b); return r;
}

function endScreen(): void {
  const g = game!; const s = summary(g); const m = $('main'); m.replaceChildren();
  const c = el('section', 'card end');
  c.append(el('h2', '', g.over === 'bankrupt' ? L(`💥 ${g.setup.company} csődbe ment (${MONTHS[g.log.at(-1)!.month]})`, `💥 ${g.setup.company} went bankrupt (${MONTHS[g.log.at(-1)!.month]})`) : L(`🏁 ${g.setup.company} – 2030. éves beszámoló`, `🏁 ${g.setup.company} – 2030 annual report`)));
  c.append(el('p', 'stars', '★'.repeat(s.stars) + '☆'.repeat(5 - s.stars)));
  const k = el('div', 'sum');
  k.append(kpi(L('Éves eredmény', 'Annual result'), eur(s.profit), s.profit < 0 ? 'bad' : ''), kpi(L('Bevétel összesen', 'Total revenue'), eur(s.revenue)), kpi(L('Utasok', 'Passengers'), num(s.passengers)), kpi(L('Pontosság', 'Punctuality'), pct(s.punctuality), s.punctuality < C.punctTarget ? 'bad' : ''), kpi(L('Rendelkezésre állás', 'Availability'), pct(s.availability)), kpi(L('Vonatkm', 'Train-km'), num(s.trainKm)));
  const tips = el('ul', 'facts');
  if (s.punctuality < C.punctTarget) tips.append(el('li', '', L('A pontosság 90% alatt volt: kötbért fizettél. Több tartalék jármű vagy jobb karbantartás segít.', 'Punctuality was below 90%: you paid penalties. More spare vehicles or better maintenance help.')));
  if (s.availability < 0.85) tips.append(el('li', '', L('Sok jármű állt javításon: próbáld a normál vagy prémium karbantartást.', 'Many vehicles were in repair: try standard or premium maintenance.')));
  if (g.log.some(r => r.capacityShare > 1.1)) tips.append(el('li', '', L('Voltak zsúfolt hónapok: sűrűbb menetrend több utast vitt volna.', 'Some months were crowded: a denser timetable would have carried more passengers.')));
  if (s.profit < 0) tips.append(el('li', '', L('Veszteséges év: nézd meg, mi a legnagyobb költség a havi kimutatásokban (lízing, személyzet, energia).', 'A loss-making year: check the biggest cost in the monthly statements (leasing, crew, energy).')));
  if (!g.log.some(r => r.ads > 0)) tips.append(el('li', '', L('Reklámfelületet nem adtál el: a járműveken és a megállókban plusz bevétel lett volna.', 'You sold no ad space: vehicles and stops would have brought extra revenue.')));
  if (!tips.childElementCount) tips.append(el('li', '', L('Szép év! Próbálj ki egy másik vonalat, szakaszt vagy forgalomtípust.', 'Nice year! Try another line, section or service type.')));
  const per = el('ul', 'facts');
  g.setup.lines.forEach((l, i) => { const p = g.log.reduce((a, r) => a + (r.lines[i]?.profit ?? 0), 0); per.append(el('li', '', `${rlabel(route(l))}: ${eur(p)}`)); });
  c.append(k, el('h3', '', L('Vonalak éves eredménye', 'Annual result by line')), per, el('h3', '', L('Tanulságok', 'Lessons')), tips);
  m.append(c, logTable(g.log), restartRow());
}

document.documentElement.lang = lang;
if (lang === 'en') {
  const sub = document.querySelector('.brand p'); if (sub) sub.textContent = sub.getAttribute('data-en') ?? sub.textContent;
  for (const e of document.querySelectorAll<HTMLElement>('[data-en]')) e.textContent = e.dataset.en!;
}
{
  const sw = el('button', 'alt small langsw', lang === 'en' ? 'Magyar' : 'English'); sw.type = 'button'; sw.id = 'lang';
  sw.setAttribute('aria-label', lang === 'en' ? 'Váltás magyar nyelvre' : 'Switch to English');
  sw.onclick = () => setLang(lang === 'en' ? 'hu' : 'en');
  document.querySelector('header.top')?.append(sw);
}
$('main').setAttribute('aria-live', 'polite');
game ? playScreen() : setupScreen();
