// Configuración de la API
const API_URL = 'http://localhost:5000/api';

// Referencias a elementos del DOM
const form = document.getElementById('formAgregarProducto');
const inputs = {
    nombre: document.getElementById('nombre'),
    categoria: document.getElementById('categoria'),
    descripcion: document.getElementById('descripcion'),
    precio: document.getElementById('precio'),
    stock: document.getElementById('stock'),
    imagen: document.getElementById('imagen')
};

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', function() {
    inicializarFormulario();
});

// Función para inicializar el formulario
function inicializarFormulario() {
    // Configurar event listeners
    if (form) {
        form.addEventListener('submit', manejarSubmit);
    }

    // Validación en tiempo real
    Object.keys(inputs).forEach(key => {
        if (inputs[key]) {
            inputs[key].addEventListener('blur', () => validarCampo(key));
            inputs[key].addEventListener('input', () => limpiarError(key));
        }
    });

    // Formatear precio en tiempo real
    if (inputs.precio) {
        inputs.precio.addEventListener('input', formatearPrecio);
    }

    // Validar URL de imagen en tiempo real
    if (inputs.imagen) {
        inputs.imagen.addEventListener('input', validarURLImagen);
    }
}

// Manejar envío del formulario
async function manejarSubmit(event) {
    event.preventDefault();
    
    // Validar todos los campos
    const esValido = validarFormulario();
    
    if (!esValido) {
        mostrarError('Por favor, corrige los errores en el formulario');
        return;
    }

    // Mapear categoría a id_categoria
    const categoriaMap = {
        'whisky': 1,
        'cerveza': 2,
        'aguardiente': 3,
        'ron': 4,
        'vodka': 5,
        'tequila': 6,
        'vino': 7,
        'licor': 8
    };

    // Recopilar datos del formulario
    const datosProducto = {
        nombre: inputs.nombre.value.trim(),
        descripcion: inputs.descripcion.value.trim(),
        precio: parseFloat(inputs.precio.value),
        id_categoria: obtenerIdCategoria(inputs.categoria.value),
        stock: parseInt(inputs.stock.value),
        imagen_url: inputs.imagen.value.trim() || null
    };

    try {
        // Mostrar indicador de carga
        mostrarCargando(true);
        
        // Enviar datos al servidor
        const response = await fetch(`${API_URL}/productos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datosProducto)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Error HTTP: ${response.status}`);
        }

        const resultado = await response.json();
        
        // Mostrar mensaje de éxito
        mostrarExito('Producto agregado exitosamente');
        
        // Limpiar formulario
        limpiarFormulario();
        
        // Redirigir después de un breve delay
        setTimeout(() => {
            window.location.href = 'admin.html';
        }, 2000);
        
    } catch (error) {
        console.error('Error al agregar producto:', error);
        mostrarError('Error al agregar el producto: ' + error.message);
    } finally {
        mostrarCargando(false);
    }
}

// Validar formulario completo
function validarFormulario() {
    let esValido = true;
    
    // Validar campos requeridos
    const camposRequeridos = ['nombre', 'descripcion', 'categoria', 'precio', 'stock'];
    
    camposRequeridos.forEach(campo => {
        if (!validarCampo(campo)) {
            esValido = false;
        }
    });
    
    // Validar campos opcionales con formato específico
    if (inputs.imagen && inputs.imagen.value && !validarCampo('imagen')) {
        esValido = false;
    }
    
    return esValido;
}

// Validar campo individual
function validarCampo(campo) {
    const input = inputs[campo];
    if (!input) return true;
    
    const valor = input.value.trim();
    let esValido = true;
    let mensaje = '';
    
    switch (campo) {
        case 'nombre':
            if (!valor) {
                esValido = false;
                mensaje = 'El nombre del producto es requerido';
            } else if (valor.length < 2) {
                esValido = false;
                mensaje = 'El nombre debe tener al menos 2 caracteres';
            } else if (valor.length > 100) {
                esValido = false;
                mensaje = 'El nombre no puede exceder 100 caracteres';
            }
            break;
            
        case 'descripcion':
            if (!valor) {
                esValido = false;
                mensaje = 'La descripción del producto es requerida';
            } else if (valor.length < 10) {
                esValido = false;
                mensaje = 'La descripción debe tener al menos 10 caracteres';
            } else if (valor.length > 500) {
                esValido = false;
                mensaje = 'La descripción no puede exceder 500 caracteres';
            }
            break;
            
        case 'categoria':
            if (!valor) {
                esValido = false;
                mensaje = 'La categoría es requerida';
            }
            break;
            
        case 'precio':
            if (!valor) {
                esValido = false;
                mensaje = 'El precio es requerido';
            } else if (isNaN(valor) || parseFloat(valor) <= 0) {
                esValido = false;
                mensaje = 'El precio debe ser un número mayor a 0';
            } else if (parseFloat(valor) > 10000000) {
                esValido = false;
                mensaje = 'El precio no puede exceder $10,000,000';
            }
            break;
            
        case 'stock':
            if (!valor) {
                esValido = false;
                mensaje = 'El stock es requerido';
            } else if (isNaN(valor) || parseInt(valor) < 0) {
                esValido = false;
                mensaje = 'El stock debe ser un número mayor o igual a 0';
            } else if (parseInt(valor) > 100000) {
                esValido = false;
                mensaje = 'El stock no puede exceder 100,000 unidades';
            }
            break;
            
        case 'imagen':
            if (valor && !validarURL(valor)) {
                esValido = false;
                mensaje = 'La URL de la imagen no es válida';
            }
            break;
    }
    
    if (!esValido) {
        mostrarErrorCampo(campo, mensaje);
    } else {
        limpiarError(campo);
    }
    
    return esValido;
}

// Validar URL
function validarURL(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

// Formatear precio en tiempo real
function formatearPrecio() {
    const valor = inputs.precio.value;
    if (valor && !isNaN(valor)) {
        // Opcional: formatear con separadores de miles
        // inputs.precio.value = parseFloat(valor).toLocaleString('es-CO');
    }
}

// Validar URL de imagen en tiempo real
function validarURLImagen() {
    const url = inputs.imagen.value.trim();
    if (url) {
        // Crear elemento de imagen para verificar si la URL es válida
        const img = new Image();
        img.onload = function() {
            limpiarError('imagen');
        };
        img.onerror = function() {
            mostrarErrorCampo('imagen', 'La URL de la imagen no es válida o no se puede cargar');
        };
        img.src = url;
    }
}

// Mostrar error en campo específico
function mostrarErrorCampo(campo, mensaje) {
    const errorElement = document.getElementById(`error${campo.charAt(0).toUpperCase() + campo.slice(1)}`);
    if (errorElement) {
        errorElement.textContent = mensaje;
        errorElement.classList.add('show');
    }
    
    // Agregar clase de error al input
    if (inputs[campo]) {
        inputs[campo].style.borderColor = 'var(--danger-color)';
    }
}

// Limpiar error de campo
function limpiarError(campo) {
    const errorElement = document.getElementById(`error${campo.charAt(0).toUpperCase() + campo.slice(1)}`);
    if (errorElement) {
        errorElement.textContent = '';
        errorElement.classList.remove('show');
    }
    
    // Remover clase de error del input
    if (inputs[campo]) {
        inputs[campo].style.borderColor = '';
    }
}

// Mostrar mensaje de éxito
function mostrarExito(mensaje) {
    mostrarMensaje(mensaje, 'success');
}

// Mostrar mensaje de error
function mostrarError(mensaje) {
    mostrarMensaje(mensaje, 'error');
}

// Mostrar mensaje general
function mostrarMensaje(mensaje, tipo) {
    // Remover mensajes existentes
    const mensajesExistentes = document.querySelectorAll('.message');
    mensajesExistentes.forEach(msg => msg.remove());
    
    // Crear nuevo mensaje
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${tipo}`;
    messageDiv.innerHTML = `
        <i class="fas ${tipo === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        ${mensaje}
    `;
    
    // Insertar al inicio del formulario
    const formContainer = document.querySelector('.form-container');
    formContainer.insertBefore(messageDiv, formContainer.firstChild);
    
    // Mostrar con animación
    setTimeout(() => {
        messageDiv.classList.add('show');
    }, 100);
    
    // Remover después de 5 segundos
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.remove();
        }
    }, 5000);
}

// Mostrar/ocultar indicador de carga
function mostrarCargando(mostrar) {
    const btnGuardar = document.querySelector('.btn-guardar');
    if (btnGuardar) {
        if (mostrar) {
            btnGuardar.disabled = true;
            btnGuardar.classList.add('loading');
            btnGuardar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
        } else {
            btnGuardar.disabled = false;
            btnGuardar.classList.remove('loading');
            btnGuardar.innerHTML = '<i class="fas fa-save"></i> Guardar Producto';
        }
    }
}

// Limpiar formulario
function limpiarFormulario() {
    if (form) {
        form.reset();
        
        // Limpiar errores
        Object.keys(inputs).forEach(campo => {
            limpiarError(campo);
        });
        
        // Restablecer valores por defecto
        // Los valores por defecto se manejan en el HTML
    }
}

// Función para previsualizar imagen (opcional)
function previsualizarImagen(url) {
    // Esta función se puede implementar para mostrar una vista previa de la imagen
    console.log('Previsualizando imagen:', url);
}