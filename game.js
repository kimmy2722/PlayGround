const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],KEY='secondSundaySave_v1';
const fresh=()=>({money:1240,earned:0,needs:{Hunger:78,Thirst:72,Energy:86,Hygiene:68,Mood:76,Health:94},minute:495,day:12,mode:'town',position:{x:470,y:385},inventory:['Canvas tote','Phone','House keys'],groceries:[],goals:{breakfast:false,meet:false,job:false},completed:0,zoom:1});
let state;try{state={...fresh(),...JSON.parse(localStorage.getItem(KEY))};state.needs={...fresh().needs,...state.needs}}catch{state=fresh()}
let toastTimer;const save=()=>localStorage.setItem(KEY,JSON.stringify(state));
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('show'),2100)}
function money(n){state.money+=n;if(n>0)state.earned+=n;renderStats();save()}
function advance(h=.25){state.minute+=Math.round(h*60);if(state.minute>=1440){state.minute-=1440;state.day++;state.goals={breakfast:false,meet:false,job:false};toast('A new day in Willowbrook ☀')}for(const [k,d] of Object.entries({Hunger:9,Thirst:12,Energy:5,Hygiene:2,Mood:1.6}))state.needs[k]=Math.max(0,state.needs[k]-d*h);renderStats();renderClock();save()}
function reward(k,label){if(!state.goals[k]){state.goals[k]=true;state.completed++;money(20);toast(`Little goal done: ${label} · +$20`)}renderGoals()}
function renderClock(){const h=Math.floor(state.minute/60);$('#clock').textContent=`${String(h).padStart(2,'0')}:${String(state.minute%60).padStart(2,'0')}`;$('#period').textContent=h<12?'MORNING':h<17?'AFTERNOON':h<21?'EVENING':'NIGHT';$('#dateLabel').textContent=`Monday · Spring ${state.day}`}
function renderStats(){$('#needsGrid').innerHTML=Object.entries(state.needs).map(([k,v])=>`<div class="need"><div class="need-head"><span class="need-name"><span class="need-emoji">${({Hunger:'◒',Thirst:'♧',Energy:'☾',Hygiene:'✧',Mood:'♡',Health:'✚'})[k]}</span>${k}</span><span class="need-value">${Math.round(v)}%</span></div><div class="meter"><i class="${v<30?'low':''}" style="width:${v}%"></i></div></div>`).join('');$('#money').textContent=`$${state.money.toLocaleString()}`;$('#moneyChange').textContent=`+ $${state.earned} today`}
function renderGoals(){const g=[['breakfast','Have a proper breakfast'],['meet','Say hello to a neighbor'],['job','Put in a little work']];$('#goalsList').innerHTML=g.map(([k,t])=>`<div class="goal ${state.goals[k]?'done':''}"><span class="goal-check">${state.goals[k]?'✓':''}</span><span class="goal-text">${t}</span><span class="goal-reward">${state.goals[k]?'DONE':'+ $20'}</span></div>`).join('');$('#goalCount').textContent=`${Object.values(state.goals).filter(Boolean).length} / 3`}
function quick(){const a=state.mode==='home'?[['bed','☾','Sleep'],['kitchen','♨','Make breakfast'],['shower','♧','Freshen up'],['computer','⌘','Use computer'],['tv','▻','Watch TV'],['sofa','⌑','Take a breather'],['clean','✧','Tidy up']]:[['market','▤','Visit market'],['cafe','☕','Little Cup café'],['work','▧','Willow & Co. job'],['park','♧','Maple Park'],['neighbors','♡','Meet a neighbor'],['travel','⌖','Go somewhere']];$('#quickActions').innerHTML=a.map(([k,i,t])=>`<button class="quick-action" data-action="${k}"><span class="qa-icon">${i}</span>${t}</button>`).join('')}
function setMode(m){state.mode=m;let home=m==='home';$('#sceneEyebrow').textContent=home?'YOUR LITTLE HOME':'YOUR NEIGHBORHOOD';$('#sceneTitle').textContent=home?'A slow start at home':'A slow start in Willowbrook';$('#sceneSubtitle').textContent=home?'A space that’s all yours. Make it feel like home.':'The day is yours. Where will it take you?';$('#sceneBadgeText').textContent=home?'WILLOWBROOK · YOUR HOME':'WILLOWBROOK · RESIDENTIAL';$('#locationName').textContent=home?'Your cottage':'Willowbrook Lane';$('#locationDetail').textContent=home?'A sunny little place on Maple Street':'A friendly little neighborhood';$('#sceneSwitch').innerHTML=home?'<span>⌖</span> <b>Outside</b><small>CHANGE VIEW⌄</small>':'<span>⌂</span> <b>My home</b><small>CHANGE VIEW⌄</small>';draw();quick();save()}
function draw(){const s=$('#worldScene');s.innerHTML=state.mode==='home'?homeSvg():townSvg();s.style.transform=`scale(${state.zoom})`;const p=s.querySelector('#player');p?.setAttribute('transform',`translate(${state.position.x} ${state.position.y})`);s.onclick=e=>{const a=e.target.closest('[data-action]');if(a){act(a.dataset.action);return}const pt=s.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(s.getScreenCTM().inverse());state.position={x:Math.max(30,Math.min(970,q.x)),y:Math.max(90,Math.min(525,q.y))};p?.setAttribute('transform',`translate(${state.position.x} ${state.position.y})`);advance(.03)}}
const avatar=`<g id="player"><ellipse cy="19" rx="11" ry="5" fill="#40523c44"/><path d="M-7 4h14l4 14h-22z" fill="#d07c5f"/><circle cy="-4" r="8" fill="#e9b18f"/><path d="M-8-7q1-12 9-9 10 1 8 12l-4-4-9 2z" fill="#60483d"/><circle cy="-25" r="15" fill="#ffffffd9"/><text y="-21" text-anchor="middle" fill="#67866e" font-size="10" font-weight="bold">M</text><path d="M-4 18l-3 9m11-9 3 9" stroke="#455b50" stroke-width="3" stroke-linecap="round"/></g>`;
function townSvg(){return `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#b9d4db"/><stop offset="1" stop-color="#e1e9d8"/></linearGradient><linearGradient id="grass" x2="0" y2="1"><stop stop-color="#a8c397"/><stop offset="1" stop-color="#829f75"/><\/linearGradient><pattern id="bricks" width="24" height="16" patternUnits="userSpaceOnUse"><path d="M0 0H24M0 8H24M12 0V8M0 8V16" fill="none" stroke="#ffffff18"/></pattern></defs><rect width="1000" height="570" fill="url(#sky)"/><circle cx="820" cy="85" r="39" fill="#f5d992"/><path d="M0 205Q230 168 440 205T1000 192V570H0Z" fill="#bccda8"/><rect y="270" width="1000" height="300" fill="url(#grass)"/><path d="M0 423L1000 351V471L0 539Z" fill="#827f71"/><path d="M0 443L1000 371" stroke="#f2e7c2" stroke-width="4" stroke-dasharray="26 22"/><path d="M0 421L1000 349M0 540L1000 470" stroke="#f4f0dc" stroke-width="5"/><g class="hotspot" data-action="market" style="cursor:pointer"><path d="M58 199l102-78 102 78z" fill="#a96e58"/><path d="M84 215h152v101H84z" fill="#f1d8b7"/><path d="M84 215h152v101H84z" fill="url(#bricks)"/><rect x="99" y="242" width="35" height="36" rx="3" fill="#a7c7c7"/><rect x="184" y="236" width="37" height="80" fill="#72806a"/><rect x="140" y="227" width="38" height="19" rx="4" fill="#76977a"/><text x="160" y="241" text-anchor="middle" fill="white" font-size="9" font-weight="bold">MARKET</text></g><g class="hotspot" data-action="cafe" style="cursor:pointer"><path d="M321 185l94-66 94 66z" fill="#677f72"/><path d="M351 210h126v104H351z" fill="#f2dfc2"/><rect x="365" y="235" width="39" height="36" fill="#acd0cb"/><rect x="427" y="230" width="34" height="84" fill="#866c51"/><rect x="347" y="193" width="132" height="18" rx="3" fill="#bc7459"/><text x="413" y="206" fill="white" font-size="9" text-anchor="middle" font-weight="bold">THE LITTLE CUP</text></g><g class="hotspot" data-action="work" style="cursor:pointer"><path d="M700 161l108-88 110 88z" fill="#6d7f73"/><path d="M736 182h151v140H736z" fill="#d5ded2"/><rect x="757" y="198" width="42" height="42" fill="#9cc7c4"/><rect x="823" y="198" width="42" height="42" fill="#9cc7c4"/><rect x="797" y="261" width="35" height="61" fill="#88775f"/><rect x="758" y="171" width="110" height="17" rx="3" fill="#718d76"/><text x="813" y="183" fill="white" font-size="8" text-anchor="middle" font-weight="bold">WILLOW & CO.</text></g><g data-action="park" class="hotspot" style="cursor:pointer"><path d="M508 295q50-66 100 0v82H508z" fill="#689471"/><path d="M559 350h9v39h-9z" fill="#806c4f"/><path d="M542 384h43" stroke="#836e4d" stroke-width="5"/><text x="559" y="411" text-anchor="middle" fill="#47634b" font-size="10" font-weight="bold">MAPLE PARK</text></g><g fill="#70966d"><circle cx="34" cy="344" r="25"/><circle cx="950" cy="271" r="31"/><circle cx="293" cy="397" r="18"/><circle cx="632" cy="343" r="24"/></g><g transform="translate(${state.position.x} ${state.position.y})">${avatar}</g><g fill="#fff" opacity=".8"><path d="M622 115q4-14 17-11 7-16 21-7 10-2 12 10 14 2 10 12h-60z"/><path d="M276 91q4-11 15-8 7-13 18-6 10-2 12 9 12 2 8 10h-52z"/></g>`}
function homeSvg(){return `<defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="#f3e7d4"/><stop offset="1" stop-color="#e8d9c3"/></linearGradient><pattern id="floor" width="60" height="30" patternUnits="userSpaceOnUse"><path d="M0 0h60v30H0z" fill="#c89f76"/><path d="M0 0h60M0 30h60M30 0v30" stroke="#b68c64"/></pattern></defs><rect width="1000" height="570" fill="#ded9c8"/><path d="M80 48L503 22 924 75v360l-421 94L80 433Z" fill="url(#wall)" stroke="#d5c6ae" stroke-width="3"/><path d="M80 433l423 77 421-75v67l-421 65-423-64z" fill="url(#floor)"/><rect x="124" y="100" width="156" height="118" fill="#a8c7c6" stroke="#fff8e9" stroke-width="9"/><path d="M202 100v118M124 159h156" stroke="#fff8e9" stroke-width="6"/><path d="M125 221h157" stroke="#9b7557" stroke-width="7"/><g data-action="computer" class="hotspot" style="cursor:pointer"><rect x="350" y="149" width="109" height="130" rx="4" fill="#93a9a0"/><rect x="361" y="161" width="87" height="91" fill="#b5d1ce"/><path d="M354 260h104v10H354z" fill="#60766a"/></g><g data-action="tv" class="hotspot" style="cursor:pointer"><path d="M493 235l110-8v73l-110 9z" fill="#826d55"/><rect x="499" y="181" width="99" height="68" fill="#334941"/><path d="M506 187l85-3v53l-85 4z" fill="#91b2a1"/><path d="M537 246v17m25-18v17m-45 19h67" stroke="#765f49" stroke-width="5"/></g><g data-action="sofa" class="hotspot" style="cursor:pointer"><path d="M660 287q0-20 18-20h121q20 0 20 20v58H660z" fill="#80977f"/><path d="M646 301q0-14 13-14t13 14v43h-26zM788 301q0-14 13-14t13 14v43h-26z" fill="#708c74"/><path d="M660 341h159v14H660z" fill="#596f5c"/></g><g data-action="bed" class="hotspot" style="cursor:pointer"><path d="M115 315h221v107H115z" fill="#977e65"/><path d="M106 311q0-13 13-13h205q13 0 13 13v73H106z" fill="#f4f0e2"/><path d="M116 323h199v59H116z" fill="#8fa995"/><path d="M131 304q0-12 12-12h63q11 0 11 12v18h-86zM222 304q0-12 12-12h62q12 0 12 12v18h-86z" fill="#fffcf0"/></g><g data-action="kitchen" class="hotspot" style="cursor:pointer"><path d="M721 104h164v120H721z" fill="#f5f0e2"/><path d="M721 193h165v33H721z" fill="#c7b49a"/><path d="M732 115h50v58h-50zm65 0h75v58h-75z" fill="#d2c0a3"/><path d="M733 199h50v26h-50zm65 0h75v26h-75z" fill="#b8a285"/></g><g data-action="shower" class="hotspot" style="cursor:pointer"><path d="M845 242h58v120h-58z" fill="#b8d2cf" stroke="#fff9e9" stroke-width="7"/><path d="M852 249h44v104h-44z" fill="#8fb7b4"/><path d="M874 242v-20q0-12 14-12" fill="none" stroke="#8a9e8c" stroke-width="4"/></g><text x="500" y="40" text-anchor="middle" fill="#8e846d" font-size="10" font-family="sans-serif" letter-spacing="3">HOME IS A FEELING</text><g transform="translate(${state.position.x} ${state.position.y})">${avatar}</g>`}
// APPEND

// --- Actions & places ---
function openModal(title, eyebrow, html){
  $('#modalContent').innerHTML=`<div class="eyebrow">${eyebrow}</div><h2 class="modal-title">${title}</h2>${html}`;
  $('#modalBackdrop').classList.add('open');
}
function closeModal(){ $('#modalBackdrop').classList.remove('open') }

function purchase(name, price, need, amount=0){
  if(state.money < price){toast('A little short for that right now');return}
  money(-price);state.inventory.push(name);state.groceries.push(name);
  if(need) state.needs[need]=Math.min(100,state.needs[need]+amount);
  save();renderStats();toast(`${name} added to your pockets · −$${price}`);
}

function marketModal(){
  const goods=[['Sourdough loaf',8,'Hunger',18,'🥖'],['Berry oats',12,'Hunger',24,'🫐'],['Sparkling water',4,'Thirst',16,'💧'],['Wildflowers',15,'Mood',10,'🌼']];
  openModal('Willowbrook Market','NEIGHBORHOOD GROCER',`<p class="modal-lead">Fresh things for a softer week.</p><div class="shop-grid">${goods.map(([n,p,need,a,e])=>`<button class="shop-item" data-buy="${n}" data-price="${p}" data-need="${need}" data-amount="${a}"><span>${e}</span><b>${n}</b><small>$${p}</small></button>`).join('')}</div>`);
}
function cafeModal(){
  const menu=[['Honey latte',7,'Mood',12,'☕'],['Cinnamon roll',6,'Hunger',16,'🥐'],['Herbal tea',5,'Thirst',10,'🍵']];
  openModal('The Little Cup','CAFÉ · 12 MINUTES',`<p class="modal-lead">Pull up a chair. Everyone seems to know your name here.</p><div class="shop-grid">${menu.map(([n,p,need,a,e])=>`<button class="shop-item" data-cafe="${n}" data-price="${p}" data-need="${need}" data-amount="${a}"><span>${e}</span><b>${n}</b><small>$${p}</small></button>`).join('')}</div>`);
}
function workModal(){
  openModal('Willow & Co.','PART-TIME WORK','<p class="modal-lead">Help organize the little stationery studio for a morning shift.</p><div class="work-card"><span>▧</span><div><b>Studio helper</b><small>1 hour · +$48 · +Mood</small></div></div><button class="modal-primary" id="doWork">Start a small shift</button>');
}
function parkModal(){
  openModal('Maple Park','OUTSIDE','<p class="modal-lead">Sunlight, old trees, and nowhere you have to be.</p><button class="modal-primary" id="takeWalk">Take a quiet walk</button><button class="modal-secondary" id="readPark">Sit beneath the maple</button>');
}
function neighborsModal(){
  openModal('The neighbors','WILLOWBROOK LANE','<p class="modal-lead">Mrs. Bell next door has a watering can and a story ready.</p><div class="people-row"><span class="person">B</span><div><b>Mrs. Bell</b><small>“You look like you could use some sunshine.”</small></div></div><button class="modal-primary" id="sayHello">Say hello</button>');
}
function travelModal(){
  openModal('Around Willowbrook','NEIGHBORHOOD MAP','<div class="map-list"><button data-travel="town">⌖ <b>Town center</b><small>Willowbrook Lane</small></button><button data-travel="home">⌂ <b>My cottage</b><small>Maple Street</small></button><button data-travel="park">♧ <b>Maple Park</b><small>2 blocks east</small></button></div>');
}

function act(action){
  if(action==='market') return marketModal();
  if(action==='cafe') return cafeModal();
  if(action==='work') return workModal();
  if(action==='park') return parkModal();
  if(action==='neighbors') return neighborsModal();
  if(action==='travel') return travelModal();
  if(action==='bed'){openModal('A little rest','BEDROOM','<p class="modal-lead">Sleep until morning and start with a fresh pair of eyes.</p><button class="modal-primary" id="sleepNow">Sleep & restore</button>');return}
  if(action==='kitchen'){openModal('The kitchen','AT HOME','<p class="modal-lead">Something simple can make the whole morning softer.</p><button class="shop-item kitchen-item" data-home-food="toast"><span>🍞</span><b>Toast & jam</b><small>20 min</small></button><button class="shop-item kitchen-item" data-home-food="eggs"><span>🍳</span><b>Soft eggs</b><small>30 min</small></button>');return}
  if(action==='shower'){openModal('A fresh start','BATHROOM','<p class="modal-lead">Warm water, clean air, a quiet minute.</p><button class="modal-primary" id="showerNow">Take a shower</button>');return}
  if(action==='computer'){openModal('Maya’s laptop','HOME OFFICE','<p class="modal-lead">Answer a few messages or browse opportunities.</p><button class="modal-primary" id="checkMessages">Check messages</button><button class="modal-secondary" id="browseJobs">Browse local jobs</button>');return}
  if(action==='tv'){openModal('Cozy evening','LIVING ROOM','<p class="modal-lead">A small comfort show is waiting.</p><button class="modal-primary" id="watchTV">Watch an episode</button>');return}
  if(action==='sofa'){openModal('Nothing to do','LIVING ROOM','<p class="modal-lead">Sit for a moment. It counts as part of the day.</p><button class="modal-primary" id="breathe">Take a breather</button>');return}
  if(action==='clean'){openModal('Little reset','AT HOME','<p class="modal-lead">Put a few things back in their place.</p><button class="modal-primary" id="tidyNow">Tidy the cottage</button>');return}
}

// --- Modal content actions ---
document.addEventListener('click',e=>{
  const buy=e.target.closest('[data-buy]');if(buy){purchase(buy.dataset.buy,+buy.dataset.price,buy.dataset.need,+buy.dataset.amount);closeModal();return}
  const cafe=e.target.closest('[data-cafe]');if(cafe){purchase(cafe.dataset.cafe,+cafe.dataset.price,cafe.dataset.need,+cafe.dataset.amount);advance(.2);closeModal();return}
  const homeFood=e.target.closest('[data-home-food]');if(homeFood){advance(homeFood.dataset.homeFood==='eggs'?.5:.3);state.needs.Hunger=Math.min(100,state.needs.Hunger+(homeFood.dataset.homeFood==='eggs'?28:20));reward('breakfast','Breakfast made');renderStats();closeModal();return}
  const travel=e.target.closest('[data-travel]');if(travel){closeModal();setMode(travel.dataset.travel==='home'?'home':'town');if(travel.dataset.travel==='park')setTimeout(parkModal,120);return}
  const id=e.target.closest('button')?.id;if(id==='doWork'){advance(1);money(48);state.needs.Mood=Math.min(100,state.needs.Mood+4);reward('job','Small shift completed');closeModal();return}
  if(id==='takeWalk'){advance(.6);state.needs.Mood=Math.min(100,state.needs.Mood+18);state.needs.Energy=Math.max(0,state.needs.Energy-3);toast('A slow walk through Maple Park');closeModal();return}
  if(id==='readPark'){advance(.4);state.needs.Mood=Math.min(100,state.needs.Mood+12);toast('Ten quiet pages, a softer afternoon');closeModal();return}
  if(id==='sayHello'){reward('meet','Hello to Mrs. Bell');state.needs.Mood=Math.min(100,state.needs.Mood+8);closeModal();return}
  if(id==='sleepNow'){advance(8);Object.keys(state.needs).forEach(k=>state.needs[k]=Math.min(100,state.needs[k]+(k==='Energy'?45:8)));renderStats();toast('You wake slowly and feel restored');closeModal();return}
  if(id==='showerNow'){advance(.25);state.needs.Hygiene=Math.min(100,state.needs.Hygiene+42);renderStats();toast('Fresh clothes, fresh start');closeModal();return}
  if(id==='checkMessages'){openModal('Messages','PHONE','<p class="modal-lead">Noemi: “Coffee in the park later?”<br><br>The market: “Your order is ready.”</p>');return}
  if(id==='browseJobs'){workModal();return}
  if(id==='watchTV'){advance(.8);state.needs.Mood=Math.min(100,state.needs.Mood+10);state.needs.Energy=Math.max(0,state.needs.Energy-2);toast('One cozy episode later');closeModal();return}
  if(id==='breathe'){advance(.15);state.needs.Mood=Math.min(100,state.needs.Mood+6);toast('A quiet minute, well spent');closeModal();return}
  if(id==='tidyNow'){advance(.5);state.needs.Mood=Math.min(100,state.needs.Mood+8);state.needs.Energy=Math.max(0,state.needs.Energy-5);toast('Your cottage feels lighter');closeModal();return}
});

// --- Phone, pockets, journal, settings ---
function openPhone(){
  $('#phoneOverlay').classList.add('open');
  $('#phoneApps').innerHTML=`<button data-phone="messages">✉<b>Messages</b><i>2</i></button><button data-phone="map">⌖<b>Map</b></button><button data-phone="goals">♡<b>Goals</b></button><button data-phone="bank">＄<b>Wallet</b></button><button data-phone="camera">◉<b>Camera</b></button><button data-phone="journal">▧<b>Journal</b></button>`;
}
function closePhone(){ $('#phoneOverlay').classList.remove('open') }

function pocketsModal(){
  openModal('Your pockets','EVERYDAY THINGS',`<div class="inventory-list">${state.inventory.map((v,i)=>`<div><span>${i<3?'✦':'▢'}</span><b>${v}</b></div>`).join('')}</div><p class="modal-lead">Groceries: ${state.groceries.length?state.groceries.join(', '):'Nothing picked up yet'}</p>`);
}
function journalModal(){
  openModal('Little journal','MONDAY · SPRING '+state.day,`<p class="modal-lead">“Today doesn’t need to be a big day. It only needs to be yours.”</p><div class="journal-stats"><div><b>${state.completed}</b><span>little goals</span></div><div><b>$${state.earned}</b><span>earned today</span></div><div><b>${Math.round(Object.values(state.needs).reduce((a,b)=>a+b,0)/6)}%</b><span>feeling okay</span></div></div>`);
}
function bankModal(){
  openModal('Your little account','WILLOWBROOK CREDIT',`<div class="balance-card"><small>AVAILABLE BALANCE</small><b>$${state.money.toLocaleString()}</b><span>+$${state.earned} earned today</span></div><button class="modal-primary" id="saveGame">Save this moment</button>`);
}
function settingsModal(){
  openModal('Pause a moment','SETTINGS','<div class="setting-row"><span>Quiet mode</span><button id="toggleMute">ON</button></div><button class="modal-primary" id="resetSave">Reset saved day</button>');
}

$('#phoneApps').addEventListener?.('click',()=>{});
document.addEventListener('click',e=>{
  const app=e.target.closest('[data-phone]');if(!app)return;closePhone();const a=app.dataset.phone;
  if(a==='map') travelModal();else if(a==='bank') bankModal();else if(a==='journal') journalModal();else if(a==='goals') openModal('Today’s little goals','A LITTLE DIRECTION',$('#goalsList').innerHTML);else openModal('Messages','MONDAY · 9:41','<p class="modal-lead">Noemi: “Coffee in the park later?”<br><br>Mrs. Bell: “I saved you a little rosemary.”</p>');
});

// --- Navigation & keyboard ---
$('#sceneSwitch').onclick=()=>setMode(state.mode==='home'?'town':'home');
$('#zoomIn').onclick=()=>{state.zoom=Math.min(1.25,state.zoom+.05);draw();save()};
$('#zoomOut').onclick=()=>{state.zoom=Math.max(.8,state.zoom-.05);draw();save()};
$('#centerView').onclick=()=>{state.position={x:470,y:385};state.zoom=1;draw();save();toast('View centered')};
$('#modalClose').onclick=closeModal;$('#modalBackdrop').onclick=e=>{if(e.target===e.currentTarget)closeModal()};
$('#phoneToggle').onclick=openPhone;$('#closePhone').onclick=closePhone;
$('#mapToggle').onclick=travelModal;$('#planButton').onclick=travelModal;
$('#bankButton').onclick=bankModal;$('#needsInfo').onclick=()=>openModal('How you’re feeling','THE EVERYDAY','<p class="modal-lead">Needs slowly drift as time passes. Eat, rest, connect, and make a little room for yourself.</p>');
$('#profileButton').onclick=()=>openModal('Maya Green','YOUR LITTLE LIFE','<p class="modal-lead">21 · New resident · Willowbrook, spring 12</p><div class="journal-stats"><div><b>3</b><span>places visited</span></div><div><b>${state.completed}</b><span>goals completed</span></div><div><b>${state.inventory.length}</b><span>pockets items</span></div></div>');

$$('.nav-item').forEach(btn=>btn.onclick=()=>{const tab=btn.dataset.tab;if(tab==='world')closePhone();else if(tab==='phone')openPhone();else if(tab==='bag')pocketsModal();else if(tab==='journal')journalModal();else settingsModal()});

document.addEventListener('click',e=>{if(e.target.closest('#saveGame')){save();toast('Your day is safely saved');closeModal()}if(e.target.closest('#resetSave')){if(confirm('Reset Willowbrook to a fresh day?')){localStorage.removeItem(KEY);location.reload()}}});

const keys={};window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D'].includes(e.key)){e.preventDefault();keys[e.key.toLowerCase()]=true}});window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
function moveLoop(){
  const p=$('#worldScene')?.querySelector('#player');if(p&&Object.values(keys).some(Boolean)){let dx=0,dy=0;if(keys.w||keys.arrowup)dy-=4;if(keys.s||keys.arrowdown)dy+=4;if(keys.a||keys.arrowleft)dx-=4;if(keys.d||keys.arrowright)dx+=4;state.position.x=Math.max(30,Math.min(970,state.position.x+dx));state.position.y=Math.max(90,Math.min(525,state.position.y+dy));p.setAttribute('transform',`translate(${state.position.x} ${state.position.y})`)}requestAnimationFrame(moveLoop)}

// Initialize
renderClock();renderStats();renderGoals();setMode(state.mode||'town');moveLoop();

