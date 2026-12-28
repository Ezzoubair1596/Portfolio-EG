
const categories = [
  { id: "videos", name: "Vidéos & créations", short: "Vidéos, animations, séries", detail: "Vidéos, animations et séries." },
  { id: "graphisme", name: "Design graphique", short: "Identités, affiches, visuels", detail: "Identités visuelles et affiches." },
  { id: "audio", name: "Création sonore", short: "Voix, podcasts, séries", detail: "Voix, montage audio, ambiances et habillages sonores." },
  { id: "edition", name: "Livres & édition", short: "Couvertures, pages, maquettes", detail: "Couvertures, mise en page et aperçus à feuilleter." },
  { id: "imprimes", name: "Imprimés & signalétique", short: "Affiches, brochures, panneaux", detail: "Supports prêts à imprimer, du petit format à la signalétique." },
  { id: "objets", name: "Packaging & textile", short: "Emballages, vêtements, objets", detail: "Créations graphiques appliquées à des emballages, vêtements et objets." },
  { id: "social", name: "Réseaux sociaux", short: "Stories, Reels et visuels verticaux", detail: "Designs et vidéos en 9:16." }
];

const projects = [
  ...portfolioBooks,
  ...portfolioPackaging,
  ...portfolioVideoSeries,
  ...portfolioAudioWorks.flatMap(work => work.tracks.map(track => ({
    ...track, category: "audio", workId: work.id, language: "ar", image: work.image,
    format: track.episode ? "الحلقة " + track.episode : work.subtitle,
    role: work.subtitle, description: work.note ?? work.subtitle, publishedWork: true
  }))),
  ...portfolioNewCollections
];

const portraitImage = { src: "assets/eg-portrait.webp", alt: "Ezzoubair Ghazaouat" };

const content = document.querySelector("#contenu");
function pageScroller() {
  return content.hasAttribute("data-room-scroll") ? content : document.scrollingElement;
}
const portal = document.querySelector(".portal");
const previewWait = document.querySelector(".preview-wait");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const phoneNavigation = matchMedia("(max-width:680px), (pointer:coarse) and (max-height:680px)").matches;
// Old WebKit exposes MediaQueryList.addListener but not EventTarget.
function watchPortfolioMedia(query, change) {
  if (query.addEventListener) {
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }
  query.addListener(change);
  return () => query.removeListener(change);
}
function watchPortfolioSize(element, resize) {
  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }
  window.addEventListener("resize", resize);
  return () => window.removeEventListener("resize", resize);
}

// Older iOS WebViews have no native dialog. Keep the entrance and audio
// controls reachable without changing the browser's prototypes.
function supportPortfolioDialog(dialog) {
  if (!dialog || typeof dialog.showModal === "function") return;
  let previous;
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("data-fallback-dialog", "");
  dialog.showModal = () => {
    previous = document.activeElement;
    dialog.open = true;
    dialog.setAttribute("open", "");
    dialog.querySelector("button:not([hidden])")?.focus({preventScroll:true});
  };
  dialog.close = () => {
    if (!dialog.open) return;
    dialog.open = false;
    dialog.removeAttribute("open");
    if (previous?.isConnected) previous.focus({preventScroll:true});
    dialog.dispatchEvent(new Event("close"));
  };
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape" && dialog.dispatchEvent(new Event("cancel", {cancelable:true}))) dialog.close();
  });
}

const supportsFocusVisible = window.CSS && CSS.supports("selector(:focus-visible)");
function isEmbeddedBrowser() {
  const ua = navigator.userAgent;
  return /\bwv\b|FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|Bytedance|Snapchat|MicroMessenger|Line\/|LinkedInApp|Twitter|GSA\/|WebView|Threads\/|Pinterest\//i.test(ua)
    || (/AppleWebKit/i.test(ua) && !/Safari\//i.test(ua));
}
const inAppProfile = phoneNavigation && isEmbeddedBrowser();
function isProfileDocument(url = location) {
  return new URLSearchParams(url.search).get("view") === "about";
}
function isProfileRoute(url = location) {
  return url.hash === "#about" || (!url.hash && isProfileDocument(url));
}

// Keep the same effects across devices. Limit speculative work, not motion.
const conserveResources = navigator.connection?.saveData ||
  (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4) ||
  (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4);
document.documentElement.toggleAttribute("data-mobile-performance", phoneNavigation);
const preview = document.querySelector("#work-preview");
const previewBody = preview.querySelector(".preview-body");
const previewQueue = preview.querySelector(".preview-queue");
const previewZoom = preview.querySelector(".preview-zoom");
const designVideoToggle = preview.querySelector(".preview-design-toggle");
let previewState;
let disposeView = () => {};
let journey;

function getCategory(id) {
  return categories.find(category => category.id === id);
}

function projectImage(project) {
  return project.image ?? worldIconPath(project.category);
}

function projectHref(project) {
  return project.collectionParentId ? `#${project.category}/${project.collectionParentId}/view/${project.collectionViewIndex}` : `#${project.category}/${project.id}`;
}

function projectMeta(project) {
  return [project.format, project.genre].filter(Boolean).join(" · ");
}

function isSocialPhoto(project) {
  return project.category === "social" && !project.clip;
}

function projectDisplayTitle(project) {
  return isSocialPhoto(project) || project.hideSocialTitle ? project.group || "Créations" : project.title;
}

function artwork(project, extra = "", variant = project.variant ?? "") {
  return `<div class="art art-${variant} ${extra}" aria-hidden="true">
    <img src="${projectImage(project)}" alt="" decoding="async">
  </div>`;
}

const footerSocial = [
  { name: "Facebook", icon: "facebook", href: "https://www.facebook.com/ezzoubair.ghazaouat/" },
  { name: "Instagram", icon: "instagram", href: "https://www.instagram.com/ezzoubair_ghazaouat?evlk=MWl5Nnl0OXVwYTd1cQ==" },
  { name: "X", icon: "x", href: "https://x.com/ezzoubair9" }
];

function mountHome() {
  content.innerHTML = `<section class="home" aria-labelledby="title">
    <div class="home-scene" aria-hidden="true"><div class="home-preview">${categories.map(({id}) => `<div class="studio-art" data-studio-art="${id}"><img alt="" decoding="async" fetchpriority="low"></div>`).join("")}</div></div>
    <h1 id="title" tabindex="-1"><span>Ezzoubair</span> <span>Ghazaouat</span></h1>
    <p class="byline">Infographiste &amp; Éditeur</p>
    <div class="network">
      <canvas class="network-lines" aria-hidden="true"></canvas>
      <span class="network-anchor" aria-hidden="true"></span>
      <div class="portrait-orbit">
        <div class="portrait">${portraitImage.src ? `<img src="${portraitImage.src}" alt="${portraitImage.alt}"><img class="portrait-hem" src="${portraitImage.src}" alt="" aria-hidden="true" draggable="false">` : ""}</div>
        ${portraitImage.src ? `<img class="portrait-crown" src="${portraitImage.src}" alt="" aria-hidden="true" draggable="false">` : ""}
      </div>
      <nav class="nodes" aria-label="Domaines de création">
        ${categories.map((category, index) => `<a href="#${category.id}" class="node ${category.id}" data-world-link="${category.id}" aria-label="${category.name}" style="--delay:${index * 37}ms">
          <span class="node-thumb"><img src="${worldIconPath(category.id)}" alt="" decoding="async"></span>
          <span><strong class="node-heading">${category.name.replace(/ (\S+)$/, '<span class="node-tail"> $1</span>')}</strong><span class="node-copy">${category.short}</span></span>
        </a>`).join("")}
      </nav>
    </div>
    ${phoneNavigation
      ? '<a href="#about" class="about-open" aria-controls="about-profile" aria-expanded="false">About me</a>'
      : '<button type="button" class="about-open" aria-controls="about-profile" aria-expanded="false">About me</button>'}
    ${aboutProfileMarkup()}
    <footer class="home-signature">
      <button type="button" class="home-sound" aria-label="Couper la musique"><svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16C7 16 8 22 12 22S16 10 20 10 24 16 29 16"/></svg></button>
      <div class="home-credit">
        <small>© EZZOUBAIR GHAZAOUAT 2027</small>
        <div class="home-social" aria-label="Réseaux sociaux">${footerSocial.map(({ name, icon, href }) =>
          `<a href="${browseSafe(href)}" target="_blank" rel="noopener noreferrer" aria-label="${name}"><img src="assets/icons/${icon}.svg" alt=""></a>`).join("")}</div>
      </div>
    </footer>
  </section>`;
  mountNetwork();
  mountAboutProfile(content.querySelector(".home"));
}

function aboutProfileMarkup() {
  const experience = [
    ["2024–2027", "Excel Academy"],
    ["2023", "Groupe des instituts Excel"],
    ["2023", "JINO PUB - Marrakech"],
    ["2021–2022", "EL WATANYA"],
    ["2015–2020", "Freelance"]
  ];
  const software = [
    ["Ps", "Photoshop", "#8ed7fc", "#102b52"], ["Ai", "Illustrator", "#ffbf7e", "#4b2b1a"],
    ["Id", "InDesign", "#ff99bc", "#50243b"], ["Pr", "Premiere Pro", "#cdc4ff", "#302655"],
    ["Ae", "After Effects", "#bcbbff", "#30265d"], ["blender", "Blender", "#ff943f", "#252935"],
    ["davinci-resolve.svg", "DaVinci Resolve", "#c3dcff", "#273347"],
    ["vegas-pro.svg", "VEGAS Pro", "#9fe2ff", "#24364f"],
    ["vs-code.svg", "VS Code", "#86dbff", "#19364b"], ["obs-studio.svg", "OBS Studio", "#eee2dd", "#39303d"]
  ];
  const lineIcon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const blender = `<svg viewBox="0 0 128 128" aria-hidden="true">
    <path fill="#ea7600" d="M39.5 74.5 14.4 95C10 98.5 4 98.5 1.4 95S.1 86 4.6 82.5L51 48H25C16 48 16 35 28.5 35H79L62 21.5C57 17 66 9 72.5 14L112.5 44.5C122.5 52 128 63 128 75.5C128 98 108 115.6 83.5 115.6C60 115.6 39.2 99 39.2 79z"/>
    <ellipse cx="83.6" cy="72" rx="27.2" ry="24.5" fill="#fff"/>
    <ellipse cx="83.6" cy="70.8" rx="17.3" ry="15.6" fill="#265787"/>
  </svg>`;
  const telephone = lineIcon("M7 3H4.5a1.5 1.5 0 0 0-1.5 1.7A17.8 17.8 0 0 0 19.3 21a1.5 1.5 0 0 0 1.7-1.5V17l-4.8-2-1.8 2.2A14 14 0 0 1 6.8 9.6L9 7.8 7 3Z");
  const envelope = lineIcon("M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm0 2 8 6 8-6");
  return `<section id="about-profile" class="about-profile" aria-labelledby="about-title" inert>
    <div class="about-content">
      <button type="button" class="about-close">${mediaIcon("left")} Retour à l’accueil</button>
      <header>
        <span class="about-name">Ezzoubair Ghazaouat</span>
        <h2 id="about-title">À propos</h2>
        <p>Infographiste et éditeur spécialisé dans la communication visuelle, le design éditorial et la création audiovisuelle. Une approche créative qui conjugue rigueur graphique, sens esthétique et maîtrise technique, au service d’identités visuelles singulières et de contenus à forte valeur expressive, sur supports imprimés et numériques.</p>
      </header>
      <div class="about-columns">
        <section aria-labelledby="about-experience">
          <h3 id="about-experience">Acquis</h3>
          <ol class="about-timeline">${experience.map(([date, place, detail]) =>
            `<li><span>${date}</span><strong>${place}</strong>${detail ? `<small>${detail}</small>` : ""}</li>`).join("")}</ol>
        </section>
        <div class="about-specialties">
          <section aria-labelledby="about-skills">
            <h3 id="about-skills">Compétences</h3>
            <ul class="about-skills"><li>Gestion</li><li>Direction</li><li>Organisation</li><li>Esprit d’équipe</li><li>Communication</li></ul>
          </section>
          <section aria-labelledby="about-software">
            <h3 id="about-software">Logiciels</h3>
            <ul class="about-software">${software.map(([mark, label, color, background]) =>
              `<li><span class="about-tool-mark" aria-hidden="true" style="--tool-ink:${color};--tool-surface:${background}">${mark === "blender"
                ? blender : mark.endsWith(".svg")
                  ? `<img src="assets/icons/${mark}" alt="">` : mark}</span>${label}</li>`).join("")}</ul>
          </section>
        </div>
      </div>
      <section class="about-contact" aria-labelledby="about-contact-title">
        <h3 id="about-contact-title">Contact</h3>
        <div class="about-contact-links">
          <a href="https://wa.me/212713293627" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp au 07 13 29 36 27" title="Ouvrir WhatsApp">${telephone}<span>07&#8239;13&#8239;29&#8239;36&#8239;27</span></a>
          <a href="mailto:ezzoubair@live.fr">${envelope}<span>ezzoubair@live.fr</span></a>
        </div>
      </section>
    </div>
  </section>`;
}

// Let embedded browsers that expose a system close request use the same
// action as the return button. Release it before leaving the profile.
let profileWatcher;
function watchProfileBack(close) {
  profileWatcher?.destroy();
  profileWatcher = undefined;
  if (!close || typeof window.CloseWatcher !== "function") return;
  try {
    profileWatcher = new window.CloseWatcher();
    profileWatcher.onclose = () => close.click();
  } catch { /* URL history still handles Back. */ }
}

function showAbout(home, active, keyboard = false) {
  if (home.hasAttribute("data-about") === active) return;
  const open = home.querySelector(".about-open");
  const close = home.querySelector(".about-close");
  const profile = home.querySelector(".about-profile");
  home.toggleAttribute("data-about", active);
  open.setAttribute("aria-expanded", String(active));
  open.inert = active;
  home.querySelector(".nodes").inert = active;
  profile.inert = !active;
  home.scrollTop = 0;
  if (active) profile.scrollTop = 0;
  if (inAppProfile) watchProfileBack(active ? close : null);
  if (inAppProfile && active && !keyboard) {
    // Start touch navigation at the labelled region, leaving the button
    // available as the first Tab stop with its normal keyboard indicator.
    profile.tabIndex = -1;
    profile.style.outline = "none";
    profile.focus({ preventScroll: true });
  } else {
    (active ? close : open).focus({ preventScroll: true });
  }
}

function mountAboutProfile(home) {
  const link = home.querySelector(".about-open");
  if (!phoneNavigation) {
    link.addEventListener("click", () => showAbout(home, true));
  } else if (inAppProfile || !window.CSS || !CSS.supports("height", "100dvh")) {
    const url = new URL(location.href);
    url.searchParams.set("view", "about");
    url.hash = "";
    link.href = url.href;
    link.addEventListener("click", event => {
      if (!plainActivation(event)) return;
      if (inAppProfile) {
        event.preventDefault();
        if (home.hasAttribute("data-about")) return;
        // Record a distinct URL during the tap without unloading the playing audio.
        try {
          history.pushState({ portfolioDepth:0, portfolioAbout:true }, "", link.href);
        } catch { /* WebViews that restrict history can still open and close in place. */ }
        showAbout(home, true, event.detail === 0);
        return;
      }
      // Keep the regular document navigation on older standalone browsers.
      history.replaceState({ ...history.state, portfolioHomeReady:true }, "");
    });
  }
  function exitAbout() {
    if (!home.hasAttribute("data-about")) return;
    if (isProfileRoute()) {
      const referrer = document.referrer && new URL(document.referrer);
      const fromHome = isProfileDocument() && referrer && referrer.origin === location.origin
        && referrer.pathname === location.pathname && referrer.searchParams.get("view") !== "about";
      if ((fromHome || history.state?.portfolioAbout) && history.length > 1) {
        history.back();
        return;
      }
      // A direct link or a WebView with a stripped referrer must stay on site.
      history.replaceState({ portfolioDepth:0 }, "", profileHomeUrl().href + "#accueil");
    }
    showAbout(home, false);
  }
  home.querySelector(".about-close").addEventListener("click", exitAbout);
  home.addEventListener("keydown", event => {
    if (event.key === "Escape" && home.hasAttribute("data-about")) {
      if (inAppProfile) event.preventDefault();
      exitAbout();
    }
  });
  if (isProfileRoute()) showAbout(home, true);
}
function profileHomeUrl() {
  const url = new URL(location.href);
  if (isProfileDocument()) url.searchParams.delete("view");
  url.hash = "";
  return url;
}

function mountNetwork() {
  const home = content.querySelector(".home");
  portfolioMusic.bind(home.querySelector(".home-sound"));
  const studioScenes = [...home.querySelectorAll("[data-studio-art]")];
  function loadStudioScene(scene, priority = "low") {
    const photo = scene.querySelector("img");
    photo.fetchPriority = priority;
    if (photo.getAttribute("src")) return;
    const world = scene.dataset.studioArt;
    const studio = world === "videos" ? "studio-51" : "studio-50";
    photo.addEventListener("load", () => scene.setAttribute("data-ready", ""), { once: true });
    photo.addEventListener("error", () => { photo.src = `assets/worlds/${studio}/${world}.webp`; }, { once: true });
    photo.src = `assets/worlds/home-previews/${world}.webp`;
  }
  if (!phoneNavigation && matchMedia("(any-hover: hover)").matches && !navigator.connection?.saveData) {
    // Leave first paint and the intro free for the actual icons.
    let index = 0;
    const warm = () => {
      if (!home.isConnected || index >= studioScenes.length) return;
      if (document.hidden || home.hasAttribute('data-intro-arrival')) {
        setTimeout(warm, 500);
        return;
      }
      loadStudioScene(studioScenes[index++]);
      if (index < studioScenes.length) setTimeout(warm, conserveResources ? 550 : 280);
    };
    setTimeout(warm, 2200);
  }
  const network = home.querySelector(".network");
  const canvas = network.querySelector("canvas");
  const anchor = network.querySelector(".network-anchor");
  const links = [...network.querySelectorAll(".node")];
  const colors = links.map(link => getComputedStyle(link).getPropertyValue("--node-accent").trim());
  const ctx = canvas.getContext("2d");
  let curves = [];
  let canvasWidth = 0;
  let canvasHeight = 0;
  let mobileOrbit = false;
  let hovered = null;
  let keyboardFocus = null;
  let active = -1;
  let pulseStart = 0;
  let lineStart;
  let frame = 0;
  let arrivalCleanup, paintDelay;
  const lineDuration = 920;

  function beginArrival() {
    lineStart = performance.now() + 650;
    if (!canvas.clientWidth) home.setAttribute("data-network-ready", "");
    else redraw();
    arrivalCleanup = setTimeout(() => home.removeAttribute("data-intro-arrival"), phoneNavigation ? 2900 : 2650);
  }
  home.addEventListener("portfolio-arrival", beginArrival, {once:true});

  function bezierSlice(points, t) {
    const mix = (a, b) => a + (b - a) * t;
    const ab = mix(points[0], points[1]), bc = mix(points[1], points[2]), cd = mix(points[2], points[3]);
    const abc = mix(ab, bc), bcd = mix(bc, cd);
    return [ab, abc, mix(abc, bcd)];
  }

  // Angles are measured from the right. The spaces between arcs clear both
  // lines of each caption, even where the caption crosses the outer circle.
  function paintOrbit(reach) {
    ctx.save();
    ctx.translate(canvasWidth / 2, canvasHeight / 2);
    ctx.scale(canvasWidth / 1000, canvasHeight / 1000);
    ctx.lineWidth = 1.8;
    function arc(radius, from, to) {
      const start = from * Math.PI / 180, end = to * Math.PI / 180;
      const gold = ctx.createLinearGradient(radius * Math.cos(start), radius * Math.sin(start),
                                            radius * Math.cos(end), radius * Math.sin(end));
      gold.addColorStop(0, "#eab27800");
      gold.addColorStop(.46, "#ffe0aa");
      gold.addColorStop(1, "#eab27800");
      ctx.strokeStyle = gold;
      ctx.beginPath();
      ctx.arc(0, 0, radius, start, start + (end - start) * reach);
      ctx.stroke();
    }
    for (const [a,b] of [[-123,-104],[-76,-57],[-24,-4],[37,49],[80,100],[131,143],[184,204]]) arc(403,a,b);
    ctx.fillStyle = "#ffe7bc";
    for (let i = 0; i < 4; i++) {
      arc(181, 12, 76);
      ctx.fillRect(180, -1.1, 21 * reach, 2.2);
      ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
  }

  function paint(now) {
    frame = 0;
    if (!ctx || (!mobileOrbit && !curves.length)) return;
    clearTimeout(paintDelay);
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    const drawing = lineStart !== undefined && !reducedMotion.matches;
    const progress = drawing ? Math.max(0, Math.min(1, (now - lineStart) / lineDuration)) : 1;
    const reach = progress * progress * (3 - 2 * progress);
    if (progress === 1 && lineStart !== undefined) {
      lineStart = undefined;
      home.setAttribute("data-network-ready", "");
    }
    if (!progress) {
      paintDelay = setTimeout(() => { frame = requestAnimationFrame(paint); }, Math.max(0,lineStart-now-12));
      return;
    }
    if (mobileOrbit) {
      paintOrbit(reach);
      if (progress < 1) frame = requestAnimationFrame(paint);
      return;
    }
    curves.forEach(({ xs, ys }, index) => {
      const lit = index === active;
      const lineX = progress < 1 ? bezierSlice(xs, reach) : xs.slice(1);
      const lineY = progress < 1 ? bezierSlice(ys, reach) : ys.slice(1);
      ctx.globalAlpha = lit ? .98 : .5;
      ctx.strokeStyle = colors[index];
      ctx.lineWidth = lit ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      ctx.bezierCurveTo(lineX[0], lineY[0], lineX[1], lineY[1], lineX[2], lineY[2]);
      ctx.stroke();
      ctx.fillStyle = colors[index];
      ctx.beginPath();
      ctx.arc(xs[0], ys[0], lit ? 3.5 : 2.25, 0, Math.PI * 2);
      ctx.fill();
      const t = (now - pulseStart) / 670;
      if (progress === 1 && (!lit || t < 0 || t >= 1 || reducedMotion.matches)) return;
      const tipX = progress < 1 ? lineX[2] : bezierSlice(xs, t)[2];
      const tipY = progress < 1 ? lineY[2] : bezierSlice(ys, t)[2];
      ctx.save();
      ctx.globalAlpha = progress < 1 ? .8 - progress * .34 : .98;
      ctx.shadowColor = colors[index];
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(tipX, tipY, progress < 1 ? 2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    if (!reducedMotion.matches) {
      if (progress < 1 || (active >= 0 && now - pulseStart < 670)) {
        frame = requestAnimationFrame(paint);
      }
    }
  }

  function redraw() {
    cancelAnimationFrame(frame);
    paint(performance.now());
  }

  function measure() {
    home.style.setProperty("--network-top", `${network.offsetTop}px`);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvasWidth = width;
    canvasHeight = height;
    if (!ctx || !width || !height) {
      curves = [];
      if (lineStart !== undefined) {
        lineStart = undefined;
        home.setAttribute("data-network-ready", "");
      }
      return;
    }
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
    if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    mobileOrbit = getComputedStyle(network).getPropertyValue("--mobile-orbit").trim() === "1";
    if (mobileOrbit) { curves = []; redraw(); return; }
    // The lines keep the home coordinates while the portrait moves into the profile.
    const radius = anchor.offsetWidth * .553;
    const centerX = anchor.offsetLeft;
    const centerY = anchor.offsetTop;
    curves = links.map((link, index) => {
      if (link.dataset.worldLink === "social") {
        const y = link.offsetTop - link.offsetHeight / 2;
        return { xs: [centerX, centerX, centerX, centerX], ys: [centerY + radius, centerY + radius + 16, y - 16, y] };
      }
      const side = index < 3 ? -1 : 1;
      const angle = (index % 3 - 1) * .65;
      const startX = centerX + side * radius * Math.cos(angle);
      const startY = centerY + radius * Math.sin(angle);
      const endX = link.offsetLeft + (side < 0 ? link.offsetWidth : 0);
      const endY = link.offsetTop;
      const bend = (endX - startX) * .47;
      return { xs: [startX, startX + bend, endX - bend, endX], ys: [startY, startY, endY, endY] };
    });
    redraw();
  }

  function highlight() {
    const link = hovered ?? keyboardFocus;
    const index = links.indexOf(link);
    if (index === active) return;
    active = index;
    if (link) {
      home.dataset.preview = link.dataset.worldLink;
      const scene = studioScenes.find(node => node.dataset.studioArt === home.dataset.preview);
      if (scene) loadStudioScene(scene, "high");
      if (!journey) portfolioMusic.hover(index);
      home.style.setProperty("--hover-accent", colors[index]);
    } else {
      delete home.dataset.preview;
    }
    pulseStart = performance.now();
    redraw();
  }

  links.forEach((link, index) => {
    link.addEventListener("pointerenter", event => {
      if (event.pointerType === "touch") return;
      hovered = link;
      highlight();
    });
    link.addEventListener("pointerleave", () => {
      if (hovered === link) hovered = null;
      highlight();
    });
    link.addEventListener("focus", () => {
      if (supportsFocusVisible && link.matches(":focus-visible")) keyboardFocus = link;
      highlight();
    });
    link.addEventListener("blur", () => {
      if (keyboardFocus === link) keyboardFocus = null;
      highlight();
    });
  });

  const stopMeasurement = watchPortfolioSize(network, measure);
  disposeView = () => {
    if (inAppProfile) watchProfileBack(null);
    stopMeasurement();
    clearTimeout(arrivalCleanup);
    clearTimeout(paintDelay);
    portfolioMusic.unbind();
    cancelAnimationFrame(frame);
  };
  measure();
}

function localNavigation(category, project = false) {
  const destinations = {
    videos: "aux vidéos", graphisme: "aux créations", audio: "aux pistes",
    edition: "aux livres", imprimes: "aux imprimés", objets: "aux objets",
    social: "aux réseaux sociaux"
  };
  const books = project && category.id === "edition";
  const home = `<a class="nav-control home-link" href="#accueil"><span class="home-mark" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 10h-11m0 0 4-4m-4 4 4 4"/></svg></span>Accueil</a>`;
  const back = project ? `<a class="nav-control back-link" href="#${category.id}">${books ? `<img class="book-return-icon" src="${worldIconPath("edition")}" alt="">` : ""}Retour ${destinations[category.id]}</a>` : "";
  return `<nav class="local-nav${books ? " book-local-nav" : ""}" aria-label="Navigation">${books ? home + back : back + home}</nav>`;
}

function sceneTitle(category) {
  const lines = {videos:['Vidéos &','créations'],social:['Réseaux','sociaux'],objets:['Packaging','& textile'],imprimes:['Imprimés &','signalétique']}[category.id];
  const title = lines ? lines[0] + ' <span class="headline-line">' + lines[1] + '</span>' : category.name;
  return `<div class="collection-signature">
    <span class="collection-emblem-slot"><img class="collection-emblem" src="${worldIconPath(category.id)}" alt=""></span>
    <h1 class="scene-title" id="title" tabindex="-1">${title}</h1>
    <p class="scene-copy">${category.id === "social" ? 'Designs et vidéos en 9:16<span class="social-detail-tail">, pensés pour le téléphone</span>.' : category.detail}</p>
  </div>`;
}

function sceneHeading(category, classes, project = false) {
  return `<header class="${classes} collection-heading">
    ${localNavigation(category, project)}
    ${sceneTitle(category)}
  </header>`;
}

function searchMark() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10.6" cy="10.6" r="5.8"/><path d="m15 15 4 4"/></svg>';
}

function mountCompactSearch(root, field, {title = "Rechercher une création", chooseCollection = false} = {}) {
  trackCollectionInput(root);
  const releasePicker = root.matches('.film-room,.print-room,.material-room,.social-gallery') ? mobileCollectionBar(root) : null;
  const nav = root.querySelector(".collection-heading > .local-nav");
  const input = field.querySelector("input");
  const control = document.createElement("button");
  control.type = "button";
  control.className = "phone-search-toggle";
  control.innerHTML = searchMark();
  control.setAttribute("aria-label", "Rechercher");
  control.setAttribute("aria-expanded", "false");
  control.setAttribute("aria-haspopup", "dialog");
  const dialog = document.createElement("dialog");
  dialog.id = "phone-search";
  dialog.className = "phone-search-dialog";
  supportPortfolioDialog(dialog);
  dialog.setAttribute("aria-labelledby", "phone-search-title");
  dialog.innerHTML = `<div class="phone-search-sheet">
    <div class="phone-search-heading"><h2 id="phone-search-title">${title}</h2>
    <button type="button" data-close-search aria-label="Fermer la recherche">×</button></div>
    <div class="phone-search-body"></div>
    ${chooseCollection ? '' : '<button type="button" class="phone-search-results" data-close-search>Voir les résultats</button>'}
  </div>`;
  const location = document.createComment("Desktop search");
  field.before(location);
  control.setAttribute("aria-controls", dialog.id);
  nav.append(control);
  root.append(dialog);
  root.setAttribute("data-compact-search", "");

  control.addEventListener("click", () => {
    if (dialog.open) return;
    dialog.querySelector(".phone-search-body").append(field);
    field.hidden = false;
    control.setAttribute("aria-expanded", "true");
    dialog.showModal();
    input.focus({preventScroll:true});
  });
  dialog.addEventListener("close", () => {
    if (chooseCollection) field.hidden = true;
    location.after(field);
    control.setAttribute("aria-expanded", "false");
    if (control.getClientRects().length) control.focus({preventScroll:true});
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog || event.target.closest("[data-close-search], [data-social-group]")) dialog.close();
  });
  input.addEventListener("input", () => {
    if (!chooseCollection) control.toggleAttribute("data-has-query", Boolean(input.value.trim()));
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && dialog.open && !chooseCollection && !event.isComposing) {
      event.preventDefault();
      dialog.close();
    }
  });
  const phone = matchMedia("(max-width: 680px)");
  const closeOnDesktop = () => { if (!phone.matches && dialog.open) dialog.close(); };
  const stopWatchingPhone = watchPortfolioMedia(phone, closeOnDesktop);
  return () => {
    releasePicker?.();
    stopWatchingPhone();
    if (dialog.open) dialog.close();
  };
}

function mountCinema(category, items, saved) {
  mountBrowseBoard(category,items.filter(p=>p.publishedWork));
}

function mountAtelier(category, items) {
  mountBrowseBoard(category, items);
}

function trackTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function mountListeningRoom(category, items, saved) {
  mountAudioLibrary(category, items, saved);
}

function mountReadingRoom(category, items, saved) {
  mountBookLibrary(category, items, saved);
}

function mountPress(category, items) {
  mountBrowseBoard(category, items);
}

function mountShowroom(category, items, saved) {
  mountProductStudio(category, items, saved);
}

function mountSocial(category, items) {
  const collections = socialCollections(items);
  content.innerHTML = `<section class="scene social-gallery" data-collection-view aria-labelledby="title">
    <div class="social-backdrops" aria-hidden="true">
      ${["instagram", "tiktok", "facebook", "youtube"].map(platform => `<i data-social-palette="${platform}"></i>`).join("")}
    </div>
    <header class="social-title collection-heading">
      ${localNavigation(category)}
      <div class="social-masthead">
        ${sceneTitle(category)}
        <div class="social-platforms">
          <button type="button" class="social-motion" data-social-auto aria-label="Suspendre le défilement automatique"></button>
          <nav id="social-collection-rail" class="phone-collection-rail social-collection-rail" aria-label="Collections">
            <button type="button" data-social-group="" aria-pressed="true">${museumCollectionIcon("Tous")}<span>Toutes</span></button>
            ${[...collections.keys()].map(name => `<button type="button" data-social-group="${browseSafe(name)}" aria-pressed="false"><span>${socialText(name)}</span></button>`).join("")}
          </nav>
          <button type="button" class="social-collection-next" aria-controls="social-collection-rail"
            aria-label="Voir les collections suivantes" hidden>${mediaIcon("right")}</button>
          <div class="social-category">
            <button type="button" class="social-category-trigger" aria-label="Chercher ou choisir une collection" aria-expanded="false" aria-controls="social-categories">${folderSymbol()}<span class="social-collection-search-mark">${searchMark()}</span><span class="category-name">Toutes les collections</span><span class="category-chevron" aria-hidden="true"></span></button>
            <div id="social-categories" class="social-category-panel" hidden>
              <input type="search" placeholder="Trouver une collection…" aria-label="Trouver une collection">
              <div class="social-category-options">
                <button type="button" data-social-group="" aria-pressed="true">Toutes les collections</button>
                ${[...collections.keys()].map(name=>`<button type="button" data-social-group="${browseSafe(name)}" aria-pressed="false">${socialText(name)}</button>`).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
    <section class="social-carousel" role="region" aria-roledescription="carrousel" aria-label="Stories et Reels">
      <div class="social-stage">
        <button type="button" class="social-arrow social-prev" data-social-step="-1" aria-label="Créations précédentes" title="Créations précédentes">${mediaIcon("left")}</button>
        <div class="social-viewport"><div class="social-track"></div></div>
        <button type="button" class="social-arrow social-next" data-social-step="1" aria-label="Créations suivantes" title="Créations suivantes">${mediaIcon("right")}</button>
      </div>
      <span class="social-announcement" aria-live="polite" aria-atomic="true"></span>
    </section>
  </section>`;
  const releaseCategory = mountSocialCategory(content);
  const root = content.querySelector(".social-gallery");
  const releaseSearch = mountCompactSearch(root, root.querySelector(".social-category-panel"),
    {title:"Chercher une collection", chooseCollection:true});
  const carousel = mountSocialCarousel(content, collections);
  disposeView=()=>{carousel.dispose();releaseCategory();releaseSearch();};
  return carousel.ready;
}

const collectionViews = {
  videos: mountCinema,
  graphisme: mountAtelier,
  audio: mountListeningRoom,
  edition: mountReadingRoom,
  imprimes: mountPress,
  objets: mountShowroom,
  social: mountSocial
};

function specs(project) {
  const fields = [["Type", project.format], ["Travail présenté", project.role], ...(project.specs ?? [])];
  return `<dl class="specs">${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

function projectFeature(project) {
  if (project.clip) {
    return `<figure class="feature">
      ${filmPlayerMarkup(project.clip, projectImage(project), project.title, project.category === "social" || project.portraitFilm, project.portraitFilm)}
      ${project.runtime ? `<figcaption>${project.runtime}</figcaption>` : ""}
    </figure>`;
  }
  if (project.audio) {
    return `<figure class="feature">
      ${artwork(project, "listening-art")}
      <audio class="audio-controls" controls preload="none" src="${project.audio}" aria-label="Écouter l’enregistrement"></audio>
      ${project.runtime ? `<figcaption>${project.runtime}</figcaption>` : ""}
    </figure>`;
  }
  return `<figure class="feature">
    <button class="open-visual" type="button" id="enlarge" aria-label="Agrandir ${project.title}">
      ${artwork(project)}
      <span class="enlarge-label"><span class="expand-mark" aria-hidden="true"></span>Agrandir</span>
    </button>
  </figure>`;
}

function episodeLanguage(project) {
  if (project.language !== "ar") return "";
  return `dir="${project.episodeDirection === "ltr" ? "ltr" : "rtl"}" lang="ar"`;
}

function seriesLayout(project) {
  const layout = project.episodesRtl ? " episodes-rtl" : "";
  const language = episodeLanguage(project);
  const heading = project.episodeLabels?.heading
    ?? (project.episodesRtl ? "الحلقات" : project.language === "ar" ? "الفيديوهات" : "Vidéos");
  return `<div class="project-layout">
    <figure class="feature">
      <div id="episode-art">${artwork(project)}</div>
      <figcaption class="episode-description${layout}" ${language} aria-live="polite" id="episode-description"></figcaption>
    </figure>
    <section class="project-side series-panel${layout}" ${language} aria-labelledby="episode-heading">
      <h2 class="episode-heading" id="episode-heading">${heading}</h2>
      <div class="season-controls" role="group" aria-label="Sélections" ${project.seasons.length===1 ? "hidden" : ""}>
        ${project.seasons.map((_, index) => `<button type="button" class="pill" style="--item:${index}" data-season="${index}" aria-pressed="${index === 0}">${project.language === "ar" ? "المجموعة" : "Sélection"} ${index + 1}</button>`).join("")}
      </div>
      <ol class="episode-list" id="episodes"></ol>
    </section>
  </div>`;
}

function mountSeries(project, root = content, { preload = "metadata", poster = projectImage(project) } = {}) {
  let season = 0;
  let currentEpisode = 0;
  const list = root.querySelector("#episodes");
  const art = root.querySelector("#episode-art");
  const description = root.querySelector("#episode-description");
  const seasonButtons = [...root.querySelectorAll("[data-season]")];
  const language = episodeLanguage(project);
  const itemLabel = project.episodeLabels?.item
    ?? (project.episodesRtl ? "الحلقة" : project.language === "ar" ? "الفيديو" : "Vidéo");

  function selectEpisode(index, play = false) {
    currentEpisode = index;
    const episode = project.seasons[season][index];
    const existingPlayer = art.querySelector(".film-player");
    if (episode.clip && existingPlayer) {
      switchFilmSource(existingPlayer, episode.clip, play);
      existingPlayer.querySelector("video").setAttribute("aria-label", episode.title);
    } else {
      art.querySelector("video")?.pause();
      art.innerHTML = episode.clip
        ? filmPlayerMarkup(episode.clip, poster, episode.title, false, false, preload)
        : artwork(project, "", season > 0 ? "season-two" : project.variant);
      if (episode.clip) mountFilmPlayer(art, { coverFade:project.category === "videos" });
      if (play) art.querySelector("video")?.play().catch(() => {});
    }
    list.querySelectorAll("[data-episode]").forEach(button => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.episode) === index));
    });
    const numberedLabel = itemLabel === "الحلقة" || itemLabel === "الجزء"
      ? `${itemLabel} ${index + 1}`
      : itemLabel;
    description.innerHTML = `<p class="meta">${numberedLabel}</p>
      <h2>${episode.title}</h2>${episode.summary ? `<p>${episode.summary}</p>` : ""}`;
  }

  function renderSeason() {
    list.innerHTML = project.seasons[season].map((episode, index) => `<li style="--item:${Math.min(index, 7)}">
      <button type="button" class="episode" ${language} data-episode="${index}" aria-pressed="false">
        <span class="episode-number" aria-hidden="true">${mediaIcon("play")}</span>
        <strong>${episode.title}</strong>
        ${episode.duration ? `<small>${episode.duration}</small>` : ""}
      </button>
    </li>`).join("");
    selectEpisode(0);
  }

  seasonButtons.forEach(button => button.addEventListener("click", () => {
    if (season === Number(button.dataset.season)) return;
    season = Number(button.dataset.season);
    seasonButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    renderSeason();
  }));
  list.addEventListener("click", event => {
    const button = event.target.closest("[data-episode]");
    if (button) selectEpisode(Number(button.dataset.episode), true);
  });
  renderSeason();
  if (project.autoAdvance) {
    art.querySelector("video")?.addEventListener("ended", event => {
      if (!art.isConnected || !event.target.ended || (root === previewBody && previewState?.closing)) return;
      const next = currentEpisode + 1;
      if (next < project.seasons[season].length) selectEpisode(next, true);
    });
  }
}

function mountProject(project, category) {
  if (project.designVideo) {
    mountBrowseBoard(category, projects.filter(item => item.category === category.id), project.id);
    const source = content.querySelector('.room-work[data-active="true"]');
    if (source) content.firstElementChild.addEventListener("portfolio-ready", () => openInlinePreview(source, project), {once:true});
    return;
  }
  if (project.category === "imprimes" || (project.category === "graphisme" && (project.folder || project.gallery?.length > 1))) {
    collectionViews[project.category](category, projects.filter(p => p.category === project.category));
    const source = [...content.querySelectorAll(".work-link")].find(link => link.getAttribute("href") === projectHref(project));
    const origin = source || content.querySelector(".room-work, .collection-card");
    if (origin) content.firstElementChild.addEventListener("portfolio-ready", () => openInlinePreview(origin, project), {once:true});
    return;
  }
  if(project.category==="objets"&&project.gallery){mountProductStudio(category,projects.filter(item=>item.category==="objets"),{materialProject:project.id});return;}
  if (project.category==="videos" && project.clip && !project.seasons) { mountStandaloneFilm(project,category); return; }
  if (project.pdf) { mountPublishedBook(project, category); return; }
  const title = projectDisplayTitle(project);
  content.innerHTML = `<article class="project-page ${category.id}" aria-labelledby="title">
    ${localNavigation(category, true)}
    <header class="page-heading">
      ${isSocialPhoto(project) || project.hideSocialTitle ? "" : `<p class="meta">${projectMeta(project)}</p>`}
      <h1 class="page-title" id="title" tabindex="-1" dir="auto" lang="${filmTitleLanguage(title)}">${title}</h1>
      <p class="page-copy">${project.description}</p>
    </header>
    ${project.seasons ? seriesLayout(project) : `<div class="project-layout">
      ${projectFeature(project)}
      <aside class="project-side" aria-label="Informations du projet">
        ${specs(project)}
      </aside>
    </div>`}
  </article>`;

  if (project.seasons) mountSeries(project);
  else if (project.clip) mountFilmPlayer(content);
  const media = content.querySelector("audio, video");
  if (media) disposeView = () => {
    content.querySelector("audio, video")?.pause();
  };
  content.querySelector("#enlarge")?.addEventListener("click", event => openInlinePreview(event.currentTarget, project));
}

const inlineCategories = new Set(["videos", "graphisme", "imprimes", "objets", "social"]);

function rectangleFrame(rect) {
  return { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` };
}

function flightTransform(from, to, roll = 0) {
  const x = to.left - from.left + (to.width - from.width) / 2;
  const y = to.top - from.top + (to.height - from.height) / 2;
  return `translate3d(${x}px,${y}px,0) rotate(${roll}deg) scale(${to.width / Math.max(1, from.width)},${to.height / Math.max(1, from.height)})`;
}

// Match the image painted by object-fit:contain, excluding the unused rail space.
function containedArtworkRect(box, aspect) {
  const width = Math.min(box.width, box.height * aspect);
  const height = width / aspect;
  return {width, height, left:box.left + (box.width - width) / 2, top:box.top + (box.height - height) / 2};
}

function makePreviewFlight(visual, rect) {
  // The thumbnail already displayed in the collection provides the first
  // frame, even when the selected video is still loading.
  const layer = document.createElement("div");
  layer.className = "preview-flight";
  layer.setAttribute("aria-hidden", "true");
  let picture;
  if (visual.tagName === "VIDEO" && visual.readyState >= 2 && visual.videoWidth) {
    try {
      picture = document.createElement("canvas");
      const scale = Math.min(1, 1200 / Math.max(visual.videoWidth, visual.videoHeight));
      picture.width = Math.round(visual.videoWidth * scale);
      picture.height = Math.round(visual.videoHeight * scale);
      picture.getContext("2d").drawImage(visual, 0, 0, picture.width, picture.height);
    } catch {
      picture = undefined;
    }
  }
  if (!picture) {
    picture = new Image();
    picture.src = visual.tagName === "VIDEO" ? visual.poster : visual.currentSrc || visual.src;
  }
  const computed = getComputedStyle(visual);
  picture.style.filter = computed.filter;
  picture.style.objectPosition = computed.objectPosition;
  if (visual.closest(".preview-image[data-zoomed]")) {
    picture.style.transformOrigin = "0 0";
    picture.style.transform = computed.transform;
  }
  Object.assign(layer.style, rectangleFrame(rect));
  layer.append(picture);
  preview.append(layer);
  return layer;
}

function stopPreviewPlayback(detach = false) {
  const video = previewBody.querySelector("video");
  video?.pause();
  if (detach && video) {
    video.removeAttribute("src");
    video.load();
  }
}

function renderPreviewProject(project) {
  const state = previewState;
  stopPreviewPlayback(state.showingDesignVideo || state.queue.length > 1);
  state.showingDesignVideo = false;
  designVideoToggle.hidden = !project.designVideo;
  designVideoToggle.textContent = "Voir la vidéo";
  state.project = project;
  state.zoom = { scale: 1, x: 0, y: 0 };
  state.drag = null;
  state.suppressClick = false;
  const type = project.seasons ? "series" : project.category === "social" ? "vertical" : project.clip ? "video" : "image";
  // Buffer the requested film during the cassette animation, keeping the original fade.
  const preload = project.id === "al-aaber-video" ? "auto" :
    state.cassette && preview.dataset.phase === "opening" ? "none" : "metadata";
  const poster = state.fadeToBlack ? "" : projectImage(project);
  preview.dataset.mediaType = type;
  preview.toggleAttribute("data-social-preview", project.category === "social");
  preview.dataset.projectId = project.id;
  const sourceImage = state.source.querySelector("img");
  const dimensions=galleryImageDimensions[project.image];
  const imageAspect=dimensions?dimensions[0]/dimensions[1]:project.width&&project.height?project.width/project.height:sourceImage?.naturalWidth&&sourceImage?.naturalHeight?sourceImage.naturalWidth/sourceImage.naturalHeight:1;
  const aspect = type === "vertical" ? 9 / 16 : project.clip || project.seasons ? project.aspect ?? 16 / 9 : imageAspect;
  preview.style.setProperty("--preview-aspect", aspect);
  const title = state.collectionTitle || projectDisplayTitle(project);
  const heading = preview.querySelector("#preview-title");
  heading.textContent = title;
  heading.dir = project.episodeDirection ?? "auto";
  heading.lang = /[\u0600-\u06ff]/.test(title) ? "ar" : "fr";
  heading.title = project.category === "social" ? title : "";
  setFilmDescription(heading, project);
  const details = ["imprimes", "objets"].includes(project.category) ? (project.specs ?? []).slice(0, 2).map(([, value]) => value) : [];
  const kind = preview.querySelector("#preview-kind");
  kind.hidden = (isSocialPhoto(project) || project.hideSocialTitle) && !state.collectionTitle;
  kind.textContent = [projectMeta(project), ...details].join(" · ");
  previewZoom.hidden = Boolean(project.clip || project.seasons);
  previewZoom.textContent = "2×";
  previewZoom.setAttribute("aria-pressed", "false");
  previewZoom.setAttribute("aria-label", "Agrandir à 200 %");

  preview.dataset.hideCaption=String(Boolean(project.hideCaption));
  if (state.collectionTitle) {
    const video = Boolean(project.clip);
    kind.hidden = true;
    renderDesignCarousel(state.queue, { video, social: true });
  } else if(project.folder || project.category==='imprimes') { renderFolderPreview(project); }
  else if (project.seasons) {
    previewBody.innerHTML = seriesLayout(project);
    previewBody.querySelector("#episode-art").classList.add("preview-media");
    previewBody.querySelector(".episode-description").classList.add("preview-chrome");
    previewBody.querySelector(".project-side").classList.add("preview-chrome");
    mountSeries(project, previewBody, { preload, poster });
  } else {
    previewBody.innerHTML = `<figure class="preview-media art-${project.variant ?? ""}${project.clip ? "" : " preview-image"}"${project.clip ? "" : ' tabindex="0" aria-label="Visuel. Entrée pour agrandir, flèches pour déplacer."'}>
      ${project.clip
        ? filmPlayerMarkup(project.clip, poster, project.title, type === "vertical" || project.portraitFilm, project.portraitFilm, preload)
        : `<img src="${projectImage(project)}" alt="${project.title}" draggable="false">`}
    </figure>`;
    if (project.clip) { mountFilmPlayer(previewBody, { coverFade:project.category === 'videos', fallbackSource:project.fallbackClip }); if(project.category==='social')previewBody.querySelector('video').loop=true; }
    else wireImageZoom(previewBody.querySelector(".preview-image"));
  }
  previewBody.scrollTop = 0;
  installFilmPoster(previewBody,project);
  previewQueue.hidden = Boolean(state.collectionTitle) || state.queue.length < 2;
  previewQueue.querySelector(".preview-position").hidden = true;
}

function updateImagePan(frame, x, y) {
  const zoom = previewState.zoom;
  const bound = (value, size) => Math.min(0, Math.max(size * (1 - zoom.scale), value));
  zoom.x = bound(x, frame.clientWidth);
  zoom.y = bound(y, frame.clientHeight);
  frame.style.setProperty("--pan-x", `${zoom.x}px`);
  frame.style.setProperty("--pan-y", `${zoom.y}px`);
}

function setPreviewZoom(zoomed, point) {
  const frame = previewBody.querySelector(".preview-image");
  if (!frame || !previewState) return;
  const zoom = previewState.zoom;
  zoom.scale = zoomed ? 2 : 1;
  frame.toggleAttribute("data-zoomed", zoomed);
  frame.style.setProperty("--zoom-scale", zoom.scale);
  updateImagePan(frame, zoomed ? -(point?.x ?? frame.clientWidth / 2) : 0, zoomed ? -(point?.y ?? frame.clientHeight / 2) : 0);
  previewZoom.textContent = zoomed ? "1×" : "2×";
  previewZoom.setAttribute("aria-pressed", String(zoomed));
  previewZoom.setAttribute("aria-label", zoomed ? "Ajuster le visuel" : "Agrandir à 200 %");
}

function wireImageZoom(frame) {
  frame.addEventListener("click", event => {
    const state = previewState;
    if (state.suppressClick) {
      state.suppressClick = false;
      return;
    }
    const bounds = frame.getBoundingClientRect();
    setPreviewZoom(state.zoom.scale === 1, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
  });
  frame.addEventListener("pointerdown", event => {
    const state = previewState;
    if (state.zoom.scale === 1 || event.button !== 0) return;
    state.drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, panX: state.zoom.x, panY: state.zoom.y, moved: false };
    frame.setAttribute("data-panning", "");
    frame.setPointerCapture(event.pointerId);
  });
  frame.addEventListener("pointermove", event => {
    const drag = previewState.drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (drag.moved) updateImagePan(frame, drag.panX + dx, drag.panY + dy);
  });
  const finishDrag = event => {
    const state = previewState;
    if (!state?.drag || event.pointerId !== state.drag.pointer) return;
    state.suppressClick = state.drag.moved;
    state.drag = null;
    frame.removeAttribute("data-panning");
  };
  frame.addEventListener("pointerup", finishDrag);
  frame.addEventListener("pointercancel", finishDrag);
  frame.addEventListener("lostpointercapture", event => {
    if (previewState?.drag) finishDrag(event);
  });
  frame.addEventListener("keydown", event => {
    const zoom = previewState.zoom;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setPreviewZoom(zoom.scale === 1);
      return;
    }
    const directions = { ArrowLeft: [38, 0], ArrowRight: [-38, 0], ArrowUp: [0, 38], ArrowDown: [0, -38] };
    const shift = directions[event.key];
    if (zoom.scale > 1 && shift) {
      event.preventDefault();
      updateImagePan(frame, zoom.x + shift[0], zoom.y + shift[1]);
    }
  });
}

function fitPoster(rect, aspect) {
  const width = Math.min(rect.width, rect.height * aspect);
  const height = width / aspect;
  return { left:rect.left + (rect.width - width) / 2, top:rect.top + (rect.height - height) / 2, width, height };
}

function flyCassettePoster(state, target, returning) {
  const seat = state.source.getBoundingClientRect();
  const poster = previewBody.querySelector(".film-playback-cover");
  const aspect = poster?.naturalWidth && poster.naturalHeight
    ? poster.naturalWidth / poster.naturalHeight : target.width / target.height;
  const landscape = target.width > target.height;
  const from = fitPoster(seat, aspect);
  const to = fitPoster(target, aspect);
  const upright = !landscape;
  const angle = upright ? 0 : -22;
  const lift = {...from, top:from.top - Math.min(seat.height * .16, 48)};
  const carrier = document.createElement("div");
  carrier.className = "preview-flight cassette-poster-flight";
  carrier.setAttribute("aria-hidden", "true");
  const image = new Image();
  image.alt = "";
  image.src = poster?.src || projectImage(state.project);
  carrier.append(image);
  Object.assign(carrier.style, rectangleFrame(to));
  preview.append(carrier);
  state.flight = carrier;
  const path = carrier.animate([
    {transform:flightTransform(to,from,angle), opacity:0, easing:"ease-out"},
    {transform:flightTransform(to,lift,angle * .7), opacity:1, offset:.24, easing:"cubic-bezier(.21,.64,.25,1)"},
    {transform:"none", opacity:1}
  ], {duration:720, direction:returning ? "reverse" : "normal", fill:"both"});
  state.caseMotion = [path];
  state.animations.push(path);
  return path;
}

// The moving case lives inside the top-layer dialog, in viewport coordinates.
function flyCassette(state, playerRect, returning) {
  const seat = state.source.getBoundingClientRect();
  const travel = Math.min(seat.height * .16, 65);
  const lift = { left:seat.left, top:seat.top - travel, width:seat.width, height:seat.height };
  const carrier = document.createElement('div');
  carrier.className = 'tape-flight';
  carrier.toggleAttribute('data-phone', Boolean(state.phoneCassette));
  carrier.dataset.series = String(Boolean(state.project.seasons));
  carrier.dataset.posterWide = state.link.dataset.posterWide || 'false';
  carrier.setAttribute('aria-hidden','true');
  carrier.append(state.source.querySelector('.tape-shell').cloneNode(true));
  for (const image of carrier.querySelectorAll('img')) image.loading = 'eager';
  Object.assign(carrier.style, rectangleFrame(seat), {transformOrigin:'center'});
  preview.append(carrier);
  state.flight = carrier;
  const shell = carrier.querySelector('.tape-shell');
  const upright = state.project.portraitFilm;
  const angle = Number(state.link.dataset.tapeAngle || 0);
  const seated = `translateX(-50%) translateZ(0px) rotateZ(0deg) rotateX(-2deg) rotateY(${angle}deg)`;
  const rolls = !upright && carrier.dataset.posterWide === 'true';
  if (state.phoneCassette) {
    const face = shell.querySelector(".tape-face");
    const fw = Math.max(1,face.offsetWidth), fh = Math.max(1,face.offsetHeight);
    const scale = Math.max(playerRect.width / (rolls ? fh : fw), playerRect.height / (rolls ? fw : fh));
    const width = (rolls ? playerRect.height : playerRect.width) / scale;
    const height = (rolls ? playerRect.width : playerRect.height) / scale;
    const cx = face.offsetLeft + fw/2, cy = face.offsetTop + fh/2;
    const dx = (cx-seat.width/2)*scale, dy = (cy-seat.height/2)*scale;
    const landing = {width:seat.width*scale, height:seat.height*scale};
    landing.left = playerRect.left + (playerRect.width-landing.width)/2 - (rolls ? dy : dx);
    landing.top = playerRect.top + (playerRect.height-landing.height)/2 - (rolls ? -dx : dy);
    const insets = [cy-height/2, seat.width-cx-width/2, seat.height-cy-height/2, cx-width/2];
    const clipEnd = "inset(" + insets.map(v => v + "px").join(" ") + " round 3px)";
    const timing = {duration:760, direction:returning ? "reverse" : "normal", fill:"both"};
    const path = carrier.animate([
      {transform:flightTransform(seat, seat), offset:0, easing:"ease-out"},
      {transform:flightTransform(seat, lift), offset:.19, easing:"cubic-bezier(.32,.05,.22,1)"},
      {transform:flightTransform(seat, landing, rolls ? -90 : 0)}
    ], timing);
    const trim = carrier.animate([{clipPath:"inset(-12% round 3px)"},
      {clipPath:"inset(-12% round 3px)",offset:.25},{clipPath:clipEnd}], timing);
    const flatten = face.animate([{transform:"skewY(-2.3deg)"},{transform:"none"}], timing);
    state.caseMotion = [path, trim, flatten];
    state.animations.push(...state.caseMotion);
    return path;
  }
  let scale = Math.min(
    playerRect.width / (rolls ? seat.height : seat.width),
    playerRect.height / (rolls ? seat.width : seat.height)
  );
  const cover = carrier.querySelector('.tape-face .room-art img');
  const sourceCover = state.source.querySelector('.tape-face .room-art img');
  const poster = previewBody.querySelector('.film-playback-cover');
  const sameArtwork = poster && (sourceCover.src === poster.src ||
    (sourceCover.getAttribute("src") === state.project.thumb && poster.getAttribute("src") === state.project.image));
  let landingCrop;
  if (sourceCover.naturalWidth && cover.offsetWidth && cover.offsetHeight &&
      sameArtwork && getComputedStyle(cover).objectFit === 'contain') {
    // Match the printed cover itself to the poster in the player. Near the
    // end of the turn the player frame trims the extra width of the case.
    const shelfFit = Math.min(cover.offsetWidth / sourceCover.naturalWidth, cover.offsetHeight / sourceCover.naturalHeight);
    const playerFit = Math.max(playerRect.width / sourceCover.naturalWidth, playerRect.height / sourceCover.naturalHeight);
    scale = playerFit / shelfFit;
    const insetX = (seat.width - (rolls ? playerRect.height : playerRect.width) / scale) / 2;
    const insetY = (seat.height - (rolls ? playerRect.width : playerRect.height) / scale) / 2;
    landingCrop = `inset(${insetY}px ${insetX}px round ${7 / scale}px)`;
  }
  const landing = {
    left: playerRect.left + (playerRect.width - seat.width * scale) / 2,
    top: playerRect.top + (playerRect.height - seat.height * scale) / 2,
    width: seat.width * scale,
    height: seat.height * scale
  };
  const options = { duration:740, direction:returning ? 'reverse' : 'normal', fill:'both' };
  const ease = 'cubic-bezier(.32,.04,.22,1)';
  const path = carrier.animate([
    { transform:flightTransform(seat, seat), offset:0, easing:'ease-out' },
    { transform:flightTransform(seat, lift), offset:.27, easing:ease },
    { transform:flightTransform(seat, landing, rolls ? -90 : 0), offset:1 }
  ], options);
  const turn = shell.animate([
    { transform:returning ? seated : state.seatedPose, offset:0, easing:'ease-out' },
    { transform:`translateX(-50%) translateZ(${upright ? 70 : 42}px) rotateZ(0deg) rotateX(-5deg) rotateY(${angle * .8}deg)`, offset:.27, easing:ease },
    { transform:'translateX(-50%) translateZ(-12cqw) rotateZ(0deg) rotateX(0deg) rotateY(0deg)', offset:1 }
  ], options);
  state.caseMotion = [path, turn];
  if (landingCrop) {
    const openCrop = 'inset(-48% -48% round 0px)';
    state.caseMotion.push(carrier.animate([
      {clipPath:openCrop}, {clipPath:openCrop, offset:.28, easing:'cubic-bezier(.2,.7,.26,1)'},
      {clipPath:landingCrop, offset:.72}, {clipPath:landingCrop}
    ], options));
  }
  state.animations.push(...state.caseMotion);
  return path;
}

function playPreviewFilm() {
  const player = previewBody.querySelector(".film-player");
  const video = player?.querySelector("video");
  if (!video) return;
  if (preview.hasAttribute("data-fade-black")) {
    // Keep the black transition clear until playback starts or needs a manual tap.
    player.setAttribute("data-starting", "");
    const finish = () => player.removeAttribute("data-starting");
    video.play().then(finish, finish);
  } else {
    video.play().catch(() => {});
  }
}

function revealPreview(state) {
  if (previewState !== state || state.closing) return;
  preview.dataset.phase = "ready";
  preview.querySelector(".preview-return").focus({ preventScroll: true });
  if (state.project.clip || state.project.seasons) {
    const video=previewBody.querySelector("video");
    if (!video?.paused) return;
    if (!state.flight) playPreviewFilm();
  }
}

// Animation completion is bounded: a cancelled or suspended animation cannot leave
// a dialog permanently in its hidden opening phase.
async function finishPreviewMotion(animation,limit=900){let timer;try{await Promise.race([animation.finished,new Promise(resolve=>{timer=setTimeout(resolve,limit);})]);}catch{}finally{clearTimeout(timer);}}
async function openInlinePreview(link, project, queue = [], collectionTitle) {
  if(preview.open){if(previewState?.closing)finishPreviewClose(false);else return;}
  const seat = link.querySelector('.tape-slot');
  const source = seat || link.querySelector('.room-art, .collection-art, .art') || link;
  const origin = source.getBoundingClientRect();
  const state={source,link,queue,project,collectionTitle,scrollY:pageScroller().scrollTop,flight:null,animations:[],closing:false};previewState=state;
  state.cassette = Boolean(seat);
  state.phoneCassette = state.cassette && matchMedia("(max-width:680px)").matches;
  state.posterCassette = state.cassette && !state.phoneCassette && Boolean(project.portraitFilm);
  preview.toggleAttribute("data-poster-cassette", state.posterCassette);
  preview.toggleAttribute("data-phone-cassette", state.phoneCassette);
  state.fadeToBlack = state.cassette && project.category === "videos" &&
    matchMedia("(max-width:680px), (pointer:coarse) and (max-height:680px)").matches;
  preview.toggleAttribute("data-fade-black", state.fadeToBlack);
  preview.toggleAttribute('data-cassette', state.cassette);
  preview.toggleAttribute('data-print-work', project.category === 'imprimes');
  if (seat) state.seatedPose = getComputedStyle(seat.querySelector('.tape-shell')).transform || `translateX(-50%) rotateX(-2deg) rotateY(${link.dataset.tapeAngle || 0}deg)`;
  if (phoneNavigation && !history.state?.portfolioPreview) {
    history.pushState({...history.state, portfolioPreview:projectHref(project)}, "");
  }
  preview.dataset.phase='opening';
  try{
    renderPreviewProject(project);preview.dataset.reveal='true';preview.showModal();
    if (!state.cassette && (project.clip || project.seasons)) playPreviewFilm();
    if (project.category === 'imprimes') { revealPreview(state); return; }
    const target=previewBody.querySelector('.preview-media'),media=seat ? seat.querySelector('.room-art img') : source.querySelector('img, video'),destination=target?.getBoundingClientRect();
    if(reducedMotion.matches||!target?.animate||!media||!destination?.width||!destination?.height){revealPreview(state);return;}
    if (state.cassette) {
      if (state.posterCassette && !state.fadeToBlack) {
        const poster = previewBody.querySelector(".film-playback-cover");
        if (poster && !poster.complete) await waitForPreviews(imageDecoded(poster), 0, 115);
        if (previewState !== state || state.closing) return;
      }
      if (!state.posterCassette) source.classList.add('preview-origin');
      const slide = (state.posterCassette ? flyCassettePoster : flyCassette)(state, destination, false);
      await finishPreviewMotion(slide, 1000);
      if (previewState !== state || state.closing) return;
      if (state.posterCassette || state.fadeToBlack) {
        // Phones reveal a black player under the cassette until the first video frame.
        preview.dataset.phase = "landing";
        const duration = state.fadeToBlack ? 420 : 180;
        const blend = state.flight.animate([{opacity:1},{opacity:0}],
          {duration, easing:"ease-in-out", fill:"both"});
        state.animations.push(blend);
        await finishPreviewMotion(blend, duration + 100);
      }
      if (previewState === state && !state.closing) {
        state.flight.remove();
        state.flight = null;
        revealPreview(state);
      }
      return;
    }
    // The animated copy travels above a dimmed but intact gallery.
    let from = origin, to = destination;
    if (target.classList.contains('design-carousel-art') && media.tagName === 'IMG') {
      const aspect = media.naturalWidth / media.naturalHeight || project.width / project.height || origin.width / origin.height;
      if (!Number.isFinite(aspect) || aspect <= 0) { revealPreview(state); return; }
      from = containedArtworkRect(origin, aspect);
      to = containedArtworkRect(destination, aspect);
    }
    const flight=makePreviewFlight(media,from);
    state.flight=flight;
    const entrance=flight.animate([{transform:'none',borderRadius:'.15rem'},{transform:flightTransform(from,to),borderRadius:'.45rem'}],{duration:500,easing:'cubic-bezier(.19,.76,.19,1)',fill:'both'});state.animations.push(entrance);
    await finishPreviewMotion(entrance);if(previewState!==state||state.closing)return;
    revealPreview(state);const fade=flight.animate([{opacity:1},{opacity:0}],{duration:150,fill:'both'});state.animations.push(fade);await finishPreviewMotion(fade,350);
    if(previewState===state&&!state.closing){flight.remove();state.flight=null;}
  }catch(error){
    console.error('Preview failed',project.id,error);state.flight?.remove();state.source.classList.remove('preview-origin');
    // Preserve a usable native preview if an enhanced player cannot initialize.
    if(previewState!==state||state.closing)return;
    previewBody.innerHTML=project.clip?'<figure class="preview-media"><video controls playsinline src="'+browseSafe(project.clip)+'"'+(state.fadeToBlack?'':' poster="'+browseSafe(project.image)+'"')+'></video></figure>':'<figure class="preview-media preview-image"><img src="'+browseSafe(project.image)+'" alt=""></figure>';
    if(!preview.open)preview.showModal();revealPreview(state);
  }
}

function finishPreviewClose(restoreFocus = true) {
  const state = previewState;
  previewState = null;
  state?.source.classList.remove("preview-origin");
  state?.animations.forEach(animation => animation.cancel());
  state?.flight?.remove();
  stopPreviewPlayback((phoneNavigation && state?.cassette) || state?.showingDesignVideo || state?.queue.length > 1);
  if (preview.open) preview.close();
  preview.removeAttribute("data-phase");
  preview.removeAttribute("data-cassette");
  preview.removeAttribute("data-poster-cassette");
  preview.removeAttribute("data-phone-cassette");
  preview.removeAttribute("data-fade-black");
  preview.removeAttribute("data-print-work");
  preview.removeAttribute("data-reveal");
  previewBody.replaceChildren();
  if (restoreFocus && state?.link.isConnected) {
    state.link.focus({ preventScroll: true });
    pageScroller().scrollTo(0, state.scrollY);
  }
}

async function closeInlinePreview(animated=true, fromHistory=false){
 if (phoneNavigation && previewState && animated && !fromHistory && history.state?.portfolioPreview) {
   if (!previewState.navigatingBack) {
     previewState.navigatingBack = true;
     history.back();
   }
   return;
 }
 if(!previewState){if(preview.open)preview.close();return;}
 if(!animated||reducedMotion.matches){finishPreviewClose(animated);return;}
 const state=previewState;if(state.closing)return;state.closing=true;
 if (state.cassette && state.source.isConnected) {
   previewBody.querySelectorAll('video').forEach(video => video.pause());
   const playerRect = previewBody.querySelector('.preview-media')?.getBoundingClientRect();
   if (playerRect?.width && playerRect.height) {
     const reversing = preview.dataset.phase === 'opening' && state.flight && state.caseMotion;
     if (state.posterCassette && !state.fadeToBlack && preview.dataset.phase === "ready") {
       const player = previewBody.querySelector(".film-player");
       const cover = player?.querySelector(".film-playback-cover");
       if (cover?.animate && !player.hasAttribute("data-cover-visible")) {
         player.setAttribute("data-cover-visible", "");
         const duration = 250;
         const fade = cover.animate([{opacity:0},{opacity:1}], {duration, easing:"ease-out"});
         state.animations.push(fade);
         await finishPreviewMotion(fade, duration + 80);
         if (previewState !== state) return;
       }
     }
     // Crossfade the paused frame directly to the unfolded cassette on mobile.
     preview.dataset.phase = state.phoneCassette && !reversing ? 'landing' : 'closing';
     let completed;
     if (reversing) {
       completed = (async () => {
         if (previewState !== state) return;
         state.caseMotion.forEach(motion => motion.reverse());
         await finishPreviewMotion(state.caseMotion[0], 1000);
       })();
     } else {
       state.animations.forEach(motion => motion.cancel());
       state.flight?.remove();
       if (!state.posterCassette) state.source.classList.add('preview-origin');
       const motion = (state.posterCassette ? flyCassettePoster : flyCassette)(state, playerRect, true);
       if (state.phoneCassette) {
         // Hold the unfolded case at the exact player position while crossing
         // over from the last frame. Then fold it back into the shelf.
         state.caseMotion.forEach(part => { part.pause(); part.currentTime = 0; });
         const blend = state.flight.animate([{opacity:0},{opacity:1}],
           {duration:470, easing:"ease-in-out", fill:"both"});
         state.animations.push(blend);
         await finishPreviewMotion(blend, 570);
         if (previewState !== state) return;
         preview.dataset.phase = 'closing';
         state.caseMotion.forEach(part => part.play());
       }
       completed = finishPreviewMotion(motion, 1000);
     }
     completed.then(() => {
       if (previewState === state) finishPreviewClose();
     });
     return;
   }
 }
 state.animations.forEach(a=>a.cancel());state.flight?.remove();state.source.classList.remove('preview-origin');previewBody.querySelectorAll('video').forEach(v=>v.pause());
 preview.dataset.phase='closing';const shell=preview.querySelector('.preview-shell');
 if(!shell?.animate){finishPreviewClose();return;}
 const exit=shell.animate([{opacity:1,transform:'translateY(0) scale(1)'},{opacity:0,transform:'translateY(8px) scale(.985)'}],{duration:240,easing:'ease-in',fill:'both'});state.animations.push(exit);
 finishPreviewMotion(exit,500).then(()=>{if(previewState===state)finishPreviewClose();});
}

function saveCollectionAndOpen(link) {
  const collection = document.body.dataset.world;
  const savedView = {
    collection,
    y: pageScroller().scrollTop,
    link: link.hash,
    audioTrack: document.querySelector(".listen-player")?.dataset.track ?? "",
    audioPlaylist: content.querySelector(".audio-album[aria-pressed=\"true\"]")?.dataset.listSelect ?? "",
    exhibit: content.querySelector(".exhibit")?.dataset.project ?? ""
  };
  history.replaceState({ ...history.state, returnedView: savedView }, "");
  history.pushState({ fromCollection: collection, ...(phoneNavigation ? {portfolioDepth:2} : {}) }, "", link.hash);
  showPreparedRoute();
}

function restoreCollection(savedView) {
  const link = [...content.querySelectorAll(".work-link")].find(item => item.hash === savedView.link);
  if (link) link.focus({ preventScroll: true });
  pageScroller().scrollTo(0, savedView.y);
}

function imageDecoded(image) {
  image.loading = "eager";
  if (image.decode) return image.decode().catch(() => {});
  if (image.complete) return Promise.resolve();
  return new Promise(resolve => {
    image.addEventListener("load", resolve, {once:true});
    image.addEventListener("error", resolve, {once:true});
  });
}

function visiblePreviewImages(root) {
  return [...root.querySelectorAll("img[src]")].filter(image => {
    if (image.closest("[hidden],.film-sleeve[inert]")) return false;
    // Avoid forcing a layout inside every offscreen content-visibility slot.
    const slot = image.closest(".tape-slot");
    if (slot) {
      if (!image.matches(".room-art img")) return false;
      const bounds = slot.getBoundingClientRect();
      return bounds.bottom > 0 && bounds.top < innerHeight && bounds.right > 0 && bounds.left < innerWidth;
    }
    const rect = image.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight ||
        rect.right <= 0 || rect.left >= innerWidth) return false;
    const viewport = image.closest(".audio-picker,.social-viewport");
    if (!viewport) return true;
    const bounds = viewport.getBoundingClientRect();
    return rect.right > bounds.left && rect.left < bounds.right;
  });
}

function groupLatePreviews(images) {
  const late = images.filter(image => image.isConnected && !image.complete);
  if (!late.length) return;
  for (const image of late) {
    image.setAttribute("data-preview-late", "");
    const reveal = () => image.removeAttribute("data-preview-late");
    imageDecoded(image).then(reveal, reveal);
  }
}

function waitForPreviews(ready, minimum, maximum) {
  let earliest, latest;
  return Promise.race([
    Promise.all([ready, new Promise(resolve => { earliest = setTimeout(resolve, minimum); })]),
    new Promise(resolve => { latest = setTimeout(resolve, maximum); })
  ]).finally(() => {
    clearTimeout(earliest);
    clearTimeout(latest);
  });
}

async function showPreparedRoute({ focus = true } = {}) {
  const [section, id] = location.hash.slice(1).split("/");
  const category = getCategory(section);
  if (!category) {
    renderRoute({focus});
    return;
  }
  // The reader and shelves already animate in, and the reader fades out on return.
  if (section === "edition" && (id || content.querySelector(".published-book-page"))) {
    renderRoute({focus});
    return;
  }
  previewWait.querySelector("img").src = worldIconPath(category.id);
  previewWait.querySelector("span").textContent = category.name;
  previewWait.hidden = false;
  const staged = renderRoute({focus, prepare:true});
  await waitForPreviews(staged.ready, 1000, 2750);
  if (staged.reveal()) previewWait.hidden = true;
}

function renderRoute({ focus = true, arriving = false, prepare = false } = {}) {
  clearFilmPoster();
  disposeView();
  disposeView = () => {};
  if (preview.open) closeInlinePreview(false);
  if (!prepare) previewWait.hidden = true;
  content.toggleAttribute("data-preview-wait", prepare);
  if (prepare) content.setAttribute("aria-busy", "true");
  else content.removeAttribute("aria-busy");
  content.inert = prepare;

  const [section, id, viewTag, viewIndex] = window.location.hash.slice(1).split("/");
  const category = getCategory(section);
  let project = id && projects.find(item => item.id === id && item.category === section);
  if (project?.folder && viewTag === "view" && project.gallery[Number(viewIndex)]?.hidden) project = null;
  if(project?.folder&&viewTag==="view"&&/^\d+$/.test(viewIndex)&&project.gallery[Number(viewIndex)]){
    const view=project.gallery[Number(viewIndex)];project={...project,...view,folder:false,gallery:undefined,title:view.filename||project.title,hideCaption:true};
  }
  const savedView = !project && category && history.state?.returnedView?.collection === category.id
    ? history.state.returnedView
    : null;

  document.documentElement.toggleAttribute("data-design-gallery", category?.id === "graphisme" && !project);
  document.body.dataset.world = category?.id ?? "accueil";
  let readiness;
  if (project) {
    readiness = mountProject(project, category);
  } else if (category) {
    readiness = collectionViews[category.id](category, projects.filter(item => item.category === category.id), savedView);
  } else {
    mountHome();
  }

  document.title = category
    ? `${project ? projectDisplayTitle(project) : category.name} · Ezzoubair Ghazaouat`
    : "Ezzoubair Ghazaouat · Infographiste & Éditeur";
  const scene = content.firstElementChild;
  content.toggleAttribute("data-room-scroll", scene.matches(".book-library-room,.listening-room,.material-room"));
  pageScroller().scrollTo(0, savedView?.y ?? 0);
  const images = prepare ? visiblePreviewImages(scene) : [];

  function reveal() {
    if (content.firstElementChild !== scene) return false;
    groupLatePreviews(images);
    content.removeAttribute("data-preview-wait");
    content.removeAttribute("aria-busy");
    content.inert = false;
    if (arriving) scene.classList.add("portal-arrival");
    if (savedView) restoreCollection(savedView);
    else if (focus) scene.querySelector("#title")?.focus({preventScroll:true});
    scene.dispatchEvent(new Event("portfolio-ready"));
    return true;
  }
  if (!prepare) {
    reveal();
    return;
  }
  if (category?.id === "graphisme" && !project) {
    const ornament = new Image();
    const shape = matchMedia("(max-aspect-ratio:4/5)").matches ? "portrait" : "wide";
    ornament.src = `assets/worlds/studio-51/gallery-ornament-${shape}.webp`;
    images.push(ornament);
  }
  return {scene, ready:Promise.allSettled([readiness, document.fonts?.ready, ...images.map(imageDecoded)]), reveal};
}

const roomMotion = {
  videos: [
    ["rotate(-60deg) scale(.58)", "rotate(-6deg) scale(1)", "rotate(55deg) scale(1.42)"],
    ["scale(.68) rotateX(16deg)", "scale(1)", "scale(1.2) rotateX(-12deg)"],
    ["rotate(52deg) scale(1.26)", "rotate(0deg) scale(1.04)", "rotate(-60deg) scale(1.55)"]
  ],
  graphisme: [
    ["translateX(6%) rotate(-15deg) scale(.8)", "translate(-19%, 7%) rotate(-10deg) scale(.9)", "translate(-104%, 14%) rotate(-32deg)"],
    ["translateY(15%) rotate(7deg) scale(.75)", "translateY(-2%) rotate(1deg) scale(.96)", "translateY(-75%) rotate(-14deg) scale(1.1)"],
    ["translateX(-6%) rotate(17deg) scale(.8)", "translate(19%, 8%) rotate(11deg) scale(.9)", "translate(105%, 18%) rotate(32deg)"]
  ],
  audio: [
    ["scale(.62) rotate(-40deg)", "scale(1.17) rotate(10deg)", "scale(1.63) rotate(70deg)"],
    ["scale(.72) rotate(-20deg)", "scale(.92) rotate(6deg)", "scale(1.26) rotate(70deg)"],
    ["translateY(29%) scaleX(.4) scaleY(.18)", "translateY(51%) scaleX(1.26) scaleY(.10)", "translateY(75%) scaleX(1.73) scaleY(.03)"]
  ],
  edition: [
    ["rotateY(65deg) scale(.7)", "rotateY(0deg) scale(1)", "rotateY(-58deg) scale(1.33)"],
    ["scale(.68) rotateX(14deg)", "scale(1)", "scale(1.18) rotateX(-10deg)"],
    ["rotateY(-65deg) scale(1.12)", "rotateY(0deg) scale(1.04)", "rotateY(58deg) scale(1.43)"]
  ],
  imprimes: [
    ["translateY(-35%) skewX(-12deg) scale(.76)", "translate(-12%, -8%) skewX(-9deg) scale(.9)", "translateY(-115%) skewX(-16deg) scale(1.18)"],
    ["translateY(18%) scale(.78)", "translateY(0) scale(.98)", "translateY(100%) scale(1.04)"],
    ["translateY(-31%) skewX(10deg) scale(.76)", "translate(12%, 9%) skewX(6deg) scale(.89)", "translateY(-110%) skewX(17deg) scale(.88)"]
  ],
  objets: [
    ["translate(-4%, 2%) rotate(4deg) scale(.53)", "translate(-35%, -5%) rotate(-16deg) scale(.92)", "translate(-61%, -10%) rotate(-29deg) scale(.84)"],
    ["scale(.61) rotateY(-24deg)", "scale(1)", "scale(1.31) rotateY(17deg)"],
    ["translate(4%, 4%) rotate(-4deg) scale(.53)", "translate(29%, -7%) rotate(13deg) scale(.86)", "translate(61%, -12%) rotate(27deg) scale(.84)"]
  ],
  social: [
    ["translate(-12%, 38%) rotate(-16deg) scale(.7)", "translate(-70%, 8%) rotate(-13deg) scale(.85)", "translate(-170%, 80%) rotate(-31deg) scale(.91)"],
    ["translateY(57%) scale(.77)", "translateY(-4%) scale(1)", "translateY(-112%) scale(1.18)"],
    ["translate(12%, 38%) rotate(16deg) scale(.7)", "translate(70%, 8%) rotate(13deg) scale(.85)", "translate(170%, 80%) rotate(31deg) scale(.91)"]
  ]
};

function clearPortal() {
  const active = journey;
  journey = undefined;
  portal.hidden = true;
  active?.home?.removeAttribute("data-opening");
  active?.home?.removeAttribute("data-returning");
  active?.home?.querySelector(".is-returning")?.classList.remove("is-returning");
  active?.animations.forEach(animation => animation.cancel());
}

function preparePortal(category, color) {
  const theme = getComputedStyle(document.body);
  for (const name of ["background", "panel", "paper"]) {
    portal.style.setProperty(`--portal-${name}`, theme.getPropertyValue(`--${name}`).trim());
  }
  portal.dataset.world = category.id;
  portal.style.setProperty("--entrance-rim", color);
  setPortalArt(category);
  portal.querySelector(".portal-title").textContent = category.name;
}

function waitForPortalEmblem() {
  const emblem = portal.querySelector(".portal-emblem");
  if (emblem.complete && emblem.naturalWidth) return;
  let timer;
  return Promise.race([
    emblem.decode?.().catch(() => {}) ?? Promise.resolve(),
    new Promise(resolve => { timer = setTimeout(resolve, 120); })
  ]).finally(() => clearTimeout(timer));
}

function animatePortalPart(movement, element, frames, options) {
  const remaining = Math.max(0, movement.deadline - performance.now());
  const delay = Math.min(options.delay || 0, remaining);
  const duration = Math.min(options.duration, remaining - delay);
  const animation = element.animate(frames, { fill:"both", ...options, duration, delay });
  movement.animations.push(animation);
  return finishPreviewMotion(animation, Math.min(remaining, duration + delay + 500));
}

function portalPanelFrames(shapes, index, from, to, startOpacity, endOpacity) {
  return [{transform:shapes[index][from],opacity:startOpacity},
    {transform:shapes[index][to],opacity:endOpacity}];
}

async function enterRoom(link, category) {
  const started = performance.now();
  const home = content.querySelector(".home");
  const origin = link.querySelector(".node-thumb").getBoundingClientRect();
  const field = portal.querySelector(".portal-field");
  const display = portal.querySelector(".portal-display");
  const panels = [...portal.querySelectorAll(".portal-panel")];
  const title = portal.querySelector(".portal-title");
  const biasX = (origin.left + origin.width / 2 - window.innerWidth / 2) * .39;
  const biasY = (origin.top + origin.height / 2 - window.innerHeight / 2) * .39;
  const color = getComputedStyle(link).getPropertyValue("--node-accent").trim();
  preparePortal(category, color);
  home.dataset.opening = category.id;
  home.style.setProperty("--hover-accent", color);
  const movement = { home, animations:[], deadline:started + 2800 };
  journey = movement;

  function animate(element, frames, options) {
    return animatePortalPart(movement, element, frames, options);
  }

  const shapes = roomMotion[category.id];
  try {
    if (category.id === "graphisme") await waitForPortalEmblem();
    if (journey !== movement) return;
    portal.hidden = false;
    const dim = animate(field, [{ opacity: 0 }, { opacity: 1 }], { duration: 475, easing: "ease-out" });
    const float = animate(display, [
      { transform: `translate(${biasX}px, ${biasY}px) scale(.47)`, opacity: .16 },
      { transform: "translate(0, 0) scale(1)", opacity: 1 }
    ], { duration: 785, easing: "cubic-bezier(.17,.71,.26,1)" });
    const collect = panels.map((panel, index) => animate(panel, portalPanelFrames(shapes,index,0,1,0,1), { delay: 110 + index * 69, duration: 600, easing: "cubic-bezier(.22,.72,.25,1)" }));
    const caption = animate(title, [
      { clipPath: "inset(100% 0 0)", transform: "translateY(1rem)", opacity: .2 },
      { clipPath: "inset(0% 0 0)", transform: "translateY(0)", opacity: 1 }
    ], { delay: 515, duration: 490, easing: "cubic-bezier(.21,.82,.29,1)" });
    await Promise.all([dim, float, caption, ...collect]);
    if (journey !== movement) return;

    history.pushState(phoneNavigation ? {portfolioDepth:1} : null, "", link.hash);
    const staged = renderRoute({arriving:true, prepare:true});
    await waitForPreviews(staged.ready, 1000, Math.max(0, movement.deadline - 800 - performance.now()));
    if (journey !== movement) return;
    staged.reveal();
    const reveal = animate(field, [
      { opacity: 1 }, { opacity: .9, offset: .22 }, { opacity: 0 }
    ], { duration: 745, easing: "ease-in-out" });
    const release = panels.map((panel, index) => animate(panel, portalPanelFrames(shapes,index,1,category.id === "imprimes" ? 1 : 2,1,0), { delay: index * 32, duration: 745, easing: "cubic-bezier(.54,.05,.24,1)" }));
    const fadeTitle = animate(title, [
      { transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-.9rem)", opacity: 0 }
    ], { delay: 135, duration: 490, easing: "ease-out" });
    await Promise.all([reveal, fadeTitle, ...release]);
  } catch {
    if (journey === movement && window.location.hash !== link.hash) window.location.hash = link.hash;
  } finally {
    if (journey === movement) clearPortal();
  }
}

async function returnHome(category, updateHistory = true) {
  const started = performance.now();
  const soundFade=fadeOutCurrentMedia();
  const field = portal.querySelector(".portal-field");
  const display = portal.querySelector(".portal-display");
  const panels = [...portal.querySelectorAll(".portal-panel")];
  const title = portal.querySelector(".portal-title");
  const color = getComputedStyle(document.body).getPropertyValue("--accent").trim();
  const shapes = roomMotion[category.id];
  const movement = { home:null, animations:[], deadline:started + 2800 };
  journey = movement;
  preparePortal(category, color);

  function animate(element, frames, options) {
    return animatePortalPart(movement, element, frames, options);
  }

  function showHome() {
    if (updateHistory && window.location.hash !== "#accueil") history.pushState(null, "", "#accueil");
    return renderRoute({prepare:true});
  }

  try {
    if (category.id === "graphisme") await waitForPortalEmblem();
    if (journey !== movement) return;
    portal.hidden = false;
    const fieldIn = animate(field, [{ opacity: 0 }, { opacity: 1 }], { duration: 570, easing: "ease-in-out" });
    const reassemble = panels.map((panel, index) => animate(panel, portalPanelFrames(shapes,index,2,1,0,1), { duration: 750, delay: index * 45, easing: "cubic-bezier(.2,.74,.25,1)" }));
    const lift = animate(display, [
      { transform: "scale(1.17)", opacity: .15 },
      { transform: "scale(1)", opacity: 1 }
    ], { duration: 720, easing: "cubic-bezier(.2,.7,.22,1)" });
    const titleIn = animate(title, [
      { transform: "translateY(.8rem)", opacity: 0 },
      { transform: "none", opacity: 1 }
    ], { duration: 410, delay: 250, easing: "ease-out" });
    await Promise.all([fieldIn, lift, titleIn, soundFade, ...reassemble]);
    if (journey !== movement) return;

    // The category assembles over its old scene, then contracts into its own
    // tile on the hub while the homepage is revealed behind it.
    const staged = showHome();
    const home = content.querySelector(".home");
    movement.home = home;
    home.dataset.returning = category.id;
    home.classList.add("returned");
    const link = home.querySelector(`[data-world-link="${category.id}"]`);
    link.classList.add("is-returning");
    await waitForPreviews(staged.ready, 1000, 1080);
    if (journey !== movement) return;
    staged.reveal();
    const thumb = link.querySelector(".node-thumb").getBoundingClientRect();
    const centre = portal.querySelector(".portal-scene").getBoundingClientRect();
    const scale = Math.max(.08, Math.min(.28, thumb.width / centre.width));
    const viewportX = window.innerWidth / 2;
    const viewportY = window.innerHeight / 2;
    const dx = thumb.left + thumb.width / 2 - viewportX - (centre.left + centre.width / 2 - viewportX) * scale;
    const dy = thumb.top + thumb.height / 2 - viewportY - (centre.top + centre.height / 2 - viewportY) * scale;
    const fieldOut = animate(field, [
      { opacity: 1 }, { opacity: .54, offset: .46 }, { opacity: 0 }
    ], { duration: 870, easing: "ease-in-out" });
    const retreat = animate(display, [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 1, offset: .88 },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0 }
    ], { duration: 870, easing: "cubic-bezier(.51,.07,.2,1)" });
    const fold = panels.map((panel, index) => animate(panel, [
      { transform:shapes[index][1], opacity:1 },
      { transform:index === 1 ? "scale(1)" : shapes[index][0], opacity:index === 1 ? 1 : 0 }
    ], { duration: 690, easing: "cubic-bezier(.42,.08,.22,1)" }));
    const titleOut = animate(title, [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateY(.45rem)" }
    ], { duration: 300, easing: "ease-out" });
    await Promise.all([fieldOut, retreat, titleOut, ...fold]);
  } catch {
    await soundFade;
    if (journey === movement) {
      if (document.body.dataset.world !== "accueil") {
        if (updateHistory) history.pushState(null, "", "#accueil");
        renderRoute();
      } else {
        content.removeAttribute("data-preview-wait");
        content.removeAttribute("aria-busy");
        content.inert = false;
      }
    }
  } finally {
    if (journey === movement) clearPortal();
  }
}

function canTravel() {
  return !reducedMotion.matches && portal.animate && CSS.supports("clip-path", "inset(10%)");
}

function plainActivation(event) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

let homeFadeNavigation=false;
content.addEventListener("click", async event => {
  if (!plainActivation(event)) return;
  const homeLink = event.target.closest(".home-link");
  const currentCategory = getCategory(document.body.dataset.world);
  if (homeLink && currentCategory) {
    event.preventDefault();
    if(journey||homeFadeNavigation)return;
    if (phoneNavigation && history.state?.portfolioDepth) {
      history.go(-history.state.portfolioDepth - (history.state.portfolioPreview ? 1 : 0));
      return;
    }
    if(canTravel())returnHome(currentCategory);
    else {
      homeFadeNavigation=true;
      await fadeOutCurrentMedia();
      history.pushState(null,"","#accueil");renderRoute();homeFadeNavigation=false;
    }
    return;
  }
  if (event.target.closest(".back-link") && history.state?.fromCollection === document.body.dataset.world) {
    event.preventDefault();
    history.back();
    return;
  }
  const node = event.target.closest("[data-world-link]");
  const category = node && getCategory(node.dataset.worldLink);
  if (category && (canTravel() || phoneNavigation)) {
    event.preventDefault();
    if (journey) return;
    if (canTravel()) enterRoom(node, category);
    else {
      history.pushState({portfolioDepth:1}, "", node.hash);
      showPreparedRoute();
    }
    return;
  }

  const projectLink = event.target.closest("a.work-link");
  if (projectLink?.closest("[data-collection-view]")) {
    event.preventDefault();
    const project = projects.find(item => projectHref(item) === decodeURI(projectLink.hash));
    if (project && inlineCategories.has(project.category)) openInlinePreview(projectLink, project);
    else saveCollectionAndOpen(projectLink);
  }
});

designVideoToggle.addEventListener("click", () => {
  const state = previewState;
  if (!state?.project.designVideo || state.closing || preview.dataset.phase !== "ready") return;
  if (state.showingDesignVideo) {
    renderPreviewProject(state.project);
    return;
  }
  state.showingDesignVideo = true;
  preview.dataset.mediaType = "video";
  preview.style.setProperty("--preview-aspect", 16 / 9);
  previewZoom.hidden = true;
  designVideoToggle.textContent = "Voir le visuel";
  previewBody.innerHTML = `<figure class="preview-media">
    ${filmPlayerMarkup(browseSafe(state.project.designVideo), "", "Vidéo du projet")}
  </figure>`;
  const video = previewBody.querySelector("video");
  video.removeAttribute("poster");
  mountFilmPlayer(previewBody);
  video.play().catch(() => {});
});

preview.querySelector(".preview-return").addEventListener("click", () => closeInlinePreview());
preview.addEventListener("click", event => {
  if (event.target === preview) closeInlinePreview();
});
preview.addEventListener("cancel", event => {
  event.preventDefault();
  closeInlinePreview();
});
function stepPreviewQueue(step) {
  const state = previewState;
  if (!state || state.closing || preview.dataset.phase !== "ready" || state.queue.length < 2) return;
  const { queue } = state;
  const index = (queue.indexOf(state.project) + step + queue.length) % queue.length;
  renderPreviewProject(queue[index]);
  playPreviewFilm();
}
previewQueue.querySelectorAll("[data-preview-step]").forEach(button => {
  button.addEventListener("click", () => stepPreviewQueue(Number(button.dataset.previewStep)));
});
preview.addEventListener("keydown", event => {
  if (previewQueue.hidden || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.defaultPrevented || event.target.closest(".preview-body")) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  stepPreviewQueue(event.key === "ArrowRight" ? 1 : -1);
});
let previewSwipeStart;
previewBody.addEventListener("touchstart", event => {
  const touch = event.touches[0];
  previewSwipeStart = !previewQueue.hidden && event.touches.length === 1 &&
    previewState?.zoom.scale === 1 && !event.target.closest("button, input")
    ? { id: touch.identifier, x: touch.clientX, y: touch.clientY } : undefined;
}, { passive: true });
previewBody.addEventListener("touchcancel", () => { previewSwipeStart = undefined; });
previewBody.addEventListener("touchend", event => {
  const start = previewSwipeStart;
  previewSwipeStart = undefined;
  if (!start) return;
  const touch = [...event.changedTouches].find(point => point.identifier === start.id);
  if (!touch) return;
  const dx = touch.clientX - start.x;
  const dy = touch.clientY - start.y;
  if (Math.abs(dx) < 45 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
  if (event.cancelable) event.preventDefault();
  stepPreviewQueue(dx < 0 ? 1 : -1);
});
document.querySelector(".skip-link").addEventListener("click", event => {
  event.preventDefault();
  content.focus();
});
previewBody.addEventListener("loadedmetadata", event => {
  const video = event.target;
  if (video.tagName !== "VIDEO" || !video.videoWidth || !video.videoHeight) return;
  const frame = video.closest(".preview-media");
  const ratio = frame.clientWidth / frame.clientHeight;
  if (Math.abs(video.videoWidth / video.videoHeight - ratio) > .04) video.style.objectFit = "contain";
}, true);
previewZoom.addEventListener("click", () => {
  if (previewState && !previewState.closing) setPreviewZoom(previewState.zoom.scale === 1);
});
if (phoneNavigation) {
  window.addEventListener("popstate", event => {
    const home = content.querySelector(".home");
    if (home) showAbout(home, isProfileRoute());
    if (preview.open && !event.state?.portfolioPreview) closeInlinePreview(true, true);
    else if (!preview.open && event.state?.portfolioPreview) {
      const link = [...content.querySelectorAll("a.work-link")].find(item => {
        return item.hash === event.state.portfolioPreview;
      });
      link?.click();
    }
  });
}
let bookHashGeneration=0;
window.addEventListener("hashchange", async event => {
  const generation=++bookHashGeneration;
  const home = content.querySelector(".home");
  if (home && !journey && (isProfileRoute() ||
      (["", "#accueil"].includes(location.hash) && event.oldURL && isProfileRoute(new URL(event.oldURL))))) {
    if (location.hash === "#about" && !history.state?.portfolioAbout) {
      history.replaceState({ portfolioDepth:0, portfolioAbout:true }, "");
    }
    showAbout(home, isProfileRoute());
    return;
  }
  if(["","#accueil"].includes(location.hash)){await fadeOutCurrentMedia();if(generation!==bookHashGeneration)return;}
  if (content.querySelector(".published-book-page")) {
    await leaveBookPreview();
    if (generation!==bookHashGeneration || journey) return;
  }
  const from = getCategory(document.body.dataset.world);
  const returning = !journey && from && ["", "#accueil"].includes(location.hash) && canTravel();
  clearPortal();
  if (returning) {
    if (preview.open) closeInlinePreview(false);
    returnHome(from, false);
  } else {
    showPreparedRoute();
  }
});
history.scrollRestoration = "manual";
const navigationType = performance.getEntriesByType?.("navigation")[0]?.type;
const restoredHome = (history.state?.portfolioHomeReady && navigationType !== "reload")
  || (phoneNavigation && (navigationType === "back_forward" || performance.navigation?.type === 2));
if (location.hash && location.hash !== "#accueil" &&
    navigationType === "reload") {
  if (!phoneNavigation || history.state?.portfolioDepth == null) history.replaceState(null, "", "#accueil");
}
if (phoneNavigation && history.state?.portfolioDepth == null) {
  const route = location.hash;
  const [section,id] = route.slice(1).split("/");
  history.replaceState({portfolioDepth:0}, "", getCategory(section) ? "#accueil" : location.href);
  if (getCategory(section)) {
    history.pushState({portfolioDepth:1}, "", "#" + section);
    if (id) history.pushState({portfolioDepth:2, fromCollection:section}, "", route);
  }
}
if (getCategory(location.hash.slice(1).split("/")[0])) {
  showPreparedRoute({focus:false});
} else {
  renderRoute({focus:false});
  if (!isProfileRoute() && !restoredHome) {
    supportPortfolioDialog(document.getElementById("site-intro"));
    mountSiteIntro(categories, worldIconPath, reducedMotion);
  } else document.getElementById("site-intro")?.remove();
}

// A compact menu mirrors the existing filter without triggering the mobile OS picker.
function installCollectionMenu(root, select) {
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return {sync(){},dispose(){}};
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'collection-picker-button';
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-expanded','false');
  select.before(trigger);
  select.hidden = true;
  dialog.className = 'collection-menu-dialog';
  dialog.setAttribute('aria-label','Collections');
  dialog.innerHTML = '<header><h2>Collections</h2><button type="button" aria-label="Fermer"><span aria-hidden="true">×</span></button></header><div class="collection-menu-list"></div>';
  const list = dialog.querySelector('.collection-menu-list');
  const rows = Array.from(select.options,(option,index)=>{
    const row=document.createElement('button');
    row.type='button';
    row.className='collection-menu-option';
    row.append(document.createTextNode(option.text));
    const check=document.createElement('span');
    check.setAttribute('aria-hidden','true');
    check.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>';
    row.append(check);
    row.addEventListener('click',()=>{
      select.selectedIndex=index;
      dialog.close();
      select.dispatchEvent(new Event('change',{bubbles:true}));
      sync();
    });
    list.append(row);
    return row;
  });
  function sync(){
    const selected=select.selectedIndex;
    trigger.setAttribute('aria-label','Collections : '+(select.options[selected]?.text||''));
    rows.forEach((row,i)=>row.setAttribute('aria-pressed',String(i===selected)));
  }
  root.append(dialog);
  trigger.onclick=()=>{
    if(dialog.open)return;
    sync();
    dialog.showModal();
    trigger.setAttribute('aria-expanded','true');
    rows[select.selectedIndex]?.scrollIntoView({block:'nearest'});
  };
  dialog.querySelector('header button').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
  dialog.addEventListener('close',()=>{
    trigger.setAttribute('aria-expanded','false');
    if(trigger.getClientRects().length)trigger.focus({preventScroll:true});
  });
  const phone=matchMedia('(max-width:680px)');
  const resize=()=>{if(!phone.matches&&dialog.open)dialog.close();};
  const stopWatchingPhone = watchPortfolioMedia(phone, resize);
  sync();
  return {sync,dispose(){stopWatchingPhone();if(dialog.open)dialog.close();}};
}


function mobileCollectionBar(root) {
  const product = root.matches('.material-room');
  const social = root.matches('.social-gallery');
  const print = root.matches('.print-room');
  const host = root.querySelector('.room-nav,.social-platforms,.material-rail');
  const rail = host.querySelector(product ? '.material-rail-strip' : social ? '.social-collection-rail' : print ? '.print-collection-rail' : '.room-groups');
  const buttons = [...rail.querySelectorAll('button')];
  const label = document.createElement('div');
  label.className = 'mobile-picker';
  label.innerHTML = '<span></span>' + mediaIcon('right') + '<select aria-label="Collections"></select>';
  const select = label.querySelector('select');
  const output = label.querySelector('span');
  buttons.forEach((button,index) => {
    const title = button.querySelector('span:last-of-type').textContent.trim();
    select.add(new Option(!index && !product ? 'Toutes les collections' : title, index));
  });
  const menu = installCollectionMenu(root, select);
  function sync() {
    const active = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    select.selectedIndex = Math.max(active,0);
    output.textContent = select.options[select.selectedIndex].text;
    menu.sync();
  }
  select.onchange = () => buttons[select.selectedIndex].click();
  host.prepend(label);
  sync();
  const observer = new MutationObserver(sync);
  observer.observe(rail,{subtree:true,attributeFilter:['aria-pressed']});
  return () => {observer.disconnect(); menu.dispose();};
}

function mountPackagingSearch(room, projects, buttons) {
  const field = document.createElement('div');
  field.hidden = true;
  field.className = 'package-search';
  field.innerHTML = '<input type="search" aria-label="Rechercher un projet" placeholder="Rechercher un projet…"><div></div><p hidden>Aucun résultat.</p>';
  room.append(field);
  const input = field.querySelector('input');
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const options = projects.map((item,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.title;
    button.onclick = () => {
      buttons[i].click();
      field.closest('dialog').close();
    };
    field.querySelector('div').append(button);
    const key = normalize([item.title,item.shortTitle,item.subtitle,item.description,...(item.options || []).map(o=>o.title)].join(' '));
    return {button,key};
  });
  input.oninput = () => {
    const query = normalize(input.value.trim());
    options.forEach(({button,key}) => button.hidden = !key.includes(query));
    field.querySelector('p').hidden = options.some(o=>!o.button.hidden);
  };
  return mountCompactSearch(room,field,{title:'Rechercher un projet',chooseCollection:true});
}

// A native select can retain focus after its picker is dismissed.
function trackCollectionInput(root) {
  root.addEventListener('pointerdown', () => root.setAttribute('data-pointer-mode',''), {capture:true,passive:true});
  root.addEventListener('keydown', () => root.removeAttribute('data-pointer-mode'), true);
  root.addEventListener('focusin', event => {
    if (supportsFocusVisible && event.target.matches(':focus-visible') && !event.target.matches('select')) root.removeAttribute('data-pointer-mode');
  });
}
