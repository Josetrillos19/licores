// Consulta de Clientes - JavaScript

// Variables globales
let todosLosClientes = [];
let clientesFiltrados = [];

// Elementos del DOM
const loadingIndicator = document.getElementById('loadingIndicator');
const clientsTableBody = document.getElementById('clientsTableBody');
const noResults = document.getElementById('noResults');
const roleFilter = document.getElementById('roleFilter');
const statusFilter = document.getElementById('statusFilter');
const searchInput = document.getElementById('searchInput');
const clearFiltersBtn = document.getElementById('clearFilters');

// Elementos de estadísticas
const totalClientsElement = document.getElementById('totalClients');
const activeClientsElement = document.getElementById('activeClients');
const inactiveClientsElement = document.getElementById('inactiveClients');
const adminUsersElement = document.getElementById('adminUsers');
const newClientsElement = document.getElementById('newClients');

// Funciones para manejar la edición de cliente
async function guardarCambiosCliente(event) {
    event.preventDefault();
    
    if (!clienteActual) {
        mostrarError('No hay cliente seleccionado para editar');
        return;
    }

    const datosActualizados = {
        username: document.getElementById('editarUsername').value.trim(),
        email: document.getElementById('editarEmail').value.trim(),
        rol: document.getElementById('editarRol').value,
        estado: document.getElementById('editarEstado').value
    };

    // Validaciones básicas
    if (!datosActualizados.username || !datosActualizados.email) {
        mostrarError('El usuario y email son obligatorios');
        return;
    }

    if (!datosActualizados.email.includes('@')) {
        mostrarError('Por favor ingresa un email válido');
        return;
    }

    try {
        const response = await fetch(`/api/clientes/${clienteActual.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datosActualizados)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Error HTTP: ${response.status}`);
        }

        const resultado = await response.json();
        
        // Actualizar la lista local
        const indice = todosLosClientes.findIndex(c => c.id === clienteActual.id);
        if (indice !== -1) {
            todosLosClientes[indice] = { ...todosLosClientes[indice], ...datosActualizados };
        }
        
        // Actualizar la vista
        aplicarFiltros();
        actualizarEstadisticas(todosLosClientes);
        
        cerrarModal('modalEditarCliente');
        
        // Mostrar mensaje de éxito
        const mensaje = document.createElement('div');
        mensaje.className = 'mensaje-exito';
        mensaje.textContent = 'Cliente actualizado exitosamente';
        mensaje.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #28a745;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            z-index: 1001;
            animation: slideIn 0.3s ease-out;
        `;
        document.body.appendChild(mensaje);
        
        setTimeout(() => {
            mensaje.remove();
        }, 3000);
        
    } catch (error) {
        console.error('Error al actualizar cliente:', error);
        mostrarError('Error al actualizar el cliente: ' + error.message);
    }
}

// Función para confirmar eliminación
async function confirmarEliminacionCliente() {
    if (!clienteActual) {
        mostrarError('No hay cliente seleccionado para eliminar');
        return;
    }

    try {
        const response = await fetch(`/api/clientes/${clienteActual.id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Error HTTP: ${response.status}`);
        }

        // Remover de la lista local
        todosLosClientes = todosLosClientes.filter(c => c.id !== clienteActual.id);
        
        // Actualizar la vista
        aplicarFiltros();
        actualizarEstadisticas(todosLosClientes);
        
        cerrarModal('modalEliminarCliente');
        
        // Mostrar mensaje de éxito
        const mensaje = document.createElement('div');
        mensaje.className = 'mensaje-exito';
        mensaje.textContent = 'Cliente eliminado exitosamente';
        mensaje.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #dc3545;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            z-index: 1001;
            animation: slideIn 0.3s ease-out;
        `;
        document.body.appendChild(mensaje);
        
        setTimeout(() => {
            mensaje.remove();
        }, 3000);
        
    } catch (error) {
        console.error('Error al eliminar cliente:', error);
        mostrarError('Error al eliminar el cliente: ' + error.message);
    }
}

// Inicialización cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    // Verificar autenticación de administrador
    const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
    
    if (!usuario.id || usuario.rol !== 'admin') {
        alert('Acceso denegado. Solo los administradores pueden acceder a esta página.');
        window.location.href = 'login.html';
        return;
    }

    // Configurar event listeners
    configurarEventListeners();
    
    // Cargar clientes
    cargarClientes();
    
    // Configurar formulario de edición
    const formEditarCliente = document.getElementById('formEditarCliente');
    if (formEditarCliente) {
        formEditarCliente.addEventListener('submit', guardarCambiosCliente);
    }
    
    // Configurar botón de confirmación de eliminación
    const btnConfirmarEliminacion = document.getElementById('btnConfirmarEliminacion');
    if (btnConfirmarEliminacion) {
        btnConfirmarEliminacion.addEventListener('click', confirmarEliminacionCliente);
    }
    
    // Event listener para cerrar modales con Escape
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
            const modales = ['modalVisualizarCliente', 'modalEditarCliente', 'modalEliminarCliente'];
            modales.forEach(modalId => {
                const modal = document.getElementById(modalId);
                if (modal && modal.style.display === 'block') {
                    cerrarModal(modalId);
                }
            });
        }
    });
});

// Configurar event listeners
function configurarEventListeners() {
    roleFilter.addEventListener('change', aplicarFiltros);
    statusFilter.addEventListener('change', aplicarFiltros);
    searchInput.addEventListener('input', aplicarFiltros);
    clearFiltersBtn.addEventListener('click', limpiarFiltros);
}

// Función para cargar clientes desde la API
async function cargarClientes() {
    try {
        mostrarCargando(true);
        
        const response = await fetch('http://localhost:5000/api/clientes');
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const clientes = await response.json();
        todosLosClientes = clientes;
        clientesFiltrados = [...clientes];
        
        mostrarClientes(clientesFiltrados);
        actualizarEstadisticas(todosLosClientes);
        
    } catch (error) {
        console.error('Error al cargar clientes:', error);
        mostrarError('Error al cargar los datos de clientes. Por favor, intenta de nuevo.');
    } finally {
        mostrarCargando(false);
    }
}

// Función para mostrar/ocultar indicador de carga
function mostrarCargando(mostrar) {
    if (loadingIndicator) {
        loadingIndicator.style.display = mostrar ? 'block' : 'none';
    }
}

// Función para mostrar clientes en la tabla
function mostrarClientes(listaClientes) {
    if (!clientsTableBody) return;

    clientsTableBody.innerHTML = '';

    if (listaClientes.length === 0) {
        mostrarSinResultados(true);
        return;
    }

    mostrarSinResultados(false);

    listaClientes.forEach(cliente => {
        const fila = document.createElement('tr');
        
        fila.innerHTML = `
            <td class="client-id">${cliente.id || 'N/A'}</td>
            <td class="client-name">${cliente.nombre || 'N/A'}</td>
            <td class="client-info">
                <div class="client-username">${cliente.username || 'N/A'}</div>
            </td>
            <td class="client-email">${cliente.email || 'Sin email'}</td>
            <td class="client-phone">${cliente.telefono || 'N/A'}</td>
            <td class="client-address">${cliente.direccion || 'N/A'}</td>
            <td>
                <span class="role-badge role-${cliente.rol}">
                    ${cliente.rol || 'Sin rol'}
                </span>
            </td>
            <td>
                <span class="status-badge status-${cliente.estado?.toLowerCase()}">
                    ${cliente.estado || 'Sin estado'}
                </span>
            </td>
            <td>${formatearFecha(cliente.fecha_registro)}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view-btn" onclick="verCliente(${cliente.id})" title="Ver detalles">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit-btn" onclick="editarCliente(${cliente.id})" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="eliminarCliente(${cliente.id})" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        
        clientsTableBody.appendChild(fila);
    });
}

// Función para mostrar/ocultar mensaje de sin resultados
function mostrarSinResultados(mostrar) {
    if (noResults) {
        noResults.style.display = mostrar ? 'block' : 'none';
    }
}

// Función para aplicar filtros
function aplicarFiltros() {
    const rolSeleccionado = roleFilter.value.toLowerCase();
    const estadoSeleccionado = statusFilter.value.toLowerCase();
    const textoBusqueda = searchInput.value.toLowerCase().trim();

    clientesFiltrados = todosLosClientes.filter(cliente => {
        // Filtro por rol
        const cumpleRol = !rolSeleccionado || 
            (cliente.rol && cliente.rol.toLowerCase() === rolSeleccionado);
        
        // Filtro por estado
        const cumpleEstado = !estadoSeleccionado || 
            (cliente.estado && cliente.estado.toLowerCase() === estadoSeleccionado);
        
        // Filtro por búsqueda de texto
        const cumpleBusqueda = !textoBusqueda || 
            (cliente.username && cliente.username.toLowerCase().includes(textoBusqueda)) ||
            (cliente.email && cliente.email.toLowerCase().includes(textoBusqueda)) ||
            (cliente.nombre && cliente.nombre.toLowerCase().includes(textoBusqueda)) ||
            (cliente.telefono && cliente.telefono.toLowerCase().includes(textoBusqueda)) ||
            (cliente.direccion && cliente.direccion.toLowerCase().includes(textoBusqueda));
        
        return cumpleRol && cumpleEstado && cumpleBusqueda;
    });

    mostrarClientes(clientesFiltrados);
    actualizarEstadisticas(clientesFiltrados);
}

// Función para limpiar filtros
function limpiarFiltros() {
    roleFilter.value = '';
    statusFilter.value = '';
    searchInput.value = '';
    
    clientesFiltrados = [...todosLosClientes];
    mostrarClientes(clientesFiltrados);
    actualizarEstadisticas(todosLosClientes);
}

// Función para actualizar estadísticas
function actualizarEstadisticas(clientes) {
    const totalClientes = clientes.length;
    const clientesActivos = clientes.filter(c => c.estado === 'Activo').length;
    const clientesInactivos = clientes.filter(c => c.estado === 'Inactivo').length;
    const administradores = clientes.filter(c => c.rol === 'admin').length;
    
    // Calcular nuevos clientes (últimos 30 días)
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() - 30);
    
    const nuevosClientes = clientes.filter(cliente => {
        if (!cliente.fecha_registro) return false;
        const fechaRegistro = new Date(cliente.fecha_registro.split('/').reverse().join('-'));
        return fechaRegistro >= fechaLimite;
    }).length;

    // Actualizar elementos con animación
    animarNumero(totalClientsElement, totalClientes);
    animarNumero(activeClientsElement, clientesActivos);
    animarNumero(inactiveClientsElement, clientesInactivos);
    animarNumero(adminUsersElement, administradores);
    animarNumero(newClientsElement, nuevosClientes);
}

// Función para animar números
function animarNumero(elemento, valorFinal) {
    if (!elemento) return;
    
    const valorInicial = parseInt(elemento.textContent) || 0;
    const duracion = 1000; // 1 segundo
    const incremento = (valorFinal - valorInicial) / (duracion / 16);
    let valorActual = valorInicial;
    
    const animacion = setInterval(() => {
        valorActual += incremento;
        if ((incremento > 0 && valorActual >= valorFinal) || 
            (incremento < 0 && valorActual <= valorFinal)) {
            elemento.textContent = valorFinal;
            clearInterval(animacion);
        } else {
            elemento.textContent = Math.round(valorActual);
        }
    }, 16);
}

// Función para mostrar errores
function mostrarError(mensaje) {
    if (clientsTableBody) {
        clientsTableBody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 2rem; color: #d32f2f;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 2rem; margin-bottom: 1rem; display: block;"></i>
                    ${mensaje}
                </td>
            </tr>
        `;
    }
}

// Variables globales para manejo de modales
let clienteActual = null;

// Funciones para manejo de modales
function abrirModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

function cerrarModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    if (modalId === 'modalEditarCliente') {
        document.getElementById('formEditarCliente').reset();
    }
}

// Cerrar modal al hacer clic fuera de él
window.onclick = function(event) {
    const modales = ['modalVisualizarCliente', 'modalEditarCliente', 'modalEliminarCliente'];
    modales.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (event.target === modal) {
            cerrarModal(modalId);
        }
    });
}

// Función para obtener badge de rol
function obtenerBadgeRol(rol) {
    const badges = {
        'admin': 'badge-admin',
        'empleado': 'badge-empleado',
        'cliente': 'badge-cliente'
    };
    return badges[rol] || 'badge-cliente';
}

// Función para obtener badge de estado
function obtenerBadgeEstado(estado) {
    const badges = {
        'activo': 'badge-activo',
        'inactivo': 'badge-inactivo',
        'suspendido': 'badge-suspendido'
    };
    return badges[estado] || 'badge-inactivo';
}

// Funciones para acciones de cliente
function verCliente(id) {
    const cliente = todosLosClientes.find(c => c.id === id);
    if (!cliente) {
        mostrarError('Cliente no encontrado');
        return;
    }

    // Llenar los datos en el modal
    document.getElementById('detalleId').textContent = cliente.id;
    document.getElementById('detalleUsername').textContent = cliente.username;
    document.getElementById('detalleEmail').textContent = cliente.email;
    
    const rolBadge = document.getElementById('detalleRol');
    rolBadge.textContent = cliente.rol.charAt(0).toUpperCase() + cliente.rol.slice(1);
    rolBadge.className = `badge ${obtenerBadgeRol(cliente.rol)}`;
    
    const estadoBadge = document.getElementById('detalleEstado');
    estadoBadge.textContent = cliente.estado.charAt(0).toUpperCase() + cliente.estado.slice(1);
    estadoBadge.className = `badge ${obtenerBadgeEstado(cliente.estado)}`;
    
    document.getElementById('detalleFecha').textContent = formatearFecha(cliente.fecha_registro);

    abrirModal('modalVisualizarCliente');
}

function editarCliente(id) {
    const cliente = todosLosClientes.find(c => c.id === id);
    if (!cliente) {
        mostrarError('Cliente no encontrado');
        return;
    }

    clienteActual = cliente;

    // Llenar el formulario con los datos actuales
    document.getElementById('editarId').value = cliente.id;
    document.getElementById('editarUsername').value = cliente.username;
    document.getElementById('editarEmail').value = cliente.email;
    document.getElementById('editarRol').value = cliente.rol;
    document.getElementById('editarEstado').value = cliente.estado;

    abrirModal('modalEditarCliente');
}

function eliminarCliente(id) {
    const cliente = todosLosClientes.find(c => c.id === id);
    if (!cliente) {
        mostrarError('Cliente no encontrado');
        return;
    }

    clienteActual = cliente;

    // Mostrar información del cliente a eliminar
    document.getElementById('eliminarUsername').textContent = cliente.username;
    document.getElementById('eliminarEmail').textContent = cliente.email;

    abrirModal('modalEliminarCliente');
}

// Función para exportar datos (funcionalidad adicional)
function exportarClientes() {
    try {
        const datosCSV = convertirACSV(clientesFiltrados);
        descargarCSV(datosCSV, 'clientes_surtilicores.csv');
    } catch (error) {
        console.error('Error al exportar:', error);
        alert('Error al exportar los datos. Por favor, intenta de nuevo.');
    }
}

// Función para convertir datos a CSV
function convertirACSV(datos) {
    const encabezados = ['ID', 'Usuario', 'Email', 'Rol', 'Estado', 'Fecha Registro'];
    const filas = datos.map(cliente => [
        cliente.id,
        cliente.username,
        cliente.email,
        cliente.rol,
        cliente.estado,
        cliente.fecha_registro
    ]);
    
    return [encabezados, ...filas]
        .map(fila => fila.map(campo => `"${campo || ''}"`).join(','))
        .join('\n');
}

// Función para formatear fechas en español
function formatearFecha(fechaString) {
    if (!fechaString || fechaString === 'N/A') {
        return 'N/A';
    }
    
    const fecha = new Date(fechaString);
    if (isNaN(fecha.getTime())) {
        return 'N/A';
    }
    
    // Formatear fecha en español con formato completo
    const opciones = {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    
    return fecha.toLocaleDateString('es-ES', opciones);
}

// Función para descargar CSV
function descargarCSV(contenido, nombreArchivo) {
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const enlace = document.createElement('a');
    
    if (enlace.download !== undefined) {
        const url = URL.createObjectURL(blob);
        enlace.setAttribute('href', url);
        enlace.setAttribute('download', nombreArchivo);
        enlace.style.visibility = 'hidden';
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);
    }
}