let back_c;
let palette;
let frame_rate = 2;
const MAX_CIRCLE_SIZE = 200;
const MIN_FRAME_SPEED = 0;
const MAX_FRAME_SPEED = 20;
let paused = false;
let effect = null;
let pendingPalette = null;

// Row G — palettes, soft (white) → hard (black)
// led: trellis button base color (defaults to colors[0])
// offDimmer: how dim the button glows in off state
const PALETTES = {
  white:   { bg: '#FDFDFB', led: [200, 200, 200], offDimmer: 40,
             stroke: '#D8CFC5',
             colors: ['#FFFDF7', '#F7EFE4', '#EFE6D8', '#E6DCCB'] },
  yellow:  { bg: '#F7EDF0', led: [255, 220, 0],   offDimmer: 25,
             stroke: '#C9A99F',
             colors: ['#F4CBC6', '#F4AFAB', '#F4EEA9', '#F4F482'] },
  green:   { bg: '#F2F7ED', led: [30, 180, 60],   offDimmer: 25,
             stroke: '#5A9E6E',
             colors: ['#CDE8C9', '#A9D8A5', '#84C482', '#5AA85E'] },
  cyan:    { bg: '#EDF6F7', led: [0, 200, 200],   offDimmer: 25,
             stroke: '#3A9AA8',
             colors: ['#C6E7EA', '#9ED5DB', '#6DBFC9', '#3AA0AD'] },
  blue:    { bg: '#EEF1F7', led: [40, 80, 220],   offDimmer: 25,
             stroke: '#4A72C8',
             colors: ['#C7D6EE', '#97B2E0', '#6489CE', '#3360B8'] },
  magenta: { bg: '#F6EDF5', led: [200, 40, 200],  offDimmer: 25,
             stroke: '#B05EA8',
             colors: ['#EAC9E2', '#D89BD0', '#C269B8', '#A63BA0'] },
  red:     { bg: '#F8EFEF', led: [220, 40, 40],   offDimmer: 25,
             stroke: '#C05050',
             colors: ['#F2B8B8', '#E87E7E', '#D94848', '#C02020'] },
  black:   { bg: '#000000', led: [60, 60, 60], offDimmer: 40,
             stroke: '#E0AA24',
             colors: ['#E0AA24', '#E02466', '#23E032', '#2457E0'] }
};


function setup() {
  applyPalette('yellow');
  canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('my_art');
  background(back_c);
  stroke('black');
  strokeWeight(0); //CONTROLLED BY TRLS_A
  frameRate(frame_rate); //CONTROLLED BY TRLS_H

  // Ask the user to connect the physical Trellis (user gesture required)
  document.getElementById('btn_connect').addEventListener('click', async () => {
    try {
      await trellis.connect();
      hide_trellis_prompt();
      activate_trellis();
    } catch(e) {
      console.log('Serial connect failed:', e);
      hide_trellis_prompt();
      setup_callbacks();
    }
  });

  document.getElementById('btn_dismiss').addEventListener('click', () => {
    hide_trellis_prompt();
    setup_callbacks();
  });
}


function hide_trellis_prompt() {
  document.getElementById('trellis_prompt').style.display = 'none';
}


function draw(){
  if(paused && effect){
    if(effect.frame()){
      // fade done: swap palette, resume
      paused = false;
      effect = null;
      if(pendingPalette) applyPalette(pendingPalette);
    }
    return;
  }
  fill(palette[ round(random(palette.length-1)) ]);
  rand_x = random(width);
  rand_y = random(height);
  rand_r = random(MAX_CIRCLE_SIZE);
  circle(rand_x, rand_y, rand_r);
}

function set_frame_rate(value) {
  if((frame_rate >= MIN_FRAME_SPEED) && (frame_rate <= MAX_FRAME_SPEED) ) {
    frame_rate = value;
    frameRate(frame_rate);
    return true;
  } else {
    return false;
  }
}


function keyPressed() {
  if( keyCode === DOWN_ARROW) {
    set_frame_rate(frame_rate-1);
  }
  if( keyCode === UP_ARROW) {
    set_frame_rate(frame_rate+1);
  }
}


function keyTyped() {
  trellis.process_char(key);
}


function activate_trellis() {
  // --- LED config (serial → physical Trellis) ---

  // ROW A: stroke weight radio (cols 1-8 → weights 0-7)
  trellis.config_family('stroke', {
    cells: [['a','1'],['a','2'],['a','3'],['a','4'],['a','5'],['a','6'],['a','7'],['a','8']],
    onColor: [255, 150, 0],
    offDimmer: 15
  });

  // ROW H: frame rate radio (cols 1-8 → rates 0,2,4,6,8,10,12,14)
  trellis.config_family('speed', {
    cells: [['h','1'],['h','2'],['h','3'],['h','4'],['h','5'],['h','6'],['h','7'],['h','8']],
    onColor: [255, 255, 255],
    offDimmer: 15
  });

  // ROW G: palette radio (soft → hard; each button glows its base color)
  trellis.config_family('palette', {
    cells: Object.values(PALETTES).map((pal, i) => ({
      row: 'g', col: `${i+1}`,
      onColor: pal.led || hexToRgb(pal.colors[0]),
      offDimmer: pal.offDimmer !== undefined ? pal.offDimmer : 15
    }))
  });

  // --- Sketch-side callbacks (keyboard → p5 state) ---
  setup_callbacks();
}


function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}


function setup_callbacks() {
  // ROW A: stroke weight
  for(let col=0; col<8; col++){
    trellis.on_press('a', `${col+1}`, (key, k_evt) => {
      if(k_evt === 'DOWN') {
        strokeWeight(col);
      }
    });
  }

  // ROW H: frame rate
  for(let col=0; col<8; col++){
    trellis.on_press('h', `${col+1}`, (key, k_evt) => {
      if(k_evt === 'DOWN') {
        set_frame_rate(col*2);
      }
    });
  }

  // ROW G: palette
  const palNames = Object.keys(PALETTES);
  for(let col=0; col<8; col++){
    trellis.on_press('g', `${col+1}`, (key, k_evt) => {
      if(k_evt === 'DOWN') {
        fadeToPalette(palNames[col]);
      }
    });
  }
}


function applyPalette(name) {
  const pal = PALETTES[name];
  back_c = color(pal.bg);
  background(back_c);
  palette = pal.colors.map(c => color(c));
  stroke(pal.stroke);
}


// Fade out to the new palette's background, then swap.
// The button handler calls this instead of applyPalette directly.
function fadeToPalette(name) {
  pendingPalette = name;
  paused = true;
  effect = fade(PALETTES[name].bg, { duration: 5 });
}
