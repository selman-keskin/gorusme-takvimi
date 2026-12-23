"use strict";
const $=id=>document.getElementById(id);
const STORAGE="bk-meetings-v1";
const names=["Çok önemli","Önemli","Normal","Düşük","Çok düşük"];
const pad=n=>String(n).padStart(2,"0");
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const now=()=>new Date();
const parse=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d,12)};
const stamp=d=>iso(d)+"T"+pad(d.getHours())+":"+pad(d.getMinutes());
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const monday=d=>addDays(d,-((d.getDay()+6)%7));
const monthStart=d=>new Date(d.getFullYear(),d.getMonth(),1,12);
const nextMonth=(d,n=1)=>new Date(d.getFullYear(),d.getMonth()+n,1,12);
const yearStart=d=>new Date(d.getFullYear(),0,1,12);
const monthName=d=>new Intl.DateTimeFormat("tr-TR",{month:"long"}).format(d);
const fullDate=d=>new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"long",year:"numeric"}).format(d);
const formatted=s=>{const [d,t]=s.split("T");return d.split("-").reverse().join(".")+" · "+t.slice(0,5)};
function weekNumber(d){const th=addDays(monday(d),3);const first=monday(new Date(th.getFullYear(),0,4,12));const utc=x=>Date.UTC(x.getFullYear(),x.getMonth(),x.getDate());return Math.floor((utc(monday(d))-utc(first))/604800000)+1}
function range(type,date){const d=typeof date==="string"?parse(date):date;if(type==="day")return [iso(d),iso(addDays(d,1))];if(type==="week")return [iso(monday(d)),iso(addDays(monday(d),7))];if(type==="month")return [iso(monthStart(d)),iso(nextMonth(d))];if(type==="year")return [iso(yearStart(d)),iso(new Date(d.getFullYear()+1,0,1,12))];return null}
function within(s,r){return !r||(s>=r[0]&&s<r[1])}
const partyTypes=["firm","person","unspecified"];
function validParty(r){
 return (r.partyType===undefined||partyTypes.includes(r.partyType))
 && [r.companyName,r.personName].every(v=>v===undefined||(typeof v==="string"&&v.length<=180))
 && (r.people===undefined||(Array.isArray(r.people)&&r.people.every(p=>p&&typeof p.name==="string"&&p.name.length<=180&&typeof p.title==="string"&&p.title.length<=180)));
}
function partyPeople(r){
 if(Array.isArray(r.people))return r.people.map(p=>({name:p.name,title:p.title}));
 return r.personName?[{name:r.personName,title:""}]:[];
}
function partyValues(type,company,people){
 const partyType=partyTypes.includes(type)?type:"unspecified";
 const contacts=partyType==="unspecified"?[]:people.map(p=>({name:p.name.trim(),title:p.title.trim()})).filter(p=>p.name||p.title);
 return {partyType,companyName:partyType==="firm"?company.trim():"",personName:contacts[0]?.name||"",people:contacts};
}
function partyDetails(r){
 const type=r.partyType||"unspecified";
 const people=partyPeople(r).filter(p=>p.name||p.title).map(p=>["Kişi",p.name&&p.title?p.name+" — "+p.title:(p.name||p.title)]);
 if(type==="firm")return [["Firma",r.companyName||"Belirtilmedi"],...people];
 if(type==="person")return people.length?people:[["Şahıs","İsim belirtilmedi"]];
 return [];
}
function normalizeSearch(value){
 return String(value??"").toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").trim();
}
function matchesSearch(record,query){
 const terms=normalizeSearch(query).split(/\s+/).filter(Boolean);
 if(!terms.length)return true;
 const fields=[record.title,record.companyName,record.personName,record.notes,...partyPeople(record).flatMap(p=>[p.name,p.title])];
 const searchable=fields.map(normalizeSearch).join(" ");
 return terms.every(term=>searchable.includes(term));
}
function validRecord(r){return r&&validParty(r)&&typeof r.id==="string"&&typeof r.title==="string"&&r.title.trim()&&r.title.length<=180&&typeof r.notes==="string"&&r.notes.length<=20000&&Number.isInteger(r.priority)&&r.priority>=1&&r.priority<=5&&[r.created,r.meeting].every(s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)&&!isNaN(new Date(s).getTime()))}
let records=[];let storageError=false;try{const raw=localStorage.getItem(STORAGE);if(raw){const data=JSON.parse(raw);if(!Array.isArray(data)||!data.every(validRecord))throw new Error("invalid");records=data}}catch(e){storageError=true}
let displayed=monthStart(now()),anchor=iso(now()),filter={type:"all",date:anchor},editing=null,priority=3,deleting=null,partyType="unspecified",searchQuery="";
let toastTimer;
function toast(s){$("toast").textContent=s;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,4000)}
function commit(items){try{if(storageError)throw new Error("storage unavailable");localStorage.setItem(STORAGE,JSON.stringify(items));records=items;render();return true}catch(e){toast("Kayıt saklanamadı. Tarayıcı depolamasını kontrol edin.");return false}}
function setFilter(type,date=anchor){filter={type,date};anchor=date;if(type!=="all"&&type!=="week")displayed=monthStart(parse(date));render()}
function filterHeading(){const d=parse(filter.date),r=range(filter.type,d);switch(filter.type){case "day":return fullDate(d);case "week":return fullDate(parse(r[0]))+" – "+fullDate(addDays(parse(r[1]),-1));case "month":return monthName(d)+" "+d.getFullYear();case "year":return d.getFullYear()+" yılı";default:return "Tüm görüşmeler"}}
function make(tag,cl,txt){const n=document.createElement(tag);if(cl)n.className=cl;if(txt!=null)n.textContent=txt;return n}
function icon(path){const n=document.createElementNS("http://www.w3.org/2000/svg","svg");n.setAttribute("viewBox","0 0 24 24");n.setAttribute("aria-hidden","true");const p=document.createElementNS(n.namespaceURI,"path");p.setAttribute("d",path);n.append(p);return n}
function renderRecords(){
 const r=range(filter.type,filter.date);
 const filtered=records.filter(m=>within(m.meeting.slice(0,10),r)&&matchesSearch(m,searchQuery));
 const sort=$("sort").value;
 filtered.sort((a,b)=>sort==="importance"?a.priority-b.priority||b.meeting.localeCompare(a.meeting):sort==="created"?b.created.localeCompare(a.created):b.meeting.localeCompare(a.meeting));
 $("records-title").textContent=filterHeading();$("recordCount").textContent=filtered.length+(searchQuery?" eşleşen görüşme":" görüşme");
 const box=$("records");box.replaceChildren();
 if(!filtered.length){const empty=make("div","empty");empty.append(icon("M5 4h14v16H5zM8 2v4m8-4v4M5 9h14m-10 5h6"),make("h3",null,searchQuery?"Aramanıza uygun görüşme yok":filter.type==="all"?"Henüz görüşme kaydı yok":"Bu dönemde görüşme yok"),make("p",null,searchQuery?"Başka bir kelime deneyin veya takvimde Tümü seçeneğini kullanın.":"Yeni kayıt oluşturabilir veya takvimden başka bir dönem seçebilirsiniz."));box.append(empty);return}
 for(const m of filtered){const card=make("article","meeting");card.tabIndex=0;card.setAttribute("aria-label",m.title+" görüşmesini düzenle");card.onclick=()=>openEditor(m);card.onkeydown=e=>{if(e.target===card&&(e.key==="Enter"||e.key===" ")){e.preventDefault();openEditor(m)}};
 const top=make("div","meeting-top");const p=make("div","priority p"+m.priority,m.priority);p.title=names[m.priority-1];p.setAttribute("aria-label","Önem: "+m.priority+" – "+names[m.priority-1]);const main=make("div","meeting-main");main.append(make("h3",null,m.title));const details=partyDetails(m);if(details.length){const party=make("div","meeting-party");for(const [label,value] of details){const item=make("span");item.append(make("strong",null,label+": "),document.createTextNode(value));party.append(item)}main.append(party)}const meta=make("div","meta");for(const [label,value] of [["Kayıt",m.created],["Görüşme",m.meeting]]){const item=make("span");item.append(make("strong",null,label+": "),document.createTextNode(formatted(value)));meta.append(item)}main.append(meta);
 const actions=make("div","row-actions");const edit=make("button","icon-btn");edit.type="button";edit.title="Düzenle";edit.setAttribute("aria-label",m.title+" düzenle");edit.append(icon("m15 5 4 4M4 20l4-1 12-12-4-4L4 15z"));edit.onclick=e=>{e.stopPropagation();openEditor(m)};
 const del=make("button","icon-btn remove");del.type="button";del.title="Sil";del.setAttribute("aria-label",m.title+" sil");del.append(icon("M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"));del.onclick=e=>{e.stopPropagation();deleting=m.id;$("deleteMessage").textContent="“"+m.title+"” kaydı kalıcı olarak silinsin mi?";$("deleteDialog").showModal()};actions.append(edit,del);top.append(p,main,actions);card.append(top);if(m.notes)card.append(make("div","record-note",m.notes));box.append(card)}
}
function renderCalendar(){
 $("monthFilter").textContent=monthName(displayed);$("yearFilter").textContent=displayed.getFullYear();const r=range(filter.type,filter.date);const counts={};$("calendarLegend").textContent=searchQuery?"Eşleşen görüşme var":"Görüşme var";for(const m of records){if(!matchesSearch(m,searchQuery))continue;const day=m.meeting.slice(0,10);counts[day]=(counts[day]||0)+1}
 const g=$("calendar");g.replaceChildren();
 for(const label of ["Hf","Pt","Sa","Ça","Pe","Cu","Ct","Pa"])g.append(make("div","weekday",label));
 const first=monday(monthStart(displayed));const offset=(displayed.getDay()+6)%7;const rows=Math.ceil((offset+addDays(nextMonth(displayed),-1).getDate())/7);
 for(let w=0;w<rows;w++){const start=addDays(first,w*7),ws=iso(start);const week=make("button","week-number",weekNumber(start));week.title="Hafta "+weekNumber(start)+" · "+fullDate(start)+" – "+fullDate(addDays(start,6));week.setAttribute("aria-label",week.title);if(filter.type==="week"&&range("week",filter.date)[0]===ws)week.classList.add("selected");else if(r&&within(ws,r))week.classList.add("in-range");week.onclick=()=>setFilter("week",ws);g.append(week);
 for(let i=0;i<7;i++){const d=addDays(start,i),s=iso(d),n=counts[s]||0;const btn=make("button","day",d.getDate());if(d.getMonth()!==displayed.getMonth())btn.classList.add("outside");if(n){btn.classList.add("has");btn.append(make("span","count",n))}if(s===iso(now()))btn.classList.add("today");if(r&&within(s,r))btn.classList.add(filter.type==="day"?"selected":"in-range");btn.title=fullDate(d)+" · "+n+" görüşme";btn.setAttribute("aria-label",btn.title);btn.setAttribute("aria-pressed",String(!!r&&within(s,r)));btn.onclick=()=>setFilter("day",s);g.append(btn)}}
 for(const [id,t] of [["allFilter","all"],["dayFilter","day"],["weekFilter","week"],["monthMode","month"],["yearMode","year"]]){$(id).classList.toggle("active",filter.type===t);$(id).setAttribute("aria-pressed",String(filter.type===t))}
}
function render(){renderRecords();renderCalendar()}
function updateSearch(){
 searchQuery=$("search").value.trim();
 $("clearSearch").hidden=!$("search").value.length;
 render();
}
$("search").addEventListener("input",updateSearch);
$("search").addEventListener("keydown",e=>{if(e.key==="Escape"){$("search").value="";updateSearch()}});
$("clearSearch").onclick=()=>{$("search").value="";updateSearch();$("search").focus()};

function navigate(n){displayed=nextMonth(displayed,n);anchor=iso(displayed);renderCalendar()}
$("prev").onclick=()=>navigate(-1);$("next").onclick=()=>navigate(1);$("today").onclick=()=>setFilter("day",iso(now()));$("allFilter").onclick=()=>setFilter("all");$("dayFilter").onclick=()=>setFilter("day",anchor);$("weekFilter").onclick=()=>setFilter("week",anchor);$("monthMode").onclick=()=>setFilter("month",iso(displayed));$("yearMode").onclick=()=>setFilter("year",iso(displayed));$("monthFilter").onclick=()=>setFilter("month",iso(displayed));$("yearFilter").onclick=()=>setFilter("year",iso(displayed));$("sort").onchange=renderRecords;
function drawPriority(){const picker=$("priorityPicker");picker.replaceChildren();for(let i=1;i<=5;i++){const b=make("button","priority-choice"+(priority===i?" active":""));b.type="button";b.setAttribute("aria-label",i+" – "+names[i-1]);b.setAttribute("aria-pressed",String(i===priority));b.append(make("span","priority p"+i,i));b.onclick=()=>{priority=i;drawPriority();picker.children[i-1].focus()};picker.append(b)}$("priorityDescription").textContent=priority+" · "+names[priority-1]}
function initTimeSelects(){for(const [id,max] of [["hour",24],["minute",60]]){const select=$(id);select.replaceChildren();for(let n=0;n<max;n++){const opt=make("option",null,pad(n));opt.value=pad(n);select.append(opt)}}}
initTimeSelects();
function drawParty(){
 for(const b of document.querySelectorAll("[data-party]")){const active=b.dataset.party===partyType;b.setAttribute("aria-pressed",String(active));b.classList.toggle("active",active)}
 $("partyFields").hidden=partyType==="unspecified";$("companyFields").hidden=partyType!=="firm";
 
}
function addPersonRow(person={name:"",title:""},focus=false){
 const row=make("div","person-row");
 const name=make("input","person-name");name.type="text";name.maxLength=180;name.placeholder="Adı soyadı";name.setAttribute("aria-label","Kişinin adı soyadı");name.value=person.name;
 const title=make("input","person-title");title.type="text";title.maxLength=180;title.placeholder="Ünvan";title.setAttribute("aria-label","Kişinin ünvanı");title.value=person.title;
 const remove=make("button","person-remove","−");remove.type="button";remove.setAttribute("aria-label","Kişiyi kaldır");remove.title="Kişiyi kaldır";remove.onclick=()=>{row.remove();if(!$("peopleList").children.length)addPersonRow()};
 row.append(title,name,remove);$("peopleList").append(row);if(focus)title.focus();
}
function readPeople(){return Array.from($("peopleList").children,row=>({name:row.querySelector(".person-name").value,title:row.querySelector(".person-title").value}))}
function resetPeople(people){$("peopleList").replaceChildren();if(!people.length)addPersonRow();else people.forEach(person=>addPersonRow(person))}
$("addPerson").onclick=()=>addPersonRow(undefined,true);
for(const b of document.querySelectorAll("[data-party]"))b.onclick=()=>{partyType=b.dataset.party;drawParty()};
function openEditor(m=null){editing=m;priority=m?m.priority:3;partyType=m?.partyType||"unspecified";$("companyName").value=m?.companyName||"";resetPeople(m?partyPeople(m):[]);drawParty();$("dialogTitle").textContent=m?"Görüşmeyi düzenle":"Yeni görüşme";$("title").value=m?m.title:"";$("notes").value=m?m.notes:"";$("created").value=m?formatted(m.created):"Kaydedilirken otomatik oluşturulur";const date=m?m.meeting:((filter.type==="day"||!within(iso(now()),range(filter.type,filter.date))?filter.date:iso(now()))+"T"+stamp(now()).split("T")[1]);$("date").value=date.split("T")[0];const [hh,mm]=date.split("T")[1].split(":");$("hour").value=hh;$("minute").value=mm;$("formError").textContent="";drawPriority();$("editor").showModal();$("title").focus()}
$("add").onclick=()=>openEditor();$("cancel").onclick=$("closeEditor").onclick=()=>$("editor").close();
$("meetingForm").onsubmit=e=>{e.preventDefault();const title=$("title").value.trim();if(!title){$("formError").textContent="Görüşme başlığı boş olamaz.";return}const record={id:editing?editing.id:crypto.randomUUID(),title,created:editing?editing.created:stamp(now()),meeting:$("date").value+"T"+$("hour").value+":"+$("minute").value,notes:$("notes").value.trim(),priority,...partyValues(partyType,$("companyName").value,readPeople())};if(!validRecord(record)){$("formError").textContent="Tarih ve saat bilgilerini kontrol edin.";return}const next=editing?records.map(r=>r.id===editing.id?record:r):[...records,record];if(!commit(next)){$("formError").textContent="Kayıt saklanamadı.";return}$("editor").close();if(!within(record.meeting.slice(0,10),range(filter.type,filter.date)))setFilter(filter.type==="all"?"all":filter.type,record.meeting.slice(0,10));displayed=monthStart(parse(record.meeting.slice(0,10)));anchor=record.meeting.slice(0,10);render();toast("Görüşme kaydedildi.")};
$("cancelDelete").onclick=()=>$("deleteDialog").close();$("confirmDelete").onclick=()=>{if(commit(records.filter(m=>m.id!==deleting))){$("deleteDialog").close();toast("Görüşme silindi.")}};
$("backup").onclick=()=>{$("backupStatus").textContent="";$("backupDialog").showModal()};$("closeBackup").onclick=()=>$("backupDialog").close();
$("export").onclick=()=>{const blob=new Blob([JSON.stringify({version:1,records},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=make("a");a.href=url;a.download="gorusme-takvimi-"+iso(now())+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$("backupStatus").textContent="Yedek oluşturuldu."};
$("importFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>10000000)throw new Error("size");const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.records)||!data.records.every(validRecord))throw new Error("invalid");const merged=new Map(records.map(r=>[r.id,r]));for(const r of data.records)if(!merged.has(r.id))merged.set(r.id,r);if(commit([...merged.values()]))$("backupStatus").textContent="Yedek içe aktarıldı.";else $("backupStatus").textContent="İçe aktarma başarısız."}catch(e){$("backupStatus").textContent="Geçerli bir Görüşme Takvimi yedek dosyası seçin."}finally{e.target.value=""}};
if(storageError)toast("Tarayıcı kayıtlarına erişilemiyor. Kayıtlar değiştirilmedi.");render();
