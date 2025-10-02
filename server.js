const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit

// Simple in-memory stores (placeholder)
const users = {}; // id -> {email, balance, uploads:[], monetize:true/false, badges:{bstm:0,bbtm:0}}
const adminLogs = [];

function logAdmin(action, detail){ adminLogs.push({time: new Date().toISOString(), action, detail}); }

app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '1.083.22' }));

// Auth placeholders
app.post('/api/signup', (req, res) => {
  const { email } = req.body;
  if(!email) return res.status(400).json({ error: 'email required' });
  const id = 'u_' + Math.random().toString(36).slice(2,9);
  users[id] = { id, email, balance:0, uploads:[], monetize:false, badges:{bstm:0,bbtm:0}, verified:false };
  return res.json({ message: 'signup successful (mock)', userId: id });
});
app.post('/api/login', (req, res) => {
  const { email } = req.body;
  // find first user with email
  const uid = Object.keys(users).find(k => users[k].email === email);
  if(!uid) return res.status(404).json({ error: 'user not found (mock)'});
  return res.json({ message: 'login successful (mock)', userId: uid });
});

// Balance and dashboard placeholders
app.get('/api/user/:id/balance', (req,res) => {
  const u = users[req.params.id];
  if(!u) return res.status(404).json({ error: 'user not found' });
  res.json({ balance: u.balance, uploads: u.uploads.length, monetize: u.monetize });
});

// Simple screenshot ban heuristic: if filename contains 'screenshot' or 'screen' or has exact common resolution in filename -> reject
function looksLikeScreenshot(filename, buffer){
  const fname = (filename || '').toLowerCase();
  if(fname.includes('screenshot') || fname.includes('screen') || fname.includes('ss')) return true;
  // simple binary check for 'Exif' marker 
  const s = buffer.toString('utf8', 0, 2000);
  if(s.includes('Exif') || s.includes('JFIF')){
    // likely a real photo (has EXIF/JFIF), accept
    return false;
  }
  // otherwise reject as potential screenshot
  return true;
}

// Upload route with screenshot ban + watermark placeholder (we store to /tmp as mock)
app.post('/api/upload', upload.single('image'), (req,res) => {
  const { originalname, buffer } = req.file || {};
  const { userId, price = 1, category = 'Uncategorized', title = '' } = req.body;
  if(!userId || !users[userId]) return res.status(400).json({ error: 'invalid userId' });
  const p = Number(price) || 1;
  if(p < 1 || p > 100) return res.status(400).json({ error: 'price must be between $1 and $100' });
  if(!req.file) return res.status(400).json({ error: 'no file uploaded' });

  if(looksLikeScreenshot(originalname, buffer)){
    return res.status(400).json({ error: 'Screenshots are not allowed. Please upload real photos only.' });
  }

  // mock saving file - write to tmp folder
  const id = 'img_' + Math.random().toString(36).slice(2,9);
  const savePath = path.join(__dirname, '..', 'storage');
  if(!fs.existsSync(savePath)) fs.mkdirSync(savePath);
  const filename = id + path.extname(originalname || '.jpg');
  fs.writeFileSync(path.join(savePath, filename), buffer);

  // watermark placeholder: create a tiny sidecar text file noting watermark applied
  fs.writeFileSync(path.join(savePath, filename + '.meta.txt'), `watermark: true\noriginal:${originalname}\ncategory:${category}\nprice:${p}`);

  users[userId].uploads.push({ id, filename, price: p, title, category, createdAt: new Date().toISOString(), sold:0 });
  return res.json({ message: 'upload accepted', id });
});

// Monetize toggle
app.post('/api/user/:id/monetize', (req,res) => {
  const u = users[req.params.id];
  if(!u) return res.status(404).json({ error: 'user not found' });
  u.monetize = !!req.body.enable;
  res.json({ message: 'monetize updated', monetize: u.monetize });
});

// Payout request (mock)
app.post('/api/user/:id/payout', (req,res) => {
  const u = users[req.params.id];
  if(!u) return res.status(404).json({ error: 'user not found' });
  const amount = Number(req.body.amount || 0);
  if(amount < 10) return res.status(400).json({ error: 'minimum withdrawal is $10' });
  if(amount > u.balance) return res.status(400).json({ error: 'insufficient balance' });
  // transfer to admin wallet (mock)
  u.balance -= amount;
  logAdmin('payout', { userId: u.id, amount });
  return res.json({ message: 'payout requested (mock)', amount });
});

// Simple search/filter endpoint
app.get('/api/search', (req,res) => {
  const q = (req.query.q || '').toLowerCase();
  const maxPrice = Number(req.query.maxPrice || 1000);
  const results = [];
  Object.values(users).forEach(u => {
    u.uploads.forEach(img => {
      if(img.price <= maxPrice && (q === '' || (img.title || '').toLowerCase().includes(q) || (img.category || '').toLowerCase().includes(q))){
        results.push(Object.assign({}, img, { seller: u.email }));
      }
    });
  });
  res.json({ results });
});

// Badge awarding (mock)
app.post('/api/admin/award-badge', (req,res) => {
  const { userId, type } = req.body;
  if(!users[userId]) return res.status(404).json({ error: 'user not found' });
  if(type === 'bstm') users[userId].badges.bstm += 1;
  if(type === 'bbtm') users[userId].badges.bbtm += 1;
  return res.json({ message: 'badge awarded', badges: users[userId].badges });
});

// Admin logs view
app.get('/api/admin/logs', (req,res) => {
  res.json({ logs: adminLogs });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`PhotoMarket backend v1.083.22 running on port ${PORT}`));
