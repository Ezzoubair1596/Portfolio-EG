let lastSocialOpening = "";
const ramadanAlbumTitle = "رمضانيات 2026";

function socialCollections(projects) {
  const collections = new Map();
  for (const project of projects) {
    const group = project.group || "Créations";
    if (!collections.has(group)) collections.set(group, []);
    collections.get(group).push(project);
  }
  return collections;
}

function nextSocialOpening(collections) {
  const carouselGroups = [...collections].filter(([, items]) => items.length > 5).map(([group]) => group);
  const options = carouselGroups.length ? carouselGroups : [...collections.keys()];
  if (!options.length) return "";
  let previous = lastSocialOpening;
  try { previous = localStorage.getItem("portfolio-social-opening") ?? previous; } catch {}
  const group = options[(options.indexOf(previous) + 1) % options.length];
  lastSocialOpening = group;
  try { localStorage.setItem("portfolio-social-opening", group); } catch {}
  return group;
}

function socialText(value) {
  const text = browseSafe(value);
  return /\p{Script=Arabic}/u.test(value) ? `<span lang="ar" dir="rtl">${text}</span>` : text;
}

function mountSocialCarousel(gallery, collections) {
  const projects = [...collections.values()].flat();
  const albums = [
    { title: ramadanAlbumTitle, items: projects.filter(project => project.socialSeries === "ramadan-daily") },
    { title: "رمضانيات", items: (collections.get("رمضانيات") ?? []).filter(project => !project.clip) },
    { title: "Nos enseignants", items: (collections.get("Nos enseignants") ?? []).filter(project => !project.clip) }
  ].filter(album => album.items.length > 1);
  const albumByCover = new Map(albums.map(album => [album.items[0].id, album]));
  const albumContents = new Set(albums.flatMap(album => album.items.slice(1)));
  const allItems = projects.filter(project => !albumContents.has(project));
  const openingGroup = nextSocialOpening(collections);
  const openingItem = allItems.find(project => project.group === openingGroup);
  let items = allItems;
  const track = gallery.querySelector(".social-track");
  const area = gallery.querySelector(".social-carousel");
  const rail = gallery.querySelector(".social-viewport");
  const announce = gallery.querySelector(".social-announcement");
  const autoButton = gallery.querySelector("[data-social-auto]");
  const arrows = [...gallery.querySelectorAll("[data-social-step]")];
  const groupButtons = [...gallery.querySelectorAll("[data-social-group]")];
  const groupLabel = gallery.querySelector(".category-name");
  const desktop = matchMedia("(min-width: 1000px)");
  const phone = matchMedia("(max-width: 680px)");
  const cards = new Map();
  const motionTime = 620;
  const automaticSpeed = .026; // pixels per millisecond, without pauses between cards
  let first = (openingItem ? allItems.indexOf(openingItem) : 0) - (phone.matches && items.length > 1 ? 1 : 0);
  const activeReels = new Set();
  const attempts = new WeakMap();
  const retryTimers = new Map();
  const startingReels = new WeakSet();
  let requestedReels = new Set();
  let preparing = true;
  let mountedReady;
  let readyTimer;
  let count = 0;
  let cardStep = 0;
  let paused = reducedMotion.matches;
  let pageMotion;
  let outgoing;
  let pendingPage;
  let frame = 0;
  let move = null;
  let down = null;
  let ignoreClickUntil = 0;
  let nextWheelAt = 0;
  let disposed = false, jumping=false, jumpRevision=0;

  const wrap = index => (index % items.length + items.length) % items.length;
  const visibleCount = () => phone.matches && items.length > 1 ? 3 : Math.min(items.length, desktop.matches ? 5 : 3);
  const canAdvance = () => phone.matches ? items.length > 1 : count < items.length;
  function getCard(index) {
    const key = wrap(index);
    if (!cards.has(key)) cards.set(key, createCard(items[key]));
    return cards.get(key);
  }
  function createCard(project) {
    const album = items === allItems ? albumByCover.get(project.id) : undefined;
    const group = project.group || "Créations";
    const title = album?.title ?? projectDisplayTitle(project);
    const showTitle = project.clip && !project.hideSocialTitle;
    const caption = album ? `${album.items.length} ${project.clip ? "vidéos" : "visuels"}` : group;
    const fitFrame = ["Communication scolaire", "Langues & apprentissages", "Créations religieuses"].includes(group);
    const el = document.createElement("a");
    el.className = "work-link social-piece";
    el.href = projectHref(project);
    el.setAttribute("aria-label", `${title}, ${album ? caption : project.format}`);
    if (album) el.dataset.socialAlbum = project.id;
    el.draggable = false;
    el.innerHTML = `<div class="social-screen ${project.clip ? "is-reel" : "is-story"}">
      <div class="social-format"><span class="${project.clip ? "reel-sigil" : "story-sigil"}" aria-hidden="true">${project.clip ? mediaIcon("play") : ""}</span>${project.clip ? socialText(group) : `<h2>${socialText(album?.title ?? group)}</h2>`}</div>
      <div class="social-media${fitFrame ? " social-media-fitted" : ""}">
        ${roomArtwork(project)}
        ${album ? `<span class="social-album-mark" aria-hidden="true">${collectionStackIcon()}</span>` : ""}
        ${project.clip ? `<video class="social-preview-video" muted loop playsinline preload="none" data-src="${browseSafe(project.teaser || project.clip)}" data-full-src="${browseSafe(project.clip)}" aria-hidden="true"></video><span class="social-play" aria-hidden="true">${mediaIcon("play")}</span>` : ""}
      </div>
    </div>
    ${showTitle || album ? `<div class="social-caption">${showTitle ? `<h2>${socialText(title)}</h2>` : ""}<p class="meta">${socialText(caption)}</p></div>` : ""}`;
    const video = el.querySelector("video");
    if (video) {
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      const media = el.querySelector('.social-media');
      let frameRequest;
      function hideVideo() {
        if (frameRequest !== undefined) video.cancelVideoFrameCallback?.(frameRequest);
        frameRequest = undefined;
        media.removeAttribute('data-reel-playing');
      }
      video.addEventListener('playing', () => {
        const showFrame = () => {
          frameRequest = undefined;
          if (requestedReels.has(video) && !video.paused && video.readyState >= 2) {
            media.setAttribute('data-reel-playing', '');
          }
        };
        if (video.requestVideoFrameCallback) {
          if (frameRequest === undefined) frameRequest = video.requestVideoFrameCallback(showFrame);
        } else showFrame();
      });
      for (const event of ['pause', 'emptied']) video.addEventListener(event, hideVideo);
      video.addEventListener('error', () => {
        hideVideo();
        if (!video.getAttribute('src')) return;
        const count = attempts.get(video) || 0;
        if (count < 2 && !retryTimers.has(video) && activeReels.has(video)) {
          retryTimers.set(video, setTimeout(() => {
            retryTimers.delete(video);
            if (!activeReels.has(video) || disposed) return;
            attempts.set(video, count + 1);
            video.src = video.dataset.fullSrc || video.dataset.src;
            syncVideos();
          }, 650));
        }
      });
    }
    const image = el.querySelector(".room-art img");
    const card = { el, image, decoded: false };
    const loading = image.decode ? image.decode() : image.complete ? Promise.resolve() : new Promise(resolve => {
      image.addEventListener("load", resolve, { once: true });
      image.addEventListener("error", resolve, { once: true });
    });
    card.ready = loading.catch(() => {}).then(() => { card.decoded = true; });
    return card;
  }

  function availableCard(index, used = track) {
    const card = getCard(index);
    return used.contains(card.el) ? createCard(items[wrap(index)]) : card;
  }

  function warmNeighbors() {
    if (!count) return;
    // A manual step shows one complete page in either direction.
    const extra = phone.matches ? 1 : Math.min(count, items.length - count);
    const keep = new Set();
    for (let i = -extra; i < count + extra; i++) {
      const key = wrap(first + i);
      keep.add(key);
      getCard(key);
    }
    for (const [key, card] of cards) if (!keep.has(key)) {
      cards.delete(key);
    }
  }

  function canAutoplay() {
    return !preparing && !jumping && !paused && !disposed && !document.hidden && !preview.open &&
      !pageMotion && !pendingPage && canAdvance() && !gallery.querySelector('.phone-search-dialog[open]');
  }

  function stopFrame() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (move) move.lastTime = null;
  }

  function syncVideos() {
    const playingAllowed = !disposed && !preview.open && !document.hidden && !pageMotion && !jumping &&
      !reducedMotion.matches && !navigator.connection?.saveData;
    const visible = disposed ? [] : [...track.children].slice(0, count)
      .map(card => card.querySelector("video"))
      .filter(Boolean);
    requestedReels = new Set(playingAllowed ? visible : []);
    if (outgoing && !disposed && !document.hidden && !preview.open) {
      for (const video of outgoing.querySelectorAll('.social-media[data-reel-playing] video')) requestedReels.add(video);
    }

    const upcoming = playingAllowed && count < items.length ? getCard(first + count).el.querySelector("video") : null;
    const retained = new Set([...requestedReels]);
    if (upcoming) retained.add(upcoming);
    for (const video of activeReels) {
      if (!requestedReels.has(video) && !video.paused) video.pause();
      if (retained.has(video)) continue;
      clearTimeout(retryTimers.get(video));
      retryTimers.delete(video);
      video.removeAttribute("src");
      video.load();
      activeReels.delete(video);
    }
    for (const video of retained) {
      if (!activeReels.has(video)) {
        activeReels.add(video);
        attempts.delete(video);
        video.preload = "auto";
        video.src = video.dataset.src;
      }
      if (requestedReels.has(video) && video.paused && !video.error && !startingReels.has(video)) {
        startingReels.add(video);
        video.play().catch(() => {}).finally(() => startingReels.delete(video));
      }
    }
  }
  function autoplay() {
    syncVideos();
    if (disposed || preview.open || document.hidden || pageMotion) { stopFrame(); return; }
    if (!move) {
      if (canAutoplay()) startMove();
      return;
    }
    if (!canAutoplay()) { stopFrame(); return; }
    if (!move.started) {
      if (move.entry.decoded) beginMove(move);
      return;
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function updateAuto() {
    autoButton.innerHTML = mediaIcon(paused ? "play" : "pause");
    autoButton.setAttribute("aria-pressed", String(!paused));
    autoButton.setAttribute("aria-label", paused ? "Reprendre le défilement automatique" : "Suspendre le défilement automatique");
    autoButton.title = autoButton.getAttribute("aria-label");
    autoplay();
  }

  function smooth(value) {
    const bounded = Math.max(0, Math.min(1, value));
    return bounded * bounded * (3 - 2 * bounded);
  }
  function measureStep() {
    return track.firstElementChild.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
  }
  function paint(action) {
    const p = action.progress;
    const offset = -action.step * p;
    track.style.transform = "translate3d(" + offset + "px,0,0)";
    if (phone.matches) {
      for (const edge of [action.leaving, action.entering]) {
        if (!edge.style.opacity) continue;
        edge.style.removeProperty("opacity");
        edge.style.removeProperty("pointer-events");
        edge.removeAttribute("tabindex");
      }
      return;
    }
    const departingOpacity = 1 - smooth((p - .14) / .86);
    const arrivingOpacity = smooth(p / .86);
    action.leaving.style.opacity = String(departingOpacity);
    action.entering.style.opacity = String(arrivingOpacity);
    // A partially visible card is still selectable. Only fully faded cards
    // are removed from pointer and keyboard navigation.
    action.leaving.style.pointerEvents = departingOpacity < .12 ? "none" : "";
    action.entering.style.pointerEvents = arrivingOpacity < .12 ? "none" : "";
    action.leaving.tabIndex = departingOpacity < .12 ? -1 : 0;
    action.entering.tabIndex = arrivingOpacity < .12 ? -1 : 0;
  }

  function tick(now) {
    frame = 0;
    const action = move;
    if (!action?.started || disposed || preview.open || document.hidden || !canAutoplay()) {
      if (action) action.lastTime = null;
      return;
    }
    if (action.lastTime !== null) action.elapsed += Math.min(70, now - action.lastTime);
    action.lastTime = now;
    const t = Math.min(1, action.elapsed / action.duration);
    if (t < 1) {
      action.progress = t;
      paint(action);
      frame = requestAnimationFrame(tick);
      return;
    }

    const carry = action.elapsed - action.duration;
    finishMove(action);
    if (move?.started) {
      move.elapsed = carry;
      move.lastTime = now;
      move.progress = Math.min(1, carry / move.duration);
      paint(move);
    }
  }

  function finishMove(action, follow = true, arrive = true) {
    if (!action || move !== action) return;
    stopFrame();
    move = null;
    if (action.started) {
      const removed = arrive ? action.leaving : action.entering;
      const focusLeaving = removed.contains(document.activeElement);
      removed.remove();
      for (const element of [action.leaving, action.entering]) {
        element.style.removeProperty("opacity");
        element.style.removeProperty("pointer-events");
        element.removeAttribute("tabindex");
      }
      track.style.removeProperty("transform");
      if (arrive) first = action.next;
      if (focusLeaving) track.firstElementChild?.focus({ preventScroll: true });
    }
    warmNeighbors();
    if (follow) autoplay();
  }

  function beginMove(action) {
    if (move !== action || action.started || disposed) return;
    action.step = cardStep;
    if (!action.step) { finishMove(action, false, false); return; }
    action.started = true;
    track.append(action.entering);
    action.duration = action.step / (phone.matches ? automaticSpeed * 2 : automaticSpeed);
    action.progress = 0;
    action.elapsed = 0;
    action.lastTime = null;
    paint(action);
    if (!frame && canAutoplay()) frame = requestAnimationFrame(tick);
  }

  function startMove() {
    if (disposed || preview.open || !canAdvance()) return;
    const entry = availableCard(first + count);
    const action = { next: wrap(first + 1), leaving: track.firstElementChild, entering: entry.el, entry, started: false };
    move = action;
    if (entry.decoded) beginMove(action);
    else entry.ready.then(() => { if (move === action && canAutoplay()) beginMove(action); });
  }

  function clearPageMotion() {
    pendingPage = null;
    pageMotion?.cancel();
    pageMotion = null;
    outgoing?.remove();
    outgoing = null;
  }

  function settlePhone() {
    const action = move;
    if (!action?.started || action.progress < .02) {
      finishMove(action, false, false);
      return;
    }
    stopFrame();
    const arrive = action.progress >= .5;
    const alignment = track.animate([
      {transform:`translateX(${-action.step * action.progress}px)`},
      {transform:`translateX(${arrive ? -action.step : 0}px)`}
    ], {duration:240, easing:'ease-out', fill:'both'});
    pageMotion = alignment;
    alignment.finished.then(() => {
      if (pageMotion !== alignment) return;
      finishMove(action, false, arrive);
      clearPageMotion();
      autoplay();
    }, () => {});
  }

  async function shiftPhone(direction) {
    const page = {};
    pendingPage = page;
    stopFrame();
    const entry = availableCard(direction > 0 ? first + count : first - 1);
    if (!entry.decoded) await entry.ready;
    if (pendingPage !== page) return;
    pendingPage = null;
    if (preview.open || document.hidden) { autoplay(); return; }
    const offset = move?.started ? -move.step * move.progress : 0;
    if (move) finishMove(move, false, false);
    const step = measureStep();
    const leaving = direction > 0 ? track.firstElementChild : track.lastElementChild;
    if (direction > 0) track.append(entry.el);
    else track.prepend(entry.el);
    const animation = track.animate([
      {transform:`translateX(${offset - (direction < 0 ? step : 0)}px)`},
      {transform:`translateX(${direction > 0 ? -step : 0}px)`}
    ], {duration:motionTime, easing:'cubic-bezier(.3,.72,.28,1)', fill:'both'});
    pageMotion = animation;
    animation.finished.then(() => {
      if (pageMotion !== animation) return;
      leaving.remove();
      first = wrap(first + direction);
      clearPageMotion();
      warmNeighbors();
      autoplay();
      announce.textContent = track.children[1]?.getAttribute("aria-label") || "";
    }, () => {});
  }

  async function shift(direction) {
    if (disposed || preview.open || pageMotion || pendingPage || !canAdvance()) return;
    if (jumping) { ++jumpRevision; jumping = false; }
    if (phone.matches && !reducedMotion.matches) return shiftPhone(direction);
    const nextFirst = wrap(first + direction * (phone.matches ? 1 : count));
    if (reducedMotion.matches) {
      if (move) finishMove(move, false, false);
      first = nextFirst;
      renderCards();
    } else {
      const page = {};
      pendingPage = page;
      stopFrame();
      const tail = direction < 0 && move?.started ? move.entering : null;
      const departingCards = new Set([...track.children].slice(0, count));
      if (tail) departingCards.add(tail);
      const incomingCards = Array.from({length:count}, (_, offset) => {
        const key = wrap(nextFirst + offset);
        const card = getCard(key);
        return [key, departingCards.has(card.el) ? createCard(items[key]) : card];
      });
      await Promise.all(incomingCards.map(([,card]) => card.ready));
      if (pendingPage !== page) return;
      pendingPage = null;
      if (preview.open || document.hidden) { autoplay(); return; }

      const offset = move?.started ? -move.step * move.progress : 0;
      if (move) finishMove(move, false, false);
      const distance = measureStep() * count;
      outgoing = track.cloneNode(false);
      outgoing.classList.add('social-track-outgoing');
      outgoing.setAttribute('inert','');
      outgoing.setAttribute('aria-hidden', 'true');
      rail.append(outgoing);
      for (const [index, card] of [...track.children].entries()) {
        cards.delete(wrap(first + index));
        if (outgoing.moveBefore) outgoing.moveBefore(card, null);
        else outgoing.append(card);
      }
      if (tail) outgoing.append(tail);
      for (const [key, card] of incomingCards) cards.set(key, card);
      const options = {duration:motionTime,easing:'cubic-bezier(.3,.72,.28,1)',fill:'both'};
      // Both rows travel as one strip. The viewport mask fades each edge.
      outgoing.animate([
        {transform:`translateX(${offset}px)`},
        {transform:`translateX(${-direction * distance}px)`}
      ], options);
      outgoing.animate([{opacity:1},{opacity:1,offset:.9},{opacity:0}], options);
      pageMotion = track.animate([
        {transform:`translateX(${direction * distance + offset}px)`},
        {transform:'none'}
      ], options);
      first = nextFirst;
      renderCards();
      const current = pageMotion;
      current.finished.catch(() => {}).then(() => {
        if (pageMotion !== current) return;
        clearPageMotion();
        autoplay();
      });
    }
    announce.textContent = [...track.children].map(el => el.getAttribute("aria-label")).join(", ");
  }

  function renderCards() {
    if (move) finishMove(move, false, Boolean(move.started && move.progress >= .5));
    count = visibleCount();
    area.style.setProperty("--social-count", Math.max(1, count));
    area.dataset.visibleCards = count;
    const next = document.createDocumentFragment();
    for (let i = 0; i < count; i++) next.append(availableCard(first + i, next).el);
    track.replaceChildren(next);
    cardStep = count ? measureStep() : 0;
    arrows.forEach(button => { button.disabled = !canAdvance(); });
    autoButton.hidden = !canAdvance();
    warmNeighbors();
    autoplay();
  }
  function setActiveGroup(group) {
    if (groupLabel) groupLabel.innerHTML = socialText(group || "Toutes les collections");
    for (const button of groupButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.socialGroup === group));
    }
    const selected = gallery.querySelector('.social-collection-rail [aria-pressed="true"]');
    if (selected?.offsetWidth) selected.scrollIntoView({ block:"nearest", inline:"nearest" });
  }
  function jumpTo(group) {
    const category = group ? collections.get(group) : allItems;
    if (!category?.length || disposed) return;
    const revision=++jumpRevision;
    clearPageMotion();
    jumping=true;
    syncVideos();
    if (move) finishMove(move,false,Boolean(move.started&&move.progress>=.5));
    stopFrame();
    setActiveGroup(group);
    const apply=()=>{
      if (disposed || revision!==jumpRevision) return;
      items=category;
      first=phone.matches && items.length > 1 ? -1 : 0;
      cards.clear();
      jumping=false;
      renderCards();
      if (!phone.matches && !reducedMotion.matches) track.animate?.([{opacity:.25,transform:'translateX(3%)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
      announce.textContent=group || 'Toutes les collections';
    };
    if (!phone.matches && !reducedMotion.matches && track.animate) {
      const animation=track.animate([{opacity:1},{opacity:.1,transform:'translateX(-3%)'}],{duration:140});
      animation.finished.catch(()=>{}).then(apply);
    } else apply();
  }
  for (const button of groupButtons) button.addEventListener("click", () => jumpTo(button.dataset.socialGroup));
  gallery.querySelector('[data-social-select]')?.addEventListener('change',e=>jumpTo(e.target.value));
  function resize() {
    if (pendingPage || pageMotion) {
      clearPageMotion();
      renderCards();
      return;
    }
    const nextCount = visibleCount();
    if (nextCount !== count) {
      renderCards();
      return;
    }
    cardStep = count ? measureStep() : 0;
    if (move?.started && cardStep) {
      move.step = cardStep;
      move.duration = move.step / automaticSpeed;
      move.elapsed = move.progress * move.duration;
      paint(move);
    }
  }

  arrows.forEach(button => button.addEventListener("click", () => shift(Number(button.dataset.socialStep))));
  autoButton.addEventListener("click", () => {
    paused = !paused;
    if (paused && phone.matches && move && !pageMotion) settlePhone();
    updateAuto();
  });
  area.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    shift(event.key === "ArrowRight" ? 1 : -1);
  });
  area.addEventListener("focusin", autoplay);
  area.addEventListener("focusout", () => queueMicrotask(autoplay));
  rail.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    down = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  rail.addEventListener("pointermove", event => {
    if (!down || down.id !== event.pointerId) return;
    const x = event.clientX - down.x, y = event.clientY - down.y;
    if (Math.abs(x) < 12 || Math.abs(x) < Math.abs(y) * 1.3) return;
    if (!rail.hasPointerCapture(event.pointerId)) rail.setPointerCapture(event.pointerId);
  });
  rail.addEventListener("pointerup", event => {
    if (!down || down.id !== event.pointerId) return;
    const x = event.clientX - down.x, y = event.clientY - down.y;
    down = null;
    if (Math.abs(x) < 35 || Math.abs(x) < Math.abs(y) * 1.3) return;
    ignoreClickUntil = performance.now() + motionTime;
    shift(x < 0 ? 1 : -1);
  });
  rail.addEventListener("pointercancel", () => { down = null; });
  rail.addEventListener("dragstart", event => event.preventDefault());
  rail.addEventListener("click", event => {
    if (performance.now() < ignoreClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (!plainActivation(event)) return;
    const link = event.target.closest(".social-piece");
    if (!link) return;
    stopFrame();
    const album = albumByCover.get(link.dataset.socialAlbum);
    if (album) {
      event.preventDefault();
      openInlinePreview(link, album.items[0], album.items, album.title);
    }
  }, true);
  rail.addEventListener("wheel", event => {
    if (event.ctrlKey || phone.matches || !canAdvance()) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
    const delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit;
    if (!delta) return;
    event.preventDefault();
    const now = performance.now();
    if (now < nextWheelAt || Math.abs(delta) < 2) return;
    nextWheelAt = now + motionTime;
    shift(Math.sign(delta));
  }, { passive: false });

  const onMotion = () => {
    if (reducedMotion.matches) {
      paused = true;
      if (move?.started) finishMove(move, false, move.progress >= .5);
    }
    updateAuto();
  };
  reducedMotion.addEventListener("change", onMotion);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", autoplay);
  const previewObserver = new MutationObserver(autoplay);
  previewObserver.observe(preview, { attributes: true, attributeFilter: ['open'] });
  const searchDialog = gallery.querySelector('.phone-search-dialog');
  if (searchDialog) previewObserver.observe(searchDialog, { attributes: true, attributeFilter: ['open'] });
  preview.addEventListener("close", autoplay);
  setActiveGroup("");
  renderCards();
  updateAuto();
  const shotsReady = Promise.all(Array.from({length:count}, (_, i) => getCard(first + i).ready));
  const reelsReady = Promise.all([...requestedReels].map(video => video.readyState >= 2
    ? Promise.resolve()
    : new Promise(resolve => video.addEventListener("loadeddata", resolve, {once:true}))));
  const ready = Promise.race([
    Promise.all([shotsReady, reelsReady]),
    new Promise(resolve => { mountedReady = resolve; readyTimer = setTimeout(resolve, 2800); })
  ]).finally(() => {
    clearTimeout(readyTimer);
    preparing = false;
    if (!disposed) autoplay();
  });
  function dispose() {
    disposed = true;++jumpRevision;
    mountedReady();
    previewObserver.disconnect();
    clearPageMotion();
    stopFrame();
    if (move) finishMove(move, false, false);
    syncVideos();
    cards.clear();
    reducedMotion.removeEventListener("change", onMotion);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", autoplay);
    preview.removeEventListener("close", autoplay);
  }
  return {ready, dispose};
}

function mountSocialCategory(root){
 const box=root.querySelector('.social-category'),trigger=box.querySelector('.social-category-trigger'),panel=box.querySelector('.social-category-panel'),input=panel.querySelector('input'),options=[...panel.querySelectorAll('[data-social-group]')];
 function close(){panel.hidden=true;trigger.setAttribute('aria-expanded','false');}
 trigger.addEventListener('click',()=>{const open=panel.hidden;panel.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open)input.focus({preventScroll:true});});
 input.addEventListener('input',()=>{const q=input.value.toLocaleLowerCase();options.forEach(b=>b.hidden=!b.textContent.toLocaleLowerCase().includes(q));});
 options.forEach(button=>button.addEventListener('click',()=>{if(box.contains(panel)){close();trigger.focus({preventScroll:true});}}));
 function outside(event){if(box.contains(panel)&&!box.contains(event.target))close();}function key(event){if(event.key==='Escape'&&box.contains(panel)&&!panel.hidden){event.preventDefault();close();trigger.focus({preventScroll:true});}}
 document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);
 return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);};
}
