# Strike & Block

Static game, no build step. Works on mobile browsers.

## Deploy to GitHub Pages
1. Create a new GitHub repo and upload everything in this folder (keep `index.html`, `vendor/` and `.nojekyll`).
2. Repo Settings, Pages, Source: Deploy from a branch, Branch: `main`, folder `/ (root)`, Save.
3. After about a minute the game is live at `https://<user>.github.io/<repo>/`.

## Play online
- One player taps Host online game and shares the 5 character code, the link, or the QR code.
- The other player taps Join and types the code, or scans the QR with their phone camera, which opens the link and joins automatically.
- Connection is peer to peer (WebRTC) via the free PeerJS signaling server. No game server to pay for.

## Notes
- Hosting needs HTTPS (GitHub Pages provides it).
- Some strict networks (corporate or certain mobile carriers) block direct peer connections. A TURN server would be needed for those.
- The host’s device runs the rules, so this is for friendly play, not competitive anti-cheat.
- Reaction times are measured on each player’s own device, so network lag doesn’t affect who strikes first.

## Rules
- 10 HP each. Quick strike 1, Power strike 3 (3 uses), Special 5 (1 use), Ultimate 7 (unlocked by 3 hits in a row).
- Each turn the defender secretly picks one: Block (4 per game), Smoke (1 per game) or Take it.
- Smoke steals a Power strike, Special or Ultimate aimed at you that turn: the attack does nothing and you gain that move. Against a Quick strike it fails and the Quick strike hits you.

## If online play won't connect
- The host must stay on the Host screen with the display awake. The game requests a screen wake lock where the browser allows it.
- Both players need the same deployed version (hard refresh after updating).
- The join screen shows whether it stalled reaching the matchmaking server or the host. PeerJS already includes its public TURN relays, but some public Wi-Fi and mobile carriers block them.
- To add your own relay, create a free Metered account and a TURN credential, then paste its credentials URL into `turn-config.js` (`window.METERED_URL`). Commit and push. The URL contains an API key that Metered documents as safe for front-end use; the worst case is someone using up your free monthly relay allowance.
