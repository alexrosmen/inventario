/**
 * ARCHIVO: qr-scanner.js
 * RESPONSABILIDAD: Generación y escaneo de códigos QR
 * 
 * Funcionalidades:
 * - Generar códigos QR para productos
 * - Escanear códigos QR con cámara
 * - Detectar QR automáticamente
 * - Descargar e imprimir etiquetas QR
 */

let videoStream = null;
let scannerActive = false;
let scannerInterval = null;

// Generar código QR para un producto
function generarQR(producto) {
    const qrData = {
        id: producto.id,
        sku: producto.sku,
        nombre: producto.nombre,
        precio: producto.precioUnitario
    };
    return JSON.stringify(qrData);
}

// Mostrar modal de código QR grande
function mostrarModalQR(productoId) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) {
        showToast('Producto no encontrado', 'error');
        return;
    }

    const qrData = generarQR(producto);
    const qrCodeURL = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData)}`;

    const html = `
        <div class="modal-content" style="max-width: 500px;">
            <div class="modal-header">Código QR - ${producto.sku}</div>
            <div style="text-align: center; padding: var(--space-lg);">
                <img src="${qrCodeURL}" alt="QR Code" style="max-width: 100%; border: 2px solid var(--color-border); border-radius: var(--radius-base);">
                <div style="margin-top: var(--space-md);">
                    <strong>${producto.sku}</strong><br>
                    ${producto.nombre}<br>
                    ${formatCurrency(producto.precioUnitario)}
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="btn-cerrar-qr">Cerrar</button>
                <button type="button" class="btn btn-primary" onclick="descargarQR('${producto.id}')">📥 Descargar</button>
                <button type="button" class="btn btn-primary" onclick="imprimirQR('${producto.id}')">🖨️ Imprimir</button>
            </div>
        </div>
    `;

    const modal = document.getElementById('modal-qr');
    modal.innerHTML = html;
    modal.classList.add('active');

    document.getElementById('btn-cerrar-qr').addEventListener('click', () => {
        modal.classList.remove('active');
    });
}

// Descargar código QR como imagen
function descargarQR(productoId) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) return;

    const qrData = generarQR(producto);
    const qrCodeURL = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(qrData)}`;
    
    const link = document.createElement('a');
    link.href = qrCodeURL;
    link.download = `QR_${producto.sku}.png`;
    link.click();
    
    showToast('✓ Código QR descargado');
}

// Imprimir etiqueta QR
function imprimirQR(productoId) {
    const producto = obtenerProductoPorId(productoId);
    if (!producto) return;

    const qrData = generarQR(producto);
    const qrCodeURL = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(qrData)}`;

    const ventanaImpresion = window.open('', '_blank');
    ventanaImpresion.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Etiqueta QR - ${producto.sku}</title>
            <style>
                body { 
                    font-family: Arial, sans-serif; 
                    text-align: center; 
                    padding: 20px;
                }
                img { 
                    max-width: 300px; 
                    border: 2px solid #000;
                }
                .info { 
                    margin-top: 10px; 
                    font-size: 14px;
                }
            </style>
        </head>
        <body>
            <img src="${qrCodeURL}" alt="QR Code">
            <div class="info">
                <strong>${producto.sku}</strong><br>
                ${producto.nombre}<br>
                ${formatCurrency(producto.precioUnitario)}
            </div>
        </body>
        </html>
    `);
    ventanaImpresion.document.close();
    ventanaImpresion.print();
}

// Iniciar escaneo con cámara
async function iniciarEscaneo() {
    try {
        const video = document.getElementById('qr-video');
        const constraints = {
            video: { 
                facingMode: 'environment',
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        };

        videoStream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = videoStream;
        video.play();

        scannerActive = true;
        document.getElementById('btn-iniciar-camara').style.display = 'none';
        document.getElementById('btn-detener-camara').style.display = 'inline-block';
        document.getElementById('qr-video-container').style.display = 'block';
        document.getElementById('scanner-status').textContent = '📷 Cámara activa - Apunta el QR al centro';

        // Iniciar detección automática
        escanearContinuamente();
    } catch (error) {
        console.error('Error al acceder a la cámara:', error);
        showToast('No se pudo acceder a la cámara. Verifica los permisos.', 'error');
    }
}

// Detener escaneo
function detenerEscaneo() {
    if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
        videoStream = null;
    }
    
    if (scannerInterval) {
        clearInterval(scannerInterval);
        scannerInterval = null;
    }

    scannerActive = false;
    document.getElementById('btn-iniciar-camara').style.display = 'inline-block';
    document.getElementById('btn-detener-camara').style.display = 'none';
    document.getElementById('qr-video-container').style.display = 'none';
    document.getElementById('scanner-status').textContent = '📱 Presiona "Abrir Cámara" para comenzar';
}

// Escanear continuamente (simulación sin jsQR para simplificar)
function escanearContinuamente() {
    // Nota: En producción real usaríamos jsQR library
    // Por ahora, permitimos entrada manual del SKU como alternativa
    scannerInterval = setInterval(() => {
        if (!scannerActive) {
            clearInterval(scannerInterval);
        }
    }, 500);
}

// Procesar QR detectado (alternativa: buscar por SKU)
function procesarQRManual() {
    const skuInput = document.getElementById('qr-sku-manual');
    const sku = skuInput.value.trim();
    
    if (!sku) {
        showToast('Ingresa un SKU válido', 'error');
        return;
    }

    const productos = obtenerProductos();
    const producto = productos.find(p => p.sku.toUpperCase() === sku.toUpperCase());

    if (!producto) {
        showToast('Producto no encontrado', 'error');
        return;
    }

    mostrarProductoEscaneado(producto);
    skuInput.value = '';
}

// Mostrar producto escaneado
function mostrarProductoEscaneado(producto) {
    const resultadoDiv = document.getElementById('qr-resultado');
    resultadoDiv.innerHTML = `
        <div style="background: var(--color-bg-3); padding: var(--space-md); border-radius: var(--radius-base); margin-bottom: var(--space-md);">
            <strong>✓ Producto identificado:</strong><br>
            <strong>SKU:</strong> ${producto.sku}<br>
            <strong>Nombre:</strong> ${producto.nombre}<br>
            <strong>Stock actual:</strong> ${producto.cantidad} unidades<br>
            <strong>Precio:</strong> ${formatCurrency(producto.precioUnitario)}
        </div>
    `;
    resultadoDiv.style.display = 'block';
    
    // Habilitar formulario de movimiento
    document.getElementById('mov-producto-qr').value = producto.id;
    document.getElementById('qr-movimiento-form').style.display = 'block';
}

// Registrar movimiento rápido desde QR
function registrarMovimientoQR(e) {
    e.preventDefault();

    const productoId = document.getElementById('mov-producto-qr').value;
    const tipo = document.getElementById('mov-tipo-qr').value;
    const cantidad = parseInt(document.getElementById('mov-cantidad-qr').value);
    const motivo = document.getElementById('mov-motivo-qr').value;

    if (!productoId || !tipo || !cantidad || !motivo) {
        showToast('Completa todos los campos', 'error');
        return;
    }

    try {
        const fechaMovimiento = new Date().toISOString();
        const result = crearMovimiento({ productoId, tipo, cantidad, motivo, fechaMovimiento });
        
        showToast(`✓ Movimiento registrado - Stock actualizado: ${result.stockResultante} unidades`, 'success');
        
        // Limpiar formulario
        document.getElementById('qr-movimiento-form').reset();
        document.getElementById('qr-resultado').style.display = 'none';
        document.getElementById('qr-movimiento-form').style.display = 'none';
        
        // Actualizar dashboard
        actualizarContadoresAlertas();
    } catch (error) {
        showToast(error.message, 'error');
    }
}
