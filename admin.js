import { supabase } from './supabase-client.js'
import { openModal, closeModal } from './ui.js'

// ─── State ────────────────────────────────────────────────
let allCategories = []
let editingImages = []   // images already saved in DB (for edit mode)
let newImageFiles = []   // new files selected by user (not yet uploaded)

// ─── On Page Load ─────────────────────────────────────────
checkSession()

async function checkSession() {
    const { data: { session } } = await supabase.auth.getSession()
    if (session) {
        showDashboard()
    } else {
        showLogin()
    }
}

function showLogin() {
    document.getElementById('login-wrap').style.display = 'flex'
    document.getElementById('admin-dashboard').classList.remove('show')
}

function showDashboard() {
    document.getElementById('login-wrap').style.display = 'none'
    document.getElementById('admin-dashboard').classList.add('show')
    loadCategories()
    loadAllProducts()
}

// ─── Login ────────────────────────────────────────────────
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const email = document.getElementById('login-email').value.trim()
    const password = document.getElementById('login-password').value.trim()
    const errorEl = document.getElementById('login-error')

    errorEl.classList.remove('show')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
        errorEl.textContent = error.message
        errorEl.classList.add('show')
    } else {
        showDashboard()
    }
})

// ─── Logout ───────────────────────────────────────────────
document.getElementById('btn-logout').addEventListener('click', async () => {
    await supabase.auth.signOut()
    showLogin()
})

// ─── Load Categories ──────────────────────────────────────
async function loadCategories() {
    const { data } = await supabase.from('categories').select('*').order('name')
    allCategories = data || []

    const select = document.getElementById('field-category')
    select.innerHTML = '<option value="">Select category</option>'
    allCategories.forEach(cat => {
        select.innerHTML += `<option value="${cat.id}">${cat.name}</option>`
    })
}

// ─── Load All Products ────────────────────────────────────
async function loadAllProducts() {
    const tbody = document.getElementById('admin-table-body')
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--grey-text);">Loading...</td></tr>`

    const { data, error } = await supabase
        .from('products')
        .select(`*, categories(name, slug), product_images(id, storage_url, is_primary, display_order)`)
        .order('created_at', { ascending: false })

    if (error || !data) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:red;">Failed to load products.</td></tr>`
        return
    }

    renderAdminTable(data)
}

// ─── Render Admin Table ───────────────────────────────────
function renderAdminTable(products) {
    const tbody = document.getElementById('admin-table-body')

    if (products.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--grey-text);">No products yet. Add your first one!</td></tr>`
        return
    }

    tbody.innerHTML = products.map(p => {
        const images = p.product_images || []
        const primary = images.find(i => i.is_primary) || images[0]
        const imgSrc = primary ? primary.storage_url : 'assets/placeholder.webp'
        const catName = p.categories ? p.categories.name : '—'

        return `
      <tr>
        <td><img class="product-thumb" src="${imgSrc}" alt="${p.name}" onerror="this.src='assets/placeholder.webp'" /></td>
        <td><strong>${p.name}</strong></td>
        <td>${catName}</td>
        <td>₹${Number(p.price).toLocaleString('en-IN')}</td>
        <td>${p.stock}</td>
        <td>
          <label class="toggle">
            <input type="checkbox" ${p.is_available ? 'checked' : ''}
              onchange="toggleAvailability('${p.id}', this.checked)" />
            <span class="toggle-slider"></span>
          </label>
        </td>
        <td>
          <label class="toggle">
            <input type="checkbox" ${p.is_featured ? 'checked' : ''}
              onchange="toggleFeatured('${p.id}', this.checked)" />
            <span class="toggle-slider"></span>
          </label>
        </td>
        <td>
          <button class="btn-edit" onclick="openEditForm('${p.id}')">✏️ Edit</button>
          <button class="btn-delete" onclick="deleteProduct('${p.id}')">🗑️ Delete</button>
        </td>
      </tr>
    `
    }).join('')
}

// ─── Toggle Availability ──────────────────────────────────
window.toggleAvailability = async (id, value) => {
    await supabase.from('products').update({ is_available: value }).eq('id', id)
}

// ─── Toggle Featured ──────────────────────────────────────
window.toggleFeatured = async (id, value) => {
    await supabase.from('products').update({ is_featured: value }).eq('id', id)
}

// ─── Open Add Form ────────────────────────────────────────
document.getElementById('btn-add-product').addEventListener('click', () => {
    resetForm()
    document.getElementById('product-modal-title').textContent = 'Add Product'
    openModal('product-modal')
})

// ─── Open Edit Form ───────────────────────────────────────
window.openEditForm = async (productId) => {
    resetForm()
    document.getElementById('product-modal-title').textContent = 'Edit Product'

    const { data: p } = await supabase
        .from('products')
        .select(`*, product_images(id, storage_url, is_primary, display_order)`)
        .eq('id', productId)
        .single()

    if (!p) return

    document.getElementById('edit-product-id').value = p.id
    document.getElementById('field-name').value = p.name
    document.getElementById('field-price').value = p.price
    document.getElementById('field-stock').value = p.stock
    document.getElementById('field-description').value = p.description || ''
    document.getElementById('field-category').value = p.category_id || ''
    document.getElementById('field-available').checked = p.is_available
    document.getElementById('field-featured').checked = p.is_featured

    editingImages = p.product_images || []
    renderImagePreviews()
    openModal('product-modal')
}

// ─── Reset Form ───────────────────────────────────────────
function resetForm() {
    document.getElementById('product-form').reset()
    document.getElementById('edit-product-id').value = ''
    document.getElementById('field-available').checked = true
    editingImages = []
    newImageFiles = []
    renderImagePreviews()
}

// ─── Image File Input ─────────────────────────────────────
document.getElementById('image-file-input').addEventListener('change', (e) => {
    const files = Array.from(e.target.files)
    newImageFiles = [...newImageFiles, ...files]
    renderImagePreviews()
    e.target.value = ''
})

// ─── Render Image Previews ────────────────────────────────
function renderImagePreviews() {
    const grid = document.getElementById('image-preview-grid')
    grid.innerHTML = ''

    // Existing saved images
    editingImages.forEach((img, i) => {
        const div = document.createElement('div')
        div.className = `image-preview-item ${img.is_primary ? 'primary' : ''}`
        div.innerHTML = `
      <img src="${img.storage_url}" alt="Product image" />
      <div class="img-actions">
        <button type="button" class="img-btn" title="Set as primary" onclick="setExistingPrimary(${i})">⭐</button>
        <button type="button" class="img-btn" title="Delete" onclick="removeExistingImage(${i})">🗑️</button>
      </div>
    `
        grid.appendChild(div)
    })

    // New files not yet uploaded
    newImageFiles.forEach((file, i) => {
        const url = URL.createObjectURL(file)
        const div = document.createElement('div')
        div.className = `image-preview-item ${editingImages.length === 0 && i === 0 ? 'primary' : ''}`
        div.innerHTML = `
      <img src="${url}" alt="New image" />
      <div class="img-actions">
        <button type="button" class="img-btn" title="Set as primary" onclick="setNewPrimary(${i})">⭐</button>
        <button type="button" class="img-btn" title="Remove" onclick="removeNewImage(${i})">✕</button>
      </div>
    `
        grid.appendChild(div)
    })
}

window.setExistingPrimary = (index) => {
    editingImages = editingImages.map((img, i) => ({ ...img, is_primary: i === index }))
    newImageFiles = newImageFiles.map(() => ({ is_primary: false }))
    renderImagePreviews()
}

window.setNewPrimary = (index) => {
    editingImages = editingImages.map(img => ({ ...img, is_primary: false }))
    newImageFiles = newImageFiles.map((f, i) => {
        f._isPrimary = i === index
        return f
    })
    renderImagePreviews()
}

window.removeExistingImage = async (index) => {
    const img = editingImages[index]
    // Extract file path from URL and delete from storage
    const path = img.storage_url.split('/product-images/')[1]
    if (path) await supabase.storage.from('product-images').remove([path])
    await supabase.from('product_images').delete().eq('id', img.id)
    editingImages.splice(index, 1)
    renderImagePreviews()
}

window.removeNewImage = (index) => {
    newImageFiles.splice(index, 1)
    renderImagePreviews()
}

// ─── Save Product (Add or Edit) ───────────────────────────
document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault()

    const submitBtn = e.target.querySelector('[type="submit"]')
    submitBtn.textContent = 'Saving...'
    submitBtn.disabled = true

    const productId = document.getElementById('edit-product-id').value
    const isEditing = !!productId

    const payload = {
        name: document.getElementById('field-name').value.trim(),
        price: parseFloat(document.getElementById('field-price').value),
        stock: parseInt(document.getElementById('field-stock').value),
        description: document.getElementById('field-description').value.trim(),
        category_id: document.getElementById('field-category').value || null,
        is_available: document.getElementById('field-available').checked,
        is_featured: document.getElementById('field-featured').checked,
    }

    let savedProductId = productId

    if (isEditing) {
        const { error } = await supabase.from('products').update(payload).eq('id', productId)
        if (error) { alert('Error saving: ' + error.message); return }
    } else {
        const { data, error } = await supabase.from('products').insert(payload).select().single()
        if (error) { alert('Error saving: ' + error.message); return }
        savedProductId = data.id
    }

    // Upload new images
    for (let i = 0; i < newImageFiles.length; i++) {
        const file = newImageFiles[i]
        const ext = file.name.split('.').pop()
        const path = `${savedProductId}/${Date.now()}-${i}.${ext}`

        const { error: uploadError } = await supabase.storage
            .from('product-images')
            .upload(path, file)

        if (uploadError) { console.error('Upload error:', uploadError); continue }

        const { data: urlData } = supabase.storage
            .from('product-images')
            .getPublicUrl(path)

        // Determine if primary
        const hasPrimary = editingImages.some(img => img.is_primary)
        const isPrimary = file._isPrimary || (!hasPrimary && i === 0 && editingImages.length === 0)

        await supabase.from('product_images').insert({
            product_id: savedProductId,
            storage_url: urlData.publicUrl,
            is_primary: isPrimary,
            display_order: editingImages.length + i
        })
    }

    submitBtn.textContent = 'Save Product'
    submitBtn.disabled = false

    closeModal('product-modal')
    loadAllProducts()
})

// ─── Delete Product ───────────────────────────────────────
window.deleteProduct = async (productId) => {
    if (!confirm('Delete this product? This cannot be undone.')) return

    // Get images to delete from storage
    const { data: images } = await supabase
        .from('product_images')
        .select('storage_url')
        .eq('product_id', productId)

    if (images && images.length > 0) {
        const paths = images
            .map(img => img.storage_url.split('/product-images/')[1])
            .filter(Boolean)
        if (paths.length > 0) {
            await supabase.storage.from('product-images').remove(paths)
        }
    }

    // Delete product (cascades to product_images table)
    await supabase.from('products').delete().eq('id', productId)
    loadAllProducts()
}

// ─── Close modal on overlay click ────────────────────────
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function (e) {
        if (e.target === this) closeModal(this.id)
    })
})

document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')))
})