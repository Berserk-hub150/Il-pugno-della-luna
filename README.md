# Il Pugno della Luna

[**Play in your browser**](https://il-pugno-della-luna.lucamagrini1234.chatgpt.site/)

In collaboration with [Fra Palozz](https://github.com/frapalozz).

A pixel-art fighting game with a moonlit story tournament, CPU battles, local versus, public matchmaking and private online duels. Six fighters are available from the start. Finish the story to unlock Selene for offline play. Menus are in Italian. The soundtrack and hit effects are synthesized in the browser, with no voice narration.

## Play

[Download index.html](https://raw.githubusercontent.com/Berserk-hub150/Il-pugno-della-luna/main/index.html) and open the saved file in a modern browser. If the link shows source code, save the page as `index.html`. The game needs no build or installation. Offline modes work without an internet connection.

## Online 1 vs 1

### Public matchmaking

Choose **Online 1 vs 1** and **Cerca avversario**. The first available player in the queue is matched automatically. Keep the tab visible. If no one else is searching, you can cancel or retry when the 150-second search expires. There are no bots in this queue.

The server forwards short batches of commands between players. It stores a rolling window of up to 48 inputs per side, including the equipped skin. Tickets are random, temporary and anonymous. Leaving a duel deletes the pairing. Inactive tickets expire after 25 seconds and are cleaned up on subsequent joins. High latency can slow the match.

### Private challenges

Use the same version on both devices. Keep the game visible while playing.

1. Both players choose **Online 1 vs 1**. Player 1 selects **Crea sfida** and sends the full invitation code privately.
2. Player 2 selects **Partecipa**, pastes the invitation and selects **Crea risposta**. Send the resulting reply code back to Player 1.
3. Player 1 pastes the reply and selects **Connetti**. Each player picks a fighter with the arrow keys and confirms with Enter. On touchscreens, tap the portrait twice.

Each device uses the solo controls. The six standard fighters are available to both players. Either player can pause. After a match, choose fighters again for a rematch. Esc from the selection screen with no fighter confirmed closes the duel.

Private mode uses a direct WebRTC data channel and Google's STUN service to discover network addresses. Share codes only with a trusted opponent, as the connection can expose your IP address. Codes expire after five minutes. This mode has no relay. Some firewalls or NAT configurations may prevent a connection. Try public matchmaking instead.

## Skin shop

Select **Negozio skin**. Use up/down to browse, left/right to preview each fighter and Enter twice to confirm a new purchase. Switch between owned skins for free. On mobile, tap a skin, then the purchase and confirmation buttons.

Start with 100 Lune. Earn 50 for a win or 20 for a loss in story, CPU or online play. A completed local duel earns 35 for the shared device. Demos and abandoned matches earn nothing. Sakura costs 100, Marea 150, Eclissi 200 and Solstizio 300. Each purchase covers the full roster and changes appearance only.

Lune have no cash value. The balance and unlocks live in local browser storage, separately for each browser and origin. Clearing site data resets them. There are no accounts or real payments.

## Keyboard controls

| Mode | Movement | Punch | Kick | Special | Super |
| --- | --- | --- | --- | --- | --- |
| Solo or online | Arrows or WASD | Z | X | C | V |
| Local · Player 1 | WASD | F | G | H | R |
| Local · Player 2 | Arrows | K | L | I | O |

In **Duello locale**, confirm fighters with F and K. The second player can also use numpad 1, 2, 3 and 0 for attacks. Gamepads are supported.

- Hold back to guard or down and back to block low attacks.
- Double-tap forward to dash. You can attack during the second half of a forward dash.
- Press forward and punch at close range to throw. Use up or forward with Special for alternate moves.
- Press Esc to pause. Choose **Lista mosse** for moves or **Effetto CRT** to toggle scanlines. Press Enter to confirm.

The first fighter to win two rounds wins the match. On timeout, the higher percentage of remaining health wins. A tie awards neither player a point.

## Backend and tests

The game is a single HTML file. The public queue additionally needs a server. The hosted version serves the HTML at the root and handles POST requests at `/api/duel`. A downloaded copy uses the hosted queue. Other web deployments should provide the same endpoint.

For a separate deployment, bundle [online/worker.ts](online/worker.ts) with a Vite-compatible Cloudflare Workers build supporting `?raw` imports. Bind a D1 database as `DB` and apply [online/schema.sql](online/schema.sql) once. The two buffer columns hold input windows. Keep the client and worker on matching protocol versions.

Run these checks with Node 24, without additional packages.

```sh
node tests/game.cjs
node tests/queue.mjs
```

The first suite covers combat, input timing, the shop and simulated private connections. The second runs the matchmaking handler against an in-memory SQLite database. To check a public match manually, open two visible game windows and choose **Cerca avversario** in both.
