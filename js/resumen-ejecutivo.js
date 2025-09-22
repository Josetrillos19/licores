// JavaScript para Resumen Ejecutivo
const API_URL = 'http://127.0.0.1:5000/api';

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    verificarAutenticacion();
    cargarResumen();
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

// Cargar resumen completo
async function cargarResumen() {
    try {
        mostrarLoading(true);
        
        // Cargar datos en paralelo
        const [resumenNegocio, clientesFrecuentes, alertasStock] = await Promise.all([
            cargarResumenNegocio(),
            cargarClientesFrecuentes(),
            cargarAlertasStock()
        ]);
        
        if (resumenNegocio) {
            actualizarMetricasResumen(resumenNegocio);
        }
        
        if (clientesFrecuentes) {
            mostrarClientesFrecuentes(clientesFrecuentes);
        }
        
        if (alertasStock) {
            mostrarAlertasStock(alertasStock);
        }
        
        actualizarEstadoNegocio();
        
    } catch (error) {
        console.error('Error cargando resumen:', error);
        mostrarError('Error cargando el resumen ejecutivo');
    } finally {
        mostrarLoading(false);
    }
}

// Cargar resumen del negocio
async function cargarResumenNegocio() {
    try {
        const response = await fetch(`${API_URL}/resumen-negocio`);
        const data = await response.json();
        
        if (data.success) {
            return data.resumen;
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Error cargando resumen del negocio:', error);
        return null;
    }
}

// Cargar clientes frecuentes
async function cargarClientesFrecuentes() {
    try {
        const response = await fetch(`${API_URL}/clientes-frecuentes`);
        const data = await response.json();
        
        if (data.success) {
            return data.clientes_frecuentes;
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Error cargando clientes frecuentes:', error);
        return null;
    }
}

// Cargar alertas de stock
async function cargarAlertasStock() {
    try {
        const response = await fetch(`${API_URL}/alertas-stock`);
        const data = await response.json();
        
        if (data.success) {
            return data.alertas_stock;
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Error cargando alertas de stock:', error);
        return null;
    }
}

// Actualizar métricas del resumen
function actualizarMetricasResumen(resumen) {
    // Ventas de hoy
    document.getElementById('ventas-hoy-total').textContent = `$${resumen.ventas_hoy.total.toLocaleString()}`;
    document.getElementById('ventas-hoy-cantidad').textContent = `${resumen.ventas_hoy.cantidad} pedidos`;
    
    // Ventas del mes
    document.getElementById('ventas-mes-total').textContent = `$${resumen.ventas_mes.total.toLocaleString()}`;
    document.getElementById('ventas-mes-cantidad').textContent = `${resumen.ventas_mes.cantidad} pedidos`;
    
    // Producto más vendido
    document.getElementById('producto-top-nombre').textContent = resumen.producto_mas_vendido.nombre;
    document.getElementById('producto-top-cantidad').textContent = `${resumen.producto_mas_vendido.cantidad} unidades`;
    
    // Stock crítico
    document.getElementById('stock-critico-count').textContent = resumen.productos_stock_bajo;
    const stockStatus = document.getElementById('stock-critico-status');
    if (resumen.productos_stock_bajo === 0) {
        stockStatus.textContent = 'Todo normal';
        stockStatus.className = 'metric-trend positive';
    } else {
        stockStatus.textContent = 'Requiere atención';
        stockStatus.className = 'metric-trend alert';
    }
}

// Mostrar clientes frecuentes
function mostrarClientesFrecuentes(clientes) {
    const container = document.getElementById('clientes-frecuentes-lista');
    
    if (clientes.length === 0) {
        container.innerHTML = '<p class="no-data">No hay clientes frecuentes aún</p>';
        return;
    }
    
    container.innerHTML = clientes.map(cliente => `
        <div class="trending-item">
            <div class="trending-info">
                <strong>${cliente.nombre}</strong>
                <small>${cliente.email}</small>
            </div>
            <div class="trending-value">
                <span class="trending-number">$${cliente.total_gastado.toLocaleString()}</span>
                <small>${cliente.total_pedidos} pedidos</small>
            </div>
        </div>
    `).join('');
}

// Mostrar alertas de stock
function mostrarAlertasStock(alertas) {
    const container = document.getElementById('alertas-stock-lista');
    
    if (alertas.length === 0) {
        container.innerHTML = `
            <div class="no-data success">
                <i class="fas fa-check-circle"></i>
                <p>Todo el stock está en niveles normales</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = alertas.slice(0, 5).map(alerta => `
        <div class="summary-item alert">
            <div class="summary-info">
                <strong>${alerta.nombre}</strong>
                <small>${alerta.categoria} - $${alerta.precio.toLocaleString()}</small>
            </div>
            <div class="summary-value">
                <span class="stock-value ${alerta.nivel_alerta.toLowerCase()}">${alerta.stock_actual}</span>
                <small>/ ${alerta.stock_minimo}</small>
            </div>
        </div>
    `).join('');
}

// Actualizar estado del negocio
function actualizarEstadoNegocio() {
    const estadoGeneral = document.getElementById('estado-general');
    const ultimaActualizacion = document.getElementById('ultima-actualizacion');
    
    // Determinar estado basado en métricas
    const ventasHoy = parseInt(document.getElementById('ventas-hoy-cantidad').textContent);
    const stockCritico = parseInt(document.getElementById('stock-critico-count').textContent);
    
    let estado = 'Excelente';
    let claseEstado = 'success';
    
    if (stockCritico > 5) {
        estado = 'Requiere Atención';
        claseEstado = 'warning';
    } else if (stockCritico > 0) {
        estado = 'Bueno';
        claseEstado = 'info';
    }
    
    if (ventasHoy === 0) {
        estado = 'Sin Ventas Hoy';
        claseEstado = 'warning';
    }
    
    estadoGeneral.textContent = estado;
    estadoGeneral.className = `status-value ${claseEstado}`;
    
    // Actualizar timestamp
    ultimaActualizacion.textContent = new Date().toLocaleString('es-CO', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Funciones de utilidad
function mostrarLoading(mostrar) {
    document.getElementById('loading-overlay').style.display = mostrar ? 'flex' : 'none';
}

function mostrarError(mensaje) {
    const notification = document.createElement('div');
    notification.className = 'notification error';
    notification.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${mensaje}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

// Auto-refresh cada 5 minutos
setInterval(() => {
    console.log('Auto-refresh resumen ejecutivo...');
    cargarResumen();
}, 5 * 60 * 1000);

// Estilos adicionales para el resumen
const estilosAdicionales = `
<style>
.quick-actions {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.quick-action-btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    background: var(--primary-color);
    color: white;
    border: none;
    border-radius: var(--border-radius);
    cursor: pointer;
    transition: var(--transition);
    text-decoration: none;
    font-size: 0.9rem;
}

.quick-action-btn:hover {
    background: #a50000;
    transform: translateY(-2px);
}

.business-status {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.status-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--border-color);
}

.status-item:last-child {
    border-bottom: none;
}

.status-label {
    color: var(--text-light);
    font-weight: 500;
}

.status-value {
    font-weight: 600;
}

.status-value.success {
    color: var(--success-color);
}

.status-value.warning {
    color: var(--warning-color);
}

.status-value.info {
    color: var(--info-color);
}

.stock-value.crítico {
    color: var(--danger-color);
    font-weight: bold;
}

.stock-value.bajo {
    color: var(--warning-color);
    font-weight: bold;
}
</style>
`;

// Agregar estilos al documento
document.head.insertAdjacentHTML('beforeend', estilosAdicionales);