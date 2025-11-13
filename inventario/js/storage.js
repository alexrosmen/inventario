/**
 * ARCHIVO: storage.js
 * RESPONSABILIDAD: Gestión de datos y persistencia en memoria
 * 
 * Este archivo maneja:
 * - Variables globales de datos (productos, movimientos, categorías)
 * - Funciones CRUD para productos
 * - Funciones para movimientos
 * - Gestión de categorías
 * - Cálculos y métricas
 * - Inicialización de datos de ejemplo
 * 
 * IMPORTANTE: Los datos persisten en memoria durante la sesión.
 * No se usa localStorage debido a restricciones del entorno sandboxed.
 */

// Variables globales de datos
let productos = [];
let movimientos = [];
let categorias = [];
let almacenActivo = ''; // Almacén seleccionado en el filtro

// Utility: Generate UUID
function generateId() {
    return Math.random().toString(36).substr(2, 9) + Date.now();
}

// ═══════════════════════════════════════════════════════════
// INICIALIZACIÓN DE DATOS
// ═══════════════════════════════════════════════════════════

function cargarDatos() {
    // Inicializar usuarios y permisos
    inicializarUsuarios();
    
    // Inicializar almacenes
    inicializarAlmacenes();
    
    // Inicializar categorías
    if (categorias.length === 0) {
        categorias = ["Electrónica", "Textiles", "Alimentos", "Otros"];
    }

    // Inicializar productos de ejemplo
    if (productos.length === 0) {
        productos = [
            {
                id: 'prod_001',
                sku: 'LAPTOP-001',
                nombre: 'Laptop Dell XPS 13',
                categoria: 'Electrónica',
                cantidad: 15,
                precioUnitario: 1200.00,
                stockMinimo: 10,
                stockMaximo: 50,
                stockSeguridad: 5,
                demandaDiaria: 2.0,
                tiempoEntrega: 7,
                frecuenciaReorden: 'SEMANAL',
                fechaCreacion: new Date('2025-11-01T10:00:00').toISOString(),
                fechaActualizacion: new Date('2025-11-01T10:00:00').toISOString(),
                precioOriginal: 1000.00,
                tieneVencimiento: false,
                metodoVencimiento: "FIFO",
                diasAlertaVencimiento: 30,
                stockPorAlmacen: [
                    {
                        almacenId: "alm_001",
                        cantidad: 15,
                        stockMinimo: 10,
                        stockMaximo: 50,
                        ubicacionFisica: "Estante A-3-5",
                        temperatura: "20°C",
                        humedad: "60%",
                        lotes: []
                    }
                ],
                historialPrecios: [
                    { fecha: '2025-09-01T10:00:00Z', precioAnterior: 1000.00, precioNuevo: 1100.00, variacion: 10.0, motivo: 'Devaluación' },
                    { fecha: '2025-10-15T10:00:00Z', precioAnterior: 1100.00, precioNuevo: 1150.00, variacion: 4.55, motivo: 'Aumento costos' },
                    { fecha: '2025-11-08T10:00:00Z', precioAnterior: 1150.00, precioNuevo: 1200.00, variacion: 4.35, motivo: 'Inflación' }
                ]
            },
            {
                id: 'prod_002',
                sku: 'CAMISA-202',
                nombre: 'Camisa Polo Azul',
                categoria: 'Textiles',
                cantidad: 8,
                precioUnitario: 35.50,
                stockMinimo: 15,
                stockMaximo: 40,
                stockSeguridad: 3,
                demandaDiaria: 3.0,
                tiempoEntrega: 5,
                frecuenciaReorden: 'SEMANAL',
                fechaCreacion: new Date('2025-11-02T11:30:00').toISOString(),
                fechaActualizacion: new Date('2025-11-02T11:30:00').toISOString(),
                precioOriginal: 35.50,
                tieneVencimiento: false,
                metodoVencimiento: "FIFO",
                diasAlertaVencimiento: 30,
                stockPorAlmacen: [
                    {
                        almacenId: "alm_001",
                        cantidad: 8,
                        stockMinimo: 15,
                        stockMaximo: 40,
                        ubicacionFisica: "Estante B-2-3",
                        temperatura: "22°C",
                        humedad: "55%",
                        lotes: []
                    }
                ],
                historialPrecios: [
                    { fecha: '2025-11-08T11:30:00Z', precioAnterior: 35.50, precioNuevo: 35.50, variacion: 0, motivo: 'Sin cambio' }
                ]
            },
            {
                id: 'prod_003',
                sku: 'CAFE-450',
                nombre: 'Café Colombiano Premium 500g',
                categoria: 'Alimentos',
                cantidad: 45,
                precioUnitario: 12.99,
                stockMinimo: 20,
                stockMaximo: 100,
                stockSeguridad: 10,
                demandaDiaria: 1.5,
                tiempoEntrega: 3,
                frecuenciaReorden: 'SEMANAL',
                fechaCreacion: new Date('2025-11-03T09:15:00').toISOString(),
                fechaActualizacion: new Date('2025-11-03T09:15:00').toISOString(),
                precioOriginal: 12.00,
                tieneVencimiento: true,
                metodoVencimiento: "FEFO",
                diasAlertaVencimiento: 30,
                stockPorAlmacen: [
                    {
                        almacenId: "alm_001",
                        cantidad: 45,
                        stockMinimo: 20,
                        stockMaximo: 100,
                        ubicacionFisica: "Estante C-1-2",
                        temperatura: "18°C",
                        humedad: "50%",
                        lotes: [
                            {
                                loteId: "LOTE-2025-001",
                                cantidad: 30,
                                fechaIngreso: "2025-10-15",
                                fechaVencimiento: "2026-07-15",
                                fechaManufactura: "2025-10-01",
                                proveedor: "Proveedor A",
                                numeroLote: "PROV-2025-4521",
                                costo: 12.50,
                                estado: "VIGENTE",
                                ubicacionFisica: "Estante C-1-2",
                                observaciones: ""
                            },
                            {
                                loteId: "LOTE-2025-002",
                                cantidad: 15,
                                fechaIngreso: "2025-11-01",
                                fechaVencimiento: "2025-12-15",
                                fechaManufactura: "2025-10-20",
                                proveedor: "Proveedor B",
                                numeroLote: "PROV-2025-4892",
                                costo: 12.99,
                                estado: "VIGENTE",
                                ubicacionFisica: "Estante C-1-3",
                                observaciones: ""
                            }
                        ]
                    }
                ],
                historialPrecios: [
                    { fecha: '2025-09-01T09:15:00Z', precioAnterior: 12.00, precioNuevo: 12.50, variacion: 4.17, motivo: 'Cosecha baja' },
                    { fecha: '2025-10-01T09:15:00Z', precioAnterior: 12.50, precioNuevo: 12.99, variacion: 3.92, motivo: 'Ajuste de mercado' },
                    { fecha: '2025-11-08T09:15:00Z', precioAnterior: 12.99, precioNuevo: 12.99, variacion: 0, motivo: 'Sin cambio' }
                ]
            },
            {
                id: 'prod_004',
                sku: 'MOUSE-099',
                nombre: 'Mouse Inalámbrico Logitech',
                categoria: 'Electrónica',
                cantidad: 5,
                precioUnitario: 28.00,
                stockMinimo: 8,
                stockMaximo: 30,
                stockSeguridad: 2,
                demandaDiaria: 2.0,
                tiempoEntrega: 10,
                frecuenciaReorden: 'SEMANAL',
                fechaCreacion: new Date('2025-11-03T14:20:00').toISOString(),
                fechaActualizacion: new Date('2025-11-03T14:20:00').toISOString(),
                precioOriginal: 28.00,
                tieneVencimiento: false,
                metodoVencimiento: "FIFO",
                diasAlertaVencimiento: 30,
                stockPorAlmacen: [
                    {
                        almacenId: "alm_002",
                        cantidad: 5,
                        stockMinimo: 8,
                        stockMaximo: 30,
                        ubicacionFisica: "Estante D-1-1",
                        temperatura: "N/A",
                        humedad: "N/A",
                        lotes: []
                    }
                ],
                historialPrecios: [
                    { fecha: '2025-09-01T14:20:00Z', precioAnterior: 28.00, precioNuevo: 27.50, variacion: -1.79, motivo: 'Promoción' },
                    { fecha: '2025-10-01T14:20:00Z', precioAnterior: 27.50, precioNuevo: 28.00, variacion: 1.82, motivo: 'Aumento proveedor' },
                    { fecha: '2025-11-08T14:20:00Z', precioAnterior: 28.00, precioNuevo: 28.00, variacion: 0, motivo: 'Estable' }
                ]
            },
            {
                id: 'prod_005',
                sku: 'ESCRITORIO-300',
                nombre: 'Escritorio de Oficina',
                categoria: 'Otros',
                cantidad: 120,
                precioUnitario: 250.00,
                stockMinimo: 5,
                stockMaximo: 25,
                stockSeguridad: 2,
                demandaDiaria: 0.5,
                tiempoEntrega: 14,
                frecuenciaReorden: 'MENSUAL',
                fechaCreacion: new Date('2025-11-04T08:45:00').toISOString(),
                fechaActualizacion: new Date('2025-11-04T08:45:00').toISOString(),
                precioOriginal: 220.00,
                tieneVencimiento: false,
                metodoVencimiento: "FIFO",
                diasAlertaVencimiento: 30,
                stockPorAlmacen: [
                    {
                        almacenId: "alm_001",
                        cantidad: 120,
                        stockMinimo: 5,
                        stockMaximo: 25,
                        ubicacionFisica: "Estante E-1-1",
                        temperatura: "N/A",
                        humedad: "N/A",
                        lotes: []
                    }
                ],
                historialPrecios: [
                    { fecha: '2025-08-01T08:45:00Z', precioAnterior: 220.00, precioNuevo: 250.00, variacion: 13.64, motivo: 'Madera importada más cara' },
                    { fecha: '2025-11-08T08:45:00Z', precioAnterior: 250.00, precioNuevo: 250.00, variacion: 0, motivo: 'Estable' }
                ]
            }
        ];

        // Inicializar movimientos de ejemplo
        movimientos = [
            {
                id: 'mov_001',
                productoId: 'prod_001',
                tipo: 'Entrada',
                cantidad: 20,
                motivo: 'Compra',
                fechaMovimiento: new Date('2025-11-01T10:30:00').toISOString(),
                stockAnterior: 0,
                stockResultante: 20,
                fechaRegistro: new Date('2025-11-01T10:30:00').toISOString()
            },
            {
                id: 'mov_002',
                productoId: 'prod_002',
                tipo: 'Salida',
                cantidad: 7,
                motivo: 'Venta',
                fechaMovimiento: new Date('2025-11-02T15:45:00').toISOString(),
                stockAnterior: 15,
                stockResultante: 8,
                fechaRegistro: new Date('2025-11-02T15:45:00').toISOString()
            },
            {
                id: 'mov_003',
                productoId: 'prod_003',
                tipo: 'Entrada',
                cantidad: 30,
                motivo: 'Compra',
                fechaMovimiento: new Date('2025-11-03T09:20:00').toISOString(),
                stockAnterior: 15,
                stockResultante: 45,
                fechaRegistro: new Date('2025-11-03T09:20:00').toISOString()
            }
        ];
    }
}

// ═══════════════════════════════════════════════════════════
// PRODUCTOS - CRUD
// ═══════════════════════════════════════════════════════════

function obtenerProductos() {
    return productos;
}

function obtenerProductoPorId(id) {
    return productos.find(p => p.id === id);
}

function crearProducto(datos) {
    const now = new Date().toISOString();
    const nuevoProducto = {
        id: generateId(),
        ...datos,
        fechaCreacion: now,
        fechaActualizacion: now
    };
    productos.push(nuevoProducto);
    return nuevoProducto;
}

function actualizarProducto(id, datos) {
    const index = productos.findIndex(p => p.id === id);
    if (index !== -1) {
        productos[index] = {
            ...productos[index],
            ...datos,
            fechaActualizacion: new Date().toISOString()
        };
        return true;
    }
    return false;
}

function eliminarProducto(id) {
    const producto = obtenerProductoPorId(id);
    if (!producto) {
        throw new Error('Producto no encontrado');
    }
    
    // Eliminar producto
    productos = productos.filter(p => p.id !== id);
    
    // Eliminar todos los movimientos asociados
    movimientos = movimientos.filter(m => m.productoId !== id);
}

function skuExiste(sku, excludeId = null) {
    return productos.some(p => p.sku === sku && p.id !== excludeId);
}

// ═══════════════════════════════════════════════════════════
// MOVIMIENTOS
// ═══════════════════════════════════════════════════════════

function obtenerMovimientos() {
    return movimientos;
}

function crearMovimiento(datos) {
    const producto = obtenerProductoPorId(datos.productoId);
    if (!producto) return null;

    const stockAnterior = producto.cantidad;
    let stockResultante = stockAnterior;

    if (datos.tipo === 'Entrada') {
        stockResultante = stockAnterior + datos.cantidad;
    } else if (datos.tipo === 'Salida') {
        if (datos.cantidad > stockAnterior) {
            throw new Error(`Stock insuficiente. Stock actual: ${stockAnterior} unidades`);
        }
        stockResultante = stockAnterior - datos.cantidad;
    }

    const now = new Date().toISOString();
    const nuevoMovimiento = {
        id: generateId(),
        ...datos,
        stockAnterior,
        stockResultante,
        fechaRegistro: now
    };

    movimientos.push(nuevoMovimiento);
    actualizarProducto(datos.productoId, { cantidad: stockResultante });

    return { movimiento: nuevoMovimiento, stockAnterior, stockResultante };
}

function eliminarMovimientos() {
    movimientos = [];
}

function eliminarMovimientosDeProducto(productoId) {
    movimientos = movimientos.filter(m => m.productoId !== productoId);
}

// ═══════════════════════════════════════════════════════════
// CATEGORÍAS
// ═══════════════════════════════════════════════════════════

function obtenerCategorias() {
    return categorias;
}

function crearCategoria(nombre) {
    const nombreTrim = nombre.trim();
    
    // Validaciones
    if (nombreTrim.length < 3 || nombreTrim.length > 50) {
        throw new Error('El nombre debe tener entre 3 y 50 caracteres');
    }

    if (!/^[A-Za-zÀ-ÿ0-9\s]+$/.test(nombreTrim)) {
        throw new Error('Solo se permiten letras, números y espacios');
    }

    // Verificar unicidad (case-insensitive)
    if (categorias.some(c => c.toLowerCase() === nombreTrim.toLowerCase())) {
        throw new Error('Esta categoría ya existe');
    }

    // Verificar límite
    if (categorias.length >= 100) {
        throw new Error('Se alcanzó el límite máximo de 100 categorías');
    }

    categorias.push(nombreTrim);
    return nombreTrim;
}

function eliminarCategoria(nombre) {
    const count = obtenerCantidadProductosPorCategoria(nombre);
    if (count > 0) {
        throw new Error(`No se puede eliminar. ${count} producto${count > 1 ? 's usan' : ' usa'} esta categoría`);
    }

    categorias = categorias.filter(c => c !== nombre);
}

function obtenerCantidadProductosPorCategoria(nombre) {
    return productos.filter(p => p.categoria === nombre).length;
}

function categoriaExiste(nombre) {
    return categorias.some(c => c.toLowerCase() === nombre.toLowerCase());
}

// ═══════════════════════════════════════════════════════════
// MÉTRICAS Y CÁLCULOS
// ═══════════════════════════════════════════════════════════

function calcularMetricas() {
    const totalSkus = productos.length;
    const totalUnidades = productos.reduce((sum, p) => sum + p.cantidad, 0);
    const valorTotal = productos.reduce((sum, p) => sum + (p.cantidad * p.precioUnitario), 0);
    
    // Contar alertas usando el sistema de alertas
    let productosAlerta = 0;
    if (typeof contarAlertasPorNivel === 'function') {
        const alertas = contarAlertasPorNivel();
        productosAlerta = alertas.CRITICO + alertas.BAJO + alertas.ATENCION + alertas.EXCESO;
    } else {
        productosAlerta = productos.filter(p => p.cantidad < 10).length;
    }

    return { totalSkus, totalUnidades, valorTotal, productosAlerta };
}

function obtenerProductosStockBajo() {
    return productos
        .filter(p => p.cantidad < 10)
        .sort((a, b) => a.cantidad - b.cantidad);
}

function calcularValorPorCategoria() {
    const valores = {};
    productos.forEach(p => {
        const valor = p.cantidad * p.precioUnitario;
        valores[p.categoria] = (valores[p.categoria] || 0) + valor;
    });
    return valores;
}