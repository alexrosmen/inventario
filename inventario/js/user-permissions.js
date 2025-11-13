/**
 * ARCHIVO: user-permissions.js
 * RESPONSABILIDAD: Gestión de usuarios y permisos
 * 
 * Funcionalidades:
 * - Autenticación de usuarios
 * - Control de permisos por rol
 * - Auditoría de acciones
 * - Gestión de sesiones
 */

// Variables globales para el sistema de usuarios
let usuarios = [];
let auditoriaLog = [];
let usuarioActual = null;

// Exponer variables globalmente para debugging
window.debugUsuarios = () => {
    console.log('=== DEBUG USUARIOS ===');
    console.log('Total usuarios:', usuarios.length);
    console.log('Usuarios:', usuarios.map(u => `${u.email} - ${u.password}`));
    console.log('Usuario actual:', usuarioActual);
    console.log('=====================');
};

// Definición de permisos por rol
const PERMISOS_POR_ROL = {
    ADMIN: [
        'CRUD_PRODUCTOS', 'CRUD_ALMACENES', 'REGISTRAR_MOVIMIENTOS',
        'ESCANEAR_QR', 'VER_INVENTARIO_COMPLETO', 'VER_ALERTAS',
        'VER_ANALISIS_ABC', 'VER_PRECIOS', 'EXPORTAR_EXCEL',
        'VER_REPORTES_FINANCIERO', 'GESTIONAR_USUARIOS', 'VER_AUDITORIA',
        'GESTIONAR_LOTES', 'TRANSFERIR_ALMACENES'
    ],
    GERENTE: [
        'CRUD_PRODUCTOS', 'REGISTRAR_MOVIMIENTOS', 'ESCANEAR_QR',
        'VER_INVENTARIO_ASIGNADO', 'VER_ALERTAS', 'VER_ANALISIS_ABC',
        'VER_PRECIOS', 'EXPORTAR_EXCEL', 'VER_REPORTES_LIMITADO',
        'VER_AUDITORIA', 'GESTIONAR_LOTES', 'TRANSFERIR_ALMACENES'
    ],
    OPERADOR: [
        'REGISTRAR_MOVIMIENTOS', 'ESCANEAR_QR', 'VER_INVENTARIO_ASIGNADO',
        'VER_ALERTAS'
    ],
    ANALISTA: [
        'VER_ALERTAS', 'VER_ANALISIS_ABC', 'VER_PRECIOS',
        'EXPORTAR_EXCEL', 'VER_REPORTES_COMPLETO'
    ]
};

// Inicializar usuarios de ejemplo
function inicializarUsuarios() {
    if (usuarios.length === 0) {
        usuarios = [
            {
                id: "user_001",
                nombre: "Alexander Rosales",
                email: "alexander@empresa.com",
                telefono: "3014567890",
                rol: "ADMIN",
                estado: "Activo",
                almacenesAsignados: ["alm_001", "alm_002", "alm_003"],
                fechaCreacion: "2025-01-10",
                fechaUltimoAcceso: new Date().toISOString(),
                intentosFallidosSesion: 0,
                password: "admin123"
            },
            {
                id: "user_002",
                nombre: "María García",
                email: "maria@empresa.com",
                telefono: "3024567890",
                rol: "GERENTE",
                estado: "Activo",
                almacenesAsignados: ["alm_001", "alm_002"],
                fechaCreacion: "2025-02-15",
                fechaUltimoAcceso: new Date().toISOString(),
                intentosFallidosSesion: 0,
                password: "gerente123"
            },
            {
                id: "user_003",
                nombre: "Carlos López",
                email: "carlos@empresa.com",
                telefono: "3034567890",
                rol: "OPERADOR",
                estado: "Activo",
                almacenesAsignados: ["alm_001"],
                fechaCreacion: "2025-03-20",
                fechaUltimoAcceso: new Date().toISOString(),
                intentosFallidosSesion: 0,
                password: "operador123"
            },
            {
                id: "user_004",
                nombre: "Ana Rodríguez",
                email: "ana@empresa.com",
                telefono: "3044567890",
                rol: "ANALISTA",
                estado: "Activo",
                almacenesAsignados: ["alm_001", "alm_002", "alm_003"],
                fechaCreacion: "2025-04-01",
                fechaUltimoAcceso: new Date().toISOString(),
                intentosFallidosSesion: 0,
                password: "analista123"
            }
        ];
    }
}

// Iniciar sesión
function iniciarSesion(email, password) {
    console.log('🔍 Intentando login con:', email);
    
    // Asegurar que los usuarios están inicializados
    if (usuarios.length === 0) {
        console.log('⚙️ Inicializando usuarios...');
        inicializarUsuarios();
    }
    
    console.log('📋 Usuarios disponibles:', usuarios.map(u => u.email));
    
    // Validar que email y password no estén vacíos
    if (!email || !password) {
        console.log('❌ Email o contraseña vacíos');
        throw new Error('❌ Email y contraseña son requeridos');
    }
    
    // Buscar usuario
    const usuario = usuarios.find(u => u.email.toLowerCase().trim() === email.toLowerCase().trim());
    
    if (!usuario) {
        console.log('❌ Usuario no encontrado:', email);
        throw new Error('❌ Credenciales inválidas');
    }
    
    console.log('✓ Usuario encontrado:', usuario.nombre);
    
    if (usuario.estado !== 'Activo') {
        console.log('❌ Usuario inactivo');
        throw new Error('❌ Usuario inactivo. Contacta al administrador');
    }
    
    console.log('🔑 Validando contraseña...');
    console.log('Password ingresada:', password);
    console.log('Password esperada:', usuario.password);
    
    // Comparar contraseñas (trim para evitar espacios)
    if (usuario.password.trim() !== password.trim()) {
        usuario.intentosFallidosSesion++;
        console.log('❌ Contraseña incorrecta. Intentos fallidos:', usuario.intentosFallidosSesion);
        if (usuario.intentosFallidosSesion >= 5) {
            usuario.estado = 'Bloqueado';
            throw new Error('❌ Cuenta bloqueada por múltiples intentos fallidos');
        }
        throw new Error('❌ Credenciales inválidas');
    }
    
    // Login exitoso
    console.log('✅ Login exitoso para:', usuario.nombre);
    usuario.intentosFallidosSesion = 0;
    usuario.fechaUltimoAcceso = new Date().toISOString();
    usuarioActual = usuario;
    
    registrarEnAuditoria({
        usuarioId: usuario.id,
        accion: 'INICIAR_SESION',
        descripcion: `Inicio de sesión exitoso`,
        resultado: 'EXITOSO'
    });
    
    console.log('✓ Usuario autenticado:', usuarioActual);
    
    return usuario;
}

// Cerrar sesión
function cerrarSesion() {
    if (usuarioActual) {
        registrarEnAuditoria({
            usuarioId: usuarioActual.id,
            accion: 'CERRAR_SESION',
            descripcion: 'Cierre de sesión',
            resultado: 'EXITOSO'
        });
    }
    usuarioActual = null;
}

// Obtener usuario actual
function obtenerUsuarioActual() {
    return usuarioActual;
}

// Obtener rol del usuario actual
function obtenerRolUsuarioActual() {
    return usuarioActual ? usuarioActual.rol : null;
}

// Verificar si usuario tiene permiso
function verificarPermiso(permiso) {
    if (!usuarioActual) return false;
    
    const permisos = PERMISOS_POR_ROL[usuarioActual.rol] || [];
    return permisos.includes(permiso);
}

// Verificar múltiples permisos (OR)
function tieneAlgunPermiso(permisos) {
    return permisos.some(p => verificarPermiso(p));
}

// Verificar múltiples permisos (AND)
function tieneTodosLosPermisos(permisos) {
    return permisos.every(p => verificarPermiso(p));
}

// Obtener almacenes asignados al usuario actual
function obtenerAlmacenesAsignados() {
    if (!usuarioActual) return [];
    return usuarioActual.almacenesAsignados || [];
}

// Verificar acceso a almacén
function tieneAccesoAlmacen(almacenId) {
    if (!usuarioActual) return false;
    if (usuarioActual.rol === 'ADMIN') return true;
    return usuarioActual.almacenesAsignados.includes(almacenId);
}

// Obtener todos los usuarios
function obtenerUsuarios() {
    return usuarios;
}

// Obtener usuario por ID
function obtenerUsuarioPorId(id) {
    return usuarios.find(u => u.id === id);
}

// Crear usuario
function crearUsuario(datos) {
    if (!verificarPermiso('GESTIONAR_USUARIOS')) {
        throw new Error('No tienes permiso para crear usuarios');
    }
    
    const existe = usuarios.find(u => u.email.toLowerCase() === datos.email.toLowerCase());
    if (existe) {
        throw new Error('Ya existe un usuario con ese email');
    }
    
    const nuevoUsuario = {
        id: generateId(),
        nombre: datos.nombre,
        email: datos.email,
        telefono: datos.telefono,
        rol: datos.rol,
        estado: 'Activo',
        almacenesAsignados: datos.almacenesAsignados || [],
        fechaCreacion: new Date().toISOString(),
        fechaUltimoAcceso: null,
        intentosFallidosSesion: 0,
        password: datos.password || 'temporal123'
    };
    
    usuarios.push(nuevoUsuario);
    
    registrarEnAuditoria({
        usuarioId: usuarioActual.id,
        accion: 'CREAR_USUARIO',
        descripcion: `Creó usuario ${datos.nombre} con rol ${datos.rol}`,
        resultado: 'EXITOSO'
    });
    
    return nuevoUsuario;
}

// Actualizar usuario
function actualizarUsuario(id, datos) {
    if (!verificarPermiso('GESTIONAR_USUARIOS')) {
        throw new Error('No tienes permiso para actualizar usuarios');
    }
    
    const index = usuarios.findIndex(u => u.id === id);
    if (index === -1) {
        throw new Error('Usuario no encontrado');
    }
    
    usuarios[index] = {
        ...usuarios[index],
        ...datos
    };
    
    registrarEnAuditoria({
        usuarioId: usuarioActual.id,
        accion: 'ACTUALIZAR_USUARIO',
        descripcion: `Actualizó usuario ${usuarios[index].nombre}`,
        resultado: 'EXITOSO'
    });
    
    return true;
}

// Cambiar estado de usuario
function cambiarEstadoUsuario(id, nuevoEstado) {
    if (!verificarPermiso('GESTIONAR_USUARIOS')) {
        throw new Error('No tienes permiso para cambiar estado de usuarios');
    }
    
    const usuario = obtenerUsuarioPorId(id);
    if (!usuario) {
        throw new Error('Usuario no encontrado');
    }
    
    usuario.estado = nuevoEstado;
    
    registrarEnAuditoria({
        usuarioId: usuarioActual.id,
        accion: 'CAMBIAR_ESTADO_USUARIO',
        descripcion: `Cambió estado de ${usuario.nombre} a ${nuevoEstado}`,
        resultado: 'EXITOSO'
    });
    
    return true;
}

// Resetear contraseña
function resetearContrasena(id, nuevaPassword) {
    if (!verificarPermiso('GESTIONAR_USUARIOS')) {
        throw new Error('No tienes permiso para resetear contraseñas');
    }
    
    const usuario = obtenerUsuarioPorId(id);
    if (!usuario) {
        throw new Error('Usuario no encontrado');
    }
    
    usuario.password = nuevaPassword;
    usuario.intentosFallidosSesion = 0;
    
    registrarEnAuditoria({
        usuarioId: usuarioActual.id,
        accion: 'RESETEAR_CONTRASENA',
        descripcion: `Reseteó contraseña de ${usuario.nombre}`,
        resultado: 'EXITOSO'
    });
    
    return true;
}

// Registrar en auditoría
function registrarEnAuditoria(datos) {
    const registro = {
        auditId: generateId(),
        usuarioId: datos.usuarioId,
        nombreUsuario: usuarioActual ? usuarioActual.nombre : 'Sistema',
        accion: datos.accion,
        descripcion: datos.descripcion,
        tablasAfectadas: datos.tablasAfectadas || [],
        resultado: datos.resultado || 'EXITOSO',
        timestamp: new Date().toISOString()
    };
    
    auditoriaLog.push(registro);
    
    // Mantener solo los últimos 1000 registros
    if (auditoriaLog.length > 1000) {
        auditoriaLog = auditoriaLog.slice(-1000);
    }
}

// Obtener historial de auditoría
function obtenerHistorialAuditoria(filtros = {}) {
    let registros = [...auditoriaLog];
    
    if (filtros.usuarioId) {
        registros = registros.filter(r => r.usuarioId === filtros.usuarioId);
    }
    
    if (filtros.accion) {
        registros = registros.filter(r => r.accion === filtros.accion);
    }
    
    if (filtros.desde) {
        registros = registros.filter(r => new Date(r.timestamp) >= new Date(filtros.desde));
    }
    
    if (filtros.hasta) {
        registros = registros.filter(r => new Date(r.timestamp) <= new Date(filtros.hasta));
    }
    
    return registros.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

// Obtener nombre del rol
function obtenerNombreRol(rol) {
    const nombres = {
        'ADMIN': '👑 Administrador',
        'GERENTE': '👔 Gerente',
        'OPERADOR': '🔧 Operador',
        'ANALISTA': '📊 Analista'
    };
    return nombres[rol] || rol;
}
