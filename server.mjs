import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const key = process.env.OPENAI_API_KEY;
const files = ['/index.html','/ai.js','/vendor/peerjs.min.js','/vendor/qrcode.js','/turn-config.js'];
const prompts = `Play Strike & Block as player 1. Choose one legal action to win.
State arrays index human 0, you 1. t is attacker. n is completed turns.
Alternating attacks, 10 hp. QS 1 unlimited, PS 3 (ps left), SP1 5 (sp1 left),
SP2 7 after 3 consecutive hits (st), resets streak. Defender secretly chooses
N take damage, B block (bl left), S smoke (sm left) which steals any non-QS
and fails against QS. Stops reset attacker's streak. History rows are
[attacker,turn before action,attack,defense], oldest first, turn 0 starts a game.
Infer repeated openings, timing, bluffs and responses across rematches.
Bait likely defenses with QS, protect against lethal hits, exploit depleted
resources and vary predictable play. You cannot see the current human decision.`;

const integer = n => Number.isInteger(n) && n>=0 && n<=100;
function parse({state:g,history}) {
  const state = {};
  for(const k of ['hp','ps','sp1','st','bl','sm']){
    if(!Array.isArray(g[k]) || g[k].length!==2 || !g[k].every(integer))throw Error();
    state[k]=g[k];
  }
  if(![0,1].includes(g.t)||!integer(g.n)||!Array.isArray(history)||history.length>96 ||
    !history.every(row=>Array.isArray(row)&&row.length===4&&[0,1].includes(row[0])&&
      integer(row[1])&&['QS','PS','SP1','SP2'].includes(row[2])&&['N','B','S'].includes(row[3])))throw Error();
  state.t=g.t;
  state.n=g.n;
  const choices=g.t ? ['QS',g.ps[1]&&'PS',g.sp1[1]&&'SP1',g.st[1]>=3&&'SP2']
                    : ['N',g.bl[1]&&'B',g.sm[1]&&'S'];
  return {state,history,legal:choices.filter(Boolean)};
}

let budget=60;
setInterval(()=>budget=60,60000).unref();
createServer(async(req,res)=>{
  function finish(status,body='',type='text/plain'){
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});
    res.end(body);
  }
  const path=req.url.split('?')[0] || '/';
  if(req.method==='GET'){
    const file=path==='/'?'/index.html':path;
    if(!files.includes(file))return finish(404);
    try{
      let body=await readFile(new URL('.'+file,import.meta.url),'utf8');
      if(file==='/index.html' && key)body=body.replace('<html lang="en">','<html lang="en" data-openai>');
      return finish(200,body,file.endsWith('.js')?'text/javascript':'text/html');
    }catch{return finish(404)}
  }
  if(!key || path!=='/api/move'||req.method!=='POST')return finish(404);
  if(req.headers['content-type']!=='application/json' ||
     (req.headers.origin && !['https://','http://'].some(p=>req.headers.origin===p+req.headers.host)))return finish(403);
  let input;
  try{
    let body='';
    for await(const chunk of req){
      body+=chunk;
      if(body.length>8192)return finish(413);
    }
    input=parse(JSON.parse(body));
  }catch{return finish(400)}
  if(budget<=0)return finish(429);
  budget--;
  try{
    const result=await fetch('https://api.openai.com/v1/responses',{
      method:'POST',signal:AbortSignal.timeout(5500),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model:'gpt-5.4-mini',store:false,instructions:prompts,
        input:JSON.stringify(input),max_output_tokens:64,
        text:{format:{type:'json_schema',name:'choice',strict:true,schema:{
          type:'object',additionalProperties:false,required:['move'],
          properties:{move:{type:'string',enum:input.legal}}
        }}}})
    });
    if(!result.ok)return finish(502);
    const data=await result.json();
    const {move}=JSON.parse(data.output.find(o=>o.type==='message').content[0].text);
    if(!input.legal.includes(move))return finish(502);
    finish(200,JSON.stringify({move}),'application/json');
  }catch{finish(502)}
}).listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1');
