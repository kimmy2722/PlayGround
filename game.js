
// Store and neighborhood
box(28,-.12,-31,16,.3,12,'#ded6c4');
box(28,0,-31,15.2,.12,11.2,'#b9ad96');
box(28,0,-36.7,15,.3,0.35,'#f1ede3',true);
box(21,0,-31,.35,3.8,11.2,'#8d9b83',true);
box(35,0,-31,.35,3.8,11.2,'#8d9b83',true);
box(28,3.55,-31,14.2,.35,11.2,'#6e7f70');
box(28,0,-36.5,5.2,3.1,.18,'#98b7b4');
box(28,1.65,-36.38,4.6,2.4,.08,'#8db2b0',false,{roughness:.25,transparent:true,opacity:.55});
box(24.8,.1,-25.2,2.3,.05,8,'#bda97f');
box(31.2,.1,-25.2,2.3,.05,8,'#bda97f');
for(let i=0;i<5;i++) box(23.2+i*2.4,.82,-28,1.7,.16,.55,'#6f7658');
item('shop','Visit the corner store','Buy groceries and supplies',28,1,-35.7,3.1);

// Compact drivable car
const car=new THREE.Group();
scene.add(car);
function carBox(x,y,z,w,h,d,c){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;car.add(m);return m}
carBox(0,.55,0,3.4,.75,6.1,'#b86f56');
carBox(0,1.28,-.15,2.85,1.05,3.35,'#9ab0ac');
carBox(0,1.38,-1.86,2.9,.16,.08,'#dce4dc');
for(const x of [-1.7,1.7]) for(const z of [-2,2]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.38,14),mat('#3d4541'));w.rotation.z=Math.PI/2;w.position.set(x,.42,z);w.castShadow=true;car.add(w)}
car.position.set(-7,.03,-14);car.rotation.y=Math.PI;

// Movement and world state
const state={started:false,shop:false,money:40,hunger:76,energy:82,fun:64,minute:495,car:false,inventory:{},lookX:0,lookY:0};
const player={pos:new THREE.Vector3(0,1.65,-10),yaw:0,pitch:0};
const keys={};
let nearest=null,walkStep=0,last=performance.now();

function el(id){return document.querySelector(id)}
function updateHUD(){
  el('#money').textContent=state.money;el('#shopMoney').textContent='$'+state.money;
  for(const k of ['hunger','energy','fun']){const v=Math.max(0,Math.min(100,Math.round(state[k])));el('#'+k+'N').textContent=v+'%';el('#'+k+'B').style.width=v+'%'}
  const h=Math.floor(state.minute/60)%24,m=state.minute%60;el('#clock').textContent=(h%12||12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM');
  el('#mood').textContent=state.fun>75?'Feeling bright':state.energy<25?'Running low':state.hunger<25?'Peckish':'Doing well';
  const names=Object.keys(state.inventory);el('#bagcount').textContent=names.length?names.map(n=>n+' ×'+state.inventory[n]).join(', '):'empty';
}
function toast(text){const t=el('#toast');t.textContent=text;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),1800)}

el('#start').addEventListener('click',()=>{el('#intro').classList.add('hide');state.started=true;renderer.domElement.requestPointerLock?.();toast('Welcome home');});

addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')interact();if(e.key==='Escape')closeShop();if(/^[1-3]$/.test(e.key))eat(Number(e.key)-1);});
addEventListener('keyup',e=>{keys[e.key.toLower]=false});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){player.yaw-=e.movementX*.0022;player.pitch-=e.movementY*.0020;player.pitch=Math.max(-1.25,Math.min(1.25,player.pitch))}});
renderer.domElement.addEventListener('click',()=>{if(state.started&&!state.shop&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.()});

for(const b of document.querySelectorAll('[data-key]')){const k=b.dataset.key;const press=on=>{keys[k]=on;e.preventDefault()};b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);press(true)});b.addEventListener('pointerup',()=>press(false));b.addEventListener('pointercancel',()=>press(false));}
el('#mact').addEventListener('click',interact);

function insideHome(p){return p.x>-5.75&&p.x<5.75&&p.z>-4.75&&p.z<4.75}
function blocked(p){for(const c of colliders){if(p.x+c.w/2>c.x-c.w/2&&p.x-c.w/2<c.x+c.w/2&&p.z+c.d/2>c.z-c.d/2&&p.z-c.d/2<c.z+c.d/2)return true}return false}
function moveEntity(pos,dx,dz){const nx=new THREE.Vector3(pos.x+dx,pos.y,pos.z);if(!blocked(nx))pos.x=nx.x;const nz=new THREE.Vector3(pos.x,pos.y,pos.z+dz);if(!blocked(nz))pos.z=nz.z}

const products=[['Apple','A crisp little snack','2','🍎','apple',12],['Toast','Warm, simple comfort','5','🍞','toast',24],['Soda','Something bubbly','4','🥤','soda',18],['Flowers','A brighter shelf','8','🌼','flowers',0],['Coffee','A late-start lifesaver','6','☕','coffee',0],['Soup','A cozy bowl','7','🥣','soup',28]];
function renderShop(){const p=el('#products');p.innerHTML='';for(const [title,sub,price,icon,key,hunger] of products){const d=document.createElement('div');d.className='product';d.innerHTML=`<span>${icon}</span><b>${title}</b><small>${sub} · $${price}</small><button>Buy</button>`;d.querySelector('button').addEventListener('click',()=>buy(key,title,price,hunger));p.appendChild(d)}}
function buy(key,title,price,hunger){if(state.money<Number(price)){toast('Not enough money');return}state.money-=Number(price);state.inventory[key]=(state.inventory[key]||0)+1;updateHUD();toast(title+' added to your bag')}
function openShop(){state.shop=true;el('#shop').classList.remove('hide');document.exitPointerLock?.();renderShop();updateHUD()}
function closeShop(){if(!state.shop)return;state.shop=false;el('#shop').classList.add('hide');toast('Back outside')}

function eat(index){const keysOwned=Object.keys(state.inventory).filter(k=>k!=='flowers'&&k!=='coffee');if(!keysOwned.length){toast('Your bag is empty');return}const key=keysOwned[Math.min(index,keysOwned.length-1)];state.inventory[key]--;if(state.inventory[key]<=0)delete state.inventory[key];const boosts={apple:18,toast:24,soda:10,coffee:12,soup:28};state.hunger=Math.min(100,state.hunger+(boosts[key]||12));state.fun=Math.min(100,state.fun+3);updateHUD();toast('Enjoyed '+key)}

function interact(){if(!state.started||state.shop)return;const r=nearest;if(!r)return;const id=r.id;
  if(id==='door'){player.pos.set(0,1.65,-7);toast('You stepped outside');state.fun=Math.min(100,state.fun+2)}
  else if(id==='bed'){state.energy=Math.min(100,state.energy+46);state.hunger=Math.max(0,state.hunger-8);state.minute+=300;toast('A long, cozy rest');}
  else if(id==='fridge'){state.hunger=Math.min(100,state.hunger+18);toast('A snack from the fridge')}
  else if(id==='sofa'){state.fun=Math.min(100,state.fun+20);state.energy=Math.min(100,state.energy+5);toast('Sat back for a moment')}
  else if(id==='sink'){state.fun=Math.min(100,state.fun+4);toast('Refreshed')}
  else if(id==='shop'){openShop()} 
  updateHUD();
}

function animate(now){requestAnimationFrame(animate);const dt=Math.min(.05,(now-last)/1000);last=now;if(state.started&&!state.shop){
  const active=state.car?car:player.pos;
  let f=(keys.w?1:0)-(keys.s?1:0),s=(keys.d?1:0)-(keys.a?1:0);let speed=state.car?12:5.2;
  if(state.car){const turn=(keys.a?1:0)-(keys.d?1:0);car.rotation.y+=turn*dt*1.45*(f||.35);const advance=f*speed*dt;moveEntity(car,Math.sin(car.rotation.y)*advance,Math.cos(car.rotation.y)*advance)}
  else{const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);moveEntity(player,(sin*f+cos*s)*speed*dt,(cos*f-sin*s)*speed*dt);walkStep+=((Math.abs(f)+Math.abs(s))>0?dt*7:0)}
  state.minute+=dt*.9;state.hunger=Math.max(0,state.hunger-dt*.12);state.energy=Math.max(0,state.energy-dt*.07);state.fun=Math.max(0,state.fun-dt*.025);
  nearest=null;let best=999;
  for(const it of items){let d=it.pos.distanceTo(active);if(d<it.range&&d<best){best=d;nearest=it}}
  if(!state.car&&player.pos.z<-4.7&&player.pos.z>-5.7&&Math.abs(player.pos.x)<1.3){nearest={id:'door',title:'Step outside'}}
  if(!state.car&&player.pos.distanceTo(car.position)<3){if(nearest===null||player.pos.distanceTo(car.position)<best){nearest={id:'car',title:'Use the car'}}}
  const hint=el('#hint');if(nearest){hint.textContent='E · '+nearest.title;hint.classList.add('show')}else hint.classList.remove('show');
  updateHUD();
}
if(!state.car){camera.position.copy(player.pos);camera.position.y=1.65+(Math.sin(walkStep)*.035);camera.rotation.set(player.pitch,player.yaw,0)}else{camera.position.set(car.position.x-Math.sin(car.rotation.y)*8,5.2,car.position.z-Math.cos(car.rotation.y)*8);camera.lookAt(car.position.x,1,car.position.z)}
// car interaction via nearest override
if(nearest&&nearest.id==='car'){el('#hint').textContent='E · Drive the car'}
// patch interaction for car
const originalInteract=interact;
// Keep current function behavior and add car handling before door
renderer.setAnimationLoop(animate);}

// Replace no-op car interaction by wrapping
const baseInteract=interact;
interact=function(){if(nearest?.id==='car'){state.car=!state.car;if(state.car){document.exitPointerLock?.();toast('You are driving · WASD')}else{player.pos.set(car.position.x,1.65,car.position.z+2);toast('Parked the car')}updateHUD();return}baseInteract()}

renderShop();updateHUD();