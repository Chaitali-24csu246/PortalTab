import { paint, spark } from "./art.js";
const $ = (s) => document.getElementById(s),
  canvas = $("world"),
  c = canvas.getContext("2d");
const id = crypto.randomUUID(),
  born = Date.now(),
  now = () => performance.now(),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let w,
  h,
  r,
  dpr,
  channel,
  peer,
  seen = 0,
  edge,
  frame,
  timer,
  previous = 0,
  drag = null,
  bump = 0,
  scenery = 0,
  chosen = false,
  noticeTimer,
  audio,
  muted = true,
  trail = [],
  flash = 0,
  lastHit = 0;
let ball = {
    x: innerWidth / 2,
    y: innerHeight * 0.46,
    vx: 0,
    vy: 0,
    k: 0,
    hops: 0,
  },
  owner = id,
  rev = 0,
  key = "",
  waiting = null;
const mine = () => owner === id,
  solo = () => !peer && $("preview").checked,
  reduced = () => $("quiet").checked;
$("quiet").checked = matchMedia("(prefers-reduced-motion:reduce)").matches;
$("identity").textContent = "WINDOW " + id.slice(0, 4).toUpperCase();
function notice(text) {
  $("notice").textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 2500);
}
function sound(notes) {
  if (muted || !audio) return;
  notes.forEach((f, i) => {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime + i * 0.135;
    o.type = "sine";
    o.frequency.value = f;
    o.connect(g);
    g.connect(audio.destination);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.065, t + 0.022);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.86);
    o.start(t);
    o.stop(t + 0.9);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  });
}
$("sound").onclick = async () => {
  try {
    audio ??= new AudioContext();
    await audio.resume();
    muted = !muted;
    $("sound").setAttribute("aria-pressed", !muted);
    $("waves").setAttribute(
      "d",
      muted ? "M17 9l5 6m0-6-5 6" : "M17 8q4 4 0 8M20 5q6 7 0 14",
    );
    sound([392, 494, 587]);
  } catch {
    notice("Audio unavailable");
  }
};
function landscape(i) {
  const old = $("sky").style.backgroundImage || "url(scene0.png)";
  scenery = i;
  const bg = (n) => "url(scene" + n + ".png)";
  if (solo()) {
    $("sky").style.backgroundImage = bg(i);
    $("other").style.backgroundImage = bg((i + 1) % 3);
    $("other").style.clipPath = "inset(0 0 0 50%)";
    $("other").style.opacity = 1;
  } else {
    $("other").style.clipPath = "none";
    $("other").style.opacity = 0;
    $("sky").style.backgroundImage = bg(i);
    if (!reduced() && old !== $("sky").style.backgroundImage) {
      $("other").style.backgroundImage = old;
      $("other").animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 550,
        easing: "ease-out",
      });
    }
  }
  mark();
}
function mark() {
  document
    .querySelectorAll("[data-k]")
    .forEach((el) => el.setAttribute("aria-pressed", +el.dataset.k === ball.k));
  document
    .querySelectorAll("[data-place]")
    .forEach((el) =>
      el.setAttribute("aria-pressed", +el.dataset.place === scenery),
    );
}
["Pip", "Clover", "Fig", "Ribbon", "Daisy", "Wish"].forEach((name, k) => {
  let btn = document.createElement("button"),
    sample = document.createElement("canvas");
  sample.width = 120;
  sample.height = 120;
  sample.style.width = "58px";
  paint(sample.getContext("2d"), k, 60, 65, 43, 1);
  btn.append(sample, name);
  btn.dataset.k = k;
  btn.onclick = () => {
    ball.k = k;
    send("choose", { k });
    mark();
    sound([493, 659]);
  };
  $(k < 3 ? "friends" : "balls").append(btn);
});
["Oak valley", "Mill pond", "Lilac peaks"].forEach((name, i) => {
  let el = document.createElement("button"),
    img = new Image();
  img.src = "scene" + i + ".png";
  img.alt = "";
  el.dataset.place = i;
  el.append(img, name);
  el.onclick = () => {
    chosen = true;
    landscape(i);
  };
  $("places").append(el);
});
$("help").onclick = () => $("guide").showModal();
$("pick").onclick = () => {
  mark();
  $("book").showModal();
};
document
  .querySelectorAll(".done")
  .forEach((el) => (el.onclick = () => el.closest("dialog").close()));
$("preview").onchange = () => {
  landscape(scenery);
  hud();
};
$("open").onclick = () => {
  const win = window.open(
    location.href,
    "_blank",
    "popup,width=" +
      Math.round(screen.availWidth * 0.48) +
      ",height=" +
      Math.round(screen.availHeight * 0.85) +
      ",left=" +
      Math.round(screen.availWidth * 0.51) +
      ",top=30",
  );
  if (!win) notice("Allow pop-ups or open this URL in another window.");
};
function bounds() {
  return {
    x: screenX,
    y: screenY + Math.max(0, outerHeight - innerHeight),
    w: innerWidth,
    h: innerHeight,
  };
}
// Compare frame edges for adjacency, viewport coordinates for alignment.
function sharedEdge(a, b) {
  if (!b) return null;
  const options = [];
  for (const axis of ["x", "y"]) {
    const horizontal = axis === "x",
      cross = horizontal ? "y" : "x",
      size = horizontal ? "w" : "h",
      span = horizontal ? "h" : "w";
    const sign = b[axis] > a[axis] ? 1 : -1;
    const gap =
      sign > 0 ? b[axis] - a[axis] - a[size] : a[axis] - b[axis] - b[size];
    const lo = Math.max(0, b[cross] - a[cross]),
      hi = Math.min(a[span], b[cross] + b[span] - a[cross]);
    if (
      Math.abs(gap) <=
        (horizontal ? 52 : Math.max(48, b.chrome, a.chrome) + 36) &&
      hi - lo > 2 * Math.max(r, b.r)
    ) {
      options.push({
        axis,
        sign,
        lo,
        hi,
        gap,
        cross,
        limit: a[size],
        margin: Math.max(r, b.r),
      });
    }
  }
  return options.sort((a, b) => Math.abs(a.gap) - Math.abs(b.gap))[0] || null;
}
function hud() {
  let label = solo()
    ? "Preview · " + ball.hops
    : !peer
      ? "Solo flight"
      : !edge
        ? "Tile windows together"
        : "Linked · " + ball.hops + (ball.hops === 1 ? " hop" : " hops");
  if ($("status").textContent !== label) $("status").textContent = label;
  $("status").classList.toggle("on", !!edge);
  $("open").hidden = !!peer;
  $("preview").disabled = !!peer;
  const cue =
    mine() && !ball.vx && !ball.vy && !drag
      ? "Drag & flick to fly"
      : !mine() && !edge
        ? "Reset to bring me here"
        : "";
  if ($("cue").textContent !== cue) $("cue").textContent = cue;
  $("cue").style.top = Math.min(h - 105, ball.y + r + 20) + "px";
}
function send(type, data = {}) {
  channel?.postMessage({ type, id, born, ...data });
}
function beat(type = "beat") {
  if (peer && now() - seen > 1500) disconnect();
  let box = { ...bounds(), chrome: Math.max(0, outerHeight - innerHeight), r };
  edge = sharedEdge(box, peer?.box);
  send(type, { box, owner, rev, key, k: ball.k, hops: ball.hops });
  // A missing acknowledgement retries the same transfer, never another simulation.
  if (waiting && peer && now() - waiting.time > 320) {
    send("pass", waiting.packet);
    waiting.time = now();
  }
  hud();
}
function disconnect() {
  fringe = null;
  peer = null;
  edge = null;
  waiting = null;
  if (!mine()) spawn();
  else {
    ball.x = clamp(ball.x, r, w - r);
    ball.y = clamp(ball.y, r, h - r);
  }
  landscape(scenery);
  hud();
}
function spawn() {
  rev++;
  key = crypto.randomUUID();
  owner = id;
  drag = null;
  waiting = null;
  trail = [];
  ball = { x: w / 2, y: h * 0.46, vx: 0, vy: 0, k: ball.k, hops: 0 };
  bump = 0.15;
  send("reset", { rev, key, k: ball.k });
  hud();
}
$("reset").onclick = () => {
  spawn();
  sound([330, 392]);
};
let fringe = null;
function receive({ data: m }) {
  if (m.id === id || (peer && peer.id !== m.id)) return;
  if (m.type === "hello" || m.type === "beat") {
    if (!m.box) return;
    const fresh = !peer;
    peer = { id: m.id, box: m.box };
    seen = now();
    if (fresh || (m.owner === m.id && mine() && !waiting && m.rev >= rev)) {
      // On first contact the older window supplies the one shared traveller.
      if (
        fresh
          ? m.born < born || (m.born === born && m.id < id)
          : m.rev > rev || (m.rev === rev && m.key > key)
      ) {
        owner = m.owner;
        rev = m.rev;
        key = m.key;
        ball.k = m.k;
        ball.hops = m.hops;
        drag = null;
        trail = [];
        if (!chosen) scenery = 1;
      }
      landscape(scenery);
    }
    edge = sharedEdge(
      { ...bounds(), chrome: Math.max(0, outerHeight - innerHeight) },
      m.box,
    );
    if (fresh || m.type === "hello") beat();
    hud();
    return;
  }
  if (!peer) return;
  if (m.type === "fringe") {
    if (!mine() && m.rev === rev) fringe = { ...m, time: now() };
    return;
  }
  if (m.type === "bye") {
    disconnect();
    return;
  }
  if (m.type === "choose") {
    ball.k = m.k;
    mark();
    return;
  }
  if (m.type === "ack" && waiting?.packet.key === m.key) {
    waiting = null;
    return;
  }
  if (m.type === "pass" && m.to === id) send("ack", { key: m.key });
  if (
    !["reset", "pass"].includes(m.type) ||
    m.rev < rev ||
    (m.rev === rev && m.key <= key)
  )
    return;
  if (m.type === "pass" && m.to !== id) return;
  rev = m.rev;
  key = m.key;
  waiting = null;
  drag = null;
  trail = [];
  if (m.type === "reset") {
    owner = m.id;
    ball.k = m.k;
    ball.hops = 0;
    hud();
    return;
  }
  owner = id;
  const a = bounds(),
    horizontal = m.axis === "x";
  const along = m.sign > 0 ? 0 : horizontal ? w : h;
  const across = horizontal ? m.screenY - a.y : m.screenX - a.x;
  ball = {
    x: horizontal ? along : clamp(across, r, w - r),
    y: horizontal ? clamp(across, r, h - r) : along,
    vx: m.vx,
    vy: m.vy,
    k: m.k,
    hops: m.hops,
  };
  previous = now();
  flash = 1;
  advance(Math.min(0.035, m.rest + Math.max(0, Date.now() - m.sent) / 1000));
  hud();
  sound([523, 659, 784]);
}
function handoff(rest) {
  const a = bounds();
  rev++;
  key = crypto.randomUUID();
  ball.hops++;
  const packet = {
    to: peer.id,
    axis: edge.axis,
    sign: edge.sign,
    screenX: a.x + ball.x,
    screenY: a.y + ball.y,
    vx: ball.vx,
    vy: ball.vy,
    k: ball.k,
    hops: ball.hops,
    rest,
    sent: Date.now(),
    rev,
    key,
  };
  owner = peer.id;
  waiting = { packet, time: now() };
  trail = [];
  flash = 1;
  send("pass", packet);
  sound([392, 523]);
  hud();
}
function advance(dt) {
  if (!mine() || drag) return;
  // Short substeps bound travel between tests, including on slow frames.
  while (dt > 0) {
    const slice = Math.min(dt, 1 / 240);
    dt -= slice;
    const old = ball.x;
    ball.x += ball.vx * slice;
    ball.y += ball.vy * slice;
    if (solo() && old < w / 2 !== ball.x < w / 2) {
      ball.hops++;
      flash = 1;
      hud();
      sound([523, 659]);
    }
    for (const axis of ["x", "y"]) {
      const velocity = "v" + axis,
        limit = axis === "x" ? w : h,
        sign = Math.sign(ball[velocity]);
      if (!sign) continue;
      const overshoot = sign > 0 ? ball[axis] - (limit - r) : r - ball[axis];
      if (overshoot < 0) continue;
      if (
        edge &&
        edge.axis === axis &&
        edge.sign === sign &&
        ball[edge.cross] >= edge.lo + edge.margin &&
        ball[edge.cross] <= edge.hi - edge.margin
      ) {
        // A portal accepts the centre; a wall stops the rim.
        if (overshoot < r) continue;
        const extra = (overshoot - r) / Math.abs(ball[velocity]);
        ball.x -= extra * ball.vx;
        ball.y -= extra * ball.vy;
        handoff(dt + extra);
        return;
      }
      ball[axis] -= sign * 2 * overshoot;
      ball[velocity] *= -1;
      bump = 0.17;
      if (now() - lastHit > 180) {
        lastHit = now();
        sound([axis === "x" ? 330 : 294]);
      }
    }
  }
}
function resize() {
  w = innerWidth;
  h = innerHeight;
  r = Math.min(47, Math.max(23, Math.min(w, h) * 0.076), w / 4, h / 4);
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!ball.vx && !ball.vy) {
    ball.x = w / 2;
    ball.y = h * 0.46;
  }
  ball.x = clamp(ball.x, r, w - r);
  ball.y = clamp(ball.y, r, h - r);
  drag = null;
  trail = [];
  beat();
}
function aim(e) {
  const x = e.clientX - ball.x,
    y = e.clientY - ball.y,
    len = Math.hypot(x, y),
    speed = Math.min(1250, len * 4);
  return { vx: (x / (len || 1)) * speed, vy: (y / (len || 1)) * speed };
}
canvas.onpointerdown = (e) => {
  if (!mine() || drag || e.button !== 0) return;
  if (Math.hypot(e.clientX - ball.x, e.clientY - ball.y) > r + 20) {
    notice("Grab the traveller, then flick towards the portal.");
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, vx: 0, vy: 0 };
  trail = [];
  hud();
};
canvas.onpointermove = (e) => {
  if (drag?.id === e.pointerId) Object.assign(drag, aim(e));
};
canvas.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  const launch = aim(e);
  drag = null;
  if (Math.hypot(launch.vx, launch.vy) > 35) {
    Object.assign(ball, launch);
    sound([392, 494]);
    bump = 0.14;
  }
  hud();
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) {
    drag = null;
    hud();
  }
};
function portal(t) {
  if (!edge && !solo()) return;
  const { axis, sign, lo, hi, limit } = edge || {
    axis: "x",
    sign: 1,
    lo: 0,
    hi: h,
    limit: w / 2,
  };
  c.save();
  if (axis === "y") c.transform(0, 1, 1, 0, 0, 0);
  c.translate(sign > 0 ? limit : 0, lo);
  c.scale(-sign, 1);
  const length = hi - lo,
    depth = 48 + flash * 40;
  const glow = c.createLinearGradient(0, 0, depth, 0);
  glow.addColorStop(0, "#fffedb");
  glow.addColorStop(0.26, "#50ffecbd");
  glow.addColorStop(1, "#66ebcb00");
  c.fillStyle = glow;
  c.fillRect(0, 0, depth, length);
  if (solo()) {
    c.save();
    c.scale(-1, 1);
    c.fillRect(0, 0, depth, length);
    c.restore();
  }
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    for (let y = 0; y <= length; y += 4)
      c.lineTo(9 + j * 4 + 6 * Math.sin(y / 37 + t * 2 + j * 2), y);
    c.lineWidth = 2;
    c.strokeStyle = ["#fffddb", "#337e86", "#fff"][j];
    c.stroke();
  }
  c.fillStyle = "#fffce0";
  c.shadowColor = "#027a70";
  c.shadowBlur = 5;
  for (let j = 0; j < 19; j++)
    spark(
      c,
      14 + 24 * (1 + Math.sin(j * 34 + t)),
      (j * 73 + t * 27) % length,
      5 + 3 * Math.cos(j + t * 3),
    );
  c.restore();
}
function draw(time) {
  const dt = Math.min(0.05, Math.max(0, (time - previous) / 1000));
  previous = time;
  if (peer && now() - seen > 1500) disconnect();
  advance(dt);
  bump *= Math.exp(-dt * 13);
  flash *= Math.exp(-dt * 5);
  const still = reduced(),
    t = still ? 1 : time / 1000;
  c.clearRect(0, 0, w, h);
  if (!still) {
    c.fillStyle = "#fffadaaa";
    for (let j = 0; j < 27; j++)
      spark(
        c,
        (j * 163 + t * 6) % w,
        (j * 97 + 20 * Math.sin(t + j) + h) % h,
        Math.max(0, 3 * Math.sin(t + j * 3)),
      );
  }
  portal(t);
  // Draw only the clipped sliver across the seam. It never runs physics.
  if (edge) {
    const { axis, sign, limit, cross, lo, hi, margin } = edge;
    if (mine()) {
      const distance = sign > 0 ? limit - ball[axis] : ball[axis];
      if (
        distance < r * 1.35 &&
        ball[cross] >= lo + margin &&
        ball[cross] <= hi - margin
      )
        send("fringe", {
          rev,
          distance,
          across: bounds()[cross] + ball[cross],
          k: ball.k,
          vx: ball.vx,
          vy: ball.vy,
          r,
          t,
          axis,
        });
    } else if (
      fringe &&
      fringe.rev === rev &&
      fringe.axis === axis &&
      now() - fringe.time < 55
    ) {
      const along = sign > 0 ? limit + fringe.distance : -fringe.distance;
      const across = fringe.across - bounds()[cross];
      paint(
        c,
        fringe.k,
        axis === "x" ? along : across,
        axis === "x" ? across : along,
        fringe.r,
        fringe.t,
        fringe.vx,
        fringe.vy,
        0,
        false,
        still,
      );
    }
  }
  if (mine()) {
    const { x, y, k, vx, vy } = ball;
    if (!still && !drag && (vx || vy)) {
      trail.push({ x, y });
      if (trail.length > 12) trail.shift();
      trail.forEach((p, i) => {
        c.fillStyle = i % 2 ? "#fffbd5cf" : "#ffb65ecf";
        spark(c, p.x, p.y + Math.sin(i) * 7, i * 0.85);
      });
    }
    if (drag) {
      const speed = Math.hypot(drag.vx, drag.vy) || 1;
      for (let n = 1; n <= 12; n++) {
        c.beginPath();
        c.arc(
          x + drag.vx * (r / speed + n * 0.024),
          y + drag.vy * (r / speed + n * 0.024),
          2 + n * 0.22,
          0,
          7,
        );
        c.fillStyle = "#fff8cb";
        c.fill();
        c.lineWidth = 1.6;
        c.strokeStyle = "#65412d";
        c.stroke();
      }
    }
    c.save();
    c.translate(x, y + r + 9);
    c.scale(1, 0.17);
    c.beginPath();
    c.arc(0, 0, r * 0.76, 0, 7);
    c.fillStyle = "#52371830";
    c.fill();
    c.restore();
    paint(
      c,
      k,
      x,
      y + (!vx && !vy && !drag ? Math.sin(t * 2) * 3 : 0),
      r,
      t,
      vx,
      vy,
      still ? 0 : drag?.id !== undefined ? 0.09 : bump,
      !!drag,
      still,
    );
  }
  if ($("debug").checked)
    $("details").textContent =
      "Owner " +
      owner.slice(0, 4) +
      " · v" +
      rev +
      "\nVelocity " +
      Math.round(ball.vx) +
      ", " +
      Math.round(ball.vy) +
      " px/s\nPeer " +
      (peer
        ? peer.id.slice(0, 4) + " · " + Math.round(now() - seen) + " ms"
        : "none") +
      "\nEdge " +
      (edge ? edge.axis + " gap " + edge.gap : "solid");
  frame = requestAnimationFrame(draw);
}
$("debug").onchange = () => ($("details").hidden = !$("debug").checked);
function start() {
  if (channel) return;
  channel = new BroadcastChannel("portaltab-sync");
  channel.onmessage = receive;
  resize();
  beat("hello");
  timer = setInterval(() => beat(), 250);
  previous = now();
  frame = requestAnimationFrame(draw);
}
function stop() {
  if (!channel) return;
  send("bye");
  channel.close();
  channel = null;
  cancelAnimationFrame(frame);
  clearInterval(timer);
  clearTimeout(noticeTimer);
  peer = edge = drag = waiting = null;
  if (audio) {
    audio.close();
    audio = null;
    muted = true;
  }
}
addEventListener("resize", resize);
addEventListener("pagehide", stop);
addEventListener("beforeunload", stop);
addEventListener("pageshow", () => {
  if (!channel) {
    spawn();
    start();
  }
});
document.addEventListener("visibilitychange", () => {
  previous = now();
  if (channel) beat();
});
start();
