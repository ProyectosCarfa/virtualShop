export const PERU_LOCATIONS = {
    'Amazonas': {
        'Chachapoyas': ['Chachapoyas', 'San Juan de la Libertad', 'Balsas'],
        'Bagua': ['Bagua', 'La Peca', 'Aramango']
    },
    'Áncash': {
        'Huaraz': ['Huaraz', 'Independencia', 'Jangas'],
        'Santa': ['Chimbote', 'Nuevo Chimbote', 'Coishco']
    },
    'Apurímac': {
        'Abancay': ['Abancay', 'Curahuasi', 'Tamburco'],
        'Andahuaylas': ['Andahuaylas', 'San Jerónimo', 'Talavera']
    },
    'Arequipa': {
        'Arequipa': ['Arequipa', 'Cerro Colorado', 'Cayma', 'Yanahuara', 'Sachaca'],
        'Camaná': ['Camaná', 'José María Quimper', 'Samuel Pastor']
    },
    'Ayacucho': {
        'Huamanga': ['Ayacucho', 'Carmen Alto', 'San Juan Bautista'],
        'Huanta': ['Huanta', 'Iguain', 'Luricocha']
    },
    'Cajamarca': {
        'Cajamarca': ['Cajamarca', 'Baños del Inca', 'Los Baños del Inca'],
        'Jaén': ['Jaén', 'Bellavista', 'San Felipe']
    },
    'Callao': {
        'Callao': ['Callao', 'Bellavista', 'La Perla', 'La Punta', 'Ventanilla']
    },
    'Cusco': {
        'Cusco': ['Cusco', 'San Sebastián', 'Santiago', 'Wanchaq'],
        'Urubamba': ['Urubamba', 'Ollantaytambo', 'Machupicchu']
    },
    'Huancavelica': {
        'Huancavelica': ['Huancavelica', 'Ascensión', 'Huayllahuara']
    },
    'Huánuco': {
        'Huánuco': ['Huánuco', 'Amarilis', 'Pillco Marca'],
        'Leoncio Prado': ['Tingo María', 'Rupa-Rupa', 'Castillo Grande']
    },
    'Ica': {
        'Ica': ['Ica', 'La Tinguiña', 'Los Aquijes'],
        'Chincha': ['Chincha Alta', 'Chincha Baja', 'Grocio Prado']
    },
    'Junín': {
        'Huancayo': ['Huancayo', 'El Tambo', 'Chilca'],
        'Chanchamayo': ['La Merced', 'San Ramón', 'Perené']
    },
    'La Libertad': {
        'Trujillo': ['Trujillo', 'La Esperanza', 'El Porvenir', 'Florencia de Mora'],
        'Ascope': ['Chocope', 'Casa Grande', 'Chicama']
    },
    'Lambayeque': {
        'Chiclayo': ['Chiclayo', 'La Victoria', 'Pimentel', 'Monsefú'],
        'Ferreñafe': ['Ferreñafe', 'Pítipo', 'Pueblo Nuevo']
    },
    'Lima': {
        'Lima': ['Lima', 'Breña', 'Rímac', 'San Isidro', 'Miraflores', 'Surco', 'San Borja'],
        'Callao': ['Callao', 'Bellavista', 'La Perla'],
        'Huaral': ['Huaral', 'Chancay', 'Aucallama']
    },
    'Loreto': {
        'Maynas': ['Iquitos', 'Belén', 'San Juan Bautista', 'Punchana'],
        'Alto Amazonas': ['Yurimaguas', 'Balsapuerto', 'Jeberos']
    },
    'Madre de Dios': {
        'Tambopata': ['Tambopata', 'Inambari', 'Las Piedras']
    },
    'Moquegua': {
        'Mariscal Nieto': ['Moquegua', 'Samegua', 'San Cristóbal']
    },
    'Pasco': {
        'Pasco': ['Chaupimarca', 'Huachon', 'Huayllay']
    },
    'Piura': {
        'Piura': ['Piura', 'Castilla', 'Veintiséis de Octubre'],
        'Sullana': ['Sullana', 'Bellavista', 'Querecotillo']
    },
    'Puno': {
        'Puno': ['Puno', 'Acora', 'Amantani'],
        'San Román': ['Juliaca', 'Caracoto', 'San Miguel']
    },
    'San Martín': {
        'Moyobamba': ['Moyobamba', 'Calzada', 'Soritor'],
        'San Martín': ['Tarapoto', 'Morales', 'Banda de Shilcayo']
    },
    'Tacna': {
        'Tacna': ['Tacna', 'Alto de la Alianza', 'Ciudad Nueva']
    },
    'Tumbes': {
        'Tumbes': ['Tumbes', 'Corrales', 'La Cruz']
    },
    'Ucayali': {
        'Coronel Portillo': ['Pucallpa', 'Callería', 'Yarinacocha', 'Manantay']
    }
};

/*Obtiene lista de departamentos */
export function getDepartamentos() {
    return Object.keys(PERU_LOCATIONS);
}

/*Obtiene provincias de un departamento */
export function getProvincias(departamento) {
    if (!departamento || !PERU_LOCATIONS[departamento]) return [];
    return Object.keys(PERU_LOCATIONS[departamento]);
}

/*Obtiene distritos de una provincia */
export function getDistritos(departamento, provincia) {
    if (!departamento || !provincia) return [];
    const dept = PERU_LOCATIONS[departamento];
    if (!dept || !dept[provincia]) return [];
    return dept[provincia];
}
