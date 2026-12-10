const express = require('express');
const multer = require('multer');
const fetch = require('node-fetch');
const FormData = require('form-data');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.static('public'));
const upload = multer({ storage: multer.memoryStorage() });

// Token Github এ নাই, Render এর Env থেকে আসবে
const BOT_TOKEN = process.env.BOT_TOKEN;
const CHANNEL_ID = process.env.CHANNEL_ID;

let filesDB = [];

app.get('/', (req,res)=> res.send('Bot 24/7 ON ✅'));

app.post('/upload', upload.single('file'), async (req, res) => {
  try{
    const form = new FormData();
    form.append('chat_id', CHANNEL_ID);
    form.append('document', req.file.buffer, req.file.originalname);
    form.append('caption', req.body.title || req.file.originalname);
    let r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendDocument`, { method: 'POST', body: form });
    let data = await r.json();
    if(!data.ok) return res.json({ ok:false, error: data.description });
    let newFile = { id: data.result.message_id, name: req.body.title || req.file.originalname, size: (req.file.size/1024/1024).toFixed(2)+" MB", date: new Date().toLocaleString('bn-BD'), file_id: data.result.document.file_id };
    filesDB.unshift(newFile);
    res.json({ ok:true, file: newFile });
  } catch(e){ res.json({ ok:false, error: e.message }); }
});

app.get('/files', (req,res)=>{ res.json({ files: filesDB }); });

app.get('/download/:id', async (req,res)=>{
  let f = filesDB.find(x=>x.id==req.params.id);
  if(!f) return res.send("File পাওয়া যায়নি");
  let r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getFile?file_id=${f.file_id}`);
  let d = await r.json();
  res.redirect(`https://api.telegram.org/file/bot${BOT_TOKEN}/${d.result.file_path}`);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log("Running on "+PORT));
