// effects.mjs — reusable p5 effects (global mode)
// The sketch owns its pause flag; an effect is a layer the sketch
// drives once per frame while paused.

// Fade the canvas toward a target color.
// Returns { frame(), done } — call frame() each paused frame;
// returns true when the fade completes (final opaque paint included).
let fade = (target, { duration = 5 } = {}) => {
  const frames = Math.max(1, Math.round(duration * frameRate()));
  const start = frameCount;
  const r = red(target), g = green(target), b = blue(target);
  // Save the sketch's stroke state (fade draws without stroke, must not clobber it)
  const hadStroke = drawingContext.strokeStyle !== 'rgba(0, 0, 0, 0)';
  const savedStroke = drawingContext.strokeStyle;
  const savedStrokeWeight = drawingContext.lineWidth;

  return {
    frame() {
      const t = Math.min(1, (frameCount - start) / frames);
      noStroke();
      fill(r, g, b, Math.round(255 * t));
      rect(0, 0, width, height);
      // Restore the sketch's stroke state right away
      if (hadStroke) {
        stroke(savedStroke);
        strokeWeight(savedStrokeWeight);
      } else {
        noStroke();
      }
      if (t >= 1) {
        fill(r, g, b, 255);
        noStroke();
        rect(0, 0, width, height);
        // Restore again after the final opaque paint
        if (hadStroke) {
          stroke(savedStroke);
          strokeWeight(savedStrokeWeight);
        } else {
          noStroke();
        }
        return true;
      }
      return false;
    }
  };
};

export { fade };
