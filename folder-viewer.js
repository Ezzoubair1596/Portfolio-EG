function folderSymbol(){return '<svg viewBox="0 0 64 50" fill="none" aria-hidden="true"><path d="M3 12V6a3 3 0 0 1 3-3h18l7 8h27a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="currentColor" opacity=".35"/><path d="M3 15h58v29a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="currentColor"/><path d="M12 26h24M12 33h16" stroke="var(--folder-ink,#24322c)" stroke-width="2"/></svg>';}
function renderFolderPreview(project){
 if (project.category !== 'imprimes' && (project.id === 'folder-carrousels' || project.carousel)) {
  renderDesignCarousel(project.gallery);
  return;
 }
 const print = project.category === 'imprimes';
 const gallery = (project.gallery || []).filter(view => !view.hidden);
 const views = print && !gallery.length ? [project] : gallery;
 const safe = browseSafe;
 preview.dataset.mediaType = 'folder';
 previewZoom.hidden = true;
 const indexMarkup = views.length > 1 || !print
  ? '<aside class="folder-index" aria-label="Choisir un visuel">'+views.map((v,i)=>'<button type="button" data-folder-page="'+i+'" aria-label="Visuel '+(i+1)+'" aria-pressed="false"><img src="'+safe(v.thumb || (print && i===0 && project.thumb) || v.image)+'" alt="" loading="lazy" fetchpriority="low"></button>').join('')+'</aside>'
  : '';
 previewBody.innerHTML='<section class="open-work-folder'+(print?' print-proof':'')+'"><div class="folder-tab">'+safe(project.title)+'</div><div class="folder-layout"><div class="folder-stage preview-media"></div>'+indexMarkup+'</div></section>';
 const host=previewBody.querySelector('.folder-stage');
 const folder=previewBody.querySelector('.open-work-folder');
 const sizing = print ? preview.querySelector('.preview-shell') : folder;
 function select(index){
  const v=views[index];
  const dimensions = v.width && v.height ? [v.width, v.height] : galleryImageDimensions[v.image];
  sizing.style.setProperty('--proof-aspect', dimensions ? dimensions[0] / dimensions[1] : 1.4);
  host.querySelector('video')?.pause();
  host.innerHTML=v.clip?filmPlayerMarkup(v.clip,v.image,'Vidéo du dossier'):'<figure class="folder-image preview-image" tabindex="0" aria-label="Agrandir le visuel"><img fetchpriority="high" decoding="async" src="'+safe(projectImage(v))+'" alt="Visuel '+(index+1)+'" draggable="false"></figure>';
  if(v.clip)mountFilmPlayer(host);
  else {
   wireImageZoom(host.querySelector('figure'));
   if (print) {
    const image = host.querySelector('img');
    const cover = index === 0 && previewState.link?.querySelector('.room-art img')?.currentSrc;
    const thumb = v.thumb || cover || (index === 0 && project.thumb);
    if (thumb && thumb !== v.image && !image.naturalWidth) {
     // Keep the already decoded thumbnail behind the full resolution proof.
     const frame = image.parentElement;
     frame.style.background = 'center / contain no-repeat url(' + JSON.stringify(thumb) + ')';
     const clear = () => frame.style.removeProperty('background');
     image.addEventListener('load', clear, {once:true});
     image.addEventListener('error', () => image.style.opacity = '0', {once:true});
    }
   }
   if (print && !dimensions) {
    const image = host.querySelector('img');
    const fit = () => {
     if (host.contains(image) && image.naturalWidth && image.naturalHeight)
      sizing.style.setProperty('--proof-aspect', image.naturalWidth / image.naturalHeight);
    };
    if (image.complete) fit(); else image.addEventListener('load', fit, {once:true});
   }
  }
  if(!reducedMotion.matches)host.animate?.([{opacity:.25,transform:'translateX(18px)'},{opacity:1,transform:'translateX(0)'}],{duration:280,easing:'ease-out'});
  previewState.zoom={scale:1,x:0,y:0};
  previewBody.querySelectorAll('[data-folder-page]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.folderPage)===index)));
 }
 previewBody.querySelectorAll('[data-folder-page]').forEach(b=>b.addEventListener('click',()=>select(Number(b.dataset.folderPage))));
 if(views.length)select(0);
}

function renderDesignCarousel(views, { video = false, social = false } = {}) {
  preview.dataset.mediaType = video ? 'video-carousel' : social ? 'photo-carousel' : 'design-carousel';
  previewZoom.hidden = true;
  const itemName = video ? 'Vidéo' : 'Visuel';
  const collectionName = video ? 'vidéos' : 'visuels';
  const poster = (view, index) => `<img src="${browseSafe(view.carouselImage || view.image)}" alt="" decoding="async" loading="${index < 2 || (social && index === views.length - 1) ? 'eager' : 'lazy'}" draggable="false">`;
  previewBody.innerHTML = `<section class="design-carousel" aria-label="Carrousel de ${collectionName}">
    <div class="design-carousel-rail" tabindex="0" aria-label="Parcourir les ${collectionName}">
      ${views.map((view, index) => `<figure class="design-carousel-art" data-slide="${index}" aria-hidden="true">
        ${poster(view, index)}
      </figure>`).join('')}
      <button class="design-carousel-arrow" type="button" data-carousel-step="-1" aria-label="${video ? 'Vidéo précédente' : 'Visuel précédent'}">${mediaIcon('left')}</button>
      <button class="design-carousel-arrow" type="button" data-carousel-step="1" aria-label="${video ? 'Vidéo suivante' : 'Visuel suivant'}">${mediaIcon('right')}</button>
    </div>
    <footer class="design-carousel-footer">
      <div class="design-carousel-dots" role="group" aria-label="${video ? 'Choisir une vidéo' : 'Choisir un visuel'}">
        ${views.map((_, index) => `<button type="button" data-folder-page="${index}" aria-label="${itemName} ${index + 1} sur ${views.length}" aria-pressed="false"></button>`).join('')}
      </div>
    </footer>
  </section>`;
  const rail = previewBody.querySelector('.design-carousel-rail');
  if (!social && views[0].width === views[0].height && views[0].width) rail.classList.add('square-designs');
  const slides = [...rail.querySelectorAll('[data-slide]')];
  const arrows = [...rail.querySelectorAll('[data-carousel-step]')];
  const dots = [...previewBody.querySelectorAll('[data-folder-page]')];
  let active = -1;
  let pointer;

  function select(index) {
    if (social) index = (index + views.length) % views.length;
    if (index === active || index < 0 || index >= views.length) return;
    if (video && active !== -1) {
      if (slides[active].contains(document.activeElement)) rail.focus({ preventScroll: true });
      stopPreviewPlayback(true);
      slides[active].innerHTML = poster(views[active], 0);
    }
    active = index;
    slides.forEach((slide, position) => {
      const relative = position - active;
      const distance = social && Math.abs(relative) === views.length - 1 ? -Math.sign(relative) : relative;
      slide.dataset.position = distance === 0 ? 'active' : Math.abs(distance) === 1 ? 'adjacent' : 'offstage';
      slide.style.setProperty('--slide-distance', Math.max(-2, Math.min(2, distance)));
      slide.className = distance === 0 ? 'design-carousel-art preview-media' : 'design-carousel-art';
      slide.setAttribute('aria-hidden', String(distance !== 0));
      slide.querySelector('img').alt = !video && distance === 0 ? `${itemName} ${position + 1} sur ${views.length}` : '';
    });
    if (video) {
      const view = views[index];
      const slide = slides[index];
      slide.innerHTML = filmPlayerMarkup(browseSafe(view.clip), browseSafe(view.carouselImage || view.image), browseSafe(view.title), true);
      mountFilmPlayer(slide);
      slide.querySelector('video').loop = true;
      if (preview.open) playPreviewFilm();
    }
    if (social) preview.dataset.projectId = views[index].id;
    dots.forEach((dot, position) => dot.setAttribute('aria-pressed', String(position === active)));
    arrows[0].disabled = !social && active === 0;
    arrows[1].disabled = !social && active === views.length - 1;
  }
  dots.forEach((dot, index) => dot.addEventListener('click', () => select(index)));
  arrows.forEach(button => button.addEventListener('click', () => select(active + Number(button.dataset.carouselStep))));
  function onSlideKey(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest('.film-player')) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    select(active + (event.key === 'ArrowRight' ? 1 : -1));
  }
  // The dialog initially focuses Retour. Allow keyboard navigation from there too.
  const keyTarget = social ? previewBody.querySelector('.design-carousel') : preview;
  keyTarget.addEventListener('keydown', onSlideKey);
  if (!social) preview.addEventListener('close', () => keyTarget.removeEventListener('keydown', onSlideKey), {once:true});
  rail.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('button, input') || (video && event.pointerType !== 'touch' && event.target.closest('.film-player'))) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    if (!video || !event.target.closest('.film-player')) rail.setPointerCapture(event.pointerId);
  });
  rail.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    const x = event.clientX - pointer.x;
    const y = event.clientY - pointer.y;
    pointer = null;
    if (Math.abs(x) > Math.max(35, Math.abs(y))) select(active - Math.sign(x));
  });
  rail.addEventListener('pointercancel', () => { pointer = null; });
  select(0);
}
