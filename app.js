(() => {
const cfg = window.FIX_TOSS_CONFIG || {};
const url = cfg.SUPABASE_URL;
const key = cfg.SUPABASE_PUBLISHABLE_KEY;
const $ = id => document.getElementById(id);
let client = null, editingId = null;
if (window.supabase && url && key && !key.includes("PASTE_")) client = window.supabase.createClient(url,key);

function showTab(name){
 document.querySelectorAll(".view").forEach(v=>v.classList.toggle("hidden",v.id!==name));
 document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));
 if(name==="home"||name==="toss"||name==="results") loadTosses();
}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function card(t){return `<article class="card"><div class="tag">MATCH ${String(t.match_no||1).padStart(2,"0")} · ${esc(t.match_date||"")}</div><div class="teams"><span>${esc(t.team_a||"Team A")}</span><span>VS</span><span>${esc(t.team_b||"Team B")}</span></div><hr><p>Prediction: <b>${esc(t.prediction||"Awaiting admin update")}</b></p><p class="muted">Result: ${esc(t.result||"pending").toUpperCase()}</p><strong style="color:#e5c46f;font-size:24px">${Number(t.odds||1.95).toFixed(2)}</strong></article>`;}
async function loadTosses(){
 if(!client){$("todayCards").innerHTML='<div class="panel">Supabase key is missing. Check config.js.</div>';return;}
 const {data,error}=await client.from("tosses").select("*").eq("published",true).order("match_date",{ascending:false}).order("match_no",{ascending:true}).limit(50);
 if(error){$("todayCards").innerHTML=`<div class="panel">Could not load tosses: ${esc(error.message)}</div>`;return;}
 const rows=data||[], today=new Date().toISOString().slice(0,10), todays=rows.filter(x=>x.match_date===today);
 $("todayCards").innerHTML=todays.length?todays.map(card).join(""):'<div class="panel muted">No toss updates published for today yet.</div>';
 $("allCards").innerHTML=rows.length?rows.map(card).join(""):'<div class="panel muted">No published toss updates yet.</div>';
 const results=rows.filter(x=>x.result==="win"||x.result==="loss");
 $("resultCards").innerHTML=results.length?results.map(card).join(""):'<div class="panel muted">No results published yet.</div>';
 if(client.auth.getSession) {const {data:s}=await client.auth.getSession();if(s?.session) renderAdminList();}
}
function msg(id,text){$(id).textContent=text;}
$("loginBtn").addEventListener("click",async()=>{
 if(!client){msg("loginMsg","Supabase config is missing. Check config.js.");return;}
 const email=$("email").value.trim(),password=$("password").value;
 if(!email||!password){msg("loginMsg","Enter admin email and password.");return;}
 const {data,error}=await client.auth.signInWithPassword({email,password});
 if(error){msg("loginMsg",error.message);return;}
 $("adminPanel").classList.remove("hidden");msg("loginMsg","Login successful.");renderAdminList();
});
async function renderAdminList(){
 if(!client)return;
 const {data,error}=await client.from("tosses").select("*").order("match_date",{ascending:false}).limit(20);
 if(error){$("adminList").innerHTML=`<p class="muted">${esc(error.message)}</p>`;return;}
 $("adminList").innerHTML=(data||[]).map(t=>`<div class="panel"><b>${esc(t.team_a)} vs ${esc(t.team_b)}</b><p class="muted">${esc(t.match_date)} · ${esc(t.result)}</p><button class="secondary" data-edit="${esc(t.id)}">Edit</button></div>`).join("");
 document.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editToss((data||[]).find(t=>String(t.id)===b.dataset.edit))));
}
function editToss(t){if(!t)return;editingId=t.id;["match_date","match_no","team_a","team_b","prediction","odds","result","published"].forEach(k=>{if($(k).type==="checkbox")$(k).checked=!!t[k];else $(k).value=t[k]??"";});msg("adminMsg","Editing selected toss.");}
$("saveToss").addEventListener("click",async()=>{
 if(!client)return;
 const payload={match_date:$("match_date").value,match_no:Number($("match_no").value),team_a:$("team_a").value.trim(),team_b:$("team_b").value.trim(),prediction:$("prediction").value.trim(),odds:Number($("odds").value||1.95),result:$("result").value,published:$("published").checked};
 if(!payload.match_date||!payload.team_a||!payload.team_b){msg("adminMsg","Please enter date and both team names.");return;}
 let q=editingId?client.from("tosses").update(payload).eq("id",editingId):client.from("tosses").insert(payload);
 const {error}=await q;
 if(error){msg("adminMsg",error.message);return;}
 editingId=null;msg("adminMsg","Toss saved successfully.");loadTosses();renderAdminList();
});
$("logoutBtn").addEventListener("click",async()=>{await client.auth.signOut();$("adminPanel").classList.add("hidden");msg("loginMsg","Logged out.");});
if($("match_date"))$("match_date").value=new Date().toISOString().slice(0,10);
showTab("home");
})();