const seenBookOpenings = new Set();
function showBookVideoDialog(videoData, completed) {
  const dialog=document.createElement("dialog");
  dialog.className="book-video-dialog";
  dialog.setAttribute("aria-label",videoData.title);
  dialog.innerHTML='<section class="book-video-stage"><header><h2>'+videoData.title+'</h2><button type="button" data-book-video-close aria-label="Retour au livre">Retour <span class="close-mark" aria-hidden="true"></span></button></header>'+
    filmPlayerMarkup(videoData.src,"",videoData.title)+
    '<footer><p role="status" hidden></p><button type="button" data-book-video-skip>Passer la vidéo</button></footer></section>';
  document.body.append(dialog);
  const stage=dialog.querySelector(".book-video-stage");
  const title = stage.querySelector('header h2');
  title.lang = /\p{Script=Arabic}/u.test(videoData.title) ? 'ar' : 'fr';
  title.dir = 'auto';
  const film=dialog.querySelector(".film-player");
  const video=dialog.querySelector("video");
  const previous=document.activeElement;
  let disposed=false,closing=false,exit;
  video.removeAttribute("poster");
  film.setAttribute("data-presentation-pending","");
  function reveal() {
    const show=()=>{if(!disposed&&!closing)film.removeAttribute("data-presentation-pending");};
    if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(show);else requestAnimationFrame(show);
  }
  video.addEventListener("playing",reveal,{once:true});
  function finish(restore=true) {
    if(disposed)return;
    disposed=true;
    video.pause();video.removeAttribute("src");video.load();
    dialog.close();dialog.remove();exit?.cancel();
    if(restore) {
      if(previous?.isConnected)previous.focus({preventScroll:true});
      completed?.();
    }
  }
  function close() {
    if(disposed||closing)return;
    closing=true;video.pause();dialog.dataset.closing="true";
    if(!reducedMotion.matches&&stage.animate) {
      const style=getComputedStyle(stage);
      exit=stage.animate([{opacity:style.opacity,transform:style.transform},{opacity:0,transform:"translateY(.8rem) scale(.98)"}],{duration:340,easing:"ease-in",fill:"both"});
      exit.finished.catch(()=>{}).then(()=>finish());
    } else finish();
  }
  mountFilmPlayer(dialog);
  dialog.showModal();
  dialog.querySelector("[data-book-video-skip]").focus({preventScroll:true});
  dialog.querySelector("[data-book-video-close]").addEventListener("click",close);
  dialog.querySelector("[data-book-video-skip]").addEventListener("click",close);
  dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
  dialog.addEventListener("click",event=>{if(event.target===dialog)close();});
  video.addEventListener("ended",close,{once:true});
  const note=dialog.querySelector("[role=status]");
  video.addEventListener("error",()=>{note.hidden=false;note.textContent="La vidéo n’est pas disponible. Vous pouvez passer au livre.";});
  video.play().catch(()=>{if(!disposed){note.hidden=false;note.textContent="Lancez la vidéo ou passez directement au livre."; }});
  return()=>{closing=true;exit?.cancel();finish(false);};
}

function mountFoldedBrochure(project,category) {
  let face=0,zoom=1,disposed=false,request=0,folding=false;
  let foldMotion;
  const foldTransform=(index,closed)=>closed ? (index===0 ? "translateZ(1px) rotateY(180deg)" : "translateZ(2px) rotateY(-180deg)") : "translateZ(0px) rotateY(0deg)";
  const panels=[0,1,2].map(index=>'<span class="tri-panel tri-'+index+'" style="left:'+(index*100/3)+'%;transform:'+(index===1 ? "none" : foldTransform(index,true))+'">'+
    '<span class="tri-face tri-front" style="background-image:url('+project.pages[0].src+');background-position:'+(index*50)+'% 0" role="img" aria-label="Recto, volet '+(index+1)+'"></span>'+
    '<span class="tri-face tri-back" style="background-image:url('+project.pages[1].src+');background-position:'+((2-index)*50)+'% 0" role="img" aria-label="Verso, volet '+(3-index)+'"></span></span>').join("");
  content.innerHTML='<article class="project-page published-book-page brochure-page" aria-labelledby="title"><header class="reader-topbar">'+localNavigation(category,true)+
    '<div class="reader-book-name"><p>Dépliant · trois volets</p><h1 id="title" tabindex="-1">'+project.title+'</h1></div></header>'+
    '<section class="pdf-reader brochure-reader" aria-label="Aperçu du dépliant"><div class="pdf-viewport"><div class="pdf-space"><div class="brochure-rig"><div class="brochure-orientation" data-face="0"><div class="brochure-board tri-sheet" data-folded>'+panels+
    '</div></div><button class="brochure-center-open" type="button" aria-label="Déplier la brochure"></button></div></div></div><nav class="pdf-toolbar"><div class="brochure-face-controls"><button type="button" data-brochure-face="0" aria-pressed="true">Recto</button><button type="button" data-brochure-face="1" aria-pressed="false">Verso</button><button type="button" data-brochure-fold aria-expanded="false">Vue à plat</button></div>'+
    '<div class="pdf-reading-tools"><div class="pdf-zoom-controls"><button type="button" data-book-zoom="-1" aria-label="Réduire">−</button><button type="button" class="pdf-fit">100%</button><button type="button" data-book-zoom="1" aria-label="Agrandir">+</button></div><button type="button" class="pdf-fullscreen">Plein écran</button></div></nav></section></article>';
  const reader=content.querySelector(".pdf-reader"),viewport=reader.querySelector(".pdf-viewport"),rig=reader.querySelector(".brochure-rig"),board=reader.querySelector(".brochure-board"),orientation=reader.querySelector(".brochure-orientation"),fit=reader.querySelector(".pdf-fit");
  const buttons=[...reader.querySelectorAll("[data-brochure-face]")];
  function measure() {
    const ratio=project.pages[0].width/project.pages[0].height;
    const width=Math.min(Math.max(1,viewport.clientWidth-48),Math.max(1,viewport.clientHeight-48)*ratio);
    rig.style.width=width*zoom+"px";rig.style.aspectRatio=String(ratio);
    viewport.toggleAttribute("data-zoomed",zoom>1);fit.textContent=Math.round(zoom*100)+"%";
  }
  async function choose(index) {
    if(index===face||disposed||folding)return;
    const token=++request;
    try {await warmBookImage(project.pages[index].src);await Promise.all([...board.querySelectorAll("img")].map(image=>image.decode ? image.decode() : Promise.resolve()));}catch{return;}
    if(disposed||token!==request)return;
    face=index;orientation.dataset.face=face;
    buttons.forEach(button=>button.setAttribute("aria-pressed",String(Number(button.dataset.brochureFace)===face)));
  }
  buttons.forEach(button=>button.addEventListener("click",()=>choose(Number(button.dataset.brochureFace))));
  const foldButton=reader.querySelector("[data-brochure-fold]");
  const centerOpen=rig.querySelector(".brochure-center-open");
  async function movePanel(index,closed) {
    const panel=board.querySelector(".tri-"+index),target=foldTransform(index,closed);
    if(reducedMotion.matches||!panel.animate){panel.style.transform=target;return;}
    foldMotion=panel.animate([{transform:panel.style.transform},{transform:target}],{duration:560,easing:"cubic-bezier(.38,.03,.23,1)",fill:"both"});
    await foldMotion.finished;
    if(disposed)return;
    panel.style.transform=target;foldMotion.cancel();foldMotion=undefined;
  }
  async function toggleFold(focusControl = false) {
    if(folding||disposed)return;
    folding=true;foldButton.disabled=true;buttons.forEach(button=>button.disabled=true);
    const close=!board.hasAttribute("data-folded");
    board.toggleAttribute("data-folded",close);
    centerOpen.hidden=true;
    try {
      // The inner flap closes first; opening reverses the same physical sequence.
      for(const panel of (close ? [0,2] : [2,0])){await movePanel(panel,close);if(disposed)return;}
      foldButton.setAttribute("aria-expanded",String(!close));foldButton.textContent=close?"Vue à plat":"Replier";
    } catch {} finally {
      folding=false;
      if (!disposed) {
        foldButton.disabled=false;
        buttons.forEach(button=>button.disabled=false);
        centerOpen.hidden=!board.hasAttribute("data-folded");
        if (focusControl) foldButton.focus({preventScroll:true});
      }
    }
  }
  foldButton.addEventListener("click",()=>toggleFold());
  centerOpen.addEventListener("click",event=>toggleFold(event.detail===0));
  reader.querySelectorAll("[data-book-zoom]").forEach(button=>button.addEventListener("click",()=>{zoom=Math.max(1,Math.min(2.5,zoom+Number(button.dataset.bookZoom)*.25));measure();}));
  fit.addEventListener("click",()=>{zoom=1;measure();viewport.scrollTo({top:0,left:0,behavior:"instant"});});
  const releaseFullscreen = mountBookFullscreen(reader, measure);
  function key(event) {
    if(disposed||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.target?.matches?.("input,textarea,select"))return;
    if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();choose(face===0?1:0);}
  }
  document.addEventListener("keydown",key);
  const releasePan=installReaderPan(viewport);
  const observer=new ResizeObserver(measure);observer.observe(viewport);measure();warmBook(project);
  disposeView=()=>{disposed=true;releaseFullscreen();++request;foldMotion?.cancel();releasePan();observer.disconnect();document.removeEventListener("keydown",key);};
}

function mountPlayingCards(project,category){
 let index=0,face=0,busy=false,disposed=false,zoom=1,motion;
 const count=Math.ceil(project.pages.length/2);
 content.innerHTML='<article class="project-page published-book-page" aria-labelledby="title"><header class="reader-topbar">'+localNavigation(category,true)+'<div class="reader-book-name"><p>Jeu de cartes · '+count+' cartes</p><h1 id="title" tabindex="-1">'+browseSafe(project.title)+'</h1></div></header><section class="pdf-reader card-reader" aria-label="Jeu de cartes à retourner"><div class="pdf-viewport"><div class="playing-card-table"><div class="playing-card-stack"><div class="card-rotor" tabindex="0" role="button" aria-label="Retourner la carte"><div class="playing-card-face card-front"><img alt="" draggable="false"></div><div class="playing-card-face card-back"><img alt="" draggable="false"></div></div></div></div></div><nav class="pdf-toolbar"><div class="pdf-turn-controls"><button type="button" data-card-step="-1">Précédente</button><span class="card-position" aria-live="polite"></span><button type="button" data-card-step="1">Suivante</button></div><button type="button" class="card-flip">Retourner la carte</button><div class="pdf-reading-tools"><label>Carte <input type="number" min="1" max="'+count+'" value="1" aria-label="Numéro de carte"></label><button type="button" data-card-zoom>100%</button><button type="button" class="pdf-fullscreen">Plein écran</button></div></nav><p class="pdf-error" role="status" hidden></p></section></article>';
 const reader=content.querySelector('.card-reader'),rotor=reader.querySelector('.card-rotor'),front=rotor.querySelector('.card-front img'),back=rotor.querySelector('.card-back img'),indicator=reader.querySelector('.card-position'),input=reader.querySelector('input'),error=reader.querySelector('.pdf-error');
 const steps=[...reader.querySelectorAll('[data-card-step]')],flip=reader.querySelector('.card-flip');
 const angle=value=>'rotateY('+(value?180:0)+'deg)';
 function sync(){indicator.textContent=(index+1)+' / '+count+' · '+(face?'Verso':'Recto');input.value=index+1;input.disabled=busy;flip.disabled=busy;rotor.setAttribute('aria-label','Carte '+(index+1)+' · '+(face?'Verso':'Recto')+' · Retourner');steps.forEach(b=>b.disabled=busy||index+Number(b.dataset.cardStep)<0||index+Number(b.dataset.cardStep)>=count);}
 function paint(){front.src=project.pages[index*2].src;back.src=project.pages[index*2+1].src;front.alt='Carte '+(index+1)+' · Recto';back.alt='Carte '+(index+1)+' · Verso';rotor.style.transform=angle(face);rotor.dataset.face=String(face);[index*2,index*2+1,(index+1)*2,(index+1)*2+1].filter(i=>project.pages[i]).forEach(i=>warmBookImage(project.pages[i].src).catch(()=>{}));sync();}
 async function animate(frames,options){if(reducedMotion.matches||!rotor.animate)return;motion=rotor.animate(frames,options);try{await motion.finished;}finally{motion?.cancel();motion=undefined;}}
 async function show(next,nextFace,turn=false){if(disposed||busy||next<0||next>=count)return;busy=true;error.hidden=true;sync();
  try{await Promise.all([next*2,next*2+1].map(n=>warmBookImage(project.pages[n].src)));if(disposed)return;
   if(turn){await Promise.all([front,back].map(img=>img.decode?.()));await animate([{transform:angle(face)},{transform:angle(nextFace)}],{duration:620,easing:'cubic-bezier(.4,.05,.2,1)',fill:'both'});if(disposed)return;face=nextFace;rotor.style.transform=angle(face);rotor.dataset.face=String(face);}
   else{await animate([{transform:angle(face)+' translateX(0)',opacity:1},{transform:angle(face)+' translateX(-30px)',opacity:0}],{duration:180,easing:'ease-in',fill:'both'});if(disposed)return;rotor.style.opacity='0';index=next;face=0;paint();await Promise.all([front,back].map(img=>img.decode?.()));await animate([{transform:'translateX(35px) rotateY(0deg)',opacity:0},{transform:'translateX(0) rotateY(0deg)',opacity:1}],{duration:320,easing:'ease-out',fill:'both'});}
  }catch(failure){if(!disposed&&failure?.name!=='AbortError'){error.hidden=false;error.textContent='La carte n’a pas pu être chargée. Réessayez.';}}finally{busy=false;if(!disposed){rotor.style.opacity='';rotor.style.transform=angle(face);sync();}}
 }
 steps.forEach(b=>b.addEventListener('click',()=>show(index+Number(b.dataset.cardStep),0)));flip.addEventListener('click',()=>show(index,face?0:1,true));rotor.addEventListener('click',()=>show(index,face?0:1,true));rotor.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(index,face?0:1,true);}});
 input.addEventListener('change',()=>show(Math.max(0,Math.min(count-1,(Number(input.value)||1)-1)),0));
 const zoomButton=reader.querySelector('[data-card-zoom]'),viewport=reader.querySelector('.pdf-viewport');
 zoomButton.addEventListener('click',()=>{
  zoom=zoom===1?1.5:1;
  reader.querySelector('.playing-card-stack').style.scale=String(zoom);
  viewport.style.setProperty('--card-zoom',String(zoom));
  viewport.toggleAttribute('data-zoomed',zoom>1);
  zoomButton.textContent=Math.round(zoom*100)+'%';
  // A magnified card scrolls within its own viewer, away from the controls.
  viewport.scrollTo({left:(viewport.scrollWidth-viewport.clientWidth)/2,top:(viewport.scrollHeight-viewport.clientHeight)/2,behavior:'instant'});
 });
 const releaseFullscreen = mountBookFullscreen(reader, () => {});
 function key(e){if(e.defaultPrevented||e.target?.matches?.('input,textarea,select'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1),0);}}
 document.addEventListener('keydown',key);paint();disposeView=()=>{disposed=true;releaseFullscreen();motion?.cancel();document.removeEventListener('keydown',key);};
}
