// Satu pintu untuk semua tool: POST /api/<nama>  body JSON
const bad = (msg, status = 400) => Response.json({ error: msg }, { status });
const png = (buf, type = 'image/png') => ({ image: `data:${type};base64,${Buffer.from(buf).toString('base64')}` });
const UA = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36' };
const need = (v, label) => { const s = String(v ?? '').trim(); if (!s) throw Object.assign(new Error(`${label} wajib diisi.`), { status: 400 }); return s; };
const photoBuf = (v) => Buffer.from(need(v, 'Foto').split(',')[1] || '', 'base64');

async function call(url) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(50000) });
  const type = res.headers.get('content-type') || '';
  if (!res.ok) throw new Error(`Layanan pihak ketiga error (HTTP ${res.status}).`);
  if (/^(image|video)\//.test(type)) return png(await res.arrayBuffer(), type);
  const text = await res.text();
  try { return { data: JSON.parse(text) }; } catch { return { data: text.slice(0, 2000) }; }
}

// Upload ke host publik supaya API pihak ketiga bisa membaca fotonya.
async function upload(dataUrl) {
  const form = new FormData();
  form.append('files[]', new Blob([photoBuf(dataUrl)], { type: 'image/jpeg' }), 'foto.jpg');
  const res = await fetch('https://pone.rs/upload.php', { method: 'POST', headers: UA, body: form, signal: AbortSignal.timeout(30000) });
  const url = (await res.json())?.files?.[0]?.url;
  if (!url) throw new Error('Gagal upload foto (pone.rs).');
  return url;
}

const q = (o) => new URLSearchParams(o).toString();
const dinonic = (path, params) => {
  const apikey = process.env.DINONIC_KEY;
  if (!apikey) throw new Error('Env var DINONIC_KEY belum diset di Netlify.');
  return call(`https://api.dinonic.web.id/canvas/${path}?${q({ apikey, ...params })}`);
};

const tools = {
  async download(b) {
    const { default: m } = await import('../lib/downloader.cjs');
    return m.scrape(need(b.url, 'Link'), {});
  },
  async ytsearch(b) {
    const yt = await import('../lib/ytmusic.mjs');
    return { data: await yt.search(need(b.q, 'Kata kunci'), 'songs') };
  },
  async ytaudio(b) {
    const yt = await import('../lib/ytmusic.mjs');
    return { data: await yt.audio(need(b.videoId, 'Video ID')) };
  },
  async ttstalk(b) {
    const user = need(b.username, 'Username').replace(/^@/, '');
    const html = await (await fetch(`https://www.tiktok.com/@${encodeURIComponent(user)}`, { headers: UA })).text();
    const m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
    const scope = m ? JSON.parse(m[1]).__DEFAULT_SCOPE__ || {} : {};
    const info = (scope['webapp.user-detail'] || scope['webapp.reflow.profile.initial'])?.userInfo;
    if (!info?.user) throw new Error('Profil tidak ditemukan atau diblokir TikTok.');
    const { uniqueId, nickname, signature, verified, privateAccount, avatarLarger } = info.user;
    return { data: { username: uniqueId, nickname, bio: signature, verified, privateAccount, avatar: avatarLarger, stats: info.stats } };
  },
  async nasa(b) {
    const { nasaNameGenerator } = await import('../lib/nasa.mjs');
    const [meta, payload] = await nasaNameGenerator(need(b.name, 'Nama'), { mode: 'url', frame: true });
    if (meta.status !== 200) throw new Error(meta.error || 'Gagal membuat nama NASA.');
    return payload.frame ? { image: payload.frame.image, data: payload.data } : { data: payload.data };
  },
  async webprompt(b) {
    const { scrapeWebToPrompt } = await import('../lib/webprompt.mjs');
    const [status, payload] = await scrapeWebToPrompt(need(b.url, 'URL'));
    if (status.status >= 300) throw new Error(status.error || 'Gagal.');
    return { data: payload.data?.[0] };
  },
  async topglobal(b) {
    const { default: m } = await import('../lib/topglobal.cjs');
    return png(await m.generateGlobalCanvas({ photo: photoBuf(b.photo), name: b.name, rank: b.rank }), 'image/jpeg');
  },
  async ketagihan(b) {
    const { default: m } = await import('../lib/ketagihan.cjs');
    return png(await m.generateCanvas({ title: b.title, description: b.description, format: 'jpeg' }), 'image/jpeg');
  },
  async wanted(b) {
    const params = { nama: need(b.nama, 'Nama'), hadiah: need(b.hadiah, 'Hadiah'), keterangan: b.keterangan || '-' };
    return call(`https://apiii-xrina.my.id/canvas/wanted?${q({ pp: await upload(b.photo), ...params })}`);
  },
  async hd(b) {
    const url = await upload(b.photo);
    for (const api of ['https://api-faa.my.id/faa/superhd', 'https://apiii-xrina.my.id/ai-image/hd2', 'https://apiii-xrina.my.id/ai-image/hd']) {
      try { const r = await call(`${api}?${q({ url })}`); if (r.image) return r; } catch { /* coba berikutnya */ }
    }
    throw new Error('Semua server HD sedang gagal.');
  },
  async wasted(b) { return dinonic('wasted', { url: await upload(b.photo) }); },
  async majulo(b) { return dinonic('maju-lo-meme', { atas: need(b.atas, 'Teks atas'), bawah: need(b.bawah, 'Teks bawah') }); },
  async jarvis(b) { return dinonic('jarvis-meme', { text: need(b.text, 'Teks') }); },
  async distracted(b) { return dinonic('distracted-boy-meme', { text1: need(b.text1, 'Teks 1'), text2: need(b.text2, 'Teks 2'), text3: need(b.text3, 'Teks 3') }); },
  async remini(b) { return call(`https://api.nexadev.my.id/api/remini?${q({ url: await upload(b.photo) })}`); },
  async fotolive(b) { return call(`https://api.nexadev.my.id/api/fotolive/?${q({ url: need(b.url, 'Link video') })}`); },
  async anime() { return call('https://api.nexadev.my.id/api/random/anime'); },
  async quote() { return call('https://api.nexadev.my.id/api/random/quotebucin'); },
  async fakeff(b) {
    const p = {}; for (let i = 1; i <= 5; i++) p[`nickname${i}`] = need(b[`nickname${i}`], `Nickname ${i}`);
    return call(`https://api.nexadev.my.id/api/fakeff5/?${q(p)}`);
  },
};

export default async (req) => {
  if (req.method !== 'POST') return bad('Gunakan POST.', 405);
  const name = new URL(req.url).pathname.split('/').pop();
  if (!Object.hasOwn(tools, name)) return bad('Tool tidak ditemukan.', 404);
  try {
    return Response.json(await tools[name](await req.json()));
  } catch (err) {
    return bad(err.message, err.status || 502);
  }
};

export const config = { path: '/api/:tool' };
