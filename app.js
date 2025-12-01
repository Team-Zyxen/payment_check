
// PRODUCT DATA
const products = [
    {
        id: 1,
        name: 'EagleEye Pro 4K',
        sku: 'SV-CAM-001',
        description: '4K outdoor bullet camera with IR night vision up to 60m.',
        price: 10,
        image: '/assets/cam1.jpg',
        category: 'Camera'
    },
    {
        id: 2,
        name: 'Secure Dome AI',
        sku: 'SV-CAM-002',
        description: 'AI-assisted dome camera with motion zones and alerts.',
        price: 12999,
        image: '/assets/cam2.jpg',
        category: 'Camera'
    },
    {
        id: 3,
        name: 'Ultra DVR 8-Channel',
        sku: 'SV-DVR-101',
        description: '8-channel DVR supporting 4K recording and cloud backup.',
        price: 17999,
        image: '/assets/dvr1.jpg',
        category: 'DVR'
    },
    {
        id: 4,
        name: 'PowerSafe UPS Kit',
        sku: 'SV-ACC-050',
        description: 'Surge-protected UPS tailored for CCTV loads.',
        price: 8499,
        image: '/assets/accessory1.jpg',
        category: 'Accessories'
    }
];

const state = {
    cart: loadCart(),
    filters: { category: 'all', search: '' }
};

const selectors = {
    productGrid: document.querySelector('[data-product-grid]'),
    cartDrawer: document.querySelector('[data-cart-drawer]'),
    cartToggleButtons: document.querySelectorAll('[data-cart-toggle]'),
    backdrop: document.querySelector('[data-backdrop]'),
    cartItems: document.querySelector('[data-cart-items]'),
    cartSubtotal: document.querySelector('[data-cart-subtotal]'),
    cartTax: document.querySelector('[data-cart-tax]'),
    cartTotal: document.querySelector('[data-cart-total]'),
    cartCount: document.querySelector('[data-cart-count]'),
    cartEmpty: document.querySelector('[data-cart-empty]'),
    toastContainer: document.querySelector('.toast-container'),
    checkoutBtn: document.querySelector('[data-checkout]'),
    liveRegion: document.querySelector('[data-cart-live]'),
    categoryFilter: document.getElementById('categoryFilter'),
    searchInput: document.getElementById('productSearch'),
    // modal elements
    checkoutModal: document.getElementById('checkout-modal'),
    checkoutForm: document.getElementById('checkout-form'),
    checkoutClose: document.getElementById('checkout-close'),
    checkoutBackdrop: document.getElementById('checkout-backdrop'),
    buyerNameInput: document.getElementById('buyer-name'),
    buyerEmailInput: document.getElementById('buyer-email'),
    buyerPhoneInput: document.getElementById('buyer-phone'),
    checkoutSubtotal: document.getElementById('checkout-subtotal'),
    checkoutTax: document.getElementById('checkout-tax'),
    checkoutTotal: document.getElementById('checkout-total'),
    checkoutPay: document.getElementById('checkout-pay')
};

init();

function init() {
    renderProducts();
    renderCart();
    selectors.cartToggleButtons.forEach(btn => btn.addEventListener('click', toggleCart));
    selectors.backdrop.addEventListener('click', toggleCart);
    selectors.checkoutBtn.addEventListener('click', openCheckoutModal);
    selectors.categoryFilter.addEventListener('change', handleFilterChange);
    selectors.searchInput.addEventListener('input', handleSearchInput);

    // Modal events
    if (selectors.checkoutClose) selectors.checkoutClose.addEventListener('click', closeCheckoutModal);
    if (selectors.checkoutBackdrop) selectors.checkoutBackdrop.addEventListener('click', closeCheckoutModal);
    if (selectors.checkoutForm) selectors.checkoutForm.addEventListener('submit', submitCheckoutForm);
}

function renderProducts() {
    const filtered = products.filter(product => {
        const matchesCategory = state.filters.category === 'all' || product.category === state.filters.category;
        const matchesSearch = product.name.toLowerCase().includes(state.filters.search.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    selectors.productGrid.innerHTML = filtered.map(product => createProductCard(product)).join('');
    selectors.productGrid.querySelectorAll('[data-add-to-cart]').forEach(btn => btn.addEventListener('click', handleAddToCart));
}

function createProductCard(product) {
    return `
        <article class="product-card">
            <img src="${product.image}" alt="${product.name}">
            <div>
                <p class="rating">★★★★★</p>
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <p class="price">₹${product.price.toLocaleString('en-IN')}</p>
            </div>
            <div class="card-actions">
                <button class="btn primary" data-add-to-cart data-id="${product.id}">
                    Add to cart
                </button>
                <span class="sku">${product.sku}</span>
            </div>
        </article>
    `;
}

function handleAddToCart(event) {
    const id = Number(event.currentTarget.dataset.id);
    const product = products.find(item => item.id === id);
    if (!product) return;

    const existing = state.cart.find(item => item.id === id);
    if (existing) existing.quantity += 1;
    else state.cart.push({ ...product, quantity: 1 });

    persistCart();
    renderCart();
    announce(`Added ${product.name} to cart`);
    showToast(`Added ${product.name} to cart`);
}

function renderCart() {
    if (!state.cart.length) {
        selectors.cartItems.innerHTML = '';
        selectors.cartEmpty.hidden = false;
    } else {
        selectors.cartEmpty.hidden = true;
        selectors.cartItems.innerHTML = state.cart.map(item => createCartItem(item)).join('');
    }

    selectors.cartItems.querySelectorAll('[data-action]').forEach(btn => btn.addEventListener('click', handleCartAction));

    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;

    selectors.cartSubtotal.textContent = `₹${subtotal.toLocaleString('en-IN')}`;
    selectors.cartTax.textContent = `₹${tax.toLocaleString('en-IN')}`;
    selectors.cartTotal.textContent = `₹${total.toLocaleString('en-IN')}`;
    selectors.cartCount.textContent = state.cart.reduce((count, item) => count + item.quantity, 0);
    toggleCartEmptyState();
}

function createCartItem(item) {
    return `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.name}">
            <div>
                <h4>${item.name}</h4>
                <p>₹${item.price.toLocaleString('en-IN')}</p>
                <div class="quantity-controls" role="group" aria-label="Change quantity for ${item.name}">
                    <button type="button" data-action="decrease" data-id="${item.id}" aria-label="Decrease quantity">-</button>
                    <span>${item.quantity}</span>
                    <button type="button" data-action="increase" data-id="${item.id}" aria-label="Increase quantity">+</button>
                </div>
                <button class="remove-item" type="button" data-action="remove" data-id="${item.id}">
                    Remove
                </button>
            </div>
            <strong>₹${(item.price * item.quantity).toLocaleString('en-IN')}</strong>
        </div>
    `;
}

function handleCartAction(event) {
    const action = event.currentTarget.dataset.action;
    const id = Number(event.currentTarget.dataset.id);
    const item = state.cart.find(entry => entry.id === id);
    if (!item) return;

    if (action === 'increase') item.quantity += 1;
    if (action === 'decrease') item.quantity = Math.max(1, item.quantity - 1);
    if (action === 'remove') {
        state.cart = state.cart.filter(entry => entry.id !== id);
        announce(`Removed ${item.name} from cart`);
    }
    persistCart();
    renderCart();
}

function toggleCart() {
    selectors.cartDrawer.classList.toggle('open');
    selectors.backdrop.classList.toggle('visible');
    const expanded = selectors.cartDrawer.classList.contains('open');
    selectors.cartToggleButtons.forEach(btn => btn.setAttribute('aria-expanded', expanded));
}

function loadCart() {
    try {
        const stored = localStorage.getItem('secureview-cart');
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error('Failed to load cart', error);
        return [];
    }
}

function persistCart() {
    localStorage.setItem('secureview-cart', JSON.stringify(state.cart));
}

function toggleCartEmptyState() {
    if (!state.cart.length) {
        selectors.cartEmpty.hidden = false;
    } else {
        selectors.cartEmpty.hidden = true;
    }
}

function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    selectors.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function announce(message) {
    selectors.liveRegion.textContent = '';
    setTimeout(() => { selectors.liveRegion.textContent = message; }, 50);
}


function openCheckoutModal() {
    if (!state.cart.length) {
        showToast('Your cart is empty');
        return;
    }

    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;

    if (selectors.checkoutSubtotal) selectors.checkoutSubtotal.textContent = `₹${subtotal.toLocaleString('en-IN')}`;
    if (selectors.checkoutTax) selectors.checkoutTax.textContent = `₹${tax.toLocaleString('en-IN')}`;
    if (selectors.checkoutTotal) selectors.checkoutTotal.textContent = `₹${total.toLocaleString('en-IN')}`;

    if (selectors.buyerNameInput) selectors.buyerNameInput.value = '';
    if (selectors.buyerEmailInput) selectors.buyerEmailInput.value = '';
    if (selectors.buyerPhoneInput) selectors.buyerPhoneInput.value = '';

    if (selectors.checkoutModal) {
        selectors.checkoutModal.hidden = false;
        document.body.style.overflow = 'hidden';
    }
}

function closeCheckoutModal() {
    if (selectors.checkoutModal) {
        selectors.checkoutModal.hidden = true;
        document.body.style.overflow = '';
    }
}

async function submitCheckoutForm(event) {
    event.preventDefault();

    if (!state.cart.length) {
        showToast('Cart empty');
        closeCheckoutModal();
        return;
    }

    const buyerName = selectors.buyerNameInput.value.trim();
    const buyerEmail = selectors.buyerEmailInput.value.trim();
    const buyerPhone = selectors.buyerPhoneInput.value.trim();

    if (!buyerName || !buyerEmail) {
        showToast('Please enter name and email');
        return;
    }

    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;

    const payload = {
        amount: total, 
        currency: "INR",
        receipt: `rcpt_${Date.now()}`,
        cart: state.cart,
        buyer: { name: buyerName, email: buyerEmail, phone: buyerPhone }
    };

    try {
        const resp = await fetch('/create-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!resp.ok) throw new Error('order creation failed');

        const orderData = await resp.json();
        onCheckout(orderData, payload);
    } catch (err) {
        console.error(err);
        showToast('Failed to initialize payment. Try again.');
    } finally {
        closeCheckoutModal();
    }
}

function onCheckout(orderData, payload) {
    if (!orderData || !orderData.id) {
        showToast('Order creation error');
        return;
    }

    const options = {
        key: orderData.key_id,
        amount: orderData.amount, 
        currency: orderData.currency,
        name: "SecureView CCTV",
        description: "SecureView purchase",
        order_id: orderData.id,
        handler: async function (response) {
            try {
                const verifyResp = await fetch('/verify-payment', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_signature: response.razorpay_signature,
                        cart: payload.cart,
                        buyer: payload.buyer,
                        amount: orderData.amount
                    })
                });

                const verifyData = await verifyResp.json();
                if (verifyResp.ok && verifyData.ok) {
                    showToast('Payment successful — order confirmed!');
                    // clear cart
                    state.cart = [];
                    persistCart();
                    renderCart();
                } else {
                    console.error('Verification failed', verifyData);
                    showToast('Payment verification failed. Contact support.');
                }
            } catch (err) {
                console.error(err);
                showToast('Payment succeeded but verification failed.');
            }
        },
        prefill: {
            name: payload.buyer.name,
            email: payload.buyer.email,
            contact: payload.buyer.phone || ''
        },
        theme: { color: "#0b5fff" }
    };

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', function (resp) {
        console.error('Payment failed', resp);
        showToast('Payment failed. Please try another card or contact your bank.');
    });
    rzp.open();
}



function handleFilterChange(event) {
    state.filters.category = event.target.value;
    renderProducts();
}

function handleSearchInput(event) {
    state.filters.search = event.target.value;
    renderProducts();
}
