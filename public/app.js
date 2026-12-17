const f = (name, label, type = 'text', opt = {}) => ({ name, label, type, ...opt });
const foto = f('photo', 'Foto', 'file');
const TOOLS = [
  ['download', 'Downloader', 'Video/audio dari link sosmed', [f('url', 'Link', 'url')]],
  ['ytsearch', 'YouTube Music', 'Cari lagu lalu putar', [f('q', 'Judul / artis')]],
  ['ttstalk', 'TikTok Profile', 'Info profil publik', [f('username', 'Username')]],
  ['nasa', 'Nama NASA', 'Nama dari foto satelit Landsat', [f('name', 'Nama (huruf saja, maks 18)')]],
  ['webprompt', 'Web to Prompt', 'Ubah website jadi prompt', [f('url', 'URL website', 'url')]],
  ['topglobal', 'Top Global ML', 'Kartu Top Global', [foto, f('name', 'Nama hero'), f('rank', 'Nomor global', 'number')]],
  ['ketagihan', 'Meme Ketagihan', 'Thumbnail parodi', [f('title', 'Judul'), f('description', 'Deskripsi')]],
  ['wanted', 'Wanted Poster', 'Poster buronan', [foto, f('nama', 'Nama'), f('hadiah', 'Hadiah'), f('keterangan', 'Keterangan', 'text', { optional: true })]],
  ['sticker', 'Sticker Maker', 'Foto jadi stiker WebP 512px', [foto, f('mode', 'Bentuk', 'select', { options: ['crop', 'full', 'circle'] })]],
  ['hd', 'HD Foto', 'Perjelas foto', [foto]],
  ['remini', 'Remini', 'Perjelas foto (server 2)', [foto]],
  ['wasted', 'Wasted', 'Efek GTA', [foto]],
  ['majulo', 'Maju Lo Meme', 'Meme dua teks', [f('atas', 'Teks atas'), f('bawah', 'Teks bawah')]],
  ['jarvis', 'Jarvis Meme', 'Meme Jarvis', [f('text', 'Teks')]],
  ['distracted', 'Distracted Boy', 'Meme tiga label', [f('text1', 'Teks 1'), f('text2', 'Teks 2'), f('text3', 'Teks 3')]],
  ['fotolive', 'Foto Live', 'Proses dari link video', [f('url', 'Link video', 'url')]],
  ['fakeff', 'Lobby FF', 'Gambar lobby 5 nickname', [1, 2, 3, 4, 5].map(i => f(`nickname${i}`, `Nickname ${i}`))],
  ['anime', 'Random Anime', 'Gambar acak', []],
  ['quote', 'Quote Bucin', 'Quote acak', []],
];
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let aktif;

for (const t of TOOLS) {
  const card = el('button', { className: 'card' }, el('b', { textContent: t[1] }), el('small', { textContent: t[2] }));
  card.onclick = () => buka(t);
  $('grid').append(card);
}
$('cari').oninput = (e) => [...$('grid').children].forEach(c => c.hidden = !c.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
$('tutup').onclick = () => $('dlg').close();

function buka(t) {
  aktif = t;
  $('judul').textContent = t[1]; $('ket').textContent = t[2];
  $('hasil').replaceChildren();
  $('fields').replaceChildren(...t[3].map(x => {
    const input = x.type === 'select'
      ? el('select', { name: x.name }, ...x.options.map(o => el('option', { textContent: o })))
      : el('input', { name: x.name, type: x.type, required: !x.optional, ...(x.type === 'file' ? { accept: 'image/*' } : {}) });
    return el('label', {}, x.label, input);
  }));
  $('dlg').showModal();
}

// Perkecil foto di browser supaya lolos batas ukuran request Netlify.
async function canvasFoto(file, max = 1600) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = el('canvas', { width: Math.round(img.width * s), height: Math.round(img.height * s) });
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

async function stiker(file, mode) {
  const img = await createImageBitmap(file);
  const c = el('canvas', { width: 512, height: 512 });
  const ctx = c.getContext('2d');
  if (mode === 'circle') { ctx.beginPath(); ctx.arc(256, 256, 256, 0, 7); ctx.clip(); }
  const s = (mode === 'full' ? Math.min : Math.max)(512 / img.width, 512 / img.height);
  ctx.drawImage(img, (512 - img.width * s) / 2, (512 - img.height * s) / 2, img.width * s, img.height * s);
  return c.toDataURL('image/webp', 0.9);
}

async function api(tool, body) {
  const res = await fetch(`/api/${tool}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({ error: `Server error (HTTP ${res.status}).` }));
  if (!res.ok || json.error || json.status === 'failed') throw new Error(json.error || 'Gagal.');
  return json;
}

const gambar = (src, nama) => [el('img', { src, alt: 'Hasil' }), el('a', { href: src, download: nama, textContent: 'Simpan gambar' })];
const link = (href, text) => el('a', { href, textContent: text, target: '_blank', rel: 'noopener noreferrer' });
const aman = (u) => typeof u === 'string' && /^https?:\/\//i.test(u);

function cariLink(obj, out = new Set()) {
  if (aman(obj)) out.add(obj);
  else if (obj && typeof obj === 'object') Object.values(obj).forEach(v => cariLink(v, out));
  return out;
}

function tampil(tool, r) {
  const box = $('hasil');
  if (r.image) return box.replaceChildren(...gambar(r.image, `${tool}.${r.image.startsWith('data:image/png') ? 'png' : 'jpg'}`));
  if (tool === 'download') return box.replaceChildren(el('p', { textContent: r.title || '' }),
    ...r.options.filter(o => aman(o.url)).map(o => link(o.url, `Download ${o.quality || o.resolution || ''} ${o.extension || ''}`)));
  if (tool === 'ytsearch') {
    const items = []; const jelajah = (o) => { if (o?.title && o.id && o.url?.includes('watch?v=')) items.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(jelajah); };
    jelajah(r.data);
    return box.replaceChildren(...items.slice(0, 10).map(s => {
      const b = el('button', { type: 'button', textContent: `▶ ${s.title} ${s.subtitle ? '· ' + s.subtitle : ''}` });
      b.onclick = async () => {
        b.disabled = true;
        try {
          const urls = [...cariLink((await api('ytaudio', { videoId: s.id })).data)].filter(u => u.includes('googlevideo'));
          if (!urls.length) throw new Error();
          b.after(el('audio', { controls: true, autoplay: true, src: urls[0] }));
        } catch { b.after(link(`https://music.youtube.com/watch?v=${encodeURIComponent(s.id)}`, 'Stream gagal, buka di YouTube Music')); }
      };
      return el('div', {}, b);
    }));
  }
  box.replaceChildren(el('pre', { textContent: typeof r.data === 'string' ? r.data : JSON.stringify(r.data ?? r, null, 2) }),
    ...[...cariLink(r.data)].slice(0, 8).map((u, i) => link(u, `Buka link ${i + 1}`)));
}

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const [tool, , , fields] = aktif;
  $('jalan').disabled = true;
  $('hasil').textContent = 'Memproses…';
  try {
    const body = {};
    for (const x of fields) {
      const input = e.target.elements[x.name];
      body[x.name] = x.type === 'file' ? input.files[0] : input.value;
    }
    if (tool === 'sticker') {
      const src = await stiker(body.photo, body.mode);
      $('hasil').replaceChildren(...gambar(src, src.startsWith('data:image/webp') ? 'stiker.webp' : 'stiker.png'));
    } else {
      if (body.photo) body.photo = (await canvasFoto(body.photo)).toDataURL('image/jpeg', 0.9);
      tampil(tool, await api(tool, body));
    }
  } catch (err) {
    $('hasil').textContent = `Gagal: ${err.message}`;
  } finally {
    $('jalan').disabled = false;
  }
};
