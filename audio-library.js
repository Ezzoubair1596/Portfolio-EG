function audioJumpIcon(forward) {
  return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><g'+(forward ? ' transform="translate(24 0) scale(-1 1)"' : '')+' stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></g><path d="M14.1 8.6h-4v3.2h2.1a2.25 2.25 0 1 1-2.25 2.25" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

const audioDeckWave = Array.from({length:99}, (_, index) => {
  const pulse = Math.abs(Math.sin(index * .29) * Math.cos(index * .12));
  const height = 4 + Math.round(23 * pulse + 5 * Math.abs(Math.sin(index * 1.6)));
  return `M${2 + index * 5} ${18 - height / 2}v${height}`;
}).join("");
// Lives for this document visit; a full refresh resets the introduction gate.
const seenAudioOpenings = new Set();

function spotifyBadge(url) {
  return `<a class="spotify-link" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="استمع إلى كفاح روح على Spotify">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1ed760"/><g fill="none" stroke="#092117" stroke-linecap="round"><path d="M5.4 8.6c4.6-1.3 9.1-.8 13 1.2" stroke-width="2"/><path d="M6.2 12c3.8-1 7.7-.6 11 1.1" stroke-width="1.8"/><path d="M7.1 15.2c3.1-.8 6.2-.4 9 1" stroke-width="1.6"/></g></svg>
    <span><small>نسخة العمل على</small><strong>Spotify</strong></span>
    <svg class="spotify-external" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M14 4h6v6m0-6-9 9M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/></svg>
  </a>`;
}

function showAudioOpening(work, completed, canceled) {
  const dialog = document.createElement("dialog");
  dialog.className = "audio-opening";
  dialog.setAttribute("aria-label", "شارة " + work.title);
  dialog.innerHTML = `<section class="opening-stage">
    <header class="opening-header"><div dir="rtl"><p>شارة العمل</p><h2>${work.title}</h2></div>
      <button type="button" class="opening-close" aria-label="إغلاق المقدمة"><span class="close-mark" aria-hidden="true"></span></button></header>
    ${filmPlayerMarkup(work.intro, work.introPoster ?? work.image, "شارة " + work.title)}
    <footer class="opening-footer"><span role="status" hidden></span><button type="button" class="opening-skip">تخطي الشارة</button></footer>
  </section>`;
  document.body.append(dialog);
  const activeElement = document.activeElement;
  const video = dialog.querySelector("video");
  const film = dialog.querySelector(".film-player");
  const note = dialog.querySelector(".opening-footer [role='status']");
  video.removeAttribute("poster");
  film.setAttribute("data-opening-pending","");
  video.addEventListener("playing",() => {
    const reveal = () => {
      if (finished || closing) return;
      film.removeAttribute("data-opening-pending");
      note.hidden = true;
    };
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(reveal);
    else requestAnimationFrame(reveal);
  },{once:true});
  const stage = dialog.querySelector(".opening-stage");
  let finished = false;
  let locked = false;
  const horizontalIntro = work.id === 'shabahan' && matchMedia(
    '(max-width:680px), (pointer:coarse) and (max-height:680px)'
  ).matches;
  if (horizontalIntro) dialog.setAttribute('data-horizontal-opening', '');
  let closing = false;
  let leaving;
  function finish(continueListening, restoreFocus) {
    if (finished) return;
    finished = true;
    if (locked) screen.orientation?.unlock?.();
    video.pause();
    video.removeAttribute("src");
    video.load();
    dialog.close();
    dialog.remove();
    leaving?.cancel();
    if (restoreFocus && activeElement?.isConnected) activeElement.focus({ preventScroll: true });
    if (continueListening) completed();
    else if (restoreFocus) canceled?.();
  }
  function dismiss(continueListening = false, restoreFocus = true) {
    if (finished || closing) return;
    closing = true;
    video.pause();
    dialog.style.setProperty("--opening-dim-from",getComputedStyle(dialog,"::backdrop").opacity);
    dialog.dataset.phase = "closing";
    if (!reducedMotion.matches && stage.animate) {
      const current = getComputedStyle(stage);
      leaving = stage.animate([
        { opacity: current.opacity, transform: current.transform },
        { opacity: 0, transform: "translateY(1rem) scale(.97)" }
      ], { duration: 420, easing: "cubic-bezier(.4,.02,.2,1)", fill: "both" });
      leaving.finished.catch(() => {}).then(() => finish(continueListening,restoreFocus));
    } else finish(continueListening,restoreFocus);
  }
  mountFilmPlayer(dialog);
  dialog.dataset.phase = "opening";
  supportPortfolioDialog(dialog);
  dialog.showModal();
  // Inline orientation locks can be declined. CSS also fits the long edge.
  if (horizontalIntro && screen.orientation?.lock) {
    try {
      screen.orientation.lock('landscape').then(() => {
        if (finished) screen.orientation.unlock();
        else locked = true;
      }).catch(() => {});
    } catch {}
  }
  dialog.querySelector(".opening-skip").focus({ preventScroll: true });
  dialog.querySelector(".opening-skip").addEventListener("click", () => dismiss(true));
  dialog.querySelector(".opening-close").addEventListener("click", () => dismiss());
  dialog.addEventListener("cancel", event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener("click", event => { if (event.target === dialog) dismiss(); });
  video.addEventListener("ended", () => dismiss(true), { once: true });
  video.addEventListener("error", () => {
    note.hidden = false;
    note.textContent = "تعذّر تحميل الشارة. يمكنك تخطّيها والاستماع مباشرة.";
  });
  video.play().catch(() => {
    note.hidden = false;
    note.textContent = "اضغط زر التشغيل لمشاهدة الشارة، أو تخطّاها للاستماع.";
  });
  return () => { closing = true; leaving?.cancel(); finish(false,false); };
}

function mountAudioLibrary(category, items, saved) {
  const phoneLayout = matchMedia("(max-width:680px)");
  const works = portfolioAudioWorks;
  const playlists = works.map(work => ({
    ...work,
    items: work.tracks.map(track => items.find(project => project.id === track.id)).filter(Boolean)
  })).filter(work => work.items.length);
  const tracks = playlists.flatMap(list => list.items);
  const workType = list => list.items.length === 1 ? "عمل صوتي" : "سلسلة صوتية";
  let disposed = false;
  let closeOpening;
  const introduced = seenAudioOpenings;

  content.innerHTML = `<section class="scene listening-room" data-collection-view aria-labelledby="title">
    <div class="audio-masthead">
      ${sceneHeading(category, "audio-intro")}
      <label class="room-search audio-search"><span>Rechercher</span><input type="search" dir="auto" aria-label="Rechercher une œuvre ou un épisode" placeholder="Rechercher…"></label>
    </div>
    <div class="audio-shelves">
      <aside class="audio-collections" aria-labelledby="playlist-library-title">
        <h2 id="playlist-library-title">الأعمال الصوتية</h2>
        <div class="audio-picker" role="group" aria-label="اختيار عمل صوتي">
          ${playlists.map(list => `<button class="audio-album ${list.id}" type="button" data-list-select="${list.id}" aria-pressed="false" aria-controls="playlist-${list.id}">
            <span class="audio-album-cover">${list.noArtwork?'':`<img src="${list.image}" alt="" loading="lazy" decoding="async">`}<span class="audio-cover-cue" aria-hidden="true">${mediaIcon("play")}</span></span>
            <span class="audio-album-name" dir="rtl"><strong>${list.title}</strong><small>${list.year} · ${workType(list)}</small></span>
            <span class="album-signal" aria-hidden="true"><i></i><i></i><i></i></span>
          </button>`).join("")}
        </div>
      </aside>
      <div class="audio-selection">
        <p class="audio-search-empty" role="status" hidden>Aucun résultat.</p>
        ${playlists.map(list => `<section class="audio-playlist ${list.id}" id="playlist-${list.id}" data-audio-list="${list.id}" aria-labelledby="heading-${list.id}" hidden>
          <header class="audio-list-header" dir="rtl">
            <div class="album-art">${list.noArtwork?'':`<img src="${list.image}" alt="غلاف ${list.title}" decoding="async">`}</div>
            <div class="audio-list-info">
              <p class="playlist-count"><span>${list.year}</span></p>
              <h2 id="heading-${list.id}"><button class="audio-title-start" type="button" data-title-start="${list.id}">${list.title}</button></h2>
              <p class="audio-work-subtitle">${list.subtitle}<span class="audio-inline-year"> · <bdi>${list.year}</bdi></span></p>
              ${list.note ? `<p class="audio-work-note">${list.note}</p>` : ""}
              <div class="audio-work-actions">
                <button type="button" class="playlist-launch desktop-list-launch" data-list-start="${list.id}" aria-label="استمع إلى ${list.title}"><span class="play-mark" aria-hidden="true"></span><span data-list-action>استمع الآن</span></button>
                ${list.spotify ? spotifyBadge(list.spotify) : ""}
                ${list.intro ? `<button type="button" class="replay-opening" data-opening="${list.id}">${mediaIcon("play")}شارة العمل</button>` : ""}
              </div>
            </div>
            <div class="audio-deck" dir="ltr">
              <div class="audio-waveform">
                <svg viewBox="0 0 494 36" preserveAspectRatio="none" aria-hidden="true"><path d="${audioDeckWave}"/></svg>
                <svg class="audio-wave-played" viewBox="0 0 494 36" preserveAspectRatio="none" aria-hidden="true"><path d="${audioDeckWave}"/></svg>
                <span class="audio-wave-cursor" aria-hidden="true"></span>
                <input class="audio-deck-seek" type="range" min="0" max="1" value="0" step=".1" aria-label="موضع التشغيل" disabled>
              </div>
              <div class="audio-deck-time"><span data-deck-elapsed>0:00</span><span data-deck-total></span></div>
              <div class="audio-deck-controls">
                <button type="button" data-deck-step="-1" aria-label="المقطع السابق"><span class="skip-track-mark" aria-hidden="true"></span></button>
                <button type="button" class="listen-jump" data-audio-jump="-5" aria-label="رجوع خمس ثوانٍ">${audioJumpIcon(false)}</button>
                <button type="button" class="playlist-launch" data-list-start="${list.id}" aria-label="استمع إلى ${list.title}"><span class="play-mark" aria-hidden="true"></span></button>
                <button type="button" class="listen-jump" data-audio-jump="5" aria-label="تقديم خمس ثوانٍ">${audioJumpIcon(true)}</button>
                <button type="button" data-deck-step="1" aria-label="المقطع التالي"><span class="skip-track-mark" aria-hidden="true"></span></button>
              </div>
              <p class="audio-deck-status" role="status" dir="rtl" hidden></p>
            </div>
            <div class="album-texture" aria-hidden="true"></div>
          </header>
          <ol class="audio-library" aria-label="مقاطع ${list.title}">
            ${list.items.map((project, index) => `<li class="audio-track" style="--item:${index}">
              <button class="audio-track-link" data-track-play="${project.id}" type="button" aria-label="استمع إلى ${project.title}">
                <span class="track-cue" aria-hidden="true"><span class="play-mark"></span></span>
                <span class="track-number" aria-hidden="true"><span class="play-mark"></span><i></i><i></i><i></i><i></i></span>
                <span class="track-label" dir="rtl"><strong>${list.id === "mof-stories" ? project.format : project.title}</strong><small>${list.id === "mof-stories" ? project.title : project.chapter ?? project.format}</small></span>
                <time${project.seconds ? ` datetime="PT${Math.round(project.seconds)}S"` : ""} dir="ltr">${project.seconds ? trackTime(project.seconds) : "—"}</time>
              </button>
            </li>`).join("")}
          </ol>
        </section>`).join("")}
      </div>
    </div>
  </section>`;

  const albums = [...content.querySelectorAll("[data-list-select]")];
  const sections = [...content.querySelectorAll("[data-audio-list]")];
  const decks = new Map(sections.map(section => [section.dataset.audioList, {
    waveform:section.querySelector(".audio-waveform"),
    seek:section.querySelector(".audio-deck-seek"),
    elapsed:section.querySelector("[data-deck-elapsed]"),
    total:section.querySelector("[data-deck-total]"),
    status:section.querySelector(".audio-deck-status"),
    jumps:[...section.querySelectorAll("[data-audio-jump]")],
    steps:[...section.querySelectorAll("[data-deck-step]")]
  }]));
  const listButtons = [...content.querySelectorAll("[data-list-start]")];
  const rowButtons = [...content.querySelectorAll("[data-track-play]")];

  const search = content.querySelector(".audio-search input");
  const searchRoot=content.querySelector('.listening-room');
  searchRoot.setAttribute('data-compact-search','');
  const phoneSearch=document.createElement('button');
  phoneSearch.type='button';phoneSearch.className='phone-search-toggle';
  phoneSearch.setAttribute('aria-label','Rechercher une œuvre ou un épisode');
  phoneSearch.innerHTML=searchMark();
  searchRoot.querySelector('.local-nav').append(phoneSearch);
  const results=tracks.map(track=>{
    const list=playlists.find(l=>l.items.includes(track));
    return {title:list.id==='mof-stories'?track.format:track.title,detail:list.items.length>1?list.title:list.subtitle,
      extra:[list.year,track.title,track.chapter,track.format].join(' '),cover:'<img alt="" loading="lazy" src="'+browseSafe(list.image)+'">'};
  });
  pocketCatalogue(searchRoot,null,'Rechercher',results,i=>{
    if(search.value){search.value='';search.dispatchEvent(new Event('input'))}
    const track=tracks[i], list=playlists.find(l=>l.items.includes(track));
    startSelection(list, track);
    pageScroller().scrollTo(0,0);
  },phoneSearch);
  const searchEmpty = content.querySelector(".audio-search-empty");
  const normalizeSearch = value => String(value ?? "").normalize("NFD")
    .replace(/[\p{M}ـ]/gu, "").replace(/ٱ/g, "ا").toLocaleLowerCase();
  const searchableLists = playlists.map(list => ({
    list,
    text: normalizeSearch([list.title, list.subtitle, list.year].join(" ")),
    episodes: list.items.map(track => ({
      track,
      text: normalizeSearch([track.title, track.chapter, track.format].join(" "))
    }))
  }));
  let matches = new Map(playlists.map(list => [list.id, list.items]));
  let displayedList;
  let beforeSearch;
  let searching = false;

  const room=content.querySelector('.listening-room');
  pocketCatalogue(room,room.querySelector('.audio-masthead'),'Tous les titres',
    playlists.map(list=>({title:list.title,detail:list.subtitle+' · '+list.year,extra:list.items.map(t=>t.title+' '+t.chapter).join(' '),
      cover:'<img loading="lazy" alt="" src="'+browseSafe(list.image)+'">'})),i=>openList(i));
  // Without a top layer, a dialog inside the animated room sits behind the player.
  const fallbackLists = [...room.querySelectorAll(".pocket-dialog")].filter(d => !d.showModal);
  for (const dialog of fallbackLists) {
    supportPortfolioDialog(dialog);
    dialog.setAttribute("data-audio-list-picker", "");
    document.body.appendChild(dialog);
  }
  function openList(i){
    if(search.value){search.value='';search.dispatchEvent(new Event('input'))}
    albums[i].click();
    pageScroller().scrollTo(0,0);
  }
  const other=room.querySelector('.audio-collections');
  const originalLabel=other.querySelector("h2").textContent;
  const lists=sections.map((section,i)=>{
    const list=playlists[i], deck=section.querySelector('.audio-deck');
    section.classList.toggle('single-work',list.items.length===1);
    const label=document.createElement('div');label.className='deck-name';
    label.innerHTML='<span>En écoute</span><strong dir="rtl"></strong>';
    deck.prepend(label);
    section.append(deck);
    const heading=document.createElement('h3');
    heading.className='episodes-name';heading.dir='rtl';
    section.querySelector('ol').before(heading);
    return {section,deck,heading,label:label.lastChild};
  });
  // An animated scroll container becomes the containing block of fixed children
  // in WebViews. Dock the existing controls outside it, keeping all listeners.
  let dockedList = null;
  function dockControls(next) {
    if (next === dockedList) return;
    if (dockedList) {
      dockedList.deck.removeAttribute('id');
      dockedList.section.appendChild(dockedList.deck);
    }
    dockedList = next;
    if (next) {
      next.deck.id = 'phone-audio-deck';
      document.body.appendChild(next.deck);
    }
  }
  function refreshPhone(){
    const i=playlists.indexOf(displayedList);
    dockControls(phoneLayout.matches && i >= 0 ? lists[i] : null);
    if(!phoneLayout.matches || i<0)return;
    room.toggleAttribute('data-series',displayedList.items.length>1);
    const queue=matches.get(displayedList.id)||displayedList.items;
    const selected=queue.includes(current)?current:queue[0];
    const n=displayedList.items.indexOf(selected);
    const name=displayedList.id==='mof-stories'?selected.format:selected.title;
    lists[i].label.textContent=name;
    lists[i].heading.textContent='الحلقات';
    lists[i].section.querySelectorAll('li').forEach((li,j)=>li.toggleAttribute('data-cued',j===n));
  }
  function browse(list) {
    displayedList = list;
    albums.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.listSelect === list?.id)));
    sections.forEach(section => { section.hidden = section.dataset.audioList !== list?.id; });
    refreshPhone();
    syncDeck();
  }
  let current = tracks.find(track => track.id === saved?.audioTrack) ?? tracks[0];
  let activeList = playlists.find(list => list.items.includes(current));
  search.addEventListener("input", () => {
    const terms = normalizeSearch(search.value).trim().split(/\s+/u).filter(Boolean);
    if (terms.length && !searching) beforeSearch = displayedList;
    searching = terms.length > 0;
    matches = new Map();
    const visibleTracks = new Set();
    for (const { list, text, episodes } of searchableLists) {
      const found = episodes.filter(episode => terms.every(term =>
        text.includes(term) || episode.text.includes(term))).map(episode => episode.track);
      if (found.length) matches.set(list.id, found);
      for (const track of found) visibleTracks.add(track.id);
    }
    albums.forEach(button => { button.hidden = !matches.has(button.dataset.listSelect); });
    rowButtons.forEach(button => { button.closest("li").hidden = !visibleTracks.has(button.dataset.trackPlay); });
    searchEmpty.hidden = matches.size > 0;
    const preferred = searching ? displayedList : beforeSearch ?? displayedList;
    browse(preferred && matches.has(preferred.id) ? preferred : playlists.find(list => matches.has(list.id)));
    if (!searching) beforeSearch = undefined;
  });
  if (!current) return;

  const player = document.createElement("aside");
  player.className = "listen-player";
  player.setAttribute("aria-label", "مشغّل الصوت");
  player.hidden = true;
  player.innerHTML = `
    <div class="playing-track">
      <div class="playing-art"><img alt="" width="54" height="54"><span class="sound-meter" aria-hidden="true"><i></i><i></i><i></i></span></div>
      <span dir="rtl"><strong></strong><small></small></span>
    </div>
    <div class="transport">
      <button type="button" class="listen-step" data-step="-1" aria-label="المقطع السابق"><span class="skip-track-mark" aria-hidden="true"></span></button>
      <button type="button" class="listen-jump" data-audio-jump="-5" aria-label="رجوع خمس ثوانٍ">${audioJumpIcon(false)}</button>
      <button type="button" class="listen-play" aria-label="تشغيل"><span class="play-mark" aria-hidden="true"></span></button>
      <button type="button" class="listen-jump" data-audio-jump="5" aria-label="تقديم خمس ثوانٍ">${audioJumpIcon(true)}</button>
      <button type="button" class="listen-step" data-step="1" aria-label="المقطع التالي"><span class="skip-track-mark" aria-hidden="true"></span></button>
    </div>
    <div class="listen-position">
      <span id="listen-elapsed">0:00</span>
      <input id="listen-seek" aria-label="موضع التشغيل" type="range" min="0" max="1" step=".1" value="0" disabled>
      <span id="listen-duration">0:00</span>
    </div>
    <button class="listen-close" type="button" aria-label="إغلاق المشغّل"><span class="close-mark" aria-hidden="true"></span></button>
    <p class="listen-status" role="status" dir="rtl"></p>
    <audio preload="none"></audio>`;
  document.body.append(player);
  const audio = player.querySelector("audio");
  const toggleButton = player.querySelector(".listen-play");
  const seek = player.querySelector("#listen-seek");
  const elapsed = player.querySelector("#listen-elapsed");
  const total = player.querySelector("#listen-duration");
  const status = player.querySelector(".listen-status");
  const steps = [...player.querySelectorAll("[data-step]")];
  let playRequest = 0;

  function syncDeck() {
    const list = displayedList;
    const isCurrent = list && activeList === list;
    player.toggleAttribute("data-inline-current", Boolean(isCurrent));
    if (!list || !phoneLayout.matches) return;
    const deck = decks.get(list.id);
    const metadata = isCurrent && Number.isFinite(audio.duration);
    const items = matches.get(list.id) ?? list.items;
    const track = isCurrent && items.includes(current) ? current : items[0];
    const seconds = metadata ? audio.duration : track?.seconds || 0;
    const progress = isCurrent ? audio.currentTime : 0;
    deck.seek.disabled = !metadata;
    for (const jump of deck.jumps) jump.disabled = !metadata;
    deck.seek.max = seconds || 1;
    deck.seek.value = progress;
    deck.waveform.style.setProperty("--played", `${seconds ? Math.min(100, progress / seconds * 100) : 0}%`);
    deck.elapsed.textContent = trackTime(progress);
    deck.total.textContent = trackTime(seconds);
    const message = isCurrent ? status.textContent : "";
    if (deck.status.textContent !== message) deck.status.textContent = message;
    deck.status.hidden = !message;
    for (const button of deck.steps) {
      button.disabled = !items[items.indexOf(track) + Number(button.dataset.deckStep)];
    }
  }

  function neighbor(step) {
    const queue = activeList.items;
    return queue[queue.indexOf(current) + step];
  }
  function syncTime() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : current.seconds || 0;
    const time = audio.currentTime || 0;
    seek.disabled = !Number.isFinite(audio.duration);
    seek.max = duration || 1;
    seek.value = time;
    seek.style.setProperty("--progress", `${duration ? Math.min(100, time / duration * 100) : 0}%`);
    elapsed.textContent = trackTime(time);
    total.textContent = trackTime(duration);
    syncDeck();
  }
  function syncButtons() {
    const playing = !audio.paused && !audio.ended;
    player.toggleAttribute("data-playing", playing);
    toggleButton.toggleAttribute("data-playing", playing);
    toggleButton.setAttribute("aria-label", `${playing ? "إيقاف مؤقت" : "تشغيل"} ${current.title}`);
    rowButtons.forEach(button => {
      const isCurrent = button.dataset.trackPlay === current.id && !player.hidden;
      button.toggleAttribute("data-playing", isCurrent && playing);
      button.closest("li").toggleAttribute("data-current", isCurrent);
      button.setAttribute("aria-label", `${isCurrent && playing ? "إيقاف مؤقت" : "استمع إلى"} ${tracks.find(track => track.id === button.dataset.trackPlay).title}`);
    });
    albums.forEach(button => button.toggleAttribute("data-playing", button.dataset.listSelect === activeList.id && playing));
    listButtons.forEach(button => {
      const playingList = button.dataset.listStart === activeList.id && playing;
      button.toggleAttribute("data-playing", playingList);
      const list = playlists.find(work => work.id === button.dataset.listStart);
      const label = button.querySelector("[data-list-action]");
      if (label) label.textContent = playingList ? "إيقاف مؤقت" : "استمع الآن";
      button.setAttribute("aria-label", `${playingList ? "إيقاف مؤقت" : "استمع إلى"} ${list.title}`);
    });
    steps.forEach(button => { button.disabled = !neighbor(Number(button.dataset.step)); });
    syncTime();
  }
  async function play() {
    if (disposed) return;
    const request = ++playRequest;
    player.hidden = false;
    status.textContent = "";
    try {
      if (audio.ended) audio.currentTime = 0;
      await audio.play();
      if (request !== playRequest || disposed) return;
      status.textContent = "";
      syncButtons();
    } catch (error) {
      if (disposed || request !== playRequest || error.name === "AbortError") return;
      status.textContent = "تعذّر تشغيل الملف. اضغط التشغيل للمحاولة مجدداً.";
      syncButtons();
    }
  }
  function select(track, autoplay = false) {
    if (!track || disposed) return;
    if (track !== current || !audio.getAttribute("src")) {
      ++playRequest;
      audio.pause();
      current = track;
      activeList = playlists.find(list => list.items.includes(track));
      audio.src = track.audio;
    }
    refreshPhone();
    player.dataset.track = track.id;
    player.dataset.playlist = activeList.title;
    const info = player.querySelector(".playing-track");
    const cover=info.querySelector("img");cover.hidden=Boolean(activeList.noArtwork);if(activeList.noArtwork)cover.removeAttribute("src");else cover.src=activeList.image;
    info.querySelector("strong").textContent = activeList.id === "mof-stories" ? track.format : track.title;
    info.querySelector("small").textContent = activeList.title + (activeList.id === "mof-stories" ? " · " + track.title : "");
    status.textContent = "";
    syncButtons();
    if (autoplay) play();
  }
  function toggle() {
    if (audio.paused || audio.ended) play();
    else { ++playRequest; audio.pause(); status.textContent = ""; }
  }
  function launchOpening(list, track) {
    closeOpening?.();
    const interrupted={track:current,time:audio.currentTime || 0,visible:!player.hidden,playing:!audio.paused && !audio.ended};
    const start=track ?? (activeList.id===list.id ? current : list.items[0]);
    const startTime=start===current ? interrupted.time : 0;
    ++playRequest;
    audio.pause();
    player.hidden=true;
    syncButtons();
    introduced.add(list.id);
    room.querySelector('[data-title-start="' + list.id + '"]').disabled = !phoneLayout.matches;
    function restore(track,time,autoplay,visible=true) {
      if (disposed) return;
      select(track);
      try { audio.currentTime=time; } catch {}
      player.hidden=!visible;
      syncButtons();
      if (autoplay && visible) play();
    }
    closeOpening=showAudioOpening(list,() => {
      closeOpening=null;
      if (disposed) return;
      browse(list);
      restore(start,startTime,true);
    },() => {
      closeOpening=null;
      restore(interrupted.track,interrupted.time,interrupted.playing,interrupted.visible);
    });
  }
  function requestTrack(track) {
    const list = playlists.find(work => work.items.includes(track));
    if (list.intro && !introduced.has(list.id)) launchOpening(list, track);
    else if (track === current && !player.hidden) toggle();
    else select(track, true);
  }

  function startSelection(list, track = list.items[0]) {
    if (!track || disposed) return;
    browse(list);
    // First-visit openings take precedence over desktop browse-only mode.
    if (list.intro && !introduced.has(list.id)) launchOpening(list, track);
    else if (phoneLayout.matches) select(track, true);
  }

  content.querySelectorAll("[data-list-select], [data-title-start]").forEach(button => button.addEventListener("click", () => {
    const list = playlists.find(work => work.id === (button.dataset.listSelect || button.dataset.titleStart));
    startSelection(list, (matches.get(list.id) ?? list.items)[0]);
  }));
  content.querySelectorAll("[data-opening]").forEach(button => button.addEventListener("click", () => {
    const list = playlists.find(work => work.id === button.dataset.opening);
    launchOpening(list);
  }));
  rowButtons.forEach(button => button.addEventListener("click", () => requestTrack(tracks.find(track => track.id === button.dataset.trackPlay))));
  listButtons.forEach(button => button.addEventListener("click", () => {
    const list = playlists.find(work => work.id === button.dataset.listStart);
    const results = matches.get(list.id) ?? list.items;
    requestTrack(list === activeList && !player.hidden && results.includes(current) ? current : results[0]);
  }));
  for (const list of playlists) {
    const deck = decks.get(list.id);
    deck.seek.addEventListener("input", () => {
      if (list === activeList && Number.isFinite(audio.duration)) audio.currentTime = Number(deck.seek.value);
    });
    for (const button of deck.steps) {
      button.addEventListener("click", () => {
        const queue = matches.get(list.id) ?? list.items;
        const currentIndex = list === activeList ? Math.max(0, queue.indexOf(current)) : 0;
        const track = queue[currentIndex + Number(button.dataset.deckStep)];
        if (!track) return;
        if (!audio.paused || (list.intro && !introduced.has(list.id))) requestTrack(track);
        else select(track);
      });
    }
  }
  for (const button of [...player.querySelectorAll("[data-audio-jump]"), ...room.querySelectorAll("[data-audio-jump]")]) {
    button.addEventListener("click", () => {
      seekMediaBy(audio, Number(button.dataset.audioJump));
      syncTime();
    });
  }
  toggleButton.addEventListener("click", toggle);
  steps.forEach(button => button.addEventListener("click", () => select(neighbor(Number(button.dataset.step)), !audio.paused)));
  seek.addEventListener("input", () => { if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value); });
  player.querySelector(".listen-close").addEventListener("click", () => {
    ++playRequest;
    audio.pause();
    player.hidden = true;
    status.textContent = "";
    syncButtons();
  });
  audio.addEventListener("loadedmetadata", syncTime);
  audio.addEventListener("timeupdate", syncTime);
  audio.addEventListener("play", syncButtons);
  audio.addEventListener("playing", () => { status.textContent = ""; syncButtons(); });
  audio.addEventListener("pause", syncButtons);
  audio.addEventListener("error", () => {
    if (!disposed && !player.hidden) status.textContent = "الملف غير متاح حالياً. اضغط التشغيل للمحاولة مجدداً.";
    syncButtons();
  });
  audio.addEventListener("ended", () => {
    const next = neighbor(1);
    if (next) select(next, true);
    else syncButtons();
  });
  disposeView = () => {

    disposed = true;
    stopWatchingLayout();
    dockControls(null);
    for (const dialog of fallbackLists) dialog.remove();
    ++playRequest;
    closeOpening?.();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    player.remove();
  };
  function adaptPicker() {
    room.querySelectorAll('[data-title-start]').forEach(button => {
      const list = playlists.find(work => work.id === button.dataset.titleStart);
      button.disabled = !phoneLayout.matches && !(list?.intro && !introduced.has(list.id));
    });
    other.querySelector("h2").textContent=phoneLayout.matches?"أعمال أخرى":originalLabel;
    refreshPhone();
    syncDeck();
  }
  const stopWatchingLayout = watchPortfolioMedia(phoneLayout, adaptPicker);
  adaptPicker();
  browse(playlists.find(list => list.id === saved?.audioPlaylist) ?? activeList);
  select(current);
}

