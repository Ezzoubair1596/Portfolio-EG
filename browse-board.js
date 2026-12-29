/* Three collection rooms share navigation, but each has its own display language. */
function browseSafe(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// Keep the complete images in the catalogue, with a single cover in both gallery views.
function groupDesignCarousels(items) {
  const albums = new Map();
  for (const item of items) {
    if (!item.carousel) continue;
    if (!albums.has(item.carousel)) albums.set(item.carousel, []);
    albums.get(item.carousel).push(item);
  }
  if (!albums.size) return items;
  return items.flatMap(item => {
    if (!item.carousel) return [item];
    const gallery = albums.get(item.carousel);
    if (!gallery) return [];
    albums.delete(item.carousel);
    gallery.sort((a, b) => a.carouselOrder - b.carouselOrder);
    return [{...gallery[0], title:item.carousel, hideCaption:false, folder:true, gallery}];
  });
}

function designCollectionGroups(items) {
  const groups = items.filter(project => project.folder).map(project => ({
    name: project.title,
    cover: project.id === 'folder-carrousels' ? { ...project, thumb: project.gallery[0]?.thumb } : null,
    items: project.gallery.map((view, index) => ({
      ...project, ...view, id: project.id + '-view-' + index,
      collectionParentId: project.id, collectionViewIndex: index,
      folder: false, gallery: undefined, hideCaption: true, title: view.filename || project.title
    })).filter(view => !view.hidden).sort((left, right) => Number(right.collectionViewIndex === project.firstView) - Number(left.collectionViewIndex === project.firstView))
  }));
  const taxonomy = [
    ['Voyages & découvertes', [4, 7, 8, 10, 19, 21, 29, 31, 33, 38, 49, 52, 'added28-b1cb1871d631', 42, 'r2-extra-agadir-sortie', 'r2-extra-zoo-rabat']],
    ['Culture & expression', [2, 3, 11, 16, 17, 46, 47, 51, 56, 'r2-extra-projet-personnel']],
    ['Fêtes, commémorations et solidarité', [24, 30, 48, 53, 54, 58]],
    ['École & orientation', [13, 14, 15, 27, 35, 36, 39, 57, 59, 'added28-ff4ba3d7cff5', 'added28-0590f80279fd', 'added28-ccb873bafd2e', 'added28-1ea897ed6750', 'r2-extra-journee-enseignants', 'r2-extra-orientation-post-bac', 'r2-extra-mohamed-bendouri']],
    ['Identités visuelles & campagnes', [1, 25, 40, 41]],
    ['Créations sportives', [44, 'club-basket-2026', 'club-foot-2026']]
  ];
  const loose = new Map(items.filter(project => !project.folder).map(project => [project.id, project]));
  for (const group of groups) {
    for (const project of loose.values()) {
      if (project.group !== group.name) continue;
      group.items.push(project);
      loose.delete(project.id);
    }
  }
  for (const [name, ids] of taxonomy) {
    const groupIds = new Set(ids.map(id => typeof id === 'number' ? `conception25-${id}` : id));
    const groupItems = [...loose.values()].filter(project => groupIds.has(project.id));
    if (groupItems.length) groups.push({ name, items: groupItems });
    for (const project of groupItems) loose.delete(project.id);
  }
  if (loose.size) groups.push({ name: 'Autres créations', items: [...loose.values()] });
  for (const group of groups) group.items = groupDesignCarousels(group.items);
  return groups;
}
const openingFilmOrder = [
  'video25-11', 'mof-reports', 'inscriptions-2026', 'video25-5', 'video25-3',
  'video25-8', 'video25-9', 'video25-13', 'video25-12', 'petrole-monde-arabe',
  'eau-monde-arabe', 'video25-10', 'video25-7', 'video25-4', 'excel-promotions',
  'video25-6', 'tarikh-al-qoroun', 'man-akoun', 'photographe-peintures',
  'ahsan-hadaiq', 'kifah-rouh-video'
];
function roomCollections(kind, items) {
  let unique = [...new Map(items.map(project => [projectHref(project), project])).values()];
  if (kind === 'film') {
    const remaining = new Map(unique.map(project => [project.id, project]));
    const opening = openingFilmOrder.flatMap(id => {
      const project = remaining.get(id);
      return remaining.delete(id) ? [project] : [];
    });
    const intro = remaining.get('intro-animation');
    remaining.delete('intro-animation');
    const remainingFilms = [...remaining.values()];
    unique = [
      ...opening,
      ...remainingFilms.filter(project => !project.lastInGallery),
      ...(intro ? [intro] : []),
      ...remainingFilms.filter(project => project.lastInGallery)
    ];
  }
  if (kind === 'museum') {
    const collections = designCollectionGroups(unique);
    const allDesigns = collections.flatMap(group => group.cover ? [group.cover] : group.items);
    // The opening trio is Agadir (left), Rabat (active), Zoo de Rabat (right).
    const rabat = allDesigns.findIndex(project => project.id === 'conception25-42');
    const agadir = allDesigns.findIndex(project => project.id === 'r2-extra-agadir-sortie');
    if (rabat >= 0 && agadir >= 0) [allDesigns[rabat], allDesigns[agadir]] = [allDesigns[agadir], allDesigns[rabat]];
    const firstDesign = Math.max(0, allDesigns.findIndex(project => project.id === 'conception25-42'));
    const orderedDesigns = [...allDesigns.slice(firstDesign), ...allDesigns.slice(0, firstDesign)];
    // Move the existing cards in Tous only, keeping the enrolment album intact.
    const zoo = orderedDesigns.find(project => project.id === 'r2-extra-zoo-rabat');
    if (zoo) {
      const nextIds = [
        'added28-0590f80279fd', 'r2-extra-journee-enseignants', 'r2-extra-orientation-post-bac',
        'conception25-56', 'r2-extra-projet-personnel'
      ];
      const nextDesigns = nextIds.map(id => orderedDesigns.find(project => project.id === id)).filter(Boolean);
      const lineup = orderedDesigns.filter(project => !nextDesigns.includes(project));
      lineup.splice(lineup.indexOf(zoo) + 1, 0, ...nextDesigns);
      return [{ name: 'Tous', items: lineup }, ...collections];
    }
    return [{ name: 'Tous', items: orderedDesigns }, ...collections];
  }
  const collections = kind === 'film'
    ? [{ name: 'Vidéos', items: unique.filter(project => !project.seasons) },
       { name: 'Playlists', items: unique.filter(project => project.seasons) }]
    : [...new Set(unique.map(project => project.group || 'Créations'))].map(name => ({
        name, items: unique.filter(project => (project.group || 'Créations') === name)
      }));
  return [{ name: 'Tous', items: unique }, ...collections.filter(group => group.items.length)];
}

function collectionStackIcon() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="3" width="13" height="14" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h11M10 13l3-4 4 4M16 7h.01"/></svg>`;
}

function museumCollectionIcon(name) {
  const paths = {
    'Tous':'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
    'Créations religieuses':'M19 16A8 8 0 0 1 8 5a8 8 0 1 0 11 11z M17 3v6m-3-3h6',
    'Le voyage de la Omra':'M4 8l8-4 8 4v9l-8 4-8-4zm0 0 8 4 8-4m-8 4v9',
    'Préserver l’eau':'M12 3C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-12zm-3 12c0 2 1 3 3 3',
    'Scènes et spectacles':'M4 5h16v14H4zm0 0c5 3 5 7 0 11M20 5c-5 3-5 7 0 11',
    'Technologie et création':'M7 7h10v10H7z M10 10h4v4h-4z M9 3v4m6-4v4m-6 10v4m6-4v4M3 9h4m-4 6h4m10-6h4m-4 6h4',
    'Excel · formations et métiers':'M4 9h16v11H4zm5 0V5h6v4M4 13l8 2 8-2',
    'Voyages & découvertes':'M3 12l18-8-8 17-2-8z M11 13l10-9',
    'Culture & expression':'M4 5h5l3 2 3-2h5v13h-5l-3 2-3-2H4zm8 2v13',
    'École & orientation':'m3 9 9-5 9 5-9 5zm4 2v5c3 3 7 3 10 0v-5m4-2v7',
    'Identités visuelles & campagnes':'M5 16l10-10 3 3L8 19H5zm8-8 3 3M4 4h4M6 2v4m10 14h5',
    'Créations sportives':'M8 4h8v9a4 4 0 0 1-8 0zm0 2H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 4v4m-4 0h8',
  };
  if (!paths[name]) return collectionStackIcon();
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

function roomCategoryControls(kind, groups) {
  const buttons = groups.map((group, index) => `
    <button type="button" data-collection-tab="${index}" aria-pressed="${index === 0}">
      ${kind === 'museum' ? `<span class="museum-collection-icon">${museumCollectionIcon(group.name)}</span>` : ''}<span class="room-group-name">${browseSafe(group.name)}</span>
    </button>`).join('');
  if (kind === 'film') return `<nav class="room-groups" aria-label="Sélection vidéo">${buttons}</nav>`;
  if (kind === 'museum') return `<div class="museum-rail-wrap">
    <nav id="museum-collections" class="room-groups museum-collections" aria-labelledby="museum-collection-title">${buttons}</nav>
    <button class="museum-collection-next" type="button" aria-controls="museum-collections" aria-label="Voir les collections suivantes" hidden>${mediaIcon('right')}</button>
  </div>`;
  const phoneButtons = groups.map((group, index) => `
    <button type="button" data-collection-tab="${index}" aria-pressed="${index === 0}">
      ${index === 0 ? museumCollectionIcon('Tous') : ''}<span>${browseSafe(group.name)}</span>
    </button>`).join('');
  return `<div class="room-filter">
    <button type="button" class="room-filter-toggle" aria-expanded="false" aria-controls="room-groups">
      <span>Collections</span><strong>Tous</strong>${mediaIcon('right')}
    </button>
    <nav id="room-groups" class="room-groups room-filter-menu" aria-label="Collections" hidden>${buttons}</nav>
  </div><div class="print-rail-wrap"><button class="print-rail-step" type="button" data-rail-step="-1" aria-label="Collections précédentes">${mediaIcon('left')}</button>
    <nav class="phone-collection-rail print-collection-rail" aria-label="Collections">${phoneButtons}</nav>
    <button class="print-rail-step" type="button" data-rail-step="1" aria-label="Collections suivantes">${mediaIcon('right')}</button></div>`;
}

function roomArtwork(project, source = project.thumb || projectImage(project), loading = 'eager', priority = 'auto', deferPrint = false) {
  return `<div class="room-art art"><img ${deferPrint ? 'data-print-src' : 'src'}="${browseSafe(source)}" alt="" loading="${loading}" fetchpriority="${priority}" decoding="async" draggable="false"></div>`;
}

function printAspect(project) {
  const page = project.gallery?.[0] || project;
  return page.width > 0 && page.height > 0 ? page.width / page.height : 1;
}

function filmTitleLanguage(title) {
  return /\p{Script=Arabic}/u.test(title) ? 'ar' : 'fr';
}

function cassetteShell(project, priorityCover = true) {
  const poster = project.thumb || projectImage(project);
  const language = filmTitleLanguage(project.title);
  const label = [...project.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5;
  const spine = `<img class="tape-brand" src="assets/eg-spine.webp" alt="" draggable="false"><span class="tape-spine-paper"><bdi lang="${language}">${browseSafe(project.title)}</bdi></span><i></i>`;
  return `<div class="tape-shell${project.portraitFilm ? ' tape-shell-portrait' : ''}" data-label-stock="${label}">
    <div class="tape-face">
      ${matchMedia("(max-width:680px)").matches ? `<img class="tape-cover-bleed" src="${browseSafe(poster)}" alt="" loading="lazy" fetchpriority="low" decoding="async" draggable="false">` : ""}
      ${roomArtwork(project, poster, priorityCover ? 'eager' : 'lazy', priorityCover ? 'high' : 'low')}
      <span class="tape-sheen" aria-hidden="true"></span>
      ${project.seasons ? `<span class="tape-playlist-badge" aria-hidden="true">${playlistMark()}</span>` : ''}
    </div>
    <div class="tape-spine" aria-hidden="true">${spine}</div>
    <div class="tape-spine tape-spine-left" aria-hidden="true">${spine}</div>
    <span class="tape-label" lang="${language}" dir="auto" aria-hidden="true">${browseSafe(project.title)}</span>
    <div class="tape-cap" aria-hidden="true"></div>
  </div>`;
}


// Decorative sleeves stay outside the project registry, search and keyboard navigation.
function upcomingCassette() {
  const title = 'Bientôt disponible';
  const shell = cassetteShell({ id:'upcoming', title, image:'assets/eg-spine.webp' }, false);
  return `<div class="film-sleeve film-upcoming" inert aria-hidden="true" style="--tape-angle:-34deg">
    <div class="sleeve-heading"><div class="sleeve-ticket"><strong>${title}</strong></div></div>
    <div class="tape-slot">${shell}</div>
  </div>`;
}

// Only use small secondary covers, keeping the primary artwork first in the DOM.
function designStack(project) {
  const samples = project.gallery.filter(view => !view.hidden && view.image !== project.image && view.thumb).slice(0,2);
  return [0,1].map(i => {
    const image = samples[i]?.thumb;
    return `<span aria-hidden="true" class="stack-sheet">${image ? `<img src="${browseSafe(image)}" alt="" loading="lazy" decoding="async" fetchpriority="low" draggable="false">` : ''}</span>`;
  }).join('');
}
const wideDesignAspect = 1.35;

function designAspect(project) {
  const [width, height] = galleryImageDimensions[project.image] || [project.width || 1, project.height || 1];
  return width / height;
}

function roomCard(kind, project, slot, isActive, priorityCover) {
  const title = browseSafe(project.title);
  let presentation;
  let appearance = '';
  let extra = '';
  let wideDesign = false;
  let openLabel = project.hideCaption ? 'le visuel' : project.seasons ? 'la playlist ' + title : title;
  if (kind === 'museum') {
    const aspect = designAspect(project);
    wideDesign = aspect >= wideDesignAspect;
    const cover = project.gallery?.find(view => view.image === project.image);
    presentation = roomArtwork(project, project.thumb || cover?.thumb || projectImage(project));
    if (project.folder) {
      presentation += designStack(project) + `<span class="museum-folder-tag" aria-hidden="true">${collectionStackIcon()}</span>`;
      openLabel = `la collection ${title}`;
    }
    appearance = `--slot:${slot};--depth:${Math.abs(slot)};--aspect:${aspect};z-index:${10 - Math.abs(slot)}`;
    extra = project.folder ? 'museum-piece museum-folder-cover' : 'museum-piece';
  } else if (kind === 'film') {
    extra = project.seasons ? 'film-sleeve sleeve-playlist' : 'film-sleeve';
    if (project.title.length >= 20) extra += ' sleeve-long-title';
    // Keep the full title in the player, search results and accessible name.
    const ticketTitle = project.id === 'photographe-peintures'
      ? title.replace(/ \(.+\)$/, '<span class="ticket-subtitle">$&</span>')
      : title;
    presentation = `<div class="sleeve-heading">
        <div class="sleeve-ticket" dir="${filmTitleLanguage(project.title) === 'ar' ? 'rtl' : 'ltr'}">
          <strong lang="${filmTitleLanguage(project.title)}" dir="auto">${ticketTitle}</strong>
          <span class="sleeve-ticket-stub" aria-hidden="true">${project.seasons ? playlistMark() : mediaIcon('play')}</span>
        </div>
      </div><div class="tape-slot">${cassetteShell(project, priorityCover)}</div>`;
  } else {
    extra = 'print-file';
    const aspect = printAspect(project);
    const cover = galleryImageDimensions[project.image];
    const coverAspect = cover ? cover[0] / cover[1] : aspect;
    appearance = `--tab-level:${slot};--print-aspect:${aspect};--proof-cover-aspect:${coverAspect}`;
    presentation = `<div class="file-cover">${roomArtwork(project, project.thumb || project.image, priorityCover ? 'eager' : 'lazy', 'auto', !priorityCover && 'IntersectionObserver' in window)}</div>
      <span class="file-tab">${browseSafe(project.group || 'Création')}</span>
      <span class="file-name" dir="auto">${title}</span>`;
  }
  const href = browseSafe(projectHref(project));
  return `<a class="work-link room-work ${extra}" href="${href}" data-work-key="${href}" data-slot="${slot}"
    data-active="${isActive}"${wideDesign ? ' data-wide-design' : ''} style="${appearance}" aria-label="Ouvrir ${openLabel}">${presentation}</a>`;
}

function mountBrowseBoard(category, items, initialDesignId) {
  const kind = category.id === 'videos' ? 'film' : category.id === 'imprimes' ? 'print' : 'museum';
  const groups = roomCollections(kind, items);
  // Open the R2 connection without downloading the film while browsing.
  if (kind === 'film' && !navigator.connection?.saveData && !document.querySelector('link[data-aaber-origin]')) {
    const film = items.find(item => item.id === 'al-aaber-video');
    if (film?.clip) {
      const hint = document.createElement('link');
      hint.rel = 'preconnect';
      hint.href = new URL(film.clip, location.href).origin;
      hint.dataset.aaberOrigin = '';
      document.head.append(hint);
    }
  }
  const smallScreen = matchMedia('(max-width: 680px)');
  const landscapeGrid = matchMedia('(orientation:landscape) and (max-height:540px) and (max-width:680px) and (any-pointer:coarse)');
  const tabletFilm = matchMedia('(min-width: 681px) and (max-width: 1080px)');
  const mobileGrid = () => smallScreen.matches && kind !== 'museum';
  const pageSize = () => {
    if (smallScreen.matches) return 3;
    if (kind === 'film') return tabletFilm.matches ? 6 : 8;
    return 5;
  };
  const registry = new Map(groups.flatMap(group => group.items.map(project => [projectHref(project), project])));
  const isGallery = kind === 'museum';
  let groupIndex = 0;
  let cursor = isGallery && initialDesignId
    ? Math.max(0, groups[0].items.findIndex(project => project.id === initialDesignId)) : 0;
  let query = '';
  let records = [];
  let touchStart = null;
  let suppressTouchClick = false;
  let pageMotion;
  let railFadeTimer;
  let filmRailCursor = 0;
  const filmSlideTime = 520;
  let outgoingPage;
  const introducedCovers = new Set();
  const coverSheens = new WeakMap();
  const galleryMotions = new WeakMap();
  const galleryCards = new Map();
  const galleryExits = new Map();
  let galleryWarmTimer;
  let galleryStepFrame = 0;
  let galleryStepTimer;
  let galleryStepDirection = 0;
  const decodedCovers = new WeakSet();
  let railSignature;
  let hoveredFilm;
  let focusedFilm;
  const stripFrames = offset => groups[0].items.slice(offset, offset + 5)
    .map(work => `<img src="${browseSafe(work.thumb || projectImage(work))}" alt="" loading="lazy" decoding="async">`).join('');
  const searchField = '<label class="room-search"><span>Rechercher</span><input type="search" aria-label="Rechercher une création" placeholder="Rechercher…"></label>';
  const collectionControls = roomCategoryControls(kind, groups);
  const heading = sceneHeading(category, 'room-heading');
  content.innerHTML = `<section class="work-room ${kind}-room" data-collection-view data-browse="${category.id}">
    ${kind === 'film' ? `<div class="cinema-backdrop" aria-hidden="true">
      <div class="cinema-pointer-light"></div>
      <div class="cinema-strip cinema-strip-upper">${stripFrames(1)}</div>
      <div class="cinema-strip cinema-strip-lower">${stripFrames(8)}</div>
    </div>` : ''}
    ${isGallery ? `<div class="museum-backdrop" aria-hidden="true"></div>
    <div class="museum-grid" aria-hidden="true"></div>
    <div class="museum-masthead">${heading}${searchField}</div>
    <aside class="museum-sidebar" aria-labelledby="museum-collection-title">
      <h2 id="museum-collection-title">Collections</h2>
      ${collectionControls}
    </aside>` : `${heading}<div class="room-nav">${collectionControls}${searchField}</div>`}
    ${kind === 'film' ? '<div class="film-bay"><div class="film-rack"><div class="film-shelf" aria-hidden="true"><span class="film-shelf-light"></span></div>' : ''}
    ${kind === 'print' ? '<div class="press-backdrop" aria-hidden="true"></div><div class="press-window">' : ''}
    <section class="room-stage" tabindex="0" aria-label="Parcourir les créations">
      ${kind === 'print' ? '<div class="press-ruler" aria-hidden="true"></div>' : ''}
      ${isGallery ? '<div class="museum-podium" aria-hidden="true"></div>' : ''}
      <div class="room-track ${kind === 'film' ? 'film-sleeves' : kind === 'print' ? 'print-files' : 'museum-pieces'}"></div>
      <p class="room-empty" hidden>Aucun résultat.</p>
    </section>
    ${kind === 'print' ? '</div>' : ''}
    <footer class="room-controls">
      ${kind === 'film' ? '<div class="film-hover-caption" aria-hidden="true"><strong dir="auto"></strong><small>Cliquez pour entrer</small></div>' : ''}
      ${isGallery ? '<div class="room-caption" aria-live="polite"><strong dir="auto"></strong></div>' : ''}
      <div class="room-stepper">
        <button type="button" data-collection-step="-1" aria-label="${isGallery ? 'Création précédente' : 'Page précédente'}">${mediaIcon('left')}</button>
        <button type="button" data-collection-step="1" aria-label="${isGallery ? 'Création suivante' : 'Page suivante'}">${mediaIcon('right')}</button>
      </div>
    </footer>
    ${kind === 'film' ? '</div></div>' : ''}
    ${isGallery ? '<p class="museum-archive-note">D’autres créations issues des archives seront ajoutées prochainement.</p>' : ''}
  </section>`;
  const root = content.querySelector('.work-room');
  const track = root.querySelector('.room-track');
  const printObserver = kind === 'print' && 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, observer) => {
        for (const {target, isIntersecting} of entries) {
          if (!isIntersecting || !target.isConnected || !target.dataset.printSrc) continue;
          observer.unobserve(target);
          target.src = target.dataset.printSrc;
          target.removeAttribute('data-print-src');
        }
      }, {rootMargin:'400px 0px', scrollMargin:'350px 0px'})
    : null;
  const stage = root.querySelector('.room-stage');
  const pressWindow = root.querySelector('.press-window');
  const caption = root.querySelector('.room-caption');
  const filmCaption = root.querySelector('.film-hover-caption');
  const search = root.querySelector('input');
  const releaseSearch = mountCompactSearch(root, search.closest(".room-search"));
  const tabs = [...root.querySelectorAll('[data-collection-tab]')];
  const steps = [...root.querySelectorAll('[data-collection-step]')];
  const filter = root.querySelector('.room-filter');
  const filterToggle = filter?.querySelector('.room-filter-toggle');
  const filterMenu = filter?.querySelector('.room-filter-menu');

  let galleryGrid = false;
  let syncPhoneGallery, galleryMenu;
  if (isGallery) {
    const toolbar = document.createElement('div');
    toolbar.className = 'design-toolbar';
    toolbar.innerHTML = `<div class="collection-picker-control"><span></span>${mediaIcon('right')}<select aria-label="Collections"></select></div>
      <button type="button" aria-label="Grille"><svg viewBox="0 0 24 24"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg></button>
      <button type="button" aria-label="Carrousel"><svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="1"/></svg></button>`;
    root.querySelector('.museum-sidebar').append(toolbar);
    const select = toolbar.querySelector('select');
    groups.forEach((group,i) => select.add(new Option(i ? group.name : 'Toutes les collections',i)));
    select.onchange = () => tabs[select.selectedIndex].click();
    const modes = toolbar.querySelectorAll(':scope > button');
    galleryMenu = installCollectionMenu(root,select);
    const tiles = document.createElement('div');
    tiles.className = 'design-tiles';
    stage.after(tiles);
    const meter = document.createElement('span');
    meter.className='design-meter';
    meter.setAttribute('aria-hidden','true');
    meter.innerHTML='<i></i>'.repeat(4);
    steps[0].after(meter);
    modes.forEach((button,i) => button.onclick = () => {
      if (galleryGrid === !i) return;
      galleryGrid = !i;
      render();
      if (galleryGrid && cursor) {
        const target = tiles.querySelector('[data-index="'+cursor+'"]');
        if (target) tiles.scrollTop = target.offsetTop;
      }
    });
    tiles.onclick = event => {
      const tile = event.target.closest('[data-index]');
      if (!tile || !plainActivation(event)) return;
      event.preventDefault();
      event.stopPropagation();
      cursor = Number(tile.dataset.index);
      openInlinePreview(tile,records[cursor]);
    };
    syncPhoneGallery = () => {
      if (!smallScreen.matches) galleryGrid = false;
      root.toggleAttribute('data-tiles',galleryGrid);
      select.selectedIndex = groupIndex;
      toolbar.querySelector('span').textContent = select.options[groupIndex].text;
      galleryMenu.sync();
      modes.forEach((button,i) => button.setAttribute('aria-pressed',String(galleryGrid === !i)));
      [...meter.children].forEach((mark,i) => mark.classList.toggle('current',i === cursor % 4));
      if (!galleryGrid) { tiles.replaceChildren(); return; }
      const columns = [document.createElement('div'),document.createElement('div')];
      const heights = [0,0];
      records.forEach((project,i) => {
        const column = heights[0] <= heights[1] ? 0 : 1;
        const ratio = designAspect(project);
        heights[column] += 1/ratio;
        const link = document.createElement('a');
        link.href = projectHref(project);
        link.dataset.index = i;
        link.setAttribute('aria-label',project.title);
        link.style.aspectRatio = String(ratio);
        const photo = new Image();
        photo.loading = 'lazy';
        photo.decoding = 'async';
        photo.alt = project.title;
        photo.src = project.thumb || project.gallery?.find(v=>v.image===project.image)?.thumb || projectImage(project);
        link.append(photo);
        if (project.folder) {
          link.classList.add('stack-tile');
          link.insertAdjacentHTML('beforeend',designStack(project)+collectionStackIcon());
        }
        columns[column].append(link);
      });
      tiles.replaceChildren(...columns);
      tiles.scrollTop = 0;
    };
  }

  let railObserver;
  if (isGallery) {
    const rail = root.querySelector('.museum-collections');
    const button = root.querySelector('.museum-collection-next');
    function syncMuseumRail() {
      const overflow = rail.scrollWidth - rail.clientWidth;
      const reserve = button.hidden ? 0 : button.offsetWidth + 6;
      button.hidden = !smallScreen.matches || overflow <= reserve + 1;
      const back = !button.hidden && rail.scrollLeft >= overflow - 2;
      button.toggleAttribute('data-back', back);
      button.setAttribute('aria-label', back ? 'Revenir aux premières collections' : 'Voir les collections suivantes');
    }
    button.addEventListener('click', () => {
      const left = button.hasAttribute('data-back') ? 0 : rail.scrollLeft + rail.clientWidth * .82;
      rail.scrollTo({left, behavior:reducedMotion.matches ? 'auto' : 'smooth'});
    });
    rail.addEventListener('scroll', syncMuseumRail, {passive:true});
    railObserver = new ResizeObserver(syncMuseumRail);
    railObserver.observe(rail.parentElement);
    document.fonts?.ready.then(() => { if (root.isConnected) syncMuseumRail(); });
  }
  if (kind === 'print') {
    const rail = root.querySelector('.print-collection-rail');
    const wrap = rail.parentElement;
    const buttons = [...wrap.querySelectorAll('[data-rail-step]')];
    function syncRail() {
      const total = Array.from(rail.children).reduce((width, item) => width + item.getBoundingClientRect().width, 0);
      wrap.toggleAttribute('data-overflow', total > wrap.clientWidth + 1);
      buttons[0].disabled = rail.scrollLeft <= 1;
      buttons[1].disabled = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 1;
    }
    for (const button of buttons) button.addEventListener('click', () => {
      rail.scrollBy({left:Number(button.dataset.railStep) * rail.clientWidth * .8,
        behavior:reducedMotion.matches ? 'auto' : 'smooth'});
    });
    rail.addEventListener('scroll', syncRail, {passive:true});
    railObserver = new ResizeObserver(syncRail);
    railObserver.observe(wrap);
    railObserver.observe(rail);
    document.fonts?.ready.then(() => { if (root.isConnected) syncRail(); });
  }
  const pageCount = () => Math.max(1, Math.ceil(records.length / pageSize()));
  function setFilter(open) {
    if (!filterMenu) return;
    filterMenu.hidden = !open;
    filterToggle.setAttribute('aria-expanded', String(open));
  }
  function closeOnOutside(event) {
    if (filterMenu && !filterMenu.hidden && !filter.contains(event.target)) setFilter(false);
  }
  function updateCaption() {
    if (caption) caption.querySelector('strong').textContent = groups[groupIndex].name;
  }
  function updateFilmCaption() {
    const card = [hoveredFilm, focusedFilm].find(node => node?.dataset.onPage === 'true' && track.contains(node));
    const project = card && registry.get(card.dataset.workKey);
    if (project) {
      const title = filmCaption.querySelector('strong');
      title.textContent = project.title;
      title.setAttribute('lang', filmTitleLanguage(project.title));
    }
    filmCaption.toggleAttribute('data-visible', Boolean(project));
  }
  function sweepCover(card, delay = 0) {
    if (stage.hasAttribute('data-rail-moving') || reducedMotion.matches || card.hasAttribute('inert')) return;
    const sheen = card.querySelector('.tape-sheen');
    coverSheens.get(card)?.cancel();
    const motion = sheen.animate([
      { opacity:0, transform:'translate3d(-90%,0,0)' },
      { opacity:.86, offset:.36 },
      { opacity:0, transform:'translate3d(90%,0,0)' }
    ], { duration:820, delay, easing:'ease-in-out' });
    coverSheens.set(card, motion);
  }

  function stopGalleryArtwork() {
    clearTimeout(galleryWarmTimer);
  }

  function galleryCard(project) {
    const key = projectHref(project);
    let card = galleryCards.get(key);
    if (card) {
      galleryCards.delete(key);
    } else {
      const holder = document.createElement('div');
      holder.innerHTML = roomCard('museum', project, 0, false);
      card = holder.firstElementChild;
      card.remove();
      const photo = card.querySelector('img');
      const show = () => card.setAttribute('data-art-ready', '');
      if (photo.complete && photo.naturalWidth) show();
      else photo.addEventListener('load', show, { once:true });
      card.addEventListener('click', event => {
        if (!plainActivation(event)) return;
        event.preventDefault();
        event.stopPropagation();
        if (!suppressTouchClick) openInlinePreview(card, project);
      });
    }
    galleryCards.set(key, card);
    return card;
  }

  function trimGalleryCache() {
    const limit = smallScreen.matches ? 12 : 16;
    for (const [key, card] of galleryCards) {
      if (galleryCards.size <= limit) break;
      if (!card.isConnected) galleryCards.delete(key);
    }
  }

  function warmGalleryNeighbors() {
    if (navigator.connection?.saveData || !records.length) return;
    galleryWarmTimer = setTimeout(() => {
      const radius = smallScreen.matches ? 2 : 3;
      for (const distance of [radius, radius + 1]) {
        for (const offset of [-distance, distance]) {
          const index = (cursor + offset % records.length + records.length) % records.length;
          const photo = galleryCard(records[index]).querySelector('img');
          if (!photo.complete) photo.decode?.().catch(() => {});
        }
      }
      trimGalleryCache();
    }, 85);
  }

  function clearGalleryExit(card) {
    const motion = galleryExits.get(card);
    if (!motion) return;
    galleryExits.delete(card);
    motion.cancel();
    card.remove();
    card.inert = false;
    card.classList.remove('museum-piece-exit');
    for (const property of ['left','top','bottom','width','height','transform']) card.style.removeProperty(property);
  }

  function render(direction = 0, switchingCollection = false) {
    if (isGallery) {
      cancelAnimationFrame(galleryStepFrame);
      galleryStepFrame = 0;
      clearTimeout(galleryStepTimer);
      stopGalleryArtwork();
    }
    pageMotion?.cancel();
    outgoingPage?.remove();
    outgoingPage = null;
    const grid = mobileGrid();
    if (kind === 'print' && !grid && direction && !reducedMotion.matches && track.firstElementChild) {
      outgoingPage = stage.cloneNode(true);
      outgoingPage.classList.add('press-page-outgoing');
      outgoingPage.setAttribute('inert', '');
      outgoingPage.style.width = `${stage.getBoundingClientRect().width}px`;
      for (const card of outgoingPage.querySelectorAll('[data-work-key]')) card.removeAttribute('data-work-key');
      pressWindow.append(outgoingPage);
      const distance = pressWindow.clientHeight;
      outgoingPage.animate([{transform:'none'},{transform:`translateY(${-direction * distance}px)`}],
        {duration:560,easing:'cubic-bezier(.22,.7,.22,1)',fill:'forwards'});
    }
    const old = new Map();
    const animateGallery = isGallery && direction && !reducedMotion.matches;
    const slideGallery = animateGallery && smallScreen.matches && !switchingCollection;
    const trackBounds = slideGallery ? track.getBoundingClientRect() : null;
    if (isGallery) {
      for (const node of track.querySelectorAll('[data-work-key]')) {
        const style = animateGallery ? getComputedStyle(node) : null;
        old.set(node.dataset.workKey, {
          node, transform: style?.transform, opacity: style?.opacity, slot: Number(node.dataset.slot),
          rectangle: slideGallery ? node.getBoundingClientRect() : null
        });
      }
      for (const {node} of old.values()) galleryMotions.get(node)?.cancel();
      for (const card of galleryExits.keys()) clearGalleryExit(card);
    }
    const group = groups[groupIndex].items;
    records = query ? group.filter(project => {
      const matches = value => String(value || '').toLocaleLowerCase().includes(query);
      return [project.title, project.filename, project.source, project.group].some(matches)
        || (isGallery && project.folder && project.gallery.some(view => [view.title, view.filename, view.source].some(matches)));
    }) : group;
    cursor = Math.max(0, Math.min(cursor, isGallery ? records.length - 1 : pageCount() - 1));
    root.dataset.roomTotal = records.length;
    root.dataset.roomCursor = cursor;
    let visible;
    if (isGallery) {
      const count = Math.min(smallScreen.matches ? 3 : 5, records.length);
      visible = Array.from({ length: count }, (_, offset) => {
        const slot = offset - Math.floor((count - 1) / 2);
        return { slot, project: records[(cursor + slot + records.length) % records.length] };
      });
    } else {
      visible = (grid ? records : records.slice(cursor * pageSize(), (cursor + 1) * pageSize()))
        .map((project, slot) => ({ project, slot }));
    }
    const active = isGallery ? records[cursor] : visible[0]?.project;
    track.dataset.visibleCount = visible.length;
    if (isGallery) {
      stage.toggleAttribute('data-wide-focus', Boolean(active && designAspect(active) >= wideDesignAspect));
    }
    if (kind === 'print') {
      const spreadRatio = visible.reduce((sum, item) => sum + printAspect(item.project), 0);
      stage.style.setProperty('--spread-ratio', spreadRatio || 1);
      stage.style.setProperty('--file-count', visible.length || 1);
    }
    let bindCards = true;
    if (kind === 'film') {
      // Fill only the remaining places on the current row or shelf.
      const columns = grid ? (landscapeGrid.matches ? 4 : 2) : pageSize();
      const vacancies = query ? 0 : (columns - records.length % columns) % columns;
      const signature = JSON.stringify([columns, vacancies, ...records.map(projectHref)]);
      bindCards = signature !== railSignature;
      if (bindCards) {
        track.innerHTML = records.map((project, i) => roomCard(kind, project, i, false, Math.floor(i / pageSize()) === cursor)).join('') +
          (vacancies ? upcomingCassette().repeat(vacancies) : '');
        railSignature = signature;
      }
      root.style.setProperty('--slots', pageSize());
      const previousPage = filmRailCursor;
      const sliding = !grid && !bindCards && previousPage !== cursor && !reducedMotion.matches;
      if (sliding) {
        stage.setAttribute('data-rail-moving', '');
        clearTimeout(railFadeTimer);
        railFadeTimer = setTimeout(() => {
          stage.removeAttribute('data-rail-moving');
          for (const oldCard of track.querySelectorAll('[data-rail-visible]')) oldCard.removeAttribute('data-rail-visible');
        }, filmSlideTime + 45);
      }
      filmRailCursor = cursor;
      track.style.transform = grid ? '' : `translate3d(${-100 * cursor}%,0,0)`;
      for (const card of track.querySelectorAll('[data-work-key]')) {
        const i = Number(card.dataset.slot);
        const page = Math.floor(i / pageSize());
        const distance = Math.abs(page - cursor);
        const onPage = grid || distance === 0;
        card.toggleAttribute('data-rail-visible', sliding && page >= Math.min(previousPage, cursor) && page <= Math.max(previousPage, cursor));
        if (grid ? i < 4 : distance <= 1) {
          const poster = card.querySelector('.tape-face .room-art img');
          poster.setAttribute('fetchpriority', onPage ? 'high' : 'auto');
          poster.setAttribute('loading', 'eager');
          if ((onPage || !conserveResources) && !decodedCovers.has(poster)) {
            decodedCovers.add(poster);
            poster.decode?.().catch(() => {});
          }
        }
        card.toggleAttribute('inert', !onPage);
        if (card.dataset.onPage !== String(onPage)) card.dataset.onPage = String(onPage);
        if (bindCards) {
          card.dataset.tapeAngle = '-34';
          card.style.setProperty('--tape-angle', '-34deg');
        }
        const key = card.dataset.workKey;
        if (!onPage) coverSheens.get(card)?.cancel();
        else if (!grid && !sliding && !introducedCovers.has(key) && !reducedMotion.matches) {
          introducedCovers.add(key);
          sweepCover(card, (direction ? 660 : 180) + (i % pageSize()) * 90);
        }
      }
      if (hoveredFilm?.dataset.onPage !== 'true' || !track.contains(hoveredFilm)) hoveredFilm = null;
      if (focusedFilm?.dataset.onPage !== 'true' || !track.contains(focusedFilm)) focusedFilm = null;
      updateFilmCaption();
    } else if (isGallery) {
      const cards = visible.map(({ project, slot }) => {
        const card = galleryCard(project);
        if (card.dataset.slot !== String(slot)) {
          card.dataset.slot = slot;
          card.style.setProperty('--slot', slot);
          card.style.setProperty('--depth', Math.abs(slot));
        }
        const selected = String(project === active);
        if (card.dataset.active !== selected) card.dataset.active = selected;
        card.style.zIndex = 10 - Math.abs(slot);
        return card;
      });
      const wanted = new Set(cards);
      for (const { node, rectangle, opacity } of old.values()) {
        if (wanted.has(node) || !node.isConnected) continue;
        if (!rectangle) {
          node.remove();
          continue;
        }
        node.inert = true;
        node.dataset.active = 'false';
        node.classList.add('museum-piece-exit');
        Object.assign(node.style, {
          left: `${rectangle.left - trackBounds.left}px`, top: `${rectangle.top - trackBounds.top}px`,
          bottom: 'auto', width: `${rectangle.width}px`, height: `${rectangle.height}px`,
          transform: 'none', zIndex: '1'
        });
        const exit = node.animate([
          { translate: '0px', opacity },
          { translate: `${-direction * trackBounds.width * .4}px`, opacity: 0 }
        ], { duration: 610, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'forwards' });
        galleryExits.set(node, exit);
        exit.finished.then(() => {
          if (galleryExits.get(node) === exit) clearGalleryExit(node);
        }, () => {});
      }
      for (const card of cards) {
        if (!card.isConnected) track.append(card);
      }
      trimGalleryCache();
    } else {
      printObserver?.disconnect();
      track.innerHTML = visible.map(({ project, slot }) => roomCard(kind, project, slot, project === active, !grid || slot < 4)).join('');
      if (printObserver) track.querySelectorAll('[data-print-src]').forEach(img => printObserver.observe(img));
    }
    root.querySelector('.room-empty').hidden = records.length > 0;
    updateCaption();
    syncPhoneGallery?.();
    for (const step of steps) {
      const next = cursor + Number(step.dataset.collectionStep);
      step.disabled = isGallery ? records.length < 2 : next < 0 || next >= pageCount();
    }
    const mountedCards = bindCards ? [...track.querySelectorAll('[data-work-key]:not(.museum-piece-exit)')] : [];
    const galleryPoses = animateGallery ? new Map(mountedCards.map(card => {
      const style = getComputedStyle(card);
      return [card, { transform:style.transform, opacity:style.opacity, rectangle:slideGallery ? card.getBoundingClientRect() : null }];
    })) : null;
    for (const card of mountedCards) {
      const project = registry.get(card.dataset.workKey);
      if (!isGallery) card.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        event.stopPropagation();
        if (suppressTouchClick) return;
        openInlinePreview(card, project);
      });
      if (kind === 'film') {
        const poster = card.querySelector('.tape-face .room-art img');
        const setOrientation = () => {
          card.dataset.posterWide = String(!project.portraitFilm && poster.naturalWidth > poster.naturalHeight);
        };
        if (poster.complete) setOrientation();
        else poster.addEventListener('load', setOrientation, { once:true });
        card.addEventListener('pointerenter', event => {
          if (event.pointerType === 'touch') return;
          hoveredFilm = card;
          updateFilmCaption();
          sweepCover(card);
        });
        card.addEventListener('pointerleave', () => {
          if (hoveredFilm !== card) return;
          hoveredFilm = null;
          updateFilmCaption();
        });
        card.addEventListener('focus', () => {
          focusedFilm = card;
          updateFilmCaption();
        });
        card.addEventListener('blur', () => {
          if (focusedFilm !== card) return;
          focusedFilm = null;
          updateFilmCaption();
        });
      }
      if (galleryPoses) {
        const after = galleryPoses.get(card);
        if (switchingCollection) {
          galleryMotions.set(card, card.animate([
            {translate:`${direction * 2.6}rem .3rem`, opacity:0},
            {translate:'none',opacity:after.opacity}
          ], {duration:590,easing:'cubic-bezier(.2,.68,.24,1)',fill:'backwards'}));
          continue;
        }
        const previous = old.get(card.dataset.workKey);
        if (slideGallery) {
          const target = after.rectangle;
          const source = previous?.rectangle;
          const dx = source ? source.left + source.width / 2 - target.left - target.width / 2 : direction * trackBounds.width * .4;
          const dy = source ? source.top + source.height / 2 - target.top - target.height / 2 : 0;
          const scale = source && target.width && target.height
            ? `${source.width / target.width} ${source.height / target.height}` : '1';
          galleryMotions.set(card, card.animate([
            { translate: `${dx}px ${dy}px`, scale, opacity: previous?.opacity ?? 0 },
            { translate: '0px 0px', scale: '1', opacity: after.opacity }
          ], { duration: 610, easing: 'cubic-bezier(.22,.7,.2,1)' }));
          continue;
        }
        const inFrame = previous && Math.abs(previous.slot - Number(card.dataset.slot)) < 4;
        galleryMotions.set(card, card.animate(inFrame
          ? [{ transform: previous.transform, opacity: previous.opacity }, { transform: after.transform, opacity: after.opacity }]
          : [{ opacity: 0 }, { opacity: after.opacity }], { duration: 560, easing: 'cubic-bezier(.22,.7,.2,1)' }));
      }
    }
    if (isGallery) warmGalleryNeighbors();
    if (outgoingPage) {
      pageMotion = stage.animate([{transform:`translateY(${direction * pressWindow.clientHeight}px)`},{transform:'none'}],
        {duration:560,easing:'cubic-bezier(.22,.7,.22,1)'});
      const outgoing = outgoingPage;
      pageMotion.finished.catch(() => {}).then(() => outgoing.remove());
    }
  }
  function move(delta) {
    if (!records.length || mobileGrid()) return;
    const next = isGallery ? (cursor + delta + records.length) % records.length : cursor + delta;
    if (next < 0 || (!isGallery && next >= pageCount()) || next === cursor) return;
    cursor = next;
    if (isGallery) {
      stopGalleryArtwork();
      galleryStepDirection = delta;
      if (!galleryStepFrame) {
        const commitStep = () => { if (galleryStepFrame) render(galleryStepDirection); };
        galleryStepFrame = requestAnimationFrame(commitStep);
        galleryStepTimer = setTimeout(commitStep, 32);
      }
      return;
    }
    render(delta);
  }

  filterToggle?.addEventListener('click', () => setFilter(filterMenu.hidden));
  document.addEventListener('pointerdown', closeOnOutside);
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && filterMenu && !filterMenu.hidden) {
      setFilter(false);
      filterToggle.focus();
    }
  });
  for (const button of tabs) button.addEventListener('click', () => {
    const nextGroup = Number(button.dataset.collectionTab);
    const direction = Math.sign(nextGroup - groupIndex);
    groupIndex = nextGroup;
    cursor = 0;
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(Number(tab.dataset.collectionTab) === nextGroup));
    if (filterToggle) {
      filterToggle.querySelector('strong').textContent = groups[groupIndex].name;
      setFilter(false);
      if (filterToggle.getClientRects().length) filterToggle.focus({ preventScroll: true });
    }
    render(direction, isGallery);
  });
  search.addEventListener('input', event => {
    query = event.target.value.trim().toLocaleLowerCase();
    cursor = 0;
    render();
  });
  steps.forEach(button => button.addEventListener('click', () => move(Number(button.dataset.collectionStep))));
  function onRoomKey(event) {
    if (mobileGrid() || galleryGrid) return;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
    if (event.target?.isContentEditable || event.target?.closest?.('input,textarea,select,[contenteditable],[role="dialog"]')) return;
    if (document.querySelector('dialog[open]') || (filterMenu && !filterMenu.hidden)) return;
    const focusedOnStage = event.target?.closest?.('.room-stage') === stage;
    if (focusedOnStage && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      const destination = event.key === 'Home' ? 0 : isGallery ? records.length - 1 : pageCount() - 1;
      const direction = Math.sign(destination - cursor);
      cursor = destination;
      stage.focus({ preventScroll: true });
      render(direction);
      return;
    }
    const step = ({
      ArrowLeft: -1, ArrowRight: 1,
      ...(kind === 'print' ? { ArrowUp: -1, ArrowDown: 1 } : {})
    })[event.key];
    if (!step) return;
    event.preventDefault();
    if (focusedOnStage) stage.focus({ preventScroll: true });
    move(step);
  }
  const keyboardScope = kind === 'print' ? stage : document;
  keyboardScope.addEventListener('keydown', onRoomKey);
  const lights = root.querySelector('.cinema-pointer-light');
  let lightFrame = 0;
  if (lights) {
    let point;
    root.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || smallScreen.matches || reducedMotion.matches) return;
      point = { x:event.clientX, y:event.clientY };
      if (lightFrame) return;
      lightFrame = requestAnimationFrame(() => {
        lightFrame = 0;
        const rect = root.getBoundingClientRect();
        lights.style.setProperty('--glow-x', `${((point.x - rect.left) / rect.width - .5) * 24}%`);
        lights.style.setProperty('--glow-y', `${((point.y - rect.top) / rect.height - .5) * 18}%`);
      });
    });
    root.addEventListener('pointerleave', () => {
      cancelAnimationFrame(lightFrame);
      lightFrame = 0;
      lights.style.removeProperty('--glow-x');
      lights.style.removeProperty('--glow-y');
    });
  }
  const gesturePosition = event => kind === 'print' ? event.clientY : event.clientX;
  stage.addEventListener('pointerdown', event => {
    suppressTouchClick = false;
    if (event.pointerType === 'touch' && !mobileGrid()) touchStart = gesturePosition(event);
  });
  stage.addEventListener('pointerup', event => {
    if (touchStart !== null && Math.abs(gesturePosition(event) - touchStart) > 45) {
      suppressTouchClick = true;
      move(gesturePosition(event) < touchStart ? 1 : -1);
    }
    touchStart = null;
  });
  stage.addEventListener('pointercancel', () => { touchStart = null; });
  const resize = () => {
    if (kind === 'film') {
      const firstCard = track.querySelector('[data-on-page="true"]');
      if (firstCard) cursor = Math.floor(Number(firstCard.dataset.slot) / pageSize());
    }
    render();
  };
  smallScreen.addEventListener('change', resize);
  if (kind === 'film') tabletFilm.addEventListener('change', resize);
  if (kind === 'film') landscapeGrid.addEventListener('change', resize);
  render();
  disposeView = () => {
    printObserver?.disconnect();
    railObserver?.disconnect();
    releaseSearch();
    galleryMenu?.dispose();
    clearTimeout(railFadeTimer);
    cancelAnimationFrame(galleryStepFrame);
    clearTimeout(galleryStepTimer);
    stopGalleryArtwork();
    cancelAnimationFrame(lightFrame);
    for (const card of galleryExits.keys()) clearGalleryExit(card);
    galleryCards.clear();
    pageMotion?.cancel();
    if (isGallery) {
      for (const card of track.children) galleryMotions.get(card)?.cancel();
    } else root.getAnimations?.({ subtree: true }).forEach(animation => animation.cancel());
    document.removeEventListener('pointerdown', closeOnOutside);
    keyboardScope.removeEventListener('keydown', onRoomKey);
    smallScreen.removeEventListener('change', resize);
    if (kind === 'film') tabletFilm.removeEventListener('change', resize);
    if (kind === 'film') landscapeGrid.removeEventListener('change', resize);
  };
}
