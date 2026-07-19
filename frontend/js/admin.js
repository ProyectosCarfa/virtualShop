import {
    initStorage, getDashboardStats, getOrders, saveOrder, deleteOrder,
    getUsers, saveUser, deleteUser, getProducts, saveProduct, deleteProduct,
    getNextProductId, ORDER_STATES, clearSession, getSession
} from './storage.js';
import { requireAdmin } from './session-ui.js';
import { getClientStats } from './orders-service.js';

initStorage();
if (!requireAdmin('../../index.html')) throw new Error('Acceso denegado');

const session = getSession();
document.getElementById('adminUserBadge').textContent = `${session?.nombre || 'Administrador'}`;

// Navegación
const navItems = document.querySelectorAll('.admin-nav-item[data-section]');
const sections = document.querySelectorAll('.admin-section');
const pageTitle = document.getElementById('adminPageTitle');
const titles = {
    dashboard: 'Dashboard', pedidos: 'Pedidos', clientes: 'Clientes',
    productos: 'Productos', reportes: 'Reportes', usuarios: 'Usuarios'
};

navItems.forEach(item => {
    item.addEventListener('click', () => {
        const sec = item.dataset.section;
        navItems.forEach(n => n.classList.remove('active'));
        item.classList.add('active');
        sections.forEach(s => s.classList.remove('active'));
        document.getElementById(`section-${sec}`).classList.add('active');
        pageTitle.textContent = titles[sec];
        if (sec === 'reportes') renderCharts();
        document.getElementById('adminSidebar').classList.remove('open');
    });
});

document.getElementById('adminMenuToggle')?.addEventListener('click', () => {
    document.getElementById('adminSidebar').classList.toggle('open');
});

document.getElementById('adminLogoutBtn')?.addEventListener('click', () => {
    clearSession();
    window.location.href = '../../index.html';
});

// Modal 
const modalOverlay = document.getElementById('adminModal');
const modalContent = document.getElementById('adminModalContent');

function openModal(html) {
    modalContent.innerHTML = html;
    modalOverlay.classList.add('active');
}

function closeModal() {
    modalOverlay.classList.remove('active');
}

modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
});

// Dashboard
function renderDashboard() {
    const stats = getDashboardStats();
    const cards = [
        { icon: 'fa-dollar-sign', cls: 'blue', label: 'Ventas del Día', value: `$${stats.ventasDia.toFixed(2)}` },
        { icon: 'fa-calendar', cls: 'green', label: 'Ventas del Mes', value: `$${stats.ventasMes.toFixed(2)}` },
        { icon: 'fa-chart-line', cls: 'purple', label: 'Ingresos Totales', value: `$${stats.ingresos.toFixed(2)}` },
        { icon: 'fa-users', cls: 'blue', label: 'Clientes Registrados', value: stats.clientes },
        { icon: 'fa-box', cls: 'orange', label: 'Productos', value: stats.productos },
        { icon: 'fa-clock', cls: 'orange', label: 'Pedidos Pendientes', value: stats.pedidosPendientes },
        { icon: 'fa-truck', cls: 'green', label: 'Pedidos Enviados', value: stats.pedidosEnviados },
        { icon: 'fa-check-circle', cls: 'green', label: 'Pedidos Entregados', value: stats.pedidosEntregados }
    ];

    document.getElementById('dashboardStats').innerHTML = cards.map(c => `
        <div class="admin-stat-card">
            <div class="stat-icon ${c.cls}"><i class="fas ${c.icon}"></i></div>
            <div class="stat-value">${c.value}</div>
            <div class="stat-label">${c.label}</div>
        </div>
    `).join('');
}

// Pedidos
function renderPedidos(filter = '') {
    const orders = getOrders().sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    const filtered = filter
        ? orders.filter(o =>
            String(o.id).includes(filter) ||
            o.cliente.toLowerCase().includes(filter.toLowerCase()) ||
            o.estado.toLowerCase().includes(filter.toLowerCase())
        )
        : orders;

    document.getElementById('pedidosBody').innerHTML = filtered.length === 0
        ? '<tr><td colspan="8" style="text-align:center;padding:2rem;color:#8b9bb5;">No hay pedidos</td></tr>'
        : filtered.map(o => `
            <tr>
                <td><strong>#${String(o.id).padStart(4, '0')}</strong></td>
                <td>${o.cliente}</td>
                <td>${new Date(o.fecha).toLocaleDateString('es-PE')}</td>
                <td>${o.productos.map(p => p.name).join(', ')}</td>
                <td>${o.cantidad}</td>
                <td>$${o.total.toFixed(2)}</td>
                <td><span class="status-badge ${o.estado}">${o.estado}</span></td>
                <td>
                    <div class="admin-btn-group">
                        <button class="admin-btn admin-btn-sm admin-btn-primary" onclick="window.adminViewOrder(${o.id})">Ver</button>
                        <button class="admin-btn admin-btn-sm admin-btn-success" onclick="window.adminChangeStatus(${o.id})">Estado</button>
                        <button class="admin-btn admin-btn-sm admin-btn-danger" onclick="window.adminDeleteOrder(${o.id})">Eliminar</button>
                    </div>
                </td>
            </tr>
        `).join('');
}

window.adminViewOrder = (id) => {
    const o = getOrders().find(x => x.id === id);
    if (!o) return;
    openModal(`
        <h3>Pedido #${String(o.id).padStart(4, '0')}</h3>
        <p><strong>Cliente:</strong> ${o.cliente} (${o.clienteEmail})</p>
        <p><strong>Fecha:</strong> ${new Date(o.fecha).toLocaleString('es-PE')}</p>
        <p><strong>Estado:</strong> <span class="status-badge ${o.estado}">${o.estado}</span></p>
        <p><strong>Método de pago:</strong> ${o.metodoPago}</p>
        <p><strong>Total:</strong> $${o.total.toFixed(2)}</p>
        <hr style="border-color:rgba(255,255,255,0.08);margin:1rem 0;">
        <strong>Productos:</strong>
        <ul style="margin-top:0.5rem;padding-left:1.25rem;">
            ${o.productos.map(p => `<li>${p.name} — $${p.price.toFixed(2)} x ${p.quantity} = $${(p.price * p.quantity).toFixed(2)}</li>`).join('')}
        </ul>
        <div class="admin-modal-actions"><button class="admin-btn admin-btn-primary" onclick="document.getElementById('adminModal').classList.remove('active')">Cerrar</button></div>
    `);
};

window.adminChangeStatus = (id) => {
    const o = getOrders().find(x => x.id === id);
    if (!o) return;
    openModal(`
        <h3>Cambiar Estado — Pedido #${String(id).padStart(4, '0')}</h3>
        <div class="admin-form-group">
            <label>Nuevo estado</label>
            <select id="newOrderStatus">
                ${ORDER_STATES.map(s => `<option value="${s}" ${s === o.estado ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
        </div>
        <div class="admin-modal-actions">
            <button class="admin-btn" onclick="document.getElementById('adminModal').classList.remove('active')">Cancelar</button>
            <button class="admin-btn admin-btn-success" id="confirmStatusChange">Guardar</button>
        </div>
    `);
    document.getElementById('confirmStatusChange').onclick = () => {
        o.estado = document.getElementById('newOrderStatus').value;
        saveOrder(o);
        closeModal();
        renderPedidos();
        renderDashboard();
    };
};

window.adminDeleteOrder = (id) => {
    if (confirm('¿Eliminar este pedido?')) {
        deleteOrder(id);
        renderPedidos();
        renderDashboard();
    }
};

document.getElementById('searchPedidos')?.addEventListener('input', (e) => renderPedidos(e.target.value));

// Clientes
function renderClientes(filter = '') {
    const users = getUsers().filter(u => u.role === 'usuario');
    const filtered = filter
        ? users.filter(u =>
            u.nombre?.toLowerCase().includes(filter.toLowerCase()) ||
            u.email?.includes(filter.toLowerCase()) ||
            u.dni?.includes(filter)
        )
        : users;

    document.getElementById('clientesBody').innerHTML = filtered.length === 0
        ? '<tr><td colspan="7" style="text-align:center;padding:2rem;color:#8b9bb5;">No hay clientes</td></tr>'
        : filtered.map(u => {
            const stats = getClientStats(u.id);
            return `<tr>
                <td>${u.nombre}</td>
                <td>${u.email}</td>
                <td>${u.celular || '—'}</td>
                <td>${u.dni || '—'}</td>
                <td>${u.direccion || '—'}</td>
                <td>${stats.compras}</td>
                <td>$${stats.totalGastado.toFixed(2)}</td>
            </tr>`;
        }).join('');
}

document.getElementById('searchClientes')?.addEventListener('input', (e) => renderClientes(e.target.value));

// Productos 
function renderProductos() {
    const products = getProducts();
    document.getElementById('productosBody').innerHTML = products.map(p => `
        <tr>
            <td><img src="${p.img}" alt="${p.name}" class="product-thumb"></td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>$${p.price.toFixed(2)}</td>
            <td>${p.stock ?? '—'}</td>
            <td>
                <div class="admin-btn-group">
                    <button class="admin-btn admin-btn-sm admin-btn-primary" onclick="window.adminEditProduct(${p.id})">Editar</button>
                    <button class="admin-btn admin-btn-sm admin-btn-danger" onclick="window.adminDeleteProduct(${p.id})">Eliminar</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function productFormHTML(product = null) {
    const isEdit = !!product;
    return `
        <h3>${isEdit ? 'Editar' : 'Agregar'} Producto</h3>
        <form id="productForm">
            <div class="admin-form-group">
                <label>Nombre</label>
                <input type="text" id="prodName" value="${product?.name || ''}" required>
            </div>
            <div class="admin-form-row">
                <div class="admin-form-group">
                    <label>Categoría</label>
                    <input type="text" id="prodCategory" value="${product?.category || ''}" required>
                </div>
                <div class="admin-form-group">
                    <label>Precio ($)</label>
                    <input type="number" id="prodPrice" step="0.01" min="0" value="${product?.price || ''}" required>
                </div>
            </div>
            <div class="admin-form-row">
                <div class="admin-form-group">
                    <label>Stock</label>
                    <input type="number" id="prodStock" min="0" value="${product?.stock ?? 0}" required>
                </div>
                <div class="admin-form-group">
                    <label>URL de imagen</label>
                    <input type="url" id="prodImg" value="${product?.img || ''}" required>
                </div>
            </div>
            <div class="admin-modal-actions">
                <button type="button" class="admin-btn" onclick="document.getElementById('adminModal').classList.remove('active')">Cancelar</button>
                <button type="submit" class="admin-btn admin-btn-primary">${isEdit ? 'Guardar' : 'Agregar'}</button>
            </div>
        </form>
    `;
}

document.getElementById('btnAddProduct')?.addEventListener('click', () => {
    openModal(productFormHTML());
    document.getElementById('productForm').onsubmit = (e) => {
        e.preventDefault();
        saveProduct({
            id: getNextProductId(),
            name: document.getElementById('prodName').value,
            category: document.getElementById('prodCategory').value,
            price: parseFloat(document.getElementById('prodPrice').value),
            stock: parseInt(document.getElementById('prodStock').value),
            img: document.getElementById('prodImg').value
        });
        closeModal();
        renderProductos();
        renderDashboard();
    };
});

window.adminEditProduct = (id) => {
    const p = getProducts().find(x => x.id === id);
    if (!p) return;
    openModal(productFormHTML(p));
    document.getElementById('productForm').onsubmit = (e) => {
        e.preventDefault();
        saveProduct({
            ...p,
            name: document.getElementById('prodName').value,
            category: document.getElementById('prodCategory').value,
            price: parseFloat(document.getElementById('prodPrice').value),
            stock: parseInt(document.getElementById('prodStock').value),
            img: document.getElementById('prodImg').value
        });
        closeModal();
        renderProductos();
    };
};

window.adminDeleteProduct = (id) => {
    if (confirm('¿Eliminar este producto?')) {
        deleteProduct(id);
        renderProductos();
        renderDashboard();
    }
};

// Usuarios
function renderUsuarios(filter = '') {
    const users = getUsers();
    const filtered = filter
        ? users.filter(u =>
            u.nombre?.toLowerCase().includes(filter.toLowerCase()) ||
            u.email?.includes(filter.toLowerCase()) ||
            u.dni?.includes(filter)
        )
        : users;

    document.getElementById('usuariosBody').innerHTML = filtered.map(u => `
        <tr>
            <td>${u.id}</td>
            <td>${u.nombre}</td>
            <td>${u.email}</td>
            <td>${u.dni || '—'}</td>
            <td><span class="admin-role-badge ${u.role}">${u.role}</span></td>
            <td>${u.fechaRegistro ? new Date(u.fechaRegistro).toLocaleDateString('es-PE') : '—'}</td>
            <td>
                <div class="admin-btn-group">
                    <button class="admin-btn admin-btn-sm admin-btn-primary" onclick="window.adminChangeRole(${u.id})">Rol</button>
                    ${u.role !== 'administrador' ? `<button class="admin-btn admin-btn-sm admin-btn-danger" onclick="window.adminDeleteUser(${u.id})">Eliminar</button>` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

window.adminChangeRole = (id) => {
    const u = getUsers().find(x => x.id === id);
    if (!u || u.email === 'admin@shop.com') {
        alert('No se puede cambiar el rol del administrador principal.');
        return;
    }
    openModal(`
        <h3>Cambiar Rol — ${u.nombre}</h3>
        <div class="admin-form-group">
            <label>Rol</label>
            <select id="newUserRole">
                <option value="usuario" ${u.role === 'usuario' ? 'selected' : ''}>Usuario</option>
                <option value="administrador" ${u.role === 'administrador' ? 'selected' : ''}>Administrador</option>
            </select>
        </div>
        <div class="admin-modal-actions">
            <button class="admin-btn" onclick="document.getElementById('adminModal').classList.remove('active')">Cancelar</button>
            <button class="admin-btn admin-btn-success" id="confirmRoleChange">Guardar</button>
        </div>
    `);
    document.getElementById('confirmRoleChange').onclick = () => {
        u.role = document.getElementById('newUserRole').value;
        saveUser(u);
        closeModal();
        renderUsuarios();
        renderClientes();
        renderDashboard();
    };
};

window.adminDeleteUser = (id) => {
    const u = getUsers().find(x => x.id === id);
    if (u?.email === 'admin@shop.com') {
        alert('No se puede eliminar al administrador principal.');
        return;
    }
    if (confirm(`¿Eliminar usuario ${u?.nombre}?`)) {
        deleteUser(id);
        renderUsuarios();
        renderClientes();
        renderDashboard();
    }
};

document.getElementById('searchUsuarios')?.addEventListener('input', (e) => renderUsuarios(e.target.value));

// Reportes
let chartsRendered = false;
const chartInstances = {};

function getValidOrders() {
    return getOrders().filter(o => o.estado !== 'Cancelado');
}

function renderCharts() {
    if (chartsRendered) return;
    chartsRendered = true;

    const orders = getValidOrders();
    const chartDefaults = {
        responsive: true,
        plugins: { legend: { labels: { color: '#8b9bb5' } } },
        scales: {
            x: { ticks: { color: '#8b9bb5' }, grid: { color: 'rgba(255,255,255,0.05)' } },
            y: { ticks: { color: '#8b9bb5' }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
    };

    // Ventas por día (últimos 7 días)
    const dailyLabels = [], dailyData = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        dailyLabels.push(d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric' }));
        dailyData.push(orders.filter(o => o.fecha.slice(0, 10) === key).reduce((s, o) => s + o.total, 0));
    }
    chartInstances.daily = new Chart(document.getElementById('chartDaily'), {
        type: 'bar', data: { labels: dailyLabels, datasets: [{ label: 'Ventas ($)', data: dailyData, backgroundColor: 'rgba(93,138,255,0.6)' }] },
        options: chartDefaults
    });

    // Ventas por semana (últimas 4 semanas)
    const weeklyLabels = [], weeklyData = [];
    for (let i = 3; i >= 0; i--) {
        const start = new Date(); start.setDate(start.getDate() - (i + 1) * 7);
        const end = new Date(); end.setDate(end.getDate() - i * 7);
        weeklyLabels.push(`Sem ${4 - i}`);
        weeklyData.push(orders.filter(o => {
            const f = new Date(o.fecha);
            return f >= start && f < end;
        }).reduce((s, o) => s + o.total, 0));
    }
    chartInstances.weekly = new Chart(document.getElementById('chartWeekly'), {
        type: 'line', data: { labels: weeklyLabels, datasets: [{ label: 'Ventas ($)', data: weeklyData, borderColor: '#39ff14', backgroundColor: 'rgba(57,255,20,0.1)', fill: true }] },
        options: chartDefaults
    });

    // Ventas por mes (ultimos meses)
    const monthlyLabels = [], monthlyData = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        const key = d.toISOString().slice(0, 7);
        monthlyLabels.push(d.toLocaleDateString('es-PE', { month: 'short', year: '2-digit' }));
        monthlyData.push(orders.filter(o => o.fecha.slice(0, 7) === key).reduce((s, o) => s + o.total, 0));
    }
    chartInstances.monthly = new Chart(document.getElementById('chartMonthly'), {
        type: 'bar', data: { labels: monthlyLabels, datasets: [{ label: 'Ventas ($)', data: monthlyData, backgroundColor: 'rgba(255,152,0,0.6)' }] },
        options: chartDefaults
    });

    // Ventas por año
    const yearMap = {};
    orders.forEach(o => {
        const y = o.fecha.slice(0, 4);
        yearMap[y] = (yearMap[y] || 0) + o.total;
    });
    chartInstances.yearly = new Chart(document.getElementById('chartYearly'), {
        type: 'bar', data: { labels: Object.keys(yearMap), datasets: [{ label: 'Ventas ($)', data: Object.values(yearMap), backgroundColor: 'rgba(156,39,176,0.6)' }] },
        options: chartDefaults
    });

    // Productos más vendidos
    const productSales = {};
    orders.forEach(o => o.productos.forEach(p => {
        productSales[p.name] = (productSales[p.name] || 0) + p.quantity;
    }));
    const topProducts = Object.entries(productSales).sort((a, b) => b[1] - a[1]).slice(0, 5);
    chartInstances.topProducts = new Chart(document.getElementById('chartTopProducts'), {
        type: 'doughnut',
        data: { labels: topProducts.map(p => p[0]), datasets: [{ data: topProducts.map(p => p[1]), backgroundColor: ['#5d8aff','#39ff14','#ff9800','#ff5e7c','#ce93d8'] }] },
        options: { responsive: true, plugins: { legend: { labels: { color: '#8b9bb5' } } } }
    });

    // Clientes con más compras
    const clientOrders = {};
    orders.forEach(o => {
        clientOrders[o.cliente] = (clientOrders[o.cliente] || 0) + 1;
    });
    const topClients = Object.entries(clientOrders).sort((a, b) => b[1] - a[1]).slice(0, 5);
    chartInstances.topClients = new Chart(document.getElementById('chartTopClients'), {
        type: 'bar',
        data: { labels: topClients.map(c => c[0]), datasets: [{ label: 'Compras', data: topClients.map(c => c[1]), backgroundColor: 'rgba(93,138,255,0.6)' }] },
        options: { ...chartDefaults, indexAxis: 'y' }
    });

    // Ingresos acumulados
    let cumulative = 0;
    const incomeLabels = [], incomeData = [];
    orders.sort((a, b) => new Date(a.fecha) - new Date(b.fecha)).forEach(o => {
        cumulative += o.total;
        incomeLabels.push(new Date(o.fecha).toLocaleDateString('es-PE'));
        incomeData.push(cumulative);
    });
    chartInstances.income = new Chart(document.getElementById('chartIncome'), {
        type: 'line',
        data: { labels: incomeLabels.length ? incomeLabels : ['Sin datos'], datasets: [{ label: 'Ingresos acumulados ($)', data: incomeData.length ? incomeData : [0], borderColor: '#5d8aff', backgroundColor: 'rgba(93,138,255,0.1)', fill: true }] },
        options: chartDefaults
    });
}

// Inicializar
renderDashboard();
renderPedidos();
renderClientes();
renderProductos();
renderUsuarios();
