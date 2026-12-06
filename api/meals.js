// api/meals.js — This Week's Meals
//
// GET  /api/meals             -> { week, meals: [{day,meal,cook,url} x7] }  (url = recipe link)
// GET  /api/meals?debug=1     -> what's actually stored in Upstash right now
// GET  /api/meals?selftest=1  -> server-side write -> read round trip (no client involved)
// GET  /api/meals?recipes=1  -> { recipes: [{name,url}] }  saved recipe list
// POST /api/meals             <- { week, meals: [{day,meal,cook} x7] }
// POST /api/meals             <- { addRecipe: {name,url} }  save a recipe without planning it
// POST /api/meals             <- { deleteRecipe: 'Name' }  remove one saved recipe
//
// Every meal you save is also added to RECIPES_KEY. Clearing the week never
// touches that list; only deleteRecipe removes from it.

const KEY = 'dailybrief_meals';
const RECIPES_KEY = 'dailybrief_recipes';
const OLD_HISTORY_KEY = 'dailybrief_meals_history'; // only read once, to seed the recipe list
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; // weeks start Sunday
const COOKS = ['', 'alex', 'gabe', 'both', 'out'];

// Sunday the current week started in America/New_York, as YYYY-MM-DD
function currentWeek() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short'
  }).formatToParts(new Date());
  const get = t => parts.find(p => p.type === t).value;
  const wd = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(get('weekday'));
  const d = new Date(`${get('year')}-${get('month')}-${get('day')}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - wd);
  return d.toISOString().slice(0, 10);
}

function blank(week) {
  return { week, meals: DAYS.map(day => ({ day, meal: '', cook: '' })) };
}

function normalize(obj, week) {
  const incoming = Array.isArray(obj && obj.meals) ? obj.meals : [];
  return {
    week,
    meals: DAYS.map((day, i) => {
      // Match by day name so older Mon-first data lands on the right day
      const row = incoming.find(r => r && r.day === day) || incoming[i] || {};
      return {
        day,
        meal: typeof row.meal === 'string' ? row.meal.trim().slice(0, 120) : '',
        cook: COOKS.includes(row.cook) ? row.cook : '',
        url: typeof row.url === 'string' && /^https?:\/\//i.test(row.url.trim()) ? row.url.trim().slice(0, 500) : ''
      };
    })
  };
}

function unwrap(result) {
  if (!result) return null;
  try {
    const parsed = JSON.parse(result);
    return typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
  } catch (e) {
    return null;
  }
}

// Vercel usually parses JSON into req.body. If it didn't (wrong content-type,
// sendBeacon, edge cases), fall back to reading the raw stream ourselves.
async function getBody(req) {
  if (req.body && typeof req.body === 'object') return { body: req.body, source: 'req.body' };
  if (typeof req.body === 'string' && req.body.length) {
    try { return { body: JSON.parse(req.body), source: 'req.body(string)' }; } catch (e) {}
  }
  const raw = await new Promise(resolve => {
    let s = '';
    const done = setTimeout(() => resolve(''), 1000); // stream already consumed
    req.on('data', c => { s += c; });
    req.on('end', () => { clearTimeout(done); resolve(s); });
    req.on('error', () => { clearTimeout(done); resolve(''); });
  });
  if (raw) {
    try { return { body: JSON.parse(raw), source: 'raw-stream' }; } catch (e) {}
  }
  return { body: {}, source: 'EMPTY' };
}

async function kvGet(url, token, key = KEY) {
  const r = await fetch(`${url}/get/${key}`, { headers: { Authorization: `Bearer ${token}` } });
  const data = await r.json();
  return { status: r.status, raw: data.result ?? null, value: unwrap(data.result) };
}

async function kvSet(url, token, value, key = KEY) {
  const r = await fetch(`${url}/set/${key}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(JSON.stringify(value))
  });
  let json = null;
  try { json = await r.json(); } catch (e) {}
  return { ok: r.ok && !(json && json.error), status: r.status, response: json };
}

// Recipes are stored as { 'lowercase name': { name, url } }
async function getRecipes(url, token) {
  const got = await kvGet(url, token, RECIPES_KEY);
  if (got.value && typeof got.value === 'object' && !Array.isArray(got.value)) return { map: got.value, existed: true };
  return { map: {}, existed: false };
}
function addMeals(map, meals) {
  let changed = false;
  (meals || []).forEach(m => {
    const name = m && typeof m.meal === 'string' ? m.meal.trim().slice(0, 120) : '';
    if (!name) return;
    const k = name.toLowerCase();
    const u = m.url && /^https?:\/\//i.test(m.url) ? m.url.trim().slice(0, 500) : '';
    const cur = map[k];
    if (!cur) { map[k] = { name, url: u }; changed = true; }
    else if (u && cur.url !== u) { cur.url = u; changed = true; }
  });
  return changed;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const week = currentWeek();

  if (!url || !token) {
    return res.status(500).json({ error: 'Missing UPSTASH_REDIS_REST_URL or _TOKEN' });
  }

  if (req.method === 'GET') {
    // --- Full round trip, server only. If this fails, the client is innocent. ---
    if (req.query && req.query.selftest) {
      const probe = normalize(
        { meals: [{ day: 'Sun', meal: 'SELFTEST ' + Date.now(), cook: 'gabe' }] },
        week
      );
      const wrote = await kvSet(url, token, probe);
      const readBack = await kvGet(url, token);
      const survived =
        readBack.value &&
        readBack.value.meals &&
        readBack.value.meals[0].meal === probe.meals[0].meal &&
        readBack.value.meals[0].cook === 'gabe';
      return res.status(200).json({
        verdict: survived
          ? 'SERVER OK — writes persist. Problem is client-side (check Network tab for the POST).'
          : 'SERVER BROKEN — write did not survive. See writeResult/readBack below.',
        serverWeek: week,
        writeResult: wrote,
        readBack: { status: readBack.status, value: readBack.value }
      });
    }

    if (req.query && req.query.recipes) {
      const { map, existed } = await getRecipes(url, token);
      if (!existed) {
        // First run: seed from the old week-history key and the current plan
        const old = await kvGet(url, token, OLD_HISTORY_KEY);
        if (old.value && typeof old.value === 'object') Object.values(old.value).forEach(ms => addMeals(map, ms));
        const live = await kvGet(url, token);
        if (live.value) addMeals(map, live.value.meals);
        await kvSet(url, token, map, RECIPES_KEY);
      }
      const recipes = Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
      return res.status(200).json({ recipes });
    }

    const got = await kvGet(url, token);

    if (req.query && req.query.debug) {
      return res.status(200).json({
        serverWeek: week,
        upstashStatus: got.status,
        rawResult: got.raw,
        parsed: got.value,
        savedWeek: got.value ? got.value.week : null,
        weekMatches: !!got.value && got.value.week === week
      });
    }

    // Meals carry over between weeks — clear manually with the Clear button.
    // normalize() restamps the week so the next save is keyed to the current one.
    if (!got.value) return res.status(200).json(blank(week));
    return res.status(200).json(normalize(got.value, week));
  }

  if (req.method === 'POST') {
    const { body, source } = await getBody(req);

    if (body && body.addRecipe && typeof body.addRecipe.name === 'string' && body.addRecipe.name.trim()) {
      const { map } = await getRecipes(url, token);
      addMeals(map, [{ meal: body.addRecipe.name, url: body.addRecipe.url || '' }]);
      const wrote = await kvSet(url, token, map, RECIPES_KEY);
      return res.status(wrote.ok ? 200 : 500).json({ ok: wrote.ok });
    }

    if (body && typeof body.deleteRecipe === 'string' && body.deleteRecipe.trim()) {
      const k = body.deleteRecipe.trim().toLowerCase();
      const { map } = await getRecipes(url, token);
      const removed = !!map[k];
      delete map[k];
      const wrote = await kvSet(url, token, map, RECIPES_KEY);
      return res.status(wrote.ok ? 200 : 500).json({ ok: wrote.ok, removed });
    }

    const clean = normalize(body, week);
    const wrote = await kvSet(url, token, clean);

    if (!wrote.ok) {
      return res.status(500).json({ error: 'Upstash write failed', detail: wrote });
    }
    // Add any new meals to the recipe list (best effort — never fails the save)
    try {
      const { map, existed } = await getRecipes(url, token);
      let changed = !existed;
      if (!existed) {
        const old = await kvGet(url, token, OLD_HISTORY_KEY);
        if (old.value && typeof old.value === 'object') Object.values(old.value).forEach(ms => addMeals(map, ms));
      }
      if (addMeals(map, clean.meals)) changed = true;
      if (changed) await kvSet(url, token, map, RECIPES_KEY);
    } catch (e) {}
    // bodySource tells you instantly whether the payload actually arrived
    return res.status(200).json({ ok: true, bodySource: source, saved: clean });
  }

  res.status(405).end();
}
