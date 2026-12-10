const productsContainer = document.querySelector("#products");
const searchInput = document.querySelector("#search");
const categorySelect = document.querySelector("#category");
const countLabel = document.querySelector("#product-count");
let allProducts = [];
let searchTimer;

function escapeHtml(value) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => map[char]);
}
function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value));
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
    return '<article class="product-card"><div class="product-image">' + picture +
      '</div><div class="product-info"><div><h3>' + escapeHtml(item.name) +
      '</h3><p>' + escapeHtml(item.category || "The collection") +
      '</p></div><span class="price">' + formatPrice(item.price) + '</span></div></article>';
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
    const response = await fetch("/api/products");
    if (!response.ok) throw new Error("Could not load products");
    const data = await response.json();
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
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(applyFilters, 180);
});
categorySelect.addEventListener("change", applyFilters);
document.querySelector("#year").textContent = new Date().getFullYear();
loadProducts();
