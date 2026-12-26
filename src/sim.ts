// AERO szimulációs mag: több vonal (szakasz + helyi/távolsági forgalom), két járműtípus, telephely, 12 havi forduló.
// A járművek játékbeli „Vízió” koncepciók; a vonalprofilok saját, közelítő adatok (forrásokat lásd docs/FORRASOK.md).
// PÉNZ: minden összeg euróban, 2025-ös árszinten (HUF-átszámítás nincs). Forrásolt egységárak:
//  - villamos energia 0,187 €/kWh: Eurostat nem háztartási, EU-átlag, 500–2000 MWh/év, 2025 két félévének átlaga
//    (2026 I. félév 0,18 €/kWh, ami 2,0%-kal kevesebb, mint 2025 II. félév, és 5,4%-kal kevesebb, mint 2025 I. félév)
//  - pályahasználati díj 5,86 €/vonatkm: IRG-Rail 14. piacfigyelési jelentés (2026), személyszállítás, európai átlag, 2024 (legfrissebb)
//  - munkaerőköltség 15,2 €/óra: Eurostat, Magyarország, 2025 (bér + munkáltatói járulékok)
// A többi szám (járműár, lízing, karbantartás, közszolgáltatási díj, kereslet) játékbeli becslés.
// Tiszta, determinisztikus (seedes) függvények: ugyanaz a seed és ugyanazok a döntések ugyanazt az évet adják.

export type VehicleId = 'chameleon' | 'chamois' | 'cheetah';
export type LineId = 'nsv' | 'm5b' | 'm5m' | 'l001' | 'l005' | 'l047' | 'l071' | 'l075' | 'l142' | 'szhmv';
export type Service = 'local' | 'express';
export type Maint = 'basic' | 'standard' | 'premium';
export type Fare = 'low' | 'mid' | 'high';
export type Headway = 10 | 15 | 30 | 60 | 120;

export interface Vehicle {
  id: VehicleId; name: string; role: string; lengthM: number; vmax: number; capacity: number; seats: number;
  massT: number; powerKw: number; batteryKwh: number; kwhPerKm: number; priceM: number; leaseK: number;
  /** csak nagysebességű vonalon közlekedhet */
  hsrOnly?: boolean;
  /** meghibásodási és vizsgaköz szorzó (nagyobb = ritkábban áll be), alapértelmezés 1 */
  kmFactor?: number;
}
export const VEHICLES: Record<VehicleId, Vehicle> = {
  chameleon: { id: 'chameleon', name: 'Chameleon', role: 'S-Bahn / regionális BEMU', lengthM: 75, vmax: 160, capacity: 264, seats: 164, massT: 155, powerKw: 2600, batteryKwh: 560, kwhPerKm: 5.2, priceM: 12, leaseK: 95 },
  chamois: { id: 'chamois', name: 'Chamois', role: 'tram-train BEMU', lengthM: 37, vmax: 100, capacity: 210, seats: 90, massT: 68, powerKw: 800, batteryKwh: 224, kwhPerKm: 2.6, priceM: 5.5, leaseK: 45 },
  // Nagysebességű koncepció a tervezett NSV-hez: minden adata játékbeli feltételezés (nincs mögötte valós jármű).
  cheetah: { id: 'cheetah', name: 'Cheetah', role: 'nagysebességű villamos motorvonat (feltételezés)', lengthM: 200, vmax: 320, capacity: 500, seats: 460, massT: 420, powerKw: 8000, batteryKwh: 0, kwhPerKm: 18, priceM: 35, leaseK: 280, hsrOnly: true, kmFactor: 6 },
};

/** Vonal (folyosó). Állomás: [km, név]; sebesség és villamosítás: [km-tól, km-ig, (km/h)]. */
export interface Line {
  id: LineId; num: string; name: string; note: string;
  stations: [number, string][];
  speed: [number, number, number][];
  wire: [number, number][];
  tram: [number, number][];
  dwellS: number;
  /** választható szakaszhatárok (állomásindexek) */
  sections: number[];
  /** a távolsági vonat megállói (állomásindexek); üres: távolsági forgalom nincs */
  express: number[];
  /** helyi forgalom van-e */
  local: boolean;
  /** napi alapkereslet a teljes vonalon (utas/nap), 60 perces követés, középső tarifa (játékbeli becslés) */
  demand: { local: number; express: number };
  /** közös törzsszakaszú vonalak csoportja (az átfedő forgalmak elviszik egymás utasait) */
  group?: string;
  /** nagysebességű vonal (csak itt közlekedhet a nagysebességű jármű) */
  hsr?: boolean;
  /** távolsági jegyár-szorzó (alapértelmezés 1,3) */
  expressFare?: number;
  /** a távolsági kereslet szakaszhossz-kitevője (alapértelmezés 0,8; kisebb = a rövid szakasz is erős) */
  demandExp?: number;
  /** átlagos utazási távolság helyi forgalomban, km (becslés) */
  avgTripKm: number;
  /** közszolgáltatási díj €/vonatkm helyi forgalomban (becslés; távolsági forgalomban 80%) */
  subsidyEurKm: number;
}

function evenly(km: number, names: string[]): [number, string][] {
  return names.map((n, i) => [Math.round((km * i) / (names.length - 1) * 10) / 10, n]);
}

export const LINES: Record<LineId, Line> = {
  l001: {
    id: 'l001', num: '1', name: 'Budapest-Keleti – Hegyeshalom – Wien Hbf', note: 'közelítő: állomás-km és sebességek a saját vonalprofilból; csak a fő állomások ismertek, ezért itt csak távolsági forgalom van',
    stations: [[0, 'Budapest-Keleti'], [7, 'Kelenföld'], [57, 'Tatabánya'], [69, 'Tata'], [89, 'Komárom'], [131, 'Győr'], [165, 'Mosonmagyaróvár'], [179, 'Hegyeshalom'], [215, 'Bruck an der Leitha'], [254, 'Wien Hbf']],
    speed: [[0, 7, 80], [7, 25, 120], [25, 57, 140], [57, 179, 160], [179, 185, 100], [185, 245, 160], [245, 254, 80]],
    wire: [[0, 254]], tram: [], dwellS: 60,
    sections: [0, 2, 5, 7, 9], express: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], local: false,
    demand: { local: 0, express: 7500 }, avgTripKm: 0, subsidyEurKm: 1.5,
  },
  l005: {
    id: 'l005', num: '5', name: 'Székesfehérvár – Mór – Kisbér – Komárom', note: 'közelítő: a köztes megállók egyenletes elosztással, név nélkül',
    stations: evenly(82, ['Székesfehérvár', ...Array.from({ length: 12 }, (_, i) => `${i + 1}. köztes megálló`), 'Komárom']),
    speed: [[0, 82, 80]], wire: [[0, 3], [79, 82]], tram: [], dwellS: 30,
    sections: [0, 13], express: [], local: true,
    demand: { local: 2000, express: 0 }, avgTripKm: 25, subsidyEurKm: 18,
  },
  l047: {
    id: 'l047', num: '47', name: 'Dombóvár – Godisa – Komló', note: 'közelítő: km-ek ellenőrizendők; újranyitva 2026-08-01',
    stations: [[0, 'Dombóvár'], [11, '1. köztes megálló'], [23, 'Godisa'], [28, '2. köztes megálló'], [33, '3. köztes megálló'], [38, '4. köztes megálló'], [42, 'Komló']],
    speed: [[0, 23, 120], [23, 42, 60]], wire: [[0, 23]], tram: [], dwellS: 30,
    sections: [0, 2, 6], express: [], local: true,
    demand: { local: 1500, express: 0 }, avgTripKm: 18, subsidyEurKm: 18,
  },
  l071: {
    id: 'l071', num: '71', name: 'Budapest-Nyugati – Veresegyház – Vácrátót – Vác', note: 'közelítő: a Vácrátót–Vác szakasz villamosítottsága ellenőrizendő',
    stations: [[0, 'Budapest-Nyugati'], [6.3, 'Rákospalota-Újpest'], [9, 'Rákospalota-Kertváros'], [13.5, 'Fót'], [16, 'Fótliget'], [20, 'Mogyoród'], [25, 'Veresegyház'], [29, 'Őrszentmiklós'], [31.5, 'Őrbottyán'], [35, 'Vácrátót'], [41, 'Sződ'], [47, 'Vác']],
    speed: [[0, 6.3, 80], [6.3, 35, 100], [35, 47, 80]], wire: [[0, 35]], tram: [], dwellS: 30,
    sections: [0, 6, 9, 11], express: [0, 1, 3, 6, 9, 11], local: true,
    demand: { local: 6000, express: 4000 }, avgTripKm: 20, subsidyEurKm: 13,
  },
  l075: {
    id: 'l075', num: '75', name: 'Vác – Diósjenő – Balassagyarmat', note: 'megállók: MÁV vágányzári hirdetmény (2026); km-ek egyenletes elosztással',
    stations: evenly(70, ['Vác', 'Kisvác', 'Magyarkút-Verőce', 'Szendehely-Katalinpuszta', 'Berkenye', 'Nógrád', 'Diósjenő', 'Borsosberény', 'Nagyoroszi', 'Drégelyvár', 'Drégelypalánk', 'Ipolyvece', 'Dejtár', 'Ipolyszög', 'Balassagyarmat']),
    speed: [[0, 3, 40], [3, 60, 80], [60, 70, 60]], wire: [], tram: [], dwellS: 30,
    sections: [0, 6, 14], express: [0, 5, 6, 8, 10, 14], local: true,
    demand: { local: 3800, express: 2200 }, avgTripKm: 32, subsidyEurKm: 17,
  },
  l142: {
    id: 'l142', num: '142', name: 'Budapest-Nyugati – Lajosmizse – Kecskemét', note: 'megállólista a MÁV menetrendjéből, km-ek becsültek; mai állapot',
    stations: [[0, 'Budapest-Nyugati'], [4.5, 'Zugló'], [8, 'Kőbánya alsó'], [12.5, 'Kőbánya-Kispest'], [14, 'Kispest'], [18.5, 'Pestszentimre felső'], [20, 'Pestszentimre'], [22.5, 'Gyál felső'], [24.5, 'Gyál'], [29, 'Felsőpakony'], [33, 'Ócsa'], [40.5, 'Inárcs-Kakucs'], [45.5, 'Dabas'], [50, 'Gyón'], [56, 'Hernád'], [62, 'Örkény'], [67, 'Táborfalva'], [71.5, 'Felsőlajos'], [77, 'Lajosmizse'], [78.5, 'Lajosmizse alsó'], [81, 'Klábertelep'], [84, 'Felsőméntelek'], [86.5, 'Méntelek'], [89, 'Alsóméntelek'], [92, 'Nagynyír'], [96, 'Hetényegyháza'], [99, 'Úrihegy'], [101.5, 'Miklóstelep'], [103.5, 'Kecskemét-Máriaváros'], [105, 'Kecskemét alsó'], [107, 'Kecskemét']],
    speed: [[0, 12.5, 80], [12.5, 107, 60]], wire: [[0, 12.5]], tram: [], dwellS: 30,
    sections: [0, 3, 18, 30], express: [0, 3, 10, 12, 15, 18, 28, 30], local: true,
    demand: { local: 6500, express: 4000 }, avgTripKm: 24, subsidyEurKm: 19,
  },
  szhmv: {
    id: 'szhmv', num: 'TT', name: 'Szeged – Algyő – Hódmezővásárhely (tram-train)', note: 'közelítő: szakaszhosszok a MÁV-csoport és a London Reconnections (2021) leírásából, városi megállók egyenletes elosztással',
    stations: [[0, 'Szeged pályaudvar'], [0.6, 'Szeged 1'], [1.2, 'Szeged 2'], [1.8, 'Szeged 3'], [2.4, 'Szeged 4'], [3.1, 'Szeged 5'], [4, 'Szeged-Rókus'], [14.5, 'Algyő'], [28.8, 'Hmv Népkert'], [29.5, 'Hmv 1'], [30.2, 'Hmv Kossuth tér'], [30.9, 'Hmv 3'], [31.5, 'Hmv 4'], [32, 'Hmv Nagyállomás']],
    speed: [[0, 5.5, 50], [5.5, 28.3, 100], [28.3, 32, 50]], wire: [[0, 5.5], [28.8, 32]], tram: [[0, 5.5], [28.3, 32]], dwellS: 25,
    sections: [0, 13], express: [], local: true,
    demand: { local: 5600, express: 0 }, avgTripKm: 18, subsidyEurKm: 10,
  },
  m5b: {
    id: 'm5b', num: 'M5', name: 'Békásmegyer – Soroksár – BILK (tervezett)', group: 'm5', note: 'TERVEZETT vonal. Megállók és nyomvonal: Főmterv-térkép, É–D-i regionális gyorsvasút fővároson belüli szakasza (metros.hu); sebesség: tervezett 80 km/h alagútban, 100 km/h a felszínen (Budapesti Fonódó blog, 2024). Feltételezés: a km-ek a térképről mérve, becsült léptékkel; a Kolosy tér – Margit híd budai ág nincs benne',
    stations: [[0, 'Békásmegyer'], [0.7, 'Petőfi tér'], [1.3, 'Csillaghegy'], [2.6, 'Római fürdő'], [3.5, 'Aquincum'], [4.3, 'Záhony utca'], [5.3, 'Kaszásdűlő'], [6.1, 'Bogdáni út'], [6.8, 'Flórián tér'], [7.9, 'Amfiteátrum'], [8.9, 'Szépvölgyi út'], [9.9, 'Margitsziget–Szent István park'], [11.0, 'Lehel tér'], [12.3, 'Oktogon'], [12.9, 'Klauzál tér'], [13.4, 'Astoria'], [14.2, 'Kálvin tér'], [15.4, 'Boráros tér'], [17.1, 'Könyves Kálmán körút'], [17.9, 'Beöthy utca'], [18.8, 'Kén utca'], [19.6, 'Timót utca'], [20.5, 'Határ út'], [21.4, 'Erzsébet-városközpont'], [22.0, 'Nagysándor József utca'], [22.7, 'Klapka György utca'], [23.2, 'Wesselényi utca'], [23.8, 'Vörösmarty tér'], [24.4, 'Könyves utca'], [25.7, 'Tárcsás utca'], [26.7, 'Soroksár vasútállomás'], [28.2, 'BILK']],
    speed: [[0, 9.9, 100], [9.9, 24.4, 80], [24.4, 28.2, 100]], wire: [[0, 28.2]], tram: [], dwellS: 30,
    sections: [0, 10, 15, 17, 28, 31], express: [], local: true,
    demand: { local: 30000, express: 0 }, avgTripKm: 6, subsidyEurKm: 16,
  },
  m5m: {
    id: 'm5m', num: 'M5', name: 'Békásmegyer – Soroksár – Millenium-telep (tervezett)', group: 'm5', note: 'TERVEZETT vonal. Megállók és nyomvonal: Főmterv-térkép, É–D-i regionális gyorsvasút fővároson belüli szakasza (metros.hu); sebesség: tervezett 80 km/h alagútban, 100 km/h a felszínen (Budapesti Fonódó blog, 2024). Feltételezés: a km-ek a térképről mérve, becsült léptékkel; a Kolosy tér – Margit híd budai ág nincs benne',
    stations: [[0, 'Békásmegyer'], [0.7, 'Petőfi tér'], [1.3, 'Csillaghegy'], [2.6, 'Római fürdő'], [3.5, 'Aquincum'], [4.3, 'Záhony utca'], [5.3, 'Kaszásdűlő'], [6.1, 'Bogdáni út'], [6.8, 'Flórián tér'], [7.9, 'Amfiteátrum'], [8.9, 'Szépvölgyi út'], [9.9, 'Margitsziget–Szent István park'], [11.0, 'Lehel tér'], [12.3, 'Oktogon'], [12.9, 'Klauzál tér'], [13.4, 'Astoria'], [14.2, 'Kálvin tér'], [15.4, 'Boráros tér'], [17.1, 'Könyves Kálmán körút'], [17.9, 'Beöthy utca'], [18.8, 'Kén utca'], [19.6, 'Timót utca'], [20.5, 'Határ út'], [21.4, 'Erzsébet-városközpont'], [22.0, 'Nagysándor József utca'], [22.7, 'Klapka György utca'], [23.2, 'Wesselényi utca'], [23.8, 'Vörösmarty tér'], [24.4, 'Könyves utca'], [26.2, 'Soroksár felső'], [26.9, 'Soroksár Hősök tere'], [28.0, 'Szent István utca'], [29.4, 'Millenium-telep']],
    speed: [[0, 9.9, 100], [9.9, 24.4, 80], [24.4, 29.4, 100]], wire: [[0, 29.4]], tram: [], dwellS: 30,
    sections: [0, 10, 15, 17, 28, 32], express: [], local: true,
    demand: { local: 30000, express: 0 }, avgTripKm: 6, subsidyEurKm: 16,
  },
  nsv: {
    id: 'nsv', num: 'NSV', name: 'Budapest – Győr – Pozsony – Varsó (tervezett nagysebességű vasút)',
    note: 'TERVEZETT vonal. Forrás: beruhazas.gov.hu (érintett városok, 320 km új nyomvonal), Telex 2018 (magyar szakasz 160–170 km), Telex 2021 (350 km/h tervezési, 250–320 km/h üzemi sebesség, Pozsony 2 órán belül, Varsó 5,5 óra). Győr helye, a határon túli km-ek és sebességek feltételezések, a menetidőt 5,5 órához igazítva',
    stations: [[0, 'Budapest-Kelenföld'], [110, 'Győr'], [180, 'Pozsony'], [310, 'Brno'], [470, 'Ostrava'], [570, 'Katowice'], [860, 'Varsó']],
    speed: [[0, 165, 300], [165, 180, 160], [180, 310, 160], [310, 470, 200], [470, 570, 160], [570, 860, 160]],
    wire: [[0, 860]], tram: [], dwellS: 180, hsr: true, expressFare: 1.6, demandExp: 0.05,
    sections: [0, 1, 2, 3, 4, 5, 6], express: [0, 1, 2, 3, 4, 5, 6], local: false,
    demand: { local: 0, express: 6500 }, avgTripKm: 0, subsidyEurKm: 0,
  },
};

/** Egy vállalt forgalom: vonal + szakasz + forgalomtípus. */
export interface Route {
  line: Line; service: Service; from: number; to: number; km: number; stops: string[]; electrifiedKm: number; tramStreets: boolean;
  runMin: Record<VehicleId, number | null>; baseDemand: number; avgTripKm: number; subsidyEurKm: number; fareMult: number; label: string;
}
const overlap = (a: number, b: number, segs: [number, number][] | [number, number, number][]) =>
  segs.reduce((s, x) => s + Math.max(0, Math.min(b, x[1]) - Math.max(a, x[0])), 0);

/** Menetidő perc: szakaszsebességek, megállónkénti gyorsítás-fékezés és tartózkodás, +7% menetrendi tartalék. */
function runTime(line: Line, served: number[], v: Vehicle): number {
  let min = 0;
  for (let k = 1; k < served.length; k++) {
    const a = line.stations[served[k - 1]][0], b = line.stations[served[k]][0];
    for (const [s, e, lim] of line.speed) { const d = Math.max(0, Math.min(b, e) - Math.max(a, s)); if (d) min += (d / Math.min(lim, v.vmax)) * 60; }
    const vStop = Math.min(v.vmax, ...line.speed.filter(([s, e]) => s <= b && b <= e).map(x => x[2])) / 3.6;
    min += vStop / (v.id === 'chamois' ? 0.9 : v.id === 'cheetah' ? 0.6 : 0.8) / 60;
    if (k < served.length - 1) min += line.dwellS / 60;
  }
  return Math.round(min * 1.07);
}

export function route(l: { line: LineId; service: Service; from: number; to: number }): Route {
  const line = LINES[l.line];
  const a = line.stations[l.from][0], b = line.stations[l.to][0];
  const inSec = (i: number) => i >= l.from && i <= l.to;
  const served = l.service === 'express'
    ? [...new Set([l.from, ...line.express.filter(inSec), l.to])].sort((x, y) => x - y)
    : line.stations.map((_, i) => i).filter(inSec);
  const km = Math.round((b - a) * 10) / 10;
  const lineKm = line.stations[line.stations.length - 1][0];
  const tramStreets = overlap(a, b, line.tram) > 0;
  const runMin = Object.fromEntries(Object.keys(VEHICLES).map(k => [k, null])) as Record<VehicleId, number | null>;
  for (const v of Object.values(VEHICLES)) if (!(tramStreets && v.lengthM > 40) && !(v.hsrOnly && !line.hsr)) runMin[v.id] = runTime(line, served, v);
  const express = l.service === 'express';
  const baseDemand = express
    ? Math.round(line.demand.express * Math.pow(km / lineKm, line.demandExp ?? 0.8))
    : Math.round(line.demand.local * (served.length / line.stations.length));
  const avgTripKm = express ? Math.round(km * 0.55) : Math.min(line.avgTripKm, Math.round(km * 0.5));
  const sec = l.from === 0 && l.to === line.stations.length - 1 ? 'teljes vonal' : `${line.stations[l.from][1]} – ${line.stations[l.to][1]}`;
  return {
    line, service: l.service, from: l.from, to: l.to, km, stops: served.map(i => line.stations[i][1]),
    electrifiedKm: Math.round(overlap(a, b, line.wire) * 10) / 10, tramStreets, runMin, baseDemand, avgTripKm,
    subsidyEurKm: line.subsidyEurKm * (express ? 0.8 : 1), fareMult: express ? line.expressFare ?? 1.3 : 1,
    label: `${line.num} · ${express ? 'távolsági' : 'helyi'} · ${sec}`,
  };
}

export type DepotKind = 'rented' | 'own';
export type Campaign = 'none' | 'tv' | 'social' | 'internal' | 'combined';
export interface Ads { vehicles: boolean; stops: boolean; papers: boolean }

export const C = {
  startCashM: 60, bankruptM: -10, opHours: 18, baseLayover: 10, maxLines: 4, competition: 0.8,
  energyEurKwh: 0.187, trackEurKm: 5.86, labourEurHour: 15.2, crewPerTrain: 2, paidPerTrainHour: 1.6, chargerM: 1.4,
  penaltyEurKm: 2.5, punctTarget: 0.9,
  fareEurKm: { low: 0.05, mid: 0.08, high: 0.12 } as Record<Fare, number>,
  fareDemand: { low: 1.25, mid: 1, high: 0.66 } as Record<Fare, number>,
  maintEurKm: { basic: 0.9, standard: 1.3, premium: 1.8 } as Record<Maint, number>,
  failKm: { basic: 9000, standard: 15000, premium: 24000 } as Record<Maint, number>,
  repairDays: { light: 1, heavy: 15 }, heavyShare: 0.15,
  /** Telephely (becslés): bérelt = havi bérleti díj, 2 javítóvágány; saját = beruházás + kisebb havi költség, 3 vágány, gyorsabb nagyjavítás. */
  depot: {
    rented: { capexM: 0, monthlyK: 45, tracks: 2, heavyDays: 15 },
    own: { capexM: 6, monthlyK: 18, tracks: 3, heavyDays: 10 },
  } as Record<DepotKind, { capexM: number; monthlyK: number; tracks: number; heavyDays: number }>,
  /** Reklámbevétel (becslés): járműfelület egységenként, megállói felület megállónként, ingyenes újság utasonként + alapdíj. */
  ads: { vehicleEurMonth: 900, stopEurMonth: 120, paperBaseEurMonth: 800, paperEurPassenger: 0.003, wrapQualityLoss: 0.01, paperQualityLoss: 0.005 },
  /** PR-kampány (becslés): havi költség és ismertségnövelés; az ismertség havonta a felére csökken, legfeljebb +20%. */
  campaigns: {
    none: { costK: 0, boost: 0 },
    tv: { costK: 150, boost: 0.08 },
    social: { costK: 15, boost: 0.03 },
    internal: { costK: 5, boost: 0.015 },
    combined: { costK: 160, boost: 0.12 },
  } as Record<Campaign, { costK: number; boost: number }>,
  awarenessMax: 0.2, awarenessDecay: 0.5,
  /** Havi tematikus akció (becslés): csatlakozási díj, jegyár-kedvezmény az adott hónapra, plusz kereslet és ismertség. */
  seasonal: { costK: 5, discount: 0.2, demand: 1.1, boost: 0.02 },
  /** A 2030-as év havi témái (húsvét 2030: április 21.). */
  themes: ['Újévi fogadalom', 'Valentin-nap', 'Nőnap', 'Húsvét', 'Majális', 'Ballagás és vakációkezdet', 'Nyári szünet', 'Nyári fesztiválok', 'Iskolakezdés', 'Őszi szünet', 'Mindenszentek', 'Advent és karácsony'],
  /** havi keresleti szezonfaktor (jan–dec) */
  season: [0.92, 0.95, 1, 1.02, 1.04, 0.98, 0.86, 0.84, 1.06, 1.05, 1.02, 0.96],
  daysInMonth: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
};

export interface LineSetup { line: LineId; service: Service; from: number; to: number; vehicle: VehicleId; bought: number; leased: number; charger: boolean; depot: DepotKind }
export interface Setup { company: string; lines: LineSetup[]; seed: number }
export interface LinePolicy { headway: Headway; fare: Fare }
export interface Policy { maint: Maint; ads: Ads; campaign: Campaign; seasonal: boolean; lines: LinePolicy[] }
export interface Unit { id: number; leased: boolean; km: number; busyUntil: number; nextIs2: number }
export interface LineState { line: LineId; units: Unit[]; tracksBusy: number[] }
export interface LineResult {
  line: LineId; trainKm: number; passengers: number; capacityShare: number; punctuality: number; availability: number; cancelled: number;
  revenue: number; subsidy: number; ads: number; penalty: number; energy: number; track: number; crew: number; maint: number; lease: number;
  depot: number; depreciation: number; repairs: number; profit: number;
}
export interface MonthResult {
  month: number; lines: LineResult[]; campaign: number; seasonal: boolean; awareness: number;
  trainKm: number; passengers: number; punctuality: number; availability: number; cancelled: number; capacityShare: number;
  revenue: number; subsidy: number; ads: number; penalty: number; energy: number; track: number; crew: number; maint: number;
  lease: number; depot: number; depreciation: number; repairs: number; profit: number; cash: number; event: EventId | null;
}
export type EventId = 'winter' | 'heat' | 'works' | 'festival' | 'vandal' | null;
export interface Game { v: 3; setup: Setup; policy: Policy; month: number; day: number; cash: number; awareness: number; lines: LineState[]; log: MonthResult[]; over: 'bankrupt' | 'done' | null }

export type SetupError = 'company' | 'noLine' | 'duplicate' | 'section' | 'noService' | 'noFleet' | 'incompatible' | 'needCharger' | 'cash';

/** Fordulóidő a végállomáson: akkus visszaúthoz töltés kell, ha az oda-vissza energia a hasznos akku 80%-a fölött van. */
export function layover(line: Pick<Route, 'km' | 'electrifiedKm'>, v: Vehicle, charger: boolean): number | null {
  const offWireKm = line.km - line.electrifiedKm;
  const needKwh = offWireKm * v.kwhPerKm * 2 * 1.1;
  if (needKwh <= v.batteryKwh * 0.8) return C.baseLayover;
  if (!charger) return null;
  const deficit = needKwh - v.batteryKwh * 0.8;
  const chargeKw = v.id === 'chameleon' ? 400 : 250;
  return Math.max(C.baseLayover, Math.ceil((deficit / chargeKw) * 60));
}

export function capexM(s: Setup): number {
  return s.lines.reduce((a, l) => a + l.bought * VEHICLES[l.vehicle].priceM + (l.charger ? C.chargerM : 0) + C.depot[l.depot].capexM, 0);
}

/** Vonalanként ellenőriz; a hiba melyik vonalra vonatkozik (index), ha van. */
export function checkSetup(s: Setup): { err: SetupError; at?: number } | null {
  if (!s.lines.length) return { err: 'noLine' };
  for (const [i, l] of s.lines.entries()) {
    const line = LINES[l.line];
    if (!(l.from >= 0 && l.to < line.stations.length && l.from < l.to)) return { err: 'section', at: i };
    if (l.service === 'local' ? !line.local : !line.express.length) return { err: 'noService', at: i };
    if (s.lines.some((o, j) => j < i && o.line === l.line && o.service === l.service && o.from < l.to && l.from < o.to)) return { err: 'duplicate', at: i };
    if (l.bought + l.leased < 1) return { err: 'noFleet', at: i };
    const r = route(l);
    if (r.runMin[l.vehicle] === null) return { err: 'incompatible', at: i };
    if (layover(r, VEHICLES[l.vehicle], l.charger) === null) return { err: 'needCharger', at: i };
  }
  if (capexM(s) > C.startCashM) return { err: 'cash' };
  if (s.company.trim().length < 2) return { err: 'company' };
  return null;
}

export function requiredUnits(l: Pick<LineSetup, 'line' | 'service' | 'from' | 'to' | 'vehicle' | 'charger'>, headway: Headway): number {
  const line = route(l), v = VEHICLES[l.vehicle];
  const lay = layover(line, v, l.charger) ?? C.baseLayover;
  return Math.ceil((2 * (line.runMin[v.id]! + lay)) / headway);
}

export function defaultPolicy(s: Setup): Policy {
  const lines: LinePolicy[] = s.lines.map(() => ({ headway: 60, fare: 'mid' }));
  return { maint: 'standard', ads: { vehicles: false, stops: false, papers: false }, campaign: 'none', seasonal: false, lines };
}

export function newGame(s: Setup, policy: Policy): Game {
  let id = 0;
  const lines: LineState[] = s.lines.map(l => {
    const units: Unit[] = [];
    for (let i = 0; i < l.bought + l.leased; i++) units.push({ id: ++id, leased: i >= l.bought, km: 0, busyUntil: 0, nextIs2: 20000 * (VEHICLES[l.vehicle].kmFactor ?? 1) });
    return { line: l.line, units, tracksBusy: Array(C.depot[l.depot].tracks).fill(0) };
  });
  return { v: 3, setup: structuredClone(s), policy: structuredClone(policy), month: 0, day: 0, cash: (C.startCashM - capexM(s)) * 1e6, awareness: 0, lines, log: [], over: null };
}

/** Mulberry32: kicsi, gyors, seedes PRNG. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function monthEvent(r: () => number, month: number): EventId {
  if (month === 0 || month === 1 || month === 11) return 'winter';
  const x = r();
  if ((month === 6 || month === 7) && x < 0.5) return 'heat';
  if (x < 0.12) return 'works';
  if (x < 0.22) return 'festival';
  if (x < 0.3) return 'vandal';
  return null;
}

function playLine(g: Game, ls: LineState, l: LineSetup, lp: LinePolicy, ev: EventId, r: () => number, worksHere: boolean, compete: number): LineResult {
  const line = route(l), v = VEHICLES[l.vehicle], dep = C.depot[l.depot], p = g.policy;
  const days = C.daysInMonth[g.month];
  const need = requiredUnits(l, lp.headway);
  const tripsPerDay = Math.floor((C.opHours * 60) / lp.headway) * 2;
  const kf = v.kmFactor ?? 1;
  const failKm = C.failKm[p.maint] * kf * (ev === 'heat' ? 0.8 : ev === 'winter' ? 0.85 : 1);
  const tb = ls.tracksBusy.map(t => Math.max(t, g.day));
  const freeTrack = () => tb.reduce((bi, t, i) => (t < tb[bi] ? i : bi), 0);
  let trainKm = 0, cancelled = 0, availSum = 0, delayed = 0, repairs = 0;
  for (let d = 0; d < days; d++) {
    const today = g.day + d;
    const free = ls.units.filter(u => u.busyUntil <= today).sort((a, b) => a.km - b.km);
    availSum += free.length;
    const running = free.slice(0, need);
    const share = Math.min(1, running.length / need);
    const worksCut = worksHere && d < 14 ? 0.5 : 1;
    const trips = Math.round(tripsPerDay * share * worksCut);
    cancelled += tripsPerDay * worksCut - trips;
    const kmToday = trips * line.km;
    trainKm += kmToday;
    const perUnit = running.length ? kmToday / running.length : 0;
    for (const u of running) {
      const dist = perUnit * (0.9 + 0.2 * r());
      u.km += dist;
      if (r() < dist / failKm) {
        const heavy = r() < C.heavyShare;
        const t = freeTrack();
        const start = heavy ? today + 1 : Math.max(today + 1, tb[t]);
        const dur = heavy ? dep.heavyDays : C.repairDays.light;
        if (!heavy) tb[t] = start + dur;
        u.busyUntil = start + dur;
        repairs += heavy ? 60000 : 6000;
        delayed += 2 + Math.round(r() * 4);
      } else if (u.km >= u.nextIs2) {
        const t = freeTrack();
        const start = Math.max(today + 1, tb[t]);
        tb[t] = start + 1; u.busyUntil = start + 1; u.nextIs2 += 20000 * kf;
      }
    }
    delayed += Math.round(trips * (0.03 + (ev === 'winter' ? 0.03 : 0) + (ev === 'heat' ? 0.02 : 0) + (ev === 'vandal' && d < 3 ? 0.1 : 0)) * (0.5 + r()));
  }
  ls.tracksBusy = tb;
  const plannedTrips = tripsPerDay * days;
  const ranTrips = plannedTrips - cancelled;
  const punctuality = Math.max(0, Math.min(1, (ranTrips - Math.min(ranTrips, delayed)) / plannedTrips));
  const availability = availSum / (days * ls.units.length || 1);
  // kereslet: menetsűrűség, jegyár, minőség, szezon, esemény, PR-ismertség; a reklámfelület kicsit rontja az utasélményt
  const freq = Math.pow(60 / lp.headway, 0.45);
  const quality = (0.7 + 0.3 * punctuality) * (1 - (p.ads.vehicles ? C.ads.wrapQualityLoss : 0) - (p.ads.papers ? C.ads.paperQualityLoss : 0));
  const evDemand = (ev === 'festival' ? 1.12 : worksHere ? 0.85 : 1) * (p.seasonal ? C.seasonal.demand : 1);
  const demand = line.baseDemand * freq * C.fareDemand[lp.fare] * quality * C.season[g.month] * evDemand * (1 + g.awareness) * compete * days;
  const capacity = ranTrips * v.capacity * 0.85 * 1.6;
  const passengers = Math.round(Math.min(demand, capacity));
  const capacityShare = capacity ? demand / capacity : 0;
  // pénz
  const revenue = passengers * line.avgTripKm * C.fareEurKm[lp.fare] * line.fareMult * (p.seasonal ? 1 - C.seasonal.discount : 1);
  const subsidy = trainKm * line.subsidyEurKm * (punctuality >= C.punctTarget ? 1 : 0.8);
  const ads = (p.ads.vehicles ? ls.units.length * C.ads.vehicleEurMonth : 0) + (p.ads.stops ? line.stops.length * C.ads.stopEurMonth : 0)
    + (p.ads.papers ? C.ads.paperBaseEurMonth + passengers * C.ads.paperEurPassenger : 0);
  const penalty = punctuality < C.punctTarget ? trainKm * C.penaltyEurKm : 0;
  const offWire = (line.km - line.electrifiedKm) / line.km;
  const energy = trainKm * v.kwhPerKm * (ev === 'winter' ? 1.15 : ev === 'heat' ? 1.08 : 1) * C.energyEurKwh * (0.85 + 0.15 * offWire);
  const track = trainKm * C.trackEurKm;
  const crew = (ranTrips * (line.runMin[v.id]! + C.baseLayover) / 60) * C.labourEurHour * C.crewPerTrain * C.paidPerTrainHour;
  const maint = trainKm * C.maintEurKm[p.maint];
  const lease = ls.units.filter(u => u.leased).length * v.leaseK * 1000;
  const depot = dep.monthlyK * 1000;
  const depreciation = (ls.units.filter(u => !u.leased).length * v.priceM * 1e6) / 30 / 12 + (l.charger ? (C.chargerM * 1e6) / 20 / 12 : 0) + (dep.capexM * 1e6) / 30 / 12;
  const profit = revenue + subsidy + ads - penalty - energy - track - crew - maint - lease - depot - depreciation - repairs;
  return { line: l.line, trainKm: Math.round(trainKm), passengers, capacityShare, punctuality, availability, cancelled: Math.round(cancelled),
    revenue, subsidy, ads, penalty, energy, track, crew, maint, lease, depot, depreciation, repairs, profit };
}

const SUMS = ['trainKm', 'passengers', 'cancelled', 'revenue', 'subsidy', 'ads', 'penalty', 'energy', 'track', 'crew', 'maint', 'lease', 'depot', 'depreciation', 'repairs', 'profit'] as const;

/** Egy hónap lejátszása napi lépésben, minden vonalon. Új Game-et ad vissza (a bemenetet nem módosítja). */
export function playMonth(g0: Game): Game {
  if (g0.over || g0.month >= 12) return g0;
  const g: Game = structuredClone(g0);
  const r = rng(g.setup.seed * 31 + g.month * 7919 + 1);
  const ev = monthEvent(r, g.month);
  const worksLine = ev === 'works' ? Math.floor(r() * g.lines.length) : -1;
  const camp = C.campaigns[g.policy.campaign];
  g.awareness = Math.min(C.awarenessMax, g.awareness * C.awarenessDecay + camp.boost + (g.policy.seasonal ? C.seasonal.boost : 0));
  const S = g.setup.lines;
  const span = (l: LineSetup) => [LINES[l.line].stations[l.from][0], LINES[l.line].stations[l.to][0]];
  const grp = (l: LineSetup) => LINES[l.line].group ?? l.line;
  const compete = (i: number) => S.some((o, j) => { const [a0, a1] = span(o), [b0, b1] = span(S[i]); return j !== i && grp(o) === grp(S[i]) && a0 < b1 && b0 < a1; }) ? C.competition : 1;
  const lines = g.lines.map((ls, i) => playLine(g, ls, S[i], g.policy.lines[i], ev, r, i === worksLine, compete(i)));
  const tot = Object.fromEntries(SUMS.map(k => [k, lines.reduce((a, x) => a + x[k], 0)])) as Record<(typeof SUMS)[number], number>;
  const campaign = camp.costK * 1000 + (g.policy.seasonal ? C.seasonal.costK * 1000 : 0);
  tot.profit -= campaign;
  const km = tot.trainKm || 1;
  g.cash += tot.profit + tot.depreciation; // az értékcsökkenés nem pénzmozgás
  g.log.push({
    month: g.month, lines, campaign, seasonal: g.policy.seasonal, awareness: g.awareness, ...tot,
    punctuality: lines.reduce((a, x) => a + x.punctuality * x.trainKm, 0) / km,
    availability: lines.reduce((a, x) => a + x.availability, 0) / lines.length,
    capacityShare: Math.max(...lines.map(x => x.capacityShare)),
    cash: g.cash, event: ev,
  });
  g.policy.campaign = 'none'; g.policy.seasonal = false; // a kampány és az akció havonta külön döntés
  g.day += C.daysInMonth[g.month]; g.month += 1;
  if (g.cash / 1e6 < C.bankruptM) g.over = 'bankrupt';
  else if (g.month >= 12) g.over = 'done';
  return g;
}

/** Lízing bővítése vagy visszaadása egy vonalon, a következő hónaptól. */
export function changeLease(g0: Game, lineIdx: number, delta: 1 | -1): Game {
  const g: Game = structuredClone(g0);
  const ls = g.lines[lineIdx]; if (!ls) return g0;
  const maxId = Math.max(0, ...g.lines.flatMap(x => x.units.map(u => u.id)));
  if (delta > 0 && ls.units.length < 30) ls.units.push({ id: maxId + 1, leased: true, km: 0, busyUntil: g.day, nextIs2: 20000 * (VEHICLES[g.setup.lines[lineIdx].vehicle].kmFactor ?? 1) });
  if (delta < 0) {
    const i = ls.units.map(u => u.leased).lastIndexOf(true);
    if (i >= 0 && ls.units.length > 1) ls.units.splice(i, 1);
  }
  return g;
}

export interface Summary { revenue: number; costs: number; profit: number; passengers: number; trainKm: number; punctuality: number; availability: number; stars: number }
export function summary(g: Game): Summary {
  const L = g.log;
  const sum = (f: (m: MonthResult) => number) => L.reduce((a, m) => a + f(m), 0);
  const revenue = sum(m => m.revenue + m.subsidy + m.ads);
  const profit = sum(m => m.profit);
  const trainKm = sum(m => m.trainKm);
  const punctuality = trainKm ? sum(m => m.punctuality * m.trainKm) / trainKm : 0;
  const availability = L.length ? sum(m => m.availability) / L.length : 0;
  const stars = Math.max(1, Math.min(5, Math.round((profit > 0 ? 2 : 0) + (punctuality >= 0.95 ? 2 : punctuality >= 0.9 ? 1 : 0) + (availability >= 0.85 ? 1 : 0))));
  return { revenue, costs: revenue - profit, profit, passengers: sum(m => m.passengers), trainKm, punctuality, availability, stars };
}

/** Mentett játék ellenőrzése (sérült vagy régi mentés → null). */
export function sanitizeGame(x: unknown): Game | null {
  const g = x as Game;
  if (!g || g.v !== 3 || !g.setup || !Array.isArray(g.setup.lines) || !Array.isArray(g.lines) || g.lines.length !== g.setup.lines.length) return null;
  if (!g.setup.lines.every(l => l.line in LINES && l.vehicle in VEHICLES && l.depot in C.depot && (l.service === 'local' || l.service === 'express')
    && Number.isInteger(l.from) && Number.isInteger(l.to) && l.from >= 0 && l.from < l.to && l.to < LINES[l.line].stations.length)) return null;
  if (!Array.isArray(g.log) || typeof g.cash !== 'number' || typeof g.month !== 'number' || typeof g.awareness !== 'number') return null;
  const p = g.policy;
  if (!p || !(p.maint in C.maintEurKm) || !(p.campaign in C.campaigns) || !p.ads || typeof p.seasonal !== 'boolean') return null;
  if (!Array.isArray(p.lines) || !g.setup.lines.every((_, i) => { const lp = p.lines[i]; return lp && [10, 15, 30, 60, 120].includes(lp.headway) && lp.fare in C.fareEurKm; })) return null;
  return g;
}
