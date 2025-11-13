/**
 * ARCHIVO: main.js
 * RESPONSABILIDAD: Inicialización y orquestación de la aplicación
 * 
 * Este archivo:
 * - Inicializa la aplicación cuando el DOM está listo
 * - Carga los datos iniciales
 * - Coordina entre storage.js y ui.js
 * - Maneja errores globales
 * 
 * Es el "controlador" principal que vincula todo.
 */

// Función de inicialización principal
function init() {
    try {
        console.log('🚀 Iniciando aplicación Gestión de Inventarios v8...');
        
        // 0. Inicializar usuarios primero (CRÍTICO para el login)
        console.log('👥 Inicializando sistema de usuarios...');
        inicializarUsuarios();
        console.log('✓ Usuarios inicializados:', usuarios.length, 'usuarios registrados');
        
        // 1. Verificar si hay sesión activa
        const usuarioActivo = obtenerUsuarioActual();
        console.log('🔍 Verificando sesión activa:', usuarioActivo ? usuarioActivo.nombre : 'ninguna');
        
        if (!usuarioActivo) {
            console.log('📝 No hay sesión activa. Mostrando pantalla de login...');
            mostrarPantallaLogin();
            return;
        }
        
        // 2. Cargar datos desde storage
        cargarDatos();
        
        // 1b. Inicializar historial de precios
        inicializarHistorialPrecios();
        
        // 2. Inicializar navegación de tabs
        inicializarTabs();
        
        // 3. Actualizar contadores de alertas
        actualizarContadoresAlertas();
        
        // 4. Actualizar navbar con usuario
        actualizarNavbar();
        
        // 5. Renderizar dashboard inicial
        renderizarDashboard();
        
        // 5. Ejecutar cálculos automáticos periódicamente (cada 60 segundos)
        setInterval(() => {
            actualizarContadoresAlertas();
            // Re-renderizar la pestaña activa si es dashboard o alertas
            const activeTab = document.querySelector('.tab.active');
            if (activeTab) {
                const tabId = activeTab.dataset.tab;
                if (tabId === 'dashboard') {
                    renderizarDashboard();
                } else if (tabId === 'alertas') {
                    renderizarAlertas(filtroAlertaActivo);
                }
            }
        }, 60000);
        
        console.log('✓ Aplicación de Gestión de Inventarios - FASE 3');
        console.log('✓ Usuario activo:', obtenerUsuarioActual().nombre, '-', obtenerUsuarioActual().rol);
        console.log('✓ Productos cargados:', obtenerProductos().length);
        console.log('✓ Categorías disponibles:', obtenerCategorias().length);
        console.log('✓ Movimientos registrados:', obtenerMovimientos().length);
        
        // Mostrar resumen de alertas
        const contadores = contarAlertasPorNivel();
        console.log('✓ Alertas activas:', {
            critico: contadores.CRITICO,
            bajo: contadores.BAJO,
            atencion: contadores.ATENCION,
            exceso: contadores.EXCESO
        });
        
        // Mostrar productos que necesitan reorden
        const productosReorden = obtenerProductosParaReordenar();
        console.log('✓ Productos para reordenar ahora:', productosReorden.length);
        
        // Calcular clases ABC
        const productosABC = calcularClasesABC();
        const totalesABC = calcularTotalesPorClase();
        console.log('✓ Análisis ABC calculado:', {
            claseA: totalesABC.A.productos,
            claseB: totalesABC.B.productos,
            claseC: totalesABC.C.productos
        });
        
        // Inicializar configuración del sistema
        inicializarConfigState();
        console.log('✓ Panel de configuración V8 disponible');
        
    } catch (error) {
        console.error('Error al inicializar la aplicación:', error);
        showToast('Error al iniciar la aplicación. Por favor recarga la página.', 'error');
    }
}

// Ejecutar inicialización cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Mostrar pantalla de login
function mostrarPantallaLogin() {
    console.log('📱 Mostrando pantalla de login');
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('main-app').style.display = 'none';
    
    const form = document.getElementById('form-login');
    
    // Remover listeners anteriores para evitar duplicados
    const newForm = form.cloneNode(true);
    form.parentNode.replaceChild(newForm, form);
    
    newForm.addEventListener('submit', (e) => {
        e.preventDefault();
        console.log('📝 Formulario de login enviado');
        
        const emailInput = document.getElementById('login-email');
        const passwordInput = document.getElementById('login-password');
        
        if (!emailInput || !passwordInput) {
            console.error('❌ Campos de formulario no encontrados');
            showToast('❌ Error en el formulario de login', 'error');
            return;
        }
        
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        
        console.log('📧 Email ingresado:', email);
        console.log('🔑 Password ingresada:', password ? '***' : '(vacía)');
        
        if (!email || !password) {
            console.log('❌ Campos vacíos');
            showToast('❌ Por favor ingresa email y contraseña', 'error');
            return;
        }
        
        try {
            console.log('🔄 Llamando a iniciarSesion...');
            const usuario = iniciarSesion(email, password);
            console.log('✅ Login exitoso:', usuario.nombre, '-', usuario.rol);
            showToast(`✓ Bienvenido ${usuario.nombre}`, 'success');
            
            // Ocultar login y mostrar app
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('main-app').style.display = 'block';
            
            // Inicializar aplicación completa
            console.log('⚙️ Inicializando aplicación...');
            cargarDatos();
            inicializarHistorialPrecios();
            inicializarTabs();
            actualizarContadoresAlertas();
            actualizarNavbar();
            renderizarDashboard();
            configurarCerrarSesion();
            
            console.log('✅ Aplicación iniciada correctamente');
            
            // Ejecutar cálculos automáticos
            setInterval(() => {
                actualizarContadoresAlertas();
                const activeTab = document.querySelector('.tab.active');
                if (activeTab) {
                    const tabId = activeTab.dataset.tab;
                    if (tabId === 'dashboard') {
                        renderizarDashboard();
                    } else if (tabId === 'alertas') {
                        renderizarAlertas(filtroAlertaActivo);
                    }
                }
            }, 60000);
            
        } catch (error) {
            console.error('❌ Error en login:', error);
            console.error('Stack:', error.stack);
            
            // Mostrar error en el formulario
            const errorDiv = document.getElementById('login-error');
            if (errorDiv) {
                errorDiv.textContent = error.message;
                errorDiv.style.display = 'block';
            }
            
            showToast(error.message, 'error');
            
            // Limpiar password en caso de error
            passwordInput.value = '';
            passwordInput.focus();
        }
    });
    
    // Focus en email al cargar
    setTimeout(() => {
        const emailInput = document.getElementById('login-email');
        const passwordInput = document.getElementById('login-password');
        const errorDiv = document.getElementById('login-error');
        
        if (emailInput) emailInput.focus();
        
        // Limpiar errores cuando el usuario empieza a escribir
        if (emailInput && errorDiv) {
            emailInput.addEventListener('input', () => {
                errorDiv.style.display = 'none';
            });
        }
        if (passwordInput && errorDiv) {
            passwordInput.addEventListener('input', () => {
                errorDiv.style.display = 'none';
            });
        }
    }, 100);
}

// Configurar cerrar sesión
function configurarCerrarSesion() {
    const btn = document.getElementById('btn-cerrar-sesion');
    if (btn) {
        btn.addEventListener('click', () => {
            cerrarSesion();
            showToast('Sesión cerrada');
            location.reload();
        });
    }
}

// Ejecutar configuración de cerrar sesión cuando cargue el DOM
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(configurarCerrarSesion, 100);
    });
} else {
    setTimeout(configurarCerrarSesion, 100);
}