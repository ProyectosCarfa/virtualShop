import { isLoggedIn } from './auth-service.js';

let showNotificationFn = null;

/*Inicializa la protección del carrito */
export function initCartGuard(notifyFn) {
    showNotificationFn = notifyFn || defaultNotify;

    // Interceptar clics en botones de agregar al carrito (fase capture)
    document.addEventListener('click', (e) => {
        const addBtn = e.target.closest('.add-to-cart-btn');
        if (!addBtn) return;

        // Verificar si el botón está deshabilitado
        if (addBtn.disabled) return;

        if (!isLoggedIn()) {
            e.stopImmediatePropagation();
            e.preventDefault();
            addBtn.disabled = true;
            addBtn.title = 'Inicia sesión para comprar';
            showNotificationFn('Inicia sesión para comprar');
            setTimeout(() => {
                addBtn.disabled = false;
                openLoginModal();
            }, 500);
        }
    }, true);

    // Actualizar estado visual de botones al cargar y al cambiar sesión
    updateCartButtonsState();
    window.addEventListener('vs:session-changed', updateCartButtonsState);
}

/* Actualiza el estado de los botones según la sesión */
export function updateCartButtonsState() {
    const loggedIn = isLoggedIn();
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        if (!loggedIn) {
            btn.classList.add('cart-disabled');
            btn.title = 'Inicia sesión para comprar';
            btn.disabled = false; // Mantener habilitado para mostrar el mensaje
        } else {
            btn.classList.remove('cart-disabled');
            btn.disabled = false;
            btn.title = '';
        }
    });
}

function openLoginModal() {
    if (typeof window.openModal === 'function') {
        window.openModal();
    }
}

function defaultNotify(msg) {
    const container = document.getElementById('notification-container');
    if (!container) return;
    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.textContent = msg;
    container.appendChild(notif);
    setTimeout(() => notif.remove(), 4000);
}