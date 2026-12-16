// Player 1 is the AI. Only completed solo turns enter this rolling sample.
const historyTurns = [];
const defenses = (g,p) => ['N', ...(g.bl[p]?['B']:[]), ...(g.sm[p]?['S']:[])];

function observe(g,move,guard) {
  historyTurns.push({
    role:g.t, turn:g.n, streak:g.st[g.t], low:g.hp[1-g.t]<=3,
    action:g.t===0?move:guard
  });
  if(historyTurns.length>96) historyTurns.shift();
}

// Estimate the human's distribution, giving similar openings and recent games
// extra weight. Discard forced choices and actions no longer available.
function tendencies(g,choices) {
  const counts=choices.map(()=>0);
  let total=0;
  historyTurns.forEach((row,i)=>{
    const j=choices.indexOf(row.action);
    if(row.role!==g.t || j<0)return;
    const age=historyTurns.length-1-i;
    let weight=2**(-age/32);
    if(row.turn===g.n)weight*=5;
    if(row.streak!==g.st[g.t])weight*=.35;
    if(row.low!==(g.hp[1-g.t]<=3))weight*=.5;
    counts[j]+=weight;
    total+=weight;
  });
  return {counts,total};
}

function strength(g,p) {
  const hp=g.hp[p], st=g.st[p];
  return hp + 1.35*g.bl[p] + 1.65*g.sm[p] +
    .72*g.ps[p] + 1.25*g.sp1[p] + [0,.22,.85,2.1][Math.min(st,3)];
}

function distribution(weights) {
  const sum=weights.reduce((a,b)=>a+b,0);
  return weights.map(x=>sum?x/sum:1/weights.length);
}

// Rows are AI actions and columns are human actions. Both sides choose
// simultaneously. Regret matching approximates a mixed strategy for each.
function solve(matrix,iterations) {
  const rows=matrix.length, cols=matrix[0].length;
  const r=Array(rows).fill(0), c=Array(cols).fill(0);
  const human=c.slice(), gains=r.slice(), losses=c.slice();
  for(let k=0;k<iterations;k++){
    const p=distribution(r), q=distribution(c);
    gains.fill(0);
    losses.fill(0);
    let value=0;
    for(let j=0;j<cols;j++){
      human[j]+=q[j];
      for(let i=0;i<rows;i++){
        gains[i]+=matrix[i][j]*q[j];
        losses[j]+=matrix[i][j]*p[i];
      }
      value+=q[j]*losses[j];
    }
    for(let i=0;i<rows;i++)r[i]=Math.max(0,r[i]+gains[i]-value);
    for(let j=0;j<cols;j++)c[j]=Math.max(0,c[j]+value-losses[j]);
  }
  return distribution(human);
}

function evaluate(g,depth,root=false) {
  if(g.w!==null)return (g.w===1?1:-1)*(25+depth);
  if(!depth)return strength(g,1)-strength(g,0)+(g.t?1:-1);
  const mine=g.t?legal(g,1):defenses(g,1);
  const theirs=g.t?defenses(g,0):legal(g,0);
  const matrix=mine.map(a=>theirs.map(b=>{
    const next={...g,hp:g.hp.slice(),bl:g.bl.slice(),sm:g.sm.slice(),
      ps:g.ps.slice(),sp1:g.sp1.slice(),st:g.st.slice()};
    step(next,g.t?a:b,g.t?b:a);
    return evaluate(next,depth-1);
  }));
  const prior=solve(matrix,root?64:12);
  if(!root)return Math.max(...matrix.map(row=>row.reduce((s,x,j)=>s+x*prior[j],0)));

  // Retain a strategic prior even against very predictable players.
  const {counts,total}=tendencies(g,theirs);
  const trust=.75*total/(total+5);
  const forecast=prior.map((p,j)=>(1-trust)*p+trust*counts[j]/(total||1));
  const scores=matrix.map(row=>row.reduce((s,x,j)=>s+x*forecast[j],0));
  const best=Math.max(...scores);
  // Mix nearly equal options while excluding clearly inferior choices.
  const weights=scores.map(x=>best-x>.85?0:Math.exp((x-best)/.22));
  return {mine,probabilities:distribution(weights)};
}

function choose(g,random=Math.random) {
  const {mine,probabilities}=evaluate(g,3,true);
  let draw=random();
  for(let i=0;i<mine.length;i++){
    draw-=probabilities[i];
    if(draw<0)return mine[i];
  }
  return mine[probabilities.indexOf(Math.max(...probabilities))];
}

async function aiChoice(){
  const decision=choose(G);
  await sleep(350);
  return decision;
}
