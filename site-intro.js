function mountSiteIntro(categories, iconPath, motionPreference) {
  if (location.hash && location.hash !== "#accueil") return;
  const intro = document.querySelector("#site-intro");
  if (!intro?.showModal) return;
  const button = intro.querySelector(".site-intro-enter");
  const home = document.querySelector("#contenu .home");
  const accents = ["#d99b72", "#b88dc9", "#c08389", "#d9bd85", "#d08268", "#90beaa", "#8caac6"];
  const sections = intro.querySelector(".site-intro-sections");
  sections.innerHTML = categories.map((category, index) => {
    const angle = -90 + index * 360 / categories.length;
    const radians = angle * Math.PI / 180;
    const x = 50 + Math.cos(radians) * 41;
    const y = 50 + Math.sin(radians) * 41;
    const delay = index * 75;
    return `<span class="site-intro-spoke" style="--angle:${angle}deg;--delay:${delay}ms;--tone:${accents[index]}"></span>
      <span class="site-intro-token" style="--x:${x}%;--y:${y}%;--delay:${delay}ms;--tone:${accents[index]}">
        <img src="${iconPath(category.id)}" alt="">
      </span>`;
  }).join("");

  const animateHome = !motionPreference.matches && !lightweightMotion;
  if (animateHome) home?.setAttribute("data-intro-arrival", "waiting");
  if (!lightweightMotion && !phoneNavigation) portfolioMusic.prepare();
  intro.showModal();
  const homeImages = [...home.querySelectorAll(".node-thumb img,.portrait img,.portrait-crown,.home-social img")];
  const introImages = [...intro.querySelectorAll(".site-intro-token img,.site-intro-emblem img")];
  const homeReady = Promise.allSettled([...homeImages.map(imageDecoded), document.fonts?.ready]);
  const introReady = Promise.allSettled(introImages.map(imageDecoded));
  const iconsPresented = waitForPreviews(introReady, 0, 1500).then(() => {
    groupLatePreviews(introImages);
    intro.setAttribute("data-icons-ready", "");
  });
  const pieces = intro.querySelectorAll(".site-intro-emblem,.site-intro-dial,.site-intro-token");
  const animations = [...pieces].flatMap(piece => piece.getAnimations?.() ?? [])
    .filter(animation => Number.isFinite(animation.effect?.getComputedTiming().endTime));
  const fullyPresented = Promise.allSettled([homeReady, introReady, ...animations.map(animation => animation.finished)]);
  const presentation = phoneNavigation
    ? iconsPresented.then(() => waitForPreviews(fullyPresented, 1000, 2180))
    : waitForPreviews(fullyPresented, lightweightMotion ? 250 : 1000, lightweightMotion ? 1300 : 2180);
  presentation.then(() => { if (intro.open) button.hidden = false; });

  function finish() {
    window.removeEventListener("hashchange", leaveForDeepLink);
    intro.close();
    intro.remove();
  }
  function leaveForDeepLink() {
    if (location.hash && location.hash !== "#accueil") {
      home?.removeAttribute("data-intro-arrival");
      finish();
    }
  }

  window.addEventListener("hashchange", leaveForDeepLink);
  intro.addEventListener("cancel", event => {
    event.preventDefault();
    if (phoneNavigation) history.back();
  });
  button.addEventListener("click", async () => {
    if (button.hidden || intro.hasAttribute("data-entering")) return;
    button.disabled = true;
    portfolioMusic.start();
    await waitForPreviews(homeReady, 0, 1200);
    if (!intro.open) return;
    groupLatePreviews(homeImages);
    intro.setAttribute("data-entering", "");
    function enter() {
      if (!intro.open) return;
      if (home?.isConnected && animateHome) {
        home.setAttribute("data-intro-arrival", "portrait");
        home.dispatchEvent(new Event("portfolio-arrival"));
      } else {
        home?.removeAttribute("data-intro-arrival");
      }
      finish();
      document.querySelector("#contenu #title")?.focus({ preventScroll: true });
    }
    const exit = intro.getAnimations?.().find(animation => animation.animationName === "site-intro-off");
    if (exit) finishPreviewMotion(exit, 720).then(enter);
    else enter();
  });
}
