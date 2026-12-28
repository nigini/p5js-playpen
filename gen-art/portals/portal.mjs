// portals/portal.mjs — one portal: a rain streak of horizontal rectangles
// standing on the floor plane at depth z (z = 1 nearest, larger = farther).
//
// Geometry (the depth rule):
//   s     = 1 / z                        everything scales with 1/z
//   yBase = horizon + floor * s          the floor, at the portal's depth
//   top   = horizon + (sky - horizon)*s  the sky plane, at the same depth
//   h     = yBase - top                  the portal spans sky → floor
//   w     = WIDTH_F * W * s              wider near, narrower far
//   x     = W/2 + X * W/2                flat lateral scatter (no 1/z compression)
//
// stage = { W, H, horizon, floor, sky } — the shared camera; see sketch.mjs.
// floor = ground span from the horizon down to the nearest base (z = Z_NEAR).
// sky   = the reference plane all portals come from (their top edge).

const WIDTH_F  = 0.45;   // portal width at z=1, fraction of stage width
const LINES    = 5;      // rectangles per portal
const TAPER    = 0.62;   // each rect's height = previous * TAPER (top → bottom)
const INK_DARK = '#1A1A1A';
const INK_LIGHT = '#C9C0B0';

export class Portal {
  constructor(stage, X, z) {
    this.X = X;      // where it stands on the floor plane: lateral, -1..1
    this.z = z;      // where it stands on the floor plane: depth, 1..Z_FAR
    this.project(stage);
  }

  // World (X, z) → screen (x, yBase, w, h). Re-callable: a resize
  // re-projects every portal instead of re-sampling it.
  project(stage) {
    this.s     = 1 / this.z;
    this.x     = stage.W / 2 + this.X * stage.W / 2;
    this.yBase = stage.horizon + stage.floor * this.s;
    this.top   = stage.horizon + (stage.sky - stage.horizon) * this.s;
    this.h     = this.yBase - this.top;
    this.w     = stage.W * WIDTH_F * this.s;
  }

  // A vertical stack of same-width rectangles: the top one is tallest and
  // darkest, each one below is thinner (in y) and lighter, the bottom one
  // lands on the floor at yBase.
  draw(p5) {
    let sum = 0;
    const weights = [];
    for (let i = 0; i < LINES; i++) {
      const q = Math.pow(TAPER, i);
      weights.push(q);
      sum += q;
    }
    const dark  = p5.color(INK_DARK);
    const light = p5.color(INK_LIGHT);

    let y = this.top;                            // top of the stack (sky plane)
    for (let i = 0; i < LINES; i++) {
      const rh = this.h * weights[i] / sum;
      p5.fill(p5.lerpColor(dark, light, i / (LINES - 1)));
      p5.rect(this.x - this.w / 2, y, this.w, rh);
      y += rh;
    }
  }
}
