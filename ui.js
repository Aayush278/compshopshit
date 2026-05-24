// ─── Mobile Nav Toggle ───────────────────────────────────────────
export function initMobileNav() {
    const toggle = document.getElementById('nav-toggle')
    const navLinks = document.getElementById('nav-links')

    if (toggle && navLinks) {
        toggle.addEventListener('click', () => {
            navLinks.classList.toggle('open')
        })
    }
}

// ─── Modal ───────────────────────────────────────────────────────
export function openModal(modalId) {
    const modal = document.getElementById(modalId)
    if (modal) {
        modal.classList.add('active')
        document.body.style.overflow = 'hidden'
    }
}

export function closeModal(modalId) {
    const modal = document.getElementById(modalId)
    if (modal) {
        modal.classList.remove('active')
        document.body.style.overflow = ''
    }
}

export function initModalClose() {
    // Click outside modal box to close
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', function (e) {
            if (e.target === this) {
                closeModal(this.id)
            }
        })
    })

    // Close buttons inside modals
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.getAttribute('data-close-modal')
            closeModal(modalId)
        })
    })

    // Escape key closes any open modal or lightbox
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(m => {
                closeModal(m.id)
            })
            closeLightbox()
        }
    })
}

// ─── Lightbox ────────────────────────────────────────────────────
let lightboxImages = []
let lightboxIndex = 0

export function openLightbox(images) {
    if (!images || images.length === 0) return

    lightboxImages = images.sort((a, b) => a.display_order - b.display_order)
    lightboxIndex = 0

    const lightbox = document.getElementById('lightbox')
    if (!lightbox) return

    updateLightboxImage()
    lightbox.classList.add('active')
    document.body.style.overflow = 'hidden'
}

export function closeLightbox() {
    const lightbox = document.getElementById('lightbox')
    if (lightbox) {
        lightbox.classList.remove('active')
        document.body.style.overflow = ''
    }
}

function updateLightboxImage() {
    const img = document.getElementById('lightbox-img')
    const counter = document.getElementById('lightbox-counter')

    if (img && lightboxImages[lightboxIndex]) {
        img.src = lightboxImages[lightboxIndex].storage_url
    }

    if (counter) {
        counter.textContent = `${lightboxIndex + 1} / ${lightboxImages.length}`
    }
}

export function initLightbox() {
    const lightbox = document.getElementById('lightbox')
    if (!lightbox) return

    document.getElementById('lightbox-prev')?.addEventListener('click', () => {
        lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length
        updateLightboxImage()
    })

    document.getElementById('lightbox-next')?.addEventListener('click', () => {
        lightboxIndex = (lightboxIndex + 1) % lightboxImages.length
        updateLightboxImage()
    })

    document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox)

    lightbox.addEventListener('click', e => {
        if (e.target === lightbox) closeLightbox()
    })

    document.addEventListener('keydown', e => {
        if (!lightbox.classList.contains('active')) return
        if (e.key === 'ArrowLeft') {
            lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length
            updateLightboxImage()
        }
        if (e.key === 'ArrowRight') {
            lightboxIndex = (lightboxIndex + 1) % lightboxImages.length
            updateLightboxImage()
        }
    })
}

// Make these global so product cards can call them via onclick
window.openLightbox = openLightbox
window.openModal = openModal
window.closeModal = closeModal