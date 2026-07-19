import { getSession, updateProfile } from './auth-service.js';
import { requireAuth } from './session-ui.js';
import { initStorage } from './storage.js';

initStorage();

if (!requireAuth('../../index.html')) throw new Error('No autenticado');

const session = getSession();
const alertEl = document.getElementById('profileAlert');

function showAlert(message, type = 'success') {
    alertEl.innerHTML = `<div class="profile-alert ${type}">${message}</div>`;
    setTimeout(() => { alertEl.innerHTML = ''; }, 4000);
}

function renderProfileInfo(user) {
    const grid = document.getElementById('profileInfoGrid');
    const fields = [
        { label: 'Nombres', value: user.nombres },
        { label: 'Apellidos', value: user.apellidos },
        { label: 'DNI', value: user.dni },
        { label: 'Edad', value: user.edad },
        { label: 'Celular', value: user.celular },
        { label: 'Correo', value: user.email || user.correo },
        { label: 'Departamento', value: user.departamento },
        { label: 'Provincia', value: user.provincia },
        { label: 'Distrito', value: user.distrito },
        { label: 'Dirección', value: user.direccion },
        { label: 'Referencia', value: user.referencia || '—' },
        { label: 'Rol', value: user.role },
        { label: 'Fecha de registro', value: user.fechaRegistro ? new Date(user.fechaRegistro).toLocaleDateString('es-PE') : '—' }
    ];

    grid.innerHTML = fields.map(f => `
        <div class="profile-info-item">
            <label>${f.label}</label>
            <span>${f.value || '—'}</span>
        </div>
    `).join('');
}

function fillEditForm(user) {
    document.getElementById('editNombres').value = user.nombres || '';
    document.getElementById('editApellidos').value = user.apellidos || '';
    document.getElementById('editCelular').value = user.celular || '';
    document.getElementById('editEmail').value = user.email || user.correo || '';
    document.getElementById('editDireccion').value = user.direccion || '';
    document.getElementById('editReferencia').value = user.referencia || '';
}

renderProfileInfo(session);
fillEditForm(session);

document.getElementById('profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const result = updateProfile(session.id, {
        nombres: document.getElementById('editNombres').value,
        apellidos: document.getElementById('editApellidos').value,
        celular: document.getElementById('editCelular').value,
        email: document.getElementById('editEmail').value,
        direccion: document.getElementById('editDireccion').value,
        referencia: document.getElementById('editReferencia').value
    });

    if (result.success) {
        showAlert('Perfil actualizado correctamente.');
        renderProfileInfo(result.user);
        fillEditForm(result.user);
    } else {
        showAlert(result.message, 'error');
    }
});

document.getElementById('passwordForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const password = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmNewPassword').value;

    if (!password) {
        showAlert('Ingresa una nueva contraseña.', 'error');
        return;
    }

    const result = updateProfile(session.id, { password, confirmPassword });

    if (result.success) {
        showAlert('Contraseña actualizada correctamente.');
        document.getElementById('passwordForm').reset();
    } else {
        showAlert(result.message, 'error');
    }
});
