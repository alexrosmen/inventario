/**
 * ARCHIVO: abc-analysis.js
 * RESPONSABILIDAD: Análisis ABC (Pareto 80-20)
 * 
 * Funcionalidades:
 * - Clasificar productos en clases A, B, C
 * - Calcular percentiles de valor
 * - Generar estrategias por clase
 * - Calcular rotación de productos
 */

// Calcular clase ABC para todos los productos
function calcularClasesABC() {
    const productos = obtenerProductos();
    
    if (productos.length === 0) {
        return [];
    }

    // Calcular valor total por producto
    const productosConValor = productos.map(p => ({
        ...p,
        valorTotal: p.cantidad * p.precioUnitario
    }));

    // Ordenar por valor total descendente
    productosConValor.sort((a, b) => b.valorTotal - a.valorTotal);

    // Calcular valor total del inventario
    const valorTotalInventario = productosConValor.reduce((sum, p) => sum + p.valorTotal, 0);

    // Asignar clase ABC
    let valorAcumulado = 0;
    const productosClasificados = productosConValor.map((p, index) => {
        valorAcumulado += p.valorTotal;
        const percentilValor = (valorAcumulado / valorTotalInventario) * 100;
        const percentilProductos = ((index + 1) / productos.length) * 100;

        let claseABC = 'C';
        let importancia = 'MENOR';
        
        if (percentilValor <= 80) {
            claseABC = 'A';
            importancia = 'CRÍTICO';
        } else if (percentilValor <= 95) {
            claseABC = 'B';
            importancia = 'IMPORTANTE';
        }

        return {
            ...p,
            claseABC,
            percentilValor: Math.round(percentilValor * 100) / 100,
            percentilProductos: Math.round(percentilProductos * 100) / 100,
            importancia,
            rotacionUltimos30Dias: calcularRotacion(p.id, 30)
        };
    });

    return productosClasificados;
}

// Calcular rotación de un producto (salidas en X días)
function calcularRotacion(productoId, dias = 30) {
    const movimientos = obtenerMovimientos();
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() - dias);

    const salidas = movimientos.filter(m => 
        m.productoId === productoId && 
        m.tipo === 'Salida' &&
        new Date(m.fechaMovimiento) >= fechaLimite
    );

    return salidas.reduce((sum, m) => sum + m.cantidad, 0);
}

// Obtener productos por clase
function obtenerProductosPorClase(clase) {
    const productosClasificados = calcularClasesABC();
    return productosClasificados.filter(p => p.claseABC === clase);
}

// Calcular totales por clase
function calcularTotalesPorClase() {
    const productosClasificados = calcularClasesABC();
    
    const totales = {
        A: { productos: 0, valor: 0, porcentajeValor: 0, porcentajeProductos: 0 },
        B: { productos: 0, valor: 0, porcentajeValor: 0, porcentajeProductos: 0 },
        C: { productos: 0, valor: 0, porcentajeValor: 0, porcentajeProductos: 0 }
    };

    const valorTotal = productosClasificados.reduce((sum, p) => sum + p.valorTotal, 0);
    const totalProductos = productosClasificados.length;

    productosClasificados.forEach(p => {
        const clase = p.claseABC;
        totales[clase].productos++;
        totales[clase].valor += p.valorTotal;
    });

    // Calcular porcentajes
    Object.keys(totales).forEach(clase => {
        totales[clase].porcentajeValor = valorTotal > 0 
            ? Math.round((totales[clase].valor / valorTotal) * 100) 
            : 0;
        totales[clase].porcentajeProductos = totalProductos > 0 
            ? Math.round((totales[clase].productos / totalProductos) * 100) 
            : 0;
    });

    return totales;
}

// Obtener estrategia recomendada por clase
function obtenerEstrategiaParaClase(clase) {
    const estrategias = {
        'A': {
            titulo: 'CLASE A - CRÍTICOS',
            color: '#dc2626',
            icono: '🔴',
            acciones: [
                '✓ Conteo físico frecuente (semanal)',
                '✓ Control estricto de acceso',
                '✓ Reorden automático',
                '✓ Proveedores más confiables',
                '✓ Monitoreo diario de precios'
            ]
        },
        'B': {
            titulo: 'CLASE B - IMPORTANTES',
            color: '#eab308',
            icono: '🟡',
            acciones: [
                '✓ Conteo físico mensual',
                '✓ Reorden semanal',
                '✓ Proveedores secundarios',
                '✓ Control estándar',
                '✓ Revisión de precios quincenal'
            ]
        },
        'C': {
            titulo: 'CLASE C - MENORES',
            color: '#3b82f6',
            icono: '🔵',
            acciones: [
                '✓ Conteo físico trimestral',
                '✓ Reorden cuando necesario',
                '✓ Gestión automática',
                '✓ Control mínimo',
                '✓ Revisión de precios mensual'
            ]
        }
    };

    return estrategias[clase] || estrategias['C'];
}

// Obtener icono y color por clase
function obtenerEstiloClase(clase) {
    const estilos = {
        'A': { icono: '🔴', color: '#dc2626', descripcion: 'CRÍTICO' },
        'B': { icono: '🟡', color: '#eab308', descripcion: 'IMPORTANTE' },
        'C': { icono: '🔵', color: '#3b82f6', descripcion: 'MENOR' }
    };
    return estilos[clase] || estilos['C'];
}
