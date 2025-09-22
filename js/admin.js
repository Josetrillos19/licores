// JavaScript para el panel de administración
const API_URL = 'http://127.0.0.1:5000/api';

// Verificar autenticación al cargar la página
document.addEventListener('DOMContentLoaded', function() {
    verificarAutenticacion();
    cargarInventario();
    actualizarEstadisticas();
    configurarEventos();
    cargarNotificaciones();
    
    // Actualizar datos cada 30 segundos
    setInterval(() => {
        cargarInventario();
        actualizarEstadisticas();
        cargarNotificaciones();
    }, 30000);
});

// Configurar eventos de los botones
function configurarEventos() {
    // Botón de logout
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            cerrarSesion();
        });
    }
    
    // Botón de limpiar notificaciones
    const clearAllBtn = document.getElementById('clearAllBtn');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', limpiarTodasNotificaciones);
    }
    
    // Configurar dropdown del usuario
    configurarDropdownUsuario();
    
    // Configurar menú móvil
    configurarMenuMovil();
}

function configurarDropdownUsuario() {
    const userDropdown = document.getElementById('userDropdown');
    const userDropdownBtn = document.getElementById('userDropdownBtn');
    const userDropdownMenu = document.getElementById('userDropdownMenu');

    if (userDropdownBtn && userDropdown) {
        // Toggle dropdown al hacer clic en el botón
        userDropdownBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            userDropdown.classList.toggle('active');
        });

        // Cerrar dropdown al hacer clic fuera
        document.addEventListener('click', function(e) {
            if (!userDropdown.contains(e.target)) {
                userDropdown.classList.remove('active');
            }
        });

        // Prevenir que el dropdown se cierre al hacer clic dentro del menú
        if (userDropdownMenu) {
            userDropdownMenu.addEventListener('click', function(e) {
                e.stopPropagation();
            });
        }
    }
}

// Función para configurar el menú móvil
function configurarMenuMovil() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const navMenu = document.getElementById('navMenu');
    
    if (mobileMenuToggle && navMenu) {
        mobileMenuToggle.addEventListener('click', function() {
            navMenu.classList.toggle('active');
            
            // Cambiar icono del botón
            const icon = this.querySelector('i');
            if (navMenu.classList.contains('active')) {
                icon.className = 'fas fa-times';
            } else {
                icon.className = 'fas fa-bars';
            }
        });
        
        // Cerrar menú al hacer clic en un enlace
        const navLinks = navMenu.querySelectorAll('a');
        navLinks.forEach(link => {
            link.addEventListener('click', function() {
                navMenu.classList.remove('active');
                const icon = mobileMenuToggle.querySelector('i');
                icon.className = 'fas fa-bars';
            });
        });
        
        // Cerrar menú al hacer clic fuera
        document.addEventListener('click', function(e) {
            if (!mobileMenuToggle.contains(e.target) && !navMenu.contains(e.target)) {
                navMenu.classList.remove('active');
                const icon = mobileMenuToggle.querySelector('i');
                icon.className = 'fas fa-bars';
            }
        });
        
        // Cerrar menú al cambiar tamaño de ventana
        window.addEventListener('resize', function() {
            if (window.innerWidth > 768) {
                navMenu.classList.remove('active');
                const icon = mobileMenuToggle.querySelector('i');
                icon.className = 'fas fa-bars';
            }
        });
    }
}

// Función para mostrar alerta profesional de confirmación
function mostrarAlertaConfirmacion(titulo, mensaje, callback) {
    const alertaDiv = document.createElement('div');
    alertaDiv.className = 'alerta-profesional-overlay';
    alertaDiv.innerHTML = `
        <div class="alerta-profesional">
            <div class="alerta-header">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>${titulo}</h3>
            </div>
            <div class="alerta-body">
                <p>${mensaje}</p>
            </div>
            <div class="alerta-footer">
                <button class="btn-cancelar" onclick="cerrarAlertaProfesional()">Cancelar</button>
                <button class="btn-confirmar" onclick="confirmarAccion()">Confirmar</button>
            </div>
        </div>
    `;
    
    // Agregar estilos
    const estilos = document.createElement('style');
    estilos.innerHTML = `
        .alerta-profesional-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
            animation: fadeIn 0.3s ease;
        }
        .alerta-profesional {
            background: white;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            max-width: 400px;
            width: 90%;
            animation: slideInUp 0.3s ease;
        }
        .alerta-header {
            padding: 20px 20px 10px;
            text-align: center;
            border-bottom: 1px solid #eee;
        }
        .alerta-header i {
            font-size: 2rem;
            color: #ff6b6b;
            margin-bottom: 10px;
        }
        .alerta-header h3 {
            margin: 0;
            color: #333;
            font-size: 1.2rem;
        }
        .alerta-body {
            padding: 20px;
            text-align: center;
        }
        .alerta-body p {
            margin: 0;
            color: #666;
            line-height: 1.5;
        }
        .alerta-footer {
            padding: 10px 20px 20px;
            display: flex;
            gap: 10px;
            justify-content: center;
        }
        .btn-cancelar, .btn-confirmar {
            padding: 10px 20px;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-weight: 500;
            transition: all 0.3s ease;
        }
        .btn-cancelar {
            background: #f8f9fa;
            color: #666;
            border: 1px solid #ddd;
        }
        .btn-cancelar:hover {
            background: #e9ecef;
        }
        .btn-confirmar {
            background: #ff6b6b;
            color: white;
        }
        .btn-confirmar:hover {
            background: #ff5252;
        }
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        @keyframes slideInUp {
            from { transform: translateY(30px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }
    `;
    
    document.head.appendChild(estilos);
    document.body.appendChild(alertaDiv);
    
    // Función global para cerrar alerta
    window.cerrarAlertaProfesional = function() {
        alertaDiv.remove();
        estilos.remove();
    };
    
    // Función global para confirmar
    window.confirmarAccion = function() {
        callback();
        cerrarAlertaProfesional();
    };
}

// Función para cerrar sesión
function cerrarSesion() {
    mostrarAlertaConfirmacion(
        'Cerrar Sesión',
        '¿Estás seguro de que deseas cerrar tu sesión actual?',
        function() {
            // Limpiar datos de autenticación
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('user');
            
            // Mostrar mensaje y redirigir
            mostrarExito('Sesión cerrada exitosamente');
            
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        }
    );
}

// Verificar si el usuario está autenticado
function verificarAutenticacion() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (!isLoggedIn || isLoggedIn !== 'true') {
        // Redirigir al login si no está autenticado
        window.location.href = 'login.html';
        return;
    }
    
    // Actualizar información del usuario en la interfaz
    const userNameElements = document.querySelectorAll('.welcome-badge span, .user-info span');
    userNameElements.forEach(element => {
        if (element.textContent.includes('admin')) {
            element.textContent = `Bienvenido, ${user.nombre || 'Admin'}`;
        }
    });
}

// Función para cargar productos en la tabla de inventario
async function cargarInventario() {
    try {
        const response = await fetch(`${API_URL}/productos`);
        if (!response.ok) {
            throw new Error('Error al cargar productos');
        }
        const productos = await response.json();
        mostrarInventario(productos);
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al cargar el inventario');
    }
}

// Función para mostrar productos en la tabla
function mostrarInventario(productos) {
    const tbody = document.getElementById('inventory-tbody');
    if (!tbody) return;
    
    if (productos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 2rem; color: #666;">
                    <i class="fas fa-box-open" style="font-size: 2rem; margin-bottom: 1rem; display: block;"></i>
                    No hay productos en el inventario
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = productos.map(producto => `
        <tr>
            <td>${producto.id}</td>
            <td>
                <img src="${producto.imagen || '/images/default-product.jpg'}" 
                     alt="${producto.nombre}" 
                     style="width: 40px; height: 40px; border-radius: 8px; object-fit: cover;">
            </td>
            <td>${producto.nombre}</td>
            <td>${producto.descripcion || 'Sin descripción'}</td>
            <td>
                <span class="category-badge category-${producto.categoria}">
                    ${producto.categoria}
                </span>
            </td>
            <td style="font-weight: 600; color: #2E7D32;">$${parseFloat(producto.precio).toLocaleString()}</td>
            <td>
                <span class="stock-badge ${producto.stock < 10 ? 'low-stock' : 'normal-stock'}">
                    ${producto.stock || 'N/A'}
                </span>
            </td>
            <td>
                <button class="table-action-btn edit" onclick="editarProducto(${producto.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="table-action-btn delete" onclick="eliminarProducto(${producto.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Función para mostrar errores
function mostrarError(mensaje) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-triangle"></i>
        ${mensaje}
    `;
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #FF6B6B;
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
    }, 5000);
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

// Funciones para las acciones de productos
function editarProducto(id) {
    // Aquí se implementaría la lógica para editar producto
    mostrarExito(`Editando producto ID: ${id}`);
    console.log('Editar producto:', id);
}

function eliminarProducto(id) {
    mostrarAlertaConfirmacion(
        'Eliminar Producto',
        `¿Estás seguro de que deseas eliminar el producto con ID: ${id}? Esta acción no se puede deshacer.`,
        function() {
            // Aquí se implementaría la lógica para eliminar producto
            mostrarExito(`Producto ID: ${id} eliminado`);
            console.log('Eliminar producto:', id);
            // Recargar inventario después de eliminar
            setTimeout(() => {
                cargarInventario();
            }, 1000);
        }
    );
}

// Funciones para las acciones rápidas
function agregarProducto() {
    mostrarExito('Redirigiendo a formulario de nuevo producto...');
    setTimeout(() => {
        window.location.href = 'agregar-producto.html';
    }, 1000);
}

function agregarCliente() {
    mostrarExito('Redirigiendo a formulario de nuevo cliente...');
    setTimeout(() => {
        window.location.href = 'agregar-cliente.html';
    }, 1000);
}

function editarInventario() {
    mostrarExito('Abriendo editor de inventario...');
    console.log('Editar inventario');
}

function verReportes() {
    mostrarExito('Generando reporte PDF...');
    
    // Crear un enlace temporal para descargar el PDF
    const link = document.createElement('a');
    link.href = `${API_URL}/reportes/pdf`;
    link.download = `reporte_surtilicores_${new Date().toISOString().slice(0,10)}.pdf`;
    
    // Agregar el enlace al DOM, hacer clic y removerlo
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    console.log('Descargando reporte PDF...');
}

// Funciones para consultas
function consultarProductos() {
    mostrarExito('Cargando consulta de productos...');
    console.log('Consultar productos');
}

function consultarClientes() {
    mostrarExito('Cargando consulta de clientes...');
    console.log('Consultar clientes');
}

function configurarSistema() {
    mostrarExito('Abriendo configuración del sistema...');
    console.log('Configurar sistema');
}

// Función para actualizar estadísticas
async function actualizarEstadisticas() {
    try {
        // Obtener estadísticas reales desde la API
        const response = await fetch(`${API_URL}/admin/estadisticas`);
        if (!response.ok) {
            throw new Error('Error al obtener estadísticas');
        }
        
        const stats = await response.json();
        
        // Actualizar las tarjetas de estadísticas con animación
        const statCards = document.querySelectorAll('.stat-card');
        statCards.forEach((card, index) => {
            const h3 = card.querySelector('h3');
            if (h3) {
                switch(index) {
                    case 0: // Ventas Totales
                        animateNumber(h3, 0, stats.ventas_totales || 0);
                        break;
                    case 1: // Ingresos
                        const ingresos = stats.ingresos || 0;
                        h3.textContent = `$ ${ingresos.toLocaleString()}`;
                        break;
                    case 2: // Productos
                        animateNumber(h3, 0, stats.productos || 0);
                        break;
                    case 3: // Clientes
                        animateNumber(h3, 0, stats.clientes || 0);
                        break;
                }
            }
        });
    } catch (error) {
        console.error('Error al actualizar estadísticas:', error);
        // En caso de error, mostrar valores por defecto
        const statCards = document.querySelectorAll('.stat-card');
        statCards.forEach((card, index) => {
            const h3 = card.querySelector('h3');
            if (h3) {
                switch(index) {
                    case 0:
                        h3.textContent = '0';
                        break;
                    case 1:
                        h3.textContent = '$ 0';
                        break;
                    case 2:
                        h3.textContent = '0';
                        break;
                    case 3:
                        h3.textContent = '0';
                        break;
                }
            }
        });
    }
}

// Función para animar números
function animateNumber(element, start, end, duration = 1000) {
    const startTime = performance.now();
    const difference = end - start;
    
    function updateNumber(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const current = Math.floor(start + (difference * progress));
        element.textContent = current;
        
        if (progress < 1) {
            requestAnimationFrame(updateNumber);
        }
    }
    
    requestAnimationFrame(updateNumber);
}

// Event listeners para los botones
document.addEventListener('DOMContentLoaded', function() {
    // Cargar datos iniciales
    cargarInventario();
    actualizarEstadisticas();
    
    // Agregar event listeners a los botones de acción
    const actionButtons = document.querySelectorAll('.action-btn');
    actionButtons.forEach((btn, index) => {
        btn.addEventListener('click', function() {
            switch(index) {
                case 0:
                    agregarProducto();
                    break;
                case 1:
                    agregarCliente();
                    break;
                case 2:
                    editarInventario();
                    break;
                case 3:
                    verReportes();
                    break;
            }
        });
    });
    
    // Agregar event listeners a los botones de consulta
    const queryButtons = document.querySelectorAll('.query-btn');
    queryButtons.forEach((btn, index) => {
        btn.addEventListener('click', function() {
            switch(index) {
                case 0:
                    consultarProductos();
                    break;
                case 1:
                    consultarClientes();
                    break;
                case 2:
                    configurarSistema();
                    break;
            }
        });
    });
    
    // Agregar efecto de ripple a los botones
    addRippleEffect();
});

// Función para agregar efecto ripple a los botones
function addRippleEffect() {
    const buttons = document.querySelectorAll('.action-btn, .query-btn, .table-action-btn');
    
    buttons.forEach(button => {
        button.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                background: rgba(255, 255, 255, 0.5);
                border-radius: 50%;
                transform: scale(0);
                animation: ripple 0.6s linear;
                pointer-events: none;
            `;
            
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
        });
    });
}

// Agregar estilos CSS dinámicamente
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .category-badge {
        padding: 0.3rem 0.8rem;
        border-radius: 15px;
        font-size: 0.8rem;
        font-weight: 600;
        text-transform: capitalize;
    }
    
    .category-whisky {
        background: #FFE0B2;
        color: #E65100;
    }
    
    .category-cerveza {
        background: #FFF3E0;
        color: #F57C00;
    }
    
    .category-aguardiente {
        background: #E8F5E8;
        color: #2E7D32;
    }
    
    .stock-badge {
        padding: 0.3rem 0.8rem;
        border-radius: 15px;
        font-size: 0.8rem;
        font-weight: 600;
    }
    
    .normal-stock {
        background: #E8F5E8;
        color: #2E7D32;
    }
    
    .low-stock {
        background: #FFEBEE;
        color: #C62828;
    }
`;
document.head.appendChild(style);

// ===== FUNCIONES DE MODAL DE CONFIRMACIÓN =====

// Función para mostrar modal de confirmación personalizado
function mostrarModalConfirmacion(titulo, mensaje, advertencia, callback) {
    // Crear overlay del modal
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'modalConfirmacionOverlay';
    
    // Crear contenido del modal
    overlay.innerHTML = `
        <div class="modal-confirmation">
            <div class="modal-confirmation-header">
                <div class="modal-icon-warning">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h3>${titulo}</h3>
            </div>
            <div class="modal-confirmation-body">
                <p>${mensaje}</p>
                <div class="modal-warning">
                    <i class="fas fa-info-circle"></i>
                    <span>${advertencia}</span>
                </div>
            </div>
            <div class="modal-confirmation-footer">
                <button class="btn-modal-cancelar" onclick="cerrarModalConfirmacion()">
                    <i class="fas fa-times"></i>
                    Cancelar
                </button>
                <button class="btn-modal-confirmar" onclick="confirmarAccionModal()">
                    <i class="fas fa-trash"></i>
                    Eliminar
                </button>
            </div>
        </div>
    `;
    
    // Agregar al DOM
    document.body.appendChild(overlay);
    
    // Mostrar modal con animación
    setTimeout(() => {
        overlay.classList.add('show');
    }, 10);
    
    // Guardar callback para usar en confirmación
    window.modalCallback = callback;
    
    // Cerrar modal al hacer clic en el overlay
    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) {
            cerrarModalConfirmacion();
        }
    });
    
    // Cerrar modal con tecla Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            cerrarModalConfirmacion();
        }
    });
}

// Función para cerrar modal de confirmación
function cerrarModalConfirmacion() {
    const overlay = document.getElementById('modalConfirmacionOverlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => {
            overlay.remove();
        }, 300);
    }
    // Limpiar callback
    window.modalCallback = null;
}

// Función para confirmar acción del modal
function confirmarAccionModal() {
    if (window.modalCallback && typeof window.modalCallback === 'function') {
        window.modalCallback();
    }
    cerrarModalConfirmacion();
}

// ===== FUNCIONES DE NOTIFICACIONES =====

// Función para cargar notificaciones
async function cargarNotificaciones() {
    try {
        const response = await fetch(`${API_URL}/notificaciones`);
        if (!response.ok) {
            throw new Error('Error al cargar notificaciones');
        }
        const data = await response.json();
        const notificaciones = data.notificaciones || [];
        mostrarNotificaciones(notificaciones);
        actualizarContadorNotificaciones(notificaciones);
    } catch (error) {
        console.error('Error al cargar notificaciones:', error);
    }
}

// Función para mostrar notificaciones en la interfaz
function mostrarNotificaciones(notificaciones) {
    const container = document.getElementById('notificationsContainer');
    if (!container) return;
    
    if (notificaciones.length === 0) {
        container.innerHTML = `
            <div class="no-notifications">
                <i class="fas fa-bell-slash"></i>
                <p>No hay notificaciones</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = notificaciones.map(notif => `
        <div class="notification-item ${!notif.leida ? 'unread' : ''} ${notif.tipo}" data-id="${notif.id_notificacion}">
            <div class="notification-icon">
                <i class="fas ${getIconoNotificacion(notif.tipo)}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-header">
                    <h4>${notif.titulo}</h4>
                    <span class="notification-time">${formatearFecha(notif.fecha_creacion)}</span>
                </div>
                <p class="notification-message">${notif.mensaje}</p>
            </div>
            <div class="notification-actions">
                ${!notif.leida ? `<button class="mark-read-btn" onclick="marcarComoLeida(${notif.id_notificacion})" title="Marcar como leída"><i class="fas fa-check"></i></button>` : ''}
                <button class="delete-notification-btn" onclick="eliminarNotificacion(${notif.id_notificacion})" title="Eliminar"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

// Función para obtener el icono según el tipo de notificación
function getIconoNotificacion(tipo) {
    switch(tipo) {
        case 'stock_bajo': return 'fa-exclamation-triangle';
        case 'cliente_nuevo': return 'fa-user-plus';
        case 'compra_realizada': return 'fa-shopping-cart';
        default: return 'fa-bell';
    }
}

// Función para formatear fecha
function formatearFecha(fecha) {
    const ahora = new Date();
    const fechaNotif = new Date(fecha);
    const diferencia = ahora - fechaNotif;
    
    const minutos = Math.floor(diferencia / (1000 * 60));
    const horas = Math.floor(diferencia / (1000 * 60 * 60));
    const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24));
    
    if (minutos < 1) return 'Ahora';
    if (minutos < 60) return `${minutos}m`;
    if (horas < 24) return `${horas}h`;
    if (dias < 7) return `${dias}d`;
    
    return fechaNotif.toLocaleDateString();
}

// Función para actualizar contador de notificaciones
function actualizarContadorNotificaciones(notificaciones) {
    const contador = document.getElementById('notificationCount');
    if (!contador) return;
    
    const noLeidas = notificaciones.filter(n => !n.leida).length;
    contador.textContent = noLeidas;
    contador.style.display = noLeidas > 0 ? 'inline' : 'none';
}

// Función para marcar notificación como leída
async function marcarComoLeida(id) {
    try {
        const response = await fetch(`${API_URL}/notificaciones/${id}/marcar-leida`, {
            method: 'PUT'
        });
        
        if (response.ok) {
            cargarNotificaciones(); // Recargar notificaciones
        }
    } catch (error) {
        console.error('Error al marcar notificación como leída:', error);
        mostrarError('Error al marcar notificación como leída');
    }
}

// Función para eliminar notificación
async function eliminarNotificacion(id) {
    mostrarModalConfirmacion(
        '¿Eliminar notificación?',
        'Esta acción no se puede deshacer.',
        'Esta notificación será eliminada permanentemente.',
        async () => {
            try {
                const response = await fetch(`${API_URL}/notificaciones/${id}`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    cargarNotificaciones(); // Recargar notificaciones
                    mostrarExito('Notificación eliminada');
                }
            } catch (error) {
                console.error('Error al eliminar notificación:', error);
                mostrarError('Error al eliminar notificación');
            }
        }
    );
}

// Función para limpiar todas las notificaciones
async function limpiarTodasNotificaciones() {
    mostrarModalConfirmacion(
        '¿Eliminar todas las notificaciones?',
        'Se eliminarán todas las notificaciones del sistema.',
        'Esta acción no se puede deshacer y afectará a todas las notificaciones.',
        async () => {
            try {
                const response = await fetch(`${API_URL}/notificaciones/limpiar`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    cargarNotificaciones(); // Recargar notificaciones
                    mostrarExito('Todas las notificaciones han sido eliminadas');
                }
            } catch (error) {
                console.error('Error al limpiar notificaciones:', error);
                mostrarError('Error al limpiar notificaciones');
            }
        }
    );
}

// Función para crear notificación (para uso interno)
async function crearNotificacion(tipo, titulo, mensaje, datosExtra = null) {
    try {
        const response = await fetch(`${API_URL}/notificaciones`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                tipo,
                titulo,
                mensaje,
                datos_extra: datosExtra
            })
        });
        
        if (response.ok) {
            cargarNotificaciones(); // Recargar notificaciones
        }
    } catch (error) {
        console.error('Error al crear notificación:', error);
    }
}

// Función para refrescar datos cada 30 segundos
setInterval(() => {
    cargarInventario();
    actualizarEstadisticas();
    cargarNotificaciones();
}, 30000);
