//new branch
// lidar host
const HOST = "192.168.1.15:8014"
let ws;
let cfg = null;          // {"type":"config", world, zones, lidars, mouseInput}
let persons = [];
let tags = [];
const boxes = [
  { tagId: 10, file: 'melody.wav', color: '#ad91ee' },
  { tagId: 57, file: 'drums.wav', color: '#f3a35b' },
  { tagId: 126, file: 'bass.wav', color: '#65c9af' }
];
const RADIUS = 150;
const BOX_SIZE = 65;
const MAX_PEOPLE = 5;
//freq
const NORMAL_FREQUENCY = 20000;
const LOWPASS_FREQUENCY = 400;

let people = [];
let started = false;

function preload() {
  for (let box of boxes) {
    box.sound = loadSound(box.file);
  }
}
function connect() {
  ws = new WebSocket(`ws://${HOST}/ws`);
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    console.log(m);
    if (m.type === "frame") {
      persons = m.persons;
      tags = m.tags;
    }
  };
  ws.onclose = () => {
    persons = [];
    tags = [];
    setTimeout(connect, 1000);
  };
}
function setup() {
  connect();
  createCanvas(windowWidth, windowHeight);
  rectMode(CENTER);
  document.oncontextmenu = () => false;
  //gotta first connect the sound to the filter, then set the frequency, otherwise it won't work
  for (let box of boxes) {
    box.filter = new p5.LowPass();
    box.filter.freq(NORMAL_FREQUENCY);
    box.sound.disconnect();
    box.sound.connect(box.filter);
    box.filtered = false;
  }

}

function draw() {
  background(255);

  for (let box of boxes) {
    const tag = tags.find(tag => Number(tag.id) === box.tagId);

    // Wenn der Tag fehlt, Ton ausschalten und diese Box überspringen
    if (!tag?.position) {
      if (started) {
        box.sound.setVolume(0, 0.1);
      }
      continue;
    }

    // Position des Tags auf die Zeichenfläche übertragen
    const box_x = map(tag.position[0], 0, 1, 0, width);
    const box_y = map(tag.position[2], 0, 1, 0, height);
    //contatore di persone vicine
    let count = 0;
    for (let person of persons) {
      let x = map(person.position[0], 0, 1, 0, windowWidth);
      let y = map(person.position[2], 0, 1, 0, windowHeight);
      if (dist(x, y, box_x, box_y) < RADIUS) {
        count++;
      }
    }
    //se ci piu di una persona vicina, abbasso la frequenza del filtro, altrimenti la riporto a quella normale
    let near = count > 0;
    let filtered = count >= 2;
    if (started && filtered !== box.filtered) {
      box.filter.freq(filtered ? LOWPASS_FREQUENCY : NORMAL_FREQUENCY, 0.2);
      box.filtered = filtered;
    }
  

    if (started) {
      box.sound.setVolume(near ? 0.6 : 0, 0.1);
    }

    noFill();
    stroke(box.color);
    circle(box_x, box_y, RADIUS * 2);

    noStroke();
    fill(box.color);
    if (near) {
      square(box_x + random(-3, 3), box_y + random(-3, 3), BOX_SIZE);
    } else {
      square(box_x, box_y, BOX_SIZE);
    }
  }

  fill(30);
  for (let person of persons) {
    let x = map(person.position[0], 0, 1, 0, windowWidth);
    let y = map(person.position[2], 0, 1, 0, windowHeight);
    noStroke();
    circle(x, y, 24);
  }
}

function mousePressed() {
  if (mouseButton === RIGHT || keyIsDown(CONTROL)) {
    people.pop();
    return;
  }

  if (people.length < MAX_PEOPLE) {
    people.push({ x: mouseX, y: mouseY });
  }

  if (!started) {
    userStartAudio();
    for (let box of boxes) {
      box.sound.setVolume(0);
      box.sound.loop();
    }
    started = true;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
