# All Tools

Situs statis (`public/`) + backend Netlify Functions (`netlify/functions/api.mjs`).

## Deploy
Jangan drag-and-drop zip ke Netlify: cara itu tidak menjalankan `npm install`, jadi backend tidak jalan.
1. Push isi folder ini ke repo GitHub.
2. Netlify > Add new project > Import from GitHub > pilih repo > Deploy.
3. (Opsional) Environment variables: `DINONIC_KEY` untuk meme Wasted, Maju Lo, Jarvis, Distracted. Redeploy setelah diisi.

Atau dari terminal: `npm install && npx netlify-cli deploy --build --prod`

## Catatan
- Foto untuk HD, Remini, Wanted, Wasted diupload ke host publik (pone.rs) lalu diproses pihak ketiga. Jangan pakai foto sensitif.
- Kebanyakan fitur bergantung API gratisan pihak ketiga yang bisa mati kapan saja.
- Kredit: Razeerh, JoooTzyh.
