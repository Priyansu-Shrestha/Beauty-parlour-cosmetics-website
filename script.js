const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ICONS = {Skincare:"🧴",Makeup:"💄",Haircare:"💇‍♀️",Fragrance:"🌸",Nails:"💅"};
let S = {}, products = [], services = [], cat = "All";
const BEAUTY_IMAGES = {
  Skincare: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85",
  Makeup: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=900&q=85",
  Haircare: "https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?auto=format&fit=crop&w=900&q=85",
  Fragrance: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85",
  Nails: "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=85",
  Default: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85"
};
const productImage = p => p.image ? "uploads/" + encodeURIComponent(p.image) : (BEAUTY_IMAGES[p.category] || BEAUTY_IMAGES.Default);

const isValidPhone = (phone) => /^\+?[\d\s\-\(\)]{10,}$/.test(phone);
const isValidDate = (date) => new Date(date) > new Date();

const toast = m => { const t=$("toast"); if(!t) return; t.textContent=m; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2800); };
// API lives on the Node server (port 3000). If this page was opened another way (file://, XAMPP Apache :80,
// VS Code Live Server :5500, ...) point at Node on the same host so the session cookie still works.
const API = (() => {
  if (location.protocol === "file:") return "http://localhost:3000/api.php";
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.port !== "3000") return `http://${location.hostname}:3000/api.php`;
  return "api.php";
})();
const get = async a => { const r = await fetch(API + "?action=" + a, {credentials:"include"}); if(!r.ok) throw new Error(); return r.json(); };
const post = async (a, o) => {
  const f = new FormData(); for (const k in o) f.append(k, o[k]);
  const r = await fetch(API + "?action=" + a, {method:"POST", body:f, credentials:"include"});
  const d = await r.json(); if (!r.ok) throw new Error(d.error || "Failed"); return d;
};

/* ---------- reveal + counters ---------- */
function count(el){
  el.dataset.done = 1; const n = +el.dataset.count; let c = 0; const step = n / 60;
  const t = setInterval(() => { c += step; if (c >= n) { c = n; clearInterval(t); } el.textContent = Math.floor(c) + (el.dataset.suffix || ""); }, 25);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add("in"); io.unobserve(e.target);
  if (e.target.dataset.count) count(e.target);
}), {threshold:.15});
const observe = () => document.querySelectorAll(".reveal:not(.in),[data-count]:not([data-done])").forEach(e => {
  // stagger siblings so grids cascade in instead of popping at once
  if (e.classList.contains("reveal") && !e.style.getPropertyValue("--d") && e.parentElement) {
    const i = [...e.parentElement.children].filter(c => c.classList.contains("reveal")).indexOf(e);
    e.style.setProperty("--d", Math.min(i, 7) * 70 + "ms");
  }
  io.observe(e);
});

/* ---------- favourites (saved in this browser) ---------- */
const favs = new Set(JSON.parse(localStorage.getItem("favs") || "[]"));
function toggleFav(id){
  id = String(id);
  const on = !favs.has(id);
  on ? favs.add(id) : favs.delete(id);
  localStorage.setItem("favs", JSON.stringify([...favs]));
  document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => {
    b.classList.toggle("on", on);
    if (b.classList.contains("btn")) b.textContent = on ? "♥ Saved" : "♡ Save";
  });
  toast(on ? "♥ Added to favourites" : "Removed from favourites");
  renderCats();
  if (cat === "__fav" && !on) renderProducts();
}
document.addEventListener("click", e => { const b = e.target.closest("[data-fav]"); if (b) { e.preventDefault(); toggleFav(b.dataset.fav); } });

/* ---------- modal ---------- */
function openModal(html){ const m = $("modal"); if (!m) return; $("mbody").innerHTML = html; m.classList.add("open"); document.body.style.overflow = "hidden"; }
function closeModal(){ const m = $("modal"); if (!m) return; m.classList.remove("open"); document.body.style.overflow = ""; }
const waLink = text => "https://wa.me/" + esc(S.whatsapp || "") + "?text=" + encodeURIComponent(text);
const canTilt = matchMedia("(hover:hover) and (pointer:fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- settings from dashboard ---------- */
const ICO = {
  instagram:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3" fill="currentColor"/></svg>',
  facebook:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-.6.4-1 1-1z"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.5 3c.3 2.3 1.7 3.8 4 4v3.4c-1.5 0-2.9-.5-4-1.3v6.4A5.6 5.6 0 1 1 10.9 10v3.5a2.2 2.2 0 1 0 2.2 2.2V3h3.4z"/></svg>',
  youtube:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M22 8.2c-.2-1.3-1-2.1-2.3-2.3C17.7 5.6 12 5.6 12 5.6s-5.7 0-7.7.3C3 6.1 2.2 6.9 2 8.2 1.7 10 1.7 12 1.7 12s0 2 .3 3.8c.2 1.3 1 2.1 2.3 2.3 2 .3 7.7.3 7.7.3s5.7 0 7.7-.3c1.3-.2 2.1-1 2.3-2.3.3-1.8.3-3.8.3-3.8s0-2-.3-3.8zM10 15V9l5.2 3L10 15z"/></svg>',
  twitter:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M17.5 3h3l-7 8 8.2 10h-6.4l-5-6.5L4.6 21h-3l7.5-8.6L1.3 3h6.6l4.5 6 5.1-6zm-1 16.2h1.7L7 4.7H5.1l11.4 14.5z"/></svg>',
  whatsapp:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.6 1.1 2.8.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>'
};
const SOCIAL = [
  ["facebook","Facebook","https://facebook.com/"],
  ["instagram","Instagram","https://instagram.com/"],
  ["tiktok","TikTok","https://tiktok.com/@"]
];
function socialHref(key, base){
  const v = (S[key] || "").trim();
  if (!v) return base.replace(/\/@?$/, "");
  return /^https?:\/\//i.test(v) ? v : base + v.replace(/^@/, "");
}
function renderSocial(){
  const items = SOCIAL.map(([k, name, base]) => [k, name, socialHref(k, base)]);
  items.push(["whatsapp","WhatsApp","https://wa.me/" + (S.whatsapp || "9779808569506")]);
  const h = items.map(([k, name, url]) =>
    `<a class="s-${k}" href="${esc(url)}" target="_blank" rel="noopener" title="${name}" aria-label="${name}">${ICO[k]}</a>`
  ).join("");
  document.querySelectorAll("footer .social").forEach(e => e.innerHTML = h);
}

function applySettings(){
  const r = document.documentElement.style;
  [["color1","--p"],["color2","--v"],["color3","--b"]].forEach(([k, v]) => S[k] && r.setProperty(v, S[k]));
  document.title = document.body.dataset.page === "services"
    ? `Services | ${S.shop_name || "Glamour Touch"}`
    : `${S.shop_name || "Glamour Touch"} | ${S.tagline || "Beauty Studio"}`;
  document.querySelectorAll("[data-s]").forEach(e => { if (S[e.dataset.s]) e.textContent = S[e.dataset.s]; });
  document.querySelectorAll(".wa").forEach(a => a.href = "https://wa.me/" + (S.whatsapp || ""));
  renderSocial();

  const logo = S.logo;
  const logoElems = document.querySelectorAll(".logo");
  logoElems.forEach(e => {
    const existingImg = e.querySelector("img");
    if (logo) {
      if (!existingImg) {
        const img = document.createElement("img");
        img.src = "uploads/" + logo;
        img.alt = "Glamour Touch";
        img.style.height = "1.8em";
        img.style.width = "auto";
        img.style.maxHeight = "30px";
        img.style.verticalAlign = "middle";
        e.textContent = "";  // Clear text to avoid gradient conflict
        e.appendChild(img);
      }
    } else {
      e.textContent = "Glamour Touch";
    }
  });

  const marq = $("marq");
  if (marq) {
    const sl = (S.slogans || "Glow Beyond Limits").split("|").map(x => x.trim()).filter(Boolean);
    marq.innerHTML = `<div>${Array(8).fill(sl).flat().map(x => `<span>✦ ${esc(x)}</span>`).join("")}</div>`;
    let i = 0; const el = $("slogan");
    if (el) {
      el.textContent = sl[0];
      setInterval(() => { el.style.opacity = 0; setTimeout(() => { i = (i + 1) % sl.length; el.textContent = sl[i]; el.style.opacity = 1; }, 500); }, 3000);
    }
  }
}

/* ---------- products ---------- */
function renderCats(){
  const catsEl = $("cats");
  if (!catsEl) return;
  const cats = ["All", ...new Set(products.map(p => p.category))];
  catsEl.innerHTML = cats.map(c => `<button class="chip ${c === cat ? "on" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")
    + `<button class="chip favchip ${cat === "__fav" ? "on" : ""}" data-cat="__fav">♥ Favourites${favs.size ? ` (${favs.size})` : ""}</button>`;
  catsEl.querySelectorAll(".chip").forEach(b => b.onclick = () => { cat = b.dataset.cat; renderCats(); renderProducts(); });
}
const saleOf = p => p.old_price && +p.old_price > +p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;

function quickView(id){
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;
  const out = +p.stock <= 0, sale = saleOf(p), low = !out && +p.stock <= 5;
  openModal(`<div class="qv">
    <img src="${esc(productImage(p))}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='${BEAUTY_IMAGES.Default}'">
    <div>
      <small>${esc(p.category)}</small><h3>${esc(p.name)}</h3>
      <p>${esc(p.description || "")}</p>
      <div class="price"><span class="grad">Rs. ${Number(p.price)}</span>${sale ? `<span class="old">Rs. ${Number(p.old_price)}</span><span class="badge sale" style="position:static">-${sale}%</span>` : ""}</div>
      <div class="stock ${out ? "out" : low ? "low" : ""}">${out ? "Currently sold out" : low ? `Only ${p.stock} left – order soon` : "In stock"}</div>
      <div class="acts">
        <a class="btn ${out ? "disabled" : ""}" target="_blank" href="${waLink("I want to order: " + p.name)}">Order</a>
        <button class="btn out" data-fav="${p.id}">${favs.has(String(p.id)) ? "♥ Saved" : "♡ Save"}</button>
        <button class="btn out" id="shareBtn">↗ Share</button>
      </div>
    </div></div>`);
  $("shareBtn").onclick = async () => {
    const url = location.origin + location.pathname + "?p=" + p.id + "#shop";
    try {
      if (navigator.share) await navigator.share({title: p.name, text: `${p.name} – Rs. ${Number(p.price)}`, url});
      else { await navigator.clipboard.writeText(url); toast("🔗 Link copied"); }
    } catch(e) {}
  };
}

function tilt(card){
  card.addEventListener("pointermove", e => {
    const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    card.classList.add("tilt");
    card.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
    card.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
  });
  card.addEventListener("pointerleave", () => card.classList.remove("tilt"));
}
function renderProducts(){
  const prodsEl = $("products");
  if (!prodsEl) return;
  const searchEl = $("search");
  const sortEl = $("sort");
  const q = searchEl ? searchEl.value.toLowerCase() : "";
  const s = sortEl ? sortEl.value : "new";

  const inCat = p => cat === "All" ? true : cat === "__fav" ? favs.has(String(p.id)) : p.category === cat;
  let list = products.filter(p => inCat(p) && p.name.toLowerCase().includes(q));
  if (s === "low") list.sort((a, b) => a.price - b.price);
  if (s === "high") list.sort((a, b) => b.price - a.price);
  prodsEl.innerHTML = list.length ? list.map((p, i) => {
    const sale = saleOf(p);
    const out = +p.stock <= 0;
    const altText = p.name || "Product image";
    return `<div class="card reveal" style="--d:${(i % 8) * 70}ms">
      ${out ? `<span class="badge out">Sold out</span>` : p.featured == 1 ? `<span class="badge">★ Featured</span>` : ""}
      ${sale && !out ? `<span class="badge sale">-${sale}%</span>` : ""}
      <button class="fav ${favs.has(String(p.id)) ? "on" : ""}" data-fav="${p.id}" aria-label="Save to favourites">♥</button>
      <div class="img" data-qv="${p.id}"><img loading="lazy" src="${esc(productImage(p))}" alt="${esc(altText)}" onload="this.parentElement.classList.add('ok')" onerror="this.onerror=null;this.src=&quot;${BEAUTY_IMAGES.Default}&quot;"></div>
      <div class="body"><small>${esc(p.category)}</small><h3 data-qv="${p.id}">${esc(p.name)}</h3><p>${esc(p.description)}</p>
        ${!out && +p.stock <= 5 ? `<span class="left">Only ${p.stock} left!</span>` : ""}
        <div class="price"><span class="grad">Rs. ${Number(p.price)}${sale ? `<span class="old">Rs. ${Number(p.old_price)}</span>` : ""}</span>
          <a class="btn sm ${out ? "disabled" : ""}" target="_blank" href="${waLink("I want to order: " + p.name)}">Order</a></div>
      </div></div>`;
  }).join("") : `<p class="sub" style="grid-column:1/-1">${cat === "__fav" ? "No favourites yet – tap ♥ on a product to save it here." : "No products found."}</p>`;
  prodsEl.querySelectorAll("[data-qv]").forEach(el => el.onclick = () => quickView(el.dataset.qv));
  prodsEl.querySelectorAll(".card .img img").forEach(img => { if (img.complete && img.naturalWidth) img.parentElement.classList.add("ok"); });
  if (canTilt) prodsEl.querySelectorAll(".card").forEach(tilt);
  observe();
}

/* ---------- services ---------- */
function serviceGroups(){
  const map = new Map();
  services.forEach(s => {
    const t = (s.type || "Other").trim() || "Other";
    if (!map.has(t)) map.set(t, []);
    map.get(t).push(s);
  });
  return [...map.entries()];
}
const typeSlug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "type";
function renderServices(){
  const list = $("priceList"), svcGrid = $("svcGrid"), bService = $("bService");
  if (bService) {
    bService.innerHTML = services.map(s => `<option>${esc(s.name)}</option>`).join("");
    const wanted = new URLSearchParams(location.search).get("service");
    if (wanted && [...bService.options].some(o => o.value === wanted)) bService.value = wanted;
  }
  if (list) {
    list.innerHTML = serviceGroups().map(([type, items]) => `
      <article class="glass menublock reveal" id="${typeSlug(type)}">
        <h3 class="grad">${esc(type)}</h3>
        ${items.map(s => `<div class="menurow">
          <span class="mic">${esc(s.icon || "✨")}</span>
          <span class="nm">${esc(s.name)}</span>
          <span class="dots"></span>
          <span class="pr">Rs. ${Number(s.price)}</span>
          <button class="btn sm" data-book="${esc(s.name)}">Book</button>
        </div>`).join("")}
      </article>`).join("") || `<p class="sub">No services yet.</p>`;
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  } else if (svcGrid) {
    svcGrid.innerHTML = serviceGroups().map(([type, items]) => {
      const from = Math.min(...items.map(s => Number(s.price)));
      return `<a class="glass svcard reveal" href="services.html#${typeSlug(type)}">
        <div class="ic">${esc(items[0].icon || "✨")}</div><h3>${esc(type)}</h3>
        <small>${items.length} ${items.length === 1 ? "service" : "services"}</small>
        <span class="pr">From Rs. ${from}</span></a>`;
    }).join("");
  }
  document.querySelectorAll("[data-book]").forEach(b => b.onclick = () => {
    if (bService) { bService.value = b.dataset.book; location.hash = "#book"; }
    else location.href = "index.html?service=" + encodeURIComponent(b.dataset.book) + "#book";
  });
  observe();
}

/* ---------- gallery + reviews ---------- */
function renderGallery(g){
  const gal = $("gallery");
  if (gal) gal.style.display = "";
  const items = g.length ? g : [
    {image:"",caption:"Everyday glow", fallback:"https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=900&q=85"},
    {image:"",caption:"Beauty essentials", fallback:"https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85"},
    {image:"",caption:"Nail artistry", fallback:"https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=85"},
    {image:"",caption:"Studio moments", fallback:"https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=900&q=85"}
  ];
  const galGrid = $("galGrid");
  if (galGrid) {
    galGrid.innerHTML = items.map(x => `<figure class="reveal"><img loading="lazy" src="${x.image ? 'uploads/' + esc(x.image) : x.fallback}" alt="${esc(x.caption || 'Beauty studio gallery image')}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85'"><figcaption>${esc(x.caption || "")}</figcaption></figure>`).join("");
    galGrid.querySelectorAll("img").forEach((img, idx) => img.onclick = () => {
      galItems = [...galGrid.querySelectorAll("figure")].map(f => ({src: f.querySelector("img").src, caption: f.querySelector("figcaption")?.textContent || ""}));
      showLb(idx);
    });
  }
  observe();
}
let galItems = [], galIdx = 0;
function showLb(i){
  if (!galItems.length) return;
  galIdx = (i + galItems.length) % galItems.length;
  const lbImg = $("lbImg"), lb = $("lb"), cap = $("lbCap");
  if (!lbImg || !lb) return;
  lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
  lbImg.src = galItems[galIdx].src; lbImg.alt = galItems[galIdx].caption;
  if (cap) cap.textContent = galItems.length > 1 ? `${galItems[galIdx].caption}  ·  ${galIdx + 1} / ${galItems.length}` : galItems[galIdx].caption;
  ["lbPrev", "lbNext"].forEach(id => { const b = $(id); if (b) b.style.display = galItems.length > 1 ? "" : "none"; });
  lb.classList.add("open");
}
const closeLb = () => $("lb")?.classList.remove("open");

function renderReviews(r){
  const revGrid = $("revGrid");
  if (!revGrid) return;
  revGrid.innerHTML = r.length ? r.map(x => `<div class="glass reveal"><div class="stars">${"★".repeat(x.rating)}${"☆".repeat(5 - x.rating)}</div>
    <p>“${esc(x.text)}”</p><b>— ${esc(x.name)}</b></div>`).join("")
    : `<p class="sub" style="grid-column:1/-1">Be the first to review us!</p>`;
  observe();
}

function validateReviewForm(){
  const name = $("rName")?.value.trim();
  const rating = $("rRate")?.value;
  const text = $("rText")?.value.trim();

  if(!name) return "Please enter your name";
  if(!rating || +rating < 1 || +rating > 5) return "Please select a rating";
  if(!text) return "Please write your review";

  return true;
}

/* ---------- forms ---------- */
function validateBookForm(){
  const name = $("bName")?.value.trim();
  const phone = $("bPhone")?.value.trim();
  const service = $("bService")?.value;
  const date = $("bDate")?.value;

  if(!name) return "Please enter your name";
  if(!phone || !isValidPhone(phone)) return "Please enter a valid phone number";
  if(!service) return "Please select a service";
  if(!date || !isValidDate(date)) return "Please select a future date and time";

  return true;
}

async function book(){
  const validation = validateBookForm();
  if(validation !== true) return toast("❌ " + validation);

  const name = $("bName").value.trim(), phone = $("bPhone").value.trim(), service = $("bService").value, when = $("bDate").value;
  try{
    await post("book", {name, phone, service, appointment: when});
    $("bName").value = $("bPhone").value = $("bDate").value = "";
    const pretty = new Date(when).toLocaleString(undefined, {dateStyle: "full", timeStyle: "short"});
    openModal(`<div class="bk"><div class="big">🎉</div><h3>Booking received!</h3>
      <p><b>${esc(service)}</b><br>${esc(pretty)}<br>for ${esc(name)}</p>
      <p>We'll confirm shortly. Want it faster? Send us the details on WhatsApp.</p>
      <div class="acts"><a class="btn" target="_blank" href="${waLink(`Hi! I just booked ${service} on ${pretty} under the name ${name} (${phone}). Please confirm.`)}">Confirm booking</a><button class="btn out" id="bkDone">Done</button></div></div>`);
    $("bkDone").onclick = closeModal;
  }catch(e){ toast("❌ " + e.message); }
}

function validateMsgForm(){
  const name = $("cName")?.value.trim();
  const email = $("cEmail")?.value.trim();
  const message = $("cMsg")?.value.trim();

  if(!name) return "Please enter your name";
  if(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Please enter a valid email";
  if(!message) return "Please enter your message";

  return true;
}

async function sendMsg(){
  const validation = validateMsgForm();
  if(validation !== true) return toast("❌ " + validation);

  try{
    await post("message", {name:$("cName").value.trim(), email:$("cEmail").value.trim(), message:$("cMsg").value.trim()});
    $("cName").value = $("cEmail").value = $("cMsg").value = ""; toast("✅ Message sent. Thank you!");
  }catch(e){ toast("❌ " + e.message); }
}

/* ---------- init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const searchEl = $("search");
  if (searchEl) searchEl.oninput = renderProducts;

  const sortEl = $("sort");
  if (sortEl) sortEl.onchange = renderProducts;

  const revBtn = $("revBtn");
  if (revBtn) revBtn.onclick = async () => {
    const validation = validateReviewForm();
    if(validation !== true) return toast("❌ " + validation);

    try {
      await post("add_review", {name:$("rName").value.trim(), rating:$("rRate").value, text:$("rText").value.trim()});
      $("rName").value = $("rText").value = ""; toast("✅ Thank you! Your review will appear after approval.");
    } catch(e){ toast("❌ " + e.message); }
  };

  const bookBtn = $("bookBtn");
  if (bookBtn) bookBtn.onclick = book;

  const msgBtn = $("msgBtn");
  if (msgBtn) msgBtn.onclick = sendMsg;

  const burger = $("burger");
  if (burger) burger.onclick = () => $("menu")?.classList.toggle("open");

  const menu = $("menu");
  if (menu) menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => menu.classList.remove("open")));

  const bDate = $("bDate");
  if (bDate) bDate.min = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

  /* lightbox: backdrop/image click closes, arrows + keyboard navigate */
  const lb = $("lb");
  if (lb) {
    lb.onclick = e => { if (e.target === lb || e.target.id === "lbImg") closeLb(); };
    $("lbPrev").onclick = e => { e.stopPropagation(); showLb(galIdx - 1); };
    $("lbNext").onclick = e => { e.stopPropagation(); showLb(galIdx + 1); };
  }

  /* modal: close button, backdrop, Esc */
  const modal = $("modal");
  if (modal) {
    $("mclose").onclick = closeModal;
    modal.onclick = e => { if (e.target === modal) closeModal(); };
  }
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeModal(); closeLb(); }
    if (lb?.classList.contains("open")) {
      if (e.key === "ArrowLeft") showLb(galIdx - 1);
      if (e.key === "ArrowRight") showLb(galIdx + 1);
    }
  });

  /* scroll progress bar + compact nav */
  const nav = document.querySelector("nav"), prog = $("progress");
  const onScroll = () => {
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (prog) prog.style.width = (max ? scrollY / max * 100 : 0) + "%";
    nav?.classList.toggle("scrolled", scrollY > 40);
  };
  window.addEventListener("scroll", onScroll, {passive: true}); onScroll();

  /* highlight the nav link of the section in view */
  const links = [...document.querySelectorAll("#menu a[href^='#']")];
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  }), {rootMargin: "-40% 0px -55% 0px"});
  links.forEach(a => { const s = document.querySelector(a.getAttribute("href")); if (s) secObs.observe(s); });

  /* hidden admin entry: Ctrl+Shift+A, or 5 quick clicks on the footer logo */
  const openAdmin = () => location.href = "login.html";
  document.addEventListener("keydown", e => { if (e.ctrlKey && e.shiftKey && e.code === "KeyA") { e.preventDefault(); openAdmin(); } });
  const footLogo = $("footLogo");
  if (footLogo) {
    let clicks = 0, timer;
    footLogo.style.cursor = "default";
    footLogo.addEventListener("click", () => {
      clicks++; clearTimeout(timer);
      if (clicks >= 5) { clicks = 0; openAdmin(); }
      else timer = setTimeout(() => clicks = 0, 1500);
    });
  }

  (async () => {
    try { S = await get("settings"); } catch(e) { toast("Website settings could not load. Check PHP/MySQL."); }
    applySettings();
    try { products = await get("products"); } catch(e) { toast("Could not load products"); }
    try { services = await get("services"); } catch(e) {}
    renderCats(); renderProducts(); renderServices();
    const shared = new URLSearchParams(location.search).get("p");   // shared product link → open quick view
    if (shared) quickView(shared);
    try { renderGallery(await get("gallery")); } catch(e) {}
    try { renderReviews(await get("reviews")); } catch(e) {}
    observe();
  })();
});