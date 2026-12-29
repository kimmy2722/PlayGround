(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  const startScreen = document.getElementById('startScreen');
  const completion = document.getElementById('completion');
  const actionLabel = document.getElementById('interactionText');
  const interaction = document.getElementById('interaction');
  const toast = document.getElementById('toast');
  const keys = new Set();
  const mapW = 14, mapH = 11;
  const world = Array.from({ length: mapH }, (_, y) => Array.from({ length: mapW }, (_, x) => (x === 0 || y === 0 || x === mapW - 1 || y === mapH - 1) ? 1 : 0));
  // Small wall returns give the apartment a lived-in kitchen nook without boxing in the player.
  [[8,1],[8,2],[8,3],[8,4],[8,5],[8,6],[8,7],[8,8]].forEach(([x,y]) => { if (y !== 4 && y !== 5) world[y][x] = 1; });
  [[8,1],[9,1],[10,1],[11,1],[12,1]].forEach(([x,y]) => world[y][x] = 1);
  const objects = [
    { id:'coffee', label:'Make a cup of coffee', name:'COFFEE NOOK', x:9.55,y:2.55, kind:'coffee', done:false, act:'Brew a fresh coffee' },
    { id:'breakfast', label:'Have a proper breakfast', name:'BREAKFAST TABLE', x:6.25,y:3.25, kind:'table', done:false, act:'Have some breakfast' },
    { id:'plant', label:'Water the little plant', name:'LITTLE GREEN FRIEND', x:3.35,y:4.15, kind:'plant', done:false, act:'Water the plant' },
    { id:'radio', label:'A little music', name:'OLD RADIO', x:3.05,y:6.35, kind:'radio', done:false, act:'Turn on the radio' },
    { id:'window', label:'Look outside', name:'MORNING WINDOW', x:6.0,y:1.55, kind:'window', done:false, act:'Take in the morning' },
    { id:'sofa', label:'Take a breather', name:'THE SOFA', x:4.65,y:7.35, kind:'sofa', done:false, act:'Take a quiet breather' },
    { id:'fridge', label:'Get a glass of water', name:'THE FRIDGE', x:11.2,y:2.25, kind:'fridge', done:false, act:'Pour a glass of water' }
  ];
  const player = { x:3.1, y:8.0, angle:-Math.PI/2, bob:0 };
  let width=0, height=0, focal=0, horizon=0, zBuffer=[];
  let started=false, lastTime=0, elapsed=0, gameMinutes=0, hunger=62, energy=78, mood=54, target=null, toastTimer=0, soundOn=false, audioCtx=null, dragging=false, lastX=0, lastY=0;
  const joystickMove={forward:0,side:0};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  function resize(){
    const dpr=Math.min(window.devicePixelRatio||1,1.15);
    width=Math.min(1100,Math.max(360,Math.floor(innerWidth*dpr))); height=Math.max(240,Math.floor(width*innerHeight/innerWidth));
    canvas.width=width; canvas.height=height; canvas.style.width=innerWidth+'px'; canvas.style.height=innerHeight+'px';
    focal=width*.72; horizon=height*.47;
    zBuffer=new Float32Array(width);
  }
  window.addEventListener('resize',resize); resize();

  function wallColor(side, hitX, hitY, dist){
    let c;
    if (hitY < 1.08) c=[196,179,147];
    else c=[205,192,166];
    const shade=(side?0.76:1)*(1-clamp(dist/14,0,.37));
    const seam=(Math.floor((side?hitX:hitY)*2.1)%2===0)?.96:1;
    const mortar=(Math.abs((side?hitX:hitY)*2.1-Math.round((side?hitX:hitY)*2.1))<.035)?.82:1;
    return `rgb(${Math.floor(c[0]*shade*seam*mortar)},${Math.floor(c[1]*shade*seam*mortar)},${Math.floor(c[2]*shade*seam*mortar)})`;
  }
  function castWalls(){
    const dirX=Math.cos(player.angle), dirY=Math.sin(player.angle), planeX=-dirY*.66, planeY=dirX*.66;
    const stripe=Math.max(1,Math.floor(width/850));
    for(let x=0;x<width;x+=stripe){
      const cameraX=2*x/width-1, rayX=dirX+planeX*cameraX, rayY=dirY+planeY*cameraX;
      let mapX=Math.floor(player.x), mapY=Math.floor(player.y);
      const deltaX=Math.abs(1/(rayX||.00001)), deltaY=Math.abs(1/(rayY||.00001));
      let stepX,stepY,sideX,sideY;
      if(rayX<0){stepX=-1;sideX=(player.x-mapX)*deltaX}else{stepX=1;sideX=(mapX+1-player.x)*deltaX}
      if(rayY<0){stepY=-1;sideY=(player.y-mapY)*deltaY}else{stepY=1;sideY=(mapY+1-player.y)*deltaY}
      let side=0, hit=false, safety=0;
      while(!hit && safety++<40){if(sideX<sideY){sideX+=deltaX;mapX+=stepX;side=0}else{sideY+=deltaY;mapY+=stepY;side=1}if(mapY<0||mapY>=mapH||mapX<0||mapX>=mapW||world[mapY][mapX])hit=true}
      let dist=side===0?sideX-deltaX:sideY-deltaY; dist=Math.max(.08,dist*Math.cos(Math.atan(cameraX*1.32)));
      zBuffer[x]=dist;
      const wallH=Math.min(height*2,focal/dist), top=Math.floor(horizon-wallH*.52), bottom=Math.floor(horizon+wallH*.48);
      let wallX=side===0?player.y+dist*rayY:player.x+dist*rayX; wallX-=Math.floor(wallX);
      ctx.fillStyle=wallColor(side,wallX,side===0?mapY:mapX,dist); ctx.fillRect(x,top,stripe+1,bottom-top);
      // sunlit skirting, broken by the vertical wall texture
      ctx.fillStyle=`rgba(237,218,180,${Math.max(0,.15-dist*.009)})`; ctx.fillRect(x,bottom-wallH*.075,stripe+1,Math.max(1,wallH*.018));
    }
    return {dirX,dirY,planeX,planeY};
  }
  function paintFloor(){
    const dirX=Math.cos(player.angle),dirY=Math.sin(player.angle),planeX=-dirY*.66,planeY=dirX*.66;
    const sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#b7b9aa');sky.addColorStop(.7,'#d7cdb5');sky.addColorStop(1,'#e1d5bc');
    ctx.fillStyle=sky;ctx.fillRect(0,0,width,horizon+2);
    ctx.fillStyle='#b9aa8d';ctx.fillRect(0,horizon,width,height-horizon);
    const step=Math.max(2,Math.floor(width/450));
    for(let y=Math.floor(horizon)+1;y<height;y+=3){
      const rowDist=(.5*focal)/(y-horizon);
      const leftX=player.x+rowDist*(dirX-planeX),leftY=player.y+rowDist*(dirY-planeY);
      const stepX=rowDist*2*planeX/width*step,stepY=rowDist*2*planeY/width*step;
      for(let x=0;x<width;x+=step){
        const wx=leftX+rowDist*2*planeX*x/width,wy=leftY+rowDist*2*planeY*x/width;
        let tone=((Math.floor(wx*2.15)+Math.floor(wy*2.15))%2===0)?0:7;
        const seamX=Math.abs(wx*2.15-Math.round(wx*2.15))<.035, seamY=Math.abs(wy*2.15-Math.round(wy*2.15))<.035;
        let shade=clamp(1.05-rowDist*.07,.3,1), r=(183+tone)*shade,g=(166+tone)*shade,b=(132+tone)*shade;
        if(seamX||seamY){r*=.83;g*=.82;b*=.8}
        const glow=Math.max(0,1-Math.hypot(wx-7,wy-1.6)*.14)*Math.max(0,1-rowDist*.08);
        r+=glow*18;g+=glow*17;b+=glow*12;
        ctx.fillStyle=`rgb(${r|0},${g|0},${b|0})`;ctx.fillRect(x,y,step,3);
      }
    }
    // soft wash of sunlight from the window
    const grd=ctx.createRadialGradient(width*.52,horizon,0,width*.52,horizon,width*.42);
    grd.addColorStop(0,'rgba(255,235,185,.15)');grd.addColorStop(1,'rgba(255,235,185,0)');ctx.fillStyle=grd;ctx.fillRect(0,horizon,width,height-horizon);
  }
  function rounded(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
  function drawObject(o,screenX,groundY,scale){
    const w=scale, h=scale*1.35, x=screenX-w/2, y=groundY-h;
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    // normalized object silhouette and warm, simple painted details
    if(o.kind==='coffee'){
      ctx.fillStyle='rgba(25,27,22,.20)';ctx.beginPath();ctx.ellipse(.5,.98,.46,.07,0,0,Math.PI*2);ctx.fill();
      rounded(.15,.43,.70,.48,.06,'#4e6259');rounded(.21,.5,.58,.34,.035,'#263b34');
      rounded(.26,.26,.48,.26,.05,'#b7a77e');rounded(.31,.30,.38,.18,.04,'#eee1c1');
      rounded(.39,.09,.22,.17,.04,'#33483e');ctx.fillStyle='#d5bc85';ctx.beginPath();ctx.arc(.5,.18,.035,0,7);ctx.fill();
      rounded(.39,.55,.22,.17,.035,'#e2d3b1');ctx.fillStyle='#9b7754';ctx.fillRect(.42,.58,.16,.09);ctx.strokeStyle='#e6d7b6';ctx.lineWidth=.025;ctx.beginPath();ctx.arc(.61,.63,.07,-1.2,1.2);ctx.stroke();
    }else if(o.kind==='table'){
      ctx.fillStyle='rgba(25,27,22,.2)';ctx.beginPath();ctx.ellipse(.5,.92,.49,.075,0,0,7);ctx.fill();
      ctx.fillStyle='#8b6445';ctx.fillRect(.1,.55,.8,.13);ctx.fillStyle='#694b37';ctx.fillRect(.18,.67,.07,.28);ctx.fillRect(.75,.67,.07,.28);
      rounded(.19,.41,.26,.15,.035,'#eee4c9');ctx.fillStyle='#c98565';ctx.beginPath();ctx.ellipse(.33,.47,.11,.075,0,0,7);ctx.fill();
      rounded(.55,.38,.22,.2,.08,'#d9b677');ctx.fillStyle='#70543b';ctx.fillRect(.59,.43,.14,.015);ctx.fillRect(.59,.47,.12,.015);
      rounded(.48,.38,.045,.18,.02,'#8eaa8b');
    }else if(o.kind==='plant'){
      ctx.fillStyle='rgba(25,27,22,.2)';ctx.beginPath();ctx.ellipse(.5,.95,.39,.07,0,0,7);ctx.fill();
      rounded(.31,.68,.38,.25,.04,'#b66f4c');ctx.fillStyle='#d18c66';ctx.fillRect(.32,.68,.36,.04);
      ctx.strokeStyle='#607c5f';ctx.lineWidth=.045;ctx.beginPath();ctx.moveTo(.5,.72);ctx.lineTo(.5,.26);ctx.moveTo(.48,.59);ctx.lineTo(.28,.39);ctx.moveTo(.52,.52);ctx.lineTo(.72,.31);ctx.moveTo(.49,.43);ctx.lineTo(.35,.22);ctx.stroke();
      [[.5,.25,.13,.09],[.28,.39,.15,.08],[.72,.31,.15,.08],[.35,.22,.13,.08],[.61,.46,.13,.07]].forEach(([a,b,c,d],i)=>{ctx.fillStyle=i%2?'#79966d':'#92a37b';ctx.beginPath();ctx.ellipse(a,b,c,d,i*.3,0,7);ctx.fill()});
    }else if(o.kind==='radio'){
      ctx.fillStyle='rgba(25,27,22,.2)';ctx.beginPath();ctx.ellipse(.5,.94,.44,.07,0,0,7);ctx.fill();rounded(.14,.46,.72,.44,.04,'#a8754f');rounded(.2,.52,.6,.31,.03,'#73543d');
      ctx.fillStyle='#c8aa77';ctx.beginPath();ctx.arc(.38,.66,.095,0,7);ctx.fill();ctx.strokeStyle='#d2bd8c';ctx.lineWidth=.015;ctx.beginPath();ctx.arc(.38,.66,.07,0,7);ctx.stroke();ctx.fillStyle='#d4bc8e';ctx.fillRect(.55,.58,.16,.035);ctx.fillRect(.55,.65,.16,.025);ctx.fillRect(.55,.71,.12,.025);ctx.fillStyle='#d29c62';ctx.beginPath();ctx.arc(.77,.57,.022,0,7);ctx.fill();
    }else if(o.kind==='window'){
      ctx.fillStyle='rgba(244,219,166,.4)';ctx.fillRect(.08,.02,.84,.9);ctx.fillStyle='#718b88';ctx.fillRect(.13,.07,.74,.77);ctx.fillStyle='#d6c69d';ctx.fillRect(.48,.07,.035,.77);ctx.fillRect(.13,.42,.74,.035);
      ctx.fillStyle='#a5aa88';ctx.fillRect(.15,.09,.7,.31);ctx.fillStyle='#c8b98e';ctx.beginPath();ctx.arc(.7,.23,.09,0,7);ctx.fill();ctx.fillStyle='#697f6c';ctx.fillRect(.15,.3,.7,.1);ctx.fillStyle='#e2d1af';ctx.fillRect(.04,.87,.92,.1);
    }else if(o.kind==='sofa'){
      ctx.fillStyle='rgba(25,27,22,.2)';ctx.beginPath();ctx.ellipse(.5,.94,.49,.07,0,0,7);ctx.fill();rounded(.08,.43,.84,.42,.1,'#61766b');rounded(.12,.3,.76,.35,.08,'#788b7b');rounded(.18,.34,.29,.26,.07,'#899780');rounded(.53,.34,.29,.26,.07,'#82917b');ctx.fillStyle='#cba97a';ctx.fillRect(.13,.8,.06,.17);ctx.fillRect(.81,.8,.06,.17);
    }else if(o.kind==='fridge'){
      ctx.fillStyle='rgba(25,27,22,.2)';ctx.beginPath();ctx.ellipse(.5,.97,.4,.06,0,0,7);ctx.fill();rounded(.16,.05,.68,.91,.035,'#d3d0c0');ctx.fillStyle='#b5b7a9';ctx.fillRect(.19,.1,.62,.05);ctx.fillStyle='#a0a397';ctx.fillRect(.68,.27,.025,.27);ctx.fillStyle='#e2dfd0';ctx.fillRect(.21,.51,.58,.025);
    }
    ctx.restore();
  }
  function drawSprites(camera){
    const sorted=objects.map(o=>({o,dist:Math.hypot(o.x-player.x,o.y-player.y)})).sort((a,b)=>b.dist-a.dist);
    const det=1/(camera.planeX*camera.dirY-camera.dirX*camera.planeY);
    for(const entry of sorted){const o=entry.o,dx=o.x-player.x,dy=o.y-player.y;
      const tx=det*(camera.dirY*dx-camera.dirX*dy),ty=det*(-camera.planeY*dx+camera.planeX*dy);
      if(ty<=.15)continue;
      const sx=Math.floor(width/2*(1+tx/ty)), scale=focal/ty*.76;
      if(sx < -scale || sx>width+scale)continue;
      const floorY=horizon+focal*.51/ty;
      const zi=clamp(sx|0,0,width-1);if(ty>zBuffer[zi]+.2)continue;
      ctx.globalAlpha=o.done&&['coffee','breakfast','plant'].includes(o.id)?.92:1;
      drawObject(o,sx,floorY,scale);ctx.globalAlpha=1;
      if(target===o){ctx.strokeStyle='rgba(229,200,146,.92)';ctx.lineWidth=Math.max(1,width/800);ctx.beginPath();ctx.arc(sx,floorY-scale*.7,scale*.56,0,Math.PI*2);ctx.stroke()}
    }
  }
  function findTarget(){
    let best=null,score=Infinity;
    for(const o of objects){const dx=o.x-player.x,dy=o.y-player.y,d=Math.hypot(dx,dy);if(d>1.75)continue;
      const aim=(dx*Math.cos(player.angle)+dy*Math.sin(player.angle))/d;
      if(aim<-.2)continue;const s=d+(1-aim)*.34;if(s<score){score=s;best=o}}
    return best;
  }
  function render(){
    paintFloor();const camera=castWalls();target=findTarget();drawSprites(camera);
    interaction.classList.toggle('visible',!!target&&started);
    if(target){actionLabel.textContent=target.act;document.getElementById('location').textContent=target.name}
    else {let area=player.x>8.5?'THE KITCHEN':player.y>6.2?'THE LIVING ROOM':player.y<2.8?'THE WINDOW NOOK':'YOUR APARTMENT';document.getElementById('location').textContent=area}
  }
  function move(dt){
    const forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+joystickMove.forward;
    const side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joystickMove.side;
    if(keys.has('q'))player.angle-=dt*1.7;if(keys.has('r'))player.angle+=dt*1.7;
    if(forward||side){const magnitude=Math.min(1,Math.hypot(forward,side));const normalizedForward=magnitude?forward/magnitude:0;const normalizedSide=magnitude?side/magnitude:0;const speed=2.55*dt*(keys.has('shift')?1.45:1)*magnitude;const vx=(Math.cos(player.angle)*normalizedForward+Math.cos(player.angle+Math.PI/2)*normalizedSide)*speed;const vy=(Math.sin(player.angle)*normalizedForward+Math.sin(player.angle+Math.PI/2)*normalizedSide)*speed;
      const radius=.20;if(!world[Math.floor(player.y)][Math.floor(player.x+vx+Math.sign(vx)*radius)])player.x+=vx;if(!world[Math.floor(player.y+vy+Math.sign(vy)*radius)][Math.floor(player.x)])player.y+=vy;player.bob+=dt*9;
    }
  }
  function useTarget(){if(!started)return;if(!target){showToast('Take your time. There’s no rush.');return}const o=target;
    if(o.id==='coffee'){hunger=Math.max(0,hunger-2);energy=Math.min(100,energy+14);mood=Math.min(100,mood+12);completeTask(o,'The kettle hums. That first sip is everything.');sound('coffee')}
    else if(o.id==='breakfast'){hunger=Math.max(8,hunger-42);energy=Math.min(100,energy+7);mood=Math.min(100,mood+13);completeTask(o,'A real breakfast. You feel a little more here.');sound('eat')}
    else if(o.id==='plant'){mood=Math.min(100,mood+19);completeTask(o,'A little drink for the little green friend.');sound('water')}
    else if(o.id==='radio'){mood=Math.min(100,mood+8);showToast('A soft song spills into the room.');sound('radio')}
    else if(o.id==='window'){mood=Math.min(100,mood+10);energy=Math.min(100,energy+3);showToast('The day looks gentle from here.');sound('chime')}
    else if(o.id==='sofa'){energy=Math.min(100,energy+9);mood=Math.min(100,mood+5);showToast('You take a moment. The world can wait.');sound('chime')}
    else if(o.id==='fridge'){hunger=Math.max(0,hunger-6);mood=Math.min(100,mood+3);showToast('Cold water. Exactly what you needed.');sound('water')}
    updateNeeds();
  }
  function completeTask(o,message){if(!o.done){o.done=true;const item=document.querySelector(`[data-quest="${o.id}"]`);if(item)item.classList.add('done');const n=objects.filter(v=>v.done&&['coffee','breakfast','plant'].includes(v.id)).length;document.getElementById('questProgress').style.width=(n/3*100)+'%';document.getElementById('questCount').textContent=`${n} of 3 little things`;showToast(message);if(n===3){setTimeout(()=>{document.getElementById('completionCopy').textContent=`You did it all by ${formatTime()} — and the day is still yours.`;completion.classList.remove('hidden')},1200)}}else showToast(message)}
  function updateNeeds(){[['hunger',hunger],['energy',energy],['mood',mood]].forEach(([n,v])=>{document.getElementById(n+'Value').textContent=Math.round(v)+'%';document.getElementById(n+'Bar').style.width=clamp(v,0,100)+'%'})}
  function showToast(message){toast.textContent=message;toast.classList.add('show');toastTimer=3.1}
  function formatTime(){let total=7*60+12+gameMinutes,h= Math.floor(total/60)%12||12,m=total%60;return `${h}:${String(m).padStart(2,'0')}`}
  function sound(type){if(!soundOn)return;try{audioCtx ||= new(window.AudioContext||window.webkitAudioContext)();const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.connect(gain);gain.connect(audioCtx.destination);osc.type='sine';osc.frequency.value=type==='coffee'?587:type==='eat'?392:type==='water'?660:494;gain.gain.setValueAtTime(.0001,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.045,audioCtx.currentTime+.03);gain.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+.35);osc.start();osc.stop(audioCtx.currentTime+.36)}catch(_){}}
  function loop(now){const dt=Math.min(.05,(now-lastTime)/1000||0);lastTime=now;if(started){move(dt);elapsed+=dt;if(elapsed>5){elapsed=0;gameMinutes++;hunger=Math.max(0,hunger-.22);energy=Math.max(0,energy-.12);updateNeeds();document.getElementById('clock').textContent=formatTime()}}if(toastTimer>0&&(toastTimer-=dt)<=0)toast.classList.remove('show');render();requestAnimationFrame(loop)}requestAnimationFrame(loop);

  function begin(){started=true;startScreen.classList.add('hidden');if(innerWidth>700&&canvas.requestPointerLock){try{canvas.requestPointerLock()}catch(_){}}canvas.focus?.()}
  document.getElementById('startBtn').addEventListener('click',begin);
  document.getElementById('keepGoing').addEventListener('click',()=>completion.classList.add('hidden'));
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys.add(k);if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='e'||k===' ')useTarget();if(k==='escape'&&document.pointerLockElement)document.exitPointerLock()});
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('click',()=>{if(started&&innerWidth>700&&document.pointerLockElement!==canvas)canvas.requestPointerLock?.()});
  document.addEventListener('mousemove',e=>{if(started&&document.pointerLockElement===canvas)player.angle+=e.movementX*.0022});
  canvas.addEventListener('mousedown',e=>{if(innerWidth<=700){dragging=true;lastX=e.clientX}});window.addEventListener('mouseup',()=>dragging=false);window.addEventListener('mousemove',e=>{if(dragging){player.angle+=(e.clientX-lastX)*.006;lastX=e.clientX}});
  canvas.addEventListener('touchstart',e=>{const t=e.touches[0];lastX=t.clientX;lastY=t.clientY},{passive:true});canvas.addEventListener('touchmove',e=>{if(!started)return;const t=e.touches[0],dx=t.clientX-lastX;player.angle+=dx*.008;lastX=t.clientX;lastY=t.clientY},{passive:true});
  const joystick=document.getElementById('joystick');
  const joystickKnob=document.getElementById('joystickKnob');
  let joystickPointer=null;
  function updateJoystick(e){
    if(!joystick)return;
    const rect=joystick.getBoundingClientRect();
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    let dx=e.clientX-cx,dy=e.clientY-cy;
    const max=Math.max(8,rect.width*.31),distance=Math.hypot(dx,dy);
    if(distance>max){dx=dx/distance*max;dy=dy/distance*max}
    joystickKnob.style.transform=`translate(${dx}px,${dy}px)`;
    joystickMove.side=clamp(dx/max,-1,1);
    joystickMove.forward=clamp(-dy/max,-1,1);
  }
  function releaseJoystick(e){
    if(joystickPointer!==null&&e&&e.pointerId!==joystickPointer)return;
    joystickPointer=null;joystickMove.forward=0;joystickMove.side=0;joystickKnob.style.transform='translate(0,0)';
  }
  joystick?.addEventListener('pointerdown',e=>{e.preventDefault();joystickPointer=e.pointerId;joystick.setPointerCapture?.(e.pointerId);updateJoystick(e)});
  joystick?.addEventListener('pointermove',e=>{if(e.pointerId===joystickPointer)updateJoystick(e)});
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>joystick?.addEventListener(ev,releaseJoystick));
  document.getElementById('mobileAction').addEventListener('pointerdown',e=>{e.preventDefault();useTarget()});
  document.getElementById('soundBtn').addEventListener('click',e=>{soundOn=!soundOn;e.currentTarget.textContent=soundOn?'♪':'♫';e.currentTarget.style.color=soundOn?'#e4bf82':'';if(soundOn)sound('chime')});
  completion.classList.add('hidden');
})();
