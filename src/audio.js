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
