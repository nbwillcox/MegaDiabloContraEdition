// ============================================================
// AUDIO — 8-bit chiptune engine (Web Audio API)
// 2 pulse channels + triangle bass + noise drums, NES style.
// ============================================================
const AudioSys = (() => {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let muted = false;
  let pulse25 = null, pulse125 = null;
  const BASE_MUSIC = 0.42, BASE_SFX = 0.8;
  let musicVol = 0.7, sfxVol = 0.8;

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = BASE_MUSIC * musicVol;
    musicGain.connect(master);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = BASE_SFX * sfxVol;
    sfxGain.connect(master);
    pulse25 = makePulseWave(0.25);
    pulse125 = makePulseWave(0.125);
  }

  function setVolumes(m, s) {
    musicVol = m; sfxVol = s;
    if (musicGain) musicGain.gain.value = BASE_MUSIC * musicVol;
    if (sfxGain) sfxGain.gain.value = BASE_SFX * sfxVol;
  }

  function makePulseWave(duty) {
    const n = 32;
    const real = new Float32Array(n), imag = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      real[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
    }
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  // ---------- note parsing ----------
  const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function noteFreq(name) {
    // e.g. "C5", "D#4", "Bb3", "R" (rest)
    if (name === 'R') return 0;
    let i = 0;
    const letter = name[i++];
    let semi = NOTE_IDX[letter];
    if (name[i] === '#') { semi++; i++; }
    else if (name[i] === 'b') { semi--; i++; }
    const oct = parseInt(name.slice(i), 10);
    const midi = (oct + 1) * 12 + semi;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Parse "E5:2 C5:2 R:4" -> [{f,len}], len in 16th steps
  function parseTrack(str) {
    const out = [];
    for (const tok of str.trim().split(/\s+/)) {
      const [n, l] = tok.split(':');
      out.push({ f: noteFreq(n), len: parseInt(l, 10) });
    }
    return out;
  }

  // ============================================================
  // SONGS
  // ============================================================
  // Field theme — "Highlander March", A minor, 168 BPM, 8 bars
  const SONG_FIELD = {
    bpm: 168,
    lead: parseTrack(
      'A4:2 C5:2 E5:4 G5:2 E5:2 D5:2 C5:2 ' +
      'D5:2 E5:2 C5:4 A4:4 R:4 ' +
      'F5:2 E5:2 F5:4 A5:2 G5:2 F5:2 E5:2 ' +
      'G5:2 F5:2 E5:4 D5:2 E5:2 F5:2 D5:2 ' +
      'E5:2 C5:2 E5:4 A5:4 G5:2 E5:2 ' +
      'F5:2 A5:2 C6:4 B5:2 A5:2 G5:2 A5:2 ' +
      'B5:2 G5:2 D5:4 E5:2 F5:2 G5:2 B4:2 ' +
      'E5:2 D#5:2 E5:4 G#5:2 B4:2 D5:2 B4:2'
    ),
    // arpeggio: root/5th/oct per chord (Am Am F G | Am F G E)
    arp: parseTrack(
      ('A3:1 E4:1 A4:1 E4:1 '.repeat(4)) +
      ('A3:1 E4:1 A4:1 E4:1 '.repeat(4)) +
      ('F3:1 C4:1 F4:1 C4:1 '.repeat(4)) +
      ('G3:1 D4:1 G4:1 D4:1 '.repeat(4)) +
      ('A3:1 E4:1 A4:1 E4:1 '.repeat(4)) +
      ('F3:1 C4:1 F4:1 C4:1 '.repeat(4)) +
      ('G3:1 D4:1 G4:1 D4:1 '.repeat(4)) +
      ('E3:1 B3:1 E4:1 B3:1 '.repeat(4))
    ),
    bass: parseTrack(
      'A2:2 A2:2 A3:2 A2:2 A2:2 A3:2 A2:2 A3:2 ' +
      'A2:2 A2:2 A3:2 A2:2 A2:2 A3:2 A2:2 A3:2 ' +
      'F2:2 F2:2 F3:2 F2:2 F2:2 F3:2 F2:2 F3:2 ' +
      'G2:2 G2:2 G3:2 G2:2 G2:2 G3:2 G2:2 G3:2 ' +
      'A2:2 A2:2 A3:2 A2:2 A2:2 A3:2 A2:2 A3:2 ' +
      'F2:2 F2:2 F3:2 F2:2 F2:2 F3:2 F2:2 F3:2 ' +
      'G2:2 G2:2 G3:2 G2:2 G2:2 G3:2 G2:2 G3:2 ' +
      'E2:2 E2:2 E3:2 E2:2 E2:2 E3:2 E3:2 E3:2'
    ),
    drums:
      'K.h.S.h.K.h.S.h.'.repeat(7) +
      'K.h.S.h.K.hSS.SS',
  };

  // Title theme — "Highland Anthem", C major, 140 BPM, 8 bars
  const SONG_TITLE = {
    bpm: 140,
    lead: parseTrack(
      'G4:2 C5:2 E5:4 D5:2 C5:2 D5:2 E5:2 ' +
      'F5:2 E5:2 D5:4 C5:4 G4:4 ' +
      'A4:2 C5:2 F5:4 E5:2 F5:2 G5:2 E5:2 ' +
      'G5:2 F5:2 E5:4 D5:4 G4:4 ' +
      'E5:2 G5:2 C6:4 B5:2 A5:2 G5:2 A5:2 ' +
      'F5:2 A5:2 C6:4 B5:4 G5:4 ' +
      'C6:2 G5:2 E5:4 F5:2 D5:2 C5:2 D5:2 ' +
      'C5:6 R:2 G4:4 C5:4'
    ),
    arp: parseTrack(
      ('C3:1 G3:1 C4:1 G3:1 '.repeat(4)) +
      ('G3:1 D4:1 G4:1 D4:1 '.repeat(4)) +
      ('F3:1 C4:1 F4:1 C4:1 '.repeat(4)) +
      ('G3:1 D4:1 G4:1 D4:1 '.repeat(4)) +
      ('C3:1 G3:1 C4:1 G3:1 '.repeat(4)) +
      ('F3:1 C4:1 F4:1 C4:1 '.repeat(4)) +
      ('C3:1 G3:1 C4:1 G3:1 '.repeat(4)) +
      ('C3:1 G3:1 C4:1 G3:1 '.repeat(4))
    ),
    bass: parseTrack(
      'C2:2 C2:2 C3:2 C2:2 C2:2 C3:2 C2:2 C3:2 ' +
      'G2:2 G2:2 G3:2 G2:2 G2:2 G3:2 G2:2 G3:2 ' +
      'F2:2 F2:2 F3:2 F2:2 F2:2 F3:2 F2:2 F3:2 ' +
      'G2:2 G2:2 G3:2 G2:2 G2:2 G3:2 G2:2 G3:2 ' +
      'C2:2 C2:2 C3:2 C2:2 C2:2 C3:2 C2:2 C3:2 ' +
      'F2:2 F2:2 F3:2 F2:2 F2:2 F3:2 F2:2 F3:2 ' +
      'C2:2 C2:2 C3:2 C2:2 C2:2 C3:2 C2:2 C3:2 ' +
      'C2:2 C2:2 C3:2 C2:2 G2:2 G2:2 C2:2 C3:2'
    ),
    drums:
      'K.h.h.S.h.K.h.S.'.repeat(7) +
      'K.h.h.S.h.KSKSKS',
  };

  // Boss theme — "Prime Directive", D minor, 186 BPM, 4 bars
  const SONG_BOSS = {
    bpm: 186,
    lead: parseTrack(
      'D5:1 R:1 D5:1 R:1 F5:2 D5:2 G5:2 F5:2 E5:2 D5:2 ' +
      'C#5:2 A4:2 C#5:2 E5:2 G5:4 E5:2 C#5:2 ' +
      'D5:2 F5:2 A5:4 Bb5:2 A5:2 G5:2 F5:2 ' +
      'E5:2 G5:2 Bb5:2 A5:2 G5:4 A4:4'
    ),
    arp: parseTrack(
      ('D3:1 A3:1 D4:1 A3:1 '.repeat(4)) +
      ('A2:1 E3:1 A3:1 E3:1 '.repeat(4)) +
      ('D3:1 A3:1 D4:1 A3:1 '.repeat(4)) +
      ('Bb2:1 F3:1 Bb3:1 F3:1 '.repeat(2)) +
      ('A2:1 E3:1 A3:1 E3:1 '.repeat(2))
    ),
    bass: parseTrack(
      'D2:2 D2:2 D3:2 D2:2 D2:2 D3:2 D2:2 D3:2 ' +
      'A2:2 A2:2 A3:2 A2:2 A2:2 A3:2 A2:2 A3:2 ' +
      'D2:2 D2:2 D3:2 D2:2 D2:2 D3:2 D2:2 D3:2 ' +
      'Bb2:2 Bb2:2 Bb3:2 Bb2:2 A2:2 A2:2 A3:2 A2:2'
    ),
    drums:
      'K.hhS.h.K.hhS.hh'.repeat(3) +
      'K.hhS.h.KShSS.SS',
  };

  // Secret finale — "World-Breaker", D minor apocalypse, 212 BPM, 4 bars (faster/darker boss)
  const SONG_OMEGA = {
    bpm: 212, leadVol: 0.16, arpVol: 0.07, bassVol: 0.46,
    lead: parseTrack(
      'D5:2 D5:1 Eb5:1 D5:2 C5:2 Bb4:2 A4:2 D5:2 F5:2 ' +
      'Eb5:2 D5:2 C5:2 Bb4:2 A4:4 ' +
      'D5:2 F5:2 Ab5:2 G5:2 F5:2 Eb5:2 D5:2 C5:2 ' +
      'Bb4:2 A4:2 Bb4:2 C5:2 D5:4 A4:4'
    ),
    arp: parseTrack(
      ('D3:1 A3:1 D4:1 F4:1 '.repeat(4)) +
      ('Bb2:1 F3:1 Bb3:1 D4:1 '.repeat(2)) + ('C3:1 G3:1 C4:1 Eb4:1 '.repeat(2)) +
      ('D3:1 A3:1 D4:1 F4:1 '.repeat(4)) +
      ('Ab2:1 Eb3:1 Ab3:1 C4:1 '.repeat(2)) + ('A2:1 E3:1 A3:1 C4:1 '.repeat(2))
    ),
    bass: parseTrack(
      ('D2:1 D2:1 D3:1 D2:1 '.repeat(4)) +
      ('Bb1:1 Bb1:1 Bb2:1 Bb1:1 '.repeat(2)) + ('C2:1 C2:1 C3:1 C2:1 '.repeat(2)) +
      ('D2:1 D2:1 D3:1 D2:1 '.repeat(4)) +
      ('Ab1:1 Ab1:1 Ab2:1 Ab1:1 '.repeat(2)) + ('A1:1 A1:1 A2:1 A1:1 '.repeat(2))
    ),
    drums: 'KShhKShhKShhKShh'.repeat(3) + 'KShhKShhKSKSSKSS',
  };

  // Dungeon 1 — "Voltage Rave", E minor techno, 172 BPM, 4 bars
  const SONG_D1 = {
    bpm: 172, leadVol: 0.14, arpVol: 0.09,
    lead: parseTrack(
      'E5:1 R:1 E5:1 R:1 G5:2 E5:2 B4:1 R:1 D5:1 R:1 E5:4 ' +
      'E5:1 R:1 E5:1 R:1 G5:2 A5:2 G5:2 E5:2 D5:2 B4:2 ' +
      'C5:1 R:1 C5:1 R:1 E5:2 C5:2 A4:1 R:1 C5:1 R:1 E5:4 ' +
      'D5:1 R:1 D5:1 R:1 F#5:2 D5:2 A5:2 F#5:2 E5:2 D5:2'
    ),
    arp: parseTrack(
      ('E3:1 B3:1 E4:1 G4:1 '.repeat(4)) +
      ('E3:1 B3:1 E4:1 G4:1 '.repeat(4)) +
      ('C3:1 G3:1 C4:1 E4:1 '.repeat(4)) +
      ('D3:1 A3:1 D4:1 F#4:1 '.repeat(4))
    ),
    bass: parseTrack(
      ('E2:2 E3:2 E2:2 E3:2 E2:2 E3:2 E2:2 E3:2 '.repeat(2)) +
      'C2:2 C3:2 C2:2 C3:2 C2:2 C3:2 C2:2 C3:2 ' +
      'D2:2 D3:2 D2:2 D3:2 D2:2 D3:2 D2:2 D3:2'
    ),
    drums: 'K.hhK.hhK.hhK.hh'.repeat(3) + 'K.hhK.hhK.hSKSKS',
  };

  // Dungeon 2 — "Slag Anthem", E phrygian metal, 162 BPM, 4 bars
  const SONG_D2 = {
    bpm: 162, leadVol: 0.18, arpVol: 0.05, bassVol: 0.4,
    lead: parseTrack(
      'E3:1 E3:1 R:1 E3:1 G3:2 E3:1 F3:1 E3:1 E3:1 R:1 E3:1 Bb3:2 G3:2 ' +
      'E3:1 E3:1 R:1 E3:1 G3:2 E3:1 F3:1 E3:1 E3:1 R:1 E3:1 F3:2 E3:2 ' +
      'E3:1 E3:1 R:1 E3:1 C4:2 B3:2 Bb3:2 A3:2 G3:1 F3:1 E3:2 ' +
      'E3:1 E3:1 G3:1 G3:1 A3:1 A3:1 C4:1 C4:1 B3:2 G3:2 F3:2 E3:2'
    ),
    arp: parseTrack(('E4:1 B4:1 '.repeat(8)).repeat(4)),
    bass: parseTrack(
      ('E2:2 '.repeat(8)).repeat(3) +
      'E2:2 E2:2 G2:2 G2:2 A2:2 A2:2 B2:2 B2:2'
    ),
    drums: 'KKh.S.hKKKh.S.hK'.repeat(3) + 'KKh.S.KKKKSSKKSS',
  };

  // Dungeon 3 — "Still Waters", C major lullaby, 96 BPM, 4 bars
  const SONG_D3 = {
    bpm: 96, leadVol: 0.10, arpVol: 0.08, bassVol: 0.25,
    lead: parseTrack(
      'E5:4 G5:4 A5:8 ' +
      'G5:4 E5:4 D5:8 ' +
      'C5:4 D5:4 E5:4 G5:4 ' +
      'D5:12 R:4'
    ),
    arp: parseTrack(
      'C4:2 E4:2 G4:2 B4:2 G4:2 E4:2 C4:2 E4:2 ' +
      'A3:2 C4:2 E4:2 G4:2 E4:2 C4:2 A3:2 C4:2 ' +
      'F3:2 A3:2 C4:2 E4:2 C4:2 A3:2 F3:2 A3:2 ' +
      'G3:2 B3:2 D4:2 F4:2 D4:2 B3:2 G3:2 B3:2'
    ),
    bass: parseTrack('C3:8 G2:8 A2:8 E2:8 F2:8 C3:8 G2:8 G2:8'),
    drums: '......h.......h.'.repeat(4),
  };

  // Dungeon 4 — "Below Zero", D minor dirge, 122 BPM, 4 bars
  const SONG_D4 = {
    bpm: 122, leadVol: 0.13, arpVol: 0.06,
    lead: parseTrack(
      'D5:4 F5:2 E5:2 D5:2 C#5:2 D5:4 ' +
      'A4:4 Bb4:2 A4:2 G4:2 F4:2 E4:4 ' +
      'F5:4 E5:2 D5:2 C#5:2 D5:2 E5:4 ' +
      'D5:8 C#5:4 D5:4'
    ),
    arp: parseTrack(
      'D4:2 F4:2 A4:2 F4:2 D4:2 F4:2 A4:2 F4:2 ' +
      'G3:2 Bb3:2 D4:2 Bb3:2 G3:2 Bb3:2 D4:2 Bb3:2 ' +
      'A3:2 C#4:2 E4:2 C#4:2 A3:2 C#4:2 E4:2 C#4:2 ' +
      'D4:2 F4:2 A4:2 F4:2 D4:2 F4:2 A4:2 F4:2'
    ),
    bass: parseTrack(
      'D2:8 D2:4 A2:4 ' +
      'G2:8 G2:4 D2:4 ' +
      'A2:8 A2:4 E2:4 ' +
      'D2:8 A2:4 D2:4'
    ),
    drums: 'K.....h.S.....h.'.repeat(3) + 'K.....h.S..S..S.',
  };

  // Dungeon 5 — "Barrow Hoedown", G major country, 132 BPM, 4 bars
  const SONG_D5 = {
    bpm: 132, leadVol: 0.13, arpVol: 0.07, bassVol: 0.36,
    lead: parseTrack(
      'G4:2 A4:2 B4:2 D5:2 B4:2 A4:2 G4:4 ' +
      'E5:2 D5:2 C5:2 E5:2 D5:2 C5:2 G4:4 ' +
      'G4:2 B4:2 D5:2 G5:2 E5:2 D5:2 B4:4 ' +
      'A4:2 B4:2 A4:2 F#4:2 D4:2 F#4:2 A4:4'
    ),
    arp: parseTrack(
      ('R:2 B3:2 '.repeat(4)) +
      ('R:2 E4:2 '.repeat(4)) +
      ('R:2 B3:2 '.repeat(4)) +
      ('R:2 F#4:2 '.repeat(4))
    ),
    bass: parseTrack(
      'G2:4 D3:4 G2:4 D3:4 ' +
      'C3:4 G3:4 C3:4 G3:4 ' +
      'G2:4 D3:4 G2:4 D3:4 ' +
      'D3:4 A3:4 D3:4 A2:4'
    ),
    drums: 'K.h.S.h.K.h.S.h.'.repeat(3) + 'K.h.S.h.K.h.SS.S',
  };

  // ============================================================
  // SEQUENCER — lookahead scheduler
  // ============================================================
  let curSong = null;
  let songStep = 0;          // next 16th step to schedule
  let nextStepTime = 0;      // audio-clock time of that step
  let timer = null;
  let songEvents = null;     // expanded per-channel events
  let songLen = 0;

  function expand(song) {
    const ev = { lead: [], arp: [], bass: [] };
    let maxLen = 0;
    for (const ch of ['lead', 'arp', 'bass']) {
      let t = 0;
      for (const n of song[ch]) {
        if (n.f > 0) ev[ch].push({ step: t, len: n.len, f: n.f });
        t += n.len;
      }
      maxLen = Math.max(maxLen, t);
    }
    maxLen = Math.max(maxLen, song.drums.length);
    return { ev, len: maxLen };
  }

  function playPulse(f, t, dur, wave, vol) {
    const o = ctx.createOscillator();
    if (wave === 'square') o.type = 'square';
    else o.setPeriodicWave(wave);
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur * 0.95);
    o.connect(g); g.connect(musicGain);
    o.start(t); o.stop(t + dur);
  }

  function playTri(f, t, dur, vol) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.setValueAtTime(vol, t + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(musicGain);
    o.start(t); o.stop(t + dur);
  }

  let noiseBuf = null;
  function getNoise() {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function playNoise(t, dur, vol, filterType, freq, dest) {
    const src = ctx.createBufferSource();
    src.buffer = getNoise();
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || musicGain);
    src.start(t); src.stop(t + dur + 0.02);
  }

  function playKick(t) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g); g.connect(musicGain);
    o.start(t); o.stop(t + 0.13);
  }

  function scheduleStep(step, t, stepDur) {
    const { ev } = songEvents;
    const lv = curSong.leadVol || 0.16, av = curSong.arpVol || 0.07, bv = curSong.bassVol || 0.34;
    for (const n of ev.lead) {
      if (n.step === step) playPulse(n.f, t, n.len * stepDur, 'square', lv);
    }
    for (const n of ev.arp) {
      if (n.step === step) playPulse(n.f, t, n.len * stepDur * 0.9, pulse25, av);
    }
    for (const n of ev.bass) {
      if (n.step === step) playTri(n.f, t, n.len * stepDur * 0.95, bv);
    }
    const d = curSong.drums[step % curSong.drums.length];
    if (d === 'K') playKick(t);
    else if (d === 'S') playNoise(t, 0.12, 0.22, 'highpass', 900);
    else if (d === 'h') playNoise(t, 0.035, 0.10, 'highpass', 6000);
  }

  function tick() {
    if (!curSong) return;
    const stepDur = 60 / curSong.bpm / 4;
    // If the tab was backgrounded, setInterval is throttled and nextStepTime can
    // fall seconds behind the audio clock. Without this resync the catch-up loop
    // would dump dozens of overlapping notes (a loud blip burst + CPU spike) the
    // instant the tab regains focus. Skip the gap and resume cleanly instead.
    if (nextStepTime < ctx.currentTime - 0.2) {
      nextStepTime = ctx.currentTime + 0.06;
    }
    while (nextStepTime < ctx.currentTime + 0.18) {
      scheduleStep(songStep % songLen, nextStepTime, stepDur);
      songStep++;
      nextStepTime += stepDur;
    }
  }

  const SONGS = {
    field: SONG_FIELD, boss: SONG_BOSS, title: SONG_TITLE, omega: SONG_OMEGA,
    d1: SONG_D1, d2: SONG_D2, d3: SONG_D3, d4: SONG_D4, d5: SONG_D5,
  };
  let curName = null;

  function playSong(name) {
    init();
    if (curName === name && timer) return;
    stopMusic();
    curName = name;
    curSong = SONGS[name] || SONG_FIELD;
    songEvents = expand(curSong);
    songLen = songEvents.len;
    songStep = 0;
    nextStepTime = ctx.currentTime + 0.06;
    timer = setInterval(tick, 50);
  }

  function stopMusic() {
    if (timer) { clearInterval(timer); timer = null; }
    curSong = null;
    curName = null;
  }

  // ============================================================
  // SFX
  // ============================================================
  function blip(f0, f1, dur, type, vol) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }

  const SFX = {
    shoot()   { blip(880, 220, 0.08, 'square', 0.07); },
    spread()  { blip(520, 140, 0.12, 'square', 0.09); },
    laser()   { blip(2200, 300, 0.16, 'sawtooth', 0.10); },
    missile() { blip(300, 700, 0.2, 'square', 0.07); if (ctx) playNoise(ctx.currentTime, 0.18, 0.06, 'bandpass', 1200, sfxGain); },
    wave()    { blip(340, 680, 0.14, 'triangle', 0.16); blip(170, 340, 0.14, 'square', 0.07); },
    enemyShoot() { blip(620, 180, 0.09, 'square', 0.05); },
    hit()     { blip(420, 120, 0.06, 'square', 0.08); },
    clink()   { blip(1500, 1200, 0.04, 'square', 0.06); },
    explode() {
      if (!ctx) return;
      const t = ctx.currentTime;
      playNoise(t, 0.35, 0.3, 'lowpass', 900, sfxGain);
      blip(220, 30, 0.3, 'triangle', 0.25);
    },
    bigExplode() {
      if (!ctx) return;
      const t = ctx.currentTime;
      playNoise(t, 0.7, 0.4, 'lowpass', 600, sfxGain);
      playNoise(t + 0.1, 0.6, 0.25, 'bandpass', 250, sfxGain);
      blip(160, 25, 0.5, 'triangle', 0.3);
    },
    mortarThunk() { blip(90, 280, 0.16, 'square', 0.11); if (ctx) playNoise(ctx.currentTime, 0.1, 0.08, 'lowpass', 480, sfxGain); },
    shieldBash() { blip(420, 80, 0.18, 'square', 0.16); if (ctx) playNoise(ctx.currentTime, 0.2, 0.24, 'lowpass', 700, sfxGain); },
    medicHeal() { blip(520, 900, 0.09, 'square', 0.045); },
    houndLunge() { blip(900, 1700, 0.05, 'square', 0.06); if (ctx) playNoise(ctx.currentTime, 0.06, 0.09, 'highpass', 3000, sfxGain); },
    burrowRumble() { if (ctx) playNoise(ctx.currentTime, 0.14, 0.05, 'lowpass', 180, sfxGain); },
    burrowSurface() { if (ctx) playNoise(ctx.currentTime, 0.22, 0.22, 'lowpass', 600, sfxGain); blip(180, 60, 0.2, 'triangle', 0.12); },
    foundryClank() { blip(160, 110, 0.07, 'square', 0.06); if (ctx) playNoise(ctx.currentTime, 0.05, 0.07, 'bandpass', 1400, sfxGain); },
    pylonZap() { blip(1400, 200, 0.16, 'sawtooth', 0.1); if (ctx) playNoise(ctx.currentTime, 0.14, 0.12, 'highpass', 2400, sfxGain); },
    depotCrack() { blip(300, 90, 0.12, 'square', 0.12); if (ctx) { playNoise(ctx.currentTime, 0.18, 0.16, 'lowpass', 1200, sfxGain); playNoise(ctx.currentTime + 0.04, 0.12, 0.1, 'highpass', 2000, sfxGain); } },
    radarPing() { blip(2100, 2500, 0.05, 'sine', 0.035); },
    commDown() { blip(1200, 120, 0.5, 'sawtooth', 0.12); if (ctx) playNoise(ctx.currentTime, 0.4, 0.16, 'lowpass', 700, sfxGain); },
    engineRumble() { if (ctx) playNoise(ctx.currentTime, 0.22, 0.045, 'lowpass', 120, sfxGain); },
    rotorThrum() { if (ctx) playNoise(ctx.currentTime, 0.07, 0.05, 'bandpass', 220, sfxGain); },
    rocketWhoosh() { blip(420, 980, 0.18, 'sawtooth', 0.08); if (ctx) playNoise(ctx.currentTime, 0.2, 0.08, 'bandpass', 1400, sfxGain); },
    cannonBoom() { blip(90, 28, 0.4, 'triangle', 0.3); if (ctx) playNoise(ctx.currentTime, 0.45, 0.3, 'lowpass', 380, sfxGain); },
    coverThud() { blip(220, 130, 0.05, 'square', 0.06); if (ctx) playNoise(ctx.currentTime, 0.05, 0.06, 'lowpass', 800, sfxGain); },
    coverBreak() { blip(300, 100, 0.12, 'square', 0.1); if (ctx) playNoise(ctx.currentTime, 0.16, 0.14, 'lowpass', 1400, sfxGain); },
    mineBeep() { blip(1900, 1900, 0.04, 'square', 0.05); },
    fenceZap() { blip(760, 180, 0.12, 'sawtooth', 0.07); if (ctx) playNoise(ctx.currentTime, 0.1, 0.05, 'highpass', 2000, sfxGain); },
    fireWhoosh() { blip(300, 1100, 0.22, 'sawtooth', 0.06); if (ctx) playNoise(ctx.currentTime, 0.3, 0.15, 'bandpass', 1000, sfxGain); },
    fireCrackle() { if (ctx) playNoise(ctx.currentTime, 0.05, 0.05, 'bandpass', 2600, sfxGain); },
    rainHiss(i) { if (ctx) playNoise(ctx.currentTime, 0.22, 0.02 + (i || 0) * 0.05, 'bandpass', 1600, sfxGain); },
    thunder() { if (ctx) { playNoise(ctx.currentTime, 0.8, 0.32, 'lowpass', 300, sfxGain); playNoise(ctx.currentTime + 0.14, 0.6, 0.2, 'lowpass', 150, sfxGain); } blip(70, 28, 0.7, 'triangle', 0.16); },
    hurt()    { blip(300, 80, 0.22, 'square', 0.14); if (ctx) playNoise(ctx.currentTime, 0.15, 0.12, 'highpass', 800, sfxGain); },
    pickup()  {
      if (!ctx) return;
      const t = ctx.currentTime;
      [660, 880, 1320].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t + i * 0.05);
        g.gain.linearRampToValueAtTime(0.09, t + i * 0.05 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.09);
        o.connect(g); g.connect(sfxGain);
        o.start(t + i * 0.05); o.stop(t + i * 0.05 + 0.1);
      });
    },
    weaponGet() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const notes = [523, 659, 784, 1046, 784, 1046, 1318];
      notes.forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
        const g = ctx.createGain();
        const st = t + i * 0.09;
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(0.12, st + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.15);
        o.connect(g); g.connect(sfxGain);
        o.start(st); o.stop(st + 0.16);
      });
    },
    switchWeapon() { blip(700, 1100, 0.05, 'square', 0.07); },
    menuMove()   { blip(620, 880, 0.04, 'square', 0.05); },
    menuSelect() { blip(880, 1320, 0.07, 'square', 0.08); blip(440, 660, 0.07, 'triangle', 0.08); },
    menuBack()   { blip(660, 330, 0.07, 'square', 0.06); },
    type()       { blip(1000 + Math.random() * 400, 900, 0.02, 'square', 0.025); },
    dash()       { if (ctx) playNoise(ctx.currentTime, 0.16, 0.12, 'bandpass', 2200, sfxGain); blip(300, 700, 0.1, 'triangle', 0.08); },
    chargeTick(lvl) { blip(500 + lvl * 350, 700 + lvl * 350, 0.06, 'square', 0.05); },
    chargeFull() { blip(1100, 1760, 0.12, 'square', 0.08); },
    chargeShot() { blip(950, 120, 0.3, 'square', 0.16); if (ctx) playNoise(ctx.currentTime, 0.2, 0.14, 'bandpass', 900, sfxGain); },
    checkpoint() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [523, 659, 784].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t + i * 0.07);
        g.gain.linearRampToValueAtTime(0.09, t + i * 0.07 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.14);
        o.connect(g); g.connect(sfxGain);
        o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.15);
      });
    },
    oneUp() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [660, 784, 880, 1046, 1318].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t + i * 0.06);
        g.gain.linearRampToValueAtTime(0.1, t + i * 0.06 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.1);
        o.connect(g); g.connect(sfxGain);
        o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.11);
      });
    },
    continueBeep(last) { blip(last ? 880 : 440, last ? 880 : 440, 0.1, 'square', 0.1); },
    lowHp() { blip(880, 850, 0.07, 'square', 0.06); },
    turretPop() { blip(220, 480, 0.1, 'square', 0.08); },
    portal() {
      blip(900, 120, 0.3, 'triangle', 0.16);
      blip(150, 1100, 0.35, 'square', 0.06);
      if (ctx) playNoise(ctx.currentTime, 0.3, 0.08, 'bandpass', 600, sfxGain);
    },
    buzzerBeep() { blip(1320, 1280, 0.05, 'square', 0.04); },
    gameOverSting() {
      if (!ctx) return;
      const t = ctx.currentTime + 0.1;
      const seq = [[392, 0.3], [311, 0.3], [262, 0.3], [196, 0.8]];
      let acc = 0;
      seq.forEach(([f, d]) => {
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
        const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f / 2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t + acc);
        g.gain.linearRampToValueAtTime(0.11, t + acc + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + acc + d);
        o.connect(g); o2.connect(g); g.connect(sfxGain);
        o.start(t + acc); o.stop(t + acc + d + 0.02);
        o2.start(t + acc); o2.stop(t + acc + d + 0.02);
        acc += d * 0.9;
      });
    },
    bossAlarm() {
      if (!ctx) return;
      const t = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const o = ctx.createOscillator(); o.type = 'square';
        o.frequency.setValueAtTime(440, t + i * 0.35);
        o.frequency.linearRampToValueAtTime(880, t + i * 0.35 + 0.3);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.1, t + i * 0.35);
        g.gain.setValueAtTime(0.1, t + i * 0.35 + 0.28);
        g.gain.linearRampToValueAtTime(0, t + i * 0.35 + 0.33);
        o.connect(g); g.connect(sfxGain);
        o.start(t + i * 0.35); o.stop(t + i * 0.35 + 0.34);
      }
    },
    omegaKlaxon() {
      if (!ctx) return;
      const t = ctx.currentTime;
      for (let i = 0; i < 2; i++) { // two-tone red-alert wail
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(300, t + i * 0.5);
        o.frequency.linearRampToValueAtTime(760, t + i * 0.5 + 0.25);
        o.frequency.linearRampToValueAtTime(300, t + i * 0.5 + 0.5);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.12, t + i * 0.5);
        g.gain.linearRampToValueAtTime(0, t + i * 0.5 + 0.48);
        o.connect(g); g.connect(sfxGain);
        o.start(t + i * 0.5); o.stop(t + i * 0.5 + 0.5);
      }
    },
    omegaRoar() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 1.1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.34, t); g.gain.linearRampToValueAtTime(0, t + 1.2);
      o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 1.2);
      playNoise(t, 1.1, 0.3, 'lowpass', 320, sfxGain);
    },
    victory() {
      if (!ctx) return;
      stopMusic();
      const t = ctx.currentTime + 0.1;
      const seq = [[523, 0.12], [659, 0.12], [784, 0.12], [1046, 0.35], [784, 0.12], [1046, 0.6]];
      let acc = 0;
      seq.forEach(([f, d]) => {
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
        const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f / 2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t + acc);
        g.gain.linearRampToValueAtTime(0.13, t + acc + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + acc + d);
        o.connect(g); o2.connect(g); g.connect(sfxGain);
        o.start(t + acc); o.stop(t + acc + d + 0.02);
        o2.start(t + acc); o2.stop(t + acc + d + 0.02);
        acc += d;
      });
    },
  };

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.55;
    return muted;
  }

  return { init, playSong, stopMusic, toggleMute, setVolumes, SFX, get muted() { return muted; } };
})();
