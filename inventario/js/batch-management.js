/**
 * ARCHIVO: batch-management.js
 * RESPONSABILIDAD: Gestión de lotes y fechas de vencimiento
 * 
 * Funcionalidades:
 * - CRUD de lotes
 * - Consumo FIFO/FEFO
 * - Alertas de vencimiento
 * - Cálculo de días restantes
 */

// Crear lote
function crearLote(datos) {
    const lote = {
        loteId: generateId(),
        productoId: datos.productoId,
        almacenId: datos.almacenId,
        cantidad: datos.cantidad,
        fechaIngreso: datos.fechaIngreso || new Date().toISOString(),
        fechaVencimiento: datos.fechaVencimiento,
        fechaManufactura: datos.fechaManufactura,
        proveedor: datos.proveedor,
        numeroLote: datos.numeroLote,
        costo: datos.costo,
        estado: 'VIGENTE',
        ubicacionFisica: datos.ubicacionFisica || '',
        observaciones: datos.observaciones || ''
    };
    
    lote.diasParaVencer = calcularDiasAlVencimiento(lote.fechaVencimiento);
    lote.estado = determinarEstadoLote(lote.diasParaVencer);
    
    return lote;
}

// Calcular días hasta vencimiento
function calcularDiasAlVencimiento(fechaVencimiento) {
    if (!fechaVencimiento) return 9999;
    
    const hoy = new Date();
    const vencimiento = new Date(fechaVencimiento);
    const diferencia = vencimiento - hoy;
    return Math.ceil(diferencia / (1000 * 60 * 60 * 24));
}

// Determinar estado del lote
function determinarEstadoLote(diasParaVencer) {
    if (diasParaVencer < 0) return 'VENCIDO';
    if (diasParaVencer <= 7) return 'CRÍTICO';
    if (diasParaVencer <= 30) return 'PRÓXIMO_A_VENCER';
    return 'VIGENTE';
}

// Registrar lote en producto
function registrarLoteEnProducto(productoId, almacenId, loteData) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) throw new Error('Producto no encontrado');
    
    if (!producto.stockPorAlmacen) {
        producto.stockPorAlmacen = [];
    }
    
    let stockAlmacen = producto.stockPorAlmacen.find(s => s.almacenId === almacenId);
    if (!stockAlmacen) {
        stockAlmacen = {
            almacenId,
            lotes: []
        };
        producto.stockPorAlmacen.push(stockAlmacen);
    }
    
    if (!stockAlmacen.lotes) {
        stockAlmacen.lotes = [];
    }
    
    const nuevoLote = crearLote({
        ...loteData,
        productoId,
        almacenId
    });
    
    stockAlmacen.lotes.push(nuevoLote);
    
    return nuevoLote;
}

// Obtener todos los lotes de un producto
function obtenerLotesDeProducto(productoId) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto || !producto.stockPorAlmacen) return [];
    
    const todosLotes = [];
    producto.stockPorAlmacen.forEach(stock => {
        if (stock.lotes) {
            stock.lotes.forEach(lote => {
                todosLotes.push({
                    ...lote,
                    diasParaVencer: calcularDiasAlVencimiento(lote.fechaVencimiento),
                    estado: determinarEstadoLote(calcularDiasAlVencimiento(lote.fechaVencimiento))
                });
            });
        }
    });
    
    return todosLotes;
}

// Consumir lote usando FIFO (First In, First Out)
function consumirLoteFIFO(productoId, almacenId, cantidadTotal) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) throw new Error('Producto no encontrado');
    
    const stockAlmacen = producto.stockPorAlmacen?.find(s => s.almacenId === almacenId);
    if (!stockAlmacen || !stockAlmacen.lotes) {
        throw new Error('No hay lotes disponibles');
    }
    
    // Ordenar por fecha de ingreso (más antiguo primero)
    const lotesOrdenados = stockAlmacen.lotes
        .filter(l => l.cantidad > 0 && l.estado !== 'VENCIDO')
        .sort((a, b) => new Date(a.fechaIngreso) - new Date(b.fechaIngreso));
    
    return consumirDeLotes(lotesOrdenados, cantidadTotal);
}

// Consumir lote usando FEFO (First Expired, First Out)
function consumirLoteFEFO(productoId, almacenId, cantidadTotal) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) throw new Error('Producto no encontrado');
    
    const stockAlmacen = producto.stockPorAlmacen?.find(s => s.almacenId === almacenId);
    if (!stockAlmacen || !stockAlmacen.lotes) {
        throw new Error('No hay lotes disponibles');
    }
    
    // Ordenar por fecha de vencimiento (más próximo primero)
    const lotesOrdenados = stockAlmacen.lotes
        .filter(l => l.cantidad > 0 && l.estado !== 'VENCIDO')
        .sort((a, b) => new Date(a.fechaVencimiento) - new Date(b.fechaVencimiento));
    
    return consumirDeLotes(lotesOrdenados, cantidadTotal);
}

// Consumir de lista de lotes ordenados
function consumirDeLotes(lotesOrdenados, cantidadTotal) {
    let cantidadRestante = cantidadTotal;
    const lotesConsumidos = [];
    
    for (const lote of lotesOrdenados) {
        if (cantidadRestante <= 0) break;
        
        const cantidadAConsumir = Math.min(lote.cantidad, cantidadRestante);
        lote.cantidad -= cantidadAConsumir;
        cantidadRestante -= cantidadAConsumir;
        
        lotesConsumidos.push({
            loteId: lote.loteId,
            cantidad: cantidadAConsumir,
            fechaVencimiento: lote.fechaVencimiento
        });
        
        if (lote.cantidad === 0) {
            lote.estado = 'AGOTADO';
        }
    }
    
    if (cantidadRestante > 0) {
        throw new Error(`Stock insuficiente. Faltaron ${cantidadRestante} unidades`);
    }
    
    return lotesConsumidos;
}

// Obtener lotes vencidos
function obtenerLotesVencidos() {
    const productos = obtenerProductos();
    const lotesVencidos = [];
    
    productos.forEach(p => {
        if (p.stockPorAlmacen) {
            p.stockPorAlmacen.forEach(stock => {
                if (stock.lotes) {
                    stock.lotes.forEach(lote => {
                        const dias = calcularDiasAlVencimiento(lote.fechaVencimiento);
                        if (dias < 0) {
                            lotesVencidos.push({
                                ...lote,
                                producto: p,
                                diasParaVencer: dias
                            });
                        }
                    });
                }
            });
        }
    });
    
    return lotesVencidos;
}

// Obtener lotes próximos a vencer
function obtenerLotesProximosAVencer(dias = 30) {
    const productos = obtenerProductos();
    const lotesProximos = [];
    
    productos.forEach(p => {
        if (p.stockPorAlmacen) {
            p.stockPorAlmacen.forEach(stock => {
                if (stock.lotes) {
                    stock.lotes.forEach(lote => {
                        const diasVencer = calcularDiasAlVencimiento(lote.fechaVencimiento);
                        if (diasVencer >= 0 && diasVencer <= dias && lote.cantidad > 0) {
                            lotesProximos.push({
                                ...lote,
                                producto: p,
                                diasParaVencer: diasVencer,
                                estado: determinarEstadoLote(diasVencer)
                            });
                        }
                    });
                }
            });
        }
    });
    
    return lotesProximos.sort((a, b) => a.diasParaVencer - b.diasParaVencer);
}

// Generar alerta de vencimiento
function generarAlertaVencimiento(lote) {
    const dias = calcularDiasAlVencimiento(lote.fechaVencimiento);
    
    if (dias < 0) {
        return {
            nivel: 'CRÍTICO',
            icono: '❌',
            mensaje: `VENCIDO hace ${Math.abs(dias)} días`,
            accion: 'RETIRAR INMEDIATAMENTE'
        };
    } else if (dias <= 3) {
        return {
            nivel: 'CRÍTICO',
            icono: '🔴',
            mensaje: `Vence en ${dias} día${dias !== 1 ? 's' : ''}`,
            accion: 'PROMOCIÓN URGENTE'
        };
    } else if (dias <= 7) {
        return {
            nivel: 'ALTO',
            icono: '🟠',
            mensaje: `Vence en ${dias} días`,
            accion: 'Priorizar venta'
        };
    } else if (dias <= 30) {
        return {
            nivel: 'MEDIO',
            icono: '⚠️',
            mensaje: `Vence en ${dias} días`,
            accion: 'Monitorear'
        };
    } else {
        return {
            nivel: 'NORMAL',
            icono: '✓',
            mensaje: `Vence en ${dias} días`,
            accion: 'Normal'
        };
    }
}

// Retirar lote del sistema
function retirarLote(productoId, almacenId, loteId) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) return false;
    
    const stockAlmacen = producto.stockPorAlmacen?.find(s => s.almacenId === almacenId);
    if (!stockAlmacen || !stockAlmacen.lotes) return false;
    
    const lote = stockAlmacen.lotes.find(l => l.loteId === loteId);
    if (lote) {
        lote.estado = 'RETIRADO';
        lote.cantidad = 0;
        return true;
    }
    
    return false;
}
