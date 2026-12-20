# Cloudhop · PortalTab
DEPLOYED: https://chaitali-24csu246.github.io/PortalTab/

A two-window physics sandbox for Script Wars 2026, Task 03. Flick Pip, Clover, Fig or a painted ball from one illustrated landscape into another.

![Cloudhop in Oak valley](solo.png)

## Run the two-window demo

1. Serve the extracted folder on localhost (for example, run `python3 -m http.server 8000` in this directory and open http://localhost:8000) or use the published HTTPS site. The repository uses JavaScript modules, so use a server.
2. Click **Open second window**. If pop-ups are blocked, open the identical URL in another window of the same browser profile. Use two visible windows, equal zoom and preferably one monitor. Use only two copies.
3. Tile the windows left and right. On a Mac, place both on the same desktop. If you see **Tile windows together**, bring the edges closer. A glowing teal band marks shared space. The two sides outside the overlap remain walls.
4. Grab the traveller and drag towards the glow. The dots show direction. Longer drags give higher speed. Release and watch the hop counter. Try moving one window down a little. Then try stacking the windows for vertical handoff.
5. Close the receiving window. The glow should disappear and the remaining wall should bounce the traveller. **Reset** brings a stationary traveller to the current window and clears the count.

### Before and after a crossing

These captures show successive moments in two windows. Only one window owns the simulation.

| Aim in Oak valley | Arrive at Mill pond |
| --- | --- |
| ![Dotted launch path](aim.png) | ![Fig in the second window after one hop](arrival.png) |

### Controls

**Storybook** selects a shared traveller and a local landscape. The sound button turns on soft synthesized notes for this window. Sound starts muted. **?** opens instructions, reduced effects, live diagnostics and a solo preview that splits one canvas into two scenes. That preview is for phones and demonstrations. It does not test BroadcastChannel. The canvas resizes on rotation.

<img src="picker.png" width="480" alt="Traveller and background choices"> <img src="phone.png" width="185" alt="Single-window mobile preview">

## Implementation

The runtime uses HTML, CSS and JavaScript with browser APIs only. No packages, external fonts, graph libraries or physics engine. The three local PNG paintings are original AI-generated scenery. art.js draws the characters, balls and sparkles with Canvas paths. app.js runs the physics, synthesizes notes through Web Audio, and manages two peers. The drawing buffer scales with device pixel ratio up to 2, while positions and speeds use CSS pixels.

### Question 1 — What crosses the channel and how does the height line up?

This is the first pass recorded in the offset-window browser test. In app.js, handoff() builds the packet and send() adds type, id and born. Times are milliseconds except rest, which is in seconds. k identifies the traveller (2 is Fig).

```json
{"type":"pass","id":"d64516f7-37d4-4dff-b548-929b13b28f66","born":1797746793854,"to":"19170a6e-4d70-43e6-aacd-3fed39caddac","axis":"x","sign":1,"screenX":720,"screenY":465.12727272727574,"vx":792,"vy":98.39999999999986,"k":2,"hops":1,"rest":0.012154545454543458,"sent":1797746802341,"rev":1,"key":"b0000cc2-e52b-47ca-a1a2-fbc8fe3233e8"}
```

bounds() estimates the content origin as screenX and screenY + Math.max(0, outerHeight - innerHeight). The sender adds its origin to ball.x and ball.y. Inside receive(), a is the receiving viewport and the adjustment is:

```js
const across = horizontal ? m.screenY - a.y : m.screenX - a.x;
```

The first viewport starts at y = 80 and the second at y = 140. The outgoing local y of 385.127 becomes 465.127 on the desktop, then 325.127 in the receiver. Both represent the same screen height. The receiving centre starts at x = 0 for rightward travel. vx and vy are copied, preserving direction and speed. advance() then consumes the remaining frame time and a small bounded delivery delay. Vertical transfers swap the roles of x and y.

### Question 2 — What happens on the crossing frame?

1. draw() uses requestAnimationFrame timestamps. Delta time is capped at 50 ms to avoid giant jumps after a suspended tab. advance() splits the frame into slices no longer than 1/240 second.
2. A wall reflects the rim. At a connected edge, the centre continues towards the seam if the ball fits within the overlap. A fringe message paints just the portion visible across the edge. It never creates a second physics body.
3. When overshoot reaches the radius, advance() subtracts the excess travel from both coordinates to recover the crossing instant. It calls handoff(dt + extra) and returns immediately.
4. handoff() increments rev and hops, creates a unique key using crypto.randomUUID(), and assigns owner = peer.id **before** posting. The old window fails the mine() check, so no subsequent frame can transfer the same body again.
5. receive() checks the recipient and acknowledges the packet. A repeated key at the same revision or an older revision cannot create another ball. If the acknowledgement is late, beat() can retransmit the same packet with the same key. Only a new accepted revision changes ownership. Reset also advances the revision.

### Discovery and cleanup

The portaltab-sync channel exchanges hello and beat messages. The older window supplies the initial traveller. beat() sends geometry every 250 ms and resize() updates it immediately. sharedEdge() tolerates small tiling gaps. A bye message disconnects immediately. If the peer disappears silently, the next frame or heartbeat after 1,500 ms restores solo flight. stop() closes the channel and audio context, cancels the frame and clears timers on beforeunload or pagehide. pageshow restarts a restored page.

### Test notes and limitations

Chromium testing used real BroadcastChannel messages between pages and simulated desktop coordinates with 80 px of chrome. Tests covered opposite horizontal passes, a 60 px vertical offset, stacked windows, reset, muted peer messages, sound activation, the picker, portrait and landscape layouts. The remaining page showed Solo flight after 1.8 seconds of silence. No console or page errors were observed in that run. Native Mac window borders, Safari, mixed display scaling and physical phones still need a manual check. Browser chrome estimates are approximate. Background tab throttling can delay heartbeat processing, so keep both windows visible.

Browser references: [BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API), [screenY](https://developer.mozilla.org/en-US/docs/Web/API/Window/screenY), [Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API).

## Publishing

Put the extracted files in the root of a public GitHub repository. In Settings → Pages, deploy from main and / (root). Leave the custom domain blank. Open the published URL twice and repeat the demo before submitting both URLs.

## Challenge checklist

- [x] Discover a second same-origin window automatically and display window ID and status.
- [x] Animate a bouncing traveller using requestAnimationFrame and delta time.
- [x] Support click-and-flick or touch launching with variable direction and speed.
- [x] Convert viewport and desktop coordinates with a browser chrome estimate.
- [x] Transfer horizontally with preserved velocity and vertical alignment.
- [x] Highlight the active portal edge.
- [x] Restore the wall within two seconds of peer loss in the visible-window test.
- [x] Provide a Reset / Spawn control.
- [x] Support optional vertical handoff with two windows.
- [x] Check for console errors and implement beforeunload cleanup.
- [ ] Finish publication. Setup, screenshots and both answers are included. Deploy the live site and verify the public URL.
