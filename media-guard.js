(() => {
  const surfaces="img,video,audio,canvas,svg,.art,.film-player,.pdf-page,.preview-flight,.library-book-object,.home-scene";
  function preventMediaMenu(event) {
    if (event.target?.closest?.(surfaces)) event.preventDefault();
  }
  function protect(node) {
    if (node.nodeType !== 1) return;
    const media=[];
    if (node.matches("img,video,audio")) media.push(node);
    media.push(...node.querySelectorAll("img,video,audio"));
    for (const element of media) {
      element.setAttribute("draggable","false");
      if (element.matches("video,audio")) {
        if (element.controlsList?.add) element.controlsList.add("nodownload");
        else element.setAttribute("controlslist","nodownload");
      }
    }
  }
  document.addEventListener("contextmenu",preventMediaMenu,{capture:true});
  document.addEventListener("dragstart",preventMediaMenu,{capture:true});
  for (const gesture of ["gesturestart", "gesturechange"]) {
    document.addEventListener(gesture, event => event.preventDefault(), {passive:false});
  }
  document.addEventListener("wheel", event => {
    if (event.ctrlKey) event.preventDefault();
  }, {passive:false});
  protect(document.body);
  const observer=new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) protect(node);
  });
  observer.observe(document.body,{subtree:true,childList:true});
})();
