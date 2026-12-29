// Mobile catalogues select existing works; the reader and playback engine stay independent.
function pocketCatalogue(root, host, title, rows, choose, searchButton) {
  const bar = document.createElement('div');
  bar.className='pocket-bar';
  bar.innerHTML='<button type="button" aria-haspopup="dialog"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M3 6h3m3 0h12M3 12h3m3 0h12M3 18h3m3 0h12"/></svg>'+title+mediaIcon('right')+'</button>';
  if(host)host.append(bar);
  const dialog=document.createElement('dialog');
  dialog.className='pocket-dialog';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML='<header>'+title+'<button type="button" aria-label="Fermer">×</button></header><input type="search" aria-label="Rechercher" placeholder="Rechercher…" dir="auto"><div></div><p hidden>Aucun résultat.</p>';
  root.append(dialog);
  const input=dialog.querySelector('input'), body=dialog.querySelector('div');
  const clean=s=>s.normalize('NFD').replace(/[\p{M}ـ]/gu,'').toLowerCase();
  function open(focus) {
    if(!body.children.length) rows.forEach((row,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.innerHTML=row.cover+'<span dir="auto">'+browseSafe(row.title)+'<small>'+browseSafe(row.detail)+'</small></span>';
      button.dataset.key=clean(row.title+' '+row.detail+' '+(row.extra||''));
      button.onclick=()=>{dialog.close(); choose(i)};
      body.append(button);
    });
    input.value='';input.oninput();body.scrollTop=0;
    dialog.showModal();
    if(focus)input.focus();
  }
  input.oninput=()=>{
    const terms=clean(input.value.trim()).split(/\s+/);
    for(const b of body.children)b.hidden=!terms.every(t=>b.dataset.key.includes(t));
    dialog.querySelector('p').hidden=!!body.querySelector('button:not([hidden])');
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  bar.querySelector('button').onclick=()=>open(false);
  if(searchButton)searchButton.onclick=()=>open(true);
}
const bookImageCache = new Map();
const portraitBookCovers = {
  'brochure-langues': 'assets/books/shelf/brochure-langues.webp',
  'histoire-cinema': 'assets/books/shelf/histoire-cinema.webp',
  'msn-logos': 'assets/books/shelf/msn-logos.webp',
  'lom-results': 'assets/books/shelf/lom-results.webp'
};
function bookPreviewIndices(book) {
  return book.previewPages?.length ? book.previewPages : book.pages.map((_, index) => index);
}
function warmBookImage(src) {
  if (!bookImageCache.has(src)) {
    const image = new Image();
    const promise = new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
    image.src = src;
    const ready = promise.then(() => image.decode ? image.decode() : undefined).catch(error => { bookImageCache.delete(src); throw error; });
    bookImageCache.set(src, ready);
    if (bookImageCache.size > 16) bookImageCache.delete(bookImageCache.keys().next().value);
  }
  return bookImageCache.get(src);
}
function warmBook(book) {
  bookPreviewIndices(book).slice(0,3).forEach(index => warmBookImage(book.pages[index].src).catch(() => {}));
}
const bookShelfOrder = new Map([
  'excel-magazine', 'arbaeen-excel', 'rammana',
  'cahier-ramadan', 'al-qari-assaaid', 'recueil-fables', 'aghlifat-fosoul',
  'brochure-langues', 'brochure-nm', 'rdp', 'rapport-stage-eg',
  'lom-catalogue-v2', 'lom-results', 'msn-logos', 'cards', 'voyage-systeme-solaire'
].map((id, index) => [id, index]));

function libraryWall() {
  const tones = ["#a37f55", "#728776", "#635849", "#8c7751", "#465647"];
  const rows = Array.from({length: 3}, (_, row) => {
    const spines = Array.from({length: 14}, (_, index) => {
      const n = index + row * 3;
      return `<i style="--spine-height:${56 + (n * 17) % 41}%;--spine-width:${2 + n % 4};--spine-tone:${tones[n % tones.length]};--spine-lean:${n % 7 === 5 ? -7 : 0}deg"></i>`;
    });
    return `<div class="library-wall-row">${spines.join("")}</div>`;
  });
  return `<div class="library-wall" aria-hidden="true">${rows.join("")}</div>`;
}

// Keep the same phrase breaks while the Arabic typeface is loading.
function bookTitleMarkup(book) {
  const title = browseSafe(book.title);
  return book.id === "arbaeen-excel"
    ? title.replace(/ (في قصار .+)$/, ' <span class="book-subphrase">$1</span>')
    : title;
}

function mountBookLibrary(category, items, saved) {
  const rank = book => {
    if (book.id === 'excel-academy-livre') return bookShelfOrder.size + 2;
    if (book.id === 'histoire-cinema') return bookShelfOrder.size + 1;
    return bookShelfOrder.get(book.id) ?? bookShelfOrder.size;
  };
  const books = items.filter(project => project.pdf).sort((left, right) => rank(left) - rank(right));
  content.innerHTML = '<section class="scene book-library-room" data-collection-view aria-labelledby="title">' +
    libraryWall() +
    sceneHeading(category,"book-library-heading") +
    '<div class="library-layout"><div class="library-shelves" aria-label="Bibliothèque">' +
    books.map((book, index) =>
      '<a class="work-link library-book" data-book-choice="' + book.id + '" href="' + projectHref(book) + '" aria-label="Feuilleter ' + book.title + '">' +
      '<span class="library-book-object">' + (book.id === "excel-academy-livre"
        ? '<span class="library-jacket"><span class="jacket-name">EXCEL<br>ACADEMY</span><span class="jacket-picture"><img src="' + book.image + '" alt="" decoding="async"></span><span class="jacket-edition">LE PROJET ÉDUCATIF<br><strong>2024 / 2025</strong></span></span>'
        : book.id === 'voyage-systeme-solaire'
          ? '<span class="library-solar-cover" aria-hidden="true"><span>Voyage dans <strong>le système<br>solaire</strong></span><i></i></span>'
          : '<img src="' + (portraitBookCovers[book.id] || book.image) + '" alt="" loading="' + (index < 4 ? 'eager' : 'lazy') + '" decoding="async">') + '</span>' +
      '<span class="library-book-name" ' + (book.language === "ar" ? 'dir="rtl" lang="ar"' : '') + '>' + bookTitleMarkup(book) + '</span></a>'
    ).join("") +
    '</div><aside class="library-details" aria-label="Présentation du livre"><p class="library-detail-kicker"></p><h2 dir="auto"></h2>' +
    '<p class="library-detail-description"></p><ul class="library-detail-features"></ul><a class="work-link library-read" href="#">Feuilleter ce livre</a></aside></div></section>';
  const details = content.querySelector(".library-details");
  const choices = [...content.querySelectorAll("[data-book-choice]")];
  const phone=matchMedia('(max-width:680px)');
  const root=content.querySelector('.book-library-room'), header=root.querySelector('.book-library-heading');
  const search=document.createElement('button');
  search.className='phone-search-toggle';search.type='button';search.setAttribute('aria-label','Rechercher un livre');
  search.innerHTML=searchMark();header.querySelector('.local-nav').append(search);
  const shelf=root.querySelector('.library-shelves');
  const dial=document.createElement('div');
  dial.className='pocket-books';
  dial.innerHTML=`<div><button aria-label="Livre précédent">${mediaIcon('left')}</button><section aria-live="polite"><h2 dir="auto"></h2><small dir="auto"></small></section><button aria-label="Livre suivant">${mediaIcon('right')}</button></div><a class="work-link" href="#">Feuilleter</a>`;
  shelf.after(dial);
  pocketCatalogue(root,header,'Bibliothèque',books.map((b,i)=>({
    title:b.title,detail:b.format,extra:b.description,cover:choices[i].firstElementChild.outerHTML
  })),i=>select(books[i]),search);
  function positionBook(book){
    const index=books.indexOf(book);
    choices.forEach((link,i)=>{
      const delta=(i-index+books.length)%books.length;
      // Stage the two incoming covers offscreen before the next swipe.
      link.dataset.place=delta===0?'center':delta===1?'right':delta===books.length-1?'left':
        delta===2?'next':delta===books.length-2?'previous':'away';
      if (phone.matches && link.dataset.place!=='away') {
        const image=link.querySelector('img');
        if (image) image.loading='eager';
      }
    });
    const title=dial.querySelector('h2');
    title.textContent=book.title;
    title.lang=book.language==='ar'?'ar':'fr';
    dial.querySelector('small').textContent=book.format;
    dial.querySelector('a').href=projectHref(book);
  }
  function shiftBook(d){
    const index=books.findIndex(b=>b.id===selected);
    select(books[(index+d+books.length)%books.length]);
  }
  dial.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>shiftBook(i?1:-1));
  let start;
  shelf.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  shelf.addEventListener('touchend',e=>{
    if(!phone.matches||!start)return;
    const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
    start=null;
    if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)){
      if(e.cancelable)e.preventDefault();
      shiftBook(dx<0?1:-1);
    }
  },{passive:false});
  shelf.addEventListener('click',e=>{
    const link=e.target.closest('[data-book-choice]');
    if(phone.matches&&link&&link.dataset.place!=='center'){
      e.preventDefault(); e.stopPropagation();
      select(books[choices.indexOf(link)]);
    }
  },true);
  let selected = "";
  let motion;
  let warmTimer;
  function select(book, animate = true) {
    if (!book || selected === book.id) return;
    selected = book.id;
    positionBook(book);
    const arabic = book.language === "ar";
    choices.forEach(link => link.toggleAttribute("data-selected",link.dataset.bookChoice === book.id));
    details.setAttribute("lang",book.language);
    details.setAttribute("dir",arabic ? "rtl" : "ltr");
    details.querySelector(".library-detail-kicker").textContent = book.format;
    details.querySelector("h2").textContent = book.title;
    details.querySelector(".library-detail-description").textContent = book.description;
    details.querySelector("ul").innerHTML = book.features.map(text => "<li>" + text + "</li>").join("");
    const link = details.querySelector(".library-read");
    link.href = projectHref(book);
    link.textContent = arabic ? "تصفّح الكتاب" : "Feuilleter ce livre";
    motion?.cancel();
    if (animate && !reducedMotion.matches && details.animate) motion = details.animate([{opacity:.35,transform:"translateY(.35rem)"},{opacity:1,transform:"none"}],{duration:330,easing:"ease-out"});
    clearTimeout(warmTimer);
    if (animate && !navigator.connection?.saveData) warmTimer = setTimeout(() => {
      const page = book.pages[bookPreviewIndices(book)[0]];
      if (page) warmBookImage(page.src).catch(() => {});
    }, 320);
  }
  choices.forEach(link => {
    const choose = () => !phone.matches && select(books.find(book => book.id === link.dataset.bookChoice));
    link.addEventListener("pointerenter",choose);
    link.addEventListener("focus",choose);
    link.addEventListener("pointerdown",choose);
  });
  select(books.find(book => projectHref(book) === saved?.link) ?? books[0],false);
  disposeView = () => {
    clearTimeout(warmTimer);
    motion?.cancel();
  };
}

// The closed cover has one face; opening it reveals facing pages in reading order.
function pdfPageGroups(project) {
  const indices = bookPreviewIndices(project);
  if (project.preimposedSpreads) return indices.map(index => [index]);
  const groups = [indices.slice(0,1)];
  for (let index=1;index<indices.length;index+=2) {
    const pair=indices.slice(index,index+2);
    groups.push(project.language==="ar" ? pair.reverse() : pair);
  }
  // Close on the actual back cover, even when the final open spread contains it.
  if (groups[groups.length-1].length===2) groups.push([indices[indices.length-1]]);
  return groups;
}
function pdfPageMarkup(project,index) {
  const page=project.pages[index];
  return '<div class="pdf-page"><img src="' + page.src + '" width="' + page.width + '" height="' + page.height + '" alt="' +
    (project.language==="ar" ? "الصفحة " : "Page ") + (index+1) + '" decoding="async" fetchpriority="high" draggable="false"></div>';
}
function pdfClosedSide(project,group) {
  const front=group[0]===bookPreviewIndices(project)[0];
  return (front!==(project.language==="ar")) ? "right" : "left";
}
function pdfLayoutCount(project,group) {
  return project.preimposedSpreads ? "full" : group.length;
}
function pdfCanvasRestTransform(project,group) {
  return pdfLayoutCount(project,group)===1 ? "translateX("+(pdfClosedSide(project,group)==="right" ? "-25%" : "25%")+")" : "none";
}
function pdfTurnFaceMarkup(project,index,side) {
  return '<div class="pdf-turn-face '+side+'">'+pdfPageMarkup(project,index)+'<span class="pdf-leaf-shade" aria-hidden="true"></span></div>';
}
function pdfSpreadMarkup(project,group) {
  return '<div class="pdf-spread" data-count="' + pdfLayoutCount(project,group) + '" data-closed-side="'+pdfClosedSide(project,group)+'" dir="ltr">'  + group.map(index=>pdfPageMarkup(project,index)).join("") + '</div>';
}
function leaveBookPreview() {
  const page=content.querySelector(".published-book-page");
  if (!page || reducedMotion.matches || !page.animate) return Promise.resolve();
  if (page.bookExitPromise) return page.bookExitPromise;
  const current=getComputedStyle(page);
  page.dataset.leaving="true";
  const movement=page.animate([{opacity:current.opacity,transform:current.transform},{opacity:0,transform:"translateY(.55rem) scale(.99)"}],{duration:280,easing:"ease-in",fill:"both"});
  page.bookExitPromise=movement.finished.catch(()=>{});
  return page.bookExitPromise;
}
// A rotated reading surface also works on phones without orientation locking.
function mountBookFullscreen(reader, measure, enter = "Plein écran", leave = "Quitter le plein écran") {
  const button = reader.querySelector(".pdf-fullscreen");
  const phone = matchMedia("(max-width:680px), (pointer:coarse) and (max-height:680px)");
  const native = Boolean(document.fullscreenEnabled && reader.requestFullscreen);
  let fallback = false, locked = false, disposed = false, marker;
  const stage = document.createElement("div");
  stage.className = "pdf-full-stage";
  stage.append(...reader.childNodes);
  reader.append(stage);

  function sync() {
    const active = fallback || document.fullscreenElement === reader;
    if (!active) {
      reader.removeAttribute("data-reading-full");
      if (locked) { screen.orientation?.unlock?.(); locked = false; }
    }
    button.hidden = !native && !phone.matches && !active;
    button.textContent = active ? leave : enter;
    button.setAttribute("aria-pressed", String(active));
    measure();
  }
  function exitFallback() {
    fallback = false;
    if (marker) { marker.replaceWith(reader); marker = null; }
    sync();
  }
  async function toggle() {
    if (fallback) { exitFallback(); return; }
    if (document.fullscreenElement === reader) { await document.exitFullscreen().catch(() => {}); return; }
    const landscape = phone.matches;
    reader.toggleAttribute("data-reading-full", landscape);
    if (native) {
      try { await reader.requestFullscreen(); } catch {}
    }
    if (disposed) return;
    if (document.fullscreenElement === reader) {
      if (landscape && screen.orientation?.lock) {
        try {
          await screen.orientation.lock("landscape");
          if (!disposed && document.fullscreenElement === reader) locked = true;
          else screen.orientation.unlock?.();
        } catch {}
      }
    } else if (landscape) {
      marker = document.createComment("Reader");
      reader.before(marker);
      document.body.append(reader);
      fallback = true;
    }
    if (!disposed) sync();
  }
  function escape(event) {
    if (fallback && event.key === "Escape") { event.preventDefault(); exitFallback(); }
  }
  button.addEventListener("click", toggle);
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("keydown", escape);
  phone.addEventListener("change", sync);
  sync();
  return () => {
    disposed = true;
    document.removeEventListener("fullscreenchange", sync);
    document.removeEventListener("keydown", escape);
    phone.removeEventListener("change", sync);
    if (fallback) exitFallback();
    if (locked) screen.orientation?.unlock?.();
    if (document.fullscreenElement === reader) document.exitFullscreen().catch(() => {});
  };
}

function mountPublishedBook(project, category) {
  if(project.id==="cards"){mountPlayingCards(project,category);return;}
  if(project.foldedBrochure){mountFoldedBrochure(project,category);return;}
  const arabic = project.language === "ar";
  const indices = bookPreviewIndices(project);
  const phoneReader = matchMedia("(max-width: 680px) and (orientation: portrait)");
  const widePhone = matchMedia("(orientation: landscape) and (max-height:540px) and (max-width:1200px) and (any-pointer:coarse)");
  const groups = pdfPageGroups(project);
  const labels = arabic
    ? { previous:"السابقة",next:"التالية",page:"صفحة",fullscreen:"ملء الشاشة",fit:"الخروج من ملء الشاشة",zoom:"تكبير المعاينة" }
    : { previous:"Précédente",next:"Suivante",page:"Page",fullscreen:"Plein écran",fit:"Quitter le plein écran",zoom:"Zoom de la page" };
  let position = 0, zoom = 1, turning = false, disposed = false;
  let motions = [];
  content.innerHTML = '<article class="project-page published-book-page" aria-labelledby="title">' +
    '<header class="reader-topbar">' + localNavigation(category,true) +
      '<div class="reader-book-name" ' + (arabic ? 'lang="ar" dir="rtl"' : '') + '><p>' + project.format + '</p><h1 id="title" tabindex="-1">' + bookTitleMarkup(project) + '</h1>' + (project.bookVideos ? '<div class="reader-video-actions">' + project.bookVideos.map((video,index)=>'<button type="button" data-book-video="'+index+'">'+mediaIcon("play")+video.label+'</button>').join("")+'</div>' : '') +
      (project.description ? '<details class="mobile-book-description"><summary>' + (arabic ? 'عن الكتاب' : 'À propos du livre') + '</summary><div>' + browseSafe(project.description) + '</div></details>' : '') + '</div></header>' +
    '<section class="pdf-reader"' + (project.preimposedSpreads ? ' data-preimposed-spreads' : '') +
      (phoneReader.matches ? ' data-phone-reader' : '') + ' aria-label="' + (arabic ? "معاينة الكتاب" : "Aperçu du livre") + '">' +
      '<div class="pdf-viewport"><div class="pdf-space"><div class="pdf-canvas" tabindex="0"><div class="pdf-sheet">' + pdfSpreadMarkup(project,groups[0]) + '</div></div></div></div>' +
      '<nav class="pdf-toolbar" aria-label="' + (arabic ? "تصفح الصفحات" : "Feuilleter les pages") + '">' +
        '<div class="pdf-turn-controls"><button type="button" data-pdf-step="-1">' + labels.previous + '</button><span class="pdf-position" aria-live="polite"></span><button type="button" data-pdf-step="1">' + labels.next + '</button></div>' +
        '<div class="pdf-reading-tools"><label>' + labels.page + ' <input type="number" min="1" max="' + indices.length + '" value="1" step="1" inputmode="numeric"></label>' +
          '<div class="pdf-zoom-controls" role="group" aria-label="' + labels.zoom + '"><button type="button" data-book-zoom="-1" aria-label="' + (arabic ? "تصغير" : "Réduire") + '">−</button><button type="button" class="pdf-fit" aria-label="' + (arabic ? "ملاءمة الصفحة" : "Ajuster la page") + '">100%</button><button type="button" data-book-zoom="1" aria-label="' + (arabic ? "تكبير" : "Agrandir") + '">+</button></div>' +
          '<button type="button" class="pdf-fullscreen">' + labels.fullscreen + '</button></div></nav>' +
      '<p class="pdf-error" role="status" hidden></p></section></article>';
  const reader = content.querySelector(".pdf-reader");
  const viewport = reader.querySelector(".pdf-viewport");
  const canvas = reader.querySelector(".pdf-canvas");
  let sheet = canvas.querySelector(".pdf-sheet");
  const indicator = reader.querySelector(".pdf-position");
  const jump = reader.querySelector("input");
  const steps = [...reader.querySelectorAll("[data-pdf-step]")];
  const fit = reader.querySelector(".pdf-fit");
  const error = reader.querySelector(".pdf-error");
  if (arabic) reader.setAttribute("lang","ar");
  function measure() {
    const page = project.pages[groups[position][0]];
    const ratio = page.width / page.height * (project.preimposedSpreads ? 1 : 2);
    reader.toggleAttribute("data-phone-reader", phoneReader.matches);
    const margin = widePhone.matches ? 12 : phoneReader.matches ? 14 : 32;
    const width = Math.min(Math.max(1,viewport.clientWidth - margin),Math.max(1,viewport.clientHeight - margin) * ratio);
    const pixelRatio=window.devicePixelRatio||1;
    canvas.style.width = Math.max(2,Math.round(width*zoom*pixelRatio/2)*2)/pixelRatio + "px";
    canvas.style.aspectRatio = String(ratio);
    canvas.style.transform = pdfCanvasRestTransform(project,groups[position]);
    canvas.dataset.shadowCount = pdfLayoutCount(project,groups[position]);
    canvas.dataset.shadowSide = pdfClosedSide(project,groups[position]);
    fit.textContent = Math.round(zoom * 100) + "%";
    viewport.toggleAttribute("data-zoomed",zoom>1);
  }
  function sync() {
    const numbers = groups[position].map(index=>indices.indexOf(index)+1).sort((a,b)=>a-b);
    indicator.textContent = numbers.join("–") + " / " + indices.length;
    jump.value = numbers[0]; jump.disabled = turning;
    steps.forEach(button => { button.disabled = turning || position + Number(button.dataset.pdfStep) < 0 || position + Number(button.dataset.pdfStep) >= groups.length; });
    if (!turning && !navigator.connection?.saveData) {
      for (const index of [position + 1, position - 1]) {
        for (const page of groups[index] ?? []) warmBookImage(project.pages[page].src).catch(() => {});
      }
    }
    measure();
  }
  const painted = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  async function go(index) {
    if (turning || disposed || index<0 || index>=groups.length || index===position) return;
    turning=true; error.hidden=true; viewport.setAttribute("data-turning",""); sync();
    let incoming,leaf;
    let committed=false;
    const outgoing=sheet;
    try {
      await Promise.all(groups[index].map(page=>warmBookImage(project.pages[page].src)));
      if (disposed) return;
      incoming=document.createElement("div");
      incoming.className="pdf-sheet pdf-incoming";
      incoming.innerHTML=pdfSpreadMarkup(project,groups[index]);
      await Promise.all([...incoming.querySelectorAll("img")].map(image=>image.decode ? image.decode() : Promise.resolve()));
      if (disposed) return;
      incoming.style.visibility="hidden";
      canvas.append(incoming);
      const animateTurn = !reducedMotion.matches && outgoing.animate;
      if (animateTurn && project.landscapePageTurns) {
        const fromRight = (index > position) !== arabic;
        const angle = (fromRight ? -1 : 1) * 100;
        leaf = document.createElement('div');
        leaf.className = 'pdf-turn-leaf full-page-leaf ' + (fromRight ? 'from-right' : 'from-left');
        leaf.setAttribute('aria-hidden', 'true');
        leaf.innerHTML = pdfTurnFaceMarkup(project, groups[position][0], 'front');
        const leafImage = leaf.querySelector('img');
        if (leafImage.decode) await leafImage.decode();
        if (disposed) return;
        canvas.append(leaf);
        incoming.style.visibility = '';
        outgoing.style.visibility = 'hidden';
        const options = { duration:820, easing:'cubic-bezier(.42,.04,.24,1)', fill:'both' };
        motions = [
          leaf.animate([{ transform: 'rotateY(0deg)', opacity: 1 },
            { transform: `rotateY(${angle * .72}deg)`, opacity: 1, offset: .7 },
            { transform: `rotateY(${angle}deg)`, opacity: 0 }], options),
          leaf.querySelector('.pdf-leaf-shade').animate([{ opacity: 0 }, { opacity: .55 }], options)
        ];
        await Promise.all(motions.map(movement => movement.finished));
      } else if (animateTurn && project.preimposedSpreads) {
        motions=[outgoing.animate([{opacity:1},{opacity:0}],{duration:125,easing:"ease-in",fill:"forwards"})];
        await motions[0].finished;
      } else if (animateTurn) {
        canvas.dataset.shadowCount=pdfLayoutCount(project,groups[index]);
        canvas.dataset.shadowSide=pdfClosedSide(project,groups[index]);
        const fromRight=(index>position)!==arabic;
        const doubleTurn=groups[position].length===2 && groups[index].length===2;
        if (doubleTurn) {
          leaf=document.createElement("div");
          leaf.className="pdf-turn-leaf " + (fromRight ? "from-right" : "from-left");
          leaf.setAttribute("aria-hidden","true");
          leaf.innerHTML=pdfTurnFaceMarkup(project,groups[position][fromRight ? 1 : 0],"front")+pdfTurnFaceMarkup(project,groups[index][fromRight ? 0 : 1],"back");
          await Promise.all([...leaf.querySelectorAll("img")].map(image=>image.decode ? image.decode() : Promise.resolve()));
          if (disposed) return;
          canvas.append(leaf);
          incoming.style.visibility="";
          outgoing.style.clipPath=fromRight ? "inset(0 calc(50% + 1px) 0 0)" : "inset(0 0 0 calc(50% + 1px))";
          motions=[leaf.animate([{transform:"rotateY(0deg)"},{transform:"rotateY(" + (fromRight ? -180 : 180) + "deg)"}],{duration:860,easing:"cubic-bezier(.42,.04,.24,1)",fill:"both"})];
        } else {
          const opening=groups[position].length===1 && groups[index].length===2;
          const closing=groups[position].length===2 && groups[index].length===1;
          const onRight=fromRight;
          const options={duration:900,easing:"cubic-bezier(.38,.03,.23,1)",fill:"both"};
          if(opening || closing) {
            leaf=document.createElement("div");
            leaf.className="pdf-turn-leaf cover-leaf "+(onRight ? "from-right" : "from-left");
            leaf.setAttribute("aria-hidden","true");
            const frontPage=opening ? groups[position][0] : groups[position][onRight ? 1 : 0];
            const backPage=opening ? groups[index][onRight ? 0 : 1] : groups[index][0];
            leaf.innerHTML=pdfTurnFaceMarkup(project,frontPage,"front")+pdfTurnFaceMarkup(project,backPage,"back");
            await Promise.all([...leaf.querySelectorAll("img")].map(image=>image.decode ? image.decode() : Promise.resolve()));
            if(disposed)return;
            canvas.append(leaf);
            if(opening) {
              // A fixed spine and a separately centred stage keep the cover on its hinge.
              incoming.style.clipPath=onRight ? "inset(0 0 0 calc(50% - 1px))" : "inset(0 calc(50% - 1px) 0 0)";
              outgoing.style.visibility="hidden";
            } else {
              outgoing.style.clipPath=onRight ? "inset(0 calc(50% + 1px) 0 0)" : "inset(0 0 0 calc(50% + 1px))";
            }
            incoming.style.visibility="";
            motions=[
              canvas.animate([{transform:pdfCanvasRestTransform(project,groups[position])},{transform:pdfCanvasRestTransform(project,groups[index])}],options),
              leaf.animate([{transform:"rotateY(0deg)"},{transform:"rotateY("+(onRight ? -180 : 180)+"deg)"}],options)
            ];
          } else {
            // A direct page-number jump between closed covers has no intermediate spread.
            incoming.style.visibility="";
            motions=[outgoing.animate([{opacity:1},{opacity:0}],{duration:240,fill:"both"})];
          }
        }
        if(leaf)leaf.querySelectorAll(".pdf-leaf-shade").forEach(shade=>motions.push(shade.animate([
          {opacity:0},{opacity:.55,offset:.5},{opacity:0}
        ],{duration:doubleTurn?860:900,easing:"ease-in-out",fill:"both"})));
        await Promise.all(motions.map(movement=>movement.finished));
      }
      if (disposed) return;
      incoming.style.zIndex="4";
      incoming.className="pdf-sheet";
      incoming.style.clipPath="";
      incoming.style.visibility="";
      outgoing.style.visibility="hidden";
      if(leaf)leaf.style.visibility="hidden";
      sheet=incoming; position=index; committed=true;
      measure();
      if (animateTurn && project.preimposedSpreads && !project.landscapePageTurns) {
        motions.push(incoming.animate([{opacity:0},{opacity:1}],{duration:180,easing:"ease-out"}));
        await motions.at(-1).finished;
      }
      // Preserve the decoded incoming spread and paint it before retiring the leaf.
      await painted();
      outgoing.remove(); leaf?.remove();
      incoming.style.zIndex="";
      motions.forEach(movement=>movement.cancel()); motions=[];
      viewport.scrollTo({top:0,left:0,behavior:"instant"});
    } catch (failure) {
      if (!disposed && failure?.name!=="AbortError") {
        error.textContent=arabic ? "تعذّر تحميل الصفحة. أعد المحاولة." : "La page n’a pas pu être chargée. Réessayez.";
        error.hidden=false;
      }
    } finally {
      if (!committed) {
        incoming?.remove(); leaf?.remove();
        outgoing.style.clipPath=""; outgoing.style.visibility="";
        motions.forEach(movement=>movement.cancel()); motions=[];
      }
      turning=false;
      viewport.removeAttribute("data-turning");
      if (!disposed) sync();
    }
  }
  steps.forEach(button => button.addEventListener("click",() => go(position + Number(button.dataset.pdfStep))));
  jump.addEventListener("change",() => {
    const page=indices[Math.max(0,Math.min(indices.length-1,(Number(jump.value)||1)-1))];
    const target=page===indices[indices.length-1] ? groups.length-1 : groups.findIndex(group=>group.includes(page));
    if (target===position) sync(); else go(target);
  });
  function onBookKey(event) {
    if (document.querySelector(".book-video-dialog[open]")) return;
    if (disposed || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!["ArrowLeft","ArrowRight"].includes(event.key)) return;
    if (event.target?.matches?.("input,textarea,select") || event.target?.isContentEditable) return;
    event.preventDefault();
    go(position + ((event.key==="ArrowRight")!==arabic ? 1 : -1));
  }
  document.addEventListener("keydown",onBookKey);
  const mouseReader = matchMedia("(min-width:681px) and (hover:hover) and (pointer:fine)");
  let pageGesture;
  viewport.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary || zoom > 1) return;
    if (event.pointerType !== "touch" && !(mouseReader.matches && event.pointerType === "mouse")) return;
    pageGesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
  });
  viewport.addEventListener("pointerup", event => {
    if (pageGesture?.id !== event.pointerId) return;
    const dx = event.clientX - pageGesture.x, dy = event.clientY - pageGesture.y;
    pageGesture = null;
    if (event.pointerType === "mouse") {
      if (zoom > 1 || Math.hypot(dx,dy) > 7 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const bounds = canvas.getBoundingClientRect();
      const right = event.clientX >= bounds.left + bounds.width / 2;
      go(position + (right !== arabic ? 1 : -1));
      return;
    }
    const rotated = reader.hasAttribute("data-reading-full") && matchMedia("(orientation:portrait)").matches;
    const x = rotated ? dy : dx, y = rotated ? -dx : dy;
    if (Math.abs(x) >= 45 && Math.abs(x) > Math.abs(y) * 1.45) {
      go(position + ((x < 0) !== arabic ? 1 : -1));
    }
  });
  viewport.addEventListener("pointercancel", () => { pageGesture = null; });
  reader.querySelectorAll("[data-book-zoom]").forEach(button => button.addEventListener("click",() => {
    zoom = Math.min(2.5,Math.max(1,zoom + Number(button.dataset.bookZoom)*.25)); measure();
  }));
  fit.addEventListener("click",() => { zoom = 1; measure(); viewport.scrollTo({top:0,left:0,behavior:"instant"}); });
  const releaseFullscreen = mountBookFullscreen(reader, measure, labels.fullscreen, labels.fit);
  const observer = new ResizeObserver(measure); observer.observe(viewport);
  const releasePan=installReaderPan(viewport);
  warmBook(project); sync();
  let closeBookVideo;
  const root=content.querySelector(".published-book-page");
  function presentVideo(index,automatic=false) {
    if(disposed)return;
    closeBookVideo?.();
    if(automatic)root.setAttribute("data-book-intro-pending","");
    closeBookVideo=showBookVideoDialog(project.bookVideos[index],()=>{
      closeBookVideo=undefined;
      if(disposed)return;
      root.removeAttribute("data-book-intro-pending");
      if(automatic&&!reducedMotion.matches&&root.animate)root.animate([{opacity:0,transform:"translateY(.5rem)"},{opacity:1,transform:"none"}],{duration:420,easing:"ease-out"});
    });
  }
  root.querySelectorAll("[data-book-video]").forEach(button=>button.addEventListener("click",()=>presentVideo(Number(button.dataset.bookVideo))));
  if(project.bookVideos?.length && project.bookVideoAutoPlay !== false && !seenBookOpenings.has(project.id)) {
    root.addEventListener("portfolio-ready", () => {
      seenBookOpenings.add(project.id);
      presentVideo(0,true);
    }, {once:true});
  }
  disposeView = () => { disposed=true; releaseFullscreen(); releasePan(); closeBookVideo?.(); motions.forEach(movement=>movement.cancel()); observer.disconnect(); document.removeEventListener("keydown",onBookKey); };
}
