const vm=require('node:vm');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const html=fs.readFileSync('index.html','utf8');
function client(me){
 const nodes={};
 const context=vm.createContext({
   window:{},location:{search:''},URLSearchParams,AbortSignal,
   matchMedia:()=>({matches:true}),
   document:{querySelector:k=>nodes[k]??={},querySelectorAll:()=>[],documentElement:{hasAttribute:()=>false}},
   setTimeout:(fn,t)=>setTimeout(fn,t===1300?me*20:0)
 });
 const run=code=>vm.runInContext(code,context);
 run(fs.readFileSync('ai.js','utf8'));
 run(html.split('<script>')[1].split('</script>')[0]);
 run(`mute=true;me=${me};mode='pvp';
 hud=banner=burst=()=>{};
 readyUp=play=lightResult=async()=>{};
 runLights=async()=>200+me;
 uiMove=async()=>legal(G,me).at(-1);
 uiBlock=async()=>'N';`);
 return {run,nodes,context};
}
async function until(fn){
 for(let i=0;i<500;i++){
   if(fn())return;
   await new Promise(r=>setTimeout(r,3));
 }
 assert.fail('Timed out');
}
test('three games on one simulated connection, alternating requesters',async()=>{
 const a=client(0),b=client(1);
 for(const [p,q] of [[a,b],[b,a]]){
   p.context.link={open:true,on:(k,f)=>{if(k==='data')p.receive=f},send:m=>{
     const packet=structuredClone(m);
     setTimeout(()=>q.receive(packet),1);
   }};
   p.run('wire(link)');
 }
 a.run('startMatch()');
 for(let i=1;i<=3;i++){
   const [first,second]=i===2?[b,a]:[a,b];
   await until(()=>first.run('finished && round==='+i));
   first.nodes['#rm'].onclick();
   await until(()=>second.run('finished && invited && round==='+i));
   assert.equal(second.nodes['#rm'].textContent,'Accept rematch');
   assert.equal(a.run('JSON.stringify(G)'),b.run('JSON.stringify(G)'));
   assert.equal(a.run('G.n'),5);
   b.receive({round:i-1,t:'start'});
   assert.equal(b.run('round'),i);
   if(i<3)second.nodes['#rm'].onclick();
 }
});
test('legal choices, history across games, invalid model response',async()=>{
 const {run,context}=client(0);
 assert.equal(run("G=newGame();G.st[0]=3;step(G,'SP2','B')"),'B');
 await run("mode='ai';startMatch()");
 const turns=run('G.n');
 await run('startMatch()');
 assert.equal(run('historyTurns.length'),turns+run('G.n'));
 context.fetch=async(url,req)=>{
   context.body=JSON.parse(req.body);
   return {ok:true,json:async()=>({move:'SP2'})};
 };
 const move=await run('G=newGame();useModel=true;aiChoice()');
 assert.ok(['B','N','S'].includes(move));
 assert.equal(run('useModel'),false);
 assert.equal(context.body.history.length,run('historyTurns.length'));
});
