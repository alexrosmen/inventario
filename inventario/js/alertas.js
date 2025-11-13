/**
 * ARCHIVO: alertas.js
 * RESPONSABILIDAD: Sistema de alertas de stock
 * 
 * Funcionalidades:
 * - Calcular niveles de alerta por producto
 * - Obtener alertas filtradas
 * - Contar alertas por nivel
 * - Generar acciones sugeridas
 */

// Calcular nivel de alerta para un producto
function calcularNivelAlerta(producto) {
    const cantidad = producto.cantidad;
    const stockMinimo = producto.stockMinimo || 10;
    const stockMaximo = producto.stockMaximo || 50;
    const stockSeguridad = producto.stockSeguridad || 5;

    if (cantidad === 0) {
        return {
            nivel: 'CRITICO',
            color: '#dc2626',
            icono: '🔴',
            mensaje: 'SIN STOCK',
            accion: 'ORDENAR URGENTE'
        };
    }
    
    if (cantidad < stockSeguridad) {
        return {
            nivel: 'CRITICO',
            color: '#dc2626',
            icono: '🔴',
            mensaje: 'Stock crítico',
            accion: 'Ordenar punto de reorden'
        };
    }
    
    if (cantidad < stockMinimo) {
        return {
            nivel: 'BAJO',
            color: '#f59e0b',
            icono: '🟠',
            mensaje: 'Stock bajo',
            accion: 'Considerar reorden'
        };
    }
    
    if (cantidad < (stockMinimo + 5)) {
        return {
            nivel: 'ATENCION',
            color: '#eab308',
            icono: '🟡',
            mensaje: 'Próximo a bajo',
            accion: 'Monitorear'
        };
    }
    
    if (cantidad > stockMaximo) {
        return {
            nivel: 'EXCESO',
            color: '#3b82f6',
            icono: '🔵',
            mensaje: 'Sobrestockeo',
            accion: 'Reducir compras'
        };
    }
    
    return {
        nivel: 'NORMAL',
        color: '#10b981',
        icono: '✓',
        mensaje: 'Stock adecuado',
        accion: 'Mantener'
    };
}

// Obtener todas las alertas activas
function obtenerTodasLasAlertas() {
    const productos = obtenerProductos();
    return productos.map(p => ({
        producto: p,
        alerta: calcularNivelAlerta(p)
    })).filter(item => item.alerta.nivel !== 'NORMAL');
}

// Obtener alertas por nivel específico
function obtenerAlertasPorNivel(nivel) {
    const productos = obtenerProductos();
    return productos.map(p => ({
        producto: p,
        alerta: calcularNivelAlerta(p)
    })).filter(item => item.alerta.nivel === nivel);
}

// Contar alertas por nivel
function contarAlertasPorNivel() {
    const productos = obtenerProductos();
    const contadores = {
        CRITICO: 0,
        BAJO: 0,
        ATENCION: 0,
        NORMAL: 0,
        EXCESO: 0
    };
    
    productos.forEach(p => {
        const alerta = calcularNivelAlerta(p);
        contadores[alerta.nivel]++;
    });
    
    return contadores;
}

// Generar acción sugerida detallada
function generarAccionSugerida(producto) {
    const alerta = calcularNivelAlerta(producto);
    const puntoReorden = calcularPuntoReorden(producto);
    const eoq = calcularEOQ(producto);
    
    if (alerta.nivel === 'CRITICO' || alerta.nivel === 'BAJO') {
        const cantidadOrdenar = Math.max(eoq, puntoReorden - producto.cantidad);
        const diasDuracion = Math.round(cantidadOrdenar / (producto.demandaDiaria || 1));
        return `Ordenar ${cantidadOrdenar} unidades (duración: ${diasDuracion} días)`;
    }
    
    if (alerta.nivel === 'ATENCION') {
        const diasHastaReorden = Math.round((producto.cantidad - puntoReorden) / (producto.demandaDiaria || 1));
        return `Monitorear (próxima semana en ${diasHastaReorden} días)`;
    }
    
    if (alerta.nivel === 'EXCESO') {
        const exceso = producto.cantidad - producto.stockMaximo;
        return `Exceso de ${exceso} unidades - Reducir compras`;
    }
    
    return 'Stock adecuado';
}
