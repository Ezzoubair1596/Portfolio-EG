function mediaIcon(name) {
  const paths = {
    play: '<path d="M9 5.5 19 12 9 18.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 6v12m8-12v12" stroke-width="3.5"/>',
    volume: '<path d="M3 10h4l5-4v12l-5-4H3zM15 8.5a5 5 0 0 1 0 7m2.8-9.8a9 9 0 0 1 0 12.6"/>',
    muted: '<path d="M3 10h4l5-4v12l-5-4H3zM16 9l5 6m0-6-5 6"/>',
    expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    contract: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
    left: '<path d="m14.5 5-7 7 7 7"/>',
    right: '<path d="m9.5 5 7 7-7 7"/>'
  };
  return `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

function filmPlayerMarkup(src, poster, label, vertical = false, portraitFeature = false, preload = "metadata") {
  return `<div class="film-player${vertical ? " film-player-portrait" : ""}${portraitFeature ? " film-player-portrait-feature" : ""}" role="group" aria-label="Lecteur vidéo">
    <div class="film-surface">
      <video controls playsinline webkit-playsinline preload="${preload}"${src ? ` src="${src}"` : ""}${poster ? ` poster="${poster}"` : ""} aria-label="${label}"></video>
      <div class="film-loader" role="status" aria-label="Chargement de la vidéo" hidden><img src="assets/eg-spine.webp" alt=""></div>
      <button class="film-start" type="button" data-film-play aria-label="Lire la vidéo" hidden>${mediaIcon("play")}</button>
      <div class="film-transport" hidden>
        <input class="film-scrub" type="range" min="0" max="0" step="0.05" value="0" aria-label="Position dans la vidéo">
        <div class="film-tools">
          <button type="button" class="film-toggle" data-film-play aria-label="Lire la vidéo">${mediaIcon("play")}</button>
          <span class="film-time"><span data-elapsed>0:00</span><span class="film-time-separator"> / </span><span data-total>–:––</span></span>
          <div class="film-level">
            <button type="button" data-film-mute aria-label="Couper le son">${mediaIcon("volume")}</button>
            <input class="film-volume" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume de la vidéo">
          </div>
          <button type="button" data-film-full aria-label="Plein écran">${mediaIcon("expand")}</button>
        </div>
      </div>
    </div>
  </div>`;
}

function mountFilmPlayer(root, {coverFade = false, fallbackSource} = {}) {
  const player = root.querySelector(".film-player");
  if (!player) return;
  const surface = player.querySelector(".film-surface");
  const video = player.querySelector("video");
  const controls = player.querySelector(".film-transport");
  const start = player.querySelector(".film-start");
  const loader = player.querySelector(".film-loader");
  const toggle = player.querySelector(".film-toggle");
  const mute = player.querySelector("[data-film-mute]");
  const full = player.querySelector("[data-film-full]");
  const seek = player.querySelector(".film-scrub");
  const volume = player.querySelector(".film-volume");
  const elapsed = player.querySelector("[data-elapsed]");
  const total = player.querySelector("[data-total]");
  let idle;
  let loadingTimer;
  let dragging = false;
  let priorVolume = 1;
  let changingFullscreen = false;
  let orientationLocked = false;
  const portraitPlayer = player.classList.contains("film-player-portrait");
  let phoneSession = null;
  const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const phoneViewport = () => appleTouch || matchMedia("(max-width: 680px)").matches ||
    ((navigator.maxTouchPoints > 0 || matchMedia("(any-pointer: coarse)").matches) &&
      Math.min(screen.width, screen.height, innerWidth, innerHeight) <= 680);

  function syncOrientation() {
    const portraitVideo = video.videoWidth && video.videoHeight ? video.videoHeight > video.videoWidth : portraitPlayer;
    player.toggleAttribute("data-film-landscape", !portraitVideo && player.hasAttribute("data-phone-fullscreen"));
  }

  const format = value => {
    const seconds = Math.floor(value || 0);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };
  function label(button, title, icon) {
    button.setAttribute("aria-label", title);
    button.title = title;
    if (icon && button.dataset.icon !== icon) {
      button.innerHTML = mediaIcon(icon);
      button.dataset.icon = icon;
    }
  }
  function wake() {
    player.removeAttribute("data-idle");
    clearTimeout(idle);
    if (!video.paused && !dragging) idle = setTimeout(() => player.setAttribute("data-idle", ""), 2300);
  }
  function syncPlayback() {
    const playing = !video.paused && !video.ended;
    player.toggleAttribute("data-playing", playing);
    label(toggle, playing ? "Mettre en pause" : "Lire la vidéo", playing ? "pause" : "play");
    start.hidden = playing;
    wake();
  }
  function syncTime() {
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const time = video.currentTime || 0;
    seek.max = String(duration);
    seek.disabled = duration <= 0;
    if (!dragging) {
      seek.value = String(time);
      elapsed.textContent = format(time);
    }
    const scrubTime=Number(seek.value);
    seek.style.setProperty("--fill", `${duration ? 100 * scrubTime / duration : 0}%`);
    total.textContent = duration ? format(duration) : "–:––";
    seek.setAttribute("aria-valuetext", `${format(scrubTime)} sur ${format(duration)}`);
  }
  function syncVolume() {
    const silent = video.muted || video.volume === 0;
    label(mute, silent ? "Rétablir le son" : "Couper le son", silent ? "muted" : "volume");
    mute.setAttribute("aria-pressed", String(silent));
    volume.value = String(video.muted ? 0 : video.volume);
    volume.style.setProperty("--fill", `${100 * Number(volume.value)}%`);
  }
  function syncFull() {
    const native = document.fullscreenElement === player;
    const active = native || player.hasAttribute("data-film-immersive") || video.webkitDisplayingFullscreen;
    if (!native && orientationLocked) {
      orientationLocked = false;
      screen.orientation?.unlock?.();
    }
    if (!active && !phoneSession) player.removeAttribute("data-phone-fullscreen");
    syncOrientation();
    label(full, active ? "Quitter le plein écran" : "Plein écran", active ? "contract" : "expand");
    full.setAttribute("aria-pressed", String(Boolean(active)));
    wake();
  }

  // Keep the phone's viewing session independent of native fullscreen. Some
  // browsers leave the top layer before reporting their new orientation.
  function startPhoneSession() {
    const dialog = player.closest("dialog");
    const viewport = window.visualViewport;
    const dynamicHeight = window.CSS?.supports("height", "100dvh");
    const hosts = [];
    let exitTimer, settleTimer;
    let portrait = innerHeight > innerWidth;
    let lastTurn = -Infinity;
    let native = false;
    const session = { enterInline, stop, onNativeChange };
    phoneSession = session;
    player.setAttribute("data-phone-fullscreen", "");
    syncOrientation();

    function fit() {
      // Let CSS handle both axes during a turn. Only older WebViews need a
      // measured height because their vh also includes the browser bars.
      if (!dynamicHeight && player.hasAttribute("data-film-immersive")) {
        player.style.setProperty("--film-h", (viewport?.height || innerHeight) + "px");
      }
    }
    function update(event) {
      const nowPortrait = innerHeight > innerWidth;
      if (nowPortrait !== portrait || event?.type === "orientationchange" || event?.type === "change") {
        portrait = nowPortrait;
        lastTurn = performance.now();
        clearTimeout(exitTimer);
        wake();
      }
      if (!dynamicHeight) {
        fit();
        clearTimeout(settleTimer);
        settleTimer = setTimeout(fit, 350);
      }
      if (player.hasAttribute("popover") && !player.matches(":popover-open")) enterInline();
    }
    function enterInline() {
      if (phoneSession !== session || !player.isConnected) return;
      player.setAttribute("data-film-immersive", "");
      if (player.showPopover && !hosts.length) {
        player.setAttribute("popover", "manual");
        try { player.showPopover(); }
        catch { player.removeAttribute("popover"); }
      }
      // Without a top layer, a transformed ancestor would clip position:fixed.
      if (!player.hasAttribute("popover") && !hosts.length) {
        for (let node = player.parentElement; node; node = node.parentElement) {
          node.setAttribute("data-film-host", "");
          hosts.push(node);
          if (node === dialog || node === document.body) break;
        }
      }
      fit();
      full.focus({preventScroll:true});
      syncFull();
    }
    function onNativeChange() {
      if (document.fullscreenElement === player) { native = true; return; }
      if (!native) return;
      native = false;
      if (!player.isConnected || document.fullscreenElement) { stop(); return; }
      update();
      enterInline();
      // Give a pending orientation event a chance to arrive. A normal system
      // exit without a turn should still return to the inline preview.
      if (performance.now() - lastTurn > 750) exitTimer = setTimeout(stop, 500);
    }
    function stop() {
      if (phoneSession !== session) return;
      phoneSession = null;
      observer.disconnect();
      clearTimeout(exitTimer);
      clearTimeout(settleTimer);
      for (const [target, type, handler] of listeners) target?.removeEventListener?.(type, handler);
      if (player.hasAttribute("popover")) {
        try { player.hidePopover(); } catch {}
        player.removeAttribute("popover");
      }
      for (const host of hosts) host.removeAttribute("data-film-host");
      player.removeAttribute("data-film-immersive");
      player.removeAttribute("data-phone-fullscreen");
      player.style.removeProperty("--film-h");
      syncFull();
    }
    const listeners = [
      [window, "resize", update], [window, "orientationchange", update],
      [screen.orientation, "change", update], [viewport, "resize", update],
      [video, "webkitendfullscreen", update], [player, "toggle", update],
      [player, "fullscreenchange", onNativeChange],
      [dialog, "close", stop]
    ];
    for (const [target, type, handler] of listeners) target?.addEventListener?.(type, handler);
    const observer = new MutationObserver(() => {
      if (!player.isConnected || (dialog && !dialog.open)) stop();
    });
    for (let node = player.parentElement; node; node = node.parentElement) {
      observer.observe(node, {childList:true});
    }
    return session;
  }

  async function toggleFull() {
    if (changingFullscreen) return;
    changingFullscreen = true;
    try {
      if (document.fullscreenElement === player) {
        phoneSession?.stop();
        await document.exitFullscreen();
      } else if (phoneSession) phoneSession.stop();
      else if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen?.();
      else {
        const session = phoneViewport() ? startPhoneSession() : null;
        // On iOS keep playsinline and the same video element throughout a turn.
        if (!appleTouch && document.fullscreenEnabled && player.requestFullscreen) {
          try { await player.requestFullscreen(); } catch {}
        }
        if (document.fullscreenElement === player) {
          session?.onNativeChange();
          if (player.hasAttribute("data-film-landscape") && screen.orientation?.lock) {
            screen.orientation.lock("landscape").then(() => {
              if (document.fullscreenElement === player) orientationLocked = true;
              else screen.orientation.unlock?.();
            }).catch(() => {});
          }
        } else if (session) session.enterInline();
        else if (video.webkitEnterFullscreen) {
          try { video.webkitEnterFullscreen(); } catch {}
        }
      }
    } finally {
      changingFullscreen = false;
      syncFull();
    }
  }
  function clearLoading() {
    clearTimeout(loadingTimer);
    loadingTimer = undefined;
    loader.hidden = true;
  }
  function showLoading() {
    if (video.paused || loadingTimer !== undefined || !loader.hidden) return;
    loadingTimer = setTimeout(() => {
      loadingTimer = undefined;
      if (player.isConnected && !video.paused && video.readyState < 3) loader.hidden = false;
    }, 1000);
  }
  video.addEventListener("play", () => { if (video.readyState < 3) showLoading(); });
  for (const event of ["waiting", "stalled", "seeking"]) video.addEventListener(event, showLoading);
  for (const event of ["canplay", "playing", "seeked", "pause", "ended", "error", "emptied"]) {
    video.addEventListener(event, clearLoading);
  }

  function togglePlay() {
    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0;
      video.play().catch(syncPlayback);
    } else video.pause();
    wake();
  }
  function toggleMute() {
    if (video.volume === 0) video.volume = priorVolume || 1;
    else priorVolume = video.volume;
    video.muted = Number(volume.value) > 0;
    syncVolume();
  }
  if (coverFade && video.getAttribute("poster")) {
    const cover = document.createElement("img");
    cover.className = "film-playback-cover";
    cover.alt = "";
    cover.setAttribute("aria-hidden", "true");
    cover.draggable = false;
    cover.src = video.getAttribute("poster");
    surface.append(cover);
    player.setAttribute("data-cover-visible", "");

    let frame;
    video.addEventListener("playing", () => {
      if (frame !== undefined || !player.hasAttribute("data-cover-visible")) return;
      const reveal = () => {
        frame = undefined;
        if (!video.paused && video.readyState >= 2) player.removeAttribute("data-cover-visible");
      };
      if (video.requestVideoFrameCallback) frame = video.requestVideoFrameCallback(reveal);
      else reveal();
    });
    video.addEventListener("emptied", () => {
      if (frame !== undefined) video.cancelVideoFrameCallback(frame);
      frame = undefined;
      player.toggleAttribute("data-cover-visible", !player.hasAttribute("data-has-frame"));
    });
  }

  [start, toggle].forEach(node => node.addEventListener("click", togglePlay));
  let tapTimer, tapSide, feedback;
  function cancelTap() {
    clearTimeout(tapTimer);
    tapTimer = 0;
  }
  video.addEventListener('emptied', cancelTap);
  video.addEventListener('click', event => {
    if (!phoneViewport() || (!event.detail && event.pointerType !== 'touch')) {
      cancelTap();
      togglePlay();
      return;
    }
    // offsetX follows the local video axis even on a rotated film surface.
    const position = event.offsetX / video.clientWidth;
    const side = position < .44 ? -1 : position > .56 ? 1 : 0;
    if (!side) { cancelTap(); togglePlay(); return; }
    if (tapTimer && tapSide === side) {
      cancelTap();
      seekMediaBy(video, side * 5);
      syncTime();
      wake();
      if (!feedback) {
        feedback = document.createElement('span');
        feedback.className = 'film-jump-feedback';
        feedback.setAttribute('aria-hidden','true');
        video.parentElement.append(feedback);
      }
      feedback.textContent = side > 0 ? '+5 s' : '−5 s';
      feedback.style.left = side > 0 ? '76%' : '24%';
      feedback.getAnimations().forEach(a => a.cancel());
      feedback.animate([{opacity:1},{opacity:1,offset:.48},{opacity:0}], {duration:560});
      return;
    }
    cancelTap();
    tapSide = side;
    tapTimer = setTimeout(() => {
      tapTimer = 0;
      if (player.isConnected && player.getClientRects().length) togglePlay();
    }, 285);
  });
  video.addEventListener("playing", () => player.setAttribute("data-has-frame", ""), { once: true });
  for (const event of ["play", "pause", "ended"]) video.addEventListener(event, syncPlayback);
  for (const event of ["durationchange", "loadedmetadata", "timeupdate", "seeked"]) video.addEventListener(event, syncTime);
  video.addEventListener("volumechange", syncVolume);
  function seekToInput() {
    if (Number.isFinite(video.duration)) video.currentTime = Number(seek.value);
    syncTime();
  }
  seek.addEventListener("input", () => {
    if (!dragging) seekToInput();
    else {
      elapsed.textContent = format(Number(seek.value));
      seek.style.setProperty("--fill", `${100 * Number(seek.value) / video.duration}%`);
    }
  });
  seek.addEventListener("pointerdown", () => { dragging = true; wake(); });
  const stopDrag = event => {
    const wasDragging = dragging;
    dragging = false;
    if (wasDragging && event.type !== "pointercancel") seekToInput();
    else syncTime();
    wake();
  };
  for (const event of ["pointerup", "pointercancel", "blur", "change"]) seek.addEventListener(event, stopDrag);
  mute.addEventListener("click", toggleMute);
  volume.addEventListener("input", () => {
    video.volume = Number(volume.value);
    video.muted = video.volume === 0;
    if (video.volume > 0) priorVolume = video.volume;
    syncVolume();
  });
  full.addEventListener("click", toggleFull);
  player.addEventListener("fullscreenchange", syncFull);
  video.addEventListener("loadedmetadata", syncOrientation);
  video.addEventListener("webkitbeginfullscreen", syncFull);
  video.addEventListener("webkitendfullscreen", syncFull);
  player.addEventListener("pointerdown", wake);
  player.addEventListener("pointermove", wake);
  player.addEventListener("focusin", wake);
  player.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && player.hasAttribute("data-film-immersive")) {
      event.preventDefault();
      event.stopPropagation();
      phoneSession?.stop();
      return;
    }
    if (event.target.matches("input") || (event.target.closest("button") && [" ", "Enter"].includes(event.key))) return;
    switch (event.key.toLowerCase()) {
      case " ": case "k": togglePlay(); break;
      case "m": toggleMute(); break;
      case "f": if (!full.hidden) toggleFull(); break;
      case "arrowleft": case "arrowright":
        if (Number.isFinite(video.duration)) video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + (event.key === "ArrowLeft" ? -5 : 5)));
        break;
      default: return;
    }
    event.preventDefault();
    wake();
  });
  // Native controls stay available until the complete custom transport is wired.
  player.tabIndex = 0;
  video.controls = false;
  controls.hidden = false;
  syncTime();
  syncVolume();
  syncPlayback();
  syncFull();

  if (fallbackSource) watchFilmFallback(player, video, fallbackSource);
}

function watchFilmFallback(player, video, source) {
  const watcher = new AbortController();
  const options = { signal: watcher.signal };
  let timer;
  let playRequested = false;
  function cancelDeadline() {
    clearTimeout(timer);
    timer = undefined;
  }
  function switchToBackup() {
    cancelDeadline();
    if (watcher.signal.aborted || !player.isConnected || !video.hasAttribute("src")) return;
    watcher.abort();
    const position = video.currentTime;
    const resume = playRequested || !video.paused;
    switchFilmSource(player, source, resume);
    if (position > 0) {
      video.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(video.duration)) video.currentTime = Math.min(position, video.duration);
      }, { once: true });
    }
  }
  function waitForPicture() {
    if (timer === undefined && playRequested) timer = setTimeout(switchToBackup, 2800);
  }
  video.addEventListener("play", () => {
    playRequested = true;
    if (video.readyState < 3) waitForPicture();
  }, options);
  video.addEventListener("playing", cancelDeadline, options);
  video.addEventListener("waiting", waitForPicture, options);
  video.addEventListener("pause", () => {
    playRequested = false;
    cancelDeadline();
  }, options);
  video.addEventListener("ended", cancelDeadline, options);
  video.addEventListener("error", switchToBackup, options);
}

