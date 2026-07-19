import { getMyOrders } from './orders-service.js';
import { requireAuth } from './session-ui.js';
import { initStorage } from './storage.js';
initStorage();
if (!requireAuth('../../index.html')) throw new Error('No autenticado');
const container = document.getElementById('ordersContainer');
const orders = getMyOrders();
function formatDate(iso) {
    return new Date(iso).toLocaleDateString('es-PE', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}
function formatProducts(productos) {
    return productos.map(p => `${p.name} (x${p.quantity})`).join(', ');
}
if (orders.length === 0) {
    container.innerHTML = `
        <div class="empty-orders">
            <i class="fas fa-shopping-bag"></i>
            <p>Aún no has realizado ninguna compra.</p>
            <a href="../../index.html" class="profile-back-link" style="justify-content: center; margin-top: 1rem;">
                Ir a la tienda
            </a>
        </div>
    `;
} else {
    container.innerHTML = `
        <div class="orders-table-wrapper">
            <table class="orders-table">
                <thead>
                    <tr>
                        <th>N° Pedido</th>
                        <th>Fecha</th>
                        <th>Productos</th>
                        <th>Total</th>
                        <th>Estado</th>
                        <th>Método de pago</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map(order => `
                        <tr>
                            <td><strong>#${String(order.id).padStart(4, '0')}</strong></td>
                            <td>${formatDate(order.fecha)}</td>
                            <td>${formatProducts(order.productos)}</td>
                            <td>$${order.total.toFixed(2)}</td>
                            <td><span class="order-status ${order.estado}">${order.estado}</span></td>
                            <td>${order.metodoPago}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}
