// Classic scripts provide same-origin image bytes to WebGL when index.html is opened from disk.
const packedMaterialImages = new Set([
 "assets/r2-dec14/tableaux-84-62/page-001.webp",
 "assets/r2-dec14/tableaux-84-62/page-002.webp",
 "assets/r2-dec14/tableaux-84-62/page-003.webp",
 "assets/r2-dec14/tableaux-84-62/page-004.webp",
 "assets/materials/vest-blue-back.webp",
 "assets/materials/vest-blue-front.webp",
 "assets/materials/vest-yellow-back.webp",
 "assets/materials/vest-yellow-front.webp",
 "assets/packaging/black-01/view-01.webp",
 "assets/packaging/byddia/view-01.webp",
 "assets/packaging/carte-mandoub/view-01.webp",
 "assets/packaging/contoire/view-01.webp",
 "assets/packaging/contoire/view-02.webp",
 "assets/packaging/contoire/view-03.webp",
 "assets/packaging/contoire/view-04.webp",
 "assets/packaging/contoire/view-05.webp",
 "assets/packaging/contoire/view-06.webp",
 "assets/packaging/contoire/view-07.webp",
 "assets/packaging/contoire/view-08.webp",
 "assets/packaging/contoire/view-09.webp",
 "assets/packaging/contoire/view-10.webp",
 "assets/packaging/contoire/view-11.webp",
 "assets/packaging/contoire/view-12.webp",
 "assets/packaging/contoire/view-13.webp",
 "assets/packaging/contoire/view-14.webp",
 "assets/packaging/design-27x10/view-01.webp",
 "assets/packaging/design-49x14/view-01.webp",
 "assets/packaging/manexis-soap/body-wrap.webp",
 "assets/packaging/maquette/view-01.webp",
 "assets/packaging/maquette/view-02.webp",
 "assets/packaging/maquette/view-03.webp",
 "assets/packaging/note-book/view-02.webp",
 "assets/packaging/note-book/view-03.webp",
 "assets/packaging/tikbotel/view-01.webp",
 "assets/packaging/white-01/view-01.webp"
]);
const materialImages = new Map();
const materialImageRequests = new Map();

function registerMaterialImage(source, data) {
 materialImages.set(source, data);
}

function resolveMaterialImage(source) {
 if (!packedMaterialImages.has(source)) return Promise.resolve(source);
 if (materialImages.has(source)) return Promise.resolve(materialImages.get(source));
 if (materialImageRequests.has(source)) return materialImageRequests.get(source);

 const request = new Promise((resolve, reject) => {
  const script = document.createElement('script');
  const updated = /\/contoire\/view-(01|04|07|10)\.webp$/.test(source);
  script.src = source + '.js' + (updated ? '?v=132' : '');
  script.onload = () => {
   script.remove();
   const data = materialImages.get(source);
   if (data) resolve(data);
   else reject(Error('Image indisponible.'));
  };
  script.onerror = () => {
   script.remove();
   reject(Error('Image indisponible.'));
  };
  document.head.append(script);
 }).finally(() => materialImageRequests.delete(source));

 materialImageRequests.set(source, request);
 return request;
}

let productViewerModule;
function loadProductViewer() {
 if (!productViewerModule) {
  productViewerModule = new Promise((resolve, reject) => {
   const script = document.createElement('script');
   script.src = 'product-viewer.js?v=132';
   script.onload = () => resolve(window.PortfolioProductViewer);
   script.onerror = () => {
    script.remove();
    reject(Error('Visualiseur 3D indisponible.'));
   };
   document.head.append(script);
  }).catch(error => {
   productViewerModule = undefined;
   throw error;
  });
 }
 return productViewerModule;
}

function materialSymbol(name) {
 const paths={label:'M6 3h9l4 5-2 13H6L4 8z M8 8h7 M8 12h7 M8 16h5',bottle:'M10 2h4v4l3 4v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10l3-4z M7 12h10 M7 17h10',vest:'m9 3 3 7 3-7 5 2-3 7v9H7v-9L4 5z M12 10v11 M7 15h10',shirt:'m8 3 4 2 4-2 5 6-4 3-1-2v11H8V10l-1 2-4-3z',book:'M5 3h12a2 2 0 0 1 2 2v16H7a3 3 0 0 1-3-3V5a2 2 0 0 1 1-2z M7 3v18 M11 8h5 M11 12h5',panel:'M3 5h18v14H3z M6 8h12 M6 11h8 M6 14h10',grid:'M3 3h18v18H3z M3 9h18 M3 15h18 M9 3v18 M15 3v18',reset:'M4 10a8 8 0 1 1 1 8 M4 4v6h6',rotate:'M5 8a8 8 0 0 1 14 0 M19 3v5h-5 M19 16a8 8 0 0 1-14 0 M5 21v-5h5'};
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[name]||paths.panel)+'"/></svg>';
}
function materialLabelImage(variant,id) {
 if(!variant.cutPath)return '<img src="'+variant.image+'" alt="'+variant.title+'" draggable="false" decoding="async">';
 return '<svg class="material-native-label" viewBox="0 0 '+variant.width+' '+variant.height+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+variant.title+'"><defs><clipPath id="'+id+'" clipPathUnits="objectBoundingBox"><path d="'+variant.cutPath+'"/></clipPath></defs><image href="'+variant.image+'" width="'+variant.width+'" height="'+variant.height+'" clip-path="url(#'+id+')"></image></svg>';
}
function mountProductStudio(category,items,saved,loadViewerModule=loadProductViewer) {
 const stillModels=new Set(['maquette','carte-mandoub','contoire','tableaux-84-62']);
 const collections=materialCollections;let current=collections[0],option=0,variant=0,photo=0,mode='object',disposed=false,viewer,viewerPromise,revision=0;const remembered=new Map();
 content.innerHTML=`<section class="scene material-room" data-collection-view aria-labelledby="title">
  <div class="material-backdrop" aria-hidden="true"><div class="material-dieline"><i></i><i></i><i></i><i></i></div></div>
  <header class="material-heading collection-heading">
   ${localNavigation(category, Boolean(saved?.materialProject))}
   ${sceneTitle(category)}
  </header>
  <div class="material-workspace">
   <div class="material-viewer">
    <div class="material-stage" id="material-stage">
     <div class="material-labels"></div>
     <div class="material-model" hidden></div>
     <div class="material-embed" hidden></div>
     <div class="material-photo" hidden>
      <a class="material-photo-zoom" href="#"><span class="art"><img alt="" draggable="false"></span></a>
      <div class="material-photo-nav">
       <button type="button" data-photo-step="-1" aria-label="Image précédente">${mediaIcon('left')}</button>
       <button type="button" data-photo-step="1" aria-label="Image suivante">${mediaIcon('right')}</button>
      </div>
     </div>
     <p class="material-stage-status" role="status" hidden></p>
     <span class="material-watermark" aria-hidden="true">MATIÈRES</span>
    </div>
    <div class="material-stage-bar">
     <p class="material-gesture"></p>
     <div class="material-tools">
      <button type="button" data-object-action="zoom-out" aria-label="Réduire">−</button>
      <button type="button" data-object-action="zoom-in" aria-label="Agrandir">+</button>
      <button type="button" data-object-action="reset" aria-label="Recentrer">${materialSymbol('reset')}</button>
      <button type="button" data-object-action="rotate" aria-label="Rotation continue" aria-pressed="false">${materialSymbol('rotate')}</button>
     </div>
    </div>
   </div>
   <aside class="material-info">
    <p class="material-kind"></p><h2 aria-live="polite"></h2><p class="material-description"></p>
    <div class="material-options" role="group" aria-label="Formats"></div>
    <div class="material-variant-section"><p class="material-section-label"></p><div class="material-variants" role="group" aria-label="Déclinaisons"></div></div>
    <div class="material-orientations" role="group" aria-label="Angle de vue">
     <button type="button" data-object-action="front">Face</button>
     <button type="button" data-object-action="back">Dos</button>
     <button type="button" data-object-action="top">Dessus</button>
    </div>
    <button type="button" class="material-open-book" data-object-action="open" hidden>Ouvrir le carnet</button>
    <button type="button" class="material-mode" aria-pressed="false"><span class="material-mode-label">Voir les images</span></button>
    <p class="material-note"></p>
   </aside>
  </div>
  <nav class="material-rail" aria-label="Collections">
   <button class="material-rail-arrow" type="button" data-material-scroll="-1" aria-controls="material-projects" aria-label="Afficher les projets précédents">${mediaIcon('left')}</button>
   <div class="material-rail-strip" id="material-projects">
    ${collections.map(work => `<button class="material-rail-project" type="button" data-material="${browseSafe(work.id)}" aria-controls="material-stage" aria-pressed="false">
      ${materialSymbol(work.icon)}<span>${browseSafe(work.shortTitle || work.title)}</span>
    </button>`).join('')}
   </div>
   <button class="material-rail-arrow" type="button" data-material-scroll="1" aria-controls="material-projects" aria-label="Afficher les projets suivants">${mediaIcon('right')}</button>
  </nav>
 </section>`;
 const room=content.querySelector('.material-room'),stage=room.querySelector('.material-stage'),labelHost=room.querySelector('.material-labels'),modelHost=room.querySelector('.material-model'),photoHost=room.querySelector('.material-photo'),status=room.querySelector('.material-stage-status'),info=room.querySelector('.material-info'),variants=room.querySelector('.material-variants'),options=room.querySelector('.material-options'),modeButton=room.querySelector('.material-mode'),gesture=room.querySelector('.material-gesture'),note=room.querySelector('.material-note'),tools=room.querySelector('.material-tools'),orientations=room.querySelector('.material-orientations'),bookButton=room.querySelector('.material-open-book');
 const dock = room.querySelector('.material-rail');
 const dockStrip = dock.querySelector('.material-rail-strip');
 const dockProjects = [...dock.querySelectorAll('[data-material]')];
 const [dockPrevious, dockNext] = dock.querySelectorAll('[data-material-scroll]');
 const stageBar = room.querySelector('.material-stage-bar');
 const embedHost = room.querySelector('.material-embed');
 function showReadyStand(event) {
  const frame = embedHost.querySelector('iframe');
  if (!frame || event.source !== frame.contentWindow || event.data !== 'portfolio-stand-ready') return;
  embedHost.setAttribute('data-ready', '');
  frame.removeAttribute('inert');
 }
 window.addEventListener('message', showReadyStand);
 const variantSection = room.querySelector('.material-variant-section');
 const numberedArt = title => /^(?:Tableau|Panneau) \d+$/.test(title);
 const selectedVariant=()=>current.options[option].variants[variant];
 function markVariants(){variants.querySelectorAll('[data-material-variant]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.materialVariant)===variant)));labelHost.querySelectorAll('[data-label]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.label)===variant)));}
 async function setPhoto(){
  const view=current.photos[photo],image=photoHost.querySelector('img');
  const stillSelected=()=>!disposed&&mode==='photos'&&view===current.photos[photo];
  status.hidden=true;
  image.alt=view.projectTitle+' — '+view.title;
  photoHost.querySelector('.material-photo-nav').hidden = current.photos.length < 2;
  photoHost.classList.toggle('has-photo-nav', current.photos.length > 1);
  photoHost.querySelectorAll('[data-photo-step]').forEach(button=>button.disabled=!current.photos[photo+Number(button.dataset.photoStep)]);
  gesture.textContent=numberedArt(view.title)?'':view.title;
  try {
   const source=await resolveMaterialImage(view.image);
   if(stillSelected()) image.src=source;
  } catch {
   if(!stillSelected())return;
   image.removeAttribute('src');
   status.textContent='Image indisponible.';
   status.hidden=false;
  }
 }
 async function getViewer(){if(viewer)return viewer;if(!viewerPromise)viewerPromise=loadViewerModule().then(module=>{if(disposed)return null;viewer=module.createProductViewer(modelHost,{reduced:reducedMotion.matches,resolveImage:resolveMaterialImage,onReady:()=>{if(!disposed&&stage.dataset.mode==='model'){
   status.hidden=true;
   modelHost.removeAttribute('data-loading');
   // show() resets rotation on every successful model load.
   const auto = !stillModels.has(current.id) && viewer.action('rotate').auto;
   room.querySelector('[data-object-action="rotate"]').setAttribute('aria-pressed', String(auto));
  }},onError:()=>{if(!disposed&&stage.dataset.mode==='model'){status.hidden=false;status.textContent='Cette vue n’a pas pu être chargée. Les images restent disponibles.';}}});return viewer;}).catch(()=>{if(!disposed&&stage.dataset.mode==='model'){status.hidden=false;status.textContent='La vue 3D n’est pas disponible sur ce navigateur. Ouvrez les images du projet.';}viewerPromise=undefined;return null;});return viewerPromise;}
 function showLabels(){
  labelHost.innerHTML=current.options[option].variants.map((v,index)=>'<button type="button" class="material-label-unit" data-label="'+index+'" aria-pressed="'+(index===variant)+'"><span class="material-label-body">'+materialLabelImage(v,'native-label-'+index)+'</span><span class="material-label-caption">'+v.title.replace('Visuel ','')+'</span></button>').join('');
  labelHost.querySelectorAll('[data-label]').forEach(button=>{
   button.addEventListener('click',()=>{variant=Number(button.dataset.label);remembered.set(current.id,{option,variant});markVariants();});
   button.addEventListener('pointermove',event=>{if(reducedMotion.matches||event.pointerType==='touch')return;const b=button.getBoundingClientRect(),x=(event.clientX-b.left)/b.width-.5,y=(event.clientY-b.top)/b.height-.5;button.querySelector('.material-label-body').style.transform='rotateY('+(x*16)+'deg) rotateX('+(-y*10)+'deg) translateY(-5px)';});
   button.addEventListener('pointerleave',()=>{button.querySelector('.material-label-body').style.transform='';});
  });
 }
 async function renderStage(){
  const request = ++revision;
  const isLabel = current.kind === 'labels';
  const isPhoto = mode === 'photos';
  const isEmbed = Boolean(current.embed) && !isPhoto;
  const isModel = !current.embed && !isLabel && !isPhoto;
  stage.dataset.mode = isPhoto ? 'photos' : isEmbed ? 'embed' : isLabel ? 'labels' : 'model';
  labelHost.hidden = !isLabel || isPhoto;
  modelHost.hidden = !isModel;
  embedHost.hidden = !isEmbed;
  photoHost.hidden = !isPhoto;
  stageBar.hidden = Boolean(current.embed);
  tools.hidden = !isModel;
  orientations.hidden = !isModel;
  bookButton.hidden = !isModel || current.kind !== 'notebook';
  status.hidden = true;
  modeButton.setAttribute('aria-pressed', String(isPhoto));
  modeButton.querySelector('.material-mode-label').textContent = current.embed
   ? (isPhoto ? 'Revenir au stand 3D' : 'Voir le visuel')
   : (isPhoto ? 'Revenir à l’objet' : 'Voir les images');
  note.textContent=isPhoto?'Cliquez sur l’image pour l’agrandir.':isEmbed?'Glissez pour tourner. Pincez ou utilisez la molette pour zoomer.':isLabel?'Graphismes originaux, extraits à leur forme.':'Volume de présentation reconstitué à partir des visuels.';
  if (!isEmbed && embedHost.firstChild) embedHost.replaceChildren();
  if (isEmbed) {
   const frame = document.createElement('iframe');
   frame.title = current.title;
   frame.setAttribute('sandbox', 'allow-scripts');
   frame.allowFullscreen = true;
   frame.inert = true;
   frame.src = current.embed;
   const cover = new Image();
   cover.className = 'material-embed-cover';
   cover.alt = current.photos[0].title;
   cover.src = current.photos[0].image;
   embedHost.removeAttribute('data-ready');
   embedHost.replaceChildren(frame, cover);
   return;
  }
  if(isPhoto){setPhoto();return;}
  if(isLabel){gesture.textContent='Survolez les étiquettes pour les faire bouger.';showLabels();return;}
  bookButton.textContent='Ouvrir le carnet';room.querySelector('[data-object-action="rotate"]').setAttribute('aria-pressed','false');gesture.textContent='Glisser pour tourner · molette pour zoomer';modelHost.setAttribute('data-loading','');status.textContent='Préparation du volume…';status.hidden=false;const kind=current.kind,data=selectedVariant(),engine=await getViewer();if(disposed||request!==revision||!engine)return;await engine.show(kind,data);
 }
 function renderOptions(){options.innerHTML=current.options.length>1?current.options.map((format,index)=>'<button type="button" data-material-option="'+index+'" aria-pressed="'+(index===option)+'">'+format.title+'</button>').join(''):'';options.hidden=current.options.length===1;options.querySelectorAll('[data-material-option]').forEach(button=>button.addEventListener('click',()=>{option=Number(button.dataset.materialOption);variant=0;remembered.set(current.id,{option,variant});renderOptions();renderVariants();renderStage();}));}
 function renderVariants(){
  const values=current.options[option].variants,compact=values.length>6 || values.every(v=>numberedArt(v.title));
  variants.dataset.layout=compact?'numbered':['labels','vest','shirt'].includes(current.kind)?'swatches':'standard';
  room.querySelector('.material-section-label').textContent=compact?current.options[option].title:current.kind==='labels'?'Déclinaisons':current.options[option].title;
  variants.innerHTML=values.map((v,index)=>{
   const title=v.title.replace('Visuel ',''),selected=index===variant;
   const swatch=['labels','vest','shirt'].includes(current.kind);
   const preview=swatch?'<span class="material-color-swatch" style="--swatch-color:'+v.color+'" aria-hidden="true"></span>':'<span class="material-variant-preview"'+(v.color?' style="--variant-color:'+v.color+'"':'')+'>'+materialSymbol(current.icon)+'</span>';
   return '<button type="button" data-material-variant="'+index+'" aria-label="'+title+'" aria-pressed="'+selected+'">'+(compact?'<img class="material-variant-mini" src="'+browseSafe(v.thumb || (current.id==='contoire' ? v.image.replace('/view-', '/thumb-') : v.image))+'" loading="lazy" decoding="async" alt="">':preview+'<span>'+title+'</span>')+'</button>';
  }).join('');
  variants.querySelectorAll('[data-material-variant]').forEach(button=>button.addEventListener('click',()=>{variant=Number(button.dataset.materialVariant);remembered.set(current.id,{option,variant});markVariants();if(current.kind!=='labels')renderStage();}));
 }
 function chooseCollection(id) {
  const work = collections.find(item => item.id === id);
  if (!work || disposed) return;
  current = work;
  const selection = remembered.get(id);
  option = selection?.option ?? 0;
  variant = selection?.variant ?? 0;
  photo = 0;
  mode = 'object';
  dockProjects.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.material === id)));
  if (matchMedia('(max-width: 680px)').matches) {
   const selected = dockProjects.find(button => button.dataset.material === id);
   const railBounds = dockStrip.getBoundingClientRect();
   const itemBounds = selected.getBoundingClientRect();
   const offset = Math.min(0, itemBounds.left - railBounds.left) + Math.max(0, itemBounds.right - railBounds.right + 12);
   if (offset) dockStrip.scrollBy({left:offset, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
  }
  info.querySelector('.material-kind').textContent = work.subtitle;
  const heading = info.querySelector('h2');
  heading.textContent = work.title;
  heading.lang = /\p{Script=Arabic}/u.test(work.title) ? 'ar' : 'fr';
  heading.dir = 'auto';
  info.querySelector('.material-description').textContent = work.description;
  room.querySelector('[data-object-action="rotate"]').setAttribute('aria-pressed','false');
  bookButton.textContent = 'Ouvrir le carnet';
  variantSection.hidden = Boolean(work.embed);
  options.hidden = Boolean(work.embed);
  if (!work.embed) {
   renderOptions();
   renderVariants();
  }
  renderStage();
 }
 function syncDockArrows() {
  const remaining = dockStrip.scrollWidth - dockStrip.clientWidth;
  dock.classList.toggle('has-overflow', remaining > 2);
  dockPrevious.disabled = dockStrip.scrollLeft < 2;
  dockNext.disabled = remaining - dockStrip.scrollLeft < 2;
 }
 const stopWatchingDock = watchPortfolioSize(dockStrip, syncDockArrows);
 dockStrip.addEventListener('scroll', syncDockArrows, { passive: true });
 function activateDockButton(button) {
  if (!button || button.disabled) return;
  if (button.dataset.material) chooseCollection(button.dataset.material);
  else dockStrip.scrollBy({
   left: Number(button.dataset.materialScroll) * Math.max(1, dockStrip.clientWidth - dockProjects[0].offsetWidth / 2),
   behavior: reducedMotion.matches ? 'instant' : 'smooth'
  });
 }
 dock.addEventListener('click', event => activateDockButton(event.target.closest('button')));
 // A tap returning from a drag inside the iframe can arrive without a click.
 let dockTouch;
 dock.addEventListener('touchstart', event => {
  const button = event.target.closest('button');
  dockTouch = button && event.touches.length === 1 ? { button, point: event.touches[0] } : undefined;
 }, { passive: true });
 dock.addEventListener('touchcancel', () => { dockTouch = undefined; });
 dock.addEventListener('touchend', event => {
  const start = dockTouch;
  dockTouch = undefined;
  const end = event.changedTouches[0];
  if (!start || !event.cancelable || event.touches.length || end?.identifier !== start.point.identifier) return;
  if (Math.hypot(end.clientX - start.point.clientX, end.clientY - start.point.clientY) > 10) return;
  event.preventDefault();
  activateDockButton(start.button);
 });
 modeButton.addEventListener('click',()=>{mode=mode==='object'?'photos':'object';renderStage();});photoHost.querySelectorAll('[data-photo-step]').forEach(button=>button.addEventListener('click',()=>{photo+=Number(button.dataset.photoStep);setPhoto();}));
 photoHost.querySelector('a').addEventListener('click',async event=>{
  event.preventDefault();
  event.stopPropagation();
  const link=event.currentTarget,view=current.photos[photo],project=items.find(p=>p.id===view.projectId);
  if(!project)return;
  const image=await resolveMaterialImage(view.image).catch(()=>null);
  if(image&&!disposed&&mode==='photos'&&view===current.photos[photo]){
   openInlinePreview(link,{...project,image,title:numberedArt(view.title)?project.title:project.title+' — '+view.title});
  }
 });
 room.querySelectorAll('[data-object-action]').forEach(button=>button.addEventListener('click',()=>{if(!viewer)return;const result=viewer.action(button.dataset.objectAction);if(button.dataset.objectAction==='rotate')button.setAttribute('aria-pressed',String(result.auto));if(button.dataset.objectAction==='open')bookButton.textContent=result.open?'Fermer le carnet':'Ouvrir le carnet';if(button.dataset.objectAction==='reset'){room.querySelector('[data-object-action="rotate"]').setAttribute('aria-pressed','false');bookButton.textContent='Ouvrir le carnet';}}));
 chooseCollection((collections.find(work=>work.photos.some(v=>v.projectId===saved?.materialProject))??collections[0]).id);
 const activeDockProject = dockProjects.find(button => button.dataset.material === current.id);
 if (activeDockProject) dockStrip.scrollLeft = Math.max(0, activeDockProject.offsetLeft - dockStrip.clientWidth / 2);
 syncDockArrows();
 const releaseSearch = mountPackagingSearch(room,collections,dockProjects);
 disposeView=()=>{releaseSearch();window.removeEventListener('message', showReadyStand);disposed=true;++revision;stopWatchingDock();viewer?.dispose();};
}
