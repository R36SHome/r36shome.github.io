// Carrossel dos destaques: sem dependências externas.
(() => {
  "use strict";
  const root=document.getElementById("featuredSlider");
  if(!root)return;
  const slides=Array.from(root.querySelectorAll(".hero-slide"));
  const controls=root.querySelector(".hero-controls");
  const dots=Array.from(root.querySelectorAll("[data-dot]"));
  const toggle=root.querySelector('[data-action="toggle"]');
  const announcement=root.querySelector(".hero-announcement");
  if(slides.length<2||!controls||!toggle||dots.length!==slides.length)return;
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverQuery=window.matchMedia("(hover: hover)");
  const delay=7000;
  let index=0,timer=null,paused=motion.matches,hovered=false,focused=false,inView=true,swipe=null;
  function updateToggle(){
    const label=paused?"Iniciar reprodução automática":"Pausar reprodução automática";
    toggle.dataset.paused=String(paused);
    toggle.setAttribute("aria-label",label);toggle.title=label;
  }
  function clear(){if(timer!==null){clearTimeout(timer);timer=null}}
  function schedule(){
    clear();
    if(paused||hovered||focused||document.hidden||!inView)return;
    timer=setTimeout(()=>{timer=null;show(index+1,false)},delay);
  }
  function show(next,manual){
    const target=(next+slides.length)%slides.length;
    if(target===index){schedule();return}
    // Um slide oculto não participa da navegação por teclado/leitor de tela.
    slides.forEach((slide,i)=>{
      const active=i===target;
      slide.classList.toggle("is-active",active);
      slide.inert=!active;
      if(active)slide.removeAttribute("aria-hidden");else slide.setAttribute("aria-hidden","true");
    });
    dots.forEach((dot,i)=>{
      const active=i===target;
      dot.classList.toggle("is-current",active);
      if(active)dot.setAttribute("aria-current","true");else dot.removeAttribute("aria-current");
    });
    index=target;
    if(manual&&announcement)announcement.textContent=slides[index].dataset.title+", banner "+(index+1)+" de "+slides.length+".";
    schedule();
  }
  controls.hidden=false;
  updateToggle();
  controls.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if(!button)return;
    if(button.hasAttribute("data-dot"))show(Number(button.dataset.dot),true);
    else if(button.dataset.action==="previous")show(index-1,true);
    else if(button.dataset.action==="next")show(index+1,true);
    else if(button.dataset.action==="toggle"){paused=!paused;updateToggle();schedule()}
  });
  controls.addEventListener("keydown",event=>{
    if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();show(index+(event.key==="ArrowRight"?1:-1),true)}
    else if(event.key==="Home"||event.key==="End"){event.preventDefault();show(event.key==="Home"?0:slides.length-1,true)}
  });
  root.addEventListener("pointerenter",event=>{if(hoverQuery.matches&&event.pointerType!=="touch"){hovered=true;clear()}});
  root.addEventListener("pointerleave",()=>{hovered=false;schedule()});
  root.addEventListener("focusin",()=>{focused=true;clear()});
  root.addEventListener("focusout",event=>{if(!root.contains(event.relatedTarget)){focused=false;schedule()}});
  document.addEventListener("visibilitychange",schedule);
  function motionChanged(event){paused=event.matches;updateToggle();schedule()}
  if(motion.addEventListener)motion.addEventListener("change",motionChanged);else motion.addListener(motionChanged);
  if("IntersectionObserver" in window){
    new IntersectionObserver(entries=>{inView=entries[0].isIntersecting; schedule()},{threshold:.15}).observe(root);
  }
  root.addEventListener("pointerdown",event=>{
    if(event.pointerType!=="touch"||event.target.closest("button,a"))return;
    swipe={id:event.pointerId,x:event.clientX,y:event.clientY};clear();
  },{passive:true});
  root.addEventListener("pointerup",event=>{
    if(!swipe||swipe.id!==event.pointerId)return;
    const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;swipe=null;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.25)show(index+(dx<0?1:-1),true);else schedule();
  },{passive:true});
  root.addEventListener("pointercancel",()=>{swipe=null;schedule()},{passive:true});
  schedule();
})();
