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

  if (!motionPreference.matches) home?.setAttribute("data-intro-arrival", "waiting");
  portfolioMusic.prepare();
  intro.showModal();
  let revealTimer;
  const reveal = () => { if (intro.open) button.hidden = false; };
  if (motionPreference.matches) {
    reveal();
  } else {
    const pieces = intro.querySelectorAll(".site-intro-emblem,.site-intro-dial,.site-intro-token");
    const animations = [...pieces].flatMap(piece => piece.getAnimations?.() ?? [])
      .filter(animation => Number.isFinite(animation.effect?.getComputedTiming().endTime));
    if (animations.length) {
      Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
        if (intro.open) revealTimer = setTimeout(reveal, 220);
      });
    } else revealTimer = setTimeout(reveal, 2100);
  }

  function finish() {
    clearTimeout(revealTimer);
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
  intro.addEventListener("cancel", event => event.preventDefault());
  button.addEventListener("click", () => {
    if (button.hidden || intro.hasAttribute("data-entering")) return;
    portfolioMusic.start();
    intro.setAttribute("data-entering", "");
    function enter() {
      if (!intro.open) return;
      if (home?.isConnected && !motionPreference.matches) {
        home.setAttribute("data-intro-arrival", "portrait");
        home.dispatchEvent(new Event("portfolio-arrival"));
      } else {
        home?.removeAttribute("data-intro-arrival");
      }
      finish();
      document.querySelector("#contenu #title")?.focus({ preventScroll: true });
    }
    const exit = intro.getAnimations?.().find(animation => animation.animationName === "site-intro-off");
    if (exit) exit.finished.then(enter, enter);
    else enter();
  });
}
