let is_delete = false;
let current_row = {
  name: '',
  content: null
};
let callbacks = {
  'all': (key, key_event) => {console.log(`KEY ${key} WAS ${key_event}`);}
};

// --- Serial connection to physical Trellis ---
let port, writer;

// Local mirror of family configs: name → { cells, onColor, offColor, offDimmer }
let familyConfig = {};

//TODO: Maybe in the furute we should init this with the size
let trellis = {
  a: Array(8).fill(false),
  b: Array(8).fill(false),
  c: Array(8).fill(false),
  d: Array(8).fill(false),
  e: Array(8).fill(false),
  f: Array(8).fill(false),
  g: Array(8).fill(false),
  h: Array(8).fill(false)
}


let process_char = (character) => {
  if(character === 'x') {
    is_delete = true;
  } else {
    let key_event = is_delete ? 'UP' : 'DOWN';
    if( ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].includes(character) ) {
      current_row.name = character;
      current_row.content = trellis[character];
//      process_callbacks(character, key_event);
    } else {
      if( ['1', '2', '3', '4', '5', '6', '7', '8'].includes(character) ) {
//        process_callbacks(character, key_event);
        if(current_row.content){
          let key = `${current_row.name}${character}`;
          current_row.content[parseInt(character)] = !is_delete;
          current_row.content = null;
          current_row.name = '';
          is_delete = false;
          process_callbacks(key, key_event);
        }
      } else {
        console.log('IGNORED', character);
      }
    }
  }
}


/**
 * @param key a string inside the line+column range of the trellis (eg. "a5",
 * "e8", etc.)
 * @param key_event is either "UP" or "DOWN"
 **/
let process_callbacks = (key, key_event) => {
  if (key in callbacks) {
    callbacks[key](key, key_event);
  }
  callbacks.all(key, key_event);
}


// --- Serial helpers ---

const sendSerial = (line) => {
  if (writer) {
    writer.write(new TextEncoder().encode(line + '\n'));
  }
};


// --- Public API ---

let connect = async () => {
  port = await navigator.serial.requestPort();
  await port.open({ baudRate: 115200 });
  writer = port.writable.getWriter();
  startReader();
  return true;
};

// Read + log whatever the device echoes back (debug channel)
let startReader = () => {
  const reader = port.readable.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  (async () => {
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          console.log('[trellis]', buf.slice(0, nl));
          buf = buf.slice(nl + 1);
        }
      }
    } catch (e) {
      console.log('[trellis] reader closed', e);
    }
  })();
};

let config_cell = (row, col, opts = {}) => {
  const onRgb = (opts.onColor || [255, 255, 255]).join(',');
  let offRgb = '0,0,0';
  if (opts.offColor) {
    offRgb = opts.offColor.join(',');
  } else if (opts.offDimmer !== undefined) {
    offRgb = (opts.onColor || [255, 255, 255])
      .map(c => Math.round(c * opts.offDimmer / 100)).join(',');
  }
  sendSerial(`CFG ${row}${col} ${opts.type || 'blink'} ${onRgb} ${offRgb}`);
};

let config_family = (name, opts = {}) => {
  familyConfig[name] = opts;

  // Configure each cell individually first
  opts.cells.forEach(cell => {
    if (Array.isArray(cell)) {
      // ['g', '1'] — plain cell, uses family colors
      config_cell(cell[0], cell[1], {
        type: 'blink',
        onColor: opts.onColor,
        offColor: opts.offColor,
        offDimmer: opts.offDimmer
      });
    } else {
      // { row, col, onColor?, offColor?, offDimmer? } — per-cell overrides
      config_cell(cell.row, cell.col, {
        type: 'blink',
        onColor: cell.onColor || opts.onColor,
        offColor: cell.offColor || opts.offColor,
        offDimmer: cell.offDimmer !== undefined ? cell.offDimmer : opts.offDimmer
      });
    }
  });

  // Then group them as a radio family
  const cellStr = opts.cells
    .map(c => Array.isArray(c) ? `${c[0]}${c[1]}` : `${c.row}${c.col}`)
    .join(' ');
  sendSerial(`FAM ${name} ${cellStr}`);
};

let set_cell = (row, col, state) => {
  sendSerial(`SET ${row}${col} ${state ? '1' : '0'}`);
};


let on_press = (row, column, callback) => {
  if((!row && !column) || (!callback || typeof callback !== 'function')) {
    console.err(`Incorrect parameters to setup a trellis press event: {ROW: ${row}, COL: ${column}}`);
    return false;
  }
  if(row) {
    if(column) {
      callbacks[`${row}${column}`] = callback;
    }
    callbacks[`${row}`] = callback;
  } else {
      callbacks[`${column}`] = callback;
  }
  return true;
}

export {process_char, on_press, connect, config_cell, config_family, set_cell};
