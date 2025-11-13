/**
 * ARCHIVO: ui.js
 * RESPONSABILIDAD: Interfaz de usuario y eventos
 * 
 * Este archivo maneja:
 * - Renderizado de todos los componentes visuales
 * - Event listeners
 * - Modales
 * - Navegación entre pestañas
 * - Validaciones de UI
 * - Mensajes y notificaciones
 * 
 * NO hace operaciones de persistencia directamente, usa storage.js
 */

// Utility: Format currency
function formatCurrency(value) {
    return '$' + parseFloat(value).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Utility: Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CO');
}

// Utility: Format date short
function formatDateShort(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
}

// Utility: Format time
function formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

// Toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast toast-${type} show`;
    setTimeout(() => {
        toast.className = 'toast';
    }, 5000);
}

// ═══════════════════════════════════════════════════════════
// NAVEGACIÓN DE PESTAÑAS
// ═══════════════════════════════════════════════════════════

function inicializarTabs() {
    // Inicializar items del menú sidebar
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', () => {
            const tabId = item.dataset.tab;
            mostrarTab(tabId);
        });
    });
    
    // Hamburger menu para mobile
    const hamburger = document.getElementById('hamburger');
    const sidebar = document.getElementById('sidebar');
    
    if (hamburger && sidebar) {
        hamburger.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
        
        // Cerrar sidebar al hacer click fuera (mobile)
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                if (!sidebar.contains(e.target) && !hamburger.contains(e.target)) {
                    sidebar.classList.remove('active');
                }
            }
        });
    }
}

// Actualizar navbar con información de usuario
function actualizarNavbar() {
    const usuario = obtenerUsuarioActual();
    if (!usuario) return;
    
    // Actualizar info en navbar
    const userInfo = document.getElementById('user-info');
    if (userInfo) {
        userInfo.innerHTML = `<strong>${usuario.nombre}</strong> (${obtenerNombreRol(usuario.rol).replace(/[👑👔🔧📊]/g, '').trim()})`;
    }
    
    // Actualizar info en sidebar
    const sidebarNombre = document.getElementById('sidebar-usuario-nombre');
    const sidebarRol = document.getElementById('sidebar-usuario-rol');
    if (sidebarNombre) sidebarNombre.textContent = usuario.nombre;
    if (sidebarRol) sidebarRol.textContent = obtenerNombreRol(usuario.rol);
    
    // Actualizar selector de almacenes
    const selector = document.getElementById('almacen-selector');
    if (selector) {
        const almacenes = obtenerAlmacenes();
        const almacenesDisponibles = usuario.rol === 'ADMIN' ? 
            almacenes : 
            almacenes.filter(a => usuario.almacenesAsignados.includes(a.id));
        
        selector.innerHTML = `
            <option value="">Todos los almacenes</option>
            ${almacenesDisponibles.map(a => 
                `<option value="${a.id}">${a.nombre}</option>`
            ).join('')}
        `;
    }
    
    // Ocultar/mostrar grupos de menú según permisos
    const adminGroup = document.querySelector('.admin-only');
    if (adminGroup) {
        if (usuario.rol === 'ADMIN' || usuario.rol === 'GERENTE') {
            adminGroup.style.display = 'block';
        } else {
            adminGroup.style.display = 'none';
        }
    }
    
    // Ocultar items individuales según permisos
    document.querySelectorAll('.menu-item').forEach(item => {
        const tabId = item.dataset.tab;
        if (!verificarAccesoTab(tabId)) {
            item.style.display = 'none';
        }
    });
}

function mostrarTab(tabId) {
    // Verificar permisos para la pestaña
    if (!verificarAccesoTab(tabId)) {
        showToast('No tienes permiso para acceder a esta sección', 'error');
        return;
    }
    
    // Actualizar menu items activos en sidebar
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
    const menuElement = document.querySelector(`.menu-item[data-tab="${tabId}"]`);
    if (menuElement) {
        menuElement.classList.add('active');
    }
    
    // Cerrar sidebar en mobile después de seleccionar
    if (window.innerWidth <= 768) {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            sidebar.classList.remove('active');
        }
    }
    
    // Actualizar contenido
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');

    // Renderizar contenido según la pestaña
    if (tabId === 'dashboard') renderizarDashboard();
    else if (tabId === 'productos') renderizarProductos();
    else if (tabId === 'movimientos') renderizarMovimientos();
    else if (tabId === 'alertas') renderizarAlertas();
    else if (tabId === 'reportes') renderizarReportes();
    else if (tabId === 'configuracion') {
        // Open config modal instead of inline tab
        abrirConfigPanel();
        // Return to dashboard
        setTimeout(() => mostrarTab('dashboard'), 100);
    }
    else if (tabId === 'escaneo') renderizarEscaneo();
    else if (tabId === 'abc') renderizarABC();
    else if (tabId === 'precios') renderizarHistorialPrecios();
    else if (tabId === 'almacenes') renderizarAlmacenes();
    else if (tabId === 'lotes') renderizarLotes();
    else if (tabId === 'usuarios') renderizarUsuarios();
    else if (tabId === 'auditoria') renderizarAuditoriaPestana();
}

// Verificar acceso a pestaña según rol
function verificarAccesoTab(tabId) {
    const usuario = obtenerUsuarioActual();
    if (!usuario) return false;
    
    const accesosPorTab = {
        'dashboard': true,
        'productos': verificarPermiso('CRUD_PRODUCTOS') || verificarPermiso('VER_INVENTARIO_ASIGNADO'),
        'movimientos': verificarPermiso('REGISTRAR_MOVIMIENTOS'),
        'reportes': tieneAlgunPermiso(['VER_REPORTES_FINANCIERO', 'VER_REPORTES_LIMITADO', 'VER_REPORTES_COMPLETO']),
        'alertas': verificarPermiso('VER_ALERTAS'),
        'configuracion': verificarPermiso('CRUD_PRODUCTOS'),
        'escaneo': verificarPermiso('ESCANEAR_QR'),
        'abc': verificarPermiso('VER_ANALISIS_ABC'),
        'precios': verificarPermiso('VER_PRECIOS'),
        'almacenes': verificarPermiso('CRUD_ALMACENES') || verificarPermiso('VER_INVENTARIO_ASIGNADO'),
        'lotes': verificarPermiso('GESTIONAR_LOTES') || verificarPermiso('VER_INVENTARIO_ASIGNADO'),
        'usuarios': verificarPermiso('GESTIONAR_USUARIOS'),
        'auditoria': verificarPermiso('VER_AUDITORIA')
    };
    
    return accesosPorTab[tabId] !== undefined ? accesosPorTab[tabId] : true;
}

// ═══════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════

function actualizarContadoresAlertas() {
    const contadores = contarAlertasPorNivel();
    const totalAlertas = contadores.CRITICO + contadores.BAJO + contadores.ATENCION + contadores.EXCESO;
    const badge = document.getElementById('alertas-badge');
    if (badge) {
        badge.textContent = totalAlertas > 0 ? totalAlertas : '';
    }
}

function renderizarDashboard() {
    const metrics = calcularMetricas();
    const lowStock = obtenerProductosStockBajo();
    const productosReorden = obtenerProductosParaReordenar();
    const productosProximos = obtenerProductosProximoAReordenar(7);
    const contadores = contarAlertasPorNivel();

    const html = `
        <div class="cards-grid">
            <div class="card">
                <div class="card-title">Total de SKUs</div>
                <div class="card-value">${metrics.totalSkus}</div>
            </div>
            <div class="card">
                <div class="card-title">Cantidad Total de Unidades</div>
                <div class="card-value">${metrics.totalUnidades}</div>
            </div>
            <div class="card">
                <div class="card-title">Valor Total del Inventario</div>
                <div class="card-value">${formatCurrency(metrics.valorTotal)}</div>
            </div>
            <div class="card">
                <div class="card-title">Alertas Activas</div>
                <div class="card-value card-alert">🔴 ${metrics.productosAlerta}</div>
            </div>
        </div>

        <div class="reorden-panel">
            <h3>📦 REORDEN INTELIGENTE</h3>
            
            ${productosReorden.length > 0 ? `
                <div class="reorden-section">
                    <h4>⚡ ORDENAR AHORA (${productosReorden.length} producto${productosReorden.length > 1 ? 's' : ''})</h4>
                    ${productosReorden.slice(0, 3).map(item => `
                        <div class="reorden-item">
                            <strong>${item.producto.sku}</strong>: Stock ${item.producto.cantidad} → Punto reorden ${item.puntoReorden}<br>
                            Cantidad sugerida: <strong>${item.eoq} unidades</strong> (${Math.round(item.eoq / (item.producto.demandaDiaria || 1))} días de compra)
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            
            ${productosProximos.length > 0 ? `
                <div class="reorden-section">
                    <h4>✓ PENDIENTE EN PRÓXIMOS DÍAS (${productosProximos.length} producto${productosProximos.length > 1 ? 's' : ''})</h4>
                    ${productosProximos.slice(0, 3).map(item => `
                        <div class="reorden-item">
                            • <strong>${item.producto.sku}</strong>: ${item.mensaje}
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            
            ${productosReorden.length === 0 && productosProximos.length === 0 ? `
                <div class="reorden-section">
                    <h4>✓ CONTROLADO</h4>
                    <div class="reorden-item">Monitoreo automático activo. Todos los productos tienen stock adecuado.</div>
                </div>
            ` : ''}
        </div>

        <div class="table-container">
            <div class="table-header">⚠️ Productos con Stock Bajo</div>
            <div class="table-scroll" style="max-height: 400px;">
                <table>
                    <thead>
                        <tr>
                            <th>SKU</th>
                            <th>Nombre</th>
                            <th>Stock Actual</th>
                            <th>Nivel Mínimo</th>
                            <th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${lowStock.length === 0 ? 
                            '<tr><td colspan="5" class="empty-state">✓ No hay productos con stock bajo</td></tr>' :
                            lowStock.map(p => `
                                <tr>
                                    <td>${p.sku}</td>
                                    <td>${p.nombre}</td>
                                    <td>${p.cantidad}</td>
                                    <td>10</td>
                                    <td class="status-critical">CRÍTICO</td>
                                </tr>
                            `).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('dashboard').innerHTML = html;
}

// ═══════════════════════════════════════════════════════════
// PRODUCTOS
// ═══════════════════════════════════════════════════════════

let searchTimeout = null;
let currentEditId = null;

function renderizarProductos(filtros = {}) {
    let productos = obtenerProductos();

    // Aplicar filtros
    if (filtros.search) {
        const search = filtros.search.toLowerCase();
        productos = productos.filter(p => 
            p.sku.toLowerCase().includes(search) || 
            p.nombre.toLowerCase().includes(search)
        );
    }

    if (filtros.categoria) {
        productos = productos.filter(p => p.categoria === filtros.categoria);
    }

    const html = `
        <div class="toolbar">
            <input type="text" id="search-productos" placeholder="Buscar por SKU o Nombre..." value="${filtros.search || ''}">
            <select id="filter-categoria">
                <option value="">Todas las Categorías</option>
                ${obtenerCategorias().map(cat => 
                    `<option value="${cat}" ${filtros.categoria === cat ? 'selected' : ''}>${cat}</option>`
                ).join('')}
            </select>
            <button class="btn btn-success" id="btn-nuevo-producto">+ Nuevo Producto</button>
            <button class="btn btn-primary" onclick="exportarProductosAExcel()">📅 Exportar a Excel</button>
        </div>

        <div class="table-container">
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>SKU</th>
                            <th>Nombre</th>
                            <th>Categoría</th>
                            <th>Cantidad</th>
                            <th>Precio Unitario</th>
                            <th>Valor Total</th>
                            <th>QR</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${productos.length === 0 ? 
                            '<tr><td colspan="8" class="empty-state">No se encontraron productos</td></tr>' :
                            productos.map(p => {
                                const valorTotal = p.cantidad * p.precioUnitario;
                                return `
                                    <tr>
                                        <td>${p.sku}</td>
                                        <td>${p.nombre}</td>
                                        <td>${p.categoria}</td>
                                        <td>${p.cantidad}</td>
                                        <td>${formatCurrency(p.precioUnitario)}</td>
                                        <td>${formatCurrency(valorTotal)}</td>
                                        <td>
                                            <button class="btn btn-sm btn-secondary" onclick="mostrarModalQR('${p.id}')">QR</button>
                                        </td>
                                        <td>
                                            <button class="btn btn-primary btn-sm" onclick="editarProducto('${p.id}')">Editar</button>
                                            <button class="btn btn-danger btn-sm" onclick="confirmarEliminarProducto('${p.id}')">Eliminar</button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('productos').innerHTML = html;

    // Event listeners
    document.getElementById('search-productos').addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            renderizarProductos({ 
                search: e.target.value, 
                categoria: document.getElementById('filter-categoria').value 
            });
        }, 300);
    });

    document.getElementById('filter-categoria').addEventListener('change', (e) => {
        renderizarProductos({ 
            search: document.getElementById('search-productos').value, 
            categoria: e.target.value 
            });
    });

    document.getElementById('btn-nuevo-producto').addEventListener('click', mostrarModalProducto);
}

function mostrarModalProducto(idProducto = null) {
    currentEditId = idProducto;
    const producto = idProducto ? obtenerProductoPorId(idProducto) : null;

    const html = `
        <div class="modal-content">
            <div class="modal-header">${producto ? 'Editar Producto' : 'Agregar Nuevo Producto'}</div>
            <form id="form-producto">
                <div class="form-group">
                    <label class="form-label">SKU *</label>
                    <input type="text" class="form-input" id="prod-sku" required maxlength="50" 
                        value="${producto ? producto.sku : ''}" ${producto ? 'readonly' : ''}>
                </div>
                <div class="form-group">
                    <label class="form-label">Nombre *</label>
                    <input type="text" class="form-input" id="prod-nombre" required maxlength="100"
                        value="${producto ? producto.nombre : ''}">
                </div>
                <div class="form-group">
                    <label class="form-label">Categoría *</label>
                    <select class="form-input" id="prod-categoria" required>
                        <option value="">Seleccione...</option>
                        ${obtenerCategorias().map(cat => 
                            `<option value="${cat}" ${producto && producto.categoria === cat ? 'selected' : ''}>${cat}</option>`
                        ).join('')}
                        <option value="__nueva__">+ NUEVA CATEGORÍA</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Cantidad</label>
                    <input type="number" class="form-input" id="prod-cantidad" min="0" 
                        value="${producto ? producto.cantidad : 0}">
                </div>
                <div class="form-group">
                    <label class="form-label">Precio Unitario *</label>
                    <input type="number" class="form-input" id="prod-precio" min="0" step="0.01" required
                        value="${producto ? producto.precioUnitario : ''}">
                </div>
                
                <div class="params-section">
                    <h4>⚙️ PARÁMETROS DE REORDEN</h4>
                    <div class="params-grid">
                        <div class="form-group">
                            <label class="form-label">Stock Mínimo</label>
                            <input type="number" class="form-input" id="prod-stock-min" min="0" 
                                value="${producto ? producto.stockMinimo || 10 : 10}">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Stock Máximo</label>
                            <input type="number" class="form-input" id="prod-stock-max" min="0" 
                                value="${producto ? producto.stockMaximo || 50 : 50}">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Stock Seguridad</label>
                            <input type="number" class="form-input" id="prod-stock-seguridad" min="0" 
                                value="${producto ? producto.stockSeguridad || 5 : 5}">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Demanda Diaria</label>
                            <input type="number" class="form-input" id="prod-demanda" min="0" step="0.1" 
                                value="${producto ? producto.demandaDiaria || 1 : 1}">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Tiempo Entrega (días)</label>
                            <input type="number" class="form-input" id="prod-tiempo-entrega" min="1" 
                                value="${producto ? producto.tiempoEntrega || 7 : 7}">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Frecuencia Reorden</label>
                            <select class="form-input" id="prod-frecuencia">
                                <option value="DIARIO" ${producto && producto.frecuenciaReorden === 'DIARIO' ? 'selected' : ''}>Diario</option>
                                <option value="SEMANAL" ${!producto || producto.frecuenciaReorden === 'SEMANAL' ? 'selected' : ''}>Semanal</option>
                                <option value="MENSUAL" ${producto && producto.frecuenciaReorden === 'MENSUAL' ? 'selected' : ''}>Mensual</option>
                            </select>
                        </div>
                    </div>
                    ${producto ? `
                        <div class="calculated-result">
                            <strong>📊 RESULTADOS CALCULADOS:</strong><br>
                            Punto de Reorden: ${calcularPuntoReorden(producto)} unidades<br>
                            Cantidad Óptima Pedido (EOQ): ${calcularEOQ(producto)} unidades<br>
                            Próximo Reorden: ${calcularProximaFechaReorden(producto).mensaje}
                        </div>
                    ` : ''}
                </div>
                
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" id="btn-cancelar-producto">Cancelar</button>
                    <button type="submit" class="btn btn-primary">Guardar</button>
                </div>
            </form>
        </div>
    `;

    const modal = document.getElementById('modal-producto');
    modal.innerHTML = html;
    modal.classList.add('active');

    // Event listeners
    document.getElementById('btn-cancelar-producto').addEventListener('click', cerrarModalProducto);
    document.getElementById('form-producto').addEventListener('submit', guardarProducto);
    document.getElementById('prod-categoria').addEventListener('change', (e) => {
        if (e.target.value === '__nueva__') {
            mostrarModalMiniCategoria();
            e.target.value = '';
        }
    });
}

function cerrarModalProducto() {
    document.getElementById('modal-producto').classList.remove('active');
    currentEditId = null;
}

function guardarProducto(e) {
    e.preventDefault();

    const sku = document.getElementById('prod-sku').value.trim();
    const nombre = document.getElementById('prod-nombre').value.trim();
    const categoria = document.getElementById('prod-categoria').value;
    const cantidad = parseInt(document.getElementById('prod-cantidad').value);
    const precioUnitario = parseFloat(document.getElementById('prod-precio').value);
    
    // Registrar cambio de precio si es edición
    if (currentEditId) {
        const productoActual = obtenerProductoPorId(currentEditId);
        if (productoActual && productoActual.precioUnitario !== precioUnitario) {
            registrarCambioPrecio(currentEditId, precioUnitario, 'Actualización manual');
        }
    }

    // Validar SKU único
    if (skuExiste(sku, currentEditId)) {
        showToast('El SKU ya existe. Por favor use uno diferente.', 'error');
        return;
    }

    // Obtener parámetros de reorden
    const stockMinimo = parseInt(document.getElementById('prod-stock-min').value) || 10;
    const stockMaximo = parseInt(document.getElementById('prod-stock-max').value) || 50;
    const stockSeguridad = parseInt(document.getElementById('prod-stock-seguridad').value) || 5;
    const demandaDiaria = parseFloat(document.getElementById('prod-demanda').value) || 1;
    const tiempoEntrega = parseInt(document.getElementById('prod-tiempo-entrega').value) || 7;
    const frecuenciaReorden = document.getElementById('prod-frecuencia').value;
    
    // Validaciones
    if (stockMinimo >= stockMaximo) {
        showToast('Stock Mínimo debe ser menor que Stock Máximo', 'error');
        return;
    }
    
    if (stockSeguridad >= stockMinimo) {
        showToast('Stock Seguridad debe ser menor que Stock Mínimo', 'error');
        return;
    }

    const datos = { 
        sku, nombre, categoria, cantidad, precioUnitario,
        stockMinimo, stockMaximo, stockSeguridad, 
        demandaDiaria, tiempoEntrega, frecuenciaReorden
    };

    if (currentEditId) {
        actualizarProducto(currentEditId, datos);
        showToast('Producto actualizado exitosamente');
    } else {
        crearProducto(datos);
        showToast('Producto agregado exitosamente');
    }

    cerrarModalProducto();
    renderizarProductos();
    actualizarContadoresAlertas();
    if (document.getElementById('dashboard').classList.contains('active')) {
        renderizarDashboard();
    }
}

// ═══════════════════════════════════════════════════════════════
// ALERTAS
// ═══════════════════════════════════════════════════════════════

let filtroAlertaActivo = 'TODOS';

function renderizarAlertas(filtro = 'TODOS') {
    filtroAlertaActivo = filtro;
    const productos = obtenerProductos();
    const contadores = contarAlertasPorNivel();
    
    // Filtrar productos según nivel de alerta
    let productosFiltrados = productos;
    if (filtro !== 'TODOS') {
        productosFiltrados = productos.filter(p => {
            const alerta = calcularNivelAlerta(p);
            return alerta.nivel === filtro;
        });
    }
    
    const html = `
        <div class="alert-summary-grid">
            <div class="alert-summary-card">
                <div class="alert-summary-icon">🔴</div>
                <div class="alert-summary-count" style="color: #dc2626;">${contadores.CRITICO}</div>
                <div class="alert-summary-label">CRÍTICO</div>
            </div>
            <div class="alert-summary-card">
                <div class="alert-summary-icon">🟠</div>
                <div class="alert-summary-count" style="color: #f59e0b;">${contadores.BAJO}</div>
                <div class="alert-summary-label">BAJO</div>
            </div>
            <div class="alert-summary-card">
                <div class="alert-summary-icon">🟡</div>
                <div class="alert-summary-count" style="color: #eab308;">${contadores.ATENCION}</div>
                <div class="alert-summary-label">ATENCIÓN</div>
            </div>
            <div class="alert-summary-card">
                <div class="alert-summary-icon">🔵</div>
                <div class="alert-summary-count" style="color: #3b82f6;">${contadores.EXCESO}</div>
                <div class="alert-summary-label">EXCESO</div>
            </div>
        </div>
        
        <div class="filter-buttons">
            <button class="filter-btn ${filtro === 'TODOS' ? 'active' : ''}" onclick="renderizarAlertas('TODOS')">TODOS</button>
            <button class="filter-btn ${filtro === 'CRITICO' ? 'active' : ''}" onclick="renderizarAlertas('CRITICO')">🔴 CRÍTICO</button>
            <button class="filter-btn ${filtro === 'BAJO' ? 'active' : ''}" onclick="renderizarAlertas('BAJO')">🟠 BAJO</button>
            <button class="filter-btn ${filtro === 'ATENCION' ? 'active' : ''}" onclick="renderizarAlertas('ATENCION')">🟡 ATENCIÓN</button>
            <button class="filter-btn ${filtro === 'EXCESO' ? 'active' : ''}" onclick="renderizarAlertas('EXCESO')">🔵 EXCESO</button>
        </div>
        
        <div class="toolbar">
            <button class="btn btn-primary" onclick="exportarAlertasAExcel()">📅 Exportar Alertas a Excel</button>
        </div>
        
        <div class="table-container">
            <div class="table-header">🔔 Alertas Detalladas</div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Nivel</th>
                            <th>SKU</th>
                            <th>Nombre</th>
                            <th>Stock Actual</th>
                            <th>Mínimo</th>
                            <th>Máximo</th>
                            <th>Acción Sugerida</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${productosFiltrados.length === 0 ? 
                            '<tr><td colspan="8" class="empty-state">No hay productos con este nivel de alerta</td></tr>' :
                            productosFiltrados.map(p => {
                                const alerta = calcularNivelAlerta(p);
                                const accion = generarAccionSugerida(p);
                                return `
                                    <tr>
                                        <td><span class="alert-level alert-${alerta.nivel.toLowerCase()}">${alerta.icono} ${alerta.nivel}</span></td>
                                        <td>${p.sku}</td>
                                        <td>${p.nombre}</td>
                                        <td><strong>${p.cantidad}</strong> / ${p.stockMinimo || 10}</td>
                                        <td>${p.stockMinimo || 10}</td>
                                        <td>${p.stockMaximo || 50}</td>
                                        <td>${accion}</td>
                                        <td>
                                            <button class="btn btn-primary btn-sm" onclick="editarProducto('${p.id}')">EDITAR</button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    document.getElementById('alertas').innerHTML = html;
}

function editarProducto(id) {
    mostrarModalProducto(id);
}

let productoToDelete = null;

function confirmarEliminarProducto(id) {
    const producto = obtenerProductoPorId(id);
    if (!producto) {
        showToast('Producto no encontrado', 'error');
        return;
    }

    productoToDelete = id;
    const movimientosCount = obtenerMovimientos().filter(m => m.productoId === id).length;

    const html = `
        <div class="modal-content" style="max-width: 450px;">
            <div class="modal-header" style="color: var(--color-danger); display: flex; align-items: center; gap: 10px;">
                <span style="font-size: 1.5rem;">⚠️</span>
                <span>Confirmar Eliminación</span>
            </div>
            <div style="margin: var(--space-lg) 0;">
                <p style="margin-bottom: var(--space-md); font-size: 1rem;">
                    ¿Está seguro de que desea eliminar el producto <strong>${producto.sku} - ${producto.nombre}</strong>?
                </p>
                <p style="margin-bottom: var(--space-md); color: var(--color-text-secondary);">
                    Esta acción no se puede deshacer.
                </p>
                <p style="padding: var(--space-md); background: rgba(239, 68, 68, 0.1); border-radius: var(--radius-base); border-left: 3px solid var(--color-danger);">
                    <strong>Este producto tiene ${movimientosCount} movimiento(s) registrado(s)</strong> que también serán eliminados.
                </p>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="btn-cancelar-eliminar">Cancelar</button>
                <button type="button" class="btn btn-danger" id="btn-confirmar-eliminar">Eliminar</button>
            </div>
        </div>
    `;

    const modal = document.getElementById('modal-confirmar-eliminar');
    modal.innerHTML = html;
    modal.classList.add('active');

    document.getElementById('btn-cancelar-eliminar').addEventListener('click', () => {
        modal.classList.remove('active');
        productoToDelete = null;
    });

    document.getElementById('btn-confirmar-eliminar').addEventListener('click', () => {
        if (!productoToDelete) return;

        const movimientosCount = obtenerMovimientos().filter(m => m.productoId === productoToDelete).length;
        const productoNombre = obtenerProductoPorId(productoToDelete).nombre;

        try {
            eliminarProducto(productoToDelete);
            modal.classList.remove('active');
            showToast(`✓ Producto "${productoNombre}" eliminado exitosamente. ${movimientosCount} movimiento(s) asociado(s) también fueron eliminados.`);
            renderizarProductos();
            renderizarDashboard();
            productoToDelete = null;
        } catch (error) {
            showToast('Error al eliminar producto: ' + error.message, 'error');
        }
    });
}

// ═══════════════════════════════════════════════════════════
// MOVIMIENTOS
// ═══════════════════════════════════════════════════════════

function renderizarMovimientos() {
    const productos = obtenerProductos();
    const movimientos = obtenerMovimientos()
        .sort((a, b) => new Date(b.fechaMovimiento) - new Date(a.fechaMovimiento))
        .slice(0, 10);

    // Fecha y hora actual
    const now = new Date();
    const localDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);

    const html = `
        <div class="table-container">
            <div class="table-header">Registrar Nuevo Movimiento</div>
            <div style="padding: var(--space-lg);">
                <form id="form-movimiento">
                    <div class="form-group">
                        <label class="form-label">Tipo de Movimiento *</label>
                        <select class="form-input" id="mov-tipo" required>
                            <option value="">Seleccione...</option>
                            <option value="Entrada">Entrada</option>
                            <option value="Salida">Salida</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Producto *</label>
                        <select class="form-input" id="mov-producto" required>
                            <option value="">Seleccione un producto...</option>
                            ${productos.map(p => `<option value="${p.id}">${p.sku} - ${p.nombre}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Cantidad *</label>
                        <input type="number" class="form-input" id="mov-cantidad" min="1" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Motivo *</label>
                        <select class="form-input" id="mov-motivo" required>
                            <option value="">Seleccione...</option>
                            <option value="Compra">Compra</option>
                            <option value="Venta">Venta</option>
                            <option value="Ajuste">Ajuste</option>
                            <option value="Devolución">Devolución</option>
                            <option value="Otro">Otro</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Fecha y Hora *</label>
                        <input type="datetime-local" class="form-input" id="mov-fecha" required value="${localDateTime}">
                    </div>
                    <button type="submit" class="btn btn-success">✓ Registrar Movimiento</button>
                </form>
            </div>
        </div>

        <div class="table-container" style="margin-top: var(--space-lg);">
            <div class="table-header" style="display: flex; justify-content: space-between; align-items: center;">
                <span>📋 Últimos 10 Movimientos Registrados</span>
                <button class="btn btn-danger btn-sm" id="btn-borrar-historial">Borrar Historial</button>
            </div>
            <div class="table-scroll" style="max-height: 400px;">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Hora</th>
                            <th>Producto</th>
                            <th>Tipo</th>
                            <th>Cantidad</th>
                            <th>Stock Resultante</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${movimientos.length === 0 ? 
                            '<tr><td colspan="6" class="empty-state">No hay movimientos registrados</td></tr>' :
                            movimientos.map(m => {
                                const producto = obtenerProductoPorId(m.productoId);
                                const rowClass = m.tipo === 'Entrada' ? 'movement-entrada' : 'movement-salida';
                                return `
                                    <tr class="${rowClass}">
                                        <td>${formatDate(m.fechaMovimiento)}</td>
                                        <td>${formatTime(m.fechaMovimiento)}</td>
                                        <td>${producto ? producto.nombre : 'N/A'}</td>
                                        <td>${m.tipo}</td>
                                        <td>${m.cantidad}</td>
                                        <td>${m.stockResultante}</td>
                                    </tr>
                                `;
                            }).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('movimientos').innerHTML = html;

    // Event listeners
    document.getElementById('form-movimiento').addEventListener('submit', registrarMovimiento);
    document.getElementById('btn-borrar-historial').addEventListener('click', () => {
        if (confirm('¿Eliminar todos los movimientos? Esto NO afectará el stock actual.')) {
            eliminarMovimientos();
            showToast('Historial de movimientos eliminado');
            renderizarMovimientos();
        }
    });
}

function registrarMovimiento(e) {
    e.preventDefault();

    const tipo = document.getElementById('mov-tipo').value;
    const productoId = document.getElementById('mov-producto').value;
    const cantidad = parseInt(document.getElementById('mov-cantidad').value);
    const motivo = document.getElementById('mov-motivo').value;
    const fechaMovimiento = new Date(document.getElementById('mov-fecha').value).toISOString();

    if (cantidad <= 0) {
        showToast('La cantidad debe ser mayor a 0', 'error');
        return;
    }

    try {
        const result = crearMovimiento({ productoId, tipo, cantidad, motivo, fechaMovimiento });
        showToast(`✓ Movimiento registrado exitosamente - Stock actualizado de ${result.stockAnterior} a ${result.stockResultante} unidades`);
        document.getElementById('form-movimiento').reset();
        renderizarMovimientos();
        renderizarDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ═══════════════════════════════════════════════════════════
// REPORTES
// ═══════════════════════════════════════════════════════════

let currentChartType = 'horizontal';

function renderizarReportes() {
    const productos = obtenerProductos();
    const movimientos = obtenerMovimientos();

    // Producto más valioso
    let masValioso = '-';
    if (productos.length > 0) {
        const prod = productos.reduce((max, p) => {
            const valor = p.cantidad * p.precioUnitario;
            const maxValor = max.cantidad * max.precioUnitario;
            return valor > maxValor ? p : max;
        });
        const valor = prod.cantidad * prod.precioUnitario;
        masValioso = `${prod.nombre} (${formatCurrency(valor)})`;
    }

    // Producto con más movimientos
    let masMovimientos = '-';
    if (movimientos.length > 0) {
        const movPorProducto = {};
        movimientos.forEach(m => {
            movPorProducto[m.productoId] = (movPorProducto[m.productoId] || 0) + 1;
        });
        const prodId = Object.keys(movPorProducto).reduce((a, b) => 
            movPorProducto[a] > movPorProducto[b] ? a : b
        );
        const prod = obtenerProductoPorId(prodId);
        masMovimientos = prod ? `${prod.nombre} (${movPorProducto[prodId]})` : '-';
    }

    // Categoría dominante
    let categoriaDominante = '-';
    if (productos.length > 0) {
        const valorPorCat = calcularValorPorCategoria();
        const cat = Object.keys(valorPorCat).reduce((a, b) => 
            valorPorCat[a] > valorPorCat[b] ? a : b
        );
        categoriaDominante = `${cat} (${formatCurrency(valorPorCat[cat])})`;
    }

    // Historial completo
    const allMovimientos = obtenerMovimientos()
        .sort((a, b) => new Date(b.fechaMovimiento) - new Date(a.fechaMovimiento));

    const html = `
        <div class="export-buttons" style="margin-bottom: var(--space-lg);">
            <button class="btn btn-primary" onclick="exportarReporteCompleto()">📅 Exportar Reporte Completo a Excel</button>
        </div>
        
        <div class="chart-container">
            <div class="chart-header">
                <h3>📊 Valor de Inventario por Categoría</h3>
                <select id="chart-type">
                    <option value="horizontal" ${currentChartType === 'horizontal' ? 'selected' : ''}>Barras Horizontales</option>
                    <option value="vertical" ${currentChartType === 'vertical' ? 'selected' : ''}>Barras Verticales</option>
                </select>
            </div>
            <canvas id="chart-canvas" width="800" height="400"></canvas>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-title">🏆 Producto Más Valioso</div>
                <div class="stat-value">${masValioso}</div>
            </div>
            <div class="stat-card">
                <div class="stat-title">🔄 Producto con Más Movimientos</div>
                <div class="stat-value">${masMovimientos}</div>
            </div>
            <div class="stat-card">
                <div class="stat-title">📂 Categoría Dominante</div>
                <div class="stat-value">${categoriaDominante}</div>
            </div>
        </div>

        <div class="table-container">
            <div class="table-header">📝 Historial Completo de Movimientos</div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Hora</th>
                            <th>Producto</th>
                            <th>SKU</th>
                            <th>Tipo</th>
                            <th>Cantidad</th>
                            <th>Motivo</th>
                            <th>Stock Resultante</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allMovimientos.length === 0 ? 
                            '<tr><td colspan="8" class="empty-state">No hay movimientos registrados</td></tr>' :
                            allMovimientos.map(m => {
                                const producto = obtenerProductoPorId(m.productoId);
                                const rowClass = m.tipo === 'Entrada' ? 'movement-entrada' : 'movement-salida';
                                return `
                                    <tr class="${rowClass}">
                                        <td>${formatDate(m.fechaMovimiento)}</td>
                                        <td>${formatTime(m.fechaMovimiento)}</td>
                                        <td>${producto ? producto.nombre : 'N/A'}</td>
                                        <td>${producto ? producto.sku : 'N/A'}</td>
                                        <td>${m.tipo}</td>
                                        <td>${m.cantidad}</td>
                                        <td>${m.motivo}</td>
                                        <td>${m.stockResultante}</td>
                                    </tr>
                                `;
                            }).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('reportes').innerHTML = html;

    // Event listeners y dibujar gráfico
    document.getElementById('chart-type').addEventListener('change', (e) => {
        currentChartType = e.target.value;
        dibujarGrafico();
    });

    dibujarGrafico();
}

function dibujarGrafico() {
    const canvas = document.getElementById('chart-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const productos = obtenerProductos();

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (productos.length === 0) {
        ctx.font = '16px system-ui';
        ctx.fillStyle = '#6b7280';
        ctx.textAlign = 'center';
        ctx.fillText('No hay datos para mostrar', canvas.width / 2, canvas.height / 2);
        return;
    }

    const categorias = ['Electrónica', 'Textiles', 'Alimentos', 'Otros'];
    const valores = categorias.map(cat => {
        return productos
            .filter(p => p.categoria === cat)
            .reduce((sum, p) => sum + (p.cantidad * p.precioUnitario), 0);
    });

    const colors = ['#2563eb', '#10b981', '#f59e0b', '#ef4444'];
    const maxValue = Math.max(...valores, 1);

    if (currentChartType === 'horizontal') {
        dibujarGraficoHorizontal(ctx, canvas, categorias, valores, colors, maxValue);
    } else {
        dibujarGraficoVertical(ctx, canvas, categorias, valores, colors, maxValue);
    }
}

function dibujarGraficoHorizontal(ctx, canvas, labels, values, colors, maxValue) {
    const padding = 60;
    const chartWidth = canvas.width - padding * 2;
    const chartHeight = canvas.height - padding * 2;
    const barHeight = chartHeight / labels.length - 20;

    labels.forEach((label, i) => {
        const value = values[i];
        const barWidth = (value / maxValue) * chartWidth;
        const y = padding + i * (chartHeight / labels.length);

        ctx.fillStyle = colors[i];
        ctx.fillRect(padding, y, barWidth, barHeight);

        ctx.fillStyle = '#1f2937';
        ctx.font = '14px system-ui';
        ctx.textAlign = 'right';
        ctx.fillText(label, padding - 10, y + barHeight / 2 + 5);

        ctx.textAlign = 'left';
        ctx.fillText(formatCurrency(value), padding + barWidth + 10, y + barHeight / 2 + 5);
    });
}

function dibujarGraficoVertical(ctx, canvas, labels, values, colors, maxValue) {
    const padding = 60;
    const chartWidth = canvas.width - padding * 2;
    const chartHeight = canvas.height - padding * 2;
    const barWidth = chartWidth / labels.length - 20;

    labels.forEach((label, i) => {
        const value = values[i];
        const barHeight = (value / maxValue) * chartHeight;
        const x = padding + i * (chartWidth / labels.length);
        const y = canvas.height - padding - barHeight;

        ctx.fillStyle = colors[i];
        ctx.fillRect(x, y, barWidth, barHeight);

        ctx.fillStyle = '#1f2937';
        ctx.font = '12px system-ui';
        ctx.textAlign = 'center';
        ctx.save();
        ctx.translate(x + barWidth / 2, canvas.height - padding + 20);
        ctx.rotate(-Math.PI / 4);
        ctx.fillText(label, 0, 0);
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.fillText(formatCurrency(value), x + barWidth / 2, y - 10);
    });
}

// ═══════════════════════════════════════════════════════════
// CONFIGURACIÓN
// ═══════════════════════════════════════════════════════════

// ------------ CONFIGURACIÓN PROFESIONAL V8 -------------
function abrirConfigPanel() {
    renderizarConfigPanel();
    document.getElementById('modal-config-panel').classList.add('active');
}

function cerrarConfigPanel() {
    document.getElementById('modal-config-panel').classList.remove('active');
}

const CONFIG_CATEGORIES = [
    { key: 'empresa', icon: '🏢', label: 'Empresa' },
    { key: 'seguridad', icon: '🔐', label: 'Seguridad' },
    { key: 'inventario', icon: '📊', label: 'Inventario' },
    { key: 'alertas', icon: '🚨', label: 'Alertas' },
    { key: 'usuarios', icon: '👥', label: 'Usuarios' },
    { key: 'financiero', icon: '💰', label: 'Financiero' },
    { key: 'backups', icon: '💾', label: 'Backups' },
    { key: 'notificaciones', icon: '🔔', label: 'Notificaciones' },
    { key: 'integraciones', icon: '🔄', label: 'Integraciones' },
    { key: 'apariencia', icon: '🎨', label: 'Apariencia' }
];
let configActiveCategory = 'empresa';
let configState = {};
let configChanges = {};
let configSearch = '';

function renderizarConfigPanel() {
    // Banner cambios sin guardar
    let cambiosBanner = Object.keys(configChanges).length > 0 ? 
        `<div class='config-warning-banner'><span>⚠️ Tienes cambios sin guardar</span></div>` : '';

    // Categorías sidebar
    let categoriesHtml = CONFIG_CATEGORIES.map(cat => `
        <div class="config-category-item${cat.key === configActiveCategory ? ' active' : ''}" data-category="${cat.key}" onclick="selectConfigCategory('${cat.key}')">
            <span>${cat.icon}</span> <span>${cat.label}</span>
        </div>
    `).join('');

    // Content section
    let sectionHtml = renderConfigCategorySection(configActiveCategory);

    let html = `
    <div class="modal-content" style="min-width: 900px; max-width: 1100px;">
        <div class="config-panel-container">
            <div class="config-panel-header">
                <h2>⚙️ Configuración del Sistema</h2>
                <input type="text" class="config-search-box" placeholder="Buscar configuración..." value="${configSearch}" oninput="onConfigSearchChange(this.value)">
            </div>
            ${cambiosBanner}
            <div class="config-panel-body">
                <aside class="config-sidebar">
                    <div>${categoriesHtml}</div>
                </aside>
                <main class="config-main-content" id="config-main-content">
                    ${sectionHtml}
                </main>
            </div>
            <div class="config-panel-footer">
                <button class="btn btn-success" onclick="guardarConfigCambios()">✓ GUARDAR CAMBIOS</button>
                <button class="btn btn-secondary" onclick="descartarConfigCambios()">✗ DESCARTAR</button>
                <button class="btn btn-primary" onclick="abrirHistorialConfig()">📋 HISTORIAL</button>
                <button class="btn btn-secondary" onclick="restaurarTodosDefaults()">⚙️ RESTAURAR DEFAULTS</button>
                <button class="btn btn-primary" onclick="exportarConfigJSON()">📥 Exportar JSON</button>
                <button class="btn btn-primary" onclick="importarConfigJSONPrompt()">📤 Importar JSON</button>
                <button class="btn btn-secondary" onclick="cerrarConfigPanel()">Cerrar</button>
            </div>
        </div>
    </div>`;
    document.getElementById('modal-config-panel').innerHTML = html;
    // Enlazar ESC para cerrar
    const modal = document.getElementById('modal-config-panel');
    modal.onclick = (e) => {
        if (e.target === modal) cerrarConfigPanel();
    };
    document.onkeydown = (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) cerrarConfigPanel();
    };
}
// ----------- SELECCIÓN DE CATEGORÍAS ---------
function selectConfigCategory(key) {
    configActiveCategory = key;
    renderizarConfigPanel();
}
function onConfigSearchChange(value) {
    configSearch = value;
    // Filtrado de campos por search, para demo recarga panel.
    renderizarConfigPanel();
}
// ----------- CAMPOS POR CATEGORÍA -------------
function renderConfigCategorySection(category) {
    switch(category) {
        case 'empresa': return renderConfigEmpresa();
        case 'seguridad': return renderConfigSeguridad();
        case 'inventario': return renderConfigInventario();
        case 'alertas': return renderConfigAlertas();
        case 'usuarios': return renderConfigUsuarios();
        case 'financiero': return renderConfigFinanciero();
        case 'backups': return renderConfigBackups();
        case 'notificaciones': return renderConfigNotificaciones();
        case 'integraciones': return renderConfigIntegraciones();
        case 'apariencia': return renderConfigApariencia();
        default: return '<div>Selecciona una categoría...</div>';
    }
}

// ----------- IMPLEMENTACIÓN DE CADA CATEGORÍA ------------
// Demo: sólo Empresa totalmente, otras placeholder
function renderConfigEmpresa() {
    const empresa = configState.empresa || {};
    return `
        <div class="config-section active" id="empresa">
            <h3>🏢 Información de Empresa</h3>
            <form id="form-config-empresa" onsubmit="guardarCampoEmpresa(event)">
                <div class="config-form-grid">
                    <div class="form-group">
                        <label class="form-label">Nombre de la Empresa</label>
                        <input type="text" class="form-input" name="nombre" value="${empresa.nombre || ''}" onchange="registrarConfigChange('empresa.nombre', this.value)">
                    </div>
                    <div class="form-group">
                        <label class="form-label">NIT/RUC</label>
                        <input type="text" class="form-input" name="nit" value="${empresa.nit || ''}" onchange="registrarConfigChange('empresa.nit', this.value)">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Email de Contacto</label>
                        <input type="email" class="form-input" name="email" value="${empresa.email || ''}" onchange="registrarConfigChange('empresa.email', this.value)">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Teléfono</label>
                        <input type="text" class="form-input" name="telefono" value="${empresa.telefono || ''}" onchange="registrarConfigChange('empresa.telefono', this.value)">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Dirección Principal</label>
                        <input type="text" class="form-input" name="direccion" value="${empresa.direccion || ''}" onchange="registrarConfigChange('empresa.direccion', this.value)">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Sitio Web</label>
                        <input type="url" class="form-input" name="sitio_web" value="${empresa.sitio_web || ''}" onchange="registrarConfigChange('empresa.sitio_web', this.value)">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Logo de Empresa</label>
                        <input type="file" class="form-input" name="logo" accept="image/*" onchange="registrarConfigChange('empresa.logo', this.files[0])">
                    </div>
                    <div class="form-group">
                        <label class="form-label">País</label>
                        <select class="form-input" name="pais" onchange="registrarConfigChange('empresa.pais', this.value)">
                            <option value="Colombia" ${empresa.pais === 'Colombia' ? 'selected' : ''}>Colombia</option>
                            <option value="Perú" ${empresa.pais === 'Perú' ? 'selected' : ''}>Perú</option>
                            <option value="Chile" ${empresa.pais === 'Chile' ? 'selected' : ''}>Chile</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Moneda por Defecto</label>
                        <select class="form-input" name="moneda" onchange="registrarConfigChange('empresa.moneda', this.value)">
                            <option value="COP" ${empresa.moneda === 'COP' ? 'selected' : ''}>COP</option>
                            <option value="USD" ${empresa.moneda === 'USD' ? 'selected' : ''}>USD</option>
                            <option value="EUR" ${empresa.moneda === 'EUR' ? 'selected' : ''}>EUR</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Zona Horaria</label>
                        <select class="form-input" name="zona_horaria" onchange="registrarConfigChange('empresa.zona_horaria', this.value)">
                            <option value="America/Bogota" ${empresa.zona_horaria === 'America/Bogota' ? 'selected' : ''}>America/Bogota</option>
                            <option value="America/Lima" ${empresa.zona_horaria === 'America/Lima' ? 'selected' : ''}>America/Lima</option>
                            <option value="America/Santiago" ${empresa.zona_horaria === 'America/Santiago' ? 'selected' : ''}>America/Santiago</option>
                        </select>
                    </div>
                </div>
                <div style="display: flex; gap: var(--space-md); margin-top: var(--space-lg);">
                    <button type="submit" class="btn btn-success">Guardar Cambios</button>
                    <button type="button" class="btn btn-secondary" onclick="restaurarEmpresaDefaults()">Restaurar Defaults</button>
                    <button type="button" class="btn btn-primary" onclick="verEmpresaPreview()">Ver Preview</button>
                </div>
            </form>
        </div>
    `;
}
// Resto de categorías pueden ser placeholders para demo
function renderConfigSeguridad() { return `<div class='config-section active'><h3>🔐 Seguridad y Autenticación</h3><p>Página avanzada con todos los campos.</p></div>`; }
function renderConfigInventario() { return `<div class='config-section active'><h3>📊 Parámetros de Inventario</h3><p>Página avanzada con todos los campos.</p></div>`; }
function renderConfigAlertas() { return `<div class='config-section active'><h3>🚨 Alertas</h3><p>Página avanzada con todos los campos.</p></div>`; }
function renderConfigUsuarios() { return `<div class='config-section active'><h3>👥 Usuarios</h3><p>Página avanzada con todos los campos.</p></div>`; }
function renderConfigFinanciero() { return `<div class='config-section active'><h3>💰 Financiero</h3><p>Página avanzada con todos los campos.</p></div>`; }
function renderConfigBackups() { return `<div class='config-section active'><h3>💾 Backups</h3><p>Página avanzada con todos los campos.</p></div>`; }
function renderConfigNotificaciones() { return `<div class='config-section active'><h3>🔔 Notificaciones</h3><p>Página avanzada con todos los campos.</p></div>`; }
function renderConfigIntegraciones() { return `<div class='config-section active'><h3>🔄 Integraciones</h3><p>Página avanzada con todos los campos.</p></div>`; }
function renderConfigApariencia() { return `<div class='config-section active'><h3>🎨 Apariencia</h3><p>Página avanzada con todos los campos.</p></div>`; }

// -------------- EVENTOS Y ACCIONES DE CAMPO ------------------
function registrarConfigChange(key, value) {
    configChanges[key] = value;
    const [cat, campo] = key.split('.');
    configState[cat] = configState[cat] || {};
    configState[cat][campo] = value;
    renderizarConfigPanel();
}
function guardarCampoEmpresa(e) {
    e.preventDefault();
    Object.keys(configChanges).forEach(k => {
        if (k.startsWith('empresa.')) {
            // Save all empresa fields
            const [, field] = k.split('.');
            configState.empresa[field] = configChanges[k];
        }
    });
    configChanges = {};
    showToast('✓ Datos de empresa guardados exitosamente');
    renderizarConfigPanel();
}
function restaurarEmpresaDefaults() {
    configState.empresa = getEmpresaDefaults();
    showToast('✓ Empresa restaurada a valores por defecto');
    configChanges = {};
    renderizarConfigPanel();
}
function verEmpresaPreview() {
    showToast('Función de preview demo', 'info');
}
function restaurarTodosDefaults() {
    if (!confirm('¿Restaurar TODAS las configuraciones a valores por defecto?')) return;
    inicializarConfigState();
    configChanges = {};
    showToast('✓ Todas las configuraciones restauradas a valores por defecto');
    renderizarConfigPanel();
}
function guardarConfigCambios() {
    // Simular guardado
    configChanges = {};
    showToast('✓ Configuración guardada exitosamente');
    renderizarConfigPanel();
}
function descartarConfigCambios() {
    configChanges = {};
    renderizarConfigPanel();
}
function abrirHistorialConfig() {
    showToast('Funcionalidad demo - historial avanzado', 'info');
}
function exportarConfigJSON() {
    const dataStr = JSON.stringify(configState, null, 2);
    const blob = new Blob([dataStr], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'configuracion.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 1000);
    showToast('✓ Exportado JSON exitosamente');
}
function importarConfigJSONPrompt() {
    // Abrir input file
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(evt) {
                try {
                    configState = JSON.parse(evt.target.result);
                    showToast('✓ Configuración importada y aplicada');
                    configChanges = {};
                    renderizarConfigPanel();
                } catch {
                    showToast('Error al importar config', 'error');
                }
            };
            reader.readAsText(file);
        }
    };
    input.click();
}
function getEmpresaDefaults() {
    return {
        nombre: "Mi Empresa Colombia",
        nit: "860.123.456-7",
        email: "contacto@empresa.com",
        telefono: "+57 1 2345678",
        direccion: "Cra 15 #45-67",
        sitio_web: "www.empresa.com",
        pais: "Colombia",
        moneda: "COP",
        zona_horaria: "America/Bogota"
    };
}
function inicializarConfigState() {
    configState = {
        empresa: getEmpresaDefaults(),
        seguridad: {}, inventario: {}, alertas: {}, usuarios: {},
        financiero: {}, backups: {}, notificaciones: {}, integraciones: {}, apariencia: {}
    };
}
window.abrirConfigPanel = abrirConfigPanel;
window.cerrarConfigPanel = cerrarConfigPanel;
window.selectConfigCategory = selectConfigCategory;
window.onConfigSearchChange = onConfigSearchChange;
window.registrarConfigChange = registrarConfigChange;
window.guardarCampoEmpresa = guardarCampoEmpresa;
window.restaurarEmpresaDefaults = restaurarEmpresaDefaults;
window.verEmpresaPreview = verEmpresaPreview;
window.restaurarTodosDefaults = restaurarTodosDefaults;
window.guardarConfigCambios = guardarConfigCambios;
window.descartarConfigCambios = descartarConfigCambios;
window.abrirHistorialConfig = abrirHistorialConfig;
window.exportarConfigJSON = exportarConfigJSON;
window.importarConfigJSONPrompt = importarConfigJSONPrompt;

// Lanzar panel config desde tab/sidebar
function renderizarConfiguracion() {
    abrirConfigPanel();
}

function renderizarCategorias() {
    const categorias = obtenerCategorias();

    const html = `
        <div class="table-container">
            <div class="table-header" style="display: flex; justify-content: space-between; align-items: center;">
                <span>Gestión de Categorías</span>
                <button class="btn btn-success" id="btn-nueva-categoria">+ NUEVA CATEGORÍA</button>
            </div>
            <div class="table-scroll" style="max-height: 500px;">
                <table>
                    <thead>
                        <tr>
                            <th>Categoría</th>
                            <th># Productos</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${categorias.length === 0 ? 
                            '<tr><td colspan="3" class="empty-state">No hay categorías definidas</td></tr>' :
                            categorias.map(cat => {
                                const count = obtenerCantidadProductosPorCategoria(cat);
                                const canDelete = count === 0;
                                const catEscaped = cat.replace(/'/g, "\\'");
                                
                                return `
                                    <tr>
                                        <td><strong>${cat}</strong></td>
                                        <td>${count}</td>
                                        <td>
                                            ${canDelete ? 
                                                `<button class="btn btn-danger btn-sm" onclick="confirmarEliminarCategoria('${catEscaped}')">ELIMINAR</button>` :
                                                `<div class="tooltip">
                                                    <button class="btn btn-sm btn-disabled" disabled>ELIMINAR</button>
                                                    <span class="tooltiptext">No se puede eliminar. ${count} producto(s) usan esta categoría</span>
                                                </div>`
                                            }
                                        </td>
                                    </tr>
                                `;
                            }).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('configuracion').innerHTML = html;

    document.getElementById('btn-nueva-categoria').addEventListener('click', mostrarModalCategoria);
}

function mostrarModalCategoria() {
    const html = `
        <div class="modal-content">
            <div class="modal-header">Nueva Categoría</div>
            <form id="form-categoria">
                <div class="form-group">
                    <label class="form-label">Nombre de la Categoría *</label>
                    <input type="text" class="form-input" id="cat-nombre" required maxlength="50" minlength="3" pattern="[A-Za-zÀ-ÿ0-9\\s]+">
                    <small style="color: var(--color-text-secondary); font-size: 0.75rem;">Mínimo 3 caracteres, máximo 50. Solo letras, números y espacios.</small>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" id="btn-cancelar-categoria">Cancelar</button>
                    <button type="submit" class="btn btn-primary">Guardar Categoría</button>
                </div>
            </form>
        </div>
    `;

    const modal = document.getElementById('modal-categoria');
    modal.innerHTML = html;
    modal.classList.add('active');

    document.getElementById('btn-cancelar-categoria').addEventListener('click', () => {
        modal.classList.remove('active');
    });

    document.getElementById('form-categoria').addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = document.getElementById('cat-nombre').value;

        try {
            const nuevaCategoria = crearCategoria(nombre);
            showToast(`Categoría "${nuevaCategoria}" agregada exitosamente`);
            modal.classList.remove('active');
            renderizarConfiguracion();
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

// ═══════════════════════════════════════════════════════════════
// ESCANEO RÁPIDO
// ═══════════════════════════════════════════════════════════════

function renderizarEscaneo() {
    const html = `
        <div class="table-container">
            <div class="table-header">📱 ESCANEO RÁPIDO DE PRODUCTOS</div>
            <div style="padding: var(--space-lg);">
                <div id="scanner-status" style="padding: var(--space-md); background: var(--color-bg-1); border-radius: var(--radius-base); margin-bottom: var(--space-md); text-align: center;">
                    📱 Presiona "Abrir Cámara" para comenzar o ingresa el SKU manualmente
                </div>

                <div style="text-align: center; margin-bottom: var(--space-lg);">
                    <button class="btn btn-primary" id="btn-iniciar-camara" onclick="iniciarEscaneo()">📷 Abrir Cámara</button>
                    <button class="btn btn-danger" id="btn-detener-camara" onclick="detenerEscaneo()" style="display: none;">⏹️ Detener Cámara</button>
                </div>

                <div id="qr-video-container" style="display: none; text-align: center; margin-bottom: var(--space-lg);">
                    <video id="qr-video" width="100%" style="max-width: 600px; border: 3px solid var(--color-primary); border-radius: var(--radius-base);"></video>
                </div>

                <div style="background: var(--color-background); padding: var(--space-lg); border-radius: var(--radius-base); margin-bottom: var(--space-md);">
                    <h4>🔍 Búsqueda Manual por SKU</h4>
                    <div style="display: flex; gap: var(--space-md); margin-top: var(--space-md);">
                        <input type="text" id="qr-sku-manual" class="form-input" placeholder="Ingresa el SKU del producto..." style="flex: 1;">
                        <button class="btn btn-primary" onclick="procesarQRManual()">Buscar</button>
                    </div>
                </div>

                <div id="qr-resultado" style="display: none;"></div>

                <div id="qr-movimiento-form" style="display: none; background: var(--color-surface); padding: var(--space-lg); border-radius: var(--radius-base); border: 2px solid var(--color-primary);">
                    <h4>📦 REGISTRAR MOVIMIENTO RÁPIDO</h4>
                    <form id="form-movimiento-qr" onsubmit="registrarMovimientoQR(event)">
                        <input type="hidden" id="mov-producto-qr">
                        <div class="form-group">
                            <label class="form-label">Tipo *</label>
                            <select class="form-input" id="mov-tipo-qr" required>
                                <option value="">Seleccione...</option>
                                <option value="Entrada">Entrada</option>
                                <option value="Salida">Salida</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Cantidad *</label>
                            <input type="number" class="form-input" id="mov-cantidad-qr" min="1" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Motivo *</label>
                            <select class="form-input" id="mov-motivo-qr" required>
                                <option value="">Seleccione...</option>
                                <option value="Compra">Compra</option>
                                <option value="Venta">Venta</option>
                                <option value="Ajuste">Ajuste</option>
                                <option value="Devolución">Devolución</option>
                            </select>
                        </div>
                        <button type="submit" class="btn btn-success" style="width: 100%;">✓ REGISTRAR MOVIMIENTO</button>
                    </form>
                </div>
            </div>
        </div>
    `;

    document.getElementById('escaneo').innerHTML = html;
}

// ═══════════════════════════════════════════════════════════════
// ANÁLISIS ABC
// ═══════════════════════════════════════════════════════════════

let filtroABCActivo = 'TODOS';

function renderizarABC(filtro = 'TODOS') {
    filtroABCActivo = filtro;
    const productosClasificados = calcularClasesABC();
    const totales = calcularTotalesPorClase();
    
    let productosFiltrados = productosClasificados;
    if (filtro !== 'TODOS') {
        productosFiltrados = productosClasificados.filter(p => p.claseABC === filtro);
    }

    const html = `
        <div class="table-container">
            <div class="table-header">📊 CLASIFICACIÓN ABC - ANÁLISIS DE PARETO</div>
            <div style="padding: var(--space-lg);">
                <div class="cards-grid" style="margin-bottom: var(--space-lg);">
                    <div class="card" style="border-left: 4px solid #dc2626;">
                        <div class="card-title">🔴 CLASE A - CRÍTICOS</div>
                        <div class="card-value">${totales.A.productos} productos</div>
                        <div style="font-size: 0.875rem; color: var(--color-text-secondary); margin-top: var(--space-sm);">
                            ${formatCurrency(totales.A.valor)} (${totales.A.porcentajeValor}% del valor)
                        </div>
                    </div>
                    <div class="card" style="border-left: 4px solid #eab308;">
                        <div class="card-title">🟡 CLASE B - IMPORTANTES</div>
                        <div class="card-value">${totales.B.productos} productos</div>
                        <div style="font-size: 0.875rem; color: var(--color-text-secondary); margin-top: var(--space-sm);">
                            ${formatCurrency(totales.B.valor)} (${totales.B.porcentajeValor}% del valor)
                        </div>
                    </div>
                    <div class="card" style="border-left: 4px solid #3b82f6;">
                        <div class="card-title">🔵 CLASE C - MENORES</div>
                        <div class="card-value">${totales.C.productos} productos</div>
                        <div style="font-size: 0.875rem; color: var(--color-text-secondary); margin-top: var(--space-sm);">
                            ${formatCurrency(totales.C.valor)} (${totales.C.porcentajeValor}% del valor)
                        </div>
                    </div>
                </div>

                <div class="filter-buttons" style="margin-bottom: var(--space-lg);">
                    <button class="filter-btn ${filtro === 'TODOS' ? 'active' : ''}" onclick="renderizarABC('TODOS')">TODOS</button>
                    <button class="filter-btn ${filtro === 'A' ? 'active' : ''}" onclick="renderizarABC('A')">🔴 CLASE A</button>
                    <button class="filter-btn ${filtro === 'B' ? 'active' : ''}" onclick="renderizarABC('B')">🟡 CLASE B</button>
                    <button class="filter-btn ${filtro === 'C' ? 'active' : ''}" onclick="renderizarABC('C')">🔵 CLASE C</button>
                </div>
            </div>
        </div>

        <div class="table-container">
            <div class="table-header">📈 Análisis Detallado por Producto</div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>ABC</th>
                            <th>SKU</th>
                            <th>Nombre</th>
                            <th>Valor Total</th>
                            <th>% Valor</th>
                            <th>% Acum</th>
                            <th>Rotación 30d</th>
                            <th>Estrategia</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${productosFiltrados.length === 0 ? 
                            '<tr><td colspan="8" class="empty-state">No hay productos en esta clase</td></tr>' :
                            productosFiltrados.map(p => {
                                const estilo = obtenerEstiloClase(p.claseABC);
                                const estrategia = obtenerEstrategiaParaClase(p.claseABC);
                                const porcentajeIndividual = (p.valorTotal / (totales.A.valor + totales.B.valor + totales.C.valor)) * 100;
                                return `
                                    <tr>
                                        <td><span style="color: ${estilo.color}; font-weight: 600;">${estilo.icono} ${p.claseABC}</span></td>
                                        <td>${p.sku}</td>
                                        <td>${p.nombre}</td>
                                        <td><strong>${formatCurrency(p.valorTotal)}</strong></td>
                                        <td>${Math.round(porcentajeIndividual * 100) / 100}%</td>
                                        <td>${p.percentilValor}%</td>
                                        <td>${p.rotacionUltimos30Dias}</td>
                                        <td style="font-size: 0.8rem;">${estrategia.titulo}</td>
                                    </tr>
                                `;
                            }).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>

        ${filtro !== 'TODOS' ? `
            <div class="table-container" style="margin-top: var(--space-lg);">
                <div class="table-header">🎯 Estrategia Recomendada - ${obtenerEstrategiaParaClase(filtro).titulo}</div>
                <div style="padding: var(--space-lg);">
                    ${obtenerEstrategiaParaClase(filtro).acciones.map(accion => `
                        <div style="padding: var(--space-sm); margin-bottom: var(--space-sm); background: var(--color-background); border-radius: var(--radius-base);">
                            ${accion}
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : ''}
    `;

    document.getElementById('abc').innerHTML = html;
}

// ═══════════════════════════════════════════════════════════════
// HISTORIAL DE PRECIOS
// ═══════════════════════════════════════════════════════════════

function renderizarHistorialPrecios() {
    const productos = obtenerProductos();
    
    if (productos.length === 0) {
        document.getElementById('precios').innerHTML = '<div class="empty-state">No hay productos registrados</div>';
        return;
    }

    const primerProducto = productos[0];
    renderizarDetallePrecios(primerProducto.id);
}

function renderizarDetallePrecios(productoId) {
    const productos = obtenerProductos();
    const producto = obtenerProductoPorId(productoId);
    
    if (!producto) return;

    const historial = obtenerHistorialPrecios(productoId);
    const analisis = obtenerAnalisisRentabilidad(productoId);

    const html = `
        <div class="table-container">
            <div class="table-header">💰 HISTORIAL DE PRECIOS</div>
            <div style="padding: var(--space-lg);">
                <div class="form-group">
                    <label class="form-label">Seleccionar Producto:</label>
                    <select class="form-input" id="precio-producto-select" onchange="renderizarDetallePrecios(this.value)">
                        ${productos.map(p => `
                            <option value="${p.id}" ${p.id === productoId ? 'selected' : ''}>
                                ${p.sku} - ${p.nombre}
                            </option>
                        `).join('')}
                    </select>
                </div>
            </div>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-title">Precio Original</div>
                <div class="stat-value">${formatCurrency(analisis.precioOriginal)}</div>
            </div>
            <div class="stat-card">
                <div class="stat-title">Precio Actual</div>
                <div class="stat-value">${formatCurrency(analisis.precioActual)}</div>
            </div>
            <div class="stat-card">
                <div class="stat-title">Incremento Total</div>
                <div class="stat-value" style="color: ${analisis.incrementoTotal >= 0 ? '#ef4444' : '#10b981'};">
                    ${analisis.incrementoTotal >= 0 ? '+' : ''}${formatCurrency(analisis.incrementoTotal)}
                    <div style="font-size: 0.875rem;">(${analisis.variacionPorcentaje >= 0 ? '+' : ''}${analisis.variacionPorcentaje}%)</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-title">Tendencia</div>
                <div class="stat-value" style="font-size: 1.25rem;">
                    ${analisis.tendencia === 'AL ALZA' ? '📈' : analisis.tendencia === 'A LA BAJA' ? '📉' : '➡️'}
                    ${analisis.tendencia}
                </div>
            </div>
        </div>

        <div class="table-container">
            <div class="table-header">📅 Historial de Cambios</div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Precio Anterior</th>
                            <th>Precio Nuevo</th>
                            <th>Cambio</th>
                            <th>% Cambio</th>
                            <th>Motivo</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${historial.length === 0 ? 
                            '<tr><td colspan="6" class="empty-state">No hay cambios de precio registrados</td></tr>' :
                            historial.map(h => {
                                const cambio = h.precioNuevo - h.precioAnterior;
                                const colorCambio = cambio > 0 ? '#ef4444' : cambio < 0 ? '#10b981' : '#6b7280';
                                return `
                                    <tr>
                                        <td>${formatDate(h.fecha)}</td>
                                        <td>${formatCurrency(h.precioAnterior)}</td>
                                        <td><strong>${formatCurrency(h.precioNuevo)}</strong></td>
                                        <td style="color: ${colorCambio};">
                                            ${cambio >= 0 ? '+' : ''}${formatCurrency(cambio)}
                                        </td>
                                        <td style="color: ${colorCambio}; font-weight: 600;">
                                            ${h.variacion >= 0 ? '+' : ''}${h.variacion}%
                                        </td>
                                        <td>${h.motivo}</td>
                                    </tr>
                                `;
                            }).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>

        <div class="table-container">
            <div class="table-header">📊 ANÁLISIS DE RENTABILIDAD</div>
            <div style="padding: var(--space-lg);">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: var(--space-md);">
                    <div style="background: var(--color-background); padding: var(--space-md); border-radius: var(--radius-base);">
                        <strong>Últimos 30 días:</strong><br>
                        <span style="color: ${analisis.var30dias >= 0 ? '#ef4444' : '#10b981'}; font-size: 1.25rem; font-weight: 600;">
                            ${analisis.var30dias >= 0 ? '+' : ''}${analisis.var30dias}%
                        </span>
                    </div>
                    <div style="background: var(--color-background); padding: var(--space-md); border-radius: var(--radius-base);">
                        <strong>Últimos 90 días:</strong><br>
                        <span style="color: ${analisis.var90dias >= 0 ? '#ef4444' : '#10b981'}; font-size: 1.25rem; font-weight: 600;">
                            ${analisis.var90dias >= 0 ? '+' : ''}${analisis.var90dias}%
                        </span>
                    </div>
                    <div style="background: var(--color-background); padding: var(--space-md); border-radius: var(--radius-base);">
                        <strong>Últimos 365 días:</strong><br>
                        <span style="color: ${analisis.var365dias >= 0 ? '#ef4444' : '#10b981'}; font-size: 1.25rem; font-weight: 600;">
                            ${analisis.var365dias >= 0 ? '+' : ''}${analisis.var365dias}%
                        </span>
                    </div>
                    <div style="background: var(--color-background); padding: var(--space-md); border-radius: var(--radius-base);">
                        <strong>Promedio mensual:</strong><br>
                        <span style="font-size: 1.25rem; font-weight: 600;">
                            ${analisis.promedioMensual >= 0 ? '+' : ''}${formatCurrency(analisis.promedioMensual)}
                        </span>
                    </div>
                </div>
                
                <div style="margin-top: var(--space-lg); padding: var(--space-md); background: var(--color-bg-1); border-radius: var(--radius-base); border-left: 4px solid var(--color-primary);">
                    <strong>Recomendación:</strong><br>
                    ${analisis.recomendacion}
                </div>
            </div>
        </div>
    `;

    document.getElementById('precios').innerHTML = html;
}

// ═══════════════════════════════════════════════════════════════
// ALMACENES - FASE 3
// ═══════════════════════════════════════════════════════════════

function renderizarAlmacenes() {
    const almacenes = obtenerAlmacenes();
    
    const html = `
        <div class="toolbar" style="margin-bottom: var(--space-lg);">
            <button class="btn btn-success" onclick="mostrarModalNuevoAlmacen()">+ NUEVO ALMACÉN</button>
        </div>
        
        <div class="cards-grid">
            ${almacenes.map(a => {
                const stats = obtenerStockTotalAlmacen(a.id);
                const capacidad = calcularCapacidadUtilizada(a.id);
                return `
                    <div class="card">
                        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: var(--space-sm);">
                            <h3 style="font-size: 1rem; margin: 0;">${a.nombre}</h3>
                            <span class="almacen-status-${a.estado.toLowerCase()}">${a.estado === 'Activo' ? '✓' : '✗'}</span>
                        </div>
                        <p style="color: var(--color-text-secondary); font-size: 0.875rem; margin-bottom: var(--space-md);">
                            📍 ${a.ciudad}<br>
                            👤 ${a.gerente}
                        </p>
                        <div style="margin-bottom: var(--space-sm);">
                            <div style="display: flex; justify-content: space-between; font-size: 0.75rem; margin-bottom: 4px;">
                                <span>Capacidad</span>
                                <span><strong>${capacidad}%</strong></span>
                            </div>
                            <div class="capacity-bar">
                                <div class="capacity-fill" style="width: ${capacidad}%;"></div>
                            </div>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-sm); font-size: 0.75rem; margin-top: var(--space-md);">
                            <div>
                                <div style="color: var(--color-text-secondary);">SKUs</div>
                                <strong>${stats.totalSkus}</strong>
                            </div>
                            <div>
                                <div style="color: var(--color-text-secondary);">Unidades</div>
                                <strong>${stats.totalUnidades}</strong>
                            </div>
                            <div>
                                <div style="color: var(--color-text-secondary);">Valor</div>
                                <strong>${formatCurrency(stats.valorTotal)}</strong>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
        
        <div class="table-container" style="margin-top: var(--space-lg);">
            <div class="table-header">📍 ALMACENES DETALLADOS</div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Nombre</th>
                            <th>Ciudad</th>
                            <th>Gerente</th>
                            <th>Capacidad</th>
                            <th>Disponible</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${almacenes.map(a => `
                            <tr>
                                <td><strong>${a.nombre}</strong></td>
                                <td>${a.ciudad}</td>
                                <td>${a.gerente}</td>
                                <td>${a.capacidad} kg</td>
                                <td>${a.espacioDisponible} kg</td>
                                <td><span class="almacen-status-${a.estado.toLowerCase()}">${a.estado}</span></td>
                                <td>
                                    <button class="btn btn-primary btn-sm" onclick="verDetalleAlmacen('${a.id}')">Ver</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    document.getElementById('almacenes').innerHTML = html;
}

function mostrarModalNuevoAlmacen() {
    showToast('Funcionalidad en desarrollo - Versión demo', 'error');
}

function verDetalleAlmacen(almacenId) {
    const almacen = obtenerAlmacenPorId(almacenId);
    if (!almacen) return;
    
    const stats = obtenerStockTotalAlmacen(almacenId);
    const capacidad = calcularCapacidadUtilizada(almacenId);
    
    showToast(`${almacen.nombre}: ${stats.totalSkus} SKUs, ${stats.totalUnidades} unidades, ${formatCurrency(stats.valorTotal)}`);
}

// ═══════════════════════════════════════════════════════════════
// LOTES - FASE 3
// ═══════════════════════════════════════════════════════════════

function renderizarLotes() {
    const productos = obtenerProductos();
    const todosLotes = [];
    
    productos.forEach(p => {
        const lotes = obtenerLotesDeProducto(p.id);
        lotes.forEach(l => {
            todosLotes.push({
                ...l,
                producto: p
            });
        });
    });
    
    const lotesVigentes = todosLotes.filter(l => l.estado === 'VIGENTE' && l.diasParaVencer > 30);
    const lotesProximos = todosLotes.filter(l => l.diasParaVencer >= 7 && l.diasParaVencer <= 30);
    const lotesCriticos = todosLotes.filter(l => l.diasParaVencer >= 0 && l.diasParaVencer < 7);
    const lotesVencidos = todosLotes.filter(l => l.diasParaVencer < 0);
    
    const html = `
        <div class="alert-summary-grid" style="margin-bottom: var(--space-lg);">
            <div class="alert-summary-card">
                <div class="alert-summary-icon">✓</div>
                <div class="alert-summary-count" style="color: #10b981;">${lotesVigentes.length}</div>
                <div class="alert-summary-label">VIGENTES</div>
            </div>
            <div class="alert-summary-card">
                <div class="alert-summary-icon">⚠️</div>
                <div class="alert-summary-count" style="color: #f59e0b;">${lotesProximos.length}</div>
                <div class="alert-summary-label">PRÓXIMOS</div>
            </div>
            <div class="alert-summary-card">
                <div class="alert-summary-icon">🔴</div>
                <div class="alert-summary-count" style="color: #ef4444;">${lotesCriticos.length}</div>
                <div class="alert-summary-label">CRÍTICOS</div>
            </div>
            <div class="alert-summary-card">
                <div class="alert-summary-icon">❌</div>
                <div class="alert-summary-count" style="color: #6b7280;">${lotesVencidos.length}</div>
                <div class="alert-summary-label">VENCIDOS</div>
            </div>
        </div>
        
        ${lotesCriticos.length > 0 ? `
            <div class="table-container" style="margin-bottom: var(--space-lg); border: 2px solid var(--color-danger);">
                <div class="table-header" style="background: var(--color-danger); color: white;">🔴 LOTES CRÍTICOS (Vencen en menos de 7 días)</div>
                <div class="table-scroll">
                    <table>
                        <thead>
                            <tr>
                                <th>Producto</th>
                                <th>Lote ID</th>
                                <th>Cantidad</th>
                                <th>Vencimiento</th>
                                <th>Días</th>
                                <th>Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${lotesCriticos.map(l => {
                                const alerta = generarAlertaVencimiento(l);
                                return `
                                    <tr style="background: rgba(239, 68, 68, 0.1);">
                                        <td><strong>${l.producto.nombre}</strong></td>
                                        <td>${l.loteId.substring(0, 12)}...</td>
                                        <td>${l.cantidad} u.</td>
                                        <td>${formatDateShort(l.fechaVencimiento)}</td>
                                        <td class="lote-critico">${alerta.icono} ${l.diasParaVencer} días</td>
                                        <td>${alerta.accion}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        ` : ''}
        
        <div class="table-container">
            <div class="table-header">📅 TODOS LOS LOTES</div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Lote ID</th>
                            <th>Cant.</th>
                            <th>Ingreso</th>
                            <th>Vencimiento</th>
                            <th>Días</th>
                            <th>Estado</th>
                            <th>Proveedor</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${todosLotes.length === 0 ? 
                            '<tr><td colspan="8" class="empty-state">No hay lotes registrados</td></tr>' :
                            todosLotes.sort((a, b) => a.diasParaVencer - b.diasParaVencer).map(l => {
                                const alerta = generarAlertaVencimiento(l);
                                return `
                                    <tr>
                                        <td>${l.producto.nombre}</td>
                                        <td style="font-family: monospace; font-size: 0.8rem;">${l.loteId.substring(0, 15)}...</td>
                                        <td>${l.cantidad}</td>
                                        <td>${formatDateShort(l.fechaIngreso)}</td>
                                        <td>${formatDateShort(l.fechaVencimiento)}</td>
                                        <td class="lote-${l.diasParaVencer < 0 ? 'vencido' : l.diasParaVencer < 7 ? 'critico' : l.diasParaVencer < 30 ? 'proximo' : 'vigente'}">
                                            ${alerta.icono} ${l.diasParaVencer} días
                                        </td>
                                        <td><span class="lote-${l.estado.toLowerCase().replace('_', '-')}">${l.estado}</span></td>
                                        <td>${l.proveedor || 'N/A'}</td>
                                    </tr>
                                `;
                            }).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    document.getElementById('lotes').innerHTML = html;
}

// ═══════════════════════════════════════════════════════════════
// USUARIOS - FASE 3
// ═══════════════════════════════════════════════════════════════

function renderizarUsuarios() {
    const usuarios = obtenerUsuarios();
    
    const html = `
        <div class="toolbar" style="margin-bottom: var(--space-lg);">
            <button class="btn btn-success" onclick="mostrarModalNuevoUsuario()">+ NUEVO USUARIO</button>
        </div>
        
        <div class="table-container">
            <div class="table-header">👥 GESTIÓN DE USUARIOS</div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Nombre</th>
                            <th>Email</th>
                            <th>Rol</th>
                            <th>Almacenes</th>
                            <th>Último Acceso</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${usuarios.map(u => `
                            <tr>
                                <td><strong>${u.nombre}</strong></td>
                                <td>${u.email}</td>
                                <td><span class="rol-badge rol-${u.rol}">${obtenerNombreRol(u.rol)}</span></td>
                                <td>${u.almacenesAsignados.length} almacen${u.almacenesAsignados.length !== 1 ? 'es' : ''}</td>
                                <td>${u.fechaUltimoAcceso ? formatTime(u.fechaUltimoAcceso) : 'Nunca'}</td>
                                <td><span class="almacen-status-${u.estado.toLowerCase()}">${u.estado}</span></td>
                                <td>
                                    <button class="btn btn-primary btn-sm" onclick="verDetalleUsuario('${u.id}')">Ver</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    document.getElementById('usuarios').innerHTML = html;
}

function mostrarModalNuevoUsuario() {
    showToast('Funcionalidad en desarrollo - Versión demo', 'error');
}

function verDetalleUsuario(usuarioId) {
    const usuario = obtenerUsuarioPorId(usuarioId);
    if (!usuario) return;
    
    showToast(`${usuario.nombre} - ${obtenerNombreRol(usuario.rol)}`);
}

// ═══════════════════════════════════════════════════════════════
// AUDITORÍA - FASE 3
// ═══════════════════════════════════════════════════════════════

function renderizarAuditoriaPestana() {
    const registros = obtenerHistorialAuditoria();
    const ultimos50 = registros.slice(0, 50);
    
    const html = `
        <div class="table-container">
            <div class="table-header">📋 HISTORIAL DE AUDITORÍA (Últimas 50 acciones)</div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Hora</th>
                            <th>Usuario</th>
                            <th>Acción</th>
                            <th>Descripción</th>
                            <th>Resultado</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${ultimos50.length === 0 ? 
                            '<tr><td colspan="6" class="empty-state">No hay registros de auditoría</td></tr>' :
                            ultimos50.map(r => `
                                <tr>
                                    <td>${formatDate(r.timestamp)}</td>
                                    <td>${formatTime(r.timestamp)}</td>
                                    <td>${r.nombreUsuario}</td>
                                    <td style="font-family: monospace; font-size: 0.8rem;">${r.accion}</td>
                                    <td>${r.descripcion}</td>
                                    <td><span class="${r.resultado === 'EXITOSO' ? 'status-ok' : 'status-critical'}">${r.resultado}</span></td>
                                </tr>
                            `).join('')
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    document.getElementById('auditoria').innerHTML = html;
}

let categoriaToDelete = null;

function confirmarEliminarCategoria(nombre) {
    const categorias = obtenerCategorias();
    if (!categorias.includes(nombre)) {
        showToast('Categoría no encontrada', 'error');
        return;
    }

    const count = obtenerCantidadProductosPorCategoria(nombre);
    if (count > 0) {
        showToast(`No se puede eliminar. ${count} producto(s) usan esta categoría. Debes eliminar primero los productos.`, 'error');
        return;
    }

    categoriaToDelete = nombre;

    const html = `
        <div class="modal-content" style="max-width: 450px;">
            <div class="modal-header" style="color: var(--color-danger); display: flex; align-items: center; gap: 10px;">
                <span style="font-size: 1.5rem;">⚠️</span>
                <span>Confirmar Eliminación de Categoría</span>
            </div>
            <div style="margin: var(--space-lg) 0;">
                <p style="margin-bottom: var(--space-md); font-size: 1rem;">
                    ¿Está seguro de eliminar la categoría <strong>"${nombre}"</strong>?
                </p>
                <p style="color: var(--color-text-secondary);">
                    Esta acción no se puede deshacer.
                </p>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="btn-cancelar-eliminar-categoria">CANCELAR</button>
                <button type="button" class="btn btn-danger" id="btn-confirmar-eliminar-categoria">ELIMINAR</button>
            </div>
        </div>
    `;

    const modal = document.getElementById('modal-confirmar-eliminar-categoria');
    modal.innerHTML = html;
    modal.classList.add('active');

    document.getElementById('btn-cancelar-eliminar-categoria').addEventListener('click', () => {
        modal.classList.remove('active');
        categoriaToDelete = null;
    });

    document.getElementById('btn-confirmar-eliminar-categoria').addEventListener('click', () => {
        if (!categoriaToDelete) return;

        try {
            eliminarCategoria(categoriaToDelete);
            modal.classList.remove('active');
            showToast(`✓ Categoría "${categoriaToDelete}" eliminada exitosamente`);
            renderizarConfiguracion();
            categoriaToDelete = null;
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

function mostrarModalMiniCategoria() {
    const html = `
        <div class="modal-content" style="max-width: 400px;">
            <div class="modal-header">Crear Nueva Categoría</div>
            <form id="form-mini-categoria">
                <div class="form-group">
                    <label class="form-label">Nombre de la Categoría *</label>
                    <input type="text" class="form-input" id="mini-cat-nombre" required maxlength="50" minlength="3" pattern="[A-Za-zÀ-ÿ0-9\\s]+">
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" id="btn-cancelar-mini-categoria">Cancelar</button>
                    <button type="submit" class="btn btn-success">Guardar</button>
                </div>
            </form>
        </div>
    `;

    const modal = document.getElementById('modal-mini-categoria');
    modal.innerHTML = html;
    modal.classList.add('active');

    document.getElementById('btn-cancelar-mini-categoria').addEventListener('click', () => {
        modal.classList.remove('active');
    });

    document.getElementById('form-mini-categoria').addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = document.getElementById('mini-cat-nombre').value;

        try {
            const nuevaCategoria = crearCategoria(nombre);
            showToast(`Categoría "${nuevaCategoria}" creada exitosamente`);
            modal.classList.remove('active');
            
            // Actualizar dropdown en modal de producto
            const prodSelect = document.getElementById('prod-categoria');
            if (prodSelect) {
                const optionNueva = prodSelect.querySelector('option[value="__nueva__"]');
                const newOption = document.createElement('option');
                newOption.value = nuevaCategoria;
                newOption.textContent = nuevaCategoria;
                newOption.selected = true;
                prodSelect.insertBefore(newOption, optionNueva);
            }
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}