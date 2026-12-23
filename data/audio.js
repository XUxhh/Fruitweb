/* 果物奇观 · 背景音乐
   右上角音乐按钮：点击播放/暂停；悬停滑出音量滑块。
   优先播放真实音频 audio/<地区>.mp3；找不到文件则回退 Web Audio 合成氛围音。
   暴露 window.Music 接口，供「大洲按键」在点击时直接切换并播放对应地区音乐：
     Music.play(region)   —— 切到某地区并开始播放
     Music.toggle()       —— 播放/暂停
     Music.stop()         —— 暂停
     Music.isPlaying()    —— 是否正在播放
   地区命名见 audio/README.md。 */
(function () {
  "use strict";
  if (document.getElementById("musicCtl")) return;

  // ---------- 注入样式 ----------
  var style = document.createElement("style");
  style.textContent = [
    '.music-ctl{position:fixed;top:15px;right:76px;z-index:70;display:flex;align-items:center;gap:8px;}',
    '.page-fruit .music-ctl{right:124px;}',
    '.music-ctl__btn{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;cursor:pointer;border:1px solid rgba(69,118,53,.28);background:rgba(255,255,255,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#457635;box-shadow:0 6px 18px rgba(90,92,66,.16);transition:transform .25s cubic-bezier(.22,1,.36,1),background .25s,color .25s,border-color .25s;}',
    '.music-ctl__btn:hover{transform:translateY(-2px);}',
    '.music-ctl__btn.on{background:#6B9136;color:#F8EBBD;border-color:#6B9136;}',
    '.music-ctl__btn svg{width:20px;height:20px;display:block;}',
    '.music-ctl__btn .eq{display:none;}',
    '.music-ctl__btn.on .eq{display:block;}',
    '.music-ctl__btn.on .note{display:none;}',
    '.music-ctl__vol{width:0;overflow:hidden;opacity:0;transition:width .4s cubic-bezier(.2,.7,.2,1),opacity .3s;}',
    '.music-ctl__vol-inner{display:flex;align-items:center;gap:10px;height:40px;padding:0 16px;background:rgba(255,255,255,.86);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.9);border-radius:20px;box-shadow:0 6px 18px rgba(90,92,66,.16);}',
    '.music-ctl:hover .music-ctl__vol,.music-ctl:focus-within .music-ctl__vol{width:160px;opacity:1;}',
    '.music-ctl__range{-webkit-appearance:none;appearance:none;width:90px;height:4px;border-radius:2px;background:rgba(69,118,53,.16);outline:none;cursor:pointer;}',
    '.music-ctl__range::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;border:2px solid #6B9136;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.18);}',
    '.music-ctl__range::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#fff;border:2px solid #6B9136;cursor:pointer;}',
    '.music-ctl__pct{font-family:"Newsreader",serif;font-size:12px;color:#8A7F6B;width:28px;text-align:right;}',
    '@media(max-width:560px){.music-ctl{right:72px;}.page-fruit .music-ctl{right:118px;}}'
  ].join("\n");
  document.head.appendChild(style);

  // ---------- 注入 UI ----------
  var ctl = document.createElement("div");
  ctl.className = "music-ctl";
  ctl.id = "musicCtl";
  ctl.innerHTML =
    '<div class="music-ctl__vol">' +
      '<div class="music-ctl__vol-inner">' +
        '<input class="music-ctl__range" id="musicVol" type="range" min="0" max="100" value="55" aria-label="音乐音量">' +
        '<span class="music-ctl__pct" id="musicVolLabel">55</span>' +
      '</div>' +
    '</div>' +
    '<button class="music-ctl__btn" id="musicBtn" type="button" aria-label="播放 / 暂停背景音乐" aria-pressed="false">' +
      '<svg class="note" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>' +
      '<svg class="eq" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="12" width="3" height="7" rx="1.5"/><rect x="10" y="8" width="3" height="11" rx="1.5"/><rect x="16" y="10" width="3" height="9" rx="1.5"/></svg>' +
    '</button>';
  document.body.appendChild(ctl);

  // ---------- 状态 ----------
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, filter = null;
  var playing = false, timer = null, nextTime = 0, chordIdx = 0;
  var vol = 0.55;
  var audioEl = null, usingAudio = false, audioResolved = false;
  var currentRegion = window.PAGE_REGION || "main";

  var CHORDS = [
    [261.63, 329.63, 392.00, 493.88],
    [220.00, 261.63, 329.63, 392.00],
    [174.61, 220.00, 261.63, 349.23],
    [196.00, 246.94, 293.66, 392.00]
  ];
  var CHORD_DUR = 8;

  var btn = document.getElementById("musicBtn");
  var range = document.getElementById("musicVol");
  var label = document.getElementById("musicVolLabel");

  // ---------- 合成音引擎（兜底） ----------
  function ensureCtx() {
    if (ctx) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1000;
    filter.Q.value = 0.35;
    filter.connect(master);
  }

  function pluck(t, freq) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.detune.value = (Math.random() - 0.5) * 4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    osc.connect(g);
    g.connect(filter);
    osc.start(t);
    osc.stop(t + 1.9);
  }

  function scheduleChord(t) {
    var chord = CHORDS[chordIdx % CHORDS.length];
    chordIdx++;
    for (var i = 0; i < chord.length; i++) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.value = chord[i];
      osc.detune.value = (Math.random() - 0.5) * 7;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.1, t + 2.6);
      g.gain.setValueAtTime(0.1, t + CHORD_DUR - 1.6);
      g.gain.linearRampToValueAtTime(0, t + CHORD_DUR);
      osc.connect(g);
      g.connect(filter);
      osc.start(t);
      osc.stop(t + CHORD_DUR + 0.2);
    }
    var arp = [chord[3] * 2, chord[2] * 2, chord[3] * 2, chord[1] * 2, chord[3] * 2, chord[2] * 2];
    for (var j = 0; j < arp.length; j++) {
      pluck(t + 0.4 + j * 1.2, arp[j]);
    }
  }

  function scheduler() {
    while (nextTime < ctx.currentTime + 1.0) {
      scheduleChord(nextTime);
      nextTime += CHORD_DUR;
    }
  }

  function startSynth() {
    ensureCtx();
    if (ctx.state === "suspended") ctx.resume();
    usingAudio = false;
    chordIdx = 0;
    nextTime = ctx.currentTime + 0.1;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(vol * 0.5, ctx.currentTime, 0.7);
    scheduler();
    if (timer) clearInterval(timer);
    timer = setInterval(scheduler, 800);
  }

  function stopSynth() {
    if (!ctx) return;
    if (timer) { clearInterval(timer); timer = null; }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
  }

  // ---------- 真实音频引擎 ----------
  function getAudioEl() {
    if (audioEl) return audioEl;
    audioEl = new Audio();
    audioEl.loop = true;
    audioEl.preload = "auto";
    audioEl.src = "audio/" + currentRegion + ".mp3";
    audioEl.addEventListener("error", function () {
      if (!audioResolved) {
        audioResolved = true;
        usingAudio = false;
        if (playing) startSynth();
      }
    });
    audioEl.addEventListener("playing", function () {
      audioResolved = true;
      usingAudio = true;
      audioEl.volume = vol * 0.6;
    });
    return audioEl;
  }

  function setVol(v) {
    vol = v;
    label.textContent = Math.round(v * 100);
    if (audioEl) audioEl.volume = v * 0.6;
    if (ctx && usingAudio === false && playing) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.2);
    }
  }

  function start(region) {
    // 未显式指定地区时，读取页面当前地区（如水果详情页的水果所在大洲）
    if (!region) region = window.PAGE_REGION || "main";
    // 切换地区：先停掉旧音源，再换新曲
    if (region && region !== currentRegion) {
      if (playing) {
        if (usingAudio && audioEl) { audioEl.pause(); }
        else { stopSynth(); }
      }
      currentRegion = region;
      getAudioEl().src = "audio/" + region + ".mp3";
      audioResolved = false;
      usingAudio = false;
    }
    if (playing && !region) return;
    playing = true;
    setUI(true);
    if (!audioResolved) {
      getAudioEl().play().catch(function () {
        audioResolved = true;
        usingAudio = false;
        startSynth();
      });
    } else if (usingAudio) {
      audioEl.play();
    } else {
      startSynth();
    }
  }

  function stop() {
    if (!playing) return;
    playing = false;
    setUI(false);
    if (usingAudio && audioEl) { audioEl.pause(); }
    else { stopSynth(); }
  }

  function setUI(on) {
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  btn.addEventListener("click", function () {
    if (playing) { stop(); }
    else { start(); }
  });

  range.addEventListener("input", function () {
    setVol(parseFloat(range.value) / 100);
  });

  // ---------- 全局接口（供大洲按键调用） ----------
  window.Music = {
    play: function (region) { start(region || currentRegion); },
    toggle: function () { if (playing) stop(); else start(); },
    stop: function () { stop(); },
    isPlaying: function () { return playing; }
  };

  // ---------- 点击水果卡片跳转时，自动在详情页播放对应音乐 ----------
  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var buf = ctx.createBuffer(1, 1, 22050);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      if (ctx.resume) ctx.resume();
      setTimeout(function () { try { ctx.close(); } catch (err) {} }, 200);
    } catch (err) {}
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[href*="fruit.html"], a[href*="index.html"]') : null;
    if (a) {
      try { sessionStorage.setItem("fruitweb_music_play", "1"); } catch (err) {}
      unlockAudio();
    }
  }, true);

  // 从首页/图鉴点进水果详情页时，尝试自动开始播放（受浏览器自动播放策略约束）
  try {
    if (sessionStorage.getItem("fruitweb_music_play")) {
      sessionStorage.removeItem("fruitweb_music_play");
      setTimeout(function () { start(); }, 250);
    }
  } catch (err) {}
})();
