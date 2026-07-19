import { getSession, clearSession, isLoggedIn } from './auth-service.js';

/* Renderiza el menú de usuario en el header */
export function initSessionUI() {
    const container = document.getElementById('authUserContainer');
    if (!container) return;

    const session = getSession();

    if (!session) {
        container.innerHTML = `
            <button class="open-modal-btn" onclick="openModal()">
                <i class="fas fa-user-circle" style="margin-right: 10px;"></i>Iniciar Sesión
            </button>
        `;
        return;
    }

    const isAdmin = session.role === 'administrador';
    const displayName = isAdmin ? '👤 Administrador' : `👤 ${session.nombre || session.nombres || 'Usuario'}`;

    if (isAdmin) {
        container.innerHTML = `
            <div class="user-menu-wrapper">
                <button class="user-menu-btn" id="userMenuBtn">
                    ${displayName}
                    <i class="fas fa-chevron-down user-menu-arrow"></i>
                </button>
                <div class="user-dropdown hidden" id="userDropdown">
                    <a href="frontend/roles/Administrador.html" class="user-dropdown-item">
                        <i class="fas fa-tachometer-alt"></i> Panel Administrativo
                    </a>
                    <button class="user-dropdown-item logout-btn" id="logoutBtn">
                        <i class="fas fa-sign-out-alt"></i> Cerrar sesión
                    </button>
                </div>
            </div>
        `;
    } else {
        container.innerHTML = `
            <div class="user-menu-wrapper">
                <button class="user-menu-btn" id="userMenuBtn">
                    ${displayName}
                    <i class="fas fa-chevron-down user-menu-arrow"></i>
                </button>
                <div class="user-dropdown hidden" id="userDropdown">
                    <a href="frontend/pages/perfil.html" class="user-dropdown-item">
                        <i class="fas fa-user"></i> Mi Perfil
                    </a>
                    <a href="frontend/pages/mis-compras.html" class="user-dropdown-item">
                        <i class="fas fa-shopping-bag"></i> Mis Compras
                    </a>
                    <button class="user-dropdown-item logout-btn" id="logoutBtn">
                        <i class="fas fa-sign-out-alt"></i> Cerrar sesión
                    </button>
                </div>
            </div>
        `;
    }

    const menuBtn = document.getElementById('userMenuBtn');
    const dropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');

    menuBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('hidden');
        menuBtn.classList.toggle('open');
    });

    document.addEventListener('click', () => {
        dropdown?.classList.add('hidden');
        menuBtn?.classList.remove('open');
    });

    logoutBtn?.addEventListener('click', () => {
        clearSession();
        window.location.href = window.location.pathname.includes('/pages/') ||
            window.location.pathname.includes('/roles/')
            ? '../../index.html'
            : 'index.html';
    });
}

/*Protege páginas que requieren sesión */
export function requireAuth(redirectTo = '../../index.html') {
    if (!isLoggedIn()) {
        window.location.href = redirectTo;
        return false;
    }
    return true;
}

/*Protege páginas solo para administrador */
export function requireAdmin(redirectTo = '../../index.html') {
    const session = getSession();
    if (!session || session.role !== 'administrador') {
        window.location.href = redirectTo;
        return false;
    }
    return true;
}
