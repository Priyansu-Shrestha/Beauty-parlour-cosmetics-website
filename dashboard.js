const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ICONS = {Skincare:"🧴",Makeup:"💄",Haircare:"💇‍♀️",Fragrance:"🌸",Nails:"💅"};
const toast = m => { const t=$("toast"); t.textContent=m; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2500); };
const form = o => { const f = new FormData(); for (const k in o) f.append(k, o[k]); return f; };

// API lives on the Node server (port 3000). If this page was opened another way (file://, XAMPP Apache :80,
// VS Code Live Server :5500, ...) point at Node on the same host so the session cookie still works.
const API = (() => {
  if (location.protocol === "file:") return "http://localhost:3000/api.php";
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.port !== "3000") return `http://${location.hostname}:3000/api.php`;
  return "api.php";
})();
async function api(action, body){
  const r = await fetch(API + "?action=" + action, {method: body ? "POST" : "GET", body, credentials:"include"});
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { location.href = "login.html"; throw new Error("Unauthorized"); }
  if (!r.ok) throw new Error(d.error || "Request failed");
  return d;
}
const run = async (fn, okMsg) => { try { await fn(); if (okMsg) toast(okMsg); await loadAll(); } catch(e){ toast("❌ " + e.message); } };
const bind = (sel, key, fn) => document.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b.dataset[key]));

let D = {};

/* ---------- NAVIGATION ---------- */
const titles = {home:"Dashboard", products:"Products", services:"Studio Services", gallery:"Gallery", bookings:"Bookings", reviews:"Reviews", messages:"Messages", settings:"Site Settings"};
function show(v){
  document.querySelectorAll(".view").forEach(e => e.style.display = e.id === "v-" + v ? "block" : "none");
  document.querySelectorAll(".side a[data-v]").forEach(a => a.classList.toggle("on", a.dataset.v === v));
  $("vt").textContent = titles[v];
}
document.querySelectorAll(".side a[data-v]").forEach(a => a.onclick = () => show(a.dataset.v));
$("logout").onclick = async () => { await api("logout"); location.href = "login.html"; };
$("today").textContent = new Date().toDateString();

/* ---------- LOAD ---------- */
async function loadAll(){
  const [stats, products, services, bookings, messages, settings, gallery, reviews] = await Promise.all(
    ["stats","products","services","bookings","messages","settings","gallery","all_reviews"].map(a => api(a)));
  D = {stats, products, services, bookings, messages, settings, gallery, reviews};
  $("brand").textContent = settings.shop_name || "Glamour Touch";
  rHome(); rProducts(); rServices(); rBookings(); rMessages(); rGallery(); rReviews();
  if (!$("setForm").innerHTML) rSettings();
}

/* ---------- DASHBOARD ---------- */
function rHome(){
  const s = D.stats;
  $("bkDot").textContent = s.pending || ""; $("msgDot").textContent = s.unread || "";
  const k = [["🛍️","Products",s.products,"#ff3cac"],["💆","Services",s.services,"#7b5cff"],["📅","Bookings today",s.today,"#00e5ff"],
             ["⏳","Pending bookings",s.pending,"#ffb020"],["💬","Unread messages",s.unread,"#ff3cac"],["⚠️","Low stock (≤5)",s.low,"#ff3b5c"]];
  $("kpis").innerHTML = k.map(x => `<div class="kpi" style="--c:${x[3]}"><span>${x[0]}</span><b>${x[2]}</b><small>${x[1]}</small></div>`).join("");
  const max = Math.max(1, ...s.week.map(w => w.c));
  $("bars").innerHTML = s.week.map(w => `<div class="bar"><b>${w.c}</b><div class="col"><i style="height:${w.c/max*100}%"></i></div><small>${w.d}</small></div>`).join("");
  $("cats").innerHTML = s.cats.map(c => `<div class="catrow"><span>${esc(c.category)}</span><b>${c.c}</b></div>`).join("") || "<p>No products yet</p>";
  $("recent").innerHTML = s.recent.map(b => `<tr><td>${esc(b.name)}</td><td>${esc(b.phone)}</td><td>${esc(b.service)}</td><td>${b.appointment.slice(0,16)}</td><td><span class="pill st-${b.status}">${b.status}</span></td></tr>`).join("") || "<tr><td colspan='5'>No bookings yet</td></tr>";
}

/* ---------- PRODUCTS ---------- */
function rProducts(){
  $("pTable").innerHTML = D.products.map(p => `<tr>
    <td>${p.image ? `<img src="uploads/${esc(p.image)}">` : (ICONS[p.category] || "✨")}</td>
    <td>${p.featured == 1 ? "⭐ " : ""}${esc(p.name)}</td><td>${esc(p.category)}</td>
    <td>Rs. ${Number(p.price)}</td><td class="${p.stock <= 5 ? "low" : ""}">${p.stock}</td>
    <td><button class="btn sm out" data-ep="${p.id}">Edit</button><button class="btn sm del" data-dp="${p.id}">Delete</button></td></tr>`).join("")
    || "<tr><td colspan='6'>No products</td></tr>";
  bind("[data-ep]", "ep", editProduct);
  bind("[data-dp]", "dp", id => confirm("Delete this product?") && run(() => api("delete_product", form({id})), "Product deleted"));
}
function resetP(){
  ["pId","pName","pCat","pPrice","pOld","pDesc","pImg"].forEach(i => $(i).value = "");
  $("pStock").value = 10; $("pFeat").checked = false;
  $("pFormTitle").textContent = "➕ Add New Product"; $("pCancel").style.display = "none";
}
function editProduct(id){
  const p = D.products.find(x => x.id == id);
  $("pId").value = p.id; $("pName").value = p.name; $("pCat").value = p.category; $("pPrice").value = p.price;
  $("pOld").value = p.old_price || ""; $("pStock").value = p.stock; $("pDesc").value = p.description || "";
  $("pFeat").checked = p.featured == 1;
  $("pFormTitle").textContent = "✏️ Edit Product (leave image empty to keep current)";
  $("pCancel").style.display = "inline-block"; window.scrollTo({top:0, behavior:"smooth"});
}
$("pCancel").onclick = resetP;
$("pSave").onclick = () => run(async () => {
  const fd = form({id:$("pId").value, name:$("pName").value, category:$("pCat").value, price:$("pPrice").value,
    old_price:$("pOld").value, stock:$("pStock").value, featured:$("pFeat").checked ? 1 : 0, description:$("pDesc").value});
  if ($("pImg").files[0]) fd.append("image", $("pImg").files[0]);
  await api("save_product", fd); resetP();
}, "✅ Product saved");

/* ---------- SERVICES ---------- */
function rServices(){
  const types = [...new Set(D.services.map(s => s.type).filter(Boolean))];
  $("sTypeList").innerHTML = types.map(t => `<option value="${esc(t)}"></option>`).join("");
  $("sTable").innerHTML = D.services.map(s => `<tr><td style="font-size:1.5rem">${esc(s.icon)}</td><td>${esc(s.name)}</td><td>${esc(s.type)}</td><td>Rs. ${Number(s.price)}</td>
    <td><button class="btn sm out" data-es="${s.id}">Edit</button><button class="btn sm del" data-ds="${s.id}">Delete</button></td></tr>`).join("")
    || "<tr><td colspan='5'>No services</td></tr>";
  bind("[data-es]", "es", id => {
    const s = D.services.find(x => x.id == id);
    $("sId").value = s.id; $("sName").value = s.name; $("sIcon").value = s.icon; $("sType").value = s.type; $("sPrice").value = s.price;
    $("sFormTitle").textContent = "✏️ Edit Service"; $("sCancel").style.display = "inline-block"; window.scrollTo({top:0, behavior:"smooth"});
  });
  bind("[data-ds]", "ds", id => confirm("Delete this service?") && run(() => api("delete_service", form({id})), "Service deleted"));
}
function resetS(){
  ["sId","sName","sIcon","sType","sPrice"].forEach(i => $(i).value = "");
  $("sFormTitle").textContent = "➕ Add Studio Service"; $("sCancel").style.display = "none";
}
$("sCancel").onclick = resetS;
$("sSave").onclick = () => run(async () => {
  await api("save_service", form({id:$("sId").value, name:$("sName").value, icon:$("sIcon").value, type:$("sType").value, price:$("sPrice").value}));
  resetS();
}, "✅ Service saved");

/* ---------- GALLERY ---------- */
function rGallery(){
  $("gList").innerHTML = D.gallery.map(g => `<div class="gitem"><img src="uploads/${esc(g.image)}"><small>${esc(g.caption)}</small>
    <button class="btn sm del" data-dg="${g.id}">Delete</button></div>`).join("") || `<p class="sub">No photos yet.</p>`;
  bind("[data-dg]", "dg", id => confirm("Delete this photo?") && run(() => api("delete_gallery", form({id})), "Photo deleted"));
}
$("gSave").onclick = () => run(async () => {
  if (!$("gImg").files[0]) throw new Error("Choose a photo first");
  const fd = form({caption: $("gCap").value}); fd.append("image", $("gImg").files[0]);
  await api("add_gallery", fd); $("gImg").value = $("gCap").value = "";
}, "✅ Photo uploaded");

/* ---------- BOOKINGS ---------- */
function rBookings(){
  const f = $("bFilter").value, q = $("bSearch").value.toLowerCase();
  const list = D.bookings.filter(b => (!f || b.status === f) && (b.name + b.phone).toLowerCase().includes(q));
  $("bTable").innerHTML = list.map(b => `<tr><td>${esc(b.name)}</td><td>${esc(b.phone)}</td><td>${esc(b.service)}</td><td>${b.appointment.slice(0,16)}</td>
    <td><select class="stsel st-${b.status}" data-bs="${b.id}">${["pending","confirmed","done","cancelled"].map(s => `<option ${s === b.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
    <td><button class="btn sm del" data-db="${b.id}">✕</button></td></tr>`).join("") || "<tr><td colspan='6'>No bookings found</td></tr>";
  document.querySelectorAll("[data-bs]").forEach(s => s.onchange = () => run(() => api("set_booking", form({id:s.dataset.bs, status:s.value})), "Status updated"));
  bind("[data-db]", "db", id => confirm("Delete this booking?") && run(() => api("delete_booking", form({id}))));
}
$("bFilter").onchange = rBookings; $("bSearch").oninput = rBookings;
$("bExport").onclick = () => {
  if (!D.bookings.length) return toast("No bookings to export");
  const rows = [["Name","Phone","Service","Appointment","Status"], ...D.bookings.map(b => [b.name, b.phone, b.service, b.appointment, b.status])];
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], {type:"text/csv"})); a.download = "bookings.csv"; a.click();
  toast("✅ CSV file downloaded");
};

/* ---------- REVIEWS ---------- */
function rReviews(){
  $("revDot").textContent = D.reviews.filter(r => r.approved == 0).length || "";
  $("rList").innerHTML = D.reviews.map(r => `<div class="glass msg ${r.approved == 0 ? "new" : ""}">
    <b>${esc(r.name)}</b> <span style="color:var(--warn)">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span> · <small>${r.created_at}</small>
    <p>${esc(r.text)}</p>
    ${r.approved == 0 ? `<button class="btn sm" data-ra="${r.id}">✅ Approve</button> ` : `<button class="btn sm out" data-rh="${r.id}">Hide</button> `}
    <button class="btn sm del" data-dr="${r.id}">Delete</button></div>`).join("") || `<p class="sub">No reviews yet.</p>`;
  bind("[data-ra]", "ra", id => run(() => api("set_review", form({id, approved:1})), "Review published"));
  bind("[data-rh]", "rh", id => run(() => api("set_review", form({id, approved:0}))));
  bind("[data-dr]", "dr", id => confirm("Delete this review?") && run(() => api("delete_review", form({id}))));
}

/* ---------- MESSAGES ---------- */
function rMessages(){
  $("mList").innerHTML = D.messages.map(m => `<div class="glass msg ${m.is_read == 0 ? "new" : ""}">
    <b>${m.is_read == 0 ? "🔴 " : ""}${esc(m.name)}</b> · <a href="mailto:${esc(m.email)}" style="color:var(--b)">${esc(m.email)}</a> · <small>${m.created_at}</small>
    <p>${esc(m.message)}</p>
    ${m.is_read == 0 ? `<button class="btn sm out" data-mr="${m.id}">Mark as read</button>` : ""}
    <button class="btn sm del" data-dm="${m.id}">Delete</button></div>`).join("") || `<p class="sub">No messages yet.</p>`;
  bind("[data-mr]", "mr", id => run(() => api("read_message", form({id}))));
  bind("[data-dm]", "dm", id => confirm("Delete this message?") && run(() => api("delete_message", form({id}))));
}

/* ---------- SETTINGS ---------- */
const FIELDS = [
  ["🏷️ Brand", [["shop_name","Shop name"],["tagline","Tagline"],["logo","Logo (image file, optional)"],["slogans","Slogans (separate with | )","area"]]],
  ["🏠 Homepage text", [["hero_title","Hero title"],["hero_highlight","Hero highlighted word"],["hero_text","Hero paragraph","area"],["about_text","About us text","area"]]],
  ["📞 Contact", [["phone","Phone"],["whatsapp","WhatsApp number (country code, no +)"],["email","Email"],["address","Address"],["hours","Opening hours"]]],
  ["📱 Social media (handle like @yourname, or full link)", [["instagram","Instagram"],["facebook","Facebook"],["tiktok","TikTok"],["youtube","YouTube"],["twitter","X (Twitter)"]]],
  ["🎨 Website colours", [["color1","Primary (pink)","color"],["color2","Secondary (lavender)","color"],["color3","Accent (raspberry)","color"]]]
];
function rSettings(){
  $("setForm").innerHTML = FIELDS.map(([title, fs]) => `<div class="glass set-group"><h3>${title}</h3><div class="fgrid">` +
    fs.map(([k, label, type]) => {
      const v = esc(D.settings[k] || "");
      if (k === "logo") {
        const existing = D.settings.logo ? `<p>Current: <a href="uploads/${D.settings.logo}" target="_blank">View</a></p>` : "";
        return `<div><label>${label}</label><input type="file" id="s_${k}" accept="image/*"><span style="margin-left:10px;font-size:.7rem;color:var(--mut);">${existing}</span></div>`;
      }
      const el = type === "area" ? `<textarea id="s_${k}" rows="3">${v}</textarea>` : `<input id="s_${k}" type="${type || "text"}" value="${v}">`;
      return `<div style="${type === "area" ? "grid-column:1/-1" : ""}"><label>${label}</label>${el}</div>`;
    }).join("") + `</div></div>`).join("");
}
$("setSave").onclick = () => run(async () => {
  const o = {};
  FIELDS.forEach(([, fs]) => fs.forEach(([k]) => { if (k !== "logo") o[k] = $("s_" + k).value; }));
  const fd = form(o);
  const logoFile = $("s_logo")?.files?.[0];
  if (logoFile) { fd.append("logo", "1"); fd.append("image", logoFile); }
  await api("save_settings", fd);
}, "✅ Website updated");
$("cpSave").onclick = async () => {
  try { await api("change_password", form({current:$("cpCur").value, new:$("cpNew").value})); $("cpCur").value = $("cpNew").value = ""; toast("✅ Password changed"); }
  catch(e){ toast("❌ " + e.message); }
};

loadAll();