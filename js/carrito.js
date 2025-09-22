// Funcionalidad del carrito de compras
class CarritoCompras {
    constructor() {
        this.items = JSON.parse(localStorage.getItem('carrito')) || [];
        this.actualizarContador();
        this.inicializarEventos();
    }

    inicializarEventos() {
        // Evento para mostrar/ocultar carrito
        const cartBtn = document.getElementById('cart-btn');
        if (cartBtn) {
            cartBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.mostrarCarrito();
            });
        }
    }

    agregarItem(producto) {
        const itemExistente = this.items.find(item => item.id === producto.id);
        
        if (itemExistente) {
            itemExistente.cantidad += 1;
        } else {
            this.items.push({
                id: producto.id,
                nombre: producto.nombre,
                precio: producto.precio,
                cantidad: 1,
                imagen: producto.imagen || '../css/images/default-product.svg'
            });
        }
        
        this.guardarCarrito();
        this.actualizarContador();
    }

    eliminarItem(id) {
        const item = this.items.find(item => item.id === id);
        if (item) {
            this.items = this.items.filter(item => item.id !== id);
            this.guardarCarrito();
            this.actualizarContador();
            this.actualizarInterfazCarrito();
            this.mostrarNotificacion(`${item.nombre} eliminado del carrito`);
        }
    }

    actualizarCantidad(id, cantidad) {
        const item = this.items.find(item => item.id === id);
        if (item) {
            if (cantidad <= 0) {
                this.eliminarItem(id);
            } else {
                // Buscar el producto en los datos cargados para verificar stock
                const producto = window.productosData?.find(p => p.id === id);
                
                if (producto && cantidad > producto.stock) {
                    this.mostrarNotificacion(`Solo hay ${producto.stock} unidades disponibles de ${item.nombre}`, 'warning');
                    return;
                }
                
                const cantidadAnterior = item.cantidad;
                item.cantidad = cantidad;
                this.guardarCarrito();
                this.actualizarContador();
                this.actualizarInterfazCarrito();
                
                // Mostrar notificación solo si la cantidad cambió significativamente
                if (Math.abs(cantidad - cantidadAnterior) >= 1) {
                    const accion = cantidad > cantidadAnterior ? 'agregado' : 'reducido';
                    this.mostrarNotificacion(`${item.nombre} ${accion} (${cantidad})`);
                }
            }
        }
    }

    // Nueva función para actualizar la interfaz del carrito cuando está abierto
    actualizarInterfazCarrito() {
        const modal = document.querySelector('.cart-modal');
        if (modal) {
            const cartBody = modal.querySelector('.cart-body');
            if (cartBody) {
                if (this.items.length === 0) {
                    cartBody.innerHTML = `
                        <div class="empty-cart">
                            <i class="fas fa-shopping-cart"></i>
                            <p>Tu carrito está vacío</p>
                        </div>
                    `;
                } else {
                    cartBody.innerHTML = `
                        <div class="cart-items">
                            ${this.generarHTMLItems()}
                        </div>
                        <div class="cart-footer">
                            <div class="cart-total">
                                <strong>Total: $${this.obtenerTotal().toLocaleString()}</strong>
                            </div>
                            <button class="btn-checkout" onclick="carrito.irAPasarelaPago()">
                                <i class="fas fa-credit-card"></i>
                                Proceder al Pago
                            </button>
                        </div>
                    `;
                }
            }
        }
    }

    obtenerTotal() {
        return this.items.reduce((total, item) => {
            const precio = item.precio || 0;
            return total + (precio * item.cantidad);
        }, 0);
    }

    obtenerCantidadTotal() {
        return this.items.reduce((total, item) => total + item.cantidad, 0);
    }

    actualizarContador() {
        const contador = document.getElementById('cart-count');
        if (contador) {
            contador.textContent = this.obtenerCantidadTotal();
        }
    }

    guardarCarrito() {
        localStorage.setItem('carrito', JSON.stringify(this.items));
    }

    limpiarCarrito() {
        this.items = [];
        this.guardarCarrito();
        this.actualizarContador();
    }

    mostrarCarrito() {
        // Crear modal del carrito
        const modal = this.crearModalCarrito();
        document.body.appendChild(modal);
        
        // Mostrar modal
        setTimeout(() => {
            modal.classList.add('show');
        }, 10);
    }

    crearModalCarrito() {
        const modal = document.createElement('div');
        modal.className = 'cart-modal';
        modal.innerHTML = `
            <div class="cart-modal-content">
                <div class="cart-header">
                    <h2><i class="fas fa-shopping-cart"></i> Mi Carrito</h2>
                    <button class="close-cart" onclick="this.closest('.cart-modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="cart-body">
                    ${this.items.length === 0 ? 
                        '<p class="empty-cart">Tu carrito está vacío</p>' : 
                        this.generarHTMLItems()
                    }
                </div>
                <div class="cart-footer">
                    <div class="cart-total">
                        <strong>Total: $${this.obtenerTotal().toLocaleString()}</strong>
                    </div>
                    <div class="cart-actions">
                        <button class="btn-secondary" onclick="carrito.limpiarCarrito(); this.closest('.cart-modal').remove();">Limpiar</button>
                        <button class="btn-primary" onclick="carrito.irAPasarelaPago()">Proceder al Pago</button>
                    </div>
                </div>
            </div>
        `;
        
        // Cerrar modal al hacer click fuera
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
        
        return modal;
    }

    generarHTMLItems() {
        return this.items.map(item => {
            const precio = item.precio || 0;
            return `
            <div class="cart-item" data-id="${item.id}">
                <img src="${item.imagen}" alt="${item.nombre}" class="item-image">
                <div class="item-info">
                    <h4>${item.nombre}</h4>
                    <p class="item-price">$${precio.toLocaleString()}</p>
                </div>
                <div class="item-quantity">
                    <button onclick="carrito.actualizarCantidad(${item.id}, ${item.cantidad - 1})" class="qty-btn">-</button>
                    <span class="quantity">${item.cantidad}</span>
                    <button onclick="carrito.actualizarCantidad(${item.id}, ${item.cantidad + 1})" class="qty-btn">+</button>
                </div>
                <div class="item-total">
                    $${(precio * item.cantidad).toLocaleString()}
                </div>
                <button onclick="carrito.eliminarItem(${item.id})" class="remove-item">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            `;
        }).join('');
    }

    mostrarNotificacion(mensaje) {
        const notificacion = document.createElement('div');
        notificacion.className = 'cart-notification';
        notificacion.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${mensaje}</span>
        `;
        
        document.body.appendChild(notificacion);
        
        setTimeout(() => {
            notificacion.classList.add('show');
        }, 10);
        
        setTimeout(() => {
            notificacion.classList.remove('show');
            setTimeout(() => notificacion.remove(), 300);
        }, 3000);
    }

    // Función para actualizar el stock local después de una compra
    actualizarStockLocal() {
        if (window.productosData && Array.isArray(window.productosData)) {
            this.items.forEach(itemCarrito => {
                const producto = window.productosData.find(p => p.id === itemCarrito.id);
                if (producto) {
                    producto.stock = Math.max(0, producto.stock - itemCarrito.cantidad);
                }
            });
        }
    }

    // Función para mostrar modal personalizado
    mostrarModal(titulo, mensaje, tipo = 'info') {
        // Crear overlay
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        
        // Crear modal
        const modal = document.createElement('div');
        modal.className = `modal-custom ${tipo}`;
        
        modal.innerHTML = `
            <div class="modal-header">
                <h3>${titulo}</h3>
                <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <p>${mensaje}</p>
            </div>
            <div class="modal-footer">
                <button class="btn modal-btn-ok" onclick="this.closest('.modal-overlay').remove()">Aceptar</button>
            </div>
        `;
        
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
        
        // Agregar estilos si no existen
        if (!document.getElementById('modal-styles')) {
            const styles = document.createElement('style');
            styles.id = 'modal-styles';
            styles.textContent = `
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.5);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    z-index: 1000;
                    animation: fadeIn 0.3s ease;
                }
                .modal-custom {
                    background: var(--light-color, #fff);
                    border-radius: 10px;
                    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
                    max-width: 400px;
                    width: 90%;
                    animation: slideIn 0.3s ease;
                }
                .modal-header {
                    background: var(--primary-color, #8b0000);
                    color: var(--light-color, #fff);
                    padding: 1rem;
                    border-radius: 10px 10px 0 0;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .modal-header h3 {
                    margin: 0;
                    font-size: 1.2rem;
                }
                .modal-close {
                    background: none;
                    border: none;
                    color: var(--light-color, #fff);
                    font-size: 1.2rem;
                    cursor: pointer;
                    padding: 0.2rem;
                }
                .modal-close:hover {
                    opacity: 0.7;
                }
                .modal-body {
                    padding: 1.5rem;
                    color: var(--text-color, #333);
                }
                .modal-body p {
                    margin: 0;
                    line-height: 1.5;
                }
                .modal-footer {
                    padding: 1rem 1.5rem;
                    text-align: right;
                    border-top: 1px solid #eee;
                }
                .modal-btn-ok {
                    background: var(--accent-color, #ffc107);
                    color: var(--text-color, #333);
                    border: none;
                    padding: 0.7rem 1.5rem;
                    border-radius: 5px;
                    cursor: pointer;
                    font-weight: bold;
                    transition: background-color 0.3s;
                }
                .modal-btn-ok:hover {
                    background: #e0a800;
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slideIn {
                    from { transform: translateY(-50px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
            `;
            document.head.appendChild(styles);
        }
    }

    irAPasarelaPago() {
        if (this.items.length === 0) {
            this.mostrarModal('Carrito vacío', 'Tu carrito está vacío. Agrega productos antes de proceder con la compra.', 'warning');
            return;
        }
        
        // Verificar si el usuario está logueado
        const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
        const usuario = JSON.parse(localStorage.getItem('user'));
        if (!isLoggedIn || !usuario || !usuario.id) {
            this.mostrarModal('Iniciar sesión requerido', 'Debes iniciar sesión para realizar una compra. Serás redirigido a la página de login.', 'info');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return;
        }
        
        // Cerrar modal del carrito
        const modal = document.querySelector('.cart-modal');
        if (modal) {
            modal.remove();
        }
        
        // Redirigir a la pasarela de pagos
        window.location.href = 'pago.html';
    }

    // FUNCIÓN DESHABILITADA: Todas las compras deben pasar por la pasarela de pagos
    // async procederCompra() {
    //     // Esta función ha sido deshabilitada para forzar el uso de la pasarela de pagos
    //     console.warn('Función procederCompra() deshabilitada. Use irAPasarelaPago() en su lugar.');
    //     this.irAPasarelaPago();
    // }
}

// Inicializar carrito cuando se carga la página
let carrito;
document.addEventListener('DOMContentLoaded', function() {
    carrito = new CarritoCompras();
    // Hacer el carrito disponible globalmente
    window.carrito = carrito;
});

// La función agregarAlCarrito está definida en api.js