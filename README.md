# Il Pugno della Luna

In collaboration with [Fra Palozz](https://github.com/frapalozz).

A pixel-art fighting game with a moonlit story tournament, CPU battles, local versus and private online duels. Six fighters are available from the start. Finish the story to unlock Selene for offline play. Menus are in Italian. The soundtrack and hit effects are synthesized in the browser, with no voice narration.

## Play

[Download index.html](https://raw.githubusercontent.com/Berserk-hub150/Il-pugno-della-luna/main/index.html) and open the saved file in a modern browser. If the link shows source code, save the page as `index.html`. The game needs no build or installation. Offline modes work without an internet connection.

## Online 1 vs 1

Use the same version on both devices. Keep the game visible while playing.

1. Both players choose **Online 1 vs 1**. Player 1 selects **Crea sfida** and sends the full invitation code privately.
2. Player 2 selects **Partecipa**, pastes the invitation and selects **Crea risposta**. Send the resulting reply code back to Player 1.
3. Player 1 pastes the reply and selects **Connetti**. Each player picks a fighter with the arrow keys and confirms with Enter. On touchscreens, tap the portrait twice.

Each device uses the solo controls. The six standard fighters are available to both players. Either player can pause. After a match, choose fighters again for a rematch. Esc from the selection screen with no fighter confirmed closes the duel.

The game uses a direct WebRTC data channel and Google's STUN service to discover network addresses. Share codes only with a trusted opponent, as the connection can expose your IP address. Codes expire after five minutes. There is no relay server. Some firewalls or NAT configurations may prevent a connection. Try another network or play locally. High latency can slow the match while the game waits for both players' inputs.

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

## Tests

Run `node tests/game.cjs` with Node.js 20 or newer. No packages are required. The tests exercise controls, combat, scoring and two game instances with simulated delayed data channels. For an end-to-end WebRTC check, follow the invitation steps on two devices and verify movement, pause, rematch and disconnect on both screens.
