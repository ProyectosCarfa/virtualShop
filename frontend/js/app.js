import { DB } from './data.js';
import { getProducts, initStorage } from './storage.js';
import { initCartGuard, updateCartButtonsState } from './cart-guard.js';
import { initOrderHook } from './orders-service.js';

document.addEventListener('DOMContentLoaded', () => {
    initStorage();
    DB.products = getProducts();
    
    const state = {
        cart: [],
        filter: {
            category: 'Todos',
            search: ''
        },
        carouselIndex: 0,
    };

    const productGrid = document.getElementById('products');
    const categoriesContainer = document.getElementById('categories');
    const cartCountEl = document.getElementById('cartCount');
    const cartModal = document.getElementById('cartModal');
    const cartItemsEl = document.getElementById('cartItems');
    const cartTotalEl = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const searchInput = document.getElementById('searchInput');

    // Elementos del Modal de Pago
    const paymentModal = document.getElementById('paymentModal');
    const qrCodeContainer = document.getElementById('qrCodeContainer');
    const paymentTotalEl = document.getElementById('paymentTotal');
    const paymentTabs = document.querySelector('.payment-tabs');
    const cardNumberInput = document.getElementById('cardNumber');
    const cardExpiryInput = document.getElementById('cardExpiry');
    const cardCvvInput = document.getElementById('cardCvv');
    const cardNameInput = document.getElementById('cardName');
    const paymentForm = document.getElementById('paymentForm');

    // Estado para el modal de pago
    let currentPaymentMethod = 'qr';
    let isPaymentModalOpen = false;

    const categoryIcons = {
        'Todos': 'layout-grid',
        'Teclados': 'keyboard',
        'Monitores': 'monitor',
        'Mouse': 'mouse-pointer-2',
        'Laptops': 'laptop',
        'Audio': 'headphones',
        'Mobiliario': 'armchair',
        'Accesorios': 'cpu'
    };

    // FUNCIÓN DE VALIDACIÓN DE TARJETA
    const validateCardForm = () => {
        const rules = [
            {
                input: cardNumberInput,
                test: v => v.replace(/\s/g, '').length === 16,
                msg: 'Número de tarjeta inválido (16 dígitos)'
            },
            {
                input: cardNameInput,
                test: v => v.trim().length >= 3,
                msg: 'Ingresa el nombre como aparece en la tarjeta'
            },
            {
                input: cardExpiryInput,
                test: v => {
                    const match = v.match(/^(\d{2})\/(\d{2})$/);
                    if (!match) return false;
                    const month = parseInt(match[1]);
                    const year = parseInt('20' + match[2]);
                    const now = new Date();
                    return month >= 1 && month <= 12 &&
                           (year > now.getFullYear() ||
                           (year === now.getFullYear() && month >= now.getMonth() + 1));
                },
                msg: 'Fecha expirada o inválida (MM/AA)'
            },
            {
                input: cardCvvInput,
                test: v => /^\d{3,4}$/.test(v),
                msg: 'CVV inválido'
            }
        ];

        document.querySelectorAll('.field-error').forEach(el => el.remove());
        document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));

        let errorCount = 0;
        rules.forEach(({ input, test, msg }) => {
            if (!test(input.value)) {
                input.classList.add('input-error');
                const err = document.createElement('p');
                err.className = 'field-error';
                err.textContent = msg;
                input.parentElement.appendChild(err);
                errorCount++;
            }
        });

        if (errorCount > 0) {
            showNotification('Revisa los campos de la tarjeta');
            return false;
        }
        return true;
    };

    // RENDERIZADO DE PRODUCTOS
    const renderProducts = () => {
        productGrid.innerHTML = '';
        const filteredProducts = DB.products.filter(p => 
            (state.filter.category === 'Todos' || p.category === state.filter.category) &&
            (p.name.toLowerCase().includes(state.filter.search.toLowerCase()))
        );

        if (filteredProducts.length === 0) {
            productGrid.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: var(--color-text-dark);">No se encontraron productos.</p>`;
            return;
        }

        filteredProducts.forEach((product, index) => {
            const card = document.createElement('div');
            card.className = 'product-card';
            card.style.animationDelay = `${index * 0.05}s`;

            let stockInfo = '';
            if (product.stock !== undefined) {
                stockInfo = `<p class="product-card-stock">Stock disponible: ${product.stock}</p>`;
            } else if (DB.stockByStore && DB.stockByStore[product.id - 1]) {
                const totalStock = DB.stockByStore[product.id - 1].reduce((acc, current) => acc + current, 0);
                stockInfo = `<p class="product-card-stock">Stock disponible: ${totalStock}</p>`;
            }

            card.innerHTML = `
                <img src="${product.img}" alt="${product.name}">
                <h3 class="product-card-title">${product.name}</h3>
                ${stockInfo}
                <p class="product-card-price">$${product.price.toFixed(2)}</p>
                <button data-id="${product.id}" class="add-to-cart-btn product-card-btn">Agregar al Carrito</button>
            `;
            productGrid.appendChild(card);
        });
    };
    
    // RENDERIZADO DE CATEGORÍAS
    const renderCategories = () => {
        const categories = ['Todos', ...new Set(DB.products.map(p => p.category))];
        categoriesContainer.innerHTML = '';
        categories.forEach(cat => {
            const button = document.createElement('button');
            button.className = `category-btn ${state.filter.category === cat ? 'active' : ''}`;
            const iconName = categoryIcons[cat] || 'tag';
            button.innerHTML = `
                <i data-lucide="${iconName}"></i>
                <span>${cat}</span>
            `;
            button.dataset.category = cat;
            categoriesContainer.appendChild(button);
        });
        if (window.lucide) lucide.createIcons();
    };

    // RENDERIZADO DEL CARRITO
    const renderCart = () => {
        cartItemsEl.innerHTML = '';
        if (state.cart.length === 0) {
            cartItemsEl.innerHTML = `<p style="color: var(--color-text-dark); text-align: center;">Tu carrito está vacío.</p>`;
            checkoutBtn.disabled = true;
        } else {
            state.cart.forEach(item => {
                const cartItem = document.createElement('div');
                cartItem.className = 'cart-item';
                cartItem.innerHTML = `
                    <img src="${item.img}" alt="${item.name}">
                    <div class="cart-item-info">
                        <h4>${item.name}</h4>
                        <p>$${item.price.toFixed(2)} x ${item.quantity}</p>
                    </div>
                    <p class="cart-item-price">$${(item.price * item.quantity).toFixed(2)}</p>
                    <button data-id="${item.id}" class="remove-from-cart-btn cart-item-remove-btn">
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                `;
                cartItemsEl.appendChild(cartItem);
            });
            checkoutBtn.disabled = false;
        }
        const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        cartTotalEl.textContent = `$${total.toFixed(2)}`;
        cartCountEl.textContent = state.cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCountEl.classList.add('cart-bounce');
        setTimeout(() => cartCountEl.classList.remove('cart-bounce'), 600);
    };

    // RENDERIZADO DEL CARRUSEL
    const renderCarousel = () => {
        const carousel = document.getElementById('carousel');
        const dotsContainer = document.getElementById('carousel-dots');
        carousel.innerHTML = '';
        dotsContainer.innerHTML = '';
        
        DB.banners.forEach((banner, index) => {
            const slide = document.createElement('div');
            slide.className = 'slide';
            slide.innerHTML = `<img src="${banner.img}" alt="${banner.alt}">`;
            carousel.appendChild(slide);

            const dot = document.createElement('button');
            dot.className = index === state.carouselIndex ? 'active' : '';
            dot.dataset.index = index;
            dotsContainer.appendChild(dot);
        });
        updateCarouselTransform();
    };

    const updateCarouselTransform = () => {
        const carousel = document.getElementById('carousel');
        carousel.style.transform = `translateX(-${state.carouselIndex * 100}%)`;
        const dots = document.querySelectorAll('#carousel-dots button');
        dots.forEach((dot, index) => {
            dot.className = index === state.carouselIndex ? 'active' : '';
        });
    };

    // FUNCIONES DEL CARRITO
    const addToCart = (productId) => {
        const product = DB.products.find(p => p.id === productId);
        const itemInCart = state.cart.find(item => item.id === productId);

        if (itemInCart) {
            itemInCart.quantity++;
        } else {
            state.cart.push({ ...product, quantity: 1 });
        }
        showNotification(`'${product.name}' agregado al carrito!`);
        renderCart();
    };
    
    const removeFromCart = (productId) => {
         const itemIndex = state.cart.findIndex(item => item.id === productId);
         if (itemIndex > -1) {
             const item = state.cart[itemIndex];
             if(item.quantity > 1) {
                 item.quantity--;
             } else {
                 state.cart.splice(itemIndex, 1);
             }
             showNotification(`'${item.name}' actualizado en el carrito.`);
             renderCart();
         }
    };

    // FUNCIONES DE MODALES
    const showCartModal = () => {
        renderCart();
        cartModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    };

    const hideCartModal = () => {
        cartModal.classList.add('hidden');
        document.body.style.overflow = '';
    };

    const showPaymentModal = () => {
        if (state.cart.length === 0) {
            showNotification('El carrito está vacío');
            return;
        }

        const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        paymentTotalEl.textContent = `$${total.toFixed(2)}`;

        // Generar QR
        const qrData = {
            shop: DB.shopName,
            total: total.toFixed(2),
            items: state.cart.length,
            timestamp: Date.now()
        };
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(JSON.stringify(qrData))}`;
        qrCodeContainer.innerHTML = `<img src="${qrUrl}" alt="Código QR de pago">`;

        // Cerrar carrito y abrir pago
        hideCartModal();
        paymentModal.classList.remove('hidden');
        isPaymentModalOpen = true;
        document.body.style.overflow = 'hidden';
        switchPaymentMethod(currentPaymentMethod);
    };

    const hidePaymentModal = () => {
        paymentModal.classList.add('hidden');
        isPaymentModalOpen = false;
        document.body.style.overflow = '';
        qrCodeContainer.innerHTML = '';
        if (paymentForm) paymentForm.reset();
        // Limpiar errores
        document.querySelectorAll('.field-error').forEach(el => el.remove());
        document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
    };

    const switchPaymentMethod = (method) => {
        currentPaymentMethod = method;
        document.querySelectorAll('.payment-tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.paymentMethod === method);
        });
        document.querySelectorAll('.payment-panel').forEach(panel => {
            panel.classList.toggle('active', panel.id === `${method}PaymentPanel`);
        });
        if (window.lucide) lucide.createIcons();
    };

    // NOTIFICACIONES
    const showNotification = (message) => {
        const container = document.getElementById('notification-container');
        const notif = document.createElement('div');
        notif.className = 'notification';
        notif.textContent = message;
        container.appendChild(notif);
        setTimeout(() => notif.remove(), 4000);
    };

    // NICIALIZACIÓN DE EVENTOS 
    const initEventListeners = () => {
        // Agregar al carrito
        productGrid.addEventListener('click', (e) => {
            const addBtn = e.target.closest('.add-to-cart-btn');
            if (addBtn) {
                const productId = parseInt(addBtn.dataset.id);
                addToCart(productId);
            }
        });

        // Filtro de categorías
        categoriesContainer.addEventListener('click', (e) => {
            const catBtn = e.target.closest('.category-btn');
            if (catBtn) {
                state.filter.category = catBtn.dataset.category;
                renderCategories();
                renderProducts();
            }
        });

        // Búsqueda
        searchInput.addEventListener('input', (e) => {
            state.filter.search = e.target.value;
            renderProducts();
        });

        // Modal del carrito
        document.getElementById('cartBtn').addEventListener('click', showCartModal);
        document.getElementById('closeCartBtn').addEventListener('click', hideCartModal);
        document.getElementById('closeCartIconBtn').addEventListener('click', hideCartModal);
        cartModal.addEventListener('click', (e) => {
            if(e.target === cartModal) hideCartModal();
        });

        // Eliminar del carrito
        cartItemsEl.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('.remove-from-cart-btn');
            if(removeBtn) {
                const productId = parseInt(removeBtn.dataset.id);
                removeFromCart(productId);
            }
        });

        // Formateo de inputs de tarjeta
        cardNumberInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^\d\s]/g, '').replace(/(.{4})/g, '$1 ').trim();
        });

        cardExpiryInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/[^\d\/]/g, '');
            if (value.length === 2 && !value.includes('/')) {
                value += '/';
            }
            e.target.value = value;
        });

        cardCvvInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\D/g, '');
        });

        // Checkout - IMPORTANTE: Usar solo este evento
        checkoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (state.cart.length > 0) {
                showPaymentModal();
            } else {
                showNotification('El carrito está vacío');
            }
        });

        // Tabs de pago
        if (paymentTabs) {
            paymentTabs.addEventListener('click', (e) => {
                const tabBtn = e.target.closest('.payment-tab-btn');
                if (tabBtn) {
                    switchPaymentMethod(tabBtn.dataset.paymentMethod);
                }
            });
        }

        // Confirmar pago
        const confirmPaymentBtn = document.getElementById('confirmPaymentBtn');
        if (confirmPaymentBtn) {
            confirmPaymentBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                if (state.cart.length === 0) {
                    showNotification('El carrito está vacío');
                    return;
                }

                if (currentPaymentMethod === 'card') {
                    if (!validateCardForm()) {
                        return;
                    }
                }
                
                showNotification('Procesando pago...');
                const cartSnapshot = state.cart.map(item => ({ ...item }));
                confirmPaymentBtn.disabled = true;
                confirmPaymentBtn.textContent = 'Procesando...';
                
                setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('vs:payment-confirmed', {
                        detail: { cart: cartSnapshot, paymentMethod: currentPaymentMethod }
                    }));
                    state.cart = [];
                    renderCart();
                    hidePaymentModal();
                    showNotification('¡Gracias por tu compra!');
                    confirmPaymentBtn.disabled = false;
                    confirmPaymentBtn.textContent = 'Pagar Ahora';
                }, 2000);
            });
        }

        // Cancelar pago
        const cancelPaymentBtn = document.getElementById('cancelPaymentBtn');
        if (cancelPaymentBtn) {
            cancelPaymentBtn.addEventListener('click', (e) => {
                e.preventDefault();
                hidePaymentModal();
                showCartModal();
            });
        }

        // Cerrar modal de pago
        const closePaymentModalBtn = document.getElementById('closePaymentModalBtn');
        if (closePaymentModalBtn) {
            closePaymentModalBtn.addEventListener('click', hidePaymentModal);
        }
        
        if (paymentModal) {
            paymentModal.addEventListener('click', (e) => {
                if(e.target === paymentModal) hidePaymentModal();
            });
        }

        // Carrusel
        document.getElementById('carousel-next').addEventListener('click', () => {
            state.carouselIndex = (state.carouselIndex + 1) % DB.banners.length;
            updateCarouselTransform();
        });
        document.getElementById('carousel-prev').addEventListener('click', () => {
            state.carouselIndex = (state.carouselIndex - 1 + DB.banners.length) % DB.banners.length;
            updateCarouselTransform();
        });
        document.getElementById('carousel-dots').addEventListener('click', (e) => {
            if(e.target.tagName === 'BUTTON') {
                state.carouselIndex = parseInt(e.target.dataset.index);
                updateCarouselTransform();
            }
        });
        setInterval(() => {
            document.getElementById('carousel-next').click();
        }, 5000);
    };

    // INICIALIZACIÓN 
    const init = () => {
        document.getElementById('year').textContent = new Date().getFullYear();
        document.title = DB.shopName;
        const logoText = document.querySelector('.logo-text');
        if (logoText) logoText.textContent = DB.shopName;

        renderCarousel();
        if (window.lucide) lucide.createIcons();
        renderCategories();
        renderProducts();
        initEventListeners();
        initCartGuard(showNotification);
        initOrderHook();
        updateCartButtonsState();
        
        // Verificar que el modal de pago existe
        console.log('Payment Modal:', paymentModal);
        console.log('Checkout Button:', checkoutBtn);
    };

    init();
});

// NAVEGACIÓN ENTRE SECCIONES
document.addEventListener('DOMContentLoaded', () => {
    const navLinks = document.querySelectorAll('.logo nav ul a');
    
    const sections = {
        inicio: document.getElementById('inicio'),
        sobreNosotros: document.getElementById('sobreNosotros'),
        saberMas: document.getElementById('saberMas'),
        contactanos: document.getElementById('contactanos')
    };

    const galeriaSection = document.querySelector('.section-block:nth-of-type(2)');
    if (galeriaSection) {
        sections.galeria = galeriaSection;
    }

    function showSection(sectionId) {
        Object.keys(sections).forEach(key => {
            if (sections[key]) {
                sections[key].style.display = 'none';
            }
        });

        if (sectionId === 'inicio') {
            sections.inicio.style.display = '';
        } else if (sections[sectionId]) {
            sections[sectionId].style.display = '';
        }

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${sectionId}`) {
                link.classList.add('active');
            }
        });
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const href = link.getAttribute('href');
            const sectionId = href.replace('#', '');
            showSection(sectionId);
            history.pushState(null, '', href);
        });
    });

    window.addEventListener('popstate', () => {
        const hash = window.location.hash.replace('#', '') || 'inicio';
        showSection(hash);
    });

    const initialHash = window.location.hash.replace('#', '') || 'inicio';
    showSection(initialHash);
});

//  MENÚ HAMBURGUESA
document.addEventListener('DOMContentLoaded', () => {
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');
    const navLinks = document.querySelectorAll('.nav ul a');

    menuToggle.addEventListener('click', () => {
        menuToggle.classList.toggle('active');
        navMenu.classList.toggle('open');
    });

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            menuToggle.classList.remove('active');
            navMenu.classList.remove('open');
        });
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-header')) {
            menuToggle.classList.remove('active');
            navMenu.classList.remove('open');
        }
    });
});
// FUNCIONES DE MODALES 
const showCartModal = () => {
    renderCart();
    cartModal.classList.remove('hidden');
    document.body.classList.add('modal-open');
};

const hideCartModal = () => {
    cartModal.classList.add('hidden');
    document.body.classList.remove('modal-open');
};

const showPaymentModal = () => {
    if (state.cart.length === 0) {
        showNotification('El carrito está vacío');
        return;
    }

    const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    paymentTotalEl.textContent = `$${total.toFixed(2)}`;

    const qrData = {
        shop: DB.shopName,
        total: total.toFixed(2),
        items: state.cart.length,
        timestamp: Date.now()
    };
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(JSON.stringify(qrData))}`;
    qrCodeContainer.innerHTML = `<img src="${qrUrl}" alt="Código QR de pago">`;

    hideCartModal();
    paymentModal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    switchPaymentMethod(currentPaymentMethod);
};

const hidePaymentModal = () => {
    paymentModal.classList.add('hidden');
    document.body.classList.remove('modal-open');
    qrCodeContainer.innerHTML = '';
    if (paymentForm) paymentForm.reset();
    document.querySelectorAll('.field-error').forEach(el => el.remove());
    document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
};