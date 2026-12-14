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
