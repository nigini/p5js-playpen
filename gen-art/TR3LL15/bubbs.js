let back_c;
let palette;
let frame_rate = 2;
const MAX_CIRCLE_SIZE = 200;
const MIN_FRAME_SPEED = 0;
const MAX_FRAME_SPEED = 20;


function setup() {
  back_c = color("#F7EDF0");
  palette = [
    color("#F4CBC6"), 
    color("#F4AFAB"),
    color("#F4EEA9"),
    color("#F4F482")
  ]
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
    onColor: [0, 255, 255],
    offDimmer: 15
  });

  // --- Sketch-side callbacks (keyboard → p5 state) ---
  setup_callbacks();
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
}
