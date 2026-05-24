// Your WhatsApp number — country code + number, no + or spaces
const WHATSAPP_NUMBER = '917751903836' // ← replace with your actual number

let selectedProduct = null

// Called when "Order on WhatsApp" button is clicked
export function openOrderModal(product) {
    selectedProduct = product

    document.getElementById('modal-product-name').textContent = product.name
    document.getElementById('modal-product-price').textContent =
        '₹' + Number(product.price).toLocaleString('en-IN')

    const img = document.getElementById('modal-product-image')
    if (img) {
        const images = product.product_images || []
        const primary = images.find(i => i.is_primary) || images[0]
        img.src = primary ? primary.storage_url : '../assets/placeholder.webp'
    }

    openModal('order-modal')
}

// Build the wa.me URL from form data + selected product
function buildWhatsAppURL(formData) {
    const message =
        `New Order! 🛍️
--------------------------
Product: ${selectedProduct.name}
Price: ₹${Number(selectedProduct.price).toLocaleString('en-IN')}
--------------------------
Name: ${formData.name}
Phone: ${formData.phone}
Address: ${formData.address}
Quantity: ${formData.quantity}
--------------------------
Sent from website`

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

// Form submit handler
export function initOrderForm() {
    const form = document.getElementById('order-form')
    if (!form) return

    form.addEventListener('submit', function (e) {
        e.preventDefault()

        const formData = {
            name: document.getElementById('order-name').value.trim(),
            phone: document.getElementById('order-phone').value.trim(),
            address: document.getElementById('order-address').value.trim(),
            quantity: document.getElementById('order-quantity').value.trim()
        }

        if (!formData.name || !formData.phone || !formData.address || !formData.quantity) {
            alert('Please fill in all fields.')
            return
        }

        const url = buildWhatsAppURL(formData)
        window.open(url, '_blank')
        closeModal('order-modal')
        form.reset()
    })
}

// Make openOrderModal available globally (called from product card onclick)
window.openOrderModal = openOrderModal