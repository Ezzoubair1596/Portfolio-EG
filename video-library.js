function playlistMark(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 5h15M3 10h15M3 15h7"/><path d="m15 14 6 4-6 4z"/></svg>';}

const filmSourceChanges = new WeakMap();
function switchFilmSource(player, src, autoplay) {
  filmSourceChanges.get(player)?.abort();
  const controller = new AbortController();
  filmSourceChanges.set(player, controller);
  const video = player.querySelector("video");
  let hold = player.querySelector(".film-handoff");
  hold?.classList.remove("film-handoff-ready");
  if (video.readyState >= 2 && video.videoWidth) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.className = "film-handoff";
      canvas.getContext("2d").drawImage(video, 0, 0);
      hold?.remove();
      hold = canvas;
      player.querySelector(".film-surface").append(canvas);
    } catch { /* Existing frame or the dark film stage remains in place. */ }
  }
  video.pause();
  video.removeAttribute("poster");
  function reveal() {
    if (controller.signal.aborted) return;
    if (hold) {
      hold.classList.add("film-handoff-ready");
      const old = hold;
      setTimeout(() => { if (!controller.signal.aborted) old.remove(); }, 240);
    }
  }
  video.addEventListener("loadeddata", () => {
    if (autoplay && video.requestVideoFrameCallback) video.requestVideoFrameCallback(reveal);
    else reveal();
  }, { once: true, signal: controller.signal });
  video.src=src;
  video.load();
  if (autoplay) video.play().catch(() => { if (video.readyState >= 2) reveal(); });
}

function setFilmDescription(heading, project) {
  const header = heading.closest("header");
  header.querySelector(".film-description")?.remove();
  if (!project.showFilmDescription || !project.description) return;
  const note = document.createElement("p");
  note.className = "film-description";
  note.lang = filmTitleLanguage(project.description);
  note.dir = "auto";
  note.textContent = project.description;
  header.append(note);
}

function mountStandaloneFilm(project,category) {
  content.innerHTML='<article class="project-page standalone-film-page" aria-labelledby="title"><header class="standalone-film-header"><h1 id="title" tabindex="-1" dir="auto" lang="' + filmTitleLanguage(project.title) + '">' +
    project.title + '</h1><a class="nav-control back-link" href="#' + category.id + '">Retour <span class="close-mark" aria-hidden="true"></span></a></header>' +
    '<div class="standalone-film-stage"><div class="standalone-film-screen" style="--film-ratio:' + (project.aspect ?? 16/9) + '">' +
    filmPlayerMarkup(project.clip,projectImage(project),project.title,project.portraitFilm,project.portraitFilm) + '</div></div></article>';
  setFilmDescription(content.querySelector("#title"), project);
  mountFilmPlayer(content, { coverFade:true, fallbackSource:project.fallbackClip });
  installFilmPoster(content,project);
  const player = content.querySelector(".film-player");
  const video = player.querySelector("video");
  disposeView = () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
}
