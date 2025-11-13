/**
 * ARCHIVO: price-history.js
 * RESPONSABILIDAD: Historial y análisis de precios
 * 
 * Funcionalidades:
 * - Registrar cambios de precio
 * - Obtener historial de precios
 * - Calcular tendencias
 * - Análisis de rentabilidad
 * - Comparación de precios
 */

// Inicializar historial de precios para productos existentes
function inicializarHistorialPrecios() {
    const productos = obtenerProductos();
    
    productos.forEach(p => {
        if (!p.historialPrecios) {
            p.historialPrecios = [{
                fecha: p.fechaCreacion || new Date().toISOString(),
                precioAnterior: p.precioUnitario,
                precioNuevo: p.precioUnitario,
                variacion: 0,
                motivo: 'Creación inicial',
                registradoPor: 'sistema'
            }];
            p.precioOriginal = p.precioUnitario;
        }
    });
}

// Registrar cambio de precio
function registrarCambioPrecio(productoId, precioNuevo, motivo = '') {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) return false;

    const precioAnterior = producto.precioUnitario;
    
    // Solo registrar si hay cambio
    if (precioAnterior === precioNuevo) {
        return true;
    }

    const variacion = ((precioNuevo - precioAnterior) / precioAnterior) * 100;
    
    const registro = {
        fecha: new Date().toISOString(),
        precioAnterior,
        precioNuevo,
        variacion: Math.round(variacion * 100) / 100,
        motivo: motivo || 'Ajuste de precio',
        registradoPor: 'usuario'
    };

    if (!producto.historialPrecios) {
        producto.historialPrecios = [];
    }

    producto.historialPrecios.push(registro);
    
    if (!producto.precioOriginal) {
        producto.precioOriginal = precioAnterior;
    }

    return true;
}

// Obtener historial de precios de un producto
function obtenerHistorialPrecios(productoId) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto || !producto.historialPrecios) {
        return [];
    }

    return producto.historialPrecios
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

// Calcular tendencia de precio
function calcularTendencia(productoId) {
    const historial = obtenerHistorialPrecios(productoId);
    
    if (historial.length < 2) {
        return { tendencia: 'ESTABLE', variacionTotal: 0 };
    }

    const precioActual = historial[0].precioNuevo;
    const precioAntiguo = historial[historial.length - 1].precioAnterior;
    const variacionTotal = ((precioActual - precioAntiguo) / precioAntiguo) * 100;

    let tendencia = 'ESTABLE';
    if (variacionTotal > 5) {
        tendencia = 'AL ALZA';
    } else if (variacionTotal < -5) {
        tendencia = 'A LA BAJA';
    }

    return {
        tendencia,
        variacionTotal: Math.round(variacionTotal * 100) / 100,
        precioInicial: precioAntiguo,
        precioActual
    };
}

// Calcular variación en período específico
function calcularVariacionPeriodo(productoId, dias) {
    const historial = obtenerHistorialPrecios(productoId);
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() - dias);

    const registrosPeriodo = historial.filter(r => 
        new Date(r.fecha) >= fechaLimite
    );

    if (registrosPeriodo.length === 0) {
        return 0;
    }

    const precioActual = registrosPeriodo[0].precioNuevo;
    const precioInicial = registrosPeriodo[registrosPeriodo.length - 1].precioAnterior;
    
    const variacion = precioInicial > 0 
        ? ((precioActual - precioInicial) / precioInicial) * 100 
        : 0;

    return Math.round(variacion * 100) / 100;
}

// Obtener análisis de rentabilidad
function obtenerAnalisisRentabilidad(productoId) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) return null;

    const tendencia = calcularTendencia(productoId);
    const var30dias = calcularVariacionPeriodo(productoId, 30);
    const var90dias = calcularVariacionPeriodo(productoId, 90);
    const var365dias = calcularVariacionPeriodo(productoId, 365);

    const precioOriginal = producto.precioOriginal || producto.precioUnitario;
    const precioActual = producto.precioUnitario;
    const incrementoTotal = precioActual - precioOriginal;
    const variacionPorcentaje = precioOriginal > 0 
        ? ((incrementoTotal / precioOriginal) * 100) 
        : 0;

    // Calcular promedio mensual
    const diasDesdeCreacion = producto.fechaCreacion 
        ? Math.max(1, Math.floor((new Date() - new Date(producto.fechaCreacion)) / (1000 * 60 * 60 * 24)))
        : 30;
    const promedioMensual = (incrementoTotal / diasDesdeCreacion) * 30;

    let recomendacion = '';
    if (tendencia.tendencia === 'AL ALZA') {
        recomendacion = '⚠️ Precio en aumento - Verificar competencia y mantener margen';
    } else if (tendencia.tendencia === 'A LA BAJA') {
        recomendacion = '📉 Precio en descenso - Evaluar estrategia de precios';
    } else {
        recomendacion = '✓ Precio estable - Mantener seguimiento';
    }

    return {
        precioOriginal,
        precioActual,
        incrementoTotal: Math.round(incrementoTotal * 100) / 100,
        variacionPorcentaje: Math.round(variacionPorcentaje * 100) / 100,
        var30dias,
        var90dias,
        var365dias,
        promedioMensual: Math.round(promedioMensual * 100) / 100,
        tendencia: tendencia.tendencia,
        recomendacion
    };
}

// Comparar precios de múltiples productos
function compararProductos(productoIds) {
    const comparacion = [];

    productoIds.forEach(id => {
        const producto = obtenerProductoPorId(id);
        if (!producto) return;

        const tendencia = calcularTendencia(id);
        const analisis = obtenerAnalisisRentabilidad(id);

        comparacion.push({
            id: producto.id,
            sku: producto.sku,
            nombre: producto.nombre,
            precioActual: producto.precioUnitario,
            tendencia: tendencia.tendencia,
            variacionTotal: tendencia.variacionTotal,
            analisis
        });
    });

    return comparacion;
}
