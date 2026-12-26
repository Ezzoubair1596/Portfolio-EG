function seekMediaBy(media, seconds) {
  if (!media) return;
  const duration=Number.isFinite(media.duration) ? media.duration : Infinity;
  try { media.currentTime=Math.max(0,Math.min(duration,(media.currentTime||0)+seconds)); } catch {}
}
let homeMediaFade;
function fadeOutCurrentMedia(duration=620) {
  if(homeMediaFade)return homeMediaFade;
  const playing=[...document.querySelectorAll('audio,video')].filter(media=>!media.paused&&!media.ended);
  if(!playing.length)return Promise.resolve();
  const initial=playing.map(media=>({media,volume:media.volume}));
  homeMediaFade=new Promise(resolve=>{
    const start=performance.now();
    function tick(){
      const progress=Math.min(1,(performance.now()-start)/duration);
      initial.forEach(({media,volume})=>{try{media.volume=volume*(1-progress)*(1-progress);}catch{}});
      if(progress<1){setTimeout(tick,16);return;}
      initial.forEach(({media,volume})=>{media.pause();try{media.volume=volume;}catch{}});
      resolve();
    }
    tick();
  }).finally(()=>{homeMediaFade=undefined;});
  return homeMediaFade;
}
function installReaderPan(viewport) {
  let drag;
  const start=event=>{
    if(!viewport.hasAttribute('data-zoomed')||event.button!==0||event.pointerType==='touch')return;
    drag={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,id:event.pointerId};
    viewport.setPointerCapture(event.pointerId);viewport.setAttribute('data-dragging','');event.preventDefault();
  };
  const move=event=>{if(!drag||drag.id!==event.pointerId)return;viewport.scrollLeft=drag.left+drag.x-event.clientX;viewport.scrollTop=drag.top+drag.y-event.clientY;};
  const end=()=>{drag=undefined;viewport.removeAttribute('data-dragging');};
  viewport.addEventListener('pointerdown',start);viewport.addEventListener('pointermove',move);viewport.addEventListener('pointerup',end);viewport.addEventListener('pointercancel',end);viewport.addEventListener('lostpointercapture',end);
  return()=>{viewport.removeEventListener('pointerdown',start);viewport.removeEventListener('pointermove',move);viewport.removeEventListener('pointerup',end);viewport.removeEventListener('pointercancel',end);viewport.removeEventListener('lostpointercapture',end);};
}
// Arrow transport never changes focus or invokes spatial/text navigation.
document.addEventListener('keydown',event=>{
  if(event.key==='Tab'){document.body.removeAttribute('data-arrow-transport');return;}
  if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(event.target?.isContentEditable||event.target?.matches?.('input:not([type=range]),textarea,select,.film-volume'))return;
  const dialogs=[...document.querySelectorAll('dialog[open]')];
  const scope=dialogs.at(-1)??document;
  if(scope.dataset?.mediaType==='video-carousel'&&!event.target.closest('.film-player'))return;
  if(scope.id==='work-preview'&&scope.querySelector('.preview-queue:not([hidden])')&&!event.target.closest('.preview-body'))return;
  document.body.setAttribute('data-arrow-transport','');
  if(!dialogs.length&&document.querySelector('.published-book-page'))return;
  const media=[...scope.querySelectorAll('audio,video')].filter(node=>!node.closest('[hidden]')&&(node.closest('.listen-player')??node).getClientRects().length);
  const focused=event.target?.closest?.('.film-player')?.querySelector('video');
  const active=focused??media.find(node=>!node.paused&&!node.ended)??media[0];
  if(!active)return;
  event.preventDefault();event.stopImmediatePropagation();
  window.getSelection()?.removeAllRanges();
  seekMediaBy(active,event.key==='ArrowRight'?5:-5);
},true);
document.addEventListener('pointerdown',()=>document.body.removeAttribute('data-arrow-transport'),true);

let clearFilmPoster=()=>{};
function installFilmPoster(root,project) {
  if(!project.posterImage)return;
  const film=root.querySelector('.film-player');
  if(!film||film.querySelector('[data-film-poster]'))return;
  const button=document.createElement('button');button.type='button';button.className='film-poster-button';button.setAttribute('data-film-poster','');button.setAttribute('aria-haspopup','dialog');button.textContent='Afficher l’affiche';button.lang='fr';
  // Keep this action outside the clipped video surface on narrow screens.
  if (project.id === 'inscriptions-2026') film.append(button);
  else film.querySelector(".film-surface").append(button);
  button.addEventListener('click',event=>{
    event.preventDefault();event.stopPropagation();clearFilmPoster();
    const video=film.querySelector('video'),playing=!video.paused,src=video.src;video.pause();
    const dialog=document.createElement('dialog');dialog.className='film-poster-dialog';dialog.setAttribute('aria-label','Affiche — '+project.title);
    dialog.innerHTML='<section class="film-poster-stage"><header><h2>Affiche du projet</h2><button type="button" aria-label="Fermer l’affiche">Retour <span class="close-mark" aria-hidden="true"></span></button></header><figure><img src="'+project.posterImage+'" alt="Affiche — '+project.title+'" draggable="false"></figure></section>';
    document.body.append(dialog);let finished=false,closing=false,motion;
    function finish(resume){if(finished)return;finished=true;motion?.cancel();dialog.close();dialog.remove();clearFilmPoster=()=>{};if(resume&&film.isConnected&&video.src===src){button.focus({preventScroll:true});if(playing)video.play().catch(()=>{});}}
    function close(){if(closing)return;closing=true;const stage=dialog.querySelector('section');if(!reducedMotion.matches&&stage.animate){motion=stage.animate([{opacity:1},{opacity:0}],{duration:240,fill:'both'});motion.finished.catch(()=>{}).then(()=>finish(true));}else finish(true);}
    clearFilmPoster=()=>finish(false);dialog.showModal();dialog.querySelector('button').focus({preventScroll:true});dialog.querySelector('button').addEventListener('click',close);
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
  });
}
