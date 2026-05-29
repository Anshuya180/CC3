// ────────────────────────────────────────────────
//  CONFIG  –  change this if your backend runs on a different port
// ────────────────────────────────────────────────
const API = "http://localhost:5000/api";

// ────────────────────────────────────────────────
//  STATE
// ────────────────────────────────────────────────
let menuItems = [];   // loaded from API
let cart      = JSON.parse(localStorage.getItem("canteenCart")) || [];
let user      = JSON.parse(localStorage.getItem("canteenUser")) || null;  // { id, name, username, token }

// ────────────────────────────────────────────────
//  DOM REFS
// ────────────────────────────────────────────────
const pages = {
  home:    document.getElementById("home"),
  menu:    document.getElementById("menu"),
  orders:  document.getElementById("orders"),
  success: document.getElementById("success-screen"),
};

const navLinks          = document.querySelectorAll("#main-nav a");
const cartCountEl       = document.getElementById("cart-count");
const cartTotalItemsEl  = document.getElementById("cartTotalItems");
const cartTotalPriceEl  = document.getElementById("cartTotalPrice");
const floatingCart      = document.getElementById("floating-cart");
const cartSidebar       = document.getElementById("cart-sidebar");
const loginModal        = document.getElementById("login-modal");
const userDisplay       = document.getElementById("userDisplay");
const loginBtn          = document.getElementById("loginBtn");

// ────────────────────────────────────────────────
//  API HELPERS
// ────────────────────────────────────────────────

/** Wraps fetch with JSON headers and optional Bearer token. */
async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

  const res  = await fetch(API + path, { ...options, headers });
  const data = await res.json();

  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

// ────────────────────────────────────────────────
//  PERSISTENCE HELPERS
// ────────────────────────────────────────────────
function saveCart() { localStorage.setItem("canteenCart", JSON.stringify(cart)); }
function saveUser() { localStorage.setItem("canteenUser", JSON.stringify(user)); }

// ────────────────────────────────────────────────
//  UI HELPERS
// ────────────────────────────────────────────────
function toast(msg, isError = false) {
  const t = document.createElement("div");
  t.style.cssText = `
    position:fixed; bottom:90px; left:50%; transform:translateX(-50%);
    background:${isError ? "#d00000" : "#2a9d8f"}; color:white;
    padding:12px 24px; border-radius:50px; font-weight:600;
    z-index:9999; font-size:0.95rem; box-shadow:0 4px 16px rgba(0,0,0,0.2);
    animation: fadeUp 0.3s ease;
  `;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function updateCartUI() {
  const totalItems = cart.reduce((s, i) => s + i.qty, 0);
  const totalPrice = cart.reduce((s, i) => s + i.price * i.qty, 0);

  cartCountEl.textContent = totalItems;
  cartCountEl.classList.toggle("show", totalItems > 0);
  cartTotalItemsEl.textContent = totalItems;
  cartTotalPriceEl.textContent = totalPrice;
  floatingCart.classList.toggle("show", totalItems > 0);

  if (user) {
    loginBtn.style.display = "none";
    userDisplay.style.display = "inline";
    userDisplay.textContent = user.name;
  } else {
    loginBtn.style.display = "inline-block";
    userDisplay.style.display = "none";
  }
}

function showPage(pageId) {
  Object.values(pages).forEach(p => (p.style.display = "none"));
  pages[pageId].style.display = "block";

  navLinks.forEach(a => a.classList.remove("active"));
  const link = document.querySelector(`a[href="#${pageId}"]`);
  if (link) link.classList.add("active");

  if (pageId === "menu")   loadMenu();
  if (pageId === "orders") loadOrders();
}

// ────────────────────────────────────────────────
//  MENU
// ────────────────────────────────────────────────
async function loadMenu(category = "all", search = "") {
  const grid = document.getElementById("menuGrid");
  grid.innerHTML = `<p style="text-align:center; padding:40px 0; color:#999;">Loading menu…</p>`;

  try {
    const params = new URLSearchParams();
    if (category && category !== "all") params.set("cat", category);
    if (search) params.set("search", search);

    const result = await apiFetch(`/menu?${params}`);
    menuItems = result.data;
    renderMenuGrid(menuItems);
  } catch (err) {
    grid.innerHTML = `<p style="text-align:center; color:#d00000; padding:40px 0;">
      Could not load menu. Is the backend running?<br><small>${err.message}</small>
    </p>`;
  }
}

function renderMenuGrid(items) {
  const grid = document.getElementById("menuGrid");
  grid.innerHTML = "";

  if (items.length === 0) {
    grid.innerHTML = `<p style="text-align:center; padding:40px 0; color:#999;">No items found.</p>`;
    return;
  }

  items.forEach(item => {
    const inCart = cart.find(c => c.id === item.id || c._id === item._id);
    const qty    = inCart ? inCart.qty : 0;

    const card = document.createElement("div");
    card.className = "food-card";
    card.innerHTML = `
      <img src="${item.img}" alt="${item.name}" class="food-img">
      <div class="food-content">
        <div class="food-title">${item.name}</div>
        <div class="food-desc">${item.desc}</div>
        <div class="food-meta">
          <div class="price">₹${item.price}</div>
          <div style="display:flex; align-items:center; gap:12px;">
            ${item.veg
              ? '<div class="veg-dot"></div>'
              : '<div class="nonveg-dot"></div>'}
            <span class="rating">★ ${item.rating}</span>
          </div>
        </div>
        <div class="add-area">
          ${qty === 0
            ? `<button class="btn-add" data-id="${item.id}" data-name="${item.name}" data-price="${item.price}">+ Add</button>`
            : `<div class="qty-stepper">
                <button class="qty-btn" data-id="${item.id}" data-action="dec">-</button>
                <span class="qty-display">${qty}</span>
                <button class="qty-btn" data-id="${item.id}" data-action="inc">+</button>
              </div>`
          }
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

// ────────────────────────────────────────────────
//  CART RENDER
// ────────────────────────────────────────────────
function renderCart() {
  const list = document.getElementById("cartItemsList");
  list.innerHTML = "";

  if (cart.length === 0) {
    list.innerHTML = `<p style="text-align:center; color:#777; padding:40px 0;">Your cart is empty</p>`;
    updateCartTotals();
    return;
  }

  cart.forEach(item => {
    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <img src="${item.img || ''}" alt="" class="cart-item-img"
           onerror="this.style.display='none'">
      <div class="cart-item-info">
        <div class="cart-item-title">${item.name}</div>
        <div class="cart-item-price">₹${item.price} × ${item.qty}</div>
        <div class="cart-item-actions">
          <div class="qty-stepper">
            <button class="qty-btn" data-id="${item.id}" data-action="dec">-</button>
            <span class="qty-display">${item.qty}</span>
            <button class="qty-btn" data-id="${item.id}" data-action="inc">+</button>
          </div>
          <button class="remove-btn" data-id="${item.id}">🗑</button>
        </div>
      </div>
      <div style="font-weight:700; color:var(--clr-primary); white-space:nowrap;">
        ₹${item.price * item.qty}
      </div>
    `;
    list.appendChild(div);
  });

  updateCartTotals();
}

function updateCartTotals() {
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const tax      = Math.round(subtotal * 0.05);
  const grand    = subtotal + tax + 10;
  document.getElementById("subtotal").textContent   = subtotal;
  document.getElementById("tax").textContent        = tax;
  document.getElementById("grandTotal").textContent = grand;
}

// ────────────────────────────────────────────────
//  ORDERS  (fetched from backend)
// ────────────────────────────────────────────────
async function loadOrders() {
  const container = document.getElementById("ordersList");

  if (!user) {
    container.innerHTML = `<p style="text-align:center; color:#999; padding:60px 0;">Please login to view your orders.</p>`;
    return;
  }

  container.innerHTML = `<p style="text-align:center; color:#999; padding:40px 0;">Loading…</p>`;

  try {
    const result = await apiFetch("/orders");
    const orders = result.data;

    if (orders.length === 0) {
      container.innerHTML = `<p style="text-align:center; color:#777; padding:60px 0;">No orders yet</p>`;
      return;
    }

    container.innerHTML = "";
    orders.forEach(order => {
      const card = document.createElement("div");
      card.className = "order-card";
      card.innerHTML = `
        <div class="order-header">
          <div class="order-id">#${order.orderId}</div>
          <div class="order-status status-${order.status.toLowerCase()}">${order.status}</div>
        </div>
        <div style="margin:8px 0; color:#555; font-size:0.9rem;">
          ${new Date(order.createdAt).toLocaleString()}
        </div>
        <div style="margin:10px 0;">
          ${order.items.map(i => `${i.name} × ${i.qty}`).join(", ")}
        </div>
        ${order.instructions
          ? `<div style="font-size:0.88rem; color:#888; margin:6px 0; font-style:italic;">
               📝 ${order.instructions}
             </div>`
          : ""}
        <div style="font-weight:600; color:var(--clr-primary); margin-top:8px;">
          ₹${order.total}
          <span style="font-weight:400; font-size:0.85rem; color:#888; margin-left:8px;">
            (incl. 5% tax + ₹10 prep)
          </span>
        </div>
        <div style="font-size:0.85rem; color:#888; margin-top:6px;">
          🕐 Ready by ${new Date(order.readyAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    container.innerHTML = `<p style="text-align:center; color:#d00000; padding:40px 0;">
      ${err.message}
    </p>`;
  }
}

// ────────────────────────────────────────────────
//  EVENT LISTENERS
// ────────────────────────────────────────────────
document.addEventListener("click", async e => {

  // ── Navigation ───────────────────────────────
  if (e.target.matches("#main-nav a")) {
    e.preventDefault();
    const href = e.target.getAttribute("href").substring(1);
    if (href === "cart" || e.target.id === "cart-link") {
      renderCart();
      cartSidebar.classList.add("open");
    } else {
      showPage(href);
    }
  }

  if (e.target.id === "browseMenuBtn") showPage("menu");

  // ── Category tabs ────────────────────────────
  if (e.target.matches(".tab-btn")) {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    e.target.classList.add("active");
    loadMenu(e.target.dataset.cat, document.getElementById("searchInput").value);
  }

  // ── Add to cart ──────────────────────────────
  if (e.target.matches(".btn-add")) {
    const id    = Number(e.target.dataset.id);
    const name  = e.target.dataset.name;
    const price = Number(e.target.dataset.price);
    const menuItem = menuItems.find(m => m.id === id);
    const img   = menuItem?.img || "";

    cart.push({ id, qty: 1, price, name, img });
    saveCart(); updateCartUI(); renderMenuGrid(menuItems);
    floatingCart.style.animation = "shake 0.5s";
    setTimeout(() => (floatingCart.style.animation = ""), 500);
    toast(`${name} added to cart`);
  }

  // ── Qty stepper ──────────────────────────────
  if (e.target.matches(".qty-btn")) {
    const id     = Number(e.target.dataset.id);
    const action = e.target.dataset.action;
    const idx    = cart.findIndex(c => c.id === id);

    if (idx !== -1) {
      if (action === "inc") cart[idx].qty++;
      if (action === "dec") {
        cart[idx].qty--;
        if (cart[idx].qty <= 0) cart.splice(idx, 1);
      }
      saveCart(); updateCartUI(); renderCart(); renderMenuGrid(menuItems);
    }
  }

  // ── Remove from cart ─────────────────────────
  if (e.target.matches(".remove-btn")) {
    const id = Number(e.target.dataset.id);
    cart = cart.filter(c => c.id !== id);
    saveCart(); updateCartUI(); renderCart(); renderMenuGrid(menuItems);
  }

  // ── Cart sidebar open/close ──────────────────
  if (e.target.id === "viewCartBtn" || e.target.id === "cart-link") {
    renderCart(); cartSidebar.classList.add("open");
  }
  if (e.target.id === "closeCart") cartSidebar.classList.remove("open");

  // ── Place order ──────────────────────────────
  if (e.target.id === "placeOrderBtn") {
    if (cart.length === 0) return toast("Cart is empty!", true);
    if (!user)             { toast("Please login first", true); loginModal.style.display = "flex"; return; }

    const instructions = document.getElementById("specialInstructions").value.trim();

    try {
      const result = await apiFetch("/orders", {
        method: "POST",
        body: JSON.stringify({ items: cart, instructions }),
      });

      const order = result.data;

      // Clear cart
      cart = []; saveCart(); updateCartUI(); renderCart();
      cartSidebar.classList.remove("open");

      // Show success screen
      document.getElementById("orderToken").textContent = order.orderId;
      document.getElementById("readyTime").textContent  =
        new Date(order.readyAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      showPage("success");

    } catch (err) {
      toast("Order failed: " + err.message, true);
    }
  }

  // ── Success screen buttons ───────────────────
  if (e.target.id === "trackOrderBtn")     showPage("orders");
  if (e.target.id === "continueShoppingBtn") showPage("menu");

  // ── Open login modal ─────────────────────────
  if (e.target.id === "loginBtn") loginModal.style.display = "flex";
  if (e.target === loginModal)    loginModal.style.display = "none";
});

// ── Search (live) ────────────────────────────────
document.getElementById("searchInput")?.addEventListener("input", e => {
  const activeCat = document.querySelector(".tab-btn.active")?.dataset.cat || "all";
  loadMenu(activeCat, e.target.value);
});

// ────────────────────────────────────────────────
//  AUTH  –  Login form submission
// ────────────────────────────────────────────────
document.getElementById("loginForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  try {
    const result = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });

    user = { ...result.user, token: result.token };
    saveUser(); updateCartUI();
    loginModal.style.display = "none";
    toast(`Welcome back, ${user.name}! 👋`);

  } catch (err) {
    // If user doesn't exist, try auto-register for convenience
    if (err.message.includes("Invalid credentials")) {
      toast("Wrong password. If new, register below.", true);
    } else {
      toast(err.message, true);
    }
  }
});

// ────────────────────────────────────────────────
//  DARK MODE
// ────────────────────────────────────────────────
const themeToggle   = document.getElementById("theme-toggle");
const currentTheme  = localStorage.getItem("theme") ||
  (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

document.documentElement.setAttribute("data-theme", currentTheme);
if (currentTheme === "dark") themeToggle.textContent = "☀️";

themeToggle.addEventListener("click", () => {
  let theme = document.documentElement.getAttribute("data-theme");
  theme = theme === "light" ? "dark" : "light";
  themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("theme", theme);
});

// ────────────────────────────────────────────────
//  INIT
// ────────────────────────────────────────────────

// If we have a stored token, verify it's still valid
(async () => {
  if (user?.token) {
    try {
      const result = await apiFetch("/auth/me");
      user = { ...result.user, token: user.token };
      saveUser();
    } catch {
      // Token expired – log out silently
      user = null; saveUser();
    }
  }
  updateCartUI();
  showPage("home");
})();
