const portfolioMusic = (() => {
  const music = new Audio();
  music.preload = "none";
  music.src = "assets/portfolio-music.m4a";
  music.loop = true;
  music.volume = 0;

  const foreground = new Set();
  let enabled = true;
  let entered = false;
  let animation = 0;
  let resumeTimer;
  let targetVolume = 0;
  let control;
  let animateWave;
  let waveFrame;
  let audioContext;
  let pageSuspended = false;
  let lastNote = 0;
  const pitches = [349.23, 392, 440, 466.16, 523.25, 587.33, 659.25];
  const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function refresh() {
    if (!control?.isConnected) return;
    control.setAttribute("aria-pressed", String(!enabled));
    control.setAttribute("aria-label", enabled ? "Couper la musique" : "Activer la musique");
    control.toggleAttribute("data-playing", enabled && !music.paused && targetVolume > 0);
    animateWave?.();
  }

  function fade(target, duration = target ? 680 : 420) {
    cancelAnimationFrame(animation);
    targetVolume = target;
    const initial = music.volume;
    const start = performance.now();
    if (!duration) music.volume = target;
    if (target && music.paused) music.play().catch(refresh);
    refresh();
    if (!duration) { if (!target) music.pause(); return; }
    if (music.paused && !target) { music.volume = 0; return; }
    function step(now) {
      const progress = document.hidden ? 1 : Math.min(1, (now - start) / duration);
      const ease = progress * progress * (3 - 2 * progress);
      music.volume = initial + (target - initial) * ease;
      if (progress < 1) animation = requestAnimationFrame(step);
      else if (!target) music.pause();
    }
    if (document.hidden) step(start);
    else animation = requestAnimationFrame(step);
  }

  function sync(delay = false) {
    clearTimeout(resumeTimer);
    if (document.hidden || pageSuspended) {
      fade(0, 0);
      return;
    }
    if (!entered || !enabled || foreground.size) {
      if (targetVolume || !music.paused) fade(0);
      else refresh();
    } else if (delay) {
      resumeTimer = setTimeout(() => sync(), 210);
    } else if (!targetVolume || music.paused) fade(.34);
  }

  function mediaChanged(event) {
    const media = event.target;
    if (!(media instanceof HTMLMediaElement)) return;
    const before = foreground.size;
    if (media.isConnected && !media.paused && !media.ended && !media.error) foreground.add(media);
    else foreground.delete(media);
    if (Boolean(before) !== Boolean(foreground.size)) sync(!foreground.size);
  }
  for (const event of ["play", "playing", "pause", "ended", "error", "emptied"]) {
    document.addEventListener(event, mediaChanged, true);
  }
  new MutationObserver(() => {
    if (!foreground.size) return;
    for (const media of foreground) {
      if (!media.isConnected) foreground.delete(media);
    }
    if (!foreground.size) sync(true);
  }).observe(document.body, {childList: true, subtree: true});

  function unlockCue() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!audioContext && AudioContext) {
      try { audioContext = new AudioContext(); } catch {}
    }
    if (audioContext?.state === "suspended") audioContext.resume().catch(() => {});
  }

  function hover(index) {
    if (!audioContext || audioContext.state !== "running" || document.hidden) return;
    const now = audioContext.currentTime;
    if (now - lastNote < .065) return;
    lastNote = now;
    const note = audioContext.createOscillator();
    const gain = audioContext.createGain();
    note.frequency.setValueAtTime(pitches[index], now);
    note.frequency.exponentialRampToValueAtTime(pitches[index] * 1.025, now + .135);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.112, now + .019);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .245);
    note.connect(gain);
    gain.connect(audioContext.destination);
    note.onended = () => { note.disconnect(); gain.disconnect(); };
    note.start();
    note.stop(now + .25);
  }

  function bindWave(button) {
    const path = button.querySelector("path");
    if (!path) return;
    let amplitude = 4.8;
    let last;
    let phase = 0;
    function drawWave(now) {
      waveFrame = undefined;
      if (!button.isConnected) return;
      const muted = button.getAttribute("aria-pressed") === "true";
      const advancing = button.hasAttribute("data-playing") && !calmMotion.matches;
      const elapsed = last === undefined ? 16 : Math.min(40, now - last);
      last = now;
      const target = muted ? 0 : 4.8;
      amplitude += (target - amplitude) * (1 - Math.exp(-elapsed / 57));
      const settling = Math.abs(amplitude - target) >= .035;
      if (advancing) phase += elapsed * .006;
      if (!settling) amplitude = target;
      if (muted && !settling) {
        path.setAttribute("d", "M3 16H29");
        last = undefined;
        return;
      }
      const points = [];
      for (let step = 0; step <= 26; step++) {
        const t = step / 26;
        const wave = amplitude * Math.sin(Math.PI * t) * Math.sin(t * Math.PI * 3.5 - phase);
        points.push(`${3 + step} ${(16 + wave).toFixed(2)}`);
      }
      path.setAttribute("d", `M${points.join("L")}`);
      if (advancing || settling) animateWave();
      else last = undefined;
    }
    animateWave = () => {
      if (waveFrame === undefined) waveFrame = requestAnimationFrame(drawWave);
    };
    button.addEventListener("mouseenter", () => {
      button.setAttribute("data-hovering", "");
      animateWave();
    });
    button.addEventListener("mouseleave", () => {
      button.removeAttribute("data-hovering");
      animateWave();
    });
    for (const event of ["focus", "blur"]) button.addEventListener(event, animateWave);
  }

  document.addEventListener("visibilitychange", () => sync());
  window.addEventListener("pagehide", () => {
    pageSuspended = true;
    sync();
  });
  window.addEventListener("pageshow", () => {
    pageSuspended = false;
    sync();
  });
  music.addEventListener("play", () => {
    if (document.hidden || pageSuspended) music.pause();
  });
  for (const event of ["playing", "pause", "error"]) music.addEventListener(event, refresh);
  return {
    hover,
    prepare() {
      if (enabled && music.preload === "none") {
        music.preload = "metadata";
        music.load();
      }
    },
    start() {
      entered = true;
      if (enabled && !foreground.size && !document.hidden && !pageSuspended) fade(.34, 0);
      unlockCue();
    },
    bind(button) {
      control = button;
      bindWave(button);
      refresh();
      button.addEventListener("click", () => {
        unlockCue();
        if (enabled && entered && music.paused && !foreground.size && targetVolume > 0) {
          fade(.34);
          return;
        }
        enabled = !enabled;
        entered = true;
        sync();
      });
    },
    unbind() {
      cancelAnimationFrame(waveFrame);
      waveFrame = animateWave = control = undefined;
    }
  };
})();
