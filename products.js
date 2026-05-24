import { supabase } from './supabase-client.js'

// Fetch products by category slug, with their primary image
export async function fetchProducts(categorySlug, filters = {}) {
    let query = supabase
        .from('products')
        .select(`
      *,
      categories (name, slug),
      product_images (storage_url, is_primary, display_order)
    `)
        .eq('is_available', true)
        .eq('categories.slug', categorySlug)
        .order('created_at', { ascending: false })

    if (filters.maxPrice) {
        query = query.lte('price', filters.maxPrice)
    }

    if (filters.inStockOnly) {
        query = query.gt('stock', 0)
    }

    const { data, error } = await query

    if (error) {
        console.error('Error fetching products:', error)
        return []
    }

    // Filter out products not in this category (supabase join quirk)
    return data.filter(p => p.categories && p.categories.slug === categorySlug)
}

// Fetch only featured products for homepage
export async function fetchFeaturedProducts() {
    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      categories (name, slug),
      product_images (storage_url, is_primary, display_order)
    `)
        .eq('is_featured', true)
        .eq('is_available', true)
        .order('created_at', { ascending: false })

    if (error) {
        console.error('Error fetching featured products:', error)
        return []
    }

    return data
}

// Get primary image URL from a product's images array
export function getPrimaryImage(product) {
    if (!product.product_images || product.product_images.length === 0) {
        return '../assets/placeholder.webp'
    }

    const primary = product.product_images.find(img => img.is_primary)
    return primary
        ? primary.storage_url
        : product.product_images[0].storage_url
}

// Render product cards into a container element
export function renderProductCards(products, container) {
    if (!container) return

    if (products.length === 0) {
        container.innerHTML = `
      <div class="no-products">
        <p>No products found.</p>
      </div>
    `
        return
    }

    container.innerHTML = products.map(product => {
        const imageUrl = getPrimaryImage(product)
        const allImages = product.product_images
            ? product.product_images.sort((a, b) => a.display_order - b.display_order)
            : []
        const imagesJson = JSON.stringify(allImages).replace(/'/g, '&#39;')

        const stockBadge = product.stock > 0
            ? `<span class="badge badge-instock">In Stock (${product.stock})</span>`
            : `<span class="badge badge-outofstock">Out of Stock</span>`

        return `
      <div class="product-card">
        <div class="product-image-wrap" onclick='openLightbox(${imagesJson})'>
          <img
            src="${imageUrl}"
            alt="${product.name}"
            loading="lazy"
            onerror="this.src='../assets/placeholder.webp'"
          />
        </div>
        <div class="product-info">
          ${stockBadge}
          <h3 class="product-name">${product.name}</h3>
          <p class="product-description">${product.description || ''}</p>
          <p class="product-price">₹${Number(product.price).toLocaleString('en-IN')}</p>
          <button
            class="btn-order"
            onclick="openOrderModal(${JSON.stringify(product).replace(/"/g, '&quot;')})"
            ${product.stock === 0 ? 'disabled' : ''}
          >
            🛒 Order on WhatsApp
          </button>
        </div>
      </div>
    `
    }).join('')
}