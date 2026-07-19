import {
    getUsers, saveUser, getUserByEmail, getNextUserId,
    saveSession, getSession, clearSession, isLoggedIn
} from './storage.js';

export { saveSession, getSession, clearSession, isLoggedIn };

/*Registra un nuevo usuario (siempre como rol usuario)*/
export function registerUser(userData) {
    const {
        nombres, apellidos, dni, edad, celular,
        email, password, confirmPassword,
        departamento, provincia, distrito, direccion, referencia
    } = userData;

    // Validaciones
    if (!nombres?.trim() || !apellidos?.trim()) {
        return { success: false, message: 'Nombres y apellidos son obligatorios.' };
    }
    if (!dni?.trim() || dni.trim().length !== 8 || !/^\d+$/.test(dni.trim())) {
        return { success: false, message: 'El DNI debe tener 8 dígitos numéricos.' };
    }
    if (!edad || edad < 18 || edad > 120) {
        return { success: false, message: 'La edad debe ser entre 18 y 120 años.' };
    }
    if (!celular?.trim() || celular.trim().length < 9) {
        return { success: false, message: 'Ingresa un número de celular válido.' };
    }
    if (!email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return { success: false, message: 'Ingresa un correo electrónico válido.' };
    }
    if (!password || password.length < 6) {
        return { success: false, message: 'La contraseña debe tener mínimo 6 caracteres.' };
    }
    if (password !== confirmPassword) {
        return { success: false, message: 'Las contraseñas no coinciden.' };
    }
    if (!departamento || !provincia || !distrito) {
        return { success: false, message: 'Selecciona departamento, provincia y distrito.' };
    }
    if (!direccion?.trim()) {
        return { success: false, message: 'La dirección es obligatoria.' };
    }

    // No permitir registro como administrador
    if (email.trim().toLowerCase() === 'admin@shop.com') {
        return { success: false, message: 'Este correo no está disponible para registro.' };
    }

    if (getUserByEmail(email.trim())) {
        return { success: false, message: 'Este correo ya está registrado.' };
    }

    const dniExists = getUsers().some(u => u.dni === dni.trim());
    if (dniExists) {
        return { success: false, message: 'Este DNI ya está registrado.' };
    }

    const newUser = {
        id: getNextUserId(),
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        nombre: `${nombres.trim()} ${apellidos.trim()}`,
        dni: dni.trim(),
        edad: parseInt(edad),
        celular: celular.trim(),
        email: email.trim().toLowerCase(),
        correo: email.trim().toLowerCase(),
        password: password,
        role: 'usuario',
        departamento,
        provincia,
        distrito,
        direccion: direccion.trim(),
        referencia: referencia?.trim() || '',
        fechaRegistro: new Date().toISOString()
    };

    saveUser(newUser);

    return { success: true, user: newUser };
}

/*Inicia sesión con correo y contraseña*/
export function loginUser(email, password) {
    if (!email?.trim() || !password?.trim()) {
        return { success: false, message: 'Ingresa correo y contraseña.' };
    }

    const user = getUserByEmail(email.trim());
    if (!user || user.password !== password.trim()) {
        return { success: false, message: 'Credenciales inválidas.' };
    }

    // No devolver contraseña en la sesión
    const sessionUser = { ...user };
    delete sessionUser.password;

    saveSession(sessionUser);

    return { success: true, user: sessionUser };
}

/* Actualiza datos del perfil del usuario */
export function updateProfile(userId, updates) {
    const users = getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return { success: false, message: 'Usuario no encontrado.' };

    if (updates.nombres) user.nombres = updates.nombres.trim();
    if (updates.apellidos) user.apellidos = updates.apellidos.trim();
    user.nombre = `${user.nombres} ${user.apellidos}`;

    if (updates.celular) user.celular = updates.celular.trim();

    if (updates.email) {
        const email = updates.email.trim().toLowerCase();
        const exists = users.find(u => u.email === email && u.id !== userId);
        if (exists) return { success: false, message: 'Este correo ya está en uso.' };
        user.email = email;
        user.correo = email;
    }

    if (updates.direccion !== undefined) user.direccion = updates.direccion.trim();
    if (updates.referencia !== undefined) user.referencia = updates.referencia.trim();

    if (updates.password) {
        if (updates.password.length < 6) {
            return { success: false, message: 'La contraseña debe tener mínimo 6 caracteres.' };
        }
        if (updates.password !== updates.confirmPassword) {
            return { success: false, message: 'Las contraseñas no coinciden.' };
        }
        user.password = updates.password;
    }

    saveUser(user);

    const sessionUser = { ...user };
    delete sessionUser.password;
    saveSession(sessionUser);

    return { success: true, user: sessionUser };
}
