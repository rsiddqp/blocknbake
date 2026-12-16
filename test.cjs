const vm=require('node:vm');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const html=fs.readFileSync('index.html','utf8');
function client(me){
 const nodes={};
 const context=vm.createContext({
   window:{},location:{search:''},URLSearchParams,
   matchMedia:()=>({matches:true}),
   document:{querySelector:k=>nodes[k]??={},querySelectorAll:()=>[]},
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
   assert.equal(a.run("historyTurns.length"),0);
   b.receive({round:i-1,t:'start'});
   assert.equal(b.run('round'),i);
   if(i<3)second.nodes['#rm'].onclick();
 }
});
test('rematches retain observations, online games never train the AI',async()=>{
 const {run}=client(0);
 await run("mode='ai';startMatch()");
 const count=run('historyTurns.length');
 assert.ok(count>0);
 await run('startMatch()');
 assert.ok(run('historyTurns.length')>count);
});
test('legal actions, blockable Ultimate, forced win and forced defense',()=>{
 const {run}=client(0);
 assert.equal(run("G=newGame();G.st[0]=3;step(G,'SP2','B')"),'B');
 assert.equal(run("G=newGame();G.hp[1]=1;choose(G)"),'B');
 assert.equal(run("G=newGame();G.hp[0]=5;G.bl[0]=G.sm[0]=0;G.t=1;choose(G)"),'SP1');
 assert.equal(run("G=newGame();G.bl[1]=G.sm[1]=0;choose(G)"),'N');
 assert.equal(run("G=newGame();G.t=1;G.ps[1]=G.sp1[1]=0;choose(G)"),'QS');
});
test('repeated openings change the policy without mutating the board',()=>{
 const {run}=client(0);
 run("G=newGame();const original=JSON.stringify(G)");
 const policy=()=>run("evaluate(G,3,true).probabilities[0]");
 const baseline=policy();
 run("for(let i=0;i<10;i++)observe(G,'QS','N')");
 assert.ok(policy()>baseline);
 run("for(let i=0;i<100;i++)observe(G,'SP1','N')");
 assert.ok(policy()<baseline);
 assert.equal(run('historyTurns.length'),96);
 assert.ok(run('JSON.stringify(G)===original'));
});
