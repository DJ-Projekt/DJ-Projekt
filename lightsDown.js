//new branch

const boxes = [
  { file: 'melody.wav', color: '#ad91ee', x: 0.25 },
  { file: 'drums.wav', color: '#f3a35b', x: 0.5 },
  { file: 'bass.wav', color: '#65c9af', x: 0.75 }
];
const RADIUS = 150;
const BOX_SIZE = 65;
const MAX_PEOPLE = 5;
let people = [];
let started = false;

function preload() {
  for (let box of boxes) {
    box.sound = loadSound(box.file);
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  rectMode(CENTER);
  document.oncontextmenu = () => false;
}

function draw() {
  background(255);

  for (let box of boxes) {
    let x = width * box.x;
    let y = height / 2;

    let near = false;
    for (let person of people) {
      if (dist(person.x, person.y, x, y) < RADIUS) {
        near = true;
      }
    }

    if (started) {
      box.sound.setVolume(near ? 0.6 : 0, 0.1);
    }

    noFill();
    stroke(box.color);
    circle(x, y, RADIUS * 2);

    noStroke();
    fill(box.color);
    if (near) {
      square(x + random(-3, 3), y + random(-3, 3), BOX_SIZE);
    } else {
      square(x, y, BOX_SIZE);
    }
  }

  fill(30);
  for (let person of people) {
    circle(person.x, person.y, 24);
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