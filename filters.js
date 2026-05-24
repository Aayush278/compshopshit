import { fetchProducts } from './products.js'
import { renderProductCards } from './products.js'

export function initFilters(categorySlug, containerSelector) {
    const container = document.querySelector(containerSelector)
    const priceSlider = document.getElementById('price-slider')
    const priceLabel = document.getElementById('price-label')
    const stockCheckbox = document.getElementById('instock-only')

    async function applyFilters() {
        const filters = {}

        if (priceSlider && priceSlider.value) {
            filters.maxPrice = Number(priceSlider.value)
            if (priceLabel) priceLabel.textContent = `₹${Number(priceSlider.value).toLocaleString('en-IN')}`
        }

        if (stockCheckbox && stockCheckbox.checked) {
            filters.inStockOnly = true
        }

        container.innerHTML = `<div class="loading">Loading products...</div>`
        const products = await fetchProducts(categorySlug, filters)
        renderProductCards(products, container)
    }

    if (priceSlider) priceSlider.addEventListener('input', applyFilters)
    if (stockCheckbox) stockCheckbox.addEventListener('change', applyFilters)

    // Initial load
    applyFilters()
}