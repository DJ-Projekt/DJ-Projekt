// Nell'editor p5.js: incolla questo codice in sketch.js.
// Carica questi tre file nel progetto, oppure modifica i percorsi qui sotto.
const boxes = [
  { file: 'melodia.mp3', color: '#ad91ee', x: 0.25, radius: 150 },
  { file: 'drums.mp3',   color: '#f3a35b', x: 0.50, radius: 150 },
  { file: 'bass.mp3',    color: '#65c9af', x: 0.75, radius: 150 }
];
const BOX_SIZE = 65;
let audioContext;
let audioStarting = false;
let audioStarted = false;
let pointerInside = false;

function setup() {
  const canvas = createCanvas(windowWidth, windowHeight);
  rectMode(CENTER);
  canvas.elt.addEventListener('pointerenter', () => pointerInside = true);
  canvas.elt.addEventListener('pointerleave', () => pointerInside = false);
  canvas.elt.addEventListener('pointerdown', () => pointerInside = true);
  canvas.elt.addEventListener('touchend', () => pointerInside = false);
}

function draw() {
  background(255);
  for (const box of boxes) {
    const x = width * box.x;
    const y = height / 2;
    const near = pointerInside && dist(mouseX, mouseY, x, y) <= box.radius;

    if (box.gain) {
      box.gain.gain.setTargetAtTime(
        near ? 0.6 : 0, audioContext.currentTime, near ? 0.08 : 0.2
      );
    }

    // Il raggio resta fermo mentre il quadrato vibra.
    noFill();
    stroke(box.color);
    strokeWeight(1);
    circle(x, y, box.radius * 2);

    push();
    translate(x, y);
    if (near) {
      translate(sin(frameCount * 1.9) * 3, cos(frameCount * 2.3) * 3);
    }
    noStroke();
    fill(box.color);
    square(0, 0, BOX_SIZE);
    pop();
  }
}

// Un clic sul canvas sblocca l'audio, senza pulsanti o scritte.
async function mousePressed() {
  if (audioStarting || audioStarted) return;
  audioStarting = true;
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    await audioContext.resume();
    const buffers = await Promise.all(boxes.map(async box => {
      try {
        const response = await fetch(box.file);
        if (!response.ok) throw new Error(response.statusText);
        return await audioContext.decodeAudioData(await response.arrayBuffer());
      } catch (error) {
        console.warn('Audio non caricato: ' + box.file, error);
        return null; // La parte visiva funziona anche senza MP3.
      }
    }));
    const startTime = audioContext.currentTime + 0.1;
    buffers.forEach((buffer, index) => {
      if (!buffer) return;
      const box = boxes[index];
      box.gain = audioContext.createGain();
      box.gain.gain.value = 0;
      box.gain.connect(audioContext.destination);
      box.source = audioContext.createBufferSource();
      box.source.buffer = buffer;
      box.source.loop = true;
      box.source.connect(box.gain);
      box.source.start(startTime);
    });
    audioStarted = buffers.some(Boolean);
  } catch (error) {
    console.warn('Audio non disponibile', error);
  } finally {
    audioStarting = false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
