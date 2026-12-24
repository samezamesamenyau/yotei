const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const KEY = "yotei-prototype-v1";
const today = () => new Date().toISOString().slice(0,10);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let data = Object.assign({events:[],todos:[],diaries:{},shopping:[],meds:{},character:"",background:""},read());
const persist = () => localStorage.setItem(KEY,JSON.stringify(data));
const escapeHTML = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate = d => {if(!d)return "";const x=new Date(d+"T00:00:00");return `${x.getMonth()+1}/${x.getDate()} (${["日","月","火","水","木","金","土"][x.getDay()]})`;};

$("#todayLabel").textContent = fmtDate(today());
$("#diaryDate").value = today();
$("#eventDate").value = today();
$("#medDate").value = today();

function showPage(id){
  $$(".page").forEach(p=>p.classList.toggle("active",p.id===id));
  $$(".tab").forEach(b=>b.classList.toggle("active",b.dataset.page===id));
  if(id==="shopping"||id==="meds") $$(".tab").forEach(b=>b.classList.remove("active"));
}
$$(".tab").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$$("[data-quick]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.quick)));
$("#settingsBtn").addEventListener("click",()=>$("#settingsDialog").showModal());

function renderEvents(){
 const list=$("#eventList"), day=today();
 const events=data.events.filter(e=>e.date===day).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
 list.innerHTML=events.length?events.map(e=>`<div class="event-row"><div class="event-time">${escapeHTML(e.time||"終日")}</div><div><div class="event-name">${escapeHTML(e.title)}</div>${e.memo?`<div class="event-memo">${escapeHTML(e.memo)}</div>`:""}</div><div class="event-actions"><button data-edit="${e.id}">編集</button><button data-delete="${e.id}">削除</button></div></div>`).join(""):'<div class="empty">今日の予定はまだないよ ♡</div>';
 list.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{data.events=data.events.filter(e=>e.id!==b.dataset.delete);persist();renderEvents();});
 list.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editEvent(b.dataset.edit));
}
const eventDialog=$("#eventDialog");
$("#addEventBtn").onclick=()=>{ $("#eventForm").dataset.edit="";$("#eventTitle").value="";$("#eventDate").value=today();$("#eventTime").value="";$("#eventMemo").value="";eventDialog.showModal(); };
function editEvent(id){const e=data.events.find(x=>x.id===id);if(!e)return;$("#eventForm").dataset.edit=id;$("#eventTitle").value=e.title;$("#eventDate").value=e.date;$("#eventTime").value=e.time||"";$("#eventMemo").value=e.memo||"";eventDialog.showModal();}
$("#eventForm").addEventListener("submit",e=>{if(e.submitter?.value==="cancel")return;e.preventDefault();const id=$("#eventForm").dataset.edit;const item={id:id||crypto.randomUUID(),title:$("#eventTitle").value.trim(),date:$("#eventDate").value,time:$("#eventTime").value,memo:$("#eventMemo").value.trim()};if(!item.title||!item.date)return;if(id)data.events=data.events.map(x=>x.id===id?item:x);else data.events.push(item);persist();eventDialog.close();renderEvents();});

function renderTodos(){const ul=$("#todoList");ul.innerHTML=data.todos.length?data.todos.map(t=>`<li><input type="checkbox" data-check="${t.id}" ${t.done?"checked":""}><span class="${t.done?"checked":""}">${escapeHTML(t.text)}</span><button class="delete-item" data-todo-delete="${t.id}">×</button></li>`).join(""):'<li class="empty">ToDoは空っぽ ♡</li>';ul.querySelectorAll("[data-check]").forEach(x=>x.onchange=()=>{const t=data.todos.find(t=>t.id===x.dataset.check);if(t)t.done=x.checked;persist();renderTodos();});ul.querySelectorAll("[data-todo-delete]").forEach(x=>x.onclick=()=>{data.todos=data.todos.filter(t=>t.id!==x.dataset.todoDelete);persist();renderTodos();});}
$("#todoForm").onsubmit=e=>{e.preventDefault();const v=$("#todoInput").value.trim();if(!v)return;data.todos.push({id:crypto.randomUUID(),text:v,done:false});$("#todoInput").value="";persist();renderTodos();};

function renderShopping(){const ul=$("#shoppingList");ul.innerHTML=data.shopping.length?data.shopping.map(t=>`<li><input type="checkbox" data-shop-check="${t.id}" ${t.done?"checked":""}><span class="${t.done?"checked":""}">${escapeHTML(t.text)}</span><button class="delete-item" data-shop-del="${t.id}">×</button></li>`).join(""):'<li class="empty">買うものを追加してね ♡</li>';ul.querySelectorAll("[data-shop-check]").forEach(x=>x.onchange=()=>{const t=data.shopping.find(t=>t.id===x.dataset.shopCheck);t.done=x.checked;persist();renderShopping();});ul.querySelectorAll("[data-shop-del]").forEach(x=>x.onclick=()=>{data.shopping=data.shopping.filter(t=>t.id!==x.dataset.shopDel);persist();renderShopping();});}
$("#shoppingForm").onsubmit=e=>{e.preventDefault();const v=$("#shoppingInput").value.trim();if(!v)return;data.shopping.push({id:crypto.randomUUID(),text:v,done:false});$("#shoppingInput").value="";persist();renderShopping();};

function renderMeds(){const date=$("#medDate").value;const items=data.meds[date]||[];const ul=$("#medList");ul.innerHTML=items.length?items.map(m=>`<li><input type="checkbox" data-med="${m.id}" ${m.done?"checked":""}><span class="${m.done?"checked":""}">${escapeHTML(m.name)}</span><button class="delete-item" data-med-del="${m.id}">×</button></li>`).join(""):'<li class="empty">今日の記録はまだないよ ♡</li>';ul.querySelectorAll("[data-med]").forEach(x=>x.onchange=()=>{const m=items.find(m=>m.id===x.dataset.med);m.done=x.checked;data.meds[date]=items;persist();renderMeds();});ul.querySelectorAll("[data-med-del]").forEach(x=>x.onclick=()=>{data.meds[date]=items.filter(m=>m.id!==x.dataset.med);persist();renderMeds();});}
$("#medDate").onchange=renderMeds;
$("#medForm").onsubmit=e=>{e.preventDefault();const date=$("#medDate").value,name=$("#medName").value.trim();if(!name)return;data.meds[date]=data.meds[date]||[];data.meds[date].push({id:crypto.randomUUID(),name,done:false});$("#medName").value="";persist();renderMeds();};

function renderDiaryHistory(){const box=$("#diaryHistory");const entries=Object.entries(data.diaries).sort((a,b)=>b[0].localeCompare(a[0]));box.innerHTML=entries.length?entries.map(([d,v])=>`<div class="history-item"><b>${fmtDate(d)}　${escapeHTML(v.title||"無題の日記")}</b><p>${escapeHTML(v.text||"")}</p></div>`).join(""):'<div class="empty">日記はまだありません。</div>';}
function loadDiary(){const d=$("#diaryDate").value,v=data.diaries[d]||{title:"",text:""};$("#diaryTitle").value=v.title;$("#diaryText").value=v.text;}
$("#diaryDate").onchange=loadDiary;
$("#saveDiary").onclick=()=>{const d=$("#diaryDate").value;data.diaries[d]={title:$("#diaryTitle").value.trim(),text:$("#diaryText").value};persist();$("#diaryStatus").textContent="保存したよ ♡";renderDiaryHistory();};
function updateActivity(){const h=new Date().getHours();let label,time;if(h>=5&&h<9){label="起きて、朝の支度中";time="朝の光が差し込む時間";}else if(h>=9&&h<12){label="のんびり活動中";time="午前のひととき";}else if(h>=12&&h<14){label="ごはんの時間";time="おなかがすいたみたい";}else if(h>=14&&h<16){label="お昼寝中";time="午後のうとうとタイム";}else if(h>=16&&h<19){label="起きて過ごしているよ";time="夕方のひととき";}else if(h>=19&&h<21){label="夜ごはんの時間";time="ゆっくり食べよう";}else if(h>=21||h<5){label="すやすや眠っているよ";time="おやすみなさい";}else{label="ゆらゆらひと休み";time="夜の静かな時間";}$("#activityLabel").textContent=label;$("#activityTime").textContent=time;}
function loadImages(){if(data.character){$("#characterImage").src=data.character;$("#characterImage").hidden=false;$("#characterPlaceholder").hidden=true;}if(data.background){document.body.style.backgroundImage=`url("${data.background}")`;document.body.classList.add("custom-bg");}}
$("#characterUpload").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{data.character=r.result;persist();loadImages();};r.readAsDataURL(f);};
$("#removeCharacter").onclick=()=>{data.character="";persist();$("#characterImage").hidden=true;$("#characterImage").removeAttribute("src");$("#characterPlaceholder").hidden=false;};
$("#backgroundUpload").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{data.background=r.result;persist();loadImages();};r.readAsDataURL(f);};
$("#resetBackground").onclick=()=>{data.background="";persist();document.body.style.backgroundImage="";document.body.classList.remove("custom-bg");};
$("#exportData").onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="yotei-backup.json";a.click();URL.revokeObjectURL(a.href);};
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
renderEvents();renderTodos();renderShopping();renderMeds();renderDiaryHistory();loadDiary();loadImages();updateActivity();setInterval(updateActivity,60000);
