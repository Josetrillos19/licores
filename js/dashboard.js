// Dashboard Analytics con Chart.js
const API_URL = 'http://127.0.0.1:5000/api';

// Variables globales para gráficos
let chartVentasMensuales = null;
let chartProductosTop = null;
let chartCategorias = null;
let chartTendencias = null;

// Datos globales
let estadisticasGlobales = null;
let tendenciasGlobales = null;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    verificarAutenticacion();
    inicializarEventListeners();
    cargarDashboard();
});

// Verificar autenticación
function verificarAutenticacion() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (!isLoggedIn || user.rol !== 'admin') {
        alert('Acceso denegado. Debes ser administrador.');
        window.location.href = 'login.html';
        return;
    }
}

// Inicializar event listeners
function inicializarEventListeners() {
    // Controles de período
    document.getElementById('periodo-ventas').addEventListener('change', actualizarGraficoVentas);
    document.getElementById('periodo-productos').addEventListener('change', actualizarGraficoProductos);
}

// Cargar dashboard completo
async function cargarDashboard() {
    try {
        mostrarLoading(true);
        
        // Cargar estadísticas y tendencias en paralelo
        const [estadisticas, tendencias] = await Promise.all([
            cargarEstadisticas(),
            cargarTendencias()
        ]);
        
        if (estadisticas && tendencias) {
            estadisticasGlobales = estadisticas;
            tendenciasGlobales = tendencias;
            
            actualizarMetricas(estadisticas);
            crearGraficos(estadisticas, tendencias);
            actualizarInsights(tendencias);
            cargarResumenDetallado();
            
            // Actualizar hora de última actualización
            document.getElementById('ultima-actualizacion').textContent = 
                new Date().toLocaleString('es-CO', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                });
        }
        
    } catch (error) {
        console.error('Error cargando dashboard:', error);
        mostrarError('Error cargando el dashboard');
    } finally {
        mostrarLoading(false);
    }
}

// Cargar estadísticas
async function cargarEstadisticas() {
    try {
        const response = await fetch(`${API_URL}/dashboard/estadisticas`);
        const data = await response.json();
        
        if (data.success) {
            return data.estadisticas;
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Error cargando estadísticas:', error);
        return null;
    }
}

// Cargar tendencias
async function cargarTendencias() {
    try {
        const response = await fetch(`${API_URL}/dashboard/tendencias`);
        const data = await response.json();
        
        if (data.success) {
            return data.tendencias;
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Error cargando tendencias:', error);
        return null;
    }
}

// Actualizar métricas principales
function actualizarMetricas(estadisticas) {
    const resumen = estadisticas.resumen;
    
    // Actualizar valores
    document.getElementById('total-ingresos').textContent = `$${resumen.ingresos_totales.toLocaleString()}`;
    document.getElementById('total-pedidos').textContent = resumen.total_pedidos.toLocaleString();
    document.getElementById('total-clientes').textContent = resumen.clientes_unicos.toLocaleString();
    document.getElementById('total-productos').textContent = resumen.total_productos.toLocaleString();
    document.getElementById('venta-promedio').textContent = `$${resumen.venta_promedio.toLocaleString()}`;
    document.getElementById('stock-bajo').textContent = resumen.productos_stock_bajo.toLocaleString();
    
    // Actualizar tendencias (simuladas)
    actualizarTrendIndicators(estadisticas);
}

// Actualizar indicadores de tendencia
function actualizarTrendIndicators(estadisticas) {
    const ventas = estadisticas.ventas_mensuales;
    
    if (ventas.length >= 2) {
        const ultimoMes = ventas[ventas.length - 1];
        const penultimoMes = ventas[ventas.length - 2];
        
        const crecimientoIngresos = ((ultimoMes.ingresos - penultimoMes.ingresos) / penultimoMes.ingresos) * 100;
        const crecimientoPedidos = ((ultimoMes.pedidos - penultimoMes.pedidos) / penultimoMes.pedidos) * 100;
        
        actualizarTrendElement('trend-ingresos', crecimientoIngresos);
        actualizarTrendElement('trend-pedidos', crecimientoPedidos);
    }
    
    // Alertas de stock
    const stockBajo = estadisticas.resumen.productos_stock_bajo;
    const trendStock = document.getElementById('trend-stock');
    if (stockBajo > 0) {
        trendStock.textContent = `${stockBajo} productos`;
        trendStock.className = 'metric-trend alert';
    } else {
        trendStock.textContent = 'Todo normal';
        trendStock.className = 'metric-trend positive';
    }
}

// Actualizar elemento de tendencia
function actualizarTrendElement(elementId, porcentaje) {
    const element = document.getElementById(elementId);
    const isPositive = porcentaje >= 0;
    
    element.textContent = `${isPositive ? '+' : ''}${porcentaje.toFixed(1)}%`;
    element.className = `metric-trend ${isPositive ? 'positive' : 'negative'}`;
}

// Crear todos los gráficos
function crearGraficos(estadisticas, tendencias) {
    crearGraficoVentasMensuales(estadisticas.ventas_mensuales);
    crearGraficoProductosTop(estadisticas.productos_top);
    crearGraficoCategorias(estadisticas.ventas_categoria);
    crearGraficoTendencias(tendencias.ventas_diarias);
}

// Gráfico de ventas mensuales
function crearGraficoVentasMensuales(datos) {
    const ctx = document.getElementById('chart-ventas-mensuales').getContext('2d');
    
    if (chartVentasMensuales) {
        chartVentasMensuales.destroy();
    }
    
    chartVentasMensuales = new Chart(ctx, {
        type: 'line',
        data: {
            labels: datos.map(d => formatearMes(d.mes)),
            datasets: [{
                label: 'Ingresos',
                data: datos.map(d => d.ingresos),
                borderColor: '#8b0000',
                backgroundColor: 'rgba(139, 0, 0, 0.1)',
                tension: 0.4,
                fill: true
            }, {
                label: 'Pedidos',
                data: datos.map(d => d.pedidos),
                borderColor: '#ffc107',
                backgroundColor: 'rgba(255, 193, 7, 0.1)',
                tension: 0.4,
                yAxisID: 'y1'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top'
                },
                title: {
                    display: true,
                    text: 'Evolución de Ventas e Ingresos'
                }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Ingresos ($)'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Número de Pedidos'
                    },
                    grid: {
                        drawOnChartArea: false
                    }
                }
            }
        }
    });
}

// Gráfico de productos más vendidos
function crearGraficoProductosTop(datos) {
    const ctx = document.getElementById('chart-productos-top').getContext('2d');
    
    if (chartProductosTop) {
        chartProductosTop.destroy();
    }
    
    chartProductosTop = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: datos.map(d => d.nombre.length > 15 ? d.nombre.substring(0, 15) + '...' : d.nombre),
            datasets: [{
                label: 'Unidades Vendidas',
                data: datos.map(d => d.vendido),
                backgroundColor: [
                    '#8b0000',
                    '#a50000',
                    '#bf0000',
                    '#d90000',
                    '#f30000'
                ],
                borderColor: '#8b0000',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                },
                title: {
                    display: true,
                    text: 'Top 5 Productos Más Vendidos'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Unidades'
                    }
                }
            }
        }
    });
}

// Gráfico de ventas por categoría
function crearGraficoCategorias(datos) {
    const ctx = document.getElementById('chart-categorias').getContext('2d');
    
    if (chartCategorias) {
        chartCategorias.destroy();
    }
    
    const colores = [
        '#8b0000', '#ffc107', '#28a745', '#17a2b8', '#dc3545',
        '#6f42c1', '#fd7e14', '#20c997', '#6c757d', '#e83e8c'
    ];
    
    chartCategorias = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: datos.map(d => d.categoria.charAt(0).toUpperCase() + d.categoria.slice(1)),
            datasets: [{
                data: datos.map(d => d.total_vendido),
                backgroundColor: colores.slice(0, datos.length),
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right'
                },
                title: {
                    display: true,
                    text: 'Distribución por Categoría'
                }
            }
        }
    });
}

// Gráfico de tendencias diarias
function crearGraficoTendencias(datos) {
    const ctx = document.getElementById('chart-tendencias').getContext('2d');
    
    if (chartTendencias) {
        chartTendencias.destroy();
    }
    
    chartTendencias = new Chart(ctx, {
        type: 'line',
        data: {
            labels: datos.map(d => formatearFecha(d.fecha)),
            datasets: [{
                label: 'Ingresos Diarios',
                data: datos.map(d => d.ingresos),
                borderColor: '#28a745',
                backgroundColor: 'rgba(40, 167, 69, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                },
                title: {
                    display: true,
                    text: 'Tendencia de Ingresos (Últimos 30 días)'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Ingresos ($)'
                    }
                }
            }
        }
    });
}

// Actualizar insights y predicciones
function actualizarInsights(tendencias) {
    const predicciones = tendencias.predicciones;
    
    // Actualizar predicciones
    document.getElementById('prediccion-mes').textContent = `$${predicciones.prediccion_siguiente_mes.toLocaleString()}`;
    document.getElementById('tendencia-general').textContent = predicciones.tendencia.charAt(0).toUpperCase() + predicciones.tendencia.slice(1);
    document.getElementById('crecimiento-promedio').textContent = `${(predicciones.crecimiento_promedio || 0).toFixed(1)}%`;
    
    // Actualizar clase de tendencia
    const tendenciaElement = document.getElementById('tendencia-general');
    tendenciaElement.className = `prediction-trend ${predicciones.tendencia}`;
    
    // Productos en tendencia
    const productosContainer = document.getElementById('productos-tendencia');
    if (tendencias.productos_tendencia.length > 0) {
        productosContainer.innerHTML = tendencias.productos_tendencia.map(producto => `
            <div class="trending-item">
                <div class="trending-info">
                    <strong>${producto.nombre}</strong>
                    <small>${producto.categoria}</small>
                </div>
                <div class="trending-value">
                    <span class="trending-number">${producto.ventas_recientes}</span>
                    <small>ventas</small>
                </div>
            </div>
        `).join('');
    } else {
        productosContainer.innerHTML = '<p class="no-data">No hay productos en tendencia</p>';
    }
}

// Cargar resumen detallado
async function cargarResumenDetallado() {
    try {
        // Últimas ventas - usar datos reales de pedidos
        const response = await fetch(`${API_URL}/ventas`);
        const ventasData = await response.json();
        
        if (ventasData.success && ventasData.ventas && ventasData.ventas.length > 0) {
            const ultimasVentas = ventasData.ventas.slice(0, 5);
            const ventasContainer = document.getElementById('ultimas-ventas');
            
            ventasContainer.innerHTML = ultimasVentas.map(venta => `
                <div class="summary-item">
                    <div class="summary-info">
                        <strong>${venta.cliente}</strong>
                        <small>${formatearFecha(venta.fecha)}</small>
                    </div>
                    <div class="summary-value">
                        $${venta.total.toLocaleString()}
                    </div>
                </div>
            `).join('');
        } else {
            // Mostrar mensaje si no hay datos reales
            document.getElementById('ultimas-ventas').innerHTML = `
                <div class="no-data">
                    <i class="fas fa-info-circle"></i>
                    <p>No hay ventas registradas aún</p>
                    <small>Las ventas aparecerán aquí cuando los clientes realicen pedidos</small>
                </div>
            `;
        }
        
        // Stock crítico
        const stockResponse = await fetch(`${API_URL}/inventario/reportes/stock-bajo`);
        const stockData = await stockResponse.json();
        
        if (stockData.success && stockData.productos_stock_bajo) {
            const stockContainer = document.getElementById('stock-critico');
            
            if (stockData.productos_stock_bajo.length > 0) {
                stockContainer.innerHTML = stockData.productos_stock_bajo.slice(0, 5).map(producto => `
                    <div class="summary-item alert">
                        <div class="summary-info">
                            <strong>${producto.nombre}</strong>
                            <small>Código: ${producto.codigo}</small>
                        </div>
                        <div class="summary-value">
                            <span class="stock-value">${producto.stock_actual}</span>
                            <small>/ ${producto.stock_minimo}</small>
                        </div>
                    </div>
                `).join('');
            } else {
                stockContainer.innerHTML = '<p class="no-data success"><i class="fas fa-check-circle"></i> Todo el stock está en niveles normales</p>';
            }
        }
        
    } catch (error) {
        console.error('Error cargando resumen:', error);
    }
}

// ===== DATOS DE EJEMPLO =====

// Crear datos de ejemplo
async function crearDatosEjemplo() {
    if (!confirm('¿Crear datos de ejemplo para el dashboard? Esto agregará productos, ventas y movimientos de prueba.')) {
        return;
    }
    
    try {
        mostrarLoading(true);
        
        const response = await fetch(`${API_URL}/crear-datos-ejemplo`, {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (data.success) {
            mostrarExito('Datos de ejemplo creados exitosamente');
            // Recargar dashboard con nuevos datos
            setTimeout(() => {
                cargarDashboard();
            }, 1000);
        } else {
            mostrarError('Error creando datos: ' + data.error);
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error de conexión al crear datos');
    } finally {
        mostrarLoading(false);
    }
}

// ===== EXPORTACIÓN =====

// Exportar a Excel
function exportarExcel() {
    document.getElementById('export-modal').style.display = 'flex';
}

// Exportar a PDF
function exportarPDF() {
    document.getElementById('export-modal').style.display = 'flex';
}

// Descargar Excel
async function descargarExcel() {
    try {
        mostrarLoading(true);
        
        const response = await fetch(`${API_URL}/dashboard/exportar-excel`, {
            method: 'POST'
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `reporte_inventario_${new Date().toISOString().slice(0, 10)}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            mostrarExito('Archivo Excel descargado exitosamente');
            cerrarModalExport();
        } else {
            const errorData = await response.json();
            mostrarError('Error descargando Excel: ' + errorData.error);
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error de conexión al descargar Excel');
    } finally {
        mostrarLoading(false);
    }
}

// Descargar PDF
async function descargarPDF() {
    try {
        mostrarLoading(true);
        
        const response = await fetch(`${API_URL}/dashboard/exportar-pdf`, {
            method: 'POST'
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `reporte_dashboard_${new Date().toISOString().slice(0, 10)}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            mostrarExito('Archivo PDF descargado exitosamente');
            cerrarModalExport();
        } else {
            const errorData = await response.json();
            mostrarError('Error descargando PDF: ' + errorData.error);
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error de conexión al descargar PDF');
    } finally {
        mostrarLoading(false);
    }
}

// ===== UTILIDADES =====

// Formatear mes
function formatearMes(mesString) {
    const [año, mes] = mesString.split('-');
    const meses = [
        'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
        'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
    ];
    return `${meses[parseInt(mes) - 1]} ${año}`;
}

// Formatear fecha
function formatearFecha(fechaString) {
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString('es-CO', {
        day: '2-digit',
        month: '2-digit'
    });
}

// Modal de exportación
function cerrarModalExport() {
    document.getElementById('export-modal').style.display = 'none';
}

// Loading
function mostrarLoading(mostrar) {
    document.getElementById('loading-overlay').style.display = mostrar ? 'flex' : 'none';
}

// Notificaciones
function mostrarExito(mensaje) {
    mostrarNotificacion(mensaje, 'success');
}

function mostrarError(mensaje) {
    mostrarNotificacion(mensaje, 'error');
}

function mostrarNotificacion(mensaje, tipo) {
    const notification = document.createElement('div');
    notification.className = `notification ${tipo}`;
    notification.innerHTML = `
        <i class="fas ${tipo === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${mensaje}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

// Actualizar gráficos según controles
function actualizarGraficoVentas() {
    // Implementar filtro por período si es necesario
    console.log('Actualizando gráfico de ventas...');
}

function actualizarGraficoProductos() {
    // Implementar filtro por período si es necesario
    console.log('Actualizando gráfico de productos...');
}

// Cerrar modal al hacer click fuera
window.onclick = function(event) {
    const modal = document.getElementById('export-modal');
    if (event.target === modal) {
        cerrarModalExport();
    }
};

// Función de sincronización
async function sincronizarDatos() {
    try {
        mostrarLoading(true);
        
        const response = await fetch(`${API_URL}/sincronizar-datos`, {
             method: 'POST'
         });
        
        const data = await response.json();
        
        if (data.success) {
            mostrarExito('Datos sincronizados exitosamente');
            // Recargar dashboard con datos actualizados
            setTimeout(() => {
                cargarDashboard();
            }, 1000);
        } else {
            mostrarError('Error sincronizando datos: ' + data.error);
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error de conexión al sincronizar datos');
    } finally {
        mostrarLoading(false);
    }
}

// Auto-refresh cada 5 minutos
setInterval(() => {
    console.log('Auto-refresh dashboard...');
    cargarDashboard();
}, 5 * 60 * 1000);

// Función para refrescar manualmente
function refrescarDashboard() {
    cargarDashboard();
}