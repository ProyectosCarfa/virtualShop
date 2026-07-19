const KEYS = {
    USERS: 'vs_users',
    PRODUCTS: 'vs_products',
    ORDERS: 'vs_orders',
    INITIALIZED: 'vs_initialized'
};

/* Admin inicial del sistema */
const DEFAULT_ADMIN = {
    id: 1,
    nombres: 'Admin',
    apellidos: 'Sistema',
    nombre: 'Administrador',
    email: 'admin@shop.com',
    correo: 'admin@shop.com',
    password: 'admin123',
    role: 'administrador',
    dni: '00000000',
    edad: 30,
    celular: '999999999',
    departamento: 'Lima',
    provincia: 'Lima',
    distrito: 'Miraflores',
    direccion: 'Av. Admin 123',
    referencia: 'Oficina principal',
    fechaRegistro: new Date().toISOString()
};

/* Productos iniciales */
const DEFAULT_PRODUCTS = [
    { id: 1, name: 'Teclado Mecánico RGB', category: 'Teclados', price: 89.99, stock: 50, img: 'https://suministrosperu.com/wp-content/uploads/2021/06/Teclado-Mecanico-Hp-Gaming-Gk500.png' },
    { id: 2, name: 'Monitor Curvo 144Hz', category: 'Monitores', price: 349.50, stock: 30, img: 'https://media.es.wired.com/photos/63b59dd32984c2acd03054a8/16:9/w_2560%2Cc_limit/Samsung-%2520Odyssey-Neo-G9-Gaming-Monitor-G95NC.png' },
    { id: 3, name: 'Mouse Gamer Pro', category: 'Mouse', price: 45.00, stock: 80, img: 'https://compusystemperu.com/wp-content/uploads/2021/03/G502.jpg' },
    { id: 4, name: 'Batería Externa 20k mAh', category: 'Accesorios', price: 55.25, stock: 100, img: 'https://m.media-amazon.com/images/I/61XwWqzdDkL.jpg' },
    { id: 5, name: 'Laptop Gamer RTX 4070', category: 'Laptops', price: 1899.00, stock: 15, img: 'https://ogstore.co/cdn/shop/files/ASUSROGSTRIXG16GamingLaptop.jpg?v=1722616144&width=533' },
    { id: 6, name: 'Auriculares 7.1 Surround', category: 'Audio', price: 120.00, stock: 40, img: 'https://hiraoka.com.pe/media/catalog/product/1/3/131965-2.jpg?quality=80&bg-color=255,255,255&fit=bounds&height=560&width=700&canvas=700:560' },
    { id: 7, name: 'Webcam 4K Streaming', category: 'Accesorios', price: 150.00, stock: 25, img: 'https://gamefactor.mx/images/galeria_articulos/WEB400-00_1.png' },
    { id: 8, name: 'Silla Gamer Ergonómica', category: 'Mobiliario', price: 299.99, stock: 20, img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRTl-r-KcyVPWtXNqWK3FKP09Vi3PQ17W-_uA&s' }
];

/* Estados válidos de pedidos */
export const ORDER_STATES = ['Pendiente', 'Pagado', 'Preparando', 'Enviado', 'Entregado', 'Cancelado'];

function read(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

/* Inicializa la base de datos si es la primera vez */
export function initStorage() {
    if (localStorage.getItem(KEYS.INITIALIZED)) return;

    write(KEYS.USERS, [DEFAULT_ADMIN]);
    write(KEYS.PRODUCTS, DEFAULT_PRODUCTS);
    write(KEYS.ORDERS, []);
    localStorage.setItem(KEYS.INITIALIZED, 'true');
}

//  USUARIOS 

export function getUsers() {
    initStorage();
    return read(KEYS.USERS, []);
}

export function saveUsers(users) {
    write(KEYS.USERS, users);
}

export function getUserById(id) {
    return getUsers().find(u => u.id === id);
}

export function getUserByEmail(email) {
    return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}

export function saveUser(user) {
    const users = getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) users[idx] = user;
    else users.push(user);
    saveUsers(users);
    return user;
}

export function deleteUser(id) {
    const users = getUsers().filter(u => u.id !== id);
    saveUsers(users);
}

export function getNextUserId() {
    const users = getUsers();
    return users.length ? Math.max(...users.map(u => u.id)) + 1 : 1;
}

//  PRODUCTOS

export function getProducts() {
    initStorage();
    return read(KEYS.PRODUCTS, DEFAULT_PRODUCTS);
}

export function saveProducts(products) {
    write(KEYS.PRODUCTS, products);
}

export function getProductById(id) {
    return getProducts().find(p => p.id === id);
}

export function saveProduct(product) {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === product.id);
    if (idx >= 0) products[idx] = product;
    else products.push(product);
    saveProducts(products);
    return product;
}

export function deleteProduct(id) {
    saveProducts(getProducts().filter(p => p.id !== id));
}

export function getNextProductId() {
    const products = getProducts();
    return products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
}

//PEDIDOS 

export function getOrders() {
    initStorage();
    return read(KEYS.ORDERS, []);
}

export function saveOrders(orders) {
    write(KEYS.ORDERS, orders);
}

export function saveOrder(order) {
    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === order.id);
    if (idx >= 0) orders[idx] = order;
    else orders.push(order);
    saveOrders(orders);
    return order;
}

export function deleteOrder(id) {
    saveOrders(getOrders().filter(o => o.id !== id));
}

export function getNextOrderId() {
    const orders = getOrders();
    return orders.length ? Math.max(...orders.map(o => o.id)) + 1 : 1;
}

export function getOrdersByUserId(userId) {
    return getOrders().filter(o => o.clienteId === userId);
}

//SESIÓN

/* Guarda la sesión del usuario en localStorage */
export function saveSession(user) {
    const nombre = user.nombre || `${user.nombres || ''} ${user.apellidos || ''}`.trim();
    localStorage.setItem('usuario', JSON.stringify(user));
    localStorage.setItem('rol', user.role);
    localStorage.setItem('nombre', nombre);
    localStorage.setItem('correo', user.email || user.correo);
    localStorage.setItem('dni', user.dni || '');
    localStorage.setItem('celular', user.celular || '');
    localStorage.setItem('direccion', user.direccion || '');
}

/* Obtiene el usuario de la sesión actual */
export function getSession() {
    try {
        const raw = localStorage.getItem('usuario');
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

/*Verifica si hay sesión activa */
export function isLoggedIn() {
    return getSession() !== null;
}

/*Elimina la sesión */
export function clearSession() {
    ['usuario', 'rol', 'nombre', 'correo', 'dni', 'celular', 'direccion'].forEach(k => {
        localStorage.removeItem(k);
    });
}

/*Estadísticas para el dashboard admin */
export function getDashboardStats() {
    const orders = getOrders();
    const users = getUsers().filter(u => u.role === 'usuario');
    const products = getProducts();
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const month = now.toISOString().slice(0, 7);

    const paidOrders = orders.filter(o => o.estado !== 'Cancelado' && o.estado !== 'Pendiente');

    const salesToday = paidOrders.filter(o => o.fecha.slice(0, 10) === today);
    const salesMonth = paidOrders.filter(o => o.fecha.slice(0, 7) === month);

    return {
        ventasDia: salesToday.reduce((s, o) => s + o.total, 0),
        ventasMes: salesMonth.reduce((s, o) => s + o.total, 0),
        ingresos: paidOrders.reduce((s, o) => s + o.total, 0),
        clientes: users.length,
        productos: products.length,
        pedidosPendientes: orders.filter(o => o.estado === 'Pendiente' || o.estado === 'Pagado' || o.estado === 'Preparando').length,
        pedidosEnviados: orders.filter(o => o.estado === 'Enviado').length,
        pedidosEntregados: orders.filter(o => o.estado === 'Entregado').length
    };
}
