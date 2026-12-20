// All moving illustrations are drawn in local coordinates around the centre.
export function paint(
  c,
  k,
  x,
  y,
  r,
  t,
  vx = 0,
  vy = 0,
  squish = 0,
  held = false,
  still = false,
) {
  c.save();
  c.translate(x, y);
  c.scale(r / 40, r / 40);
  c.rotate(still ? 0 : Math.max(-0.3, Math.min(0.3, vx / 2100)));
  c.scale(1 + squish, 1 - squish);
  const ink = "#482e26",
    butter = "#ffcf56",
    cream = "#fff4d8",
    coral = "#ee8149";
  c.strokeStyle = ink;
  c.lineWidth = 2.4;
  c.lineCap = "round";
  c.lineJoin = "round";
  function oval(x, y, w, h, color, a = 0, line = true) {
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    if (line) c.stroke();
  }
  function path(d, color) {
    let p = new Path2D(d);
    if (color) {
      c.fillStyle = color;
      c.fill(p);
    }
    c.stroke(p);
  }
  if (k >= 3) {
    c.rotate(still ? 0 : t * 0.65);
    oval(0, 0, 39, 39, [coral, "#87c4b6", "#9582ce"][k - 3]);
    if (k === 3) {
      path("M-36 -14Q0 -2 36 -14L38 8Q0 22 -38 8Z", cream);
      oval(0, 2, 8, 8, butter);
    }
    if (k === 4) {
      for (let i = 0; i < 5; i++) {
        c.rotate(Math.PI * 0.4);
        oval(0, -14, 7, 12, cream);
      }
      oval(0, 0, 9, 9, butter);
    }
    if (k === 5) {
      path(
        "M0 -28L7 -8L27 -7L11 6L16 26L0 14L-16 26L-11 6L-27 -7L-7 -8Z",
        butter,
      );
    }
    oval(-20, -21, 5, 10, "#fff9", 0.7, false);
    c.restore();
    return;
  }
  let flap = still ? 0 : Math.sin(t * 9) * 0.22;
  if (k === 0) {
    path("M-7 -33Q-20 -55 -1 -42Q13 -56 8 -33", butter);
  }
  if (k === 1) {
    for (let a of [-1, 1]) {
      oval(a * 14, -34, 10, 20, cream, a * 0.24 + flap * 0.3);
      oval(a * 14, -37, 5, 12, "#f5b39a", a * 0.24, false);
    }
  }
  if (k === 2) {
    path("M-33 -13Q-42 -53 -26 -40L-6 -29M33 -13Q42 -53 26 -40L6 -29", coral);
  }
  for (let a of [-1, 1]) oval(a * 15, 33, 9, 6, k ? cream : coral, a * 0.28);
  oval(0, 0, 38, 37, [butter, cream, coral][k]);
  oval(0, 19, 24, 14, "#fff5d8b8", 0, false);
  if (!k)
    for (let a of [-1, 1])
      oval(a * 34, 11, 7, 14, "#f9b03c", a * (held ? 1.3 : 0.46 + flap));
  if (k === 2)
    for (let a of [-1, 1]) oval(a * 13, 12, 16, 11, cream, a * -0.45, false);
  const sleepy = !held && !still && t > 9 && !vx && !vy;
  for (let a of [-1, 1]) {
    oval(a * 21, 6, 7, 4, "#e6635588", 0, false);
    const ex = a * 13 + Math.sign(vx) * 2;
    if (sleepy || (!still && t % 4.1 < 0.12))
      path("M" + (ex - 4) + " -5q4 4 8 0");
    else {
      oval(ex, -5, 3.6, held ? 7 : 5.4, ink, 0, false);
      oval(ex - 1, -7, 1.3, 1.6, "white", 0, false);
    }
  }
  if (!k) path("M-7 4Q0 -2 7 4Q0 13 -7 4Z", coral);
  else {
    oval(0, 3, 3, 2, ink);
    path("M-7 8Q-3 12 0 6Q3 12 7 8");
  }
  c.restore();
}
export function spark(c, x, y, r) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r * 0.68, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r * 0.68, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
}
