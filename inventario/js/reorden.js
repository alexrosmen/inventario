/**
 * ARCHIVO: reorden.js
 * RESPONSABILIDAD: Sistema de puntos de reorden automático
 * 
 * Funcionalidades:
 * - Calcular demanda diaria
 * - Calcular punto de reorden (ROP)
 * - Calcular cantidad óptima de pedido (EOQ)
 * - Calcular próxima fecha de reorden
 * - Obtener productos que necesitan reorden
 */

// Parámetros globales
const COSTO_POR_ORDEN = 50;
const COSTO_ALMACENAMIENTO_ANUAL = 10;
const DIAS_LABORALES = 250;

// Calcular demanda diaria desde histórico de movimientos
function calcularDemandaDiaria(productoId) {
    const movimientos = obtenerMovimientos();
    const ahora = new Date();
    const hace30Dias = new Date(ahora.getTime() - (30 * 24 * 60 * 60 * 1000));
    
    const movimientosProducto = movimientos.filter(m => 
        m.productoId === productoId && 
        m.tipo === 'Salida' &&
        new Date(m.fechaMovimiento) >= hace30Dias
    );
    
    if (movimientosProducto.length === 0) {
        return 1; // Valor por defecto
    }
    
    const totalSalidas = movimientosProducto.reduce((sum, m) => sum + m.cantidad, 0);
    return totalSalidas / 30;
}

// Calcular punto de reorden (ROP)
function calcularPuntoReorden(producto) {
    const demandaDiaria = producto.demandaDiaria || 1;
    const tiempoEntrega = producto.tiempoEntrega || 7;
    const stockSeguridad = producto.stockSeguridad || 5;
    
    // ROP = (Demanda Diaria × Tiempo Entrega) + Stock Seguridad
    return Math.ceil((demandaDiaria * tiempoEntrega) + stockSeguridad);
}

// Calcular cantidad óptima de pedido (EOQ)
function calcularEOQ(producto) {
    const demandaDiaria = producto.demandaDiaria || 1;
    const demandaAnual = demandaDiaria * DIAS_LABORALES;
    
    // EOQ = √(2 × D × S / H)
    const eoq = Math.sqrt((2 * demandaAnual * COSTO_POR_ORDEN) / COSTO_ALMACENAMIENTO_ANUAL);
    return Math.ceil(eoq);
}

// Calcular próxima fecha de reorden
function calcularProximaFechaReorden(producto) {
    const puntoReorden = calcularPuntoReorden(producto);
    const demandaDiaria = producto.demandaDiaria || 1;
    
    if (producto.cantidad <= puntoReorden) {
        return {
            urgente: true,
            mensaje: `¡ORDENAR AHORA! Stock actual: ${producto.cantidad}, Punto reorden: ${puntoReorden}`,
            dias: 0
        };
    }
    
    const diasHastaReorden = Math.floor((producto.cantidad - puntoReorden) / demandaDiaria);
    const fechaReorden = new Date();
    fechaReorden.setDate(fechaReorden.getDate() + diasHastaReorden);
    
    return {
        urgente: false,
        mensaje: `En ${diasHastaReorden} días (${fechaReorden.toLocaleDateString('es-CO')})`,
        dias: diasHastaReorden,
        fecha: fechaReorden
    };
}

// Obtener productos que necesitan reorden ahora
function obtenerProductosParaReordenar() {
    const productos = obtenerProductos();
    return productos.filter(p => {
        const puntoReorden = calcularPuntoReorden(p);
        return p.cantidad <= puntoReorden;
    }).map(p => ({
        producto: p,
        puntoReorden: calcularPuntoReorden(p),
        eoq: calcularEOQ(p),
        deficit: calcularPuntoReorden(p) - p.cantidad
    }));
}

// Obtener productos próximos a reordenar (en X días)
function obtenerProductosProximoAReordenar(dias = 7) {
    const productos = obtenerProductos();
    return productos.filter(p => {
        const fechaInfo = calcularProximaFechaReorden(p);
        return !fechaInfo.urgente && fechaInfo.dias > 0 && fechaInfo.dias <= dias;
    }).map(p => {
        const fechaInfo = calcularProximaFechaReorden(p);
        return {
            producto: p,
            diasHastaReorden: fechaInfo.dias,
            mensaje: fechaInfo.mensaje
        };
    });
}

// Recalcular parámetros de reorden automáticamente
function recalcularParametrosReorden(productoId) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) return null;
    
    const demandaDiariaCalculada = calcularDemandaDiaria(productoId);
    const puntoReorden = calcularPuntoReorden(producto);
    const eoq = calcularEOQ(producto);
    const proximaFecha = calcularProximaFechaReorden(producto);
    
    return {
        demandaDiariaCalculada,
        puntoReorden,
        eoq,
        proximaFecha
    };
}
