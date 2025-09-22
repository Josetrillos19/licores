// Sistema de pagos simplificado
let cartItems = [];
let totalAmount = 0;
let selectedFile = null;

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    loadCartData();
    setupFileUpload();
});

// Cargar datos del carrito
function loadCartData() {
    try {
        const cartData = localStorage.getItem('carrito');
        if (cartData) {
            cartItems = JSON.parse(cartData);
            displayCartItems();
            calculateTotal();
        } else {
            // Si no hay carrito, redirigir al inicio
            alert('No hay productos en el carrito. Serás redirigido al inicio.');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        }
    } catch (error) {
        console.error('Error cargando carrito:', error);
        cartItems = [];
    }
}

// Mostrar items del carrito
function displayCartItems() {
    const container = document.getElementById('cart-items');
    if (!container) return;
    
    if (cartItems.length === 0) {
        container.innerHTML = '<p class="empty-cart">No hay productos en el carrito</p>';
        return;
    }
    
    let html = '';
    cartItems.forEach(item => {
        const name = item.nombre || item.name || 'Producto';
        const quantity = item.cantidad || item.quantity || 1;
        const price = item.precio || item.price || 0;
        const subtotal = quantity * price;
        
        html += `
            <div class="cart-item">
                <div class="item-info">
                    <h4>${name}</h4>
                    <p>Cantidad: ${quantity}</p>
                </div>
                <div class="item-price">
                    <span>$${price.toLocaleString()}</span>
                    <small>Subtotal: $${subtotal.toLocaleString()}</small>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Calcular total
function calculateTotal() {
    totalAmount = 0;
    cartItems.forEach(item => {
        const quantity = item.cantidad || item.quantity || 1;
        const price = item.precio || item.price || 0;
        totalAmount += quantity * price;
    });
    
    const totalElement = document.getElementById('total-amount');
    if (totalElement) {
        totalElement.textContent = `$${totalAmount.toLocaleString()}`;
    }
}

// Configurar subida de archivos
function setupFileUpload() {
    const fileInput = document.getElementById('receipt');
    if (fileInput) {
        fileInput.addEventListener('change', handleFileSelect);
    }
}

// Manejar selección de archivo
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        selectedFile = file;
        showFilePreview(file);
    }
}

// Mostrar vista previa del archivo
function showFilePreview(file) {
    const preview = document.getElementById('file-preview');
    const image = document.getElementById('preview-image');
    const uploadArea = document.querySelector('.upload-area');
    
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            image.src = e.target.result;
            preview.style.display = 'block';
            uploadArea.style.display = 'none';
        };
        reader.readAsDataURL(file);
    }
}

// Remover archivo
function removeFile() {
    selectedFile = null;
    const fileInput = document.getElementById('receipt');
    const preview = document.getElementById('file-preview');
    const uploadArea = document.querySelector('.upload-area');
    
    fileInput.value = '';
    preview.style.display = 'none';
    uploadArea.style.display = 'block';
}

// Copiar número de Nequi
function copyNequiNumber() {
    const number = '3043218243';
    navigator.clipboard.writeText(number).then(() => {
        showNotification('Número copiado al portapapeles');
    }).catch(() => {
        // Fallback para navegadores antiguos
        const textArea = document.createElement('textarea');
        textArea.value = number;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showNotification('Número copiado al portapapeles');
    });
}

// Procesar pago
function processPayment() {
    // Validar formulario
    const form = document.getElementById('payment-form');
    const formData = new FormData(form);
    
    const name = formData.get('name')?.trim();
    const phone = formData.get('phone')?.trim();
    const email = formData.get('email')?.trim();
    const address = formData.get('address')?.trim();
    
    // Validaciones básicas
    if (!name || !phone || !email || !address) {
        alert('Por favor complete todos los campos obligatorios.');
        return;
    }
    
    if (!selectedFile) {
        alert('Por favor suba el comprobante de pago.');
        return;
    }
    
    if (cartItems.length === 0) {
        alert('No hay productos en el carrito.');
        return;
    }
    
    // Preparar datos para envío
    const orderData = new FormData();
    orderData.append('customer_name', name);
    orderData.append('customer_phone', phone);
    orderData.append('customer_email', email);
    orderData.append('customer_address', address);
    orderData.append('customer_notes', formData.get('notes') || '');
    orderData.append('total', totalAmount);
    orderData.append('items', JSON.stringify(cartItems));
    orderData.append('comprobante', selectedFile);
    
    // Enviar al servidor
    submitOrder(orderData);
}

// Enviar pedido al servidor
async function submitOrder(formData) {
    const confirmBtn = document.querySelector('.btn-confirm');
    
    try {
        // Mostrar loading
        confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';
        confirmBtn.disabled = true;
        
        const response = await fetch('http://localhost:5000/api/pedidos', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            // Éxito - limpiar carrito y mostrar confirmación
            localStorage.removeItem('carrito');
            showSuccessModal(result.order_id);
        } else {
            throw new Error(result.error || 'Error al procesar el pedido');
        }
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al procesar el pedido: ' + error.message);
    } finally {
        // Restaurar botón
        confirmBtn.innerHTML = '<i class="fas fa-check"></i> Confirmar Pedido';
        confirmBtn.disabled = false;
    }
}

// Mostrar modal de éxito
function showSuccessModal(orderId) {
    const modal = document.getElementById('success-modal');
    const orderNumber = document.getElementById('order-number');
    
    orderNumber.textContent = orderId;
    modal.style.display = 'flex';
}

// Volver al carrito
function goBack() {
    window.history.back();
}

// Ir al inicio
function goHome() {
    window.location.href = 'index.html';
}

// Mostrar notificación
function showNotification(message) {
    // Crear notificación temporal
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // Mostrar y ocultar
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}