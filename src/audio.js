function sfx(freq, dur, vol = 0.09, noisePart = 0.4) {
  if (!noise) return;
  try {
    prepareAudio();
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
    src.connect(effectsGain);
    src.start();
  } catch {}
}
const sampleCache = [];
function prepareAudio() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
  if (!effectsGain) {
    effectsGain = audio.createGain();
    effectsGain.connect(audio.destination);
    musicGain = audio.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(audio.destination);
    mixAudio();
  }
  if (musicOn && !musicReady) musicReady = startMusic();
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
  // The new single-shot and voice recordings are calibrated separately.
  const base = {0:.81,1:.58,2:.86,3:.54,4:.42,15:.5,18:.5,19:.18,20:.35,21:.28};
  gain.gain.value = (base[idx] ?? .22) * level;
  node.connect(gain);
  gain.connect(effectsGain);
  node.start();
}

// Music and effects share a context, but have independent volume and mute controls.
let musicGain,
  effectsGain,
  musicReady,
  musicSource,
  musicOn = true,
  volume = 18;
function mixAudio() {
  for (const [id, on] of [
    ["music", musicOn],
    ["sound", noise],
  ]) {
    const b = $(id);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
  }
  if (!musicGain) return;
  const t = audio.currentTime;
  musicGain.gain.setTargetAtTime(
    musicOn && !document.hidden ? volume / 100 : 0,
    t,
    0.055,
  );
  effectsGain.gain.value = noise ? 1 : 0;
}
document.addEventListener("visibilitychange", mixAudio);
async function startMusic() {
  try {
    const raw = Uint8Array.from(atob(soundtrack), (c) => c.charCodeAt(0));
    const buffer = await audio.decodeAudioData(raw.buffer);
    musicSource = audio.createBufferSource();
    musicSource.buffer = buffer;
    musicSource.loop = true;
    musicSource.loopEnd = Math.min(buffer.duration, 80);
    musicSource.connect(musicGain);
    musicSource.start();
  } catch {
    musicOn = false;
    mixAudio();
    tip("Musik konnte nicht geladen werden");
  }
}
// One voiced impact per burst, with a cooldown for simultaneous blast victims.
let lastVoice=-Infinity;
function hurtVoice(v,loss){
  if(!noise||time-lastVoice<.18||!exposed(v))return;
  lastVoice=time;
  const pitch=[.91,1.02,.87,.96,1.07,1.04,.92,.99][v.kind%8] || 1;
  playSample(!v.hp||loss>=5?21:loss>=3?20:19,v.i<4?1:.8,pitch);
}
function dryFire(){
  sfx(950,.035,.15,.87);
  setTimeout(()=>sfx(320,.05,.085,.7),39);
}
addEventListener("click",e=>{
  if(dlg.open&&e.target.closest("button:not([data-starter])"))sfx(445,.058,.044,.23);
});
