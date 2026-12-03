"use strict";

/* ---------- Data ---------- */
const MENU = [
  { id: 1,  name: "Ghee Podi Dosa",      cat: "Tiffin",  price: 70,  veg: true,  rating: 4.6, icon: "🥞" },
  { id: 2,  name: "Idli (3 pcs) & Sambar", cat: "Tiffin", price: 50,  veg: true,  rating: 4.5, icon: "🍚" },
  { id: 3,  name: "Masala Dosa",         cat: "Tiffin",  price: 80,  veg: true,  rating: 4.4, icon: "🌯" },
  { id: 4,  name: "Veg Meals",           cat: "Meals",   price: 120, veg: true,  rating: 4.3, icon: "🍛" },
  { id: 5,  name: "Chicken Meals",       cat: "Meals",   price: 170, veg: false, rating: 4.6, icon: "🍗" },
  { id: 6,  name: "Chicken Biryani",     cat: "Biryani", price: 190, veg: false, rating: 4.8, icon: "🍲" },
  { id: 7,  name: "Veg Biryani",         cat: "Biryani", price: 140, veg: true,  rating: 4.2, icon: "🥘" },
  { id: 8,  name: "Mutton Biryani",      cat: "Biryani", price: 260, veg: false, rating: 4.7, icon: "🍖" },
  { id: 9,  name: "Kothu Parotta",       cat: "Parotta", price: 130, veg: false, rating: 4.5, icon: "🫓" },
  { id: 10, name: "Veechu Parotta (2)",  cat: "Parotta", price: 60,  veg: true,  rating: 4.1, icon: "🫓" },
  { id: 11, name: "Filter Coffee",       cat: "Drinks",  price: 30,  veg: true,  rating: 4.9, icon: "☕" },
  { id: 12, name: "Jigarthanda",         cat: "Drinks",  price: 80,  veg: true,  rating: 4.7, icon: "🥤" },
];
const CATS = ["All", ...new Set(MENU.map(m => m.cat))];
const COUPONS = { TRICHY10: 0.10, STUDENT20: 0.20 };
const FREE_DELIVERY_ABOVE = 300, DELIVERY_FEE = 30;

/* ---------- State ---------- */
let cart = safeLoad("cart", {});          // { id: qty }
let discount = safeLoad("discount", 0);
let category = "All";

function safeLoad(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function save() {
  try { localStorage.setItem("cart", JSON.stringify(cart)); localStorage.setItem("discount", JSON.stringify(discount)); }
  catch { /* storage unavailable */ }
}

/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
const rupee = n => "₹" + Math.round(n);
function toast(msg) { $("toastMsg").textContent = msg; bootstrap.Toast.getOrCreateInstance($("toast"), { delay: 1800 }).show(); }

/* ---------- Menu rendering ---------- */
function renderFilters() {
  $("filters").innerHTML = CATS.map(c =>
    `<button class="chip ${c === category ? "active" : ""}" data-cat="${c}">${c}</button>`).join("");
}

function renderMenu() {
  const q = $("search").value.trim().toLowerCase();
  const vegOnly = $("vegOnly").checked;
  const sort = $("sort").value;

  let list = MENU.filter(m =>
    (category === "All" || m.cat === category) &&
    (!vegOnly || m.veg) &&
    m.name.toLowerCase().includes(q));

  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  if (sort === "rating") list.sort((a, b) => b.rating - a.rating);

  $("empty").classList.toggle("d-none", list.length > 0);
  $("menuGrid").innerHTML = list.map(m => `
    <div class="col-sm-6 col-lg-4 col-xl-3">
      <article class="dish">
        <div class="dish-img" aria-hidden="true">${m.icon}</div>
        <div class="dish-body">
          <h3><span class="${m.veg ? "veg" : "nonveg"}" title="${m.veg ? "Vegetarian" : "Non-vegetarian"}"></span>${m.name}</h3>
          <div class="rating mb-2">★ ${m.rating}</div>
          <div class="d-flex justify-content-between align-items-center mt-auto">
            <span class="price">${rupee(m.price)}</span>
            <button class="btn btn-main btn-sm" data-add="${m.id}">Add to cart</button>
          </div>
        </div>
      </article>
    </div>`).join("");
}

/* ---------- Cart ---------- */
function totals() {
  const sub = Object.entries(cart).reduce((s, [id, q]) => s + MENU.find(m => m.id == id).price * q, 0);
  const off = sub * discount;
  const delivery = sub === 0 || sub >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const gst = (sub - off) * 0.05;
  return { sub, off, delivery, gst, total: sub - off + delivery + gst };
}

function renderCart() {
  const ids = Object.keys(cart);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  $("cartCount").textContent = count;
  $("checkoutBtn").disabled = count === 0;

  $("cartItems").innerHTML = ids.length ? ids.map(id => {
    const m = MENU.find(x => x.id == id);
    return `<div class="cart-row">
      <div><b>${m.name}</b><br><small>${rupee(m.price)} each</small></div>
      <div class="qty">
        <button data-dec="${id}" aria-label="Remove one ${m.name}">−</button>
        <span>${cart[id]}</span>
        <button data-inc="${id}" aria-label="Add one ${m.name}">+</button>
      </div>
      <b>${rupee(m.price * cart[id])}</b></div>`;
  }).join("") : `<p class="text-muted">Your cart is empty. Add a dish from the menu.</p>`;

  const t = totals();
  $("subTotal").textContent = rupee(t.sub - t.off);
  $("delivery").textContent = t.delivery ? rupee(t.delivery) : "Free";
  $("gst").textContent = rupee(t.gst);
  $("grandTotal").textContent = rupee(t.total);
  save();
}

function change(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  renderCart();
}

/* ---------- Events ---------- */
document.addEventListener("click", e => {
  const t = e.target;
  if (t.dataset.cat) { category = t.dataset.cat; renderFilters(); renderMenu(); }
  if (t.dataset.add) { change(t.dataset.add, 1); toast("Added to cart"); }
  if (t.dataset.inc) change(t.dataset.inc, 1);
  if (t.dataset.dec) change(t.dataset.dec, -1);
});
["search", "sort", "vegOnly"].forEach(id => $(id).addEventListener("input", renderMenu));

$("clearCart").addEventListener("click", () => { cart = {}; discount = 0; $("couponMsg").textContent = ""; renderCart(); });

$("applyCoupon").addEventListener("click", () => {
  const code = $("coupon").value.trim().toUpperCase();
  const msg = $("couponMsg");
  if (COUPONS[code]) { discount = COUPONS[code]; msg.textContent = `${code} applied: ${discount * 100}% off`; msg.className = "small mb-2 text-success"; }
  else { discount = 0; msg.textContent = "That coupon code is not valid."; msg.className = "small mb-2 text-danger"; }
  renderCart();
});

/* ---------- Checkout & tracking ---------- */
$("checkoutForm").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  if (!form.checkValidity()) { form.classList.add("was-validated"); return; }

  const id = "TT" + Date.now().toString().slice(-6);
  $("orderId").textContent = "#" + id;
  $("orderName").textContent = $("cName").value.trim();
  $("orderTotal").textContent = rupee(totals().total);

  cart = {}; discount = 0; renderCart();
  form.reset(); form.classList.remove("was-validated");
  bootstrap.Modal.getInstance($("checkoutModal")).hide();
  bootstrap.Offcanvas.getInstance($("cartPanel"))?.hide();
  bootstrap.Modal.getOrCreateInstance($("trackModal")).show();
  runTracking();
});

let trackTimer;
function runTracking() {
  const stages = [["Order received", 25], ["Preparing in the kitchen", 50], ["Out for delivery", 75], ["Delivered. Enjoy your meal!", 100]];
  let i = 0;
  clearInterval(trackTimer);
  const show = () => { $("trackText").textContent = stages[i][0]; $("trackBar").style.width = stages[i][1] + "%"; };
  show();
  trackTimer = setInterval(() => { if (++i >= stages.length) return clearInterval(trackTimer); show(); }, 3000);
}

/* ---------- Init ---------- */
renderFilters();
renderMenu();
renderCart();
