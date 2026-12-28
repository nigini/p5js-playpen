// portals/sketch.mjs — step 5: stage anchors + painter's order.
// One portal is sampled per frame, pushed onto the list, and the whole
// list is redrawn each frame (state → render). The piece finishes when
// the portals' widths add up to COVERAGE of the canvas width.
import { prng } from '../lib/rng.mjs';
import { Portal } from './portal.mjs';

const SEED = 1;
const HORIZON_F = 0.35;   // y where the floor vanishes (z → ∞), fraction of height
const NEAR_F    = 1.0;    // y of the nearest portal's base (z = Z_NEAR), fraction of height
const SKY_F     = 0.1;    // y of the sky plane at z = Z_NEAR, fraction of height
const SKY_RULE  = '#D9CEBB';  // reference lines of the sky plane
const Z_NEAR = 1.0;       // z of the nearest floor point
const Z_FAR  = 40.0;      // z of the farthest
const DEPTH_POWER = 0;    // density ∝ z^p: 1 = area-uniform, 0 = uniform in z, <0 = near-biased
const COVERAGE = 0.5;     // stop when sum(portal widths) = 50% of width
const PAPER  = '#F7F2EA';

// the shared camera/floor — rebuilt whenever the canvas is resized
const makeStage = (W, H) => {
  const horizon = H * HORIZON_F;   // vanishing point
  const near    = H * NEAR_F;      // base of the nearest portal (floor at z = 1)
  const sky     = H * SKY_F;       // sky plane at z = 1 (a portal's top)
  return { W, H, horizon, sky, floor: near - horizon };
};

const sketch = (p5) => {
  let lateral, depth;     // streams: one per decision channel
  let stage;              // the shared camera/floor
  const portals = [];     // the source of truth: every portal ever sampled
  let covered = 0;        // sum of portal widths so far (px)

  p5.setup = () => {
    const art = p5.createCanvas(p5.windowWidth, p5.windowHeight);
    art.parent('my_art');
    p5.noStroke();
    p5.background(PAPER);
    p5.frameRate(10);

    lateral = prng(SEED ^ 0x101);
    depth   = prng(SEED ^ 0x202);

    stage = makeStage(p5.width, p5.height);
  }

  // C — distribution: sample z with density ∝ z^p on [Z_NEAR, Z_FAR].
  //   p = 1  → uniform over the visible floor *area* (the frustum at depth z
  //            is ~z times wider, so its area per unit depth grows like z)
  //   p = 0  → uniform in z: every depth equally likely
  //   p = -1 → log-uniform (equal per octave of depth), strongly near-biased
  // Inverse CDF of density ∝ z^p:  F(z) = (z^q - zNear^q)/(zFar^q - zNear^q),  q = p+1
  const sampleZ = (u) => {
    const q = DEPTH_POWER + 1;
    if (q === 0) return Z_NEAR * Math.pow(Z_FAR / Z_NEAR, u);      // p = -1
    return Math.pow(Math.pow(Z_NEAR, q) + u * (Math.pow(Z_FAR, q) - Math.pow(Z_NEAR, q)), 1 / q);
  };

  // sampler: where does the next portal stand?
  const samplePortal = () => {
    const X = lateral() * 2 - 1;   // -1..1, flat scatter
    const z = sampleZ(depth());    // DEPTH_POWER decides the bias
    return new Portal(stage, X, z);
  }

  // the sky plane, drawn as its reference lines: constant-depth horizontals
  // (ySky = horizon + (sky - horizon)/z), at half-octaves of z:
  // 1, √2, 2, 2√2, 4, ...  Spacing follows z, so it stays perspective-true
  // (each doubling of z halves the gap to the horizon) — the √2 step just
  // doubles the number of lines, filling the near band the octaves left blank.
  const drawSkyPlane = () => {
    p5.push();
    p5.noFill();
    p5.stroke(SKY_RULE);
    p5.strokeWeight(1);
    for (let z = Z_NEAR; z <= Z_FAR; z *= Math.SQRT2) {
      const y = stage.horizon + (stage.sky - stage.horizon) / z;
      p5.line(0, y, p5.width, y);
    }
    p5.pop();
  };

  // render = pure function of the list: clear, then redraw every portal
  // in painter's order — far (large z) first, near last, so near covers far
  const render = () => {
    p5.background(PAPER);
    drawSkyPlane();
    const byDepth = [...portals].sort((a, b) => b.z - a.z);
    for (const p of byDepth) p.draw(p5);
  };

  p5.draw = () => {
    const portal = samplePortal();
    portals.push(portal);                           // deposit one
    covered += portal.w;

    render();

    if (covered >= p5.width * COVERAGE) p5.noLoop();
  };

  // resize: reproject the frozen composition, don't resample it
  p5.windowResized = () => {
    p5.resizeCanvas(p5.windowWidth, p5.windowHeight);
    stage = makeStage(p5.width, p5.height);
    for (const p of portals) p.project(stage);
    covered = portals.reduce((sum, p) => sum + p.w, 0);
    render();
  };
}

export default sketch;
