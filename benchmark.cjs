// Deterministic simulation with alternating first strikes.
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const rules=html.slice(html.indexOf('const DMG='),html.indexOf('let AC,'))+
 html.slice(html.indexOf('const newGame='),html.indexOf('/* state */'));
const simulate=new Function(rules+fs.readFileSync('ai.js','utf8')+`
return function(style,games){
 historyTurns.length=0;
 let seed=177,wins=0,decisions=0,ms=0;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<games;i++){
   const g=newGame();
   g.t=i%2;
   while(g.w===null){
     const options=g.t?defenses(g,0):legal(g,0);
     const start=performance.now();
     const ai=choose(g,random);
     ms+=performance.now()-start;
     decisions++;
     if(!(g.t?legal(g,1):defenses(g,1)).includes(ai))throw Error('Illegal move');
     let human=options[Math.floor(random()*options.length)];
     if(style==='aggressive')human=options.at(-1);
     if(style==='bait')human=g.t?options.at(-1):g.bl[1]+g.sm[1]>0?'QS':options.at(-1);
     if(style==='conserve')human=g.t?(g.st[1]||g.hp[0]<=5?options.at(-1):'N'):options.at(-1);
     const attack=g.t?ai:human, defense=g.t?human:ai;
     if(options.length>1)observe(g,attack,defense);
     step(g,attack,defense);
   }
   wins+=g.w;
 }
 return {style,wins,games,msPerDecision:(ms/decisions).toFixed(2)};
}`)();
for(const style of ['random','aggressive','bait','conserve'])console.log(simulate(style,100));
