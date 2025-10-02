const fs = require('fs');
const path = require('path');
const buildDir = path.join(__dirname, 'build');
if(!fs.existsSync(buildDir)) fs.mkdirSync(buildDir, { recursive: true });

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>PhotoMarket v1.083.22</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
<style>
:root{--bg1:#0f172a;--bg2:#7c3aed;--accent:#ffb86b}
body{margin:0;font-family:Inter,system-ui;background:linear-gradient(135deg,var(--bg1),var(--bg2));color:#e6eef8;min-height:100vh}
header{position:fixed;left:0;right:0;top:0;height:72px;display:flex;align-items:center;justify-content:space-between;padding:0 24px;background:rgba(255,255,255,0.02);backdrop-filter: blur(6px)}
.logo{display:flex;align-items:center;gap:12px}
.logo img{height:44px}
.hero{display:flex;gap:24px;padding:140px 48px 48px}
.lead{color:rgba(230,238,248,0.85)}
.btn{padding:12px 20px;border-radius:12px;border:none;cursor:pointer;font-weight:600}
.btn-primary{background:linear-gradient(90deg,#ff7a59,#ffd27a);color:#081023}
.card{background:rgba(255,255,255,0.03);padding:18px;border-radius:12px}
.gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:18px}
.photo{height:180px;border-radius:12px;overflow:hidden;background:#071023}
.photo img{width:100%;height:100%;object-fit:cover}
.banner{display:flex;gap:12px;align-items:center}
.balance{background:linear-gradient(90deg,#10b981,#06b6d4);padding:8px 12px;border-radius:999px}
@media(max-width:900px){.gallery{grid-template-columns:repeat(2,1fr)}.hero{padding:120px 18px}}
</style>
</head>
<body>
<header>
  <div class="logo"><img src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48'><rect rx='10' width='48' height='48' fill='%237c3aed'/><circle cx='24' cy='18' r='8' fill='%23ffd27a'/></svg>"/><div style="font-weight:700">PhotoMarket <span style="font-weight:400;font-size:13px;color:rgba(230,238,248,0.7)">v1.083.22</span></div></div>
  <div class="banner"><div class="balance">Balance: $12.34</div><button class="btn btn-primary" onclick="location.href='#upload'">Upload</button></div>
</header>

<main class="hero">
  <div style="flex:1">
    <h1 style="font-size:44px;margin:0 0 12px;line-height:1.02">Sell your photos to the world — fast & secure</h1>
    <p class="lead">PhotoMarket connects photographers with buyers globally. Minimal fees, instant exposure, and powerful monetization tools.</p>
    <div style="margin-top:16px"><button class="btn btn-primary" onclick="location.href='#market'">Explore Marketplace</button></div>

    <div style="margin-top:28px;display:flex;gap:12px">
      <div class="card" style="flex:1"><h3 style="margin:0">Top Seller</h3><p style="margin:6px 0;color:rgba(230,238,248,0.7)">Shappy — 1,240 sales</p></div>
      <div class="card" style="width:180px;text-align:center"><h3 style="margin:0">Revenue</h3><p style="margin:6px 0;color:rgba(230,238,248,0.7)">$45,320</p></div>
    </div>
  </div>

  <div style="flex:1">
    <div class="card">
      <h3>Featured Photos</h3>
      <div class="gallery" id="gallery"></div>
    </div>
  </div>
</main>

<section id="market" style="padding:24px 48px">
  <h2 style="color:#fff">Marketplace</h2>
  <div id="search" style="margin-top:12px"><input id="q" placeholder="Search..." style="padding:8px;width:260px;border-radius:8px;border:none"/></div>
  <div style="margin-top:12px" id="results"></div>
</section>

<section id="upload" style="padding:24px 48px">
  <h2>Upload Photo</h2>
  <form id="uploadForm">
    <input type="file" id="file" name="image" accept="image/*" required/><br/><br/>
    <input type="text" id="title" placeholder="Title" style="padding:8px;border-radius:8px"/><br/><br/>
    <input type="text" id="category" placeholder="Category" style="padding:8px;border-radius:8px"/><br/><br/>
    <input type="number" id="price" placeholder="Price ($1 - $100)" min="1" max="100" value="1" style="padding:8px;border-radius:8px"/><br/><br/>
    <button type="submit" class="btn btn-primary">Upload</button>
    <div id="uploadMsg" style="margin-top:12px;color:#ffd27a"></div>
  </form>
</section>

<footer style="padding:36px;text-align:center;color:rgba(230,238,248,0.7)">
  © 2025 PhotoMarket — Co-Founded by Shappy, Richard Boy & Josh Kid
</footer>

<script>
// populate gallery with picsum
const gallery = document.getElementById('gallery');
for(let i=1;i<=6;i++){
  const d = document.createElement('div'); d.className='photo';
  const img = document.createElement('img'); img.src='https://picsum.photos/seed/'+i+'/800/600';
  d.appendChild(img); gallery.appendChild(d);
}

// upload form handler (calls backend /api/upload)
document.getElementById('uploadForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const file = document.getElementById('file').files[0];
  if(!file){ alert('Choose file'); return; }
  const form = new FormData();
  form.append('image', file);
  form.append('userId', 'demo_user');
  form.append('title', document.getElementById('title').value);
  form.append('category', document.getElementById('category').value || 'Uncategorized');
  form.append('price', document.getElementById('price').value || '1');
  const res = await fetch('/api/upload', { method:'POST', body: form });
  const j = await res.json();
  if(res.ok) { document.getElementById('uploadMsg').innerText = 'Upload accepted (mock)'; } else { document.getElementById('uploadMsg').innerText = j.error || 'Upload failed'; }
});

// search handler
async function runSearch(){
  const q = document.getElementById('q').value;
  const res = await fetch('/api/search?q='+encodeURIComponent(q));
  const j = await res.json();
  const out = document.getElementById('results');
  out.innerHTML = '';
  if(j.results && j.results.length){
    j.results.forEach(r => {
      const el = document.createElement('div'); el.className='card'; el.style.marginTop='8px';
      el.innerHTML = `<strong>${r.title || 'Untitled'}</strong> — $${r.price} — Seller: ${r.seller}`;
      out.appendChild(el);
    });
  } else { out.innerHTML = '<p style="color:#fff8">No results</p>' }
}

document.getElementById('q').addEventListener('input', ()=>runSearch());
</script>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, 'build', 'index.html'), html, 'utf8');
console.log('Built flashy frontend at', path.join(__dirname, 'build'));
