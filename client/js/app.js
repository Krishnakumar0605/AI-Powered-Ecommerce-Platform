const $ = (selector) => document.querySelector(selector);
const productsContainer = $("#products");
const searchInput = $("#search");
const categorySelect = $("#category");
const countLabel = $("#product-count");
const accountDialog = $("#account-dialog");
const cartDialog = $("#cart-dialog");
let allProducts = [];
let cart = { items: [], subtotal: "0.00", itemCount: 0 };
let authMode = "login";
let searchTimer;
let toastTimer;

function escapeHtml(value) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => map[char]);
}
function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value));
}
function token() { return sessionStorage.getItem("northstar_token"); }
function notify(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}
async function api(url, options = {}) {
  const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) };
  if (token()) headers.Authorization = "Bearer " + token();
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token()) {
      sessionStorage.removeItem("northstar_token");
      updateAccountButton();
    }
    throw new Error(data.message || data.detail || "Something went wrong. Please try again.");
  }
  return data;
}
function updateAccountButton() {
  $("#account-button").textContent = token() ? "My account" : "Sign in";
}
function renderProducts(items) {
  countLabel.textContent = items.length + (items.length === 1 ? " piece in this edit" : " pieces in this edit");
  if (!items.length) {
    productsContainer.innerHTML = '<p class="empty">No products found. Try another search.</p>';
    return;
  }
  productsContainer.innerHTML = items.map((item) => {
    const picture = item.image_url
      ? '<img src="' + escapeHtml(item.image_url) + '" alt="' + escapeHtml(item.name) + '" loading="lazy">'
      : '<span class="product-placeholder">N°</span>';
    const unavailable = Number(item.stock_quantity) < 1;
    return '<article class="product-card"><div class="product-image">' + picture +
      '</div><div class="product-info"><div><h3>' + escapeHtml(item.name) +
      '</h3><p>' + escapeHtml(item.category || "The collection") + '</p></div><span class="price">' + money(item.price) +
      '</span></div><button class="add-button" data-add="' + Number(item.id) + '" ' + (unavailable ? "disabled" : "") + '>' +
      (unavailable ? "Out of stock" : "Add to bag") + '</button></article>';
  }).join("");
}
function applyFilters() {
  const term = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;
  renderProducts(allProducts.filter((item) =>
    (!category || item.category === category) &&
    (!term || (item.name + " " + (item.description || "")).toLowerCase().includes(term))
  ));
}
async function loadProducts() {
  try {
    const data = await api("/api/products");
    allProducts = data.products || [];
    const categories = [...new Set(allProducts.map((item) => item.category).filter(Boolean))].sort();
    categorySelect.innerHTML = '<option value="">All categories</option>' +
      categories.map((value) => '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + '</option>').join("");
    applyFilters();
  } catch (error) {
    productsContainer.innerHTML = '<p class="empty">The collection could not load. Check the API and database, then refresh.</p>';
    countLabel.textContent = "Collection unavailable";
    console.error(error);
  }
}
async function refreshCart() {
  if (!token()) {
    cart = { items: [], subtotal: "0.00", itemCount: 0 };
    renderCart();
    return;
  }
  try {
    const data = await api("/api/cart");
    cart = data.cart;
    renderCart();
  } catch (error) { notify(error.message); }
}
function renderCart() {
  $("#cart-count").textContent = cart.itemCount || 0;
  $("#cart-subtotal").textContent = money(cart.subtotal || 0);
  if (!cart.items || !cart.items.length) {
    $("#cart-items").innerHTML = '<p class="empty">Your bag is empty. Find something you love in the collection.</p>';
    return;
  }
  $("#cart-items").innerHTML = cart.items.map((item) =>
    '<article class="cart-row"><div><h3>' + escapeHtml(item.name) + '</h3><p>' + money(item.price) + ' each</p>' +
    '<div class="quantity-controls"><button data-qty="' + item.product_id + '" data-change="-1" aria-label="Decrease quantity">−</button><span>' +
    item.quantity + '</span><button data-qty="' + item.product_id + '" data-change="1" aria-label="Increase quantity">+</button>' +
    '<button class="remove-button" data-remove="' + item.product_id + '">Remove</button></div></div><strong>' +
    money(item.line_total) + '</strong></article>'
  ).join("");
}
async function addToCart(id) {
  if (!token()) {
    notify("Please sign in before adding items to your bag.");
    accountDialog.showModal();
    return;
  }
  try {
    const data = await api("/api/cart/items", { method: "POST", body: JSON.stringify({ productId: id, quantity: 1 }) });
    cart = data.cart;
    renderCart();
    notify("Added to your bag.");
  } catch (error) { notify(error.message); }
}
async function changeQuantity(id, quantity) {
  try {
    const data = await api("/api/cart/items/" + id, { method: "PUT", body: JSON.stringify({ quantity }) });
    cart = data.cart;
    renderCart();
  } catch (error) { notify(error.message); }
}
function setAuthMode(mode) {
  authMode = mode;
  $("#account-title").textContent = mode === "login" ? "Welcome back" : "Create your account";
  $("#name-field").hidden = mode !== "register";
  $("#name-field input").required = mode === "register";
  $("#auth-form [name=password]").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("#auth-submit").textContent = mode === "login" ? "Sign in" : "Create account";
  $("#auth-message").textContent = "";
  document.querySelectorAll("[data-auth-mode]").forEach((button) => button.classList.toggle("active", button.dataset.authMode === mode));
}
$("#auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = { email: form.get("email"), password: form.get("password") };
  if (authMode === "register") payload.name = form.get("name");
  const button = $("#auth-submit");
  button.disabled = true;
  try {
    const data = await api("/api/auth/" + (authMode === "login" ? "login" : "register"), {
      method: "POST", body: JSON.stringify(payload)
    });
    sessionStorage.setItem("northstar_token", data.token);
    updateAccountButton();
    await refreshCart();
    accountDialog.close();
    event.currentTarget.reset();
    notify("Welcome, " + data.user.name + ".");
  } catch (error) { $("#auth-message").textContent = error.message; }
  finally { button.disabled = false; }
});
$("#logout-button").addEventListener("click", () => {
  sessionStorage.removeItem("northstar_token");
  updateAccountButton();
  refreshCart();
  accountDialog.close();
  notify("You have signed out.");
});
$("#account-button").addEventListener("click", async () => {
  if (token()) {
    $("#account-title").textContent = "You're signed in";
    $("#auth-form").hidden = true;
    $("#logout-button").hidden = false;
    document.querySelector(".auth-tabs").hidden = true;
  } else {
    $("#auth-form").hidden = false;
    $("#logout-button").hidden = true;
    document.querySelector(".auth-tabs").hidden = false;
    setAuthMode("login");
  }
  accountDialog.showModal();
});
accountDialog.addEventListener("close", () => {
  $("#auth-form").hidden = false;
  $("#logout-button").hidden = true;
  document.querySelector(".auth-tabs").hidden = false;
});
document.querySelectorAll("[data-auth-mode]").forEach((button) => button.addEventListener("click", () => setAuthMode(button.dataset.authMode)));
$("#cart-button").addEventListener("click", async () => {
  await refreshCart();
  if (!token()) {
    notify("Sign in to view your saved bag.");
    accountDialog.showModal();
    return;
  }
  cartDialog.showModal();
});
productsContainer.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(Number(button.dataset.add));
});
$("#cart-items").addEventListener("click", async (event) => {
  const qty = event.target.closest("[data-qty]");
  const remove = event.target.closest("[data-remove]");
  if (qty) {
    const item = cart.items.find((entry) => Number(entry.product_id) === Number(qty.dataset.qty));
    if (item) await changeQuantity(item.product_id, Math.max(0, item.quantity + Number(qty.dataset.change)));
  } else if (remove) {
    try {
      const data = await api("/api/cart/items/" + remove.dataset.remove, { method: "DELETE" });
      cart = data.cart; renderCart();
    } catch (error) { notify(error.message); }
  }
});
$("#checkout-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!cart.items.length) { $("#checkout-message").textContent = "Your bag is empty."; return; }
  const checkoutForm = event.currentTarget;
  const form = new FormData(checkoutForm);
  const button = checkoutForm.querySelector("button");
  button.disabled = true;
  try {
    if (!window.Razorpay) throw new Error("Razorpay Checkout could not load. Please refresh and try again.");
    const data = await api("/api/payments/checkout", {
      method: "POST",
      body: JSON.stringify({ shippingName: form.get("shippingName"), shippingAddress: form.get("shippingAddress") })
    });
    cart = { items: [], subtotal: "0.00", itemCount: 0 };
    renderCart();
    const checkout = new window.Razorpay({
      key: data.razorpay.keyId,
      amount: data.razorpay.amount,
      currency: data.razorpay.currency,
      name: "Northstar Market",
      description: "Order #" + data.order.id,
      order_id: data.razorpay.orderId,
      handler: async (payment) => {
        try {
          const verified = await api("/api/payments/verify", {
            method: "POST",
            body: JSON.stringify({
              orderId: payment.razorpay_order_id,
              paymentId: payment.razorpay_payment_id,
              signature: payment.razorpay_signature
            })
          });
          cart = { items: [], subtotal: "0.00", itemCount: 0 };
          renderCart();
          checkoutForm.reset();
          $("#checkout-message").textContent = "Payment confirmed. Order #" + verified.order.id + " is confirmed.";
          await loadProducts();
          notify("Payment successful. Thank you for your order.");
        } catch (error) {
          $("#checkout-message").textContent = "Payment was received by Checkout but could not be verified here. Please keep your payment ID and contact support. " + error.message;
        }
      },
      modal: { ondismiss: () => { $("#checkout-message").textContent = "Checkout closed. If you completed payment, wait for confirmation before trying again."; } },
      prefill: {},
      theme: { color: "#26221f" }
    });
    checkout.on("payment.failed", (failure) => {
      $("#checkout-message").textContent = "Payment failed: " + (failure.error?.description || "Please try again.");
    });
    checkout.open();
  } catch (error) { $("#checkout-message").textContent = error.message; }
  finally { button.disabled = false; }
});
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(applyFilters, 180);
});
categorySelect.addEventListener("change", applyFilters);
$("#year").textContent = new Date().getFullYear();
updateAccountButton();
loadProducts();
refreshCart();

// AI shopping assistant
$("#assistant-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = $("#assistant-message").value.trim();
  const answer = $("#assistant-answer");
  if (!token()) {
    answer.textContent = "Please sign in to use the shopping assistant.";
    accountDialog.showModal();
    return;
  }
  const button = event.currentTarget.querySelector("button");
  button.disabled = true;
  answer.textContent = "Thinking…";
  try {
    const data = await api("/api/ai/assistant", {
      method: "POST",
      body: JSON.stringify({ message })
    });
    answer.textContent = data.answer;
  } catch (error) {
    answer.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
