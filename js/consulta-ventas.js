// JavaScript para la página de consulta de ventas
const API_URL = 'http://localhost:5000/api';

// Variables globales
let todasLasVentas = [];
let ventasFiltradas = [];

// Elementos del DOM
const loadingElement = document.getElementById('loading');
const ventasTbody = document.getElementById('ventas-tbody');
const noResultsElement = document.getElementById('no-results');
const fechaInicioInput = document.getElementById('fecha-inicio');
const fechaFinInput = document.getElementById('fecha-fin');
const buscarClienteInput = document.getElementById('buscar-cliente');

// Verificar autenticación al cargar la página
document.addEventListener('DOMContentLoaded', function() {
    verificarAutenticacion();
    cargarVentas();
    configurarEventListeners();
});

// Función para verificar autenticación
function verificarAutenticacion() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (!isLoggedIn || user.rol !== 'admin') {
        mostrarModal('Acceso denegado. Debes ser administrador para acceder a esta página.');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }
}

// Función para configurar event listeners
function configurarEventListeners() {
    // Filtros en tiempo real
    buscarClienteInput.addEventListener('input', aplicarFiltros);
    fechaInicioInput.addEventListener('change', aplicarFiltros);
    fechaFinInput.addEventListener('change', aplicarFiltros);
}

// Función para cargar ventas desde la API
async function cargarVentas() {
    try {
        mostrarLoading(true);
        
        const response = await fetch(`${API_URL}/ventas`);
        if (!response.ok) {
            throw new Error('Error al cargar ventas');
        }
        
        const data = await response.json();
        todasLasVentas = data.ventas || [];
        ventasFiltradas = [...todasLasVentas];
        
        mostrarVentas(ventasFiltradas);
        actualizarEstadisticas(data.estadisticas);
        
    } catch (error) {
        console.error('Error al cargar ventas:', error);
        mostrarError('Error al cargar las ventas. Por favor, intenta de nuevo.');
    } finally {
        mostrarLoading(false);
    }
}

// Función para mostrar/ocultar loading
function mostrarLoading(mostrar) {
    if (loadingElement) {
        loadingElement.style.display = mostrar ? 'flex' : 'none';
    }
}

// Función para mostrar ventas en la tabla
function mostrarVentas(ventas) {
    if (!ventasTbody) return;
    
    if (ventas.length === 0) {
        ventasTbody.innerHTML = '';
        mostrarSinResultados(true);
        return;
    }
    
    mostrarSinResultados(false);
    
    ventasTbody.innerHTML = ventas.map(venta => `
        <tr>
            <td>
                <span class="fecha-badge">#${venta.id_venta}</span>
            </td>
            <td>
                <span class="fecha-badge">${formatearFecha(venta.fecha)}</span>
            </td>
            <td>
                <div class="cliente-info">
                    <span class="cliente-nombre">${venta.cliente}</span>
                    <span class="cliente-email">${venta.email}</span>
                </div>
            </td>
            <td>
                <span class="cliente-email">${venta.email}</span>
            </td>
            <td>
                <div class="productos-list" title="${venta.productos || 'Sin productos'}">
                    ${venta.productos || 'Sin productos'}
                </div>
            </td>
            <td>
                <span class="total-badge">$${parseFloat(venta.total || 0).toFixed(2)}</span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-action btn-view" onclick="verDetalleVenta(${venta.id_venta})" title="Ver detalles">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Función para mostrar/ocultar mensaje de sin resultados
function mostrarSinResultados(mostrar) {
    if (noResultsElement) {
        noResultsElement.style.display = mostrar ? 'block' : 'none';
    }
}

// Función para actualizar estadísticas
function actualizarEstadisticas(estadisticas) {
    if (!estadisticas) return;
    
    const totalVentasElement = document.getElementById('total-ventas');
    const ingresosTotalesElement = document.getElementById('ingresos-totales');
    const ventaPromedioElement = document.getElementById('venta-promedio');
    const clientesUnicosElement = document.getElementById('clientes-unicos');
    
    if (totalVentasElement) {
        animateNumber(totalVentasElement, 0, estadisticas.total_ventas || 0);
    }
    
    if (ingresosTotalesElement) {
        ingresosTotalesElement.textContent = `$${parseFloat(estadisticas.ingresos_totales || 0).toLocaleString('es-CO', {minimumFractionDigits: 2})}`;
    }
    
    if (ventaPromedioElement) {
        ventaPromedioElement.textContent = `$${parseFloat(estadisticas.venta_promedio || 0).toLocaleString('es-CO', {minimumFractionDigits: 2})}`;
    }
    
    if (clientesUnicosElement) {
        animateNumber(clientesUnicosElement, 0, estadisticas.clientes_unicos || 0);
    }
}

// Función para animar números
function animateNumber(element, start, end, duration = 1000) {
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current);
    }, 16);
}

// Función para formatear fecha
function formatearFecha(fechaString) {
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString('es-CO', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Función para aplicar filtros
function aplicarFiltros() {
    const fechaInicio = fechaInicioInput.value;
    const fechaFin = fechaFinInput.value;
    const textoBusqueda = buscarClienteInput.value.toLowerCase().trim();
    
    ventasFiltradas = todasLasVentas.filter(venta => {
        // Filtro por fecha de inicio
        if (fechaInicio) {
            const fechaVenta = new Date(venta.fecha).toISOString().split('T')[0];
            if (fechaVenta < fechaInicio) return false;
        }
        
        // Filtro por fecha de fin
        if (fechaFin) {
            const fechaVenta = new Date(venta.fecha).toISOString().split('T')[0];
            if (fechaVenta > fechaFin) return false;
        }
        
        // Filtro por búsqueda de cliente
        if (textoBusqueda) {
            const cumpleBusqueda = 
                (venta.cliente && venta.cliente.toLowerCase().includes(textoBusqueda)) ||
                (venta.email && venta.email.toLowerCase().includes(textoBusqueda));
            if (!cumpleBusqueda) return false;
        }
        
        return true;
    });
    
    mostrarVentas(ventasFiltradas);
    
    // Actualizar estadísticas filtradas
    const estadisticasFiltradas = calcularEstadisticasFiltradas(ventasFiltradas);
    actualizarEstadisticas(estadisticasFiltradas);
}

// Función para calcular estadísticas filtradas
function calcularEstadisticasFiltradas(ventas) {
    const totalVentas = ventas.length;
    const ingresosTotales = ventas.reduce((sum, venta) => sum + parseFloat(venta.total || 0), 0);
    const ventaPromedio = totalVentas > 0 ? ingresosTotales / totalVentas : 0;
    const clientesUnicos = new Set(ventas.map(venta => venta.cliente)).size;
    
    return {
        total_ventas: totalVentas,
        ingresos_totales: ingresosTotales,
        venta_promedio: ventaPromedio,
        clientes_unicos: clientesUnicos
    };
}

// Función para limpiar filtros
function limpiarFiltros() {
    fechaInicioInput.value = '';
    fechaFinInput.value = '';
    buscarClienteInput.value = '';
    
    ventasFiltradas = [...todasLasVentas];
    mostrarVentas(ventasFiltradas);
    
    // Restaurar estadísticas originales
    cargarVentas();
    
    mostrarExito('Filtros limpiados exitosamente');
}

// Función para ver detalle de venta
async function verDetalleVenta(idVenta) {
    try {
        // Buscar la venta en los datos locales
        const venta = todasLasVentas.find(v => v.id_venta === idVenta);
        if (!venta) {
            mostrarError('No se encontró la venta seleccionada');
            return;
        }
        
        const modalContent = document.getElementById('detalle-venta-content');
        if (!modalContent) return;
        
        modalContent.innerHTML = `
            <div class="detalle-venta">
                <div class="detalle-header">
                    <h3>Venta #${venta.id_venta}</h3>
                    <span class="fecha-detalle">${formatearFecha(venta.fecha)}</span>
                </div>
                
                <div class="detalle-cliente">
                    <h4><i class="fas fa-user"></i> Información del Cliente</h4>
                    <p><strong>Nombre:</strong> ${venta.cliente}</p>
                    <p><strong>Email:</strong> ${venta.email}</p>
                </div>
                
                <div class="detalle-productos">
                    <h4><i class="fas fa-shopping-cart"></i> Productos</h4>
                    <p>${venta.productos || 'Sin productos especificados'}</p>
                </div>
                
                <div class="detalle-total">
                    <h4><i class="fas fa-dollar-sign"></i> Total de la Venta</h4>
                    <p class="total-amount">$${parseFloat(venta.total || 0).toFixed(2)}</p>
                </div>
            </div>
            
            <style>
                .detalle-venta {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                }
                
                .detalle-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding-bottom: 15px;
                    border-bottom: 2px solid #e1e8ed;
                }
                
                .detalle-header h3 {
                    color: #2c3e50;
                    margin: 0;
                }
                
                .fecha-detalle {
                    background: #f8f9fa;
                    padding: 5px 10px;
                    border-radius: 5px;
                    font-size: 0.9rem;
                    color: #495057;
                }
                
                .detalle-cliente,
                .detalle-productos,
                .detalle-total {
                    background: #f8f9fa;
                    padding: 15px;
                    border-radius: 10px;
                }
                
                .detalle-cliente h4,
                .detalle-productos h4,
                .detalle-total h4 {
                    color: #2c3e50;
                    margin: 0 0 10px 0;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                
                .detalle-cliente p,
                .detalle-productos p {
                    margin: 5px 0;
                    color: #495057;
                }
                
                .total-amount {
                    font-size: 1.5rem;
                    font-weight: bold;
                    color: #4ECDC4;
                    margin: 0;
                }
            </style>
        `;
        
        abrirModal('modal-detalle-venta');
        
    } catch (error) {
        console.error('Error al cargar detalle de venta:', error);
        mostrarError('Error al cargar los detalles de la venta');
    }
}

// Función para exportar ventas a Excel
function exportarVentas() {
    if (ventasFiltradas.length === 0) {
        mostrarError('No hay ventas para exportar');
        return;
    }
    
    try {
        // Preparar datos para Excel
        const datosExcel = ventasFiltradas.map(venta => ({
            'ID Venta': venta.id_venta || venta.id_compra || 'N/A',
            'Fecha': formatearFechaExcel(venta.fecha || venta.fecha_compra),
            'Cliente': venta.cliente || 'Sin nombre',
            'Email': venta.email || 'Sin email',
            'Productos': venta.productos || 'Sin productos',
            'Total': parseFloat(venta.total || 0).toFixed(2)
        }));
        
        // Crear libro de trabajo
        const workbook = XLSX.utils.book_new();
        
        // Crear hoja de trabajo con los datos
        const worksheet = XLSX.utils.json_to_sheet(datosExcel);
        
        // Configurar ancho de columnas
        const columnWidths = [
            { wch: 10 }, // ID Venta
            { wch: 18 }, // Fecha
            { wch: 25 }, // Cliente
            { wch: 30 }, // Email
            { wch: 40 }, // Productos
            { wch: 12 }  // Total
        ];
        worksheet['!cols'] = columnWidths;
        
        // Agregar hoja al libro
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Ventas');
        
        // Crear hoja de estadísticas
        const estadisticas = [
            { 'Métrica': 'Total de Ventas', 'Valor': ventasFiltradas.length },
            { 'Métrica': 'Ingresos Totales', 'Valor': `$${ventasFiltradas.reduce((sum, venta) => sum + parseFloat(venta.total || 0), 0).toFixed(2)}` },
            { 'Métrica': 'Venta Promedio', 'Valor': `$${(ventasFiltradas.reduce((sum, venta) => sum + parseFloat(venta.total || 0), 0) / ventasFiltradas.length).toFixed(2)}` },
            { 'Métrica': 'Clientes Únicos', 'Valor': new Set(ventasFiltradas.map(v => v.email)).size },
            { 'Métrica': 'Fecha de Exportación', 'Valor': new Date().toLocaleString('es-CO') }
        ];
        
        const worksheetStats = XLSX.utils.json_to_sheet(estadisticas);
        worksheetStats['!cols'] = [{ wch: 20 }, { wch: 15 }];
        XLSX.utils.book_append_sheet(workbook, worksheetStats, 'Estadísticas');
        
        // Generar nombre de archivo con fecha
        const fechaActual = new Date().toISOString().slice(0, 10);
        const nombreArchivo = `Ventas_SurtiLicores_${fechaActual}.xlsx`;
        
        // Descargar archivo Excel
        XLSX.writeFile(workbook, nombreArchivo);
        
        mostrarExito(`Archivo Excel exportado exitosamente: ${nombreArchivo}`);
        
    } catch (error) {
        console.error('Error al exportar a Excel:', error);
        mostrarError('Error al generar el archivo Excel. Intenta de nuevo.');
    }
}

// Función auxiliar para formatear fecha para Excel
function formatearFechaExcel(fechaString) {
    if (!fechaString) return 'Sin fecha';
    
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString('es-CO', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

// Funciones para manejo de modales
function abrirModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
    }
}

function cerrarModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// Cerrar modal al hacer clic fuera de él
window.onclick = function(event) {
    const modales = ['modal-detalle-venta'];
    modales.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (event.target === modal) {
            cerrarModal(modalId);
        }
    });
}

// Función para mostrar mensajes de éxito
function mostrarExito(mensaje) {
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.innerHTML = `
        <i class="fas fa-check-circle"></i>
        ${mensaje}
    `;
    successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4ECDC4;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(78, 205, 196, 0.3);
        z-index: 1000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}

// Función para mostrar mensajes de error
function mostrarError(mensaje) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        ${mensaje}
    `;
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff6b6b;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
        z-index: 1000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.remove();
    }, 4000);
}

// Agregar estilos de animación
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            opacity: 0;
            transform: translateX(100px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }
`;
document.head.appendChild(style);

// Función para mostrar modal personalizado
function mostrarModal(mensaje) {
    // Crear overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.5);
        z-index: 10000;
        display: flex;
        justify-content: center;
        align-items: center;
    `;

    // Crear modal
    const modal = document.createElement('div');
    modal.style.cssText = `
        background: var(--color-light, #ffffff);
        border-radius: 8px;
        padding: 0;
        max-width: 400px;
        width: 90%;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        animation: modalSlideIn 0.3s ease-out;
    `;

    // Crear contenido del modal
    modal.innerHTML = `
        <div style="
            background: var(--color-primary, #8B4513);
            color: white;
            padding: 15px 20px;
            border-radius: 8px 8px 0 0;
            font-weight: bold;
        ">Aviso</div>
        <div style="
            padding: 20px;
            color: var(--color-text, #333);
            line-height: 1.5;
        ">${mensaje}</div>
        <div style="
            padding: 15px 20px;
            border-top: 1px solid #eee;
            text-align: right;
        ">
            <button id="modalAceptar" style="
                background: var(--color-primary, #8B4513);
                color: white;
                border: none;
                padding: 8px 20px;
                border-radius: 4px;
                cursor: pointer;
                font-weight: bold;
            ">Aceptar</button>
        </div>
    `;

    // Agregar estilos de animación
    const modalStyle = document.createElement('style');
    modalStyle.textContent = `
        @keyframes modalSlideIn {
            from {
                opacity: 0;
                transform: translateY(-50px) scale(0.9);
            }
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }
    `;
    document.head.appendChild(modalStyle);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Manejar cierre del modal
    const cerrarModal = () => {
        document.body.removeChild(overlay);
        document.head.removeChild(modalStyle);
    };

    // Eventos para cerrar
    document.getElementById('modalAceptar').onclick = cerrarModal;
    overlay.onclick = (e) => {
        if (e.target === overlay) cerrarModal();
    };

    // Cerrar con Escape
    const handleEscape = (e) => {
        if (e.key === 'Escape') {
            cerrarModal();
            document.removeEventListener('keydown', handleEscape);
        }
    };
    document.addEventListener('keydown', handleEscape);
}