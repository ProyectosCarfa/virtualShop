import {
    getOrders, saveOrder, getNextOrderId, getProducts, saveProducts
} from './storage.js';
import { getSession } from './auth-service.js';

/*Crea un nuevo pedido a partir del carrito*/
export function createOrder(cart, paymentMethod) {
    const session = getSession();
    if (!session) return null;

    const products = cart.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        img: item.img
    }));

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);

    const order = {
        id: getNextOrderId(),
        clienteId: session.id,
        cliente: session.nombre || `${session.nombres} ${session.apellidos}`,
        clienteEmail: session.email || session.correo,
        fecha: new Date().toISOString(),
        productos: products,
        cantidad: totalQuantity,
        total: parseFloat(total.toFixed(2)),
        estado: 'Pagado',
        metodoPago: paymentMethod === 'qr' ? 'Pago con QR' : 'Tarjeta de crédito/débito'
    };

    saveOrder(order);

    // Reducir stock de productos
    const allProducts = getProducts();
    cart.forEach(item => {
        const prod = allProducts.find(p => p.id === item.id);
        if (prod && prod.stock !== undefined) {
            prod.stock = Math.max(0, prod.stock - item.quantity);
        }
    });
    saveProducts(allProducts);

    return order;
}

/*Obtiene pedidos del usuario actual*/
export function getMyOrders() {
    const session = getSession();
    if (!session) return [];
    return getOrders()
        .filter(o => o.clienteId === session.id)
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

/*Estadísticas de compras de un cliente*/
export function getClientStats(userId) {
    const orders = getOrders().filter(o => o.clienteId === userId && o.estado !== 'Cancelado');
    return {
        compras: orders.length,
        totalGastado: orders.reduce((s, o) => s + o.total, 0)
    };
}

/*Inicializa el hook de pedidos al confirmar pago*/
export function initOrderHook() {
    window.addEventListener('vs:payment-confirmed', (e) => {
        const { cart, paymentMethod } = e.detail;
        if (cart && cart.length > 0) {
            createOrder(cart, paymentMethod);
        }
    });
}
