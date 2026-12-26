function sfx(freq, dur, vol = 0.09, noisePart = 0.4) {
  if (!noise) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    let n = (audio.sampleRate * dur) | 0,
      b = audio.createBuffer(1, n, audio.sampleRate),
      a = b.getChannelData(0),
      phase = 0,
      r = 0;
    for (let j = 0; j < n; j++) {
      let t = j / n;
      phase += (6.28 * freq * (1 - 0.72 * t)) / audio.sampleRate;
      r = r * 0.56 + 0.44 * (Math.random() * 2 - 1);
      a[j] =
        vol * (1 - t) ** 3 * (sin(phase) * (1 - noisePart) + r * noisePart * 3);
    }
    let src = audio.createBufferSource();
    src.buffer = b;
    src.connect(audio.destination);
    src.start();
  } catch {}
}
const sampleCache = [];
function prepareAudio() {
  if (!noise || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
  if (!sampleCache.length)
    for (const data of samples) {
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      sampleCache.push(audio.decodeAudioData(bytes.buffer).catch(() => null));
    }
}
addEventListener("pointerdown", prepareAudio);
addEventListener("keydown", prepareAudio);
async function playSample(idx, level = 1, rate = 1) {
  if (!noise) return;
  prepareAudio();
  const buffer = await sampleCache[idx];
  if (!buffer || !noise) return;
  const node = audio.createBufferSource(),
    gain = audio.createGain();
  node.buffer = buffer;
  node.playbackRate.value = rate * (0.965 + Math.random() * 0.065);
  gain.gain.value = ([0.81, 0.58, 0.86, 0.54, 0.42][idx] ?? 0.22) * level;
  node.connect(gain);
  gain.connect(audio.destination);
  node.start();
}
