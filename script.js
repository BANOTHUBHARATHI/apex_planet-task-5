/* ====== Keys & Helpers ====== */
const $ = (s)=>document.querySelector(s);
const $$ = (s)=>Array.from(document.querySelectorAll(s));
const LS = { get:(k,d=null)=>JSON.parse(localStorage.getItem(k)||JSON.stringify(d)), set:(k,v)=>localStorage.setItem(k,JSON.stringify(v)), remove:(k)=>localStorage.removeItem(k) };

const CART_KEY="arsu_cart";
const WISH_KEY="arsu_wishlist";
const USERS_KEY="arsu_users";
const AUTH_KEY="arsu_auth";
const ORDERS_KEY="arsu_orders";
const REVIEWS_KEY="arsu_reviews";
const LOC_KEY="arsu_location";

/* ====== Global Nav ====== */
function updateNavCounts(){
  const cart = LS.get(CART_KEY,[]);
  const el = $("#navCartCount");
  if(el) el.textContent = cart.reduce((a,i)=>a + i.qty, 0);
  const loc = LS.get(LOC_KEY);
  const d = $("#deliverTo"); if (d) d.textContent = loc?.pin || "Set";
}
function setLocation(){
  const pin = prompt("Enter your pincode / area:");
  if(!pin) return;
  LS.set(LOC_KEY, {pin});
  updateNavCounts();
}
document.addEventListener("DOMContentLoaded", updateNavCounts);

/* ====== TABS on Home ====== */
function setupTabs(){
  const tabs = $("#tabs");
  if(!tabs) return;
  tabs.addEventListener("click", (e)=>{
    const t = e.target.closest(".tab"); if(!t) return;
    $$(".tab").forEach(x=>x.classList.remove("active"));
    t.classList.add("active");
    applyAllFilters();
  });
}

/* ====== FILTERS ====== */
function unique(arr){ return Array.from(new Set(arr)); }
function deriveColors(products){ return unique(products.flatMap(p=>p.colors||[])); }
function deriveSizes(products){ return unique(products.flatMap(p=>p.sizes||[])); }

function renderFacetChips(){
  if(!window.PRODUCTS) return;
  const colors = deriveColors(window.PRODUCTS);
  const sizes = deriveSizes(window.PRODUCTS);
  const colorBox = $("#colorChips"), sizeBox=$("#sizeChips");
  if(colorBox) colorBox.innerHTML = colors.map(c=>`<button class="chip" data-color="${c}">${c}</button>`).join("");
  if(sizeBox) sizeBox.innerHTML = sizes.map(s=>`<button class="chip" data-size="${s}">${s}</button>`).join("");
  colorBox?.addEventListener("click",(e)=>{ const b=e.target.closest(".chip"); if(!b) return; b.classList.toggle("active"); });
  sizeBox?.addEventListener("click",(e)=>{ const b=e.target.closest(".chip"); if(!b) return; b.classList.toggle("active"); });
  $("#applyFilters")?.addEventListener("click", applyAllFilters);
  $("#clearFilters")?.addEventListener("click", ()=>{
    $("#minPrice").value=""; $("#maxPrice").value="";
    $$("#colorChips .chip.active").forEach(x=>x.classList.remove("active"));
    $$("#sizeChips .chip.active").forEach(x=>x.classList.remove("active"));
    applyAllFilters(true);
  });
}

function activeTabKey(){
  const t = $(".tab.active")?.dataset.tab || "all";
  return t;
}

function filterProducts(all){
  const q = $("#searchInput")?.value.trim().toLowerCase() || "";
  const min = parseInt($("#minPrice")?.value || "0",10);
  const max = parseInt($("#maxPrice")?.value || "999999",10);
  const colors = $$("#colorChips .chip.active").map(x=>x.dataset.color);
  const sizes = $$("#sizeChips .chip.active").map(x=>x.dataset.size);
  const tab = activeTabKey();

  return all.filter(p=>{
    // tab
    const tabOk = (tab === "all") ||
                  (tab === "bestseller" && p.tags?.includes("bestseller")) ||
                  (tab === "deal" && p.tags?.includes("deal")) ||
                  (tab === "clothing" && p.category.toLowerCase()==="clothing") ||
                  (tab === "electronics" && p.category.toLowerCase()==="electronics");

    // text
    const textOk = !q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);

    // price
    const priceOk = (p.price >= min && p.price <= max);

    // color/size
    const colorOk = !colors.length || (p.colors||[]).some(c=>colors.includes(c));
    const sizeOk = !sizes.length || (p.sizes||[]).some(s=>sizes.includes(s));

    return tabOk && textOk && priceOk && colorOk && sizeOk;
  });
}

function cardHTML(p){
  return `
  <article class="card">
    <img loading="lazy" src="${p.image}" alt="${p.title}" onclick="location='product.html?id=${encodeURIComponent(p.id)}'"/>
    <div class="p">
      <div class="row" style="justify-content:space-between">
        <div class="title">${p.title}</div>
        <span class="badge">★ ${p.rating ?? "4.2"}</span>
      </div>
      <div class="muted">${p.category}</div>
      <div class="row" style="justify-content:space-between;margin-top:8px">
        <div class="price">₹${p.price}</div>
        <div class="row">
          <button class="btn" onclick="addToCart('${p.id}')">Add</button>
          <button class="btn ghost" onclick="toggleWish('${p.id}')">♥</button>
        </div>
      </div>
    </div>
  </article>`;
}

function renderCards(list){
  const el = $("#cards"); if(!el) return;
  el.innerHTML = list.length ? list.map(cardHTML).join("") : `<div class="empty">No products match your filters.</div>`;
}

function applyAllFilters(){
  if(!window.PRODUCTS) return;
  const filtered = filterProducts(window.PRODUCTS);
  renderCards(filtered);
}

document.addEventListener("DOMContentLoaded", ()=>{
  const isHome = !!$("#cards");
  if(isHome){
    setupTabs();
    renderFacetChips();
    renderCards(window.PRODUCTS);
    $("#searchInput")?.addEventListener("input", applyAllFilters);
  }
});

/* ====== Product detail + Selectors + Reviews ====== */
function qs(key){ const u=new URL(location.href); return u.searchParams.get(key); }

function renderProduct(){
  const holder = $("#productView"); if(!holder) return;
  const id = qs("id");
  const p = window.PRODUCTS.find(x=>x.id===id) || window.PRODUCTS[0];
  const colorOptions = (p.colors||[]).map(c=>`<option>${c}</option>`).join("");
  const sizeOptions = (p.sizes||[]).map(s=>`<option>${s}</option>`).join("");

  holder.innerHTML = `
    <div class="grid" style="grid-template-columns:1fr 1fr; gap:20px">
      <div><img src="${p.image}" alt="${p.title}" style="width:100%;height:auto;border-radius:16px;border:1px solid #151515"/></div>
      <div>
        <div class="badge">${p.category}</div>
        <h1 style="margin:10px 0">${p.title}</h1>
        <p class="muted">${p.description}</p>
        <div class="row" style="margin:12px 0; justify-content:space-between">
          <div class="price">₹${p.price}</div>
          <span class="badge">★ ${calcAverageRating(p.id).toFixed(1)}</span>
        </div>
        <div class="row" style="gap:12px">
          ${colorOptions?`<select id="selColor"><option value="">Color</option>${colorOptions}</select>`:""}
          ${sizeOptions?`<select id="selSize"><option value="">Size</option>${sizeOptions}</select>`:""}
        </div>
        <div class="row" style="margin-top:12px">
          <button class="btn" onclick="addToCart('${p.id}', true)">Add to Cart</button>
          <button class="btn ghost" onclick="toggleWish('${p.id}')">Add to Wishlist</button>
        </div>
      </div>
    </div>`;

  renderReviews(p.id);
}

function calcAverageRating(pid){
  const all = LS.get(REVIEWS_KEY, {});
  const list = all[pid]||[];
  if(!list.length) return (window.PRODUCTS.find(p=>p.id===pid)?.rating)||4.2;
  const avg = list.reduce((a,r)=>a + r.stars, 0)/list.length;
  return avg;
}

function renderReviews(pid){
  const box = $("#reviewsSection"); if(!box) return;
  const all = LS.get(REVIEWS_KEY, {});
  const list = all[pid]||[];
  const items = list.map(r=>`<div style="background:#0c0c0c;border:1px solid #1a1a1a;border-radius:12px;padding:12px;margin:8px 0">
      <div class="row" style="justify-content:space-between">
        <strong>${r.name}</strong><span class="badge">★ ${r.stars}</span>
      </div>
      <div class="muted">${r.text}</div>
      <div class="muted" style="font-size:.8rem;margin-top:4px">${r.date}</div>
    </div>`).join("");

  box.innerHTML = `
    <h3>Reviews</h3>
    ${items || '<div class="empty">No reviews yet. Be the first!</div>'}
    <div class="form" style="margin-top:12px">
      <h3>Add a Review</h3>
      <input id="revName" placeholder="Your name"/>
      <select id="revStars">
        <option value="5">5</option>
        <option value="4">4</option>
        <option value="3">3</option>
        <option value="2">2</option>
        <option value="1">1</option>
      </select>
      <textarea id="revText" rows="3" placeholder="Write your review..."></textarea>
      <button class="btn" onclick="submitReview('${pid}')">Submit Review</button>
    </div>`;
}

function submitReview(pid){
  const name = $("#revName").value.trim() || "Anonymous";
  const stars = parseInt($("#revStars").value,10);
  const text = $("#revText").value.trim();
  if(!text) return alert("Please write something.");
  const all = LS.get(REVIEWS_KEY, {});
  const list = all[pid]||[];
  list.push({name, stars, text, date: new Date().toLocaleString()});
  all[pid] = list; LS.set(REVIEWS_KEY, all);
  renderReviews(pid);
  // update avg badge
  renderProduct();
}

/* ====== Cart with variants ====== */
function addToCart(id, fromProduct=false){
  const user = LS.get(AUTH_KEY);
  if(!user){ alert("Please login first."); location='login.html'; return; }
  let variant = {};
  if(fromProduct){
    const color = $("#selColor")?.value||"";
    const size = $("#selSize")?.value||"";
    const prod = window.PRODUCTS.find(p=>p.id===id);
    if((prod.colors?.length && !color) || (prod.sizes?.length && !size)){
      return alert("Please select color/size.");
    }
    variant = { color, size };
  }
  const cart = LS.get(CART_KEY, []);
  const key = (x)=>`${x.id}|${x.color||""}|${x.size||""}`;
  const existing = cart.find(i=> key(i)===key({id, ...variant}));
  if(existing) existing.qty += 1;
  else cart.push({id, qty:1, ...variant});
  LS.set(CART_KEY, cart);
  updateNavCounts();
  alert("Added to cart!");
}

function removeFromCart(idx){
  const cart = LS.get(CART_KEY, []);
  cart.splice(idx,1);
  LS.set(CART_KEY, cart); renderCart(); updateNavCounts();
}
function changeQty(idx, delta){
  const cart = LS.get(CART_KEY, []);
  cart[idx].qty = Math.max(1, cart[idx].qty + delta);
  LS.set(CART_KEY, cart); renderCart(); updateNavCounts();
}
function clearCart(){ LS.set(CART_KEY, []); renderCart(); updateNavCounts(); }

function renderCart(){
  const holder = $("#cartTable"); if(!holder) return;
  const cart = LS.get(CART_KEY, []);
  if(!cart.length){ holder.innerHTML = `<div class="empty">Your cart is empty.</div>`; return; }
  const rows = cart.map((ci,idx)=>{
    const p = window.PRODUCTS.find(x=>x.id===ci.id);
    const line = p.price * ci.qty;
    return `<tr>
      <td><div class="row" style="gap:10px"><img src="${p.image}" width="64" height="64"/><div>${p.title}<div class="muted">${ci.color||""} ${ci.size||""}</div></div></div></td>
      <td>₹${p.price}</td>
      <td>
        <div class="qty">
          <button onclick="changeQty(${idx},-1)">–</button>
          <span>${ci.qty}</span>
          <button onclick="changeQty(${idx},1)">+</button>
        </div>
      </td>
      <td>₹${line}</td>
      <td><button class="btn ghost" onclick="removeFromCart(${idx})">Remove</button></td>
    </tr>`;
  }).join("");
  const total = cart.reduce((a,i)=>{
    const p = window.PRODUCTS.find(x=>x.id===i.id); return a + p.price*i.qty;
  },0);
  holder.innerHTML = `
    <table class="table">
      <thead><tr><th>Item</th><th>Price</th><th>Qty</th><th>Line</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><th colspan="3" style="text-align:right">Total</th><th>₹${total}</th><th></th></tr></tfoot>
    </table>`;
}

function checkout(){
  const user = LS.get(AUTH_KEY);
  if(!user){ alert("Please login first."); location='login.html'; return; }
  const cart = LS.get(CART_KEY, []);
  if(!cart.length){ alert("Your cart is empty."); return; }
  const orderId = "ORD" + Math.floor(Math.random()*1e8);
  const products = cart.map(ci=>{
    const p = window.PRODUCTS.find(x=>x.id===ci.id);
    return { id:ci.id, title:p.title, price:p.price, qty:ci.qty, color:ci.color||"", size:ci.size||"" };
  });
  const total = products.reduce((a,i)=>a+i.price*i.qty,0);
  const order = { orderId, date: new Date().toLocaleString(), items:products, total, status:"Placed" };
  const orders = LS.get(ORDERS_KEY, []); orders.unshift(order); LS.set(ORDERS_KEY, orders);
  clearCart();
  alert("Order placed! View it in Orders.");
  location = "orders.html";
}

/* ====== Wishlist ====== */
function toggleWish(id){
  let list = LS.get(WISH_KEY, []);
  if(list.includes(id)) list = list.filter(x=>x!==id);
  else list.push(id);
  LS.set(WISH_KEY, list);
  renderWishlist();
}
function renderWishlist(){
  const grid = $("#wishlistGrid"); if(!grid) return;
  const list = LS.get(WISH_KEY, []);
  const items = window.PRODUCTS.filter(p=>list.includes(p.id));
  grid.innerHTML = items.length ? items.map(cardHTML).join("") : `<div class="empty">Your wishlist is empty.</div>`;
}

/* ====== Orders & Returns ====== */
function renderOrders(){
  const box = $("#ordersList"); if(!box) return;
  const orders = LS.get(ORDERS_KEY, []);
  if(!orders.length){ box.innerHTML = `<div class="empty">No orders yet.</div>`; return; }
  box.innerHTML = orders.map((o,oi)=>{
    const rows = o.items.map((it,ii)=>`
      <tr>
        <td>${it.title}<div class="muted">${it.color||""} ${it.size||""}</div></td>
        <td>₹${it.price}</td>
        <td>${it.qty}</td>
        <td>₹${it.price * it.qty}</td>
        <td>
          <button class="btn ghost" onclick="requestReturn(${oi},${ii})">Request Return</button>
        </td>
      </tr>`).join("");
    return `
      <div class="filter-box" style="margin:10px 0">
        <div class="row" style="justify-content:space-between">
          <div><strong>${o.orderId}</strong> • ${o.date}</div>
          <div class="badge">${o.status}</div>
        </div>
        <table class="table" style="margin-top:8px">
          <thead><tr><th>Item</th><th>Price</th><th>Qty</th><th>Line</th><th></th></tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr><th colspan="3" style="text-align:right">Total</th><th>₹${o.total}</th><th></th></tr></tfoot>
        </table>
      </div>`;
  }).join("");
}

function requestReturn(oi, ii){
  const orders = LS.get(ORDERS_KEY, []);
  const order = orders[oi];
  const item = order.items[ii];
  const reason = prompt("Reason for return?");
  if(!reason) return;
  item.returnRequested = true;
  item.returnReason = reason;
  order.status = "Return Requested";
  LS.set(ORDERS_KEY, orders);
  alert("Return requested.");
  renderOrders();
}

/* ====== Auth ====== */
function toggleSignup(show){
  const box = $("#signupBox"); if(!box) return;
  box.style.display = show ? "block" : "none";
}
function signup(){
  const name = $("#signupName").value.trim();
  const email = $("#signupEmail").value.trim();
  const pass = $("#signupPass").value.trim();
  if(!name || !email || !pass) return alert("Please fill all fields.");
  const users = LS.get(USERS_KEY, []);
  if(users.some(u=>u.email===email)) return alert("Account already exists.");
  users.push({name,email,pass}); LS.set(USERS_KEY, users); LS.set(AUTH_KEY, {name,email});
  alert("Account created. You are logged in."); location = "index.html";
}
function login(){
  const email = $("#loginEmail").value.trim();
  const pass = $("#loginPass").value.trim();
  const users = LS.get(USERS_KEY, []);
  const user = users.find(u=>u.email===email && u.pass===pass);
  if(!user) return alert("Invalid credentials. Try again or sign up.");
  LS.set(AUTH_KEY, {name:user.name, email:user.email});
  alert("Welcome back!"); location = "index.html";
}
function logout(){
  LS.remove(AUTH_KEY);
  alert("Logged out."); location = "index.html";
}

document.addEventListener("DOMContentLoaded", ()=>{
  if($("#productView")) renderProduct();
  if($("#cartTable")) renderCart();
  if($("#wishlistGrid")) renderWishlist();
  if($("#ordersList")) renderOrders();
  // account page state
  const auth = LS.get(AUTH_KEY);
  if($("#accountBox")){
    if(auth){
      $("#accountBox").style.display="block";
      $("#accountInfo").textContent = `${auth.name} • ${auth.email}`;
    }
  }
});
