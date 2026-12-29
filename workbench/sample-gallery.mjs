// Browsing a painting never starts a study. Only the centered painting can open one.
export function setupGallery(gallery,paintings,index,onChange){
 const reel=gallery.querySelector('.sample-list');
 const slides=Array.from(reel.querySelectorAll('[data-sample]'));
 const title=gallery.querySelector('#sample-title');
 const start=gallery.querySelector('[data-do="start-sample"]');
 const count=paintings.length,half=Math.floor(count/2);
 const wrap=i=>(i%count+count)%count;
 const offset=i=>wrap(i-index+half)-half;
 let gesture=null,dragged=false;

 // One slide on each side stays offscreen so crossing the end of the list
 // is the same motion as moving between consecutive paintings.
 function position(pan=0){
   slides.forEach((slide,i)=>{
     const value=offset(i)+pan;
     slide.style.setProperty('--place',value);
     slide.style.setProperty('--distance',Math.min(1,Math.abs(value)));
   });
 }
 function select(next){
   const wasFocused=reel.contains(document.activeElement);
   index=wrap(next);
   slides.forEach((slide,i)=>{
     const side=offset(i),old=Number(slide.dataset.side);
     slide.classList.toggle('reposition',Math.abs(side-old)>half);
     slide.dataset.side=side;
     slide.inert=Math.abs(side)>1;
     slide.setAttribute('aria-current',String(!side));
     const action=side===0?'Start a color study with ':side<0?'Previous painting, ':'Next painting, ';
     slide.setAttribute('aria-label',action+paintings[i].title);
   });
   position();
   title.textContent=paintings[index].title;
   start.setAttribute('aria-label','Start a color study with '+paintings[index].title);
   gallery.querySelector('.sample-position').textContent='Painting '+(index+1)+' of '+count+'. ';
   onChange(index);
   if(wasFocused)slides[index].focus({preventScroll:true});
 }
 select(index);

 reel.addEventListener('click',event=>{
   if(dragged&&event.detail){event.preventDefault();return}
   const slide=event.target.closest('[data-sample]');
   if(!slide||slide.inert)return;
   const next=Number(slide.dataset.sample);
   if(next!==index)select(next);
   else start.click();
 });
 gallery.addEventListener('keydown',event=>{
   if(event.altKey||event.ctrlKey||event.metaKey||gesture)return;
   const commands={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:count-1};
   if(!Object.hasOwn(commands,event.key))return;
   event.preventDefault();
   select(commands[event.key]);
 });

 // Pointer capture starts only on a horizontal drag. Taps, vertical page
 // scrolling and two-finger zoom remain browser gestures.
 reel.addEventListener('pointerdown',event=>{
   if(!event.isPrimary||event.button!==0||gesture)return;
   dragged=false;
   gesture={id:event.pointerId,x:event.clientX,y:event.clientY,width:reel.clientWidth};
 });
 reel.addEventListener('pointermove',event=>{
   if(gesture?.id!==event.pointerId)return;
   const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
   if(!dragged){
     if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
     if(Math.abs(dy)>Math.abs(dx)){gesture=null;dragged=true;return}
     dragged=true;
     reel.setPointerCapture(event.pointerId);
     reel.classList.add('dragging');
   }
   position(Math.max(-1,Math.min(1,dx/(gesture.width*.55))));
 });
 function finish(event){
   // On touch, capture transfers from the painting button to the reel.
   // The button's bubbling loss of capture is not the end of the swipe.
   if(event.type==='lostpointercapture'&&event.target!==reel)return;
   if(gesture?.id!==event.pointerId)return;
   const {x,width}=gesture;
   gesture=null;
   if(!dragged)return;
   reel.classList.remove('dragging');
   const dx=event.clientX-x;
   const commit=event.type==='pointerup'&&Math.abs(dx)>=Math.min(68,width*.105);
   select(index-(commit?Math.sign(dx):0));
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])reel.addEventListener(type,finish);
 reel.addEventListener('pointerleave',event=>{
   if(gesture?.id===event.pointerId&&!dragged)gesture=null;
 });

 // A single trackpad gesture often delivers a long series of shrinking deltas.
 // Advance once per gesture and let a deliberate reversal take effect immediately.
 let total=0,last=0,direction=0,moved=false;
 gallery.addEventListener('wheel',event=>{
   if(event.ctrlKey||event.metaKey||event.altKey||gesture||event.defaultPrevented)return;
   const horizontal=Math.abs(event.deltaX)>Math.abs(event.deltaY);
   if(!horizontal&&document.documentElement.scrollHeight>innerHeight+1&&!reel.contains(event.target))return;
   const delta=(horizontal?event.deltaX:event.deltaY)*(event.deltaMode===1?18:event.deltaMode===2?reel.clientWidth:1);
   if(!delta)return;
   if(event.cancelable)event.preventDefault();
   const sign=Math.sign(delta),now=event.timeStamp;
   if(now-last>145||sign!==direction){total=0;moved=false}
   last=now;direction=sign;
   if(moved)return;
   total+=Math.abs(delta);
   if(total>=30){
     moved=true;
     select(index+sign);
   }
 },{passive:false});
}
