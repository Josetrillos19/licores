// Sistema de Gestión de Inventario
const API_URL = 'http://127.0.0.1:5000/api';

// Variables globales
let productos = [];
let productosOriginales = [];

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    verificarAutenticacion();
    inicializarTabs();
    inicializarFormularios();
    cargarProductos();
    configurarFiltros();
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

// Inicializar sistema de pestañas
function inicializarTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            // Remover clase active de todos
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            // Agregar clase active al seleccionado
            btn.classList.add('active');
            document.getElementById(tabId).classList.add('active');
            
            // Cargar datos específicos de la pestaña
            if (tabId === 'entradas' || tabId === 'kardex') {
                cargarSelectProductos(tabId);
            } else if (tabId === 'salidas') {
                // Para salidas, mostrar la pantalla de selección de tipos
                volverTiposSalida();
            }
        });
    });
}

// Inicializar formularios
function inicializarFormularios() {
    // Formulario producto
    const formProducto = document.getElementById('form-producto');
    if (formProducto) {
        formProducto.addEventListener('submit', function(e) {
            e.preventDefault();
            crearProducto();
        });
    }
    
    // Formulario entrada
    const formEntrada = document.getElementById('form-entrada');
    if (formEntrada) {
        formEntrada.addEventListener('submit', function(e) {
            e.preventDefault();
            registrarEntrada();
        });
    }
    
    // Los formularios de salida ahora son específicos por tipo
    // Se inicializan dinámicamente cuando se selecciona el tipo
}

// Configurar filtros
function configurarFiltros() {
    const buscarInput = document.getElementById('buscar-producto');
    const categoriaSelect = document.getElementById('filtro-categoria');
    const stockSelect = document.getElementById('filtro-stock');
    
    [buscarInput, categoriaSelect, stockSelect].forEach(element => {
        element.addEventListener('input', aplicarFiltros);
        element.addEventListener('change', aplicarFiltros);
    });
}

// ===== GESTIÓN DE PRODUCTOS =====

// Cargar productos
async function cargarProductos() {
    try {
        mostrarLoading(true);
        
        console.log('Cargando productos desde:', `${API_URL}/productos`);
        
        const response = await fetch(`${API_URL}/productos`);
        console.log('Respuesta de cargar productos:', response.status, response.statusText);
        
        const data = await response.json();
        console.log('Datos de productos recibidos:', data);
        
        productos = data || [];
        productosOriginales = [...productos];
        console.log('Productos cargados en memoria:', productos.length, 'productos');
        mostrarProductos(productos);
    } catch (error) {
        console.error('Error cargando productos:', error);
        mostrarError('Error de conexión al cargar productos');
    } finally {
        mostrarLoading(false);
    }
}

// Mostrar productos en tabla
function mostrarProductos(productosLista) {
    const tbody = document.getElementById('productos-tbody');
    
    if (productosLista.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="no-data">
                    <i class="fas fa-box-open"></i>
                    <p>No hay productos registrados</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = productosLista.map(producto => {
        // Determinar estado del stock
        const stockBajo = producto.stock < 10;
        const estadoStock = stockBajo ? 'bajo' : 'normal';
        
        return `
        <tr class="${stockBajo ? 'stock-bajo' : ''}">
            <td><code>${producto.id || 'N/A'}</code></td>
            <td class="product-image">
                <img src="${producto.imagen || '/css/images/default-product.svg'}" 
                     alt="${producto.nombre}" 
                     onerror="this.src='/css/images/default-product.svg'"
                     style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;">
            </td>
            <td><strong>${producto.nombre}</strong></td>
            <td>${producto.descripcion || 'N/A'}</td>
            <td><span class="categoria">${producto.categoria}</span></td>
            <td>$${producto.precio.toLocaleString()}</td>
            <td>
                <span class="stock ${estadoStock}">
                    ${producto.stock}
                </span>
            </td>
            <td class="actions">
                <button class="btn-icon btn-info" onclick="verKardexProducto(${producto.id})" title="Ver Kardex">
                    <i class="fas fa-chart-line"></i>
                </button>
                <button class="btn-icon btn-warning" onclick="editarProducto(${producto.id})" title="Editar">
                    <i class="fas fa-edit"></i>
                </button>
            </td>
        </tr>
        `;
    }).join('');
}

// Aplicar filtros
function aplicarFiltros() {
    const buscar = document.getElementById('buscar-producto').value.toLowerCase();
    const categoria = document.getElementById('filtro-categoria').value;
    const stock = document.getElementById('filtro-stock').value;
    
    let productosFiltrados = [...productosOriginales];
    
    // Filtro de búsqueda
    if (buscar) {
        productosFiltrados = productosFiltrados.filter(p => 
            p.nombre.toLowerCase().includes(buscar) || 
            (p.id && p.id.toString().includes(buscar))
        );
    }
    
    // Filtro de categoría
    if (categoria) {
        productosFiltrados = productosFiltrados.filter(p => p.categoria === categoria);
    }
    
    // Filtro de stock
    if (stock) {
        const stockBajo = stock === 'bajo';
        productosFiltrados = productosFiltrados.filter(p => {
            const esStockBajo = p.stock < 10;
            return stockBajo ? esStockBajo : !esStockBajo;
        });
    }
    
    mostrarProductos(productosFiltrados);
}

// Crear producto
async function crearProducto() {
    try {
        // Mapear categoría a id_categoria
        const categoriaMap = {
            'Whiskys': 1,
            'Cervezas': 2,
            'Aguardientes': 3,
            'Vinos': 4,
            'Licores': 5
        };

        // Recopilar datos del formulario con todos los campos de la tabla productos
        const datosProducto = {
            nombre: document.getElementById('nombreProducto').value.trim(),
            descripcion: document.getElementById('descripcionProducto').value.trim(),
            precio: parseFloat(document.getElementById('precioProducto').value),
            categoria_id: categoriaMap[document.getElementById('categoriaProducto').value],
            stock: parseInt(document.getElementById('stockProducto').value),
            imagen_url: document.getElementById('imagenProducto').value.trim() || null
        };
        
        console.log('Enviando datos del producto:', datosProducto);
        console.log('URL del API:', `${API_URL}/productos`);
        
        // Usar el mismo endpoint que agregar-producto.js
        const response = await fetch(`${API_URL}/productos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datosProducto)
        });
        
        console.log('Respuesta del servidor:', response.status, response.statusText);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Error HTTP: ${response.status}`);
        }

        const resultado = await response.json();
        console.log('Datos de respuesta:', resultado);
        
        // Mostrar mensaje de éxito
        mostrarExito('Producto agregado exitosamente');
        cerrarModalProducto();
        
        // Limpiar formulario
        document.getElementById('form-producto').reset();
        
        // Recargar productos
        cargarProductos();
        
    } catch (error) {
        console.error('Error completo:', error);
        mostrarError('Error al agregar producto: ' + error.message);
    }
}

// ===== GESTIÓN DE ENTRADAS =====

// Registrar entrada
async function registrarEntrada() {
    try {
        const formData = new FormData();
        
        // Agregar datos del formulario
        formData.append('producto_id', document.getElementById('entrada-producto').value);
        formData.append('cantidad', document.getElementById('entrada-cantidad').value);
        formData.append('precio_unitario', document.getElementById('entrada-precio').value);
        formData.append('proveedor', document.getElementById('entrada-proveedor').value);
        formData.append('numero_factura', document.getElementById('entrada-factura').value);
        formData.append('observaciones', document.getElementById('entrada-observaciones').value);
        
        // Agregar archivo de factura si existe
        const archivoFactura = document.getElementById('entrada-archivo-factura').files[0];
        if (archivoFactura) {
            // Validar tamaño del archivo (5MB máximo)
            if (archivoFactura.size > 5 * 1024 * 1024) {
                mostrarError('El archivo es demasiado grande. Máximo 5MB.');
                return;
            }
            formData.append('archivo_factura', archivoFactura);
        }
        
        const response = await fetch(`${API_URL}/inventario/entradas`, {
            method: 'POST',
            body: formData // No agregar Content-Type header para FormData
        });
        
        const data = await response.json();
        
        if (data.success) {
            let mensaje = 'Entrada registrada exitosamente';
            if (data.archivo_adjunto) {
                mensaje += ' con factura adjunta';
            }
            mostrarExito(mensaje);
            document.getElementById('form-entrada').reset();
            document.getElementById('entrada-product-id').style.display = 'none';
            cargarProductos(); // Actualizar stock
        } else {
            mostrarError('Error registrando entrada: ' + data.error);
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error de conexión al registrar entrada');
    }
}

// ===== GESTIÓN DE SALIDAS =====
// Las funciones de salida están implementadas más abajo con el nuevo sistema de tipos

// ===== KARDEX =====

// Cargar kardex
async function cargarKardex() {
    const productoId = document.getElementById('kardex-producto').value;
    
    if (!productoId) {
        alert('Selecciona un producto para ver su kardex');
        return;
    }
    
    try {
        mostrarLoading(true);
        
        const response = await fetch(`${API_URL}/inventario/kardex/${productoId}`);
        const data = await response.json();
        
        if (data.success) {
            mostrarKardex(data.kardex, productoId);
        } else {
            mostrarError('Error cargando kardex: ' + data.error);
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error de conexión al cargar kardex');
    } finally {
        mostrarLoading(false);
    }
}

// Mostrar kardex
function mostrarKardex(movimientos, productoId) {
    const producto = productos.find(p => p.id == productoId);
    const titulo = document.getElementById('kardex-titulo');
    const tbody = document.getElementById('kardex-tbody');
    const container = document.getElementById('kardex-container');
    
    titulo.textContent = `Kardex - ${producto ? producto.nombre : 'Producto'}`;
    
    if (movimientos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="no-data">
                    <i class="fas fa-chart-line"></i>
                    <p>No hay movimientos registrados</p>
                </td>
            </tr>
        `;
    } else {
        tbody.innerHTML = movimientos.map(mov => `
            <tr class="${mov.tipo}">
                <td>${formatearFecha(mov.fecha)}</td>
                <td>
                    <span class="tipo-badge ${mov.tipo}">
                        ${mov.tipo === 'entrada' ? 'Entrada' : 'Salida'}
                    </span>
                </td>
                <td class="${mov.cantidad > 0 ? 'positivo' : 'negativo'}">
                    ${mov.cantidad > 0 ? '+' : ''}${mov.cantidad}
                </td>
                <td>$${mov.precio_unitario.toLocaleString()}</td>
                <td>${mov.tercero || '-'}</td>
                <td>${mov.documento || '-'}</td>
                <td><strong>${mov.saldo}</strong></td>
                <td>${mov.observaciones || '-'}</td>
            </tr>
        `).join('');
    }
    
    container.style.display = 'block';
}

// Ver kardex de producto específico
function verKardexProducto(productoId) {
    // Cambiar a pestaña kardex
    document.querySelector('[data-tab="kardex"]').click();
    
    // Seleccionar producto
    document.getElementById('kardex-producto').value = productoId;
    
    // Cargar kardex
    setTimeout(() => {
        cargarKardex();
    }, 100);
}

// ===== UTILIDADES =====

// Cargar productos en selects
async function cargarSelectProductos(tab) {
    const selectId = tab === 'entradas' ? 'entrada-producto' : 'kardex-producto';
    
    const select = document.getElementById(selectId);
    
    // Verificar que el elemento existe
    if (!select) {
        console.warn(`Elemento con ID ${selectId} no encontrado`);
        return;
    }
    
    // Limpiar opciones existentes
    select.innerHTML = '<option value="">Seleccionar producto...</option>';
    
    // Agregar productos
    productos.forEach(producto => {
        const option = document.createElement('option');
        option.value = producto.id;
        option.textContent = `${producto.codigo} - ${producto.nombre}`;
        option.dataset.productId = producto.id;
        select.appendChild(option);
    });
    
    // Agregar event listener para mostrar ID del producto en entradas
    if (tab === 'entradas') {
        select.addEventListener('change', function() {
            const productIdDisplay = document.getElementById('entrada-product-id');
            if (this.value) {
                productIdDisplay.querySelector('strong').textContent = this.value;
                productIdDisplay.style.display = 'block';
            } else {
                productIdDisplay.style.display = 'none';
            }
        });
    }
}

// Modal producto
function abrirModalProducto() {
    document.getElementById('modal-producto').style.display = 'flex';
}

function cerrarModalProducto() {
    document.getElementById('modal-producto').style.display = 'none';
    document.getElementById('form-producto').reset();
}

// Formatear fecha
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

// Loading
function mostrarLoading(mostrar) {
    document.getElementById('loading').style.display = mostrar ? 'flex' : 'none';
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

// Cerrar modal al hacer click fuera
window.onclick = function(event) {
    const modal = document.getElementById('modal-producto');
    if (event.target === modal) {
        cerrarModalProducto();
    }
};

// Funciones placeholder para futuras implementaciones
function editarProducto(id) {
    alert('Función de edición en desarrollo');
}

function eliminarProducto(id) {
    if (confirm('¿Estás seguro de eliminar este producto?')) {
        alert('Función de eliminación en desarrollo');
    }
}

// ========== FUNCIONES PARA TIPOS DE SALIDA ==========

// Seleccionar tipo de salida
function seleccionarTipoSalida(tipo) {
    // Ocultar selector de tipos
    document.querySelector('.tipo-salida-selector').style.display = 'none';
    
    // Mostrar contenedor de formularios
    document.getElementById('formularios-salida').style.display = 'block';
    
    // Ocultar todos los formularios
    document.querySelectorAll('.tipo-form').forEach(form => {
        form.style.display = 'none';
    });
    
    // Mostrar el formulario específico
    document.getElementById(`form-${tipo}`).style.display = 'block';
    
    // Cargar productos en el select del formulario específico
    cargarProductosEnFormulario(tipo);
}

// Volver al selector de tipos
function volverTiposSalida() {
    // Mostrar selector de tipos
    document.querySelector('.tipo-salida-selector').style.display = 'block';
    
    // Ocultar contenedor de formularios
    document.getElementById('formularios-salida').style.display = 'none';
    
    // Limpiar todos los formularios
    document.querySelectorAll('.tipo-form form').forEach(form => {
        form.reset();
    });
}

// Cargar productos en el formulario específico
async function cargarProductosEnFormulario(tipo) {
    try {
        const response = await fetch(`${API_URL}/productos`);
        const productos = await response.json();
        
        const select = document.getElementById(`${tipo}-producto`);
        select.innerHTML = '<option value="">Seleccionar producto...</option>';
        
        productos.forEach(producto => {
            const option = document.createElement('option');
            option.value = producto.id;
            option.textContent = `${producto.nombre} (Stock: ${producto.stock})`;
            option.dataset.stock = producto.stock;
            select.appendChild(option);
        });
        
        // Agregar evento para mostrar stock disponible
        select.addEventListener('change', function() {
            const selectedOption = this.options[this.selectedIndex];
            const cantidadInput = document.getElementById(`${tipo}-cantidad`);
            
            if (selectedOption.dataset.stock) {
                cantidadInput.max = selectedOption.dataset.stock;
                cantidadInput.title = `Stock disponible: ${selectedOption.dataset.stock}`;
            }
        });
        
    } catch (error) {
        console.error('Error al cargar productos:', error);
        mostrarError('Error al cargar la lista de productos');
    }
}

// Registrar salida según el tipo
async function registrarSalida(event, tipo) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const datos = {};
    
    // Recopilar datos básicos
    datos.producto_id = parseInt(document.getElementById(`${tipo}-producto`).value);
    datos.cantidad = parseInt(document.getElementById(`${tipo}-cantidad`).value);
    datos.tipo = tipo;
    
    // Recopilar datos específicos según el tipo
    switch(tipo) {
        case 'venta':
            datos.cliente = document.getElementById('venta-cliente').value;
            datos.precio_venta = parseFloat(document.getElementById('venta-precio').value);
            datos.documento = document.getElementById('venta-documento').value;
            datos.metodo_pago = document.getElementById('venta-metodo-pago').value;
            datos.observaciones = document.getElementById('venta-observaciones').value;
            break;
            
        case 'merma':
            datos.motivo = document.getElementById('merma-motivo').value;
            datos.responsable = document.getElementById('merma-responsable').value;
            datos.observaciones = document.getElementById('merma-observaciones').value;
            break;
            
        case 'devolucion':
            datos.proveedor = document.getElementById('devolucion-proveedor').value;
            datos.numero_devolucion = document.getElementById('devolucion-numero').value;
            datos.motivo = document.getElementById('devolucion-motivo').value;
            datos.autorizacion = document.getElementById('devolucion-autorizacion').value;
            datos.observaciones = document.getElementById('devolucion-observaciones').value;
            break;
            
        case 'ajuste':
            datos.motivo = document.getElementById('ajuste-motivo').value;
            datos.autorizado_por = document.getElementById('ajuste-autorizado').value;
            datos.observaciones = document.getElementById('ajuste-observaciones').value;
            break;
            
        case 'traslado':
            datos.destino = document.getElementById('traslado-destino').value;
            datos.responsable = document.getElementById('traslado-responsable').value;
            datos.documento = document.getElementById('traslado-documento').value;
            datos.fecha_entrega = document.getElementById('traslado-fecha-entrega').value;
            datos.observaciones = document.getElementById('traslado-observaciones').value;
            break;
            
        case 'donacion':
            datos.beneficiario = document.getElementById('donacion-beneficiario').value;
            datos.contacto = document.getElementById('donacion-contacto').value;
            datos.motivo = document.getElementById('donacion-motivo').value;
            datos.documento = document.getElementById('donacion-documento').value;
            datos.observaciones = document.getElementById('donacion-observaciones').value;
            break;
    }
    
    try {
        mostrarLoading(true);
        
        const response = await fetch(`${API_URL}/inventario/salidas`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            mostrarExito(`${getTipoSalidaNombre(tipo)} registrada exitosamente`);
            event.target.reset();
            volverTiposSalida();
            cargarProductos(); // Actualizar lista de productos
        } else {
            mostrarError(result.error || `Error al registrar ${getTipoSalidaNombre(tipo).toLowerCase()}`);
        }
        
    } catch (error) {
        console.error('Error al registrar salida:', error);
        mostrarError('Error de conexión al registrar la salida');
    } finally {
        mostrarLoading(false);
    }
}

// Obtener nombre del tipo de salida
function getTipoSalidaNombre(tipo) {
    const nombres = {
        'venta': 'Venta',
        'merma': 'Merma/Pérdida',
        'devolucion': 'Devolución',
        'ajuste': 'Ajuste de Inventario',
        'traslado': 'Traslado',
        'donacion': 'Donación'
    };
    return nombres[tipo] || 'Salida';
}

// Validar stock disponible
function validarStock(tipo) {
    const productoSelect = document.getElementById(`${tipo}-producto`);
    const cantidadInput = document.getElementById(`${tipo}-cantidad`);
    
    const selectedOption = productoSelect.options[productoSelect.selectedIndex];
    const stockDisponible = parseInt(selectedOption.dataset.stock || 0);
    const cantidadSolicitada = parseInt(cantidadInput.value || 0);
    
    if (cantidadSolicitada > stockDisponible) {
        mostrarError(`La cantidad solicitada (${cantidadSolicitada}) excede el stock disponible (${stockDisponible})`);
        cantidadInput.value = stockDisponible;
        return false;
    }
    
    return true;
}

// Agregar validación en tiempo real para todos los formularios
document.addEventListener('DOMContentLoaded', function() {
    // Agregar validación a todos los inputs de cantidad
    const tiposSalida = ['venta', 'merma', 'devolucion', 'ajuste', 'traslado', 'donacion'];
    
    tiposSalida.forEach(tipo => {
        const cantidadInput = document.getElementById(`${tipo}-cantidad`);
        if (cantidadInput) {
            cantidadInput.addEventListener('input', function() {
                validarStock(tipo);
            });
        }
    });
});