(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const easeOut = 'cubic-bezier(.23,1,.32,1)';
  const modelViews = [
    {make:'Chevrolet',title:'Corvette',suffix:'C7',kind:'Спорткар',copy:'Два места. Восемь цилиндров. Дорога на двоих.',price:'18 000 ₽',url:'corvette-c7.html'},
    {make:'BMW M',title:'BMW',suffix:'M4',kind:'Купе',copy:'Купе с рядной «шестёркой» для выходных за городом.',price:'16 000 ₽',url:'bmw-m4.html'},
    {make:'Range Rover',title:'Range Rover',suffix:'Sport',kind:'SUV',copy:'Высокая посадка и место для всего, что хочется взять с собой.',price:'21 000 ₽',url:'range-rover-sport.html'}
  ];
  function buildShowroom(viewer) {
    const images = [...viewer.querySelectorAll('.show-image')];
    const tabs = [...viewer.querySelectorAll('[data-slide]')];
    const heading = viewer.querySelector('h1');
    const caption = viewer.querySelector('.show-caption');
    let active = 0;
    let wipe = null;
    let gesture = null;
    let revision = 0;
    function select(index, direction, instant=false) {
      index = (index + images.length) % images.length;
      if (index === active) return;
      const previous = active;
      active = index;
      const version = ++revision;
      wipe?.cancel();
      const model = modelViews[active];
      viewer.dataset.current = String(active);
      const fields = {make:model.make,title:model.title,suffix:model.suffix,kind:model.kind,copy:model.copy,rate:model.price};
      for (const [id,value] of Object.entries(fields)) viewer.querySelector('#show-'+id).textContent=value;
      viewer.querySelector('#show-link').href = model.url;
      viewer.querySelector('#show-count').textContent = String(active+1).padStart(2,'0')+' / 03';
      tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===active)));
      images.forEach((img,i)=>{
        img.hidden = i!==active && i!==previous;
        img.classList.toggle('is-front',i===active);
      });
      if (reduced.matches || instant || !Element.prototype.animate) {
        images[previous].hidden=true;
        return;
      }
      for (const image of images) image.getAnimations().forEach(animation=>animation.cancel());
      images[previous].animate([{transform:'none'},{transform:'translateX('+(-3*direction)+'%) scale(1.055)'}],{duration:500,easing:easeOut});
      const crop = direction>0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      wipe = images[active].animate([{clipPath:crop,transform:'scale(1.035)'},{clipPath:'inset(0)',transform:'scale(1)'}],{duration:500,easing:easeOut});
      wipe.onfinish=()=>{if(version===revision)images[previous].hidden=true;};
      for (const element of [heading,caption]) {
        element.getAnimations().forEach(animation=>animation.cancel());
        element.animate([{opacity:.15,transform:'translateX('+direction*14+'px)'},{opacity:1,transform:'none'}],{duration:280,easing:easeOut});
      }
    }
    tabs.forEach((tab,i)=>tab.addEventListener('click',event=>select(i,i>active ? 1 : -1,event.detail===0)));
    viewer.querySelector('#show-prev').addEventListener('click',event=>select(active-1,-1,event.detail===0));
    viewer.querySelector('#show-next').addEventListener('click',event=>select(active+1,1,event.detail===0));
    viewer.addEventListener('keydown',event=>{
      if(event.key!=='ArrowLeft' && event.key!=='ArrowRight')return;
      event.preventDefault();
      const direction=event.key==='ArrowRight' ? 1 : -1;
      select(active+direction,direction,true);
    });
    viewer.addEventListener('pointerdown',event=>{
      if(!event.isPrimary || event.button!==0 || event.target.closest('button,a'))return;
      gesture={id:event.pointerId,x:event.clientX,y:event.clientY};
      viewer.setPointerCapture(event.pointerId);
    });
    viewer.addEventListener('pointercancel',()=>{gesture=null;});
    viewer.addEventListener('pointerup',event=>{
      if(!gesture || event.pointerId!==gesture.id)return;
      const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
      gesture=null;
      if(Math.abs(dx)>=45 && Math.abs(dx)>Math.abs(dy)*1.3) {
        const direction=dx<0 ? 1 : -1;
        select(active+direction,direction);
      }
    });
    const maximize=document.createElement('button');
    maximize.type='button';
    maximize.className='expand-view';
    maximize.setAttribute('aria-label','Развернуть шоурум на весь экран');
    maximize.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>';
    if(viewer.requestFullscreen && document.fullscreenEnabled) {
      viewer.querySelector('.show-step').append(maximize);
      maximize.addEventListener('click',async()=>{
        try {
          if(document.fullscreenElement===viewer)await document.exitFullscreen();
          else await viewer.requestFullscreen();
        } catch { viewer.focus(); }
      });
      document.addEventListener('fullscreenchange',()=>{
        maximize.setAttribute('aria-label',document.fullscreenElement===viewer?'Выйти из полноэкранного режима':'Развернуть шоурум на весь экран');
      });
    }
  }
  function bindModelCamera(head) {
    const exterior=head.querySelector('.exterior-shot');
    const interior=head.querySelector('.cabin-shot');
    const tabs=[...head.querySelectorAll('[data-view]')];
    tabs.forEach((tab,i)=>tab.addEventListener('click',event=>{
      if(tab.getAttribute('aria-pressed')==='true')return;
      tabs.forEach(button=>button.setAttribute('aria-pressed',String(button===tab)));
      exterior.hidden=i!==0;
      interior.hidden=i!==1;
      const shot=i===0 ? exterior : interior;
      if(!reduced.matches && event.detail!==0)shot.animate([{opacity:.4,transform:'scale(1.025)'},{opacity:1,transform:'scale(1)'}],{duration:280,easing:easeOut});
    }));
  }
  const cabinDetails = {
    'corvette-c7':[[42,71,'Рулевое колесо','Компактный руль с эмблемой Corvette перед водительским креслом.'],[62,62,'Центральная консоль','Блок мультимедиа и климатические клавиши повёрнуты к водителю.']],
    'bmw-m4':[[69,39,'Рулевое колесо','Трёхспицевый руль и приборы собраны в одной зоне.'],[46,63,'Селектор','Рычаг на центральном тоннеле находится между передними креслами.']],
    'range-rover-sport':[[47,38,'Центральный экран','Экран встроен между центральными дефлекторами и блоком климат-контроля.'],[54,71,'Центральный тоннель','Селектор и органы управления расположены между передними креслами.']]
  };
  function bindCabin(figure) {
    const points=cabinDetails[document.body.dataset.page];
    if(!points)return;
    const image=figure.querySelector('img');
    const stage=document.createElement('div');
    stage.className='inspection';
    image.before(stage);
    stage.append(image);
    const panel=document.createElement('div');
    panel.className='inspection-detail';
    panel.innerHTML='<div class="detail-loupe" aria-hidden="true"></div><div><h3></h3><p></p></div>';
    figure.querySelector('figcaption').before(panel);
    const loupe=panel.querySelector('.detail-loupe');
    loupe.style.backgroundImage='url("'+image.getAttribute('src')+'")';
    const pins=points.map(([x,y,title],i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='feature-pin';
      button.setAttribute('aria-label',title);
      button.textContent='+';
      button.style.left=x+'%';
      button.style.top=y+'%';
      button.addEventListener('click',()=>select(i));
      stage.append(button);
      return button;
    });
    function select(i) {
      const [x,y,title,text]=points[i];
      pins.forEach((pin,index)=>pin.setAttribute('aria-pressed',String(i===index)));
      loupe.style.backgroundPosition=x+'% '+y+'%';
      panel.querySelector('h3').textContent=title;
      panel.querySelector('p').textContent=text;
    }
    select(0);
  }
  function trace(book) {
    const line=book.querySelector('.map-progress');
    const cursor=book.querySelector('.map-cursor');
    const pins=[...book.querySelectorAll('.map-stop')];
    const buttons=[...book.querySelectorAll('[data-waypoint]')];
    const length=line.getTotalLength();
    const stops=pins.map(pin=>{
      const x=Number(pin.getAttribute('cx')),y=Number(pin.getAttribute('cy'));
      // Locate the stop on the polyline. Sampling also works when a drawn route has bends.
      let nearest=0,best=Infinity;
      for(let i=0;i<=200;i++){
        const point=line.getPointAtLength(length*i/200);
        const delta=Math.hypot(point.x-x,point.y-y);
        if(delta<best){best=delta;nearest=i/200;}
      }
      return nearest;
    });
    let position=0;
    let frame=0;
    function paint(progress) {
      position=progress;
      line.style.strokeDashoffset=String(100-progress*100);
      const point=line.getPointAtLength(progress*length);
      cursor.setAttribute('cx',String(point.x));cursor.setAttribute('cy',String(point.y));
    }
    buttons.forEach((button,i)=>button.addEventListener('click',event=>{
      cancelAnimationFrame(frame);
      buttons.forEach((tab,index)=>tab.setAttribute('aria-pressed',String(index===i)));
      book.querySelector('.stop-description').textContent=button.dataset.note;
      const from=position,to=stops[i];
      if(reduced.matches || event.detail===0){paint(to);return;}
      const start=performance.now();
      function tick(time){
        const part=Math.min(1,(time-start)/500);
        paint(from+(to-from)*(1-(1-part)**3));
        if(part<1)frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }));
    paint(0);
  }
  const indexStops = {
    short:[['Москва','Выезд из Москвы на запад.',0],['Новая Рига','Дорога к Звенигороду.',.48],['Звенигород','Городок, монастырь и прогулка у реки.',1]],
    long:[['Москва','Утренний выезд из Москвы.',0],['Владимир','Первая остановка для обеда и прогулки.',.61],['Суздаль','Кремль и второй день на берегах Каменки.',1]]
  };
  function setupSelector() {
    const holder=document.querySelector('.index-stops');
    if(!holder)return;
    const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
    dot.setAttribute('r','9');dot.classList.add('map-cursor');
    document.querySelector('.route-map').append(dot);
    const track=document.querySelector('#track');
    const full=track.cloneNode(false);
    full.removeAttribute('id');
    full.setAttribute('stroke','#5e7258');
    track.before(full);
    let frame=0;
    function update(key){
      cancelAnimationFrame(frame);
      full.setAttribute('d',track.getAttribute('d'));
      track.setAttribute('pathLength','100');
      track.style.strokeDasharray='100';
      const stops=indexStops[key];
      const length=track.getTotalLength();
      let progress=0;
      holder.replaceChildren();
      function paint(part){
        progress=part;
        track.style.strokeDashoffset=String(100-part*100);
        const pos=track.getPointAtLength(length*part);
        dot.setAttribute('cx',String(pos.x));dot.setAttribute('cy',String(pos.y));
      }
      function show(i,animate){
        cancelAnimationFrame(frame);
        document.querySelector('#index-stop-note').textContent=stops[i][1];
        [...holder.children].forEach((tab,n)=>tab.setAttribute('aria-pressed',String(i===n)));
        const from=progress,to=stops[i][2];
        if(!animate || reduced.matches){paint(to);return;}
        const start=performance.now();
        function tick(time){
          const part=Math.min(1,(time-start)/400);
          paint(from+(to-from)*(1-(1-part)**3));
          if(part<1)frame=requestAnimationFrame(tick);
        }
        frame=requestAnimationFrame(tick);
      }
      stops.forEach(([label],i)=>{
        const tab=document.createElement('button');
        tab.type='button';tab.textContent=label;
        tab.addEventListener('click',event=>show(i,event.detail!==0));
        holder.append(tab);
      });
      show(stops.length-1,true);
    }
    document.querySelectorAll('[data-route]').forEach(tab=>tab.addEventListener('click',()=>update(tab.dataset.route)));
    update(document.querySelector('[data-route][aria-pressed=true]').dataset.route);
  }
  const showroom=document.querySelector('.showroom');
  if(showroom)buildShowroom(showroom);
  const model=document.querySelector('.product-head');
  if(model)bindModelCamera(model);
  const cabin=document.querySelector('.interior-spread');
  if(cabin)bindCabin(cabin);
  document.querySelectorAll('[data-roadbook]').forEach(trace);
  setupSelector();
})();


