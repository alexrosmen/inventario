/**
 * ARCHIVO: warehouses.js
 * RESPONSABILIDAD: Gestión de almacenes/ubicaciones
 * 
 * Funcionalidades:
 * - CRUD de almacenes
 * - Transferencias entre almacenes
 * - Cálculo de capacidad
 * - Stock por almacén
 */

let almacenes = [];

// Inicializar almacenes de ejemplo
function inicializarAlmacenes() {
    if (almacenes.length === 0) {
        almacenes = [
            {
                id: "alm_001",
                nombre: "Bodega Principal Bogotá",
                ciudad: "Bogotá",
                direccion: "Carrera 15 #45-67",
                estado: "Activo",
                capacidad: 5000,
                espacioDisponible: 2500,
                gerente: "Juan Pérez",
                telefono: "3014567890",
                email: "bodega@empresa.com",
                horario: "6:00 AM - 8:00 PM",
                costoAlmacenamiento: 100,
                costoTransferencia: 50,
                fechaCreacion: "2025-01-15"
            },
            {
                id: "alm_002",
                nombre: "Centro Distribución Medellín",
                ciudad: "Medellín",
                direccion: "Avenida 80 #12-34",
                estado: "Activo",
                capacidad: 3000,
                espacioDisponible: 1500,
                gerente: "María García",
                telefono: "3024567890",
                email: "medellin@empresa.com",
                horario: "7:00 AM - 6:00 PM",
                costoAlmacenamiento: 80,
                costoTransferencia: 50,
                fechaCreacion: "2025-03-20"
            },
            {
                id: "alm_003",
                nombre: "Bodega Temporal Cartagena",
                ciudad: "Cartagena",
                direccion: "Calle 5 #2-15",
                estado: "Inactivo",
                capacidad: 1000,
                espacioDisponible: 900,
                gerente: "Carlos López",
                telefono: "3034567890",
                email: "cartagena@empresa.com",
                horario: "8:00 AM - 5:00 PM",
                costoAlmacenamiento: 50,
                costoTransferencia: 50,
                fechaCreacion: "2025-06-01"
            }
        ];
    }
}

function obtenerAlmacenes() {
    return almacenes;
}

function obtenerAlmacenPorId(id) {
    return almacenes.find(a => a.id === id);
}

function obtenerAlmacenesActivos() {
    return almacenes.filter(a => a.estado === "Activo");
}

function crearAlmacen(datos) {
    const nuevoAlmacen = {
        id: generateId(),
        ...datos,
        fechaCreacion: new Date().toISOString()
    };
    almacenes.push(nuevoAlmacen);
    return nuevoAlmacen;
}

function actualizarAlmacen(id, datos) {
    const index = almacenes.findIndex(a => a.id === id);
    if (index !== -1) {
        almacenes[index] = {
            ...almacenes[index],
            ...datos
        };
        return true;
    }
    return false;
}

function activarDesactivarAlmacen(id, nuevoEstado) {
    const almacen = obtenerAlmacenPorId(id);
    if (almacen) {
        almacen.estado = nuevoEstado;
        return true;
    }
    return false;
}

// Obtener stock total de un almacén
function obtenerStockTotalAlmacen(almacenId) {
    const productos = obtenerProductos();
    let totalUnidades = 0;
    let valorTotal = 0;
    let totalSkus = 0;

    productos.forEach(p => {
        if (p.stockPorAlmacen) {
            const stock = p.stockPorAlmacen.find(s => s.almacenId === almacenId);
            if (stock && stock.cantidad > 0) {
                totalUnidades += stock.cantidad;
                valorTotal += stock.cantidad * p.precioUnitario;
                totalSkus++;
            }
        }
    });

    return { totalSkus, totalUnidades, valorTotal };
}

// Calcular capacidad utilizada
function calcularCapacidadUtilizada(almacenId) {
    const almacen = obtenerAlmacenPorId(almacenId);
    if (!almacen) return 0;
    
    const ocupado = almacen.capacidad - almacen.espacioDisponible;
    return Math.round((ocupado / almacen.capacidad) * 100);
}

// Transferir producto entre almacenes
function transferirEntreAlmacenes(datos) {
    const { productoId, almacenOrigen, almacenDestino, cantidad, motivo, usuarioId } = datos;
    
    const producto = obtenerProductoPorId(productoId);
    if (!producto) throw new Error('Producto no encontrado');
    
    if (!producto.stockPorAlmacen) {
        throw new Error('Producto no tiene stock por almacén configurado');
    }
    
    const stockOrigen = producto.stockPorAlmacen.find(s => s.almacenId === almacenOrigen);
    if (!stockOrigen || stockOrigen.cantidad < cantidad) {
        throw new Error('Stock insuficiente en almacén origen');
    }
    
    let stockDestino = producto.stockPorAlmacen.find(s => s.almacenId === almacenDestino);
    if (!stockDestino) {
        stockDestino = {
            almacenId: almacenDestino,
            cantidad: 0,
            stockMinimo: 0,
            stockMaximo: 50,
            ubicacionFisica: "",
            temperatura: "N/A",
            humedad: "N/A"
        };
        producto.stockPorAlmacen.push(stockDestino);
    }
    
    // Realizar transferencia
    stockOrigen.cantidad -= cantidad;
    stockDestino.cantidad += cantidad;
    
    // Calcular costo
    const almacenDest = obtenerAlmacenPorId(almacenDestino);
    const costoTransferencia = almacenDest ? almacenDest.costoTransferencia : 50;
    
    // Crear movimiento de transferencia
    const movimiento = {
        id: generateId(),
        productoId,
        tipo: 'Transferencia',
        cantidad,
        motivo: motivo || 'Transferencia entre almacenes',
        almacenOrigen,
        almacenDestino,
        tipoMovimiento: 'TRANSFERENCIA_ENTRE_ALMACENES',
        costoTransferencia,
        estado: 'COMPLETADO',
        fechaMovimiento: new Date().toISOString(),
        registradoPor: usuarioId,
        stockAnterior: stockOrigen.cantidad + cantidad,
        stockResultante: stockOrigen.cantidad,
        fechaRegistro: new Date().toISOString()
    };
    
    movimientos.push(movimiento);
    
    return movimiento;
}
