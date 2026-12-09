// Supabase Edge Function „marathon“ (09.12.2026, Lenny): EW-Marathon, wöchentlicher Wettbewerb. Details: docs/marathon.md.
// Die Function erzeugt jede Runde aus dem Wochen-Seed und prüft jede Antwort selbst, mit dem Code der App (logik.js, gebaut von
// tools/marathon-logik.js aus js/regeln, js/generator, js/modi, js/marathon/wertung.js und fehler-schluesselwoerter.json).
// Der Browser schickt nur Antworten (und die Zahl genutzter Tipps), nie Punkte; Zeiten misst der Server (Öffnen bis Antwort je Runde).
// Aktionen (POST, JSON {action, …}), alle mit Anmeldung (Gäste = anonyme Anmeldung):
//  · state  {resume}    Stand der Woche; resume = Seite neu geladen: eine offene Runde zählt als falsch
//  · start              Lauf anlegen (ein Versuch pro Woche)
//  · ready  {stage}     „Ich bin bereit“ für die nächste Etappe
//  · open   {i}         Runde i beginnt (Zeit läuft)
//  · try    {i, a, tips} Antwort prüfen: recog {z, sel}, blitz {sel}, progn {ch, pts}, find {w, txt} | {pick} | {skip}
//  · quit               bewusst beenden: offene Runde falsch, Punkte bis hierhin zählen
//  · claim  {claim}     Gast-Lauf nach der Anmeldung eintragen (nur Konten, nur dieselbe Woche)
// Einrichtung: docs/marathon.md. „Verify JWT“ ausschalten (die Function prüft die Anmeldung selbst). Nach Änderungen an der App-Logik:
// node tools/marathon-logik.js, dann neu deployen.
import { SRC, FFJ } from './logik.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
type Env = (k: string) => string | undefined;
// deno-lint-ignore no-explicit-any
type Any = any;
// eine Instanz der App-Logik (Math.random ist darin eigen; mtGen setzt und stellt es zurück, alles läuft synchron)
let LOGIK: Any = null;
export function logik(): Any { return LOGIK || (LOGIK = new Function('FFJ_DATA', SRC)(FFJ)); }

function serviceKey(env: Env): string | undefined {
  const k = env('SUPABASE_SERVICE_ROLE_KEY');
  if (k) return k;
  try { const o = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'); return o.default || Object.values(o)[0] as string; } catch (_) { return undefined; }
}
type Round = { o: number, d?: number, r?: 'ok' | 'half' | 'f', p?: number, n?: number, tp?: number, a?: string };
type Run = { id: string, week: string, guest: boolean, state: string, stage: number, ready: boolean, rounds: Round[], points: number, time_ms: number, claim: string };

export async function handle(req: Request, env: Env, f: typeof fetch = fetch, opt: { now?: () => number } = {}): Promise<Response> {
  const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'bad_request' });
  const now = opt.now || Date.now;
  try {
    const url = env('SUPABASE_URL'), key = serviceKey(env);
    if (!url || !key) return out(500, { error: 'config' });
    const h: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
    if (!key.startsWith('sb_')) h.Authorization = 'Bearer ' + key;
    const rpc = async (name: string, args: unknown) => {
      const r = await f(url + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) });
      const d = await r.json().catch(() => null);
      if (!r.ok) throw new Error((d && d.message) || 'error');
      return d;
    };
    const body = await req.json().catch(() => null) || {};
    const A = String(body.action || '');
    if (!['state', 'start', 'ready', 'open', 'try', 'quit', 'claim'].includes(A)) return out(400, { error: 'bad_request' });
    // Wer fragt? Konto oder Gast (anonyme Anmeldung)
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const ur = await f(url + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + jwt } });
    if (!ur.ok) return out(401, { error: 'not_signed_in' });
    const user = await ur.json().catch(() => null);
    if (!user || !user.id) return out(401, { error: 'not_signed_in' });
    const guest = !!user.is_anonymous;

    const L = logik(), CFG = L.MT_CFG, LIST = L.MT_LIST, N: number = L.MT_N;
    if (A === 'claim') {
      if (guest) return out(403, { error: 'need_account' });
      const c = String(body.claim || '');
      if (!/^[0-9a-f-]{36}$/i.test(c)) return out(400, { error: 'mt_claim' });
      try { return out(200, { result: await rpc('mt_srv_claim', { p_uid: user.id, p_claim: c }) }); }
      catch (e) { return out(400, { error: String((e as Error).message || 'error') }); }
    }

    const g = await rpc('mt_srv_get', { p_uid: user.id });
    const week: string = g.week, shift = +g.shift || 0, wk = L.mtWeek(now() + shift * 864e5);
    let run: Run | null = g.run;
    // Antwort an den Browser: nie Lösungen, nur Stand und Punkte
    const view = (extra: Record<string, unknown> = {}) => out(200, {
      week, start: wk.start - shift * 864e5, end: wk.end - shift * 864e5, guest, max: L.MT_MAX,
      result: g.result ? { points: g.result.points, time: +g.result.time_ms } : null,
      run: run ? { state: run.state, stage: run.stage, ready: run.ready, points: run.points, time: +run.time_ms, guest: run.guest,
        rounds: run.rounds.map(r => ({ r: r.r || null, p: r.p || 0, n: r.n || 0, tp: r.tp || 0, a: r.a || null, open: !r.d })),
        claim: run.guest && run.state !== 'run' ? run.claim : null } : null, ...extra });
    // Lauf speichern (Punkte und Zeit immer aus den Runden neu berechnet)
    const save = async () => {
      const r = run as Run;
      r.points = r.rounds.reduce((a, x) => a + (x.p || 0), 0);
      r.time_ms = r.rounds.reduce((a, x) => a + (x.d ? Math.min(CFG.rundeMaxMs, Math.max(0, x.d - x.o)) : 0), 0);
      run = await rpc('mt_srv_save', { p_id: r.id, p_stage: r.stage, p_ready: r.ready, p_rounds: r.rounds, p_state: r.state, p_points: r.points, p_time: r.time_ms });
    };
    // Runde i abschließen; letzte Runde einer Etappe → nächste Etappe (erst nach „Ich bin bereit“), nach der letzten → fertig
    const close = (i: number, res: 'ok' | 'half' | 'f', p: number) => {
      const r = run as Run, x = r.rounds[i];
      x.r = res; x.p = p; x.d = Math.max(now(), x.o);
      if (i === N - 1) { r.stage = CFG.etappen.length; r.state = 'done'; r.ready = false; }
      else if (LIST[i + 1].s !== LIST[i].s) { r.stage = LIST[i + 1].s; r.ready = false; }
    };
    const openIdx = () => run && run.rounds.length && !run.rounds[run.rounds.length - 1].d ? run.rounds.length - 1 : -1;

    if (A === 'state') {
      if (body.resume && run && run.state === 'run' && openIdx() >= 0) { close(openIdx(), 'f', 0); await save(); } // neu geladen: angefangene Runde falsch
      return view();
    }
    if (A === 'start') {
      if (run || g.result) return out(409, { error: 'mt_used' });
      try { run = await rpc('mt_srv_start', { p_uid: user.id, p_week: week, p_guest: guest }); }
      catch (e) { return out(409, { error: String((e as Error).message || 'error') }); }
      return view();
    }
    if (!run) return out(409, { error: 'mt_none' });
    if (run.state !== 'run') return out(409, { error: 'mt_closed' });

    if (A === 'quit') { // bewusst beendet: offene Runde falsch, Rest ohne Punkte
      const i = openIdx(); if (i >= 0) close(i, 'f', 0);
      run.state = 'quit'; await save(); return view();
    }
    if (A === 'ready') {
      if (+body.stage !== run.stage) return out(409, { error: 'mt_stage' });
      if (!run.ready) { run.ready = true; await save(); }
      return view();
    }
    const i = Number(body.i);
    if (!Number.isInteger(i) || i < 0 || i >= N) return out(400, { error: 'bad_request' });
    if (A === 'open') {
      if (openIdx() === i) return view(); // schon offen (doppelt geschickt)
      if (openIdx() >= 0 || i !== run.rounds.length || LIST[i].s !== run.stage || !run.ready) return out(409, { error: 'mt_order' });
      run.rounds.push({ o: now(), n: 0, tp: 0 }); await save(); return view();
    }
    // try: Antwort prüfen
    if (openIdx() !== i) return out(409, { error: 'mt_order' });
    const x = run.rounds[i], m = LIST[i].m, a = body.a && typeof body.a === 'object' ? body.a : {};
    x.tp = Math.max(x.tp || 0, Math.min(3, Math.max(0, Number(body.tips) | 0))); // Tipps können nur mehr werden
    const X = L.mtGen(week, i);
    let ok = false, extra: Record<string, unknown> = {};
    if (m === 'find') {
      if (a.skip) close(i, 'f', 0); // „Ich weiß nicht“
      else if ('pick' in a) { // nach „Das meinte ich“: Auswahl aus drei Regeln
        if (x.a !== 'ask') return out(409, { error: 'mt_order' });
        ok = L.mtJudge(X, { pick: a.pick }).ok; close(i, ok ? 'half' : 'f', L.mtPts(m, { ok, half: true }));
      } else {
        if (x.a === 'ask') return out(409, { error: 'mt_order' });
        ok = L.mtJudge(X, { w: String(a.w || ''), txt: String(a.txt || '').slice(0, 280) }).ok;
        if (ok) close(i, 'ok', L.mtPts(m, { ok }));
        else { x.a = 'ask'; extra = { ask: true, opts: X.opts }; } // nicht erkannt: noch keine Lösung, nur die drei Regeln
      }
    } else if (m === 'blitz') {
      ok = L.mtJudge(X, { sel: String(a.sel || '') }).ok; close(i, ok ? 'ok' : 'f', L.mtPts(m, { ok }));
    } else { // recog, progn: bis zu drei Prüfungen
      ok = L.mtJudge(X, a).ok;
      if (ok) close(i, 'ok', L.mtPts(m, { ok, tips: x.tp, fails: x.n }));
      else if (++x.n! >= CFG.versuche) close(i, 'f', 0);
    }
    await save();
    return view({ verdict: { i, ok, done: !!run.rounds[i].d, p: run.rounds[i].p || 0, ...extra } });
  } catch (_) {
    return out(500, { error: 'error' });
  }
}

// @ts-ignore: Deno gibt es nur in Supabase, nicht im Test
if (typeof Deno !== 'undefined') Deno.serve((req: Request) => handle(req, (k: string) => Deno.env.get(k)));
