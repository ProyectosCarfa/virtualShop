import { registerUser, loginUser } from './auth-service.js';
import { initStorage } from './storage.js';
import { getDepartamentos, getProvincias, getDistritos } from './peru-locations.js';
import { initSessionUI } from './session-ui.js';

// Inicializar base de datos
initStorage();
const modal = document.getElementById('authModal');
function openModal() {
    const authModal = document.getElementById('authModal');
    if (!authModal) {
        console.error('No existe el modal authModal');
        return;
    }
    authModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}
function closeModal() {
    const authModal = document.getElementById('authModal');
    if (!authModal) {
        console.error('No existe el modal authModal');
        return;
    }
    authModal.classList.remove('active');
    document.body.style.overflow = '';
}
// Exponer funciones globales para onclick del HTML
window.openModal = openModal;
window.closeModal = closeModal;
// Cerrar al hacer click fuera
modal?.addEventListener('click', function (e) {
    if (e.target === modal) {
        closeModal();
    }
});
// Cerrar con ESC
document.addEventListener('keydown', function (e) {
    if (
        e.key === 'Escape' &&
        modal?.classList.contains('active')
    ) {
        closeModal();
    }

});

const tabs = document.querySelectorAll('.auth-tab');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginError = document.getElementById('loginError');
const registerError = document.getElementById('registerError');
const switchToRegister = document.getElementById('switchToRegister');
const switchToLogin = document.getElementById('switchToLogin');
const modalContainer = document.querySelector('.modal-container');

function setActiveTab(tabId) {
    tabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.tab === tabId);
    });
    if (tabId === 'login') {
        loginForm?.classList.add('active');
        registerForm?.classList.remove('active');
        modalContainer?.classList.remove('register-mode');
        loginError?.classList.remove('visible');
        registerError?.classList.remove('visible');
    } else {
        registerForm?.classList.add('active');
        loginForm?.classList.remove('active');
        modalContainer?.classList.add('register-mode');
        loginError?.classList.remove('visible');
        registerError?.classList.remove('visible');
    }
}
tabs.forEach(tab => {
    tab.addEventListener('click', function () {
        setActiveTab(this.dataset.tab);
    });
});
switchToRegister?.addEventListener('click', (e) => {
    e.preventDefault();
    setActiveTab('register');
});
switchToLogin?.addEventListener('click', (e) => {
    e.preventDefault();
    setActiveTab('login');
});

const regDepartamento = document.getElementById('regDepartamento');
const regProvincia = document.getElementById('regProvincia');
const regDistrito = document.getElementById('regDistrito');
function populateDepartamentos() {
    if (!regDepartamento) return;
    regDepartamento.innerHTML = '<option value="">Seleccionar departamento</option>';
    getDepartamentos().forEach(d => {
        regDepartamento.innerHTML += `<option value="${d}">${d}</option>`;
    });
}
function populateProvincias(dept) {
    if (!regProvincia) return;
    regProvincia.innerHTML = '<option value="">Seleccionar provincia</option>';
    regProvincia.disabled = !dept;
    if (dept) {
        getProvincias(dept).forEach(p => {
            regProvincia.innerHTML += `<option value="${p}">${p}</option>`;
        });
    }
    regDistrito.innerHTML = '<option value="">Seleccionar distrito</option>';
    regDistrito.disabled = true;
}
function populateDistritos(dept, prov) {
    if (!regDistrito) return;
    regDistrito.innerHTML = '<option value="">Seleccionar distrito</option>';
    regDistrito.disabled = !prov;
    if (dept && prov) {
        getDistritos(dept, prov).forEach(d => {
            regDistrito.innerHTML += `<option value="${d}">${d}</option>`;
        });
    }
}
regDepartamento?.addEventListener('change', () => populateProvincias(regDepartamento.value));
regProvincia?.addEventListener('change', () => populateDistritos(regDepartamento.value, regProvincia.value));
populateDepartamentos();
function redirectByRole(user) {
    closeModal();
    initSessionUI();
    window.dispatchEvent(new CustomEvent('vs:session-changed'));

    if (user.role === 'administrador') {
        window.location.href = 'frontend/roles/Administrador.html';
    }
}
loginForm?.addEventListener('submit', function (e) {
    e.preventDefault();
    loginError.classList.remove('visible');
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const result = loginUser(email, password);
    if (!result.success) {
        loginError.textContent = result.message;
        loginError.classList.add('visible');
        return;
    }
    redirectByRole(result.user);
});
registerForm?.addEventListener('submit', function (e) {
    e.preventDefault();
    registerError.classList.remove('visible');

    const userData = {
        nombres: document.getElementById('regNombres')?.value,
        apellidos: document.getElementById('regApellidos')?.value,
        dni: document.getElementById('regDni')?.value,
        edad: parseInt(document.getElementById('regEdad')?.value),
        celular: document.getElementById('regCelular')?.value,
        email: document.getElementById('regEmail')?.value,
        password: document.getElementById('regPassword')?.value,
        confirmPassword: document.getElementById('regConfirmPassword')?.value,
        departamento: document.getElementById('regDepartamento')?.value,
        provincia: document.getElementById('regProvincia')?.value,
        distrito: document.getElementById('regDistrito')?.value,
        direccion: document.getElementById('regDireccion')?.value,
        referencia: document.getElementById('regReferencia')?.value
    };

    const result = registerUser(userData);

    if (!result.success) {
        registerError.textContent = result.message;
        registerError.classList.add('visible');
        return;
    }

    alert(`¡Registro exitoso! Bienvenido ${result.user.nombre}`);
    registerForm.reset();
    populateDepartamentos();
    setActiveTab('login');
    document.getElementById('loginEmail').value = userData.email;
    document.getElementById('loginPassword').value = '';
});

document.addEventListener('DOMContentLoaded', () => {
    initSessionUI();
});