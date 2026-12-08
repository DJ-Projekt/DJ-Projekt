const boxes = [
  { file: 'melody.wav', color: '#ad91ee', x: 0.25 },
  { file: 'drums.wav', color: '#f3a35b', x: 0.5 },
  { file: 'bass.wav', color: '#65c9af', x: 0.75 }
];

const BPM = 130;
const RADIUS = 150;
const BOX_SIZE = 65;
const MAX_PEOPLE = 8;

let people = [];
let started = false;
let selectedPerson = null;

let audioContext;
let master;


// Audiodateien laden
function preload() {
  for (let box of boxes) {
    box.sound = loadSound(box.file);
  }
}


// Initialisierung
function setup() {
  createCanvas(windowWidth, windowHeight);
  rectMode(CENTER);

  document.oncontextmenu = () => false;

  audioContext = getAudioContext();

  master = audioContext.createGain();
  master.gain.value = 0.6;
  master.connect(audioContext.destination);

  for (let box of boxes) {
    box.count = 0;
    box.strength1 = 0;
    box.strength2 = 0;

    // Lautstärke der jeweiligen Spur
    box.volume = audioContext.createGain();
    box.volume.gain.value = 0;
    box.volume.connect(master);

    if (box.file === 'melody.wav') {
      setupMelody(box);
    }

    if (box.file === 'drums.wav') {
      setupDrums(box);
    }

    if (box.file === 'bass.wav') {
      box.input = box.volume;
    }
  }
}


// ------------------------------------------------
// MELODIE: Reverb + Trance Gate
// ------------------------------------------------

function setupMelody(box) {
  box.effectName1 = 'Reverb';
  box.effectName2 = 'Trance Gate';

  box.input = audioContext.createGain();

  // Originalsignal
  box.dry = audioContext.createGain();
  box.dry.gain.value = 1;

  // Hall
  box.reverb = audioContext.createConvolver();
  box.reverb.buffer = createReverbBuffer(4, 2);

  box.reverbMix = audioContext.createGain();
  box.reverbMix.gain.value = 0;

  // Rhythmische Lautstärkeänderung
  box.gate = audioContext.createGain();
  box.gate.gain.value = 1;

  box.gateOscillator = audioContext.createOscillator();
  box.gateOscillator.type = 'sine';

  // Achtelnoten bei 130 BPM
  box.gateOscillator.frequency.value = BPM / 60 * 2;

  // Sinus in deutlichere rhythmische Pulse umformen
  box.gateShape = audioContext.createWaveShaper();

  let curve = new Float32Array(1024);

  for (let i = 0; i < curve.length; i++) {
    let x = i / (curve.length - 1) * 2 - 1;
    curve[i] = Math.tanh(x * 5);
  }

  box.gateShape.curve = curve;

  box.gateDepth = audioContext.createGain();
  box.gateDepth.gain.value = 0;

  box.gateOscillator.connect(box.gateShape);
  box.gateShape.connect(box.gateDepth);
  box.gateDepth.connect(box.gate.gain);

  // Audiosignal verbinden
  box.input.connect(box.dry);
  box.dry.connect(box.gate);

  box.input.connect(box.reverb);
  box.reverb.connect(box.reverbMix);
  box.reverbMix.connect(box.gate);

  box.gate.connect(box.volume);
}


// Hallsignal erzeugen
function createReverbBuffer(duration, decay) {
  let sampleRate = audioContext.sampleRate;
  let length = sampleRate * duration;

  let buffer = audioContext.createBuffer(
    2,
    length,
    sampleRate
  );

  for (let channel = 0; channel < 2; channel++) {
    let data = buffer.getChannelData(channel);

    for (let i = 0; i < length; i++) {
      data[i] =
        (Math.random() * 2 - 1) *
        Math.pow(1 - i / length, decay);
    }
  }

  return buffer;
}


// ------------------------------------------------
// DRUMS: Flanger + Beat Repeat
// ------------------------------------------------

function setupDrums(box) {
  box.effectName1 = 'Flanger';
  box.effectName2 = 'Beat Repeat';

  box.input = audioContext.createGain();
  box.input.gain.value = 1;

  // Zweite Drum-Version für Beat Repeat
  box.repeatInput = audioContext.createGain();
  box.repeatInput.gain.value = 0;

  box.repeatBuffer = createBeatRepeat(box.sound.buffer);

  // Beide Drum-Versionen zusammenführen
  box.drumMix = audioContext.createGain();

  box.input.connect(box.drumMix);
  box.repeatInput.connect(box.drumMix);

  // Originalsignal
  box.dry = audioContext.createGain();
  box.dry.gain.value = 1;

  // Flanger
  box.flanger = audioContext.createDelay(0.05);
  box.flanger.delayTime.value = 0.004;

  box.flangerMix = audioContext.createGain();
  box.flangerMix.gain.value = 0;

  // Rückkopplung für den Flanger
  box.feedback = audioContext.createGain();
  box.feedback.gain.value = 0.35;

  box.flanger.connect(box.feedback);
  box.feedback.connect(box.flanger);

  // Langsame Modulation der Verzögerungszeit
  box.flangerOscillator = audioContext.createOscillator();
  box.flangerOscillator.type = 'sine';

  // Eine komplette Bewegung über zwei Takte
  box.flangerOscillator.frequency.value = BPM / 60 / 8;

  box.flangerDepth = audioContext.createGain();
  box.flangerDepth.gain.value = 0.0035;

  box.flangerOscillator.connect(box.flangerDepth);
  box.flangerDepth.connect(box.flanger.delayTime);

  // Signal verbinden
  box.drumMix.connect(box.dry);
  box.dry.connect(box.volume);

  box.drumMix.connect(box.flanger);
  box.flanger.connect(box.flangerMix);
  box.flangerMix.connect(box.volume);
}


// Beat Repeat direkt aus der vorhandenen WAV erzeugen
function createBeatRepeat(originalBuffer) {
  let sampleRate = originalBuffer.sampleRate;

  let result = audioContext.createBuffer(
    originalBuffer.numberOfChannels,
    originalBuffer.length,
    sampleRate
  );

  let samplesPerBeat = sampleRate * 60 / BPM;
  let fadeLength = Math.round(sampleRate * 0.003);

  for (let channel = 0;
       channel < originalBuffer.numberOfChannels;
       channel++) {

    let original = originalBuffer.getChannelData(channel);
    let output = result.getChannelData(channel);

    output.set(original);

    // Zweiter und vierter Schlag jedes Taktes
    for (let beat = 1;
         Math.round(beat * samplesPerBeat) < original.length;
         beat += 2) {

      let start = Math.round(beat * samplesPerBeat);
      let middle = Math.round((beat + 0.5) * samplesPerBeat);

      let end = Math.min(
        Math.round((beat + 1) * samplesPerBeat),
        original.length
      );

      // Erste Achtelnote wiederholen
      for (let i = middle; i < end; i++) {
        let source = start + (i - middle);

        let fadeIn = (i - middle) / fadeLength;
        let fadeOut = (end - 1 - i) / fadeLength;

        let mix = Math.min(1, fadeIn, fadeOut);

        output[i] =
          original[i] * (1 - mix) +
          original[source] * mix;
      }
    }
  }

  return result;
}


// ------------------------------------------------
// Audio starten
// ------------------------------------------------

function startAudio() {
  userStartAudio();

  // Gemeinsamer Startzeitpunkt für alle Spuren
  let startTime = audioContext.currentTime + 0.1;

  for (let box of boxes) {
    box.source = audioContext.createBufferSource();
    box.source.buffer = box.sound.buffer;
    box.source.loop = true;

    box.source.connect(box.input);
    box.source.start(startTime);

    if (box.file === 'melody.wav') {
      box.gateOscillator.start(startTime);
    }

    if (box.file === 'drums.wav') {
      box.flangerOscillator.start(startTime);

      box.repeatSource = audioContext.createBufferSource();
      box.repeatSource.buffer = box.repeatBuffer;
      box.repeatSource.loop = true;

      box.repeatSource.connect(box.repeatInput);
      box.repeatSource.start(startTime);
    }
  }

  started = true;
}


// ------------------------------------------------
// Effekte steuern
// ------------------------------------------------

function updateAudio(box, count) {
  let now = audioContext.currentTime;

  let active = count >= 1;
  let effect1 = count >= 2;
  let effect2 = count >= 3;

  // Spur weich ein- und ausblenden
  box.volume.gain.setTargetAtTime(
    active ? 1 : 0,
    now,
    0.05
  );

  // Melodie
  if (box.file === 'melody.wav') {

    // Reverb
    box.dry.gain.setTargetAtTime(
      effect1 ? 0.6 : 1,
      now,
      0.1
    );

    box.reverbMix.gain.setTargetAtTime(
      effect1 ? 0.9 : 0,
      now,
      0.1
    );

    // Trance Gate
    box.gate.gain.setTargetAtTime(
      effect2 ? 0.52 : 1,
      now,
      0.05
    );

    box.gateDepth.gain.setTargetAtTime(
      effect2 ? 0.48 : 0,
      now,
      0.05
    );
  }

  // Drums
  if (box.file === 'drums.wav') {

    // Flanger
    box.dry.gain.setTargetAtTime(
      effect1 ? 0.8 : 1,
      now,
      0.08
    );

    box.flangerMix.gain.setTargetAtTime(
      effect1 ? 0.65 : 0,
      now,
      0.08
    );

    // Beat Repeat
    box.input.gain.setTargetAtTime(
      effect2 ? 0 : 1,
      now,
      0.02
    );

    box.repeatInput.gain.setTargetAtTime(
      effect2 ? 1 : 0,
      now,
      0.02
    );
  }
}


// ------------------------------------------------
// Darstellung
// ------------------------------------------------

function draw() {
  background(255);

  for (let box of boxes) {
    let x = width * box.x;
    let y = height / 2;

    let count = 0;

    // Personen im Radius zählen
    for (let person of people) {
      if (dist(person.x, person.y, x, y) < RADIUS) {
        count++;
      }
    }

    // Audio nur bei Änderungen aktualisieren
    if (started && count !== box.count) {
      updateAudio(box, count);
      box.count = count;
    }

    // Visuelle Effektstärke
    let target1 = count >= 2 && box.effectName1 ? 1 : 0;
    let target2 = count >= 3 && box.effectName2 ? 1 : 0;

    box.strength1 = lerp(box.strength1, target1, 0.1);
    box.strength2 = lerp(box.strength2, target2, 0.1);

    // Grundradius
    noFill();
    stroke(box.color);
    strokeWeight(2);

    circle(x, y, RADIUS * 2);

    // Erster Effektring
    if (box.strength1 > 0.01) {
      strokeWeight(2);

      circle(
        x,
        y,
        RADIUS * 2 + 20 * box.strength1
      );
    }

    // Zweiter Effektring
    if (box.strength2 > 0.01) {
      strokeWeight(4);

      circle(
        x,
        y,
        RADIUS * 2 + 40 * box.strength2
      );
    }

    // Personenanzahl
    noStroke();
    fill(0);
    textAlign(CENTER);
    textSize(20);

    text(count, x, y - RADIUS - 35);

    // Effektanzeige
    if (box.effectName1) {
      textSize(16);

      text(
        box.effectName1 + ': ' +
        round(box.strength1 * 100) + '%',
        x,
        y + RADIUS + 45
      );

      text(
        box.effectName2 + ': ' +
        round(box.strength2 * 100) + '%',
        x,
        y + RADIUS + 70
      );
    }

    // Box darstellen
    fill(box.color);
    noStroke();

    if (count > 0) {
      let vibration =
        3 + box.strength1 * 4 + box.strength2 * 6;

      square(
        x + random(-vibration, vibration),
        y + random(-vibration, vibration),
        BOX_SIZE
      );
    } else {
      square(x, y, BOX_SIZE);
    }
  }

  // Personen darstellen
  noStroke();
  fill(30);

  for (let person of people) {
    circle(person.x, person.y, 24);
  }
}


// ------------------------------------------------
// Maussteuerung
// ------------------------------------------------

function mousePressed() {
  if (mouseButton === RIGHT || keyIsDown(CONTROL)) {
    people.pop();
    selectedPerson = null;
    return;
  }

  if (!started) {
    startAudio();
  }

  // Vorhandene Person auswählen
  for (let person of people) {
    if (dist(mouseX, mouseY, person.x, person.y) < 15) {
      selectedPerson = person;
      return;
    }
  }

  // Neue Person hinzufügen
  if (people.length < MAX_PEOPLE) {
    let person = {
      x: mouseX,
      y: mouseY
    };

    people.push(person);
    selectedPerson = person;
  }
}


function mouseDragged() {
  if (selectedPerson !== null) {
    selectedPerson.x = mouseX;
    selectedPerson.y = mouseY;
  }
}


function mouseReleased() {
  selectedPerson = null;
}


function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}