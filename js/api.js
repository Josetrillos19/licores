// api.js - Funciones para interactuar con la API de productos

// URL base de la API
const API_URL = 'http://localhost:5000/api';

// Función para cargar productos desde la API
async function cargarProductos(categoria = null) {
    let url = `${API_URL}/productos`;
    if (categoria) {
        url += `?categoria=${categoria}`;
    }
    
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        const productos = await response.json();
        // Guardar productos globalmente para acceso desde agregarAlCarrito
        window.productosData = productos;
        return productos;
    } catch (error) {
        console.error('Error al cargar productos:', error);
        return [];
    }
}

// Función para mostrar productos en la página
function mostrarProductos(productos, contenedorId = 'productos-container') {
    const contenedor = document.getElementById(contenedorId) || document.querySelector('.products');
    if (!contenedor) {
        console.error('No se encontró el contenedor de productos');
        return;
    }
    
    // Limpiar el contenedor
    contenedor.innerHTML = '';
    
    // Si no hay productos, mostrar mensaje
    if (productos.length === 0) {
        contenedor.innerHTML = '<p class="no-products">No se encontraron productos</p>';
        return;
    }
    
    // Crear tarjetas de productos
    productos.forEach(producto => {
        let imgStyle = '';
        // Ajustar el alto y el fit de la imagen para whiskys y aguardientes
        if (window.location.pathname.includes('whiskys.html') || window.location.pathname.includes('aguardientes.html')) {
            imgStyle = 'style="height:220px;width:100%;object-fit:contain;background:#fff"';
        }
        // Determinar estado del stock
        const stockStatus = producto.stock <= 0 ? 'sin-stock' : producto.stock < 10 ? 'stock-bajo' : 'stock-normal';
        const stockText = producto.stock <= 0 ? 'Sin stock' : producto.stock < 10 ? `Quedan ${producto.stock}` : `Stock: ${producto.stock}`;
        const stockClass = producto.stock <= 0 ? 'stock-agotado' : producto.stock < 10 ? 'stock-limitado' : 'stock-disponible';
        
        const productoHTML = `
            <div class="product-card ${stockStatus}">
                <div class="product-img">
                    <img src="${producto.imagen || 'https://via.placeholder.com/300x200?text=Producto'}" alt="${producto.nombre}" ${imgStyle}>
                    ${producto.stock <= 0 ? '<div class="stock-overlay">AGOTADO</div>' : ''}
                </div>
                <div class="product-info">
                    <h3>${producto.nombre}</h3>
                    <p>${producto.descripcion || ''}</p>
                    <div class="price">$${producto.precio.toLocaleString('es-CO')}</div>
                    <div class="stock-info ${stockClass}">
                        <i class="fas ${producto.stock <= 0 ? 'fa-times-circle' : producto.stock < 10 ? 'fa-exclamation-triangle' : 'fa-check-circle'}"></i>
                        ${stockText}
                    </div>
                    ${producto.stock > 0 ? 
                        `<button class="btn add-to-cart-btn" data-producto-id="${producto.id}">Añadir al carrito</button>` : 
                        `<button class="btn btn-disabled" disabled>Sin stock</button>`
                    }
                </div>
            </div>
        `;
        contenedor.innerHTML += productoHTML;
    });
}

// Función para agregar un producto al carrito
function agregarAlCarrito(productoId) {
    // Buscar el producto en la lista de productos cargados
    const producto = window.productosData?.find(p => p.id === productoId);
    
    if (!producto) {
        console.error('Producto no encontrado');
        mostrarNotificacionStock('Producto no encontrado', 'error');
        return;
    }
    
    if (!window.carrito) {
        console.error('Carrito no disponible');
        mostrarNotificacionStock('Error del sistema', 'error');
        return;
    }
    
    // Verificar stock disponible
    if (producto.stock <= 0) {
        mostrarNotificacionStock('Este producto está agotado', 'error');
        return;
    }
    
    // Verificar si ya existe en el carrito y la cantidad total no excede el stock
    const itemEnCarrito = window.carrito.items.find(item => item.id === productoId);
    const cantidadEnCarrito = itemEnCarrito ? itemEnCarrito.cantidad : 0;
    
    if (cantidadEnCarrito >= producto.stock) {
        mostrarNotificacionStock(`Solo hay ${producto.stock} unidades disponibles`, 'warning');
        return;
    }
    
    // Agregar al carrito
    window.carrito.agregarItem(producto);
    mostrarNotificacionStock(`${producto.nombre} agregado al carrito`, 'success');
}

// Función para mostrar notificaciones de stock
function mostrarNotificacionStock(mensaje, tipo = 'info') {
    // Crear elemento de notificación
    const notificacion = document.createElement('div');
    notificacion.className = 'cart-notification';
    notificacion.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${mensaje}</span>
    `;
    
    // Agregar al body
    document.body.appendChild(notificacion);
    
    // Mostrar con animación
    setTimeout(() => notificacion.classList.add('show'), 100);
    
    // Ocultar después de 3 segundos
    setTimeout(() => {
        notificacion.classList.remove('show');
        setTimeout(() => document.body.removeChild(notificacion), 300);
    }, 3000);
}

// Función para inicializar la carga de productos según la página
function inicializarProductos() {
    // Verificar si existe el contenedor de productos antes de cargar
    const contenedor = document.getElementById('productos-container') || document.querySelector('.products');
    if (!contenedor) {
        // Si no hay contenedor, no cargar productos (página principal u otras)
        return;
    }
    
    // Determinar qué productos cargar según la página actual
    const rutaActual = window.location.pathname;
    
    if (rutaActual.includes('whiskys.html')) {
        cargarProductos('whisky').then(productos => mostrarProductos(productos));
    } 
    else if (rutaActual.includes('cervezas.html')) {
        cargarProductos('cerveza').then(productos => mostrarProductos(productos));
    } 
    else if (rutaActual.includes('aguardientes.html')) {
        cargarProductos('aguardiente').then(productos => mostrarProductos(productos));
    } 
    else {
        // En otras páginas con contenedor, cargar todos los productos
        cargarProductos().then(productos => {
            mostrarProductos(productos);
        });
    }
}

// Variable para controlar si ya se configuraron los event listeners
let eventListenersConfigurados = false;

// Función para configurar event listeners de botones de carrito
function configurarEventListenersCarrito() {
    if (eventListenersConfigurados) return;
    
    // Usar delegación de eventos para manejar botones dinámicos
    document.addEventListener('click', function(event) {
        if (event.target.classList.contains('add-to-cart-btn') && event.target.dataset.productoId) {
            event.preventDefault();
            event.stopPropagation();
            const productoId = parseInt(event.target.dataset.productoId);
            agregarAlCarrito(productoId);
            return false;
        }
    });
    
    eventListenersConfigurados = true;
}

// Inicializar cuando el DOM esté cargado
document.addEventListener('DOMContentLoaded', function() {
    inicializarProductos();
    configurarEventListenersCarrito();
});