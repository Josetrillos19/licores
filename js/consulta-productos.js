// consulta-productos.js - Funcionalidad para la página de consulta de productos

// Variables globales
let productos = [];
let productosFiltrados = [];

// Función para mostrar/ocultar indicador de carga
function mostrarCarga(mostrar = true) {
    const loadingIndicator = document.getElementById('loadingIndicator');
    if (loadingIndicator) {
        loadingIndicator.style.display = mostrar ? 'flex' : 'none';
    }
}

// Función para obtener imagen del producto
function obtenerImagenProducto(producto) {
    // Si el producto tiene imagen en la API, usarla
    if (producto.imagen && producto.imagen.trim() !== '') {
        return producto.imagen;
    }
    
    // Si no, usar imagen por defecto según categoría
    const imagenes = {
        'whisky': '../css/images/whisky-art.svg',
        'aguardiente': '../css/images/aguardiente-art.svg',
        'cerveza': '../css/images/cerveza-art.svg',
        'default': '../css/images/default-product.svg'
    };
    return imagenes[producto.categoria] || imagenes['default'];
}

// Función para cargar productos desde la API
async function cargarProductos() {
    mostrarCarga(true);
    try {
        const response = await fetch('http://localhost:5000/api/productos');
        if (response.ok) {
            productos = await response.json();
            productosFiltrados = [...productos];
            mostrarProductos(productosFiltrados);
        } else {
            console.error('Error al cargar productos:', response.status);
            mostrarMensajeError('Error al cargar los productos');
        }
    } catch (error) {
        console.error('Error de conexión:', error);
        mostrarMensajeError('Error de conexión con el servidor');
    } finally {
        mostrarCarga(false);
    }
}

// Función para mostrar productos en la tabla
function mostrarProductos(listaProductos) {
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (listaProductos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="no-products">No se encontraron productos</td></tr>';
        return;
    }

    listaProductos.forEach(producto => {
        const fila = document.createElement('tr');
        const imagenSrc = obtenerImagenProducto(producto);
        const stockClass = producto.stock < 10 ? 'stock-low' : producto.stock < 50 ? 'stock-medium' : 'stock-high';
        
        // Agregar clase especial para productos con stock crítico
        if (producto.stock < 5) {
            fila.classList.add('stock-critico');
        }
        
        fila.innerHTML = `
            <td class="product-id">${producto.id || 'N/A'}</td>
            <td class="product-image-cell">
                <img src="${imagenSrc}" alt="${producto.nombre}" class="product-image" onerror="this.src='../css/images/default-product.svg'">
            </td>
            <td class="product-name">
                ${producto.nombre || 'Sin nombre'}
                ${producto.stock < 5 ? '<i class="fas fa-exclamation-triangle stock-alert-icon" title="Stock bajo"></i>' : ''}
            </td>
            <td class="product-description">${producto.descripcion || 'Sin descripción'}</td>
            <td class="product-category">
                <span class="category-badge category-${producto.categoria}">
                    ${producto.categoria || 'Sin categoría'}
                </span>
            </td>
            <td class="product-price">$${producto.precio ? producto.precio.toLocaleString() : '0'}</td>
            <td class="product-stock">
                <span class="stock-badge ${stockClass}">${producto.stock || 0}</span>
                ${producto.stock < 5 ? '<span class="stock-critical-badge">¡CRÍTICO!</span>' : ''}
            </td>
            <td class="product-actions">
                <button class="btn-view" onclick="verProducto(${producto.id})" title="Ver detalles">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn-edit" onclick="editarProducto(${producto.id})" title="Editar producto">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-delete" onclick="eliminarProducto(${producto.id})" title="Eliminar producto">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(fila);
     });
     
     // Verificar y mostrar alertas de stock bajo
     verificarStockBajo(listaProductos);
}

// Función para aplicar todos los filtros
function aplicarFiltros() {
    const categoria = document.getElementById('categoryFilter').value;
    const textoBusqueda = document.getElementById('searchInput').value.toLowerCase().trim();
    
    productosFiltrados = productos.filter(producto => {
        // Filtro por categoría
        const cumpleCategoria = !categoria || producto.categoria === categoria;
        
        // Filtro por búsqueda de texto
        const cumpleBusqueda = !textoBusqueda || 
            (producto.nombre && producto.nombre.toLowerCase().includes(textoBusqueda)) ||
            (producto.descripcion && producto.descripcion.toLowerCase().includes(textoBusqueda)) ||
            (producto.categoria && producto.categoria.toLowerCase().includes(textoBusqueda));
        
        return cumpleCategoria && cumpleBusqueda;
    });
    
    mostrarProductos(productosFiltrados);
    
    // Mostrar mensaje si no hay resultados
    const noResults = document.getElementById('noResults');
    if (noResults) {
        noResults.style.display = productosFiltrados.length === 0 ? 'block' : 'none';
    }
}

// Función para limpiar filtros
function limpiarFiltros() {
    document.getElementById('categoryFilter').value = '';
    document.getElementById('searchInput').value = '';
    
    productosFiltrados = [...productos];
    mostrarProductos(productosFiltrados);
    
    // Ocultar mensaje de no resultados
    const noResults = document.getElementById('noResults');
    if (noResults) {
        noResults.style.display = 'none';
    }
}

// Función para filtrar productos por categoría (mantener compatibilidad)
function filtrarPorCategoria() {
    aplicarFiltros();
}

// Función para buscar productos (mantener compatibilidad)
function buscarProductos() {
    aplicarFiltros();
}

// Variables globales para manejo de modales
let productoActual = null;

// Funciones para manejo de modales
function abrirModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'block';
    
    // Prevenir scroll del body cuando el modal está abierto
    document.body.style.overflow = 'hidden';
    
    // Enfocar el modal para mejorar accesibilidad
    setTimeout(() => {
        const modalContent = modal.querySelector('.modal-content');
        if (modalContent) {
            modalContent.focus();
        }
    }, 100);
}

function cerrarModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    
    // Restaurar scroll del body
    document.body.style.overflow = 'auto';
    
    if (modalId === 'modalEditarProducto') {
        document.getElementById('formEditarProducto').reset();
    }
}

// Cerrar modal al hacer clic fuera de él
window.onclick = function(event) {
    const modales = ['modalVisualizarProducto', 'modalEditarProducto', 'modalEliminarProducto'];
    modales.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (event.target === modal) {
            cerrarModal(modalId);
        }
    });
}

// Cerrar modal con tecla Escape
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const modales = ['modalVisualizarProducto', 'modalEditarProducto', 'modalEliminarProducto'];
        modales.forEach(modalId => {
            const modal = document.getElementById(modalId);
            if (modal && modal.style.display === 'block') {
                cerrarModal(modalId);
            }
        });
    }
});

// Mejorar navegación con teclado en modales
function configurarAccesibilidadModal() {
    const modales = document.querySelectorAll('.modal');
    modales.forEach(modal => {
        const modalContent = modal.querySelector('.modal-content');
        if (modalContent) {
            modalContent.setAttribute('tabindex', '-1');
            modalContent.setAttribute('role', 'dialog');
            modalContent.setAttribute('aria-modal', 'true');
        }
    });
}

// Función para obtener badge de categoría
function obtenerBadgeCategoria(categoria) {
    const badges = {
        'whisky': 'category-whisky',
        'cerveza': 'category-cerveza',
        'aguardiente': 'category-aguardiente'
    };
    return badges[categoria] || 'category-default';
}

// Función para obtener badge de stock
function obtenerBadgeStock(stock) {
    if (stock < 10) return 'stock-low';
    if (stock < 50) return 'stock-medium';
    return 'stock-high';
}

// Función para visualizar producto
function verProducto(id) {
    const producto = productos.find(p => p.id === id);
    if (!producto) {
        mostrarMensajeError('Producto no encontrado');
        return;
    }

    // Llenar los datos en el modal
    document.getElementById('detalleId').textContent = producto.id;
    document.getElementById('detalleNombre').textContent = producto.nombre;
    document.getElementById('detalleDescripcion').textContent = producto.descripcion;
    
    const categoriaBadge = document.getElementById('detalleCategoria');
    categoriaBadge.textContent = producto.categoria.charAt(0).toUpperCase() + producto.categoria.slice(1);
    categoriaBadge.className = `badge ${obtenerBadgeCategoria(producto.categoria)}`;
    
    document.getElementById('detallePrecio').textContent = `$${producto.precio.toLocaleString()}`;
    
    const stockBadge = document.getElementById('detalleStock');
    stockBadge.textContent = producto.stock;
    stockBadge.className = `badge ${obtenerBadgeStock(producto.stock)}`;
    
    const imagenDetalle = document.getElementById('detalleImagen');
    imagenDetalle.src = obtenerImagenProducto(producto);
    imagenDetalle.onerror = function() { this.src = '../css/images/default-product.svg'; };

    abrirModal('modalVisualizarProducto');
}

// Función para editar producto
function editarProducto(id) {
    const producto = productos.find(p => p.id === id);
    if (!producto) {
        mostrarMensajeError('Producto no encontrado');
        return;
    }

    productoActual = producto;

    // Llenar el formulario con los datos actuales
    document.getElementById('editarId').value = producto.id;
    document.getElementById('editarNombre').value = producto.nombre;
    document.getElementById('editarDescripcion').value = producto.descripcion;
    document.getElementById('editarCategoria').value = producto.categoria;
    document.getElementById('editarPrecio').value = producto.precio;
    document.getElementById('editarStock').value = producto.stock;
    document.getElementById('editarImagen').value = producto.imagen || '';

    abrirModal('modalEditarProducto');
}

// Función para eliminar producto
function eliminarProducto(id) {
    const producto = productos.find(p => p.id === id);
    if (!producto) {
        mostrarMensajeError('Producto no encontrado');
        return;
    }

    productoActual = producto;

    // Mostrar información del producto a eliminar
    document.getElementById('eliminarNombre').textContent = producto.nombre;
    document.getElementById('eliminarCategoria').textContent = producto.categoria;

    abrirModal('modalEliminarProducto');
}

// Función para guardar cambios del producto
async function guardarCambiosProducto(event) {
    event.preventDefault();
    
    if (!productoActual) {
        mostrarMensajeError('No hay producto seleccionado para editar');
        return;
    }

    // Mapeo de categorías a IDs
    const categoriaToId = {
        'whisky': 1,
        'cerveza': 2,
        'aguardiente': 3
    };
    
    const categoriaSeleccionada = document.getElementById('editarCategoria').value;
    const datosActualizados = {
        nombre: document.getElementById('editarNombre').value.trim(),
        descripcion: document.getElementById('editarDescripcion').value.trim(),
        id_categoria: categoriaToId[categoriaSeleccionada] || 1,
        precio: parseFloat(document.getElementById('editarPrecio').value),
        stock: parseInt(document.getElementById('editarStock').value),
        imagen: document.getElementById('editarImagen').value.trim()
    };

    // Validaciones básicas
    if (!datosActualizados.nombre || !datosActualizados.descripcion) {
        mostrarMensajeError('El nombre y descripción son obligatorios');
        return;
    }

    if (datosActualizados.precio <= 0) {
        mostrarMensajeError('El precio debe ser mayor a 0');
        return;
    }

    if (datosActualizados.stock < 0) {
        mostrarMensajeError('El stock no puede ser negativo');
        return;
    }

    try {
        const response = await fetch(`/api/productos/${productoActual.id}`, {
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
        
        // Mapeo inverso de IDs a categorías para la vista
        const idToCategoria = {
            1: 'whisky',
            2: 'cerveza',
            3: 'aguardiente'
        };
        
        // Actualizar la lista local con los datos correctos para la vista
        const indice = productos.findIndex(p => p.id === productoActual.id);
        if (indice !== -1) {
            productos[indice] = { 
                ...productos[indice], 
                nombre: datosActualizados.nombre,
                descripcion: datosActualizados.descripcion,
                categoria: idToCategoria[datosActualizados.id_categoria] || 'whisky',
                precio: datosActualizados.precio,
                stock: datosActualizados.stock,
                imagen: datosActualizados.imagen
            };
        }
        
        // Actualizar la vista
        productosFiltrados = [...productos];
        mostrarProductos(productosFiltrados);
        
        cerrarModal('modalEditarProducto');
        
        // Mostrar mensaje de éxito
        mostrarMensajeExito('Producto actualizado exitosamente');
        
    } catch (error) {
        console.error('Error al actualizar producto:', error);
        mostrarMensajeError('Error al actualizar el producto: ' + error.message);
    }
}

// Función para confirmar eliminación
async function confirmarEliminacionProducto() {
    if (!productoActual) {
        mostrarMensajeError('No hay producto seleccionado para eliminar');
        return;
    }

    try {
        const response = await fetch(`/api/productos/${productoActual.id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Error HTTP: ${response.status}`);
        }

        // Remover de la lista local
        productos = productos.filter(p => p.id !== productoActual.id);
        
        // Actualizar la vista
        productosFiltrados = [...productos];
        mostrarProductos(productosFiltrados);
        
        cerrarModal('modalEliminarProducto');
        
        // Mostrar mensaje de éxito
        mostrarMensajeExito('Producto eliminado exitosamente', 'danger');
        
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        mostrarMensajeError('Error al eliminar el producto: ' + error.message);
    }
}

// Función para mostrar mensajes de éxito
function mostrarMensajeExito(mensaje, tipo = 'success') {
    const color = tipo === 'danger' ? '#dc3545' : '#28a745';
    const mensajeDiv = document.createElement('div');
    mensajeDiv.className = 'mensaje-exito';
    mensajeDiv.textContent = mensaje;
    mensajeDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${color};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        z-index: 1001;
        animation: slideIn 0.3s ease-out;
    `;
    document.body.appendChild(mensajeDiv);
    
    setTimeout(() => {
        mensajeDiv.remove();
    }, 3000);
}

// Función para mostrar mensaje de error
function mostrarMensajeError(mensaje) {
    const tbody = document.getElementById('productsTableBody');
    if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" class="error-message">${mensaje}</td></tr>`;
    }
}

// Función para cargar categorías desde la API
async function cargarCategorias() {
    try {
        const response = await fetch('http://localhost:5000/api/categorias');
        if (response.ok) {
            const categorias = await response.json();
            const selectCategoria = document.getElementById('categoryFilter');
            
            // Limpiar opciones existentes excepto "Todas"
            selectCategoria.innerHTML = '<option value="todas">Todas las categorías</option>';
            
            // Agregar categorías dinámicamente
            categorias.forEach(categoria => {
                const option = document.createElement('option');
                option.value = categoria.toLowerCase();
                option.textContent = categoria.charAt(0).toUpperCase() + categoria.slice(1);
                selectCategoria.appendChild(option);
            });
        } else {
            console.error('Error al cargar categorías:', response.status);
        }
    } catch (error) {
        console.error('Error de conexión al cargar categorías:', error);
    }
}

// ===== FUNCIONES DE ALERTAS DE STOCK BAJO =====

// Función para verificar productos con stock bajo
function verificarStockBajo(listaProductos) {
    const productosStockBajo = listaProductos.filter(producto => producto.stock < 5);
    
    if (productosStockBajo.length > 0) {
        mostrarAlertaStockBajo(productosStockBajo);
        // Crear notificaciones automáticas para el admin
        crearNotificacionesStockBajo(productosStockBajo);
    } else {
        ocultarAlertaStockBajo();
    }
}

// Función para mostrar alerta de stock bajo
function mostrarAlertaStockBajo(productosStockBajo) {
    // Remover alerta existente si la hay
    const alertaExistente = document.getElementById('alerta-stock-bajo');
    if (alertaExistente) {
        alertaExistente.remove();
    }
    
    const alerta = document.createElement('div');
    alerta.id = 'alerta-stock-bajo';
    alerta.className = 'alerta-stock-bajo';
    
    const productosTexto = productosStockBajo.map(p => `${p.nombre} (${p.stock} unidades)`).join(', ');
    
    alerta.innerHTML = `
        <div class="alerta-contenido">
            <div class="alerta-icono">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <div class="alerta-mensaje">
                <h4>⚠️ Alerta de Stock Bajo</h4>
                <p><strong>${productosStockBajo.length}</strong> producto(s) con menos de 5 unidades en stock:</p>
                <p class="productos-criticos">${productosTexto}</p>
            </div>
            <button class="alerta-cerrar" onclick="ocultarAlertaStockBajo()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    // Insertar la alerta al inicio del contenido principal
    const contenidoPrincipal = document.querySelector('.main-content') || document.body;
    contenidoPrincipal.insertBefore(alerta, contenidoPrincipal.firstChild);
    
    // Agregar estilos dinámicamente si no existen
    if (!document.getElementById('estilos-alerta-stock')) {
        const estilos = document.createElement('style');
        estilos.id = 'estilos-alerta-stock';
        estilos.textContent = `
            .alerta-stock-bajo {
                background: linear-gradient(135deg, #ff6b6b, #ee5a52);
                color: white;
                padding: 1rem;
                margin: 1rem 0;
                border-radius: 12px;
                box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
                animation: slideDown 0.5s ease-out;
                position: relative;
                z-index: 100;
            }
            
            .alerta-contenido {
                display: flex;
                align-items: flex-start;
                gap: 1rem;
            }
            
            .alerta-icono {
                font-size: 1.5rem;
                color: #fff;
                animation: pulse 2s infinite;
            }
            
            .alerta-mensaje h4 {
                margin: 0 0 0.5rem 0;
                font-size: 1.1rem;
                font-weight: 600;
            }
            
            .alerta-mensaje p {
                margin: 0.25rem 0;
                font-size: 0.9rem;
            }
            
            .productos-criticos {
                font-weight: 500;
                background: rgba(255, 255, 255, 0.1);
                padding: 0.5rem;
                border-radius: 6px;
                margin-top: 0.5rem;
            }
            
            .alerta-cerrar {
                background: none;
                border: none;
                color: white;
                font-size: 1.2rem;
                cursor: pointer;
                padding: 0.25rem;
                border-radius: 4px;
                transition: background 0.2s;
                margin-left: auto;
            }
            
            .alerta-cerrar:hover {
                background: rgba(255, 255, 255, 0.2);
            }
            
            .stock-critico {
                background: rgba(255, 107, 107, 0.1) !important;
                border-left: 4px solid #ff6b6b;
            }
            
            .stock-alert-icon {
                color: #ff6b6b;
                margin-left: 0.5rem;
                animation: pulse 2s infinite;
            }
            
            .stock-critical-badge {
                background: #ff6b6b;
                color: white;
                font-size: 0.7rem;
                padding: 0.2rem 0.5rem;
                border-radius: 10px;
                font-weight: 600;
                margin-left: 0.5rem;
                animation: pulse 2s infinite;
            }
            
            @keyframes slideDown {
                from {
                    transform: translateY(-100%);
                    opacity: 0;
                }
                to {
                    transform: translateY(0);
                    opacity: 1;
                }
            }
            
            @keyframes pulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.7; }
            }
        `;
        document.head.appendChild(estilos);
    }
}

// Función para ocultar alerta de stock bajo
function ocultarAlertaStockBajo() {
    const alerta = document.getElementById('alerta-stock-bajo');
    if (alerta) {
        alerta.style.animation = 'slideUp 0.3s ease-out';
        setTimeout(() => alerta.remove(), 300);
    }
}

// Función para crear notificaciones automáticas de stock bajo
async function crearNotificacionesStockBajo(productosStockBajo) {
    // Verificar si ya existe una notificación reciente de stock bajo
    const ahora = new Date();
    const ultimaNotificacion = localStorage.getItem('ultima_notificacion_stock');
    
    if (ultimaNotificacion) {
        const tiempoUltimaNotificacion = new Date(ultimaNotificacion);
        const diferencia = ahora - tiempoUltimaNotificacion;
        // No crear notificación si han pasado menos de 30 minutos
        if (diferencia < 30 * 60 * 1000) {
            return;
        }
    }
    
    try {
        for (const producto of productosStockBajo) {
            const response = await fetch('http://localhost:5000/api/notificaciones', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    tipo: 'stock_bajo',
                    titulo: `Stock Bajo: ${producto.nombre}`,
                    mensaje: `El producto "${producto.nombre}" tiene solo ${producto.stock} unidades en stock. Se recomienda reabastecer.`,
                    datos_extra: JSON.stringify({
                        producto_id: producto.id,
                        stock_actual: producto.stock,
                        categoria: producto.categoria
                    })
                })
            });
            
            if (!response.ok) {
                console.error('Error al crear notificación de stock bajo');
            }
        }
        
        // Guardar timestamp de la última notificación
        localStorage.setItem('ultima_notificacion_stock', ahora.toISOString());
        
    } catch (error) {
        console.error('Error al crear notificaciones de stock bajo:', error);
    }
}

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    // Cargar categorías y productos al iniciar
    cargarCategorias();
    cargarProductos();
    
    // Configurar accesibilidad de modales
    configurarAccesibilidadModal();
    
    // Configurar event listeners para filtros
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', aplicarFiltros);
    }
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', aplicarFiltros);
    }
    
    const clearFilters = document.getElementById('clearFilters');
    if (clearFilters) {
        clearFilters.addEventListener('click', limpiarFiltros);
    }
    
    // Event listeners para modales
    const formEditarProducto = document.getElementById('formEditarProducto');
    if (formEditarProducto) {
        formEditarProducto.addEventListener('submit', guardarCambiosProducto);
    }
    
    const confirmarEliminar = document.getElementById('confirmarEliminar');
    if (confirmarEliminar) {
        confirmarEliminar.addEventListener('click', confirmarEliminacionProducto);
    }
    
    console.log('Consulta de productos inicializada con alertas de stock bajo');
});