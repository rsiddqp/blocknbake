// Optional local preview. GitHub Pages serves these files directly.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const files = ['/index.html','/ai.js','/vendor/peerjs.min.js','/vendor/qrcode.js','/turn-config.js'];
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
createServer(async(req,res)=>{
  const path=req.url.split('?')[0];
  const file=path==='/'?'/index.html':path;
  if(req.method!=='GET'||!files.includes(file))return res.writeHead(404).end();
  try{
    const body=await readFile(new URL('.'+file,import.meta.url));
    const type=file.endsWith('.js')?'text/javascript':'text/html';
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});
    res.end(body);
  }catch{res.writeHead(404).end()}
}).listen(port,host,()=>console.log(`Strike & Block at http://${host}:${port}`));
