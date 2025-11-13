/**
 * ARCHIVO: excel-export.js
 * RESPONSABILIDAD: Exportación de datos a Excel
 * 
 * Funcionalidades:
 * - Exportar productos a Excel
 * - Exportar alertas a Excel
 * - Exportar reporte completo a Excel
 * - Formateo de datos para Excel
 */

// Verificar si XLSX está disponible
function verificarXLSX() {
    if (typeof XLSX === 'undefined') {
        showToast('Librería de Excel no disponible. Por favor recarga la página.', 'error');
        return false;
    }
    return true;
}

// Exportar productos a Excel
function exportarProductosAExcel() {
    if (!verificarXLSX()) return;
    
    const productos = obtenerProductos();
    const wb = XLSX.utils.book_new();
    
    // Hoja 1: Inventario Actual
    const datosInventario = productos.map(p => {
        const valorTotal = p.cantidad * p.precioUnitario;
        const alerta = calcularNivelAlerta(p);
        return {
            'ID': p.id,
            'SKU': p.sku,
            'Nombre': p.nombre,
            'Categoría': p.categoria,
            'Cantidad': p.cantidad,
            'Precio Unitario': p.precioUnitario,
            'Valor Total': valorTotal,
            'Stock Mínimo': p.stockMinimo || 10,
            'Stock Máximo': p.stockMaximo || 50,
            'Nivel Alerta': alerta.nivel
        };
    });
    const ws1 = XLSX.utils.json_to_sheet(datosInventario);
    XLSX.utils.book_append_sheet(wb, ws1, 'Inventario Actual');
    
    // Hoja 2: Parámetros de Reorden
    const datosReorden = productos.map(p => {
        const puntoReorden = calcularPuntoReorden(p);
        const eoq = calcularEOQ(p);
        const proximaFecha = calcularProximaFechaReorden(p);
        return {
            'SKU': p.sku,
            'Nombre': p.nombre,
            'Demanda Diaria': p.demandaDiaria || 1,
            'Tiempo Entrega (días)': p.tiempoEntrega || 7,
            'Punto Reorden': puntoReorden,
            'EOQ': eoq,
            'Próximo Reorden': proximaFecha.mensaje
        };
    });
    const ws2 = XLSX.utils.json_to_sheet(datosReorden);
    XLSX.utils.book_append_sheet(wb, ws2, 'Parámetros Reorden');
    
    // Hoja 3: Categorías
    const categorias = obtenerCategorias();
    const datosCategorias = categorias.map(cat => {
        const productosCat = productos.filter(p => p.categoria === cat);
        const totalUnidades = productosCat.reduce((sum, p) => sum + p.cantidad, 0);
        const valorTotal = productosCat.reduce((sum, p) => sum + (p.cantidad * p.precioUnitario), 0);
        return {
            'Categoría': cat,
            'Total SKUs': productosCat.length,
            'Total Unidades': totalUnidades,
            'Valor Total': valorTotal
        };
    });
    const ws3 = XLSX.utils.json_to_sheet(datosCategorias);
    XLSX.utils.book_append_sheet(wb, ws3, 'Categorías');
    
    // Descargar archivo
    const fecha = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Inventario_Productos_${fecha}.xlsx`);
    showToast('✓ Productos exportados exitosamente a Excel');
}

// Exportar alertas a Excel
function exportarAlertasAExcel() {
    if (!verificarXLSX()) return;
    
    const productos = obtenerProductos();
    const alertasActivas = productos.filter(p => {
        const alerta = calcularNivelAlerta(p);
        return alerta.nivel !== 'NORMAL';
    });
    
    if (alertasActivas.length === 0) {
        showToast('No hay alertas activas para exportar', 'error');
        return;
    }
    
    const wb = XLSX.utils.book_new();
    
    const datosAlertas = alertasActivas.map(p => {
        const alerta = calcularNivelAlerta(p);
        const stockMinimo = p.stockMinimo || 10;
        const stockMaximo = p.stockMaximo || 50;
        const exceso = p.cantidad > stockMaximo ? p.cantidad - stockMaximo : 0;
        const deficit = p.cantidad < stockMinimo ? stockMinimo - p.cantidad : 0;
        const accionSugerida = generarAccionSugerida(p);
        
        return {
            'Nivel': alerta.icono + ' ' + alerta.nivel,
            'SKU': p.sku,
            'Nombre': p.nombre,
            'Stock Actual': p.cantidad,
            'Mínimo': stockMinimo,
            'Máximo': stockMaximo,
            'Exceso/Déficit': exceso > 0 ? `+${exceso}` : (deficit > 0 ? `-${deficit}` : '0'),
            'Acción Sugerida': accionSugerida,
            'Fecha Generación': new Date().toLocaleDateString('es-CO')
        };
    });
    
    const ws = XLSX.utils.json_to_sheet(datosAlertas);
    XLSX.utils.book_append_sheet(wb, ws, 'Alertas Activas');
    
    const fecha = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Inventario_Alertas_${fecha}.xlsx`);
    showToast(`✓ ${alertasActivas.length} alertas exportadas exitosamente`);
}

// Exportar reporte completo a Excel
function exportarReporteCompleto() {
    if (!verificarXLSX()) return;
    
    const productos = obtenerProductos();
    const movimientos = obtenerMovimientos();
    const metrics = calcularMetricas();
    const wb = XLSX.utils.book_new();
    
    // Hoja 1: Resumen Ejecutivo
    const contadoresAlertas = contarAlertasPorNivel();
    const resumen = [
        { 'Métrica': 'Total de SKUs', 'Valor': metrics.totalSkus },
        { 'Métrica': 'Total de Unidades', 'Valor': metrics.totalUnidades },
        { 'Métrica': 'Valor Total del Inventario', 'Valor': `$${metrics.valorTotal.toFixed(2)}` },
        { 'Métrica': 'Alertas Activas', 'Valor': metrics.productosAlerta },
        { 'Métrica': '- Alertas Críticas', 'Valor': contadoresAlertas.CRITICO },
        { 'Métrica': '- Alertas Bajas', 'Valor': contadoresAlertas.BAJO },
        { 'Métrica': '- Alertas Atención', 'Valor': contadoresAlertas.ATENCION },
        { 'Métrica': '- Alertas Exceso', 'Valor': contadoresAlertas.EXCESO },
        { 'Métrica': 'Fecha Generación', 'Valor': new Date().toLocaleString('es-CO') }
    ];
    const ws1 = XLSX.utils.json_to_sheet(resumen);
    XLSX.utils.book_append_sheet(wb, ws1, 'Resumen Ejecutivo');
    
    // Hoja 2: Inventario Completo
    const datosInventario = productos.map(p => {
        const valorTotal = p.cantidad * p.precioUnitario;
        const alerta = calcularNivelAlerta(p);
        return {
            'SKU': p.sku,
            'Nombre': p.nombre,
            'Categoría': p.categoria,
            'Cantidad': p.cantidad,
            'Precio Unitario': p.precioUnitario,
            'Valor Total': valorTotal,
            'Nivel Alerta': alerta.nivel
        };
    });
    const ws2 = XLSX.utils.json_to_sheet(datosInventario);
    XLSX.utils.book_append_sheet(wb, ws2, 'Inventario');
    
    // Hoja 3: Alertas
    const alertasActivas = productos.filter(p => calcularNivelAlerta(p).nivel !== 'NORMAL');
    const datosAlertas = alertasActivas.map(p => {
        const alerta = calcularNivelAlerta(p);
        return {
            'Nivel': alerta.nivel,
            'SKU': p.sku,
            'Nombre': p.nombre,
            'Stock': p.cantidad,
            'Acción': generarAccionSugerida(p)
        };
    });
    const ws3 = XLSX.utils.json_to_sheet(datosAlertas.length > 0 ? datosAlertas : [{ 'Mensaje': 'No hay alertas activas' }]);
    XLSX.utils.book_append_sheet(wb, ws3, 'Alertas');
    
    // Hoja 4: Parámetros Reorden
    const datosReorden = productos.map(p => {
        const puntoReorden = calcularPuntoReorden(p);
        const eoq = calcularEOQ(p);
        return {
            'SKU': p.sku,
            'Demanda Diaria': p.demandaDiaria || 1,
            'Tiempo Entrega': p.tiempoEntrega || 7,
            'Punto Reorden': puntoReorden,
            'EOQ': eoq
        };
    });
    const ws4 = XLSX.utils.json_to_sheet(datosReorden);
    XLSX.utils.book_append_sheet(wb, ws4, 'Parámetros Reorden');
    
    // Hoja 5: Movimientos (últimos 100)
    const ultimosMovimientos = movimientos
        .sort((a, b) => new Date(b.fechaMovimiento) - new Date(a.fechaMovimiento))
        .slice(0, 100)
        .map(m => {
            const producto = obtenerProductoPorId(m.productoId);
            return {
                'Fecha': new Date(m.fechaMovimiento).toLocaleDateString('es-CO'),
                'Hora': new Date(m.fechaMovimiento).toLocaleTimeString('es-CO'),
                'Producto': producto ? producto.nombre : 'N/A',
                'SKU': producto ? producto.sku : 'N/A',
                'Tipo': m.tipo,
                'Cantidad': m.cantidad,
                'Motivo': m.motivo,
                'Stock Resultante': m.stockResultante
            };
        });
    const ws5 = XLSX.utils.json_to_sheet(ultimosMovimientos.length > 0 ? ultimosMovimientos : [{ 'Mensaje': 'No hay movimientos registrados' }]);
    XLSX.utils.book_append_sheet(wb, ws5, 'Movimientos');
    
    // Hoja 6: Análisis por Categoría
    const categorias = obtenerCategorias();
    const datosCategorias = categorias.map(cat => {
        const productosCat = productos.filter(p => p.categoria === cat);
        const totalUnidades = productosCat.reduce((sum, p) => sum + p.cantidad, 0);
        const valorTotal = productosCat.reduce((sum, p) => sum + (p.cantidad * p.precioUnitario), 0);
        return {
            'Categoría': cat,
            'SKUs': productosCat.length,
            'Unidades': totalUnidades,
            'Valor Total': valorTotal
        };
    });
    const ws6 = XLSX.utils.json_to_sheet(datosCategorias);
    XLSX.utils.book_append_sheet(wb, ws6, 'Análisis Categorías');
    
    // Descargar archivo
    const fecha = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Inventario_Reporte_Completo_${fecha}.xlsx`);
    showToast('✓ Reporte completo exportado exitosamente');
}
