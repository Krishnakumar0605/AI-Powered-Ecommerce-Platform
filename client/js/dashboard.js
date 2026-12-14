(() => {
  const $ = (selector) => document.querySelector(selector);
  const token = () => sessionStorage.getItem("northstar_token");
  const escapeHtml = (value) => String(value == null ? "" : value).replace(/[&<>"\']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "\'":"&#39;" })[c]);
  const money = (value) => new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR" }).format(Number(value));
  let user = null;
  async function api(url, options = {}) {
    const headers = { ...(options.body ? { "Content-Type":"application/json" } : {}), ...(options.headers || {}) };
    if (token()) headers.Authorization = "Bearer " + token();
    const response = await fetch(url, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Request failed.");
    return data;
  }
  async function loadOrders() {
    const target = $("#orders-list");
    try {
      const data = await api("/api/orders");
      target.innerHTML = data.orders.length ? data.orders.map((o) =>
        '<article class="order-card"><div class="order-card-top"><strong>Order #' + Number(o.id) + '</strong><span class="status-pill">' + escapeHtml(o.status) + '</span></div><p>' + new Date(o.created_at).toLocaleString() + '</p><p>' + money(o.total_amount) + ' · Cash on Delivery · ' + escapeHtml(o.payment_status) + '</p><button class="text-button" data-customer-order="' + Number(o.id) + '">View items</button><div class="order-detail" id="customer-order-' + Number(o.id) + '" hidden></div></article>').join("") : '<p class="empty">You have not placed an order yet.</p>';
    } catch (error) { target.textContent = error.message; }
  }
  async function loadAdmin() {
    const target = $("#admin-orders");
    try {
      const data = await api("/api/admin/orders");
      const statuses = ["pending","confirmed","processing","shipped","delivered","cancelled"];
      target.innerHTML = data.orders.length ? data.orders.map((o) =>
        '<article class="order-card"><div class="order-card-top"><strong>Order #' + Number(o.id) + ' · ' + escapeHtml(o.email) + '</strong><span class="status-pill">' + escapeHtml(o.status) + '</span></div><p>' + escapeHtml(o.shipping_name) + ' · ' + escapeHtml(o.shipping_address) + '</p><p>' + money(o.total_amount) + ' · ' + escapeHtml(o.payment_method) + ' · ' + escapeHtml(o.payment_status) + '</p><div class="admin-order-actions"><select data-status-for="' + Number(o.id) + '">' + statuses.map((s) => '<option value="' + s + '"' + (s === o.status ? " selected" : "") + '>' + s + '</option>').join("") + '</select><button class="text-button" data-update-status="' + Number(o.id) + '">Update status</button>' + (o.status === "delivered" && o.payment_status === "unpaid" ? '<button class="text-button" data-cash-for="' + Number(o.id) + '">Mark cash collected</button>' : "") + '</div></article>').join("") : '<p class="empty">No orders yet.</p>';
    } catch (error) { target.textContent = error.message; }
  }
  async function refresh() {
    const orders = $("#orders-section"); const admin = $("#admin-section");
    if (!token()) { user = null; orders.hidden = true; admin.hidden = true; return; }
    try { user = (await api("/api/auth/me")).user; }
    catch { sessionStorage.removeItem("northstar_token"); user = null; orders.hidden = true; admin.hidden = true; return; }
    orders.hidden = false; admin.hidden = user.role !== "admin";
    await loadOrders(); if (user.role === "admin") await loadAdmin();
  }
  document.addEventListener("northstar:auth", refresh);
  $("#orders-list").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-customer-order]"); if (!button) return;
    const id = Number(button.dataset.customerOrder); const target = $("#customer-order-" + id);
    if (target.dataset.loaded === "yes") { target.hidden = !target.hidden; return; }
    target.hidden = false; target.textContent = "Loading…";
    try { const data = await api("/api/orders/" + id); target.innerHTML = data.order.items.map((item) => '<p>' + escapeHtml(item.product_name) + ' × ' + Number(item.quantity) + ' — ' + money(Number(item.unit_price) * Number(item.quantity)) + '</p>').join(""); target.dataset.loaded = "yes"; }
    catch (error) { target.textContent = error.message; }
  });
  $("#admin-orders").addEventListener("click", async (event) => {
    const update = event.target.closest("[data-update-status]"); const cash = event.target.closest("[data-cash-for]");
    try {
      if (update) { const id = Number(update.dataset.updateStatus); const status = $('[data-status-for="' + id + '"]').value; await api("/api/admin/orders/" + id + "/status", { method:"PATCH", body:JSON.stringify({ status }) }); }
      else if (cash) await api("/api/admin/orders/" + Number(cash.dataset.cashFor) + "/cash-collected", { method:"PATCH" });
      else return;
      await loadAdmin(); await loadOrders();
    } catch (error) { window.alert(error.message); }
  });
  $("#admin-load-product").addEventListener("click", async () => {
    const id = Number($("#admin-product-lookup-id").value);
    if (!Number.isSafeInteger(id) || id < 1) { $("#admin-product-message").textContent = "Enter a valid product ID."; return; }
    try {
      const data = await api("/api/products/" + id); const p = data.product; const form = $("#admin-product-form");
      form.elements.id.value = p.id; form.elements.name.value = p.name; form.elements.description.value = p.description || "";
      form.elements.price.value = p.price; form.elements.imageUrl.value = p.image_url || ""; form.elements.category.value = p.category || "";
      form.elements.stockQuantity.value = p.stock_quantity; $("#admin-product-message").textContent = "Product loaded for editing."; 
    } catch (error) { $("#admin-product-message").textContent = error.message; }
  });
  $("#admin-deactivate-product").addEventListener("click", async () => {
    const id = Number($("#admin-product-lookup-id").value);
    if (!Number.isSafeInteger(id) || id < 1) { $("#admin-product-message").textContent = "Enter a valid product ID."; return; }
    if (!window.confirm("Deactivate this product? It will be hidden from the storefront.")) return;
    try { await api("/api/admin/products/" + id, { method:"DELETE" }); $("#admin-product-message").textContent = "Product deactivated."; }
    catch (error) { $("#admin-product-message").textContent = error.message; }
  });
  $("#admin-product-form").addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget; const values = new FormData(form); const id = String(values.get("id") || "").trim();
    const product = { name:values.get("name"), description:values.get("description"), price:Number(values.get("price")), imageUrl:values.get("imageUrl"), category:values.get("category"), stockQuantity:Number(values.get("stockQuantity")) };
    try { await api(id ? "/api/admin/products/" + Number(id) : "/api/admin/products", { method:id ? "PUT" : "POST", body:JSON.stringify(product) }); form.reset(); $("#admin-product-message").textContent = "Product saved."; document.dispatchEvent(new Event("northstar:catalog-refresh")); }
    catch (error) { $("#admin-product-message").textContent = error.message; }
  });
  refresh();
})();