// History contains only resolved turns, oldest first. Player 0 is human.
const historyTurns = [];
function actions(g) {
  return g.t === 1 ? legal(g,1) :
    ['N', ...(g.bl[1] ? ['B'] : []), ...(g.sm[1] ? ['S'] : [])];
}

function localChoice(g) {
  const options = actions(g);
  const similar = historyTurns.filter(([actor,n]) =>
    actor === g.t && n === g.n);
  const sample = similar.length ? similar : historyTurns.filter(([actor]) => actor === g.t);
  const count = fn => sample.reduce((total,row) => total + Number(fn(row)),0);
  if (g.t === 1) {
    const strongest = options.at(-1);
    const guards = g.bl[0] + g.sm[0];
    if (!guards || g.hp[0] === 1) return strongest;
    const defended = count(row => row[3] !== 'N');
    const bait = (defended + 1) / (sample.length + 2);
    return Math.random() < bait * (g.hp[1] <= 3 ? .4 : 1) ? 'QS' : strongest;
  }
  const threats = legal(g,0);
  if (threats.length === 1 && g.hp[1] > 1) return 'N';
  const heavy = count(row => row[2] !== 'QS' && threats.includes(row[2]));
  const risk = (heavy + 1) / (sample.length + 2);
  if (g.sm[1] && threats.length > 1 && risk > .6 && g.hp[1] > 1) return 'S';
  if (g.bl[1] && (g.hp[1] <= DMG[threats.at(-1)] || threats.includes('SP2') ||
      Math.random() < risk)) return 'B';
  return g.sm[1] && threats.length > 1 && (risk >= .5 || g.hp[1] <= 3) ? 'S' : 'N';
}

let useModel = false;
async function aiChoice() {
  const options = actions(G);
  if (options.length === 1) return options[0];
  if (useModel) {
    try {
      const response = await fetch('./api/move', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({state:G,history:historyTurns}),
        signal:AbortSignal.timeout(6500)
      });
      if (!response.ok) throw Error('AI unavailable');
      const {move} = await response.json();
      if (!options.includes(move)) throw Error('Invalid choice');
      return move;
    } catch {
      // Retry only on a new match, so a failed service cannot stall every turn.
      useModel = false;
      $('#n1').textContent = names[1] = 'Local AI';
    }
  }
  await sleep(450);
  return localChoice(G);
}
