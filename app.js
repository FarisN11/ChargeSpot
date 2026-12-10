const KEY='chargespot_final_release_v1';
const stationCatalog=[
{id:'st-100',name:'Kingdom Centre Charging Hub',address:'Olaya St, Al Olaya, Riyadh',hours:'24/7',chargers:[{id:'A1',connector:'CCS2',current:'DC',power:150,price:.70,status:'Available'},{id:'A2',connector:'CCS2',current:'DC',power:150,price:.70,status:'Available'},{id:'A3',connector:'Type 2',current:'AC',power:22,price:.45,status:'Available'},{id:'A4',connector:'CHAdeMO',current:'DC',power:50,price:.60,status:'Available'}]},
{id:'st-200',name:'Riyadh Park Station',address:'King Abdullah Rd, Al Aqiq, Riyadh',hours:'24/7',chargers:[{id:'B1',connector:'CCS2',current:'DC',power:120,price:.65,status:'Available'},{id:'B2',connector:'Type 2',current:'AC',power:22,price:.40,status:'Available'},{id:'B3',connector:'Type 2',current:'AC',power:11,price:.35,status:'Available'}]},
{id:'st-300',name:'King Fahd Road Fast Charge',address:'King Fahd Rd, Al Muruj, Riyadh',hours:'24/7',chargers:[{id:'C1',connector:'CCS2',current:'DC',power:180,price:.70,status:'Available'},{id:'C2',connector:'CCS2',current:'DC',power:180,price:.70,status:'Available'},{id:'C3',connector:'NACS',current:'DC',power:150,price:.70,status:'Available'}]},
{id:'st-400',name:'Diplomatic Quarter Green Point',address:'Diplomatic Quarter, Riyadh',hours:'24/7',chargers:[{id:'D1',connector:'Type 2',current:'AC',power:22,price:.30,status:'Available'},{id:'D2',connector:'Type 2',current:'AC',power:22,price:.30,status:'Available'},{id:'D3',connector:'GB/T',current:'DC',power:60,price:.50,status:'Available'}]},
{id:'st-500',name:'Airport Road Charging Plaza',address:'Airport Rd, Al Wurud, Riyadh',hours:'24/7',chargers:[{id:'E1',connector:'CCS2',current:'DC',power:150,price:.68,status:'Available'},{id:'E2',connector:'CCS2',current:'DC',power:150,price:.68,status:'Available'},{id:'E3',connector:'Type 2',current:'AC',power:22,price:.42,status:'Available'},{id:'E4',connector:'CHAdeMO',current:'DC',power:50,price:.58,status:'Available'}]},
{id:'st-600',name:'Al Nakheel Mall Chargers',address:'Prince Turki Ibn Abdulaziz Rd, Al Nakheel, Riyadh',hours:'24/7',chargers:[{id:'F1',connector:'CCS2',current:'DC',power:100,price:.62,status:'Available'},{id:'F2',connector:'Type 2',current:'AC',power:11,price:.33,status:'Available'},{id:'F3',connector:'Type 2',current:'AC',power:22,price:.38,status:'Available'}]}
];
const seed={users:[{id:'u-driver',name:'EV Driver',email:'driver@chargespot.com',password:'Driver123!',role:'DRIVER',phone:'',status:'ACTIVE'},{id:'u-admin',name:'System Administrator',email:'admin@chargespot.com',password:'Admin123!',role:'ADMIN',phone:'',status:'ACTIVE'}],stations:stationCatalog,vehicles:[{id:'veh-101',driverId:'u-driver',plate:'EV-2024',connector:'CCS2',battery:75}],reservations:[],sessions:[],payments:[],paymentMethods:[],sensorEvents:[],notifications:[],audit:[]};
let db=loadDB(),currentUser=null,currentPage='dashboard';
function loadDB(){
  try{
    const stored=JSON.parse(localStorage.getItem(KEY));
    if(stored&&Array.isArray(stored.users)&&Array.isArray(stored.stations)){
      return {
        ...seed,
        ...stored,
        users:Array.isArray(stored.users)?stored.users:[],
        stations:Array.isArray(stored.stations)?stored.stations:[],
        vehicles:Array.isArray(stored.vehicles)?stored.vehicles:[],
        reservations:Array.isArray(stored.reservations)?stored.reservations:[],
        sessions:Array.isArray(stored.sessions)?stored.sessions:[],
        payments:Array.isArray(stored.payments)?stored.payments:[],
        paymentMethods:Array.isArray(stored.paymentMethods)?stored.paymentMethods:[],
        sensorEvents:Array.isArray(stored.sensorEvents)?stored.sensorEvents:[],
        notifications:Array.isArray(stored.notifications)?stored.notifications:[],
        audit:Array.isArray(stored.audit)?stored.audit:[]
      };
    }
  }catch(e){
    console.warn('Stored data could not be read; loading the initial records.',e);
  }
  return typeof structuredClone==='function'?structuredClone(seed):JSON.parse(JSON.stringify(seed));
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){console.warn('Browser storage is unavailable.',e);toast('Your browser storage is unavailable. Use a normal browser tab and allow site data.')}}
function id(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(n){return Number(n||0).toFixed(2)+' SAR'}
function dateTime(s){return new Date(s).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}
function pill(status){let c=['Available','Confirmed','Completed','Paid','ACTIVE'].includes(status)?'':(['Reserved','Pending','InProgress'].includes(status)?'orange':(['Failed','NoShow','OutOfService','SUSPENDED'].includes(status)?'red':'gray'));return `<span class="pill ${c}">${esc(status)}</span>`}
let toastTimer=null;
function toast(msg){
  const root=document.getElementById('toastRoot');
  root.innerHTML=`<div class="toast" role="status" aria-live="polite">${esc(msg)}</div>`;
  if(toastTimer)clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{root.innerHTML='';toastTimer=null;},3000);
}
function audit(action){db.audit.push({id:id('log'),user:currentUser?.email||'system',action,time:new Date().toISOString()});save()}
function allChargers(){return db.stations.flatMap(s=>s.chargers.map(c=>({...c,station:s})))}
function reservationsOfDriver(){return db.reservations.filter(r=>r.driverId===currentUser.id).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))}
function hasOverlap(chargerId,start,end,excludeId){return db.reservations.some(r=>r.chargerId===chargerId&&r.id!==excludeId&&['Confirmed','InProgress'].includes(r.status)&&new Date(start)<new Date(r.endTime)&&new Date(end)>new Date(r.startTime))}
function findCharger(chargerId){for(const s of db.stations){const c=s.chargers.find(x=>x.id===chargerId);if(c)return {s,c}}return null}
function showLogin(){document.getElementById('loginView').classList.remove('hidden');document.getElementById('appView').classList.add('hidden')}
function enter(user){currentUser=user;document.getElementById('loginView').classList.add('hidden');document.getElementById('appView').classList.remove('hidden');document.getElementById('userName').textContent=user.name;document.getElementById('userRole').textContent=user.role==='ADMIN'?'System Administrator':'EV Driver';document.getElementById('avatar').textContent=user.name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();document.querySelectorAll('.driver-nav,.driver-only').forEach(x=>x.classList.toggle('hidden',user.role!=='DRIVER'));document.querySelectorAll('.admin-nav,.admin-label').forEach(x=>x.classList.toggle('hidden',user.role!=='ADMIN'));document.getElementById('welcomeTitle').textContent=`Good day, ${user.name.split(' ')[0]}`;document.getElementById('welcomeText').textContent=user.role==='ADMIN'?'Monitor charging operations and station performance.':'Find your next charging stop and keep moving.';audit('Logged in');go('dashboard')}
// Keep native form validation messages in English, regardless of browser language.
document.addEventListener('invalid',event=>{
  const field=event.target;
  if(!(field instanceof HTMLInputElement||field instanceof HTMLSelectElement||field instanceof HTMLTextAreaElement))return;
  if(field.validity.valueMissing)field.setCustomValidity('Please complete this field.');
  else if(field.validity.typeMismatch&&field.type==='email')field.setCustomValidity('Please enter a valid email address.');
  else if(field.validity.tooShort)field.setCustomValidity(`Please enter at least ${field.minLength} characters. You entered ${field.value.length}.`);
  else if(field.validity.tooLong)field.setCustomValidity(`Please enter no more than ${field.maxLength} characters.`);
  else if(field.validity.patternMismatch)field.setCustomValidity('Please match the requested format.');
  else if(field.validity.rangeUnderflow||field.validity.rangeOverflow||field.validity.stepMismatch)field.setCustomValidity('Please enter a valid value.');
  else field.setCustomValidity('Please check this field.');
},true);
document.addEventListener('input',event=>{if(event.target&&typeof event.target.setCustomValidity==='function')event.target.setCustomValidity('');});
document.addEventListener('change',event=>{if(event.target&&typeof event.target.setCustomValidity==='function')event.target.setCustomValidity('');});

document.getElementById('loginForm').addEventListener('submit',e=>{e.preventDefault();const email=document.getElementById('email').value.trim().toLowerCase();const password=document.getElementById('password').value;const u=db.users.find(x=>String(x.email).toLowerCase()===email&&x.password===password);if(!u||u.status!=='ACTIVE'){toast('Email or password is incorrect, or the account is inactive.');return}try{enter(u)}catch(error){console.error('Sign-in failed:',error);showLogin();toast('Could not open your account. Refresh the page and try again.')}});
document.getElementById('logoutBtn').onclick=()=>{audit('Logged out');currentUser=null;showLogin()};
document.getElementById('registerBtn').onclick=registerDriver;
document.querySelectorAll('.nav').forEach(b=>{
  const label=b.querySelector('.nav-text')?.textContent.trim()||b.dataset.page||'Navigation';
  b.setAttribute('aria-label',label);
  b.setAttribute('title',label);
  b.onclick=()=>go(b.dataset.page);
});
function renderDashboard(){const admin=currentUser.role==='ADMIN',chargers=allChargers(),available=chargers.filter(c=>c.status==='Available').length,active=db.sessions.filter(s=>s.status==='InProgress').length,revenue=db.payments.filter(p=>p.status==='Paid').reduce((a,p)=>a+p.amount,0),mine=db.reservations.filter(r=>r.driverId===currentUser.id),myActive=mine.filter(r=>['Confirmed','InProgress'].includes(r.status)).length;const stats=admin?[['Total stations',db.stations.length,'⌖'],['Total chargers',chargers.length,'ϟ'],['Available chargers',available,'✓'],['Paid revenue',money(revenue),'₨']]:[['My reservations',mine.length,'▣'],['Upcoming bookings',myActive,'◷'],['Charging sessions',db.sessions.filter(s=>s.driverId===currentUser.id).length,'ϟ'],['Available chargers',available,'✓']];document.getElementById('stats').innerHTML=stats.map(s=>`<div class="stat"><div class="stat-top">${s[0]}<span class="stat-icon">${s[2]}</span></div><strong>${s[1]}</strong><small>${admin?'Network overview':'Your account overview'}</small></div>`).join('');document.getElementById('activityTitle').textContent=admin?'Recent reservations':'Recent reservations';document.getElementById('activityLink').onclick=()=>go(admin?'manageStations':'reservations');const rows=(admin?db.reservations:mine).slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5);document.getElementById('recentTable').innerHTML=rows.length?`<table><thead><tr><th>Booking</th><th>Charger</th><th>Time</th><th>Status</th></tr></thead><tbody>${rows.map(r=>`<tr><td><div class="td-main">${esc(r.bookingRef)}</div><div class="td-sub">${esc(r.driverName)}</div></td><td>${esc(r.chargerId)}</td><td>${dateTime(r.startTime)}</td><td>${pill(r.status)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No reservations yet.</div>';document.getElementById('quickOverview').innerHTML=`<div class="quick"><div class="quick-ico">⚡</div><div><strong>${available} chargers available</strong><small>Ready for a new reservation</small></div><span class="push">${chargers.length?Math.round(available/chargers.length*100):0}%</span></div><div class="quick"><div class="quick-ico">▣</div><div><strong>${db.reservations.filter(r=>r.status==='Confirmed').length} confirmed reservations</strong><small>Across the network</small></div></div><div class="quick"><div class="quick-ico">ϟ</div><div><strong>${active} active sessions</strong><small>Currently charging</small></div></div><div class="quick"><div class="quick-ico">⌖</div><div><strong>${db.stations.length} charging stations</strong><small>Registered locations</small></div></div>`}
document.getElementById('quickFind').onclick=()=>go('stations');
document.getElementById('addVehicleBtn').onclick=addVehicle;document.getElementById('activityLink').onclick=()=>go('reservations');
['searchStation','filterConnector','filterAvailability','sortPrice'].forEach(id=>document.getElementById(id).addEventListener('input',renderStations));
function renderStations(){let q=(document.getElementById('searchStation').value||'').toLowerCase(),con=document.getElementById('filterConnector').value,av=document.getElementById('filterAvailability').value,sort=document.getElementById('sortPrice').value;let items=allChargers().filter(x=>(x.station.name+' '+x.station.address).toLowerCase().includes(q)&&(!con||x.connector===con)&&(!av||x.status===av));if(sort==='asc')items.sort((a,b)=>a.price-b.price);document.getElementById('stationGrid').innerHTML=items.length?items.map(x=>`<div class="station"><div class="station-art"><span class="tag">${pill(x.status)}</span></div><div class="station-body"><h4>${esc(x.station.name)}</h4><p>⌖ ${esc(x.station.address)}</p><div class="meta"><span>ϟ ${esc(x.power)} kW ${esc(x.current)}</span><span>▣ ${esc(x.connector)}</span><span>◷ ${esc(x.station.hours)}</span></div><div class="station-bottom"><div class="price">${money(x.price)} <small>/ kWh</small></div><button class="btn" ${x.status!=='Available'?'disabled style="opacity:.45"':''} onclick="openBooking('${x.id}')">Reserve</button></div></div></div>`).join(''):'<div class="empty" style="grid-column:1/-1">No chargers match your search.</div>'}
function addVehicle(){showModal(`<h3>Add vehicle</h3><p>Enter your vehicle information.</p><form id="vehicleForm"><div class="form-grid"><div class="form-item"><label>Plate number</label><input class="field" id="vehiclePlate" maxlength="20" required></div><div class="form-item"><label>Connector type</label><select class="field" id="vehicleConnector"><option>CCS2</option><option>Type 2</option><option>CHAdeMO</option><option>NACS</option><option>GB/T</option></select></div><div class="form-item"><label>Battery capacity (kWh)</label><input class="field" id="vehicleBattery" type="number" min="1" max="300" step="0.1" value="75" required></div></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn" type="submit">Save vehicle</button></div></form>`);document.getElementById('vehicleForm').onsubmit=e=>{e.preventDefault();const plate=document.getElementById('vehiclePlate').value.trim(),battery=Number(document.getElementById('vehicleBattery').value),connector=document.getElementById('vehicleConnector').value;if(db.vehicles.some(v=>v.plate.toLowerCase()===plate.toLowerCase())){toast('This plate number is already registered.');return}if(!Number.isFinite(battery)||battery<=0||battery>300){toast('Enter a valid battery capacity.');return}db.vehicles.push({id:id('veh'),driverId:currentUser.id,plate,connector,battery});audit('Added vehicle '+plate);save();closeModal();renderVehicles();toast('Vehicle added successfully.')}}
function deleteVehicle(vehicleId){const vehicle=db.vehicles.find(v=>v.id===vehicleId&&v.driverId===currentUser.id);if(!vehicle)return;if(db.reservations.some(r=>r.vehicleId===vehicleId&&['Confirmed','InProgress'].includes(r.status))){toast('This vehicle has an active reservation.');return}db.vehicles=db.vehicles.filter(v=>v.id!==vehicleId);audit('Removed vehicle '+vehicle.plate);save();renderVehicles();toast('Vehicle removed.')}
function registerDriver(){
  showModal(`<h3>Create driver account</h3><p>Register to search for stations and reserve chargers.</p><form id="registerForm" novalidate><div class="form-grid"><div class="form-item"><label for="regName">Full name</label><input class="field" id="regName" maxlength="80" autocomplete="name" required></div><div class="form-item"><label for="regEmail">Email address</label><input class="field" id="regEmail" type="email" maxlength="120" autocomplete="email" required></div><div class="form-item"><label for="regPassword">Password</label><input class="field" id="regPassword" type="password" minlength="8" maxlength="128" autocomplete="new-password" aria-describedby="regPasswordHelp" placeholder="At least 8 characters" required><small id="regPasswordHelp" class="muted">Use at least 8 characters. Letters, numbers, and symbols are accepted.</small></div></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn" type="submit">Create account</button></div></form>`);
  document.getElementById('registerForm').onsubmit=e=>{
    e.preventDefault();
    const name=document.getElementById('regName').value.trim();
    const email=document.getElementById('regEmail').value.trim().toLowerCase();
    const password=document.getElementById('regPassword').value;
    if(name.length<2){toast('Please enter a name with at least 2 characters.');return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){toast('Please enter a valid email address.');return;}
    if(password.length<8){toast(`Password must be at least 8 characters. You entered ${password.length}.`);return;}
    if(password.length>128){toast('Password must not exceed 128 characters.');return;}
    if(db.users.some(u=>u.email.toLowerCase()===email)){toast('An account with this email already exists.');return;}
    const user={id:id('usr'),name,email,password,role:'DRIVER',phone:'',status:'ACTIVE'};
    db.users.push(user);
    db.vehicles=db.vehicles||[];
    save();closeModal();
    document.getElementById('email').value=email;
    document.getElementById('password').value='';
    toast('Account created. Sign in to continue.');
  };
}
function addStation(){showModal(`<h3>Add charging station</h3><p>Create a station and its first charger.</p><form id="stationForm"><div class="form-grid"><div class="form-item"><label>Station name</label><input class="field" id="stName" required></div><div class="form-item"><label>Address</label><input class="field" id="stAddress" required></div><div class="form-item"><label>Charger ID</label><input class="field" id="chId" required></div><div class="form-item"><label>Connector</label><select class="field" id="chConn"><option>CCS2</option><option>Type 2</option><option>CHAdeMO</option><option>NACS</option><option>GB/T</option></select></div><div class="form-item"><label>Power (kW)</label><input class="field" id="chPower" type="number" min="1" value="50" required></div><div class="form-item"><label>Price per kWh (SAR)</label><input class="field" id="chPrice" type="number" min="0.1" step="0.01" value="1.1" required></div></div><div class="modal-actions"><button class="btn secondary" type="button" onclick="closeModal()">Cancel</button><button class="btn">Create station</button></div></form>`);document.getElementById('stationForm').onsubmit=e=>{e.preventDefault();const station={id:id('st'),name:document.getElementById('stName').value,address:document.getElementById('stAddress').value,hours:'24/7',chargers:[{id:document.getElementById('chId').value,connector:document.getElementById('chConn').value,current:document.getElementById('chConn').value==='Type 2'?'AC':'DC',power:Number(document.getElementById('chPower').value),price:Number(document.getElementById('chPrice').value),status:'Available'}]};if(allChargers().some(c=>c.id===station.chargers[0].id)){toast('Charger ID already exists.');return}db.stations.push(station);audit('Created station '+station.name);save();closeModal();renderAdminStations();toast('Station created.')}}
function addCharger(stid){const s=db.stations.find(x=>x.id===stid);showModal(`<h3>Add charger</h3><p>Station: ${esc(s.name)}</p><form id="chargerForm"><div class="form-grid"><div class="form-item"><label>Charger ID</label><input class="field" id="newChId" required></div><div class="form-item"><label>Connector</label><select class="field" id="newConn"><option>CCS2</option><option>Type 2</option><option>CHAdeMO</option><option>NACS</option><option>GB/T</option></select></div><div class="form-item"><label>Power (kW)</label><input class="field" id="newPower" type="number" value="50" min="1"></div><div class="form-item"><label>Price per kWh</label><input class="field" id="newPrice" type="number" value="1.1" step=".01" min=".1"></div></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn">Add charger</button></div></form>`);document.getElementById('chargerForm').onsubmit=e=>{e.preventDefault();const cid=document.getElementById('newChId').value;if(allChargers().some(c=>c.id===cid)){toast('Charger ID already exists.');return}const connector=document.getElementById('newConn').value;s.chargers.push({id:cid,connector,current:connector==='Type 2'?'AC':'DC',power:Number(document.getElementById('newPower').value),price:Number(document.getElementById('newPrice').value),status:'Available'});audit('Added charger '+cid);save();closeModal();renderAdminStations();toast('Charger added.')}}
document.getElementById('addStationBtn').onclick=addStation;
function renderUsers(){document.getElementById('usersTable').innerHTML=`<table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Account</th></tr></thead><tbody>${db.users.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${pill(u.role)}</td><td>${pill(u.status)}</td><td>${u.id===currentUser.id?'Current user':`<button class="btn ${u.status==='ACTIVE'?'danger':'secondary'}" onclick="toggleUser('${u.id}')">${u.status==='ACTIVE'?'Suspend':'Activate'}</button>`}</td></tr>`).join('')}</tbody></table>`}
function toggleUser(uid){const u=db.users.find(x=>x.id===uid);if(!u)return;u.status=u.status==='ACTIVE'?'SUSPENDED':'ACTIVE';audit('Changed account status for '+u.email);save();renderUsers();toast('Account status updated.')}
document.getElementById('exportBtn').onclick=()=>{const data=[['Session','Driver','Charger','Energy kWh','Total Cost','Status'],...db.sessions.map(s=>[s.id,db.users.find(u=>u.id===s.driverId)?.name||'',s.chargerId,s.energyKwh,s.totalCost,s.status])];const csv=data.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='chargespot-report.csv';a.click();URL.revokeObjectURL(a.href)};
let modalReturnFocus=null;
function showModal(html){
  modalReturnFocus=document.activeElement;
  const root=document.getElementById('modalRoot');
  root.innerHTML=`<div class="modal-back" role="presentation" onclick="if(event.target===this)closeModal()"><div class="modal" role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`;
  const modal=root.querySelector('.modal');
  const first=modal.querySelector('input:not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled])');
  (first||modal).focus();
}
function closeModal(){
  document.getElementById('modalRoot').innerHTML='';
  if(modalReturnFocus&&typeof modalReturnFocus.focus==='function'&&document.contains(modalReturnFocus))modalReturnFocus.focus();
  modalReturnFocus=null;
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.querySelector('#modalRoot .modal-back'))closeModal();
});
if('serviceWorker' in navigator && location.protocol.startsWith('http')){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
// Application data is stored in this browser.

window.setInterval(() => {
  const before = JSON.stringify(db.reservations.map(r => [r.id, r.status]));
  expireNoShows();
  const after = JSON.stringify(db.reservations.map(r => [r.id, r.status]));
  if (before !== after && currentUser) {
    if (currentPage === 'reservations') renderReservations();
    if (currentPage === 'dashboard') renderDashboard();
    if (currentPage === 'stations') renderStations();
  }
}, 30000);


/* ChargeSpot functional extensions */
db.paymentMethods = Array.isArray(db.paymentMethods) ? db.paymentMethods : [];
db.sensorEvents = Array.isArray(db.sensorEvents) ? db.sensorEvents : [];
db.notifications = Array.isArray(db.notifications) ? db.notifications : [];
db.audit = Array.isArray(db.audit) ? db.audit : [];
db.stations.forEach(station => { delete station.lat; delete station.lng; });
function notifyDriver(driverId, title, message) {
  db.notifications.unshift({id:id('ntf'),driverId,title,message,createdAt:new Date().toISOString(),read:false});
  save();
}
function activeReservationForCharger(chargerId, exceptId) {
  return db.reservations.some(r=>r.chargerId===chargerId && r.id!==exceptId && ['Confirmed','InProgress'].includes(r.status));
}
function canManage(){return !!currentUser && currentUser.role==='ADMIN';}
function canDrive(){return !!currentUser && currentUser.role==='DRIVER';}
function go(page){
  if(!currentUser)return;
  const adminPages=['manageStations','users','reports','iot'];
  const driverPages=['stations','vehicles','reservations','sessions','profile','paymentMethods','notifications'];
  if(currentUser.role==='DRIVER'&&adminPages.includes(page))return;
  if(currentUser.role==='ADMIN'&&driverPages.includes(page))return;
  currentPage=page;
  document.querySelectorAll('.section').forEach(x=>x.classList.remove('active'));
  const section=document.getElementById('page-'+page); if(!section)return;
  section.classList.add('active');
  document.querySelectorAll('.nav').forEach(n=>{const active=n.dataset.page===page;n.classList.toggle('active',active);if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')});
  const names={dashboard:'Dashboard',stations:'Find a station',vehicles:'My vehicles',reservations:'My reservations',sessions:'Charging history',manageStations:'Stations & chargers',users:'User management',reports:'Reports & analytics',profile:'My profile',paymentMethods:'Payment methods',notifications:'Notifications',iot:'IoT simulator'};
  document.getElementById('pageTitle').textContent=names[page]||'ChargeSpot';
  document.getElementById('crumb').textContent=(names[page]||'ChargeSpot').toUpperCase();
  renderPage(page);
}
function renderPage(p){
  expireNoShows();
  if(p==='dashboard')renderDashboard();
  if(p==='stations')renderStations();
  if(p==='vehicles')renderVehicles();
  if(p==='reservations')renderReservations();
  if(p==='sessions')renderSessions();
  if(p==='manageStations')renderAdminStations();
  if(p==='users')renderUsers();
  if(p==='reports')renderReports();
  if(p==='profile')renderProfile();
  if(p==='paymentMethods')renderPaymentMethods();
  if(p==='notifications')renderNotifications();
  if(p==='iot')renderIoT();
}
function renderReservations(){
  const rows=reservationsOfDriver();
  document.getElementById('reservationsTable').innerHTML=rows.length?`<table><thead><tr><th>Booking reference</th><th>Station / Charger</th><th>Time window</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(r=>`<tr><td><div class="td-main">${esc(r.bookingRef)}</div><div class="td-sub">${dateTime(r.createdAt)}</div></td><td><div class="td-main">${esc(db.stations.find(s=>s.id===r.stationId)?.name||'Station')}</div><div class="td-sub">${esc(r.chargerId)}</div></td><td>${dateTime(r.startTime)}<div class="td-sub">Until ${dateTime(r.endTime)}</div></td><td>${pill(r.status)}</td><td>${r.status==='Confirmed'?`<button class="btn" onclick="checkIn('${esc(r.id)}')">Check in</button> <button class="btn secondary" onclick="modifyReservation('${esc(r.id)}')">Modify</button> <button class="btn danger" onclick="cancelReservation('${esc(r.id)}')">Cancel</button>`:r.status==='InProgress'?`<button class="btn" onclick="endSession('${esc(r.id)}')">End session</button>`:'—'}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">You have no reservations yet. Find a station to make your first booking.</div>';
}
function modifyReservation(resId){
  const r=db.reservations.find(x=>x.id===resId&&x.driverId===currentUser.id);if(!r||r.status!=='Confirmed'){toast('Only confirmed reservations can be modified.');return;}
  const local=s=>{const d=new Date(s);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
  showModal(`<h3>Modify reservation</h3><p>${esc(r.bookingRef)} · ${esc(r.chargerId)}</p><form id="modifyReservationForm"><div class="form-grid"><div class="form-item"><label>Start time</label><input class="field" id="modifyStart" type="datetime-local" required value="${local(r.startTime)}"></div><div class="form-item"><label>End time</label><input class="field" id="modifyEnd" type="datetime-local" required value="${local(r.endTime)}"></div></div><div class="notice">The selected time must be in the future and must not overlap another confirmed reservation for this charger.</div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn">Save changes</button></div></form>`);
  document.getElementById('modifyReservationForm').onsubmit=e=>{e.preventDefault();const start=new Date(document.getElementById('modifyStart').value),end=new Date(document.getElementById('modifyEnd').value);if(!(end>start)||start<new Date()){toast('Choose a valid future time window.');return;}if(hasOverlap(r.chargerId,start,end,r.id)){toast('This time overlaps another reservation.');return;}r.startTime=start.toISOString();r.endTime=end.toISOString();audit('Modified reservation '+r.bookingRef);notifyDriver(r.driverId,'Reservation updated',`Your reservation ${r.bookingRef} has been updated.`);save();closeModal();renderReservations();toast('Reservation updated.');};
}
function renderProfile(){
  const u=db.users.find(x=>x.id===currentUser.id)||currentUser;
  document.getElementById('profilePanel').innerHTML=`<form id="profileForm" style="max-width:650px"><div class="form-grid"><div class="form-item"><label>Full name</label><input class="field" id="profileName" maxlength="80" required value="${esc(u.name)}"></div><div class="form-item"><label>Email address</label><input class="field" value="${esc(u.email)}" disabled></div><div class="form-item"><label>Phone number</label><input class="field" id="profilePhone" maxlength="25" value="${esc(u.phone||'')}"></div></div><div class="modal-actions"><button class="btn">Save profile</button></div></form>`;
  document.getElementById('profileForm').onsubmit=e=>{e.preventDefault();const name=document.getElementById('profileName').value.trim(),phone=document.getElementById('profilePhone').value.trim();if(!name){toast('Enter your name.');return;}u.name=name;u.phone=phone;currentUser=u;document.getElementById('userName').textContent=name;document.getElementById('avatar').textContent=name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();document.getElementById('welcomeTitle').textContent=`Good day, ${name.split(' ')[0]}`;audit('Updated profile');save();toast('Profile updated.');};
}
function renderPaymentMethods(){
  const methods=db.paymentMethods.filter(m=>m.driverId===currentUser.id);
  document.getElementById('paymentMethodsTable').innerHTML=methods.length?`<table><thead><tr><th>Provider</th><th>Card</th><th>Expiry</th><th>Default</th><th>Action</th></tr></thead><tbody>${methods.map(m=>`<tr><td>${esc(m.provider||'Card')}</td><td>•••• ${esc(m.last4)}</td><td>${esc(m.expiry)}</td><td>${m.isDefault?pill('Default'):'—'}</td><td><button class="btn danger" onclick="removePaymentMethod('${esc(m.id)}')">Remove</button> ${!m.isDefault?`<button class="btn secondary" onclick="setDefaultPaymentMethod('${esc(m.id)}')">Set default</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No payment method saved. Add a provider reference to use payment simulation.</div>';
}
function addPaymentMethod(){
  showModal(`<h3>Add payment method</h3><p>Use test details only. Do not enter a real card number. This release stores only a masked reference.</p><form id="paymentMethodForm" novalidate><div class="form-grid"><div class="form-item"><label for="pmProvider">Provider</label><select class="field" id="pmProvider"><option>Visa</option><option>Mastercard</option><option>mada</option></select></div><div class="form-item"><label for="pmLast4">Last four digits (required)</label><input class="field" id="pmLast4" inputmode="numeric" autocomplete="off" placeholder="1234" maxlength="4" aria-describedby="pmLast4Help"><small id="pmLast4Help" class="muted">Enter exactly 4 digits, for example 1234.</small></div><div class="form-item"><label for="pmExpiry">Expiry date (MM/YY, required)</label><input class="field" id="pmExpiry" inputmode="numeric" autocomplete="off" placeholder="12/28" maxlength="5" aria-describedby="pmExpiryHelp"><small id="pmExpiryHelp" class="muted">Use month/year format, for example 12/28.</small></div></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn" type="submit">Save method</button></div></form>`);
  const form=document.getElementById('paymentMethodForm');
  const last4Input=document.getElementById('pmLast4');
  const expiryInput=document.getElementById('pmExpiry');
  form.onsubmit=e=>{
    e.preventDefault();
    const last4=last4Input.value.trim();
    const expiry=expiryInput.value.trim();
    if(!/^\d{4}$/.test(last4)){toast('Enter exactly four digits in Last four digits (example: 1234).');last4Input.focus();return;}
    if(!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)){toast('Enter the expiry date in MM/YY format (example: 12/28).');expiryInput.focus();return;}
    const method={id:id('pm'),driverId:currentUser.id,provider:document.getElementById('pmProvider').value,last4,expiry,token:'LOCAL-TOKEN-'+id('tok'),isDefault:!db.paymentMethods.some(m=>m.driverId===currentUser.id)};
    db.paymentMethods.push(method);audit('Added payment method ending '+method.last4);save();closeModal();renderPaymentMethods();toast('Payment method saved.');
  };
}
function removePaymentMethod(methodId){const m=db.paymentMethods.find(x=>x.id===methodId&&x.driverId===currentUser.id);if(!m)return;db.paymentMethods=db.paymentMethods.filter(x=>x.id!==methodId);if(m.isDefault){const next=db.paymentMethods.find(x=>x.driverId===currentUser.id);if(next)next.isDefault=true;}audit('Removed payment method');save();renderPaymentMethods();toast('Payment method removed.');}
function setDefaultPaymentMethod(methodId){db.paymentMethods.filter(x=>x.driverId===currentUser.id).forEach(x=>x.isDefault=x.id===methodId);save();renderPaymentMethods();toast('Default payment method updated.');}
function renderNotifications(){const rows=db.notifications.filter(n=>n.driverId===currentUser.id);document.getElementById('notificationsTable').innerHTML=rows.length?`<table><thead><tr><th>Notification</th><th>Message</th><th>Date</th><th>Status</th></tr></thead><tbody>${rows.map(n=>`<tr><td class="td-main">${esc(n.title)}</td><td>${esc(n.message)}</td><td>${dateTime(n.createdAt)}</td><td>${n.read?'Read':pill('New')}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No notifications yet.</div>';rows.forEach(n=>n.read=true);save();}
function renderAdminStations(){
  const rows=allChargers();
  document.getElementById('adminStationsTable').innerHTML=rows.length?`<table><thead><tr><th>Station</th><th>Charger</th><th>Connector</th><th>Power</th><th>Price / kWh</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(x=>`<tr><td><div class="td-main">${esc(x.station.name)}</div><div class="td-sub">${esc(x.station.address)}</div><button class="btn ghost" onclick="editStation('${esc(x.station.id)}')">Edit station</button> <button class="btn danger" onclick="deleteStation('${esc(x.station.id)}')">Delete</button></td><td>${esc(x.id)}</td><td>${esc(x.connector)} · ${esc(x.current)}</td><td>${Number(x.power)} kW</td><td>${money(x.price)}</td><td><select class="field" style="height:30px" onchange="setChargerStatus('${esc(x.id)}',this.value)">${['Available','Occupied','Reserved','OutOfService'].map(s=>`<option ${s===x.status?'selected':''}>${s}</option>`).join('')}</select></td><td><button class="btn ghost" onclick="editCharger('${esc(x.id)}')">Edit charger</button> <button class="btn danger" onclick="deleteCharger('${esc(x.id)}')">Delete</button> <button class="btn ghost" onclick="addCharger('${esc(x.station.id)}')">＋ Charger</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No stations registered.</div>';
}
function editStation(stationId){
  const s=db.stations.find(x=>x.id===stationId);if(!s||!canManage())return;
  showModal(`<h3>Edit station</h3><form id="editStationForm"><div class="form-item"><label>Station name</label><input class="field" id="editStName" required value="${esc(s.name)}"></div><div class="form-item" style="margin-top:10px"><label>Address</label><input class="field" id="editStAddress" required value="${esc(s.address)}"></div><div class="form-item" style="margin-top:10px"><label>Opening hours</label><input class="field" id="editStHours" value="${esc(s.hours||'24/7')}"></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn">Save changes</button></div></form>`);
  document.getElementById('editStationForm').onsubmit=e=>{e.preventDefault();s.name=document.getElementById('editStName').value.trim();s.address=document.getElementById('editStAddress').value.trim();s.hours=document.getElementById('editStHours').value.trim();audit('Updated station '+s.name);save();closeModal();renderAdminStations();toast('Station updated.');};
}
function deleteStation(stationId){
  if(!canManage())return;const s=db.stations.find(x=>x.id===stationId);if(!s)return;
  if(db.reservations.some(r=>r.stationId===stationId)||db.sessions.some(x=>x.stationId===stationId)){toast('This station has booking or session history and cannot be deleted.');return;}
  if(!confirm(`Delete ${s.name} and its chargers?`))return;db.stations=db.stations.filter(x=>x.id!==stationId);audit('Deleted station '+s.name);save();renderAdminStations();toast('Station deleted.');
}
function editCharger(chargerId){
  if(!canManage())return;const x=findCharger(chargerId);if(!x)return;
  if(activeReservationForCharger(chargerId)){toast('A charger with an active reservation cannot be edited.');return;}
  showModal(`<h3>Edit charger</h3><p>${esc(x.s.name)} · ${esc(chargerId)}</p><form id="editChargerForm"><div class="form-grid"><div class="form-item"><label>Connector</label><select class="field" id="editChConnector"><option ${x.c.connector==='CCS2'?'selected':''}>CCS2</option><option ${x.c.connector==='Type 2'?'selected':''}>Type 2</option><option ${x.c.connector==='CHAdeMO'?'selected':''}>CHAdeMO</option><option ${x.c.connector==='NACS'?'selected':''}>NACS</option><option ${x.c.connector==='GB/T'?'selected':''}>GB/T</option></select></div><div class="form-item"><label>Current type</label><select class="field" id="editChCurrent"><option ${x.c.current==='AC'?'selected':''}>AC</option><option ${x.c.current==='DC'?'selected':''}>DC</option></select></div><div class="form-item"><label>Power (kW)</label><input class="field" id="editChPower" type="number" min="1" value="${Number(x.c.power)}" required></div><div class="form-item"><label>Price per kWh (SAR)</label><input class="field" id="editChPrice" type="number" min="0.01" step="0.01" value="${Number(x.c.price)}" required></div></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn">Save changes</button></div></form>`);
  document.getElementById('editChargerForm').onsubmit=e=>{e.preventDefault();const power=Number(document.getElementById('editChPower').value),price=Number(document.getElementById('editChPrice').value);if(!Number.isFinite(power)||!Number.isFinite(price)||power<=0||price<=0){toast('Power and price must be greater than zero.');return;}x.c.connector=document.getElementById('editChConnector').value;x.c.current=document.getElementById('editChCurrent').value;x.c.power=power;x.c.price=price;audit('Updated charger '+chargerId);save();closeModal();renderAdminStations();toast('Charger updated.');};
}
function deleteCharger(chargerId){
  if(!canManage())return;const x=findCharger(chargerId);if(!x)return;
  if(db.reservations.some(r=>r.chargerId===chargerId)||db.sessions.some(s=>s.chargerId===chargerId)){toast('This charger has booking or session history and cannot be deleted.');return;}
  if(x.s.chargers.length<=1){toast('Each station must keep at least one charger.');return;}
  if(!confirm(`Delete charger ${chargerId}?`))return;x.s.chargers=x.s.chargers.filter(c=>c.id!==chargerId);audit('Deleted charger '+chargerId);save();renderAdminStations();toast('Charger deleted.');
}
function renderIoT(){
  document.getElementById('iotTable').innerHTML=`<table><thead><tr><th>Charger</th><th>Station</th><th>Status</th><th>Event</th><th>Energy (kWh)</th><th>Action</th></tr></thead><tbody>${allChargers().map(x=>`<tr><td>${esc(x.id)}</td><td>${esc(x.station.name)}</td><td>${pill(x.status)}</td><td><select class="field" id="iotType-${esc(x.id)}"><option>Heartbeat</option><option>PluggedIn</option><option>Charging</option><option>Finished</option><option>Fault</option></select></td><td><input class="field" id="iotEnergy-${esc(x.id)}" type="number" min="0" max="500" step="0.1" value="0" style="width:90px"></td><td><button class="btn" onclick="sendSensorEvent('${esc(x.id)}')">Send event</button></td></tr>`).join('')}</tbody></table>`;
  const events=db.sensorEvents.slice().reverse().slice(0,12);document.getElementById('sensorEventsTable').innerHTML=events.length?`<table><thead><tr><th>Time</th><th>Charger</th><th>Event</th><th>Energy</th><th>Result</th></tr></thead><tbody>${events.map(e=>`<tr><td>${dateTime(e.timestamp)}</td><td>${esc(e.chargerId)}</td><td>${esc(e.type)}</td><td>${Number(e.energyKwh||0).toFixed(1)} kWh</td><td>${esc(e.result||'Recorded')}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No sensor events have been received.</div>';
}
function sendSensorEvent(chargerId){
  if(!canManage())return;const x=findCharger(chargerId);if(!x)return;const type=document.getElementById('iotType-'+chargerId).value,kwh=Number(document.getElementById('iotEnergy-'+chargerId).value);if(!Number.isFinite(kwh)||kwh<0||kwh>500){toast('Enter a valid energy reading.');return;}
  const active=db.sessions.find(s=>s.chargerId===chargerId&&s.status==='InProgress');let result='Recorded';
  if(type==='Fault'){x.c.status='OutOfService';if(active){active.status='Interrupted';active.endedAt=new Date().toISOString();}result='Charger marked out of service';}
  else if(type==='Charging'){if(!active){toast('No active charging session exists for this charger.');return;}if(kwh<active.energyKwh){toast('Energy reading cannot be lower than the previous reading.');return;}active.energyKwh=kwh;const r=db.reservations.find(r=>r.id===active.reservationId);const price=findCharger(chargerId)?.c.price||0;active.totalCost=Number((kwh*price).toFixed(2));result='Active session energy updated';if(r)notifyDriver(r.driverId,'Charging update',`Your session has delivered ${kwh.toFixed(1)} kWh.`);}
  else if(type==='PluggedIn'){if(x.c.status==='OutOfService'){toast('This charger is out of service.');return;}x.c.status='Reserved';}
  else if(type==='Finished'){x.c.status='Available';if(active){active.energyKwh=Math.max(active.energyKwh,kwh);active.totalCost=Number((active.energyKwh*x.c.price).toFixed(2));active.endedAt=new Date().toISOString();active.status='Completed';const reservation=db.reservations.find(r=>r.id===active.reservationId);if(reservation)reservation.status='Completed';if(!db.payments.some(p=>p.sessionId===active.id)){db.payments.push({id:id('pay'),sessionId:active.id,driverId:active.driverId,amount:active.totalCost,status:'Pending',gatewayRef:'CS-PAY-'+Date.now(),createdAt:new Date().toISOString(),attempts:0});}notifyDriver(active.driverId,'Charging completed','The charger reported that your session has finished. Payment is pending.');result='Session completed; payment is pending';}}
  else result='Heartbeat recorded';
  db.sensorEvents.push({id:id('evt'),chargerId,type,timestamp:new Date().toISOString(),energyKwh:kwh,result});audit(`IoT event ${type} received for ${chargerId}`);save();renderIoT();toast('Sensor event recorded.');
}
function renderSessions(){
  const rows=db.sessions.filter(s=>s.driverId===currentUser.id).sort((a,b)=>new Date(b.startedAt)-new Date(a.startedAt));
  document.getElementById('sessionsTable').innerHTML=rows.length?`<table><thead><tr><th>Session</th><th>Charger</th><th>Started</th><th>Energy</th><th>Cost</th><th>Payment</th><th>Action</th></tr></thead><tbody>${rows.map(s=>{const pay=db.payments.find(p=>p.sessionId===s.id);return `<tr><td>${esc(s.id)}</td><td>${esc(s.chargerId)}</td><td>${dateTime(s.startedAt)}</td><td>${Number(s.energyKwh||0).toFixed(1)} kWh</td><td>${money(s.totalCost)}</td><td>${pill(pay?.status||'Pending')}</td><td>${pay&&['Failed','Pending'].includes(pay.status)?`<button class="btn" onclick="retryPayment('${esc(pay.id)}')">Retry payment</button>`:'—'}</td></tr>`}).join('')}</tbody></table>`:'<div class="empty">No charging sessions yet.</div>';
}
function endSession(resId){
  const r=db.reservations.find(x=>x.id===resId&&x.driverId===currentUser.id),s=db.sessions.find(x=>x.reservationId===resId&&x.status==='InProgress'),x=findCharger(r?.chargerId);if(!r||!s||!x){toast('Active session not found.');return;}
  const methods=db.paymentMethods.filter(m=>m.driverId===currentUser.id);const defaultMethod=methods.find(m=>m.isDefault)||methods[0];showModal(`<h3>End charging session</h3><p>Enter the final energy reading.</p><form id="endForm"><div class="form-grid"><div class="form-item"><label>Energy delivered (kWh)</label><input class="field" id="energyInput" type="number" min="0.1" max="500" step="0.1" value="${Math.max(Number(s.energyKwh)||0,24.5)}" required></div><div class="form-item"><label>Saved payment method</label><select class="field" id="sessionPaymentMethod">${methods.map(m=>`<option value="${esc(m.id)}" ${m.id===defaultMethod?.id?'selected':''}>${esc(m.provider)} •••• ${esc(m.last4)}</option>`).join('')}</select></div><div class="form-item"><label>Payment result</label><select class="field" id="paymentResult"><option value="Paid">Approved</option><option value="Failed">Declined</option></select></div></div><div class="notice">Total = energy delivered × ${money(x.c.price)} per kWh. The charger is released when charging ends, regardless of payment result.</div><div class="modal-actions"><button class="btn secondary" type="button" onclick="closeModal()">Continue charging</button><button class="btn" type="submit">End session</button></div></form>`);
  document.getElementById('endForm').onsubmit=e=>{e.preventDefault();const methodsNow=db.paymentMethods.filter(m=>m.driverId===currentUser.id);if(!methodsNow.length){toast('Add a payment method before completing payment.');closeModal();go('paymentMethods');return;}const selectedMethod=methodsNow.find(m=>m.id===document.getElementById('sessionPaymentMethod').value)||methodsNow.find(m=>m.isDefault)||methodsNow[0];const kwh=Number(document.getElementById('energyInput').value),paymentStatus=document.getElementById('paymentResult').value;if(!Number.isFinite(kwh)||kwh<=0||kwh>500||kwh<(Number(s.energyKwh)||0)){toast('Enter a valid final energy reading not below the latest sensor reading.');return;}const total=Number((kwh*x.c.price).toFixed(2));s.energyKwh=kwh;s.totalCost=total;s.endedAt=new Date().toISOString();s.status='Completed';r.status='Completed';const lastSensorFault=db.sensorEvents.slice().reverse().find(ev=>ev.chargerId===x.c.id&&ev.type==='Fault');const lastSensorRecovery=db.sensorEvents.slice().reverse().find(ev=>ev.chargerId===x.c.id&&['Heartbeat','PluggedIn','Finished'].includes(ev.type));x.c.status=lastSensorFault&&(!lastSensorRecovery||new Date(lastSensorFault.timestamp)>new Date(lastSensorRecovery.timestamp))?'OutOfService':'Available';const pay={id:id('pay'),sessionId:s.id,driverId:currentUser.id,amount:total,status:paymentStatus,gatewayRef:'CS-PAY-'+Date.now(),paymentMethodId:selectedMethod.id,paymentMethodLast4:selectedMethod.last4,provider:selectedMethod.provider,createdAt:new Date().toISOString(),attempts:1};db.payments.push(pay);notifyDriver(currentUser.id,paymentStatus==='Paid'?'Payment successful':'Payment failed',paymentStatus==='Paid'?`Payment of ${money(total)} was completed.`:`Payment of ${money(total)} failed. Retry or update your payment method.`);audit('Ended session '+s.id+'; payment '+pay.status);save();closeModal();showModal(`<h3>Session completed</h3><p>The charging session has ended and the charger is now available.</p><div class="stat" style="box-shadow:none"><div class="stat-top">Charging cost</div><strong>${money(total)}</strong><small>${kwh.toFixed(1)} kWh × ${money(x.c.price)} / kWh</small></div><div class="notice">Payment status: ${esc(pay.status)} · Reference: ${esc(pay.gatewayRef)}</div><div class="modal-actions">${pay.status==='Failed'?`<button class="btn secondary" onclick="closeModal();go('paymentMethods')">Payment methods</button><button class="btn" onclick="retryPayment('${esc(pay.id)}')">Retry payment</button>`:`<button class="btn" onclick="closeModal();go('sessions')">View history</button>`}</div>`);};
}
function retryPayment(paymentId){
  const p=db.payments.find(x=>x.id===paymentId&&x.driverId===currentUser.id);if(!p||p.status==='Paid'){toast('Payment does not require a retry.');return;}
  const methods=db.paymentMethods.filter(m=>m.driverId===currentUser.id);if(!methods.length){toast('Add a payment method before retrying payment.');go('paymentMethods');return;}showModal(`<h3>Retry payment</h3><p>Amount due: ${money(p.amount)}</p><form id="retryPayForm"><div class="form-item"><label>Payment method</label><select class="field" id="retryMethod">${methods.map(m=>`<option value="${esc(m.id)}">${esc(m.provider)} •••• ${esc(m.last4)}</option>`).join('')}</select></div><div class="form-item"><label>Payment result</label><select class="field" id="retryResult"><option value="Paid">Approved</option><option value="Failed">Declined</option></select></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn">Submit payment</button></div></form>`);
  document.getElementById('retryPayForm').onsubmit=e=>{e.preventDefault();p.status=document.getElementById('retryResult').value;const method=methods.find(m=>m.id===document.getElementById('retryMethod').value);p.paymentMethodId=method.id;p.paymentMethodLast4=method.last4;p.provider=method.provider;p.attempts=(p.attempts||1)+1;p.lastAttemptAt=new Date().toISOString();audit('Payment retry '+p.id+': '+p.status);notifyDriver(p.driverId,p.status==='Paid'?'Payment successful':'Payment retry failed',`Payment ${p.id} status: ${p.status}.`);save();closeModal();renderSessions();toast(p.status==='Paid'?'Payment completed.':'Payment was declined.');};
}
// Bind the additional controls after the document has loaded.
document.getElementById('addPaymentMethodBtn').onclick=addPaymentMethod;

function openBooking(chargerId){
  const x=findCharger(chargerId);if(!x||['OutOfService','Occupied'].includes(x.c.status)){toast('This charger is not currently available.');return;}
  const vehicles=db.vehicles.filter(v=>v.driverId===currentUser.id),compatible=vehicles.filter(v=>v.connector===x.c.connector);
  if(!vehicles.length){toast('Add a vehicle before making a reservation.');go('vehicles');return;}
  if(!compatible.length){toast('No registered vehicle is compatible with this charger.');go('vehicles');return;}
  const options=compatible.map(v=>`<option value="${esc(v.id)}">${esc(v.plate)} · ${esc(v.connector)}</option>`).join('');
  showModal(`<h3>Reserve a charging slot</h3><p>${esc(x.s.name)} · ${esc(x.c.id)} · ${money(x.c.price)} / kWh</p><form id="bookingForm"><div class="form-grid"><div class="form-item"><label>Vehicle</label><select class="field" id="bookVehicle">${options}</select></div><div class="form-item"><label>Connector</label><input class="field" value="${esc(x.c.connector)}" disabled></div><div class="form-item"><label>Start time</label><input class="field" type="datetime-local" id="bookStart" required></div><div class="form-item"><label>End time</label><input class="field" type="datetime-local" id="bookEnd" required></div></div><div class="notice">No payment is taken when booking. Cost is calculated after charging.</div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn">Confirm reservation</button></div></form>`);
  const now=new Date(Date.now()+30*60000);now.setMinutes(Math.ceil(now.getMinutes()/15)*15,0,0);const start=document.getElementById('bookStart');start.value=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16);const end=new Date(now.getTime()+60*60000);document.getElementById('bookEnd').value=new Date(end.getTime()-end.getTimezoneOffset()*60000).toISOString().slice(0,16);
  document.getElementById('bookingForm').onsubmit=e=>{e.preventDefault();const a=new Date(start.value),b=new Date(document.getElementById('bookEnd').value);if(!(b>a)||a<new Date()){toast('Choose a valid future time window.');return;}if(['OutOfService','Occupied'].includes(x.c.status)||hasOverlap(chargerId,a,b)){toast('Reservation conflict: this charger is already booked for that time.');return;}const r={id:id('res'),bookingRef:'CS-'+Math.random().toString(36).slice(2,8).toUpperCase(),driverId:currentUser.id,driverName:currentUser.name,chargerId,stationId:x.s.id,vehicleId:document.getElementById('bookVehicle').value,startTime:a.toISOString(),endTime:b.toISOString(),status:'Confirmed',createdAt:new Date().toISOString()};db.reservations.push(r);audit('Created reservation '+r.bookingRef);notifyDriver(r.driverId,'Reservation confirmed',`Your booking ${r.bookingRef} is confirmed for ${dateTime(r.startTime)}.`);save();closeModal();toast('Reservation confirmed: '+r.bookingRef);go('reservations');};
}
function checkIn(resId){
  const r=db.reservations.find(x=>x.id===resId&&x.driverId===currentUser.id);if(!r||r.status!=='Confirmed'){toast('This reservation cannot be checked in.');return;}
  const now=Date.now(),start=new Date(r.startTime).getTime();if(now<start-15*60000){toast('Check-in opens 15 minutes before the reservation.');return;}if(now>start+15*60000){r.status='NoShow';const ch=findCharger(r.chargerId);if(ch&&ch.c.status==='Reserved')ch.c.status='Available';notifyDriver(r.driverId,'Reservation marked as no-show','The check-in grace period has expired.');save();renderReservations();toast('Reservation marked No-show.');return;}
  const ch=findCharger(r.chargerId);if(!ch||ch.c.status==='OutOfService'){toast('Charger is out of service. Contact the administrator.');return;}if(db.sessions.some(s=>s.reservationId===r.id)){toast('A charging session already exists for this reservation.');return;}ch.c.status='Occupied';r.status='InProgress';const session={id:id('ses'),reservationId:r.id,driverId:currentUser.id,chargerId:r.chargerId,stationId:r.stationId,startedAt:new Date().toISOString(),endedAt:null,energyKwh:0,totalCost:0,status:'InProgress'};db.sessions.push(session);notifyDriver(r.driverId,'Charging session started',`Your session for ${r.bookingRef} has started.`);audit('Checked in '+r.bookingRef);save();toast('Check-in successful. Charging session started.');renderReservations();
}
function cancelReservation(resId){const r=db.reservations.find(x=>x.id===resId&&x.driverId===currentUser.id);if(!r||r.status!=='Confirmed'){toast('This reservation cannot be cancelled.');return;}r.status='Cancelled';const ch=findCharger(r.chargerId);if(ch&&ch.c.status==='Reserved'&&!activeReservationForCharger(r.chargerId,r.id))ch.c.status='Available';notifyDriver(r.driverId,'Reservation cancelled',`Your reservation ${r.bookingRef} was cancelled.`);audit('Cancelled '+r.bookingRef);save();toast('Reservation cancelled.');renderReservations();}
function setChargerStatus(cid,status){if(!canManage()){toast('Administrator access required.');return;}const x=findCharger(cid);if(!x)return;if(status==='Available'&&activeReservationForCharger(cid)){toast('This charger has an active reservation.');renderAdminStations();return;}x.c.status=status;audit('Updated charger '+cid+' to '+status);save();toast('Charger status updated.');renderAdminStations();}
function renderReports(){
  const revenue=db.payments.filter(p=>p.status==='Paid').reduce((a,p)=>a+p.amount,0),completed=db.sessions.filter(s=>s.status==='Completed').length,energy=db.sessions.reduce((a,s)=>a+Number(s.energyKwh||0),0),cancelled=db.reservations.filter(r=>r.status==='Cancelled').length,noShows=db.reservations.filter(r=>r.status==='NoShow').length;
  document.getElementById('reportStats').innerHTML=[['Revenue',money(revenue),'₨'],['Completed sessions',completed,'✓'],['Energy delivered',energy.toFixed(1)+' kWh','ϟ'],['Reservations',db.reservations.length,'▣'],['Cancelled',cancelled,'×'],['No-shows',noShows,'!']].map(s=>`<div class="stat"><div class="stat-top">${s[0]}<span class="stat-icon">${s[2]}</span></div><strong>${s[1]}</strong><small>Based on platform records</small></div>`).join('');
  document.getElementById('reportTable').innerHTML=db.sessions.length?`<table><thead><tr><th>Session</th><th>Driver</th><th>Charger</th><th>Energy</th><th>Cost</th><th>Status</th></tr></thead><tbody>${db.sessions.map(s=>`<tr><td>${esc(s.id)}</td><td>${esc(db.users.find(u=>u.id===s.driverId)?.name||'Driver')}</td><td>${esc(s.chargerId)}</td><td>${Number(s.energyKwh||0).toFixed(1)} kWh</td><td>${money(s.totalCost)}</td><td>${pill(s.status)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No session data available.</div>';
  document.getElementById('utilizationTable').innerHTML=`<table><thead><tr><th>Charger</th><th>Station</th><th>Sessions</th><th>Reservations</th><th>Current status</th></tr></thead><tbody>${allChargers().map(x=>`<tr><td>${esc(x.id)}</td><td>${esc(x.station.name)}</td><td>${db.sessions.filter(s=>s.chargerId===x.id).length}</td><td>${db.reservations.filter(r=>r.chargerId===x.id).length}</td><td>${pill(x.status)}</td></tr>`).join('')}</tbody></table>`;
  document.getElementById('paymentsReportTable').innerHTML=db.payments.length?`<table><thead><tr><th>Payment</th><th>Driver</th><th>Amount</th><th>Status</th><th>Attempts</th><th>Action</th></tr></thead><tbody>${db.payments.map(p=>`<tr><td>${esc(p.gatewayRef||p.id)}</td><td>${esc(db.users.find(u=>u.id===p.driverId)?.name||'Driver')}</td><td>${money(p.amount)}</td><td>${pill(p.status)}</td><td>${p.attempts||1}</td><td>${p.status==='Paid'?`<button class="btn danger" onclick="refundPayment('${esc(p.id)}')">Refund</button>`:'—'}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No payment transactions.</div>';
  const auditRows=db.audit.slice().reverse().slice(0,30);document.getElementById('auditReportTable').innerHTML=auditRows.length?`<table><thead><tr><th>Time</th><th>User</th><th>Action</th></tr></thead><tbody>${auditRows.map(a=>`<tr><td>${dateTime(a.time)}</td><td>${esc(a.user)}</td><td>${esc(a.action)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No administrative activity recorded.</div>';
}
function refundPayment(paymentId){if(!canManage())return;const p=db.payments.find(x=>x.id===paymentId);if(!p||p.status!=='Paid'){toast('Only paid transactions can be refunded.');return;}if(!confirm(`Refund ${money(p.amount)}?`))return;p.status='Refunded';p.refundedAt=new Date().toISOString();audit('Refunded payment '+p.id);notifyDriver(p.driverId,'Payment refunded',`A refund of ${money(p.amount)} was recorded.`);save();renderReports();toast('Refund recorded.');}

function expireNoShows(){
  const now=Date.now();let changed=false;
  for(const r of db.reservations){
    if(r.status!=='Confirmed')continue;
    const start=new Date(r.startTime).getTime(),ch=findCharger(r.chargerId);
    if(now>start+15*60000){r.status='NoShow';if(ch&&ch.c.status==='Reserved'&&!activeReservationForCharger(r.chargerId,r.id))ch.c.status='Available';notifyDriver(r.driverId,'Reservation marked as no-show',`The check-in period for ${r.bookingRef} expired.`);changed=true;}
    else if(now>=start&&ch&&ch.c.status==='Available'){ch.c.status='Reserved';changed=true;}
  }
  if(changed)save();
}

function renderVehicles(){const rows=db.vehicles.filter(v=>v.driverId===currentUser.id);document.getElementById('vehiclesTable').innerHTML=rows.length?`<table><thead><tr><th>Plate number</th><th>Connector</th><th>Battery capacity</th><th>Action</th></tr></thead><tbody>${rows.map(v=>`<tr><td class="td-main">${esc(v.plate)}</td><td>${esc(v.connector)}</td><td>${Number(v.battery).toFixed(1)} kWh</td><td><button class="btn secondary" onclick="editVehicle('${esc(v.id)}')">Edit</button> <button class="btn danger" onclick="deleteVehicle('${esc(v.id)}')">Remove</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No vehicles registered. Add a vehicle to reserve a charger.</div>';}
function editVehicle(vehicleId){const v=db.vehicles.find(x=>x.id===vehicleId&&x.driverId===currentUser.id);if(!v)return;if(db.reservations.some(r=>r.vehicleId===vehicleId&&['Confirmed','InProgress'].includes(r.status))){toast('A vehicle with an active reservation cannot be edited.');return;}showModal(`<h3>Edit vehicle</h3><form id="editVehicleForm"><div class="form-grid"><div class="form-item"><label>Plate number</label><input class="field" id="editVehiclePlate" maxlength="20" required value="${esc(v.plate)}"></div><div class="form-item"><label>Connector type</label><select class="field" id="editVehicleConnector"><option ${v.connector==='CCS2'?'selected':''}>CCS2</option><option ${v.connector==='Type 2'?'selected':''}>Type 2</option><option ${v.connector==='CHAdeMO'?'selected':''}>CHAdeMO</option><option ${v.connector==='NACS'?'selected':''}>NACS</option><option ${v.connector==='GB/T'?'selected':''}>GB/T</option></select></div><div class="form-item"><label>Battery capacity (kWh)</label><input class="field" id="editVehicleBattery" type="number" min="1" max="300" step="0.1" required value="${Number(v.battery)}"></div></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">Cancel</button><button class="btn">Save changes</button></div></form>`);document.getElementById('editVehicleForm').onsubmit=e=>{e.preventDefault();const plate=document.getElementById('editVehiclePlate').value.trim(),battery=Number(document.getElementById('editVehicleBattery').value);if(!plate||!Number.isFinite(battery)||battery<=0||battery>300){toast('Enter valid vehicle information.');return;}if(db.vehicles.some(x=>x.id!==v.id&&x.plate.toLowerCase()===plate.toLowerCase())){toast('This plate number is already registered.');return;}v.plate=plate;v.connector=document.getElementById('editVehicleConnector').value;v.battery=battery;audit('Updated vehicle '+plate);save();closeModal();renderVehicles();toast('Vehicle updated.');};}


