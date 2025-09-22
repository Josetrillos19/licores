// Agregar Cliente - JavaScript

// Variables globales
const API_URL = 'http://localhost:5000/api';

// Elementos del DOM
const formAgregarCliente = document.getElementById('formAgregarCliente');
const inputs = {
    username: document.getElementById('nuevoUsername'),
    email: document.getElementById('nuevoEmail'),
    password: document.getElementById('nuevaPassword'),
    confirmPassword: document.getElementById('confirmarPassword'),
    rol: document.getElementById('nuevoRol'),
    estado: document.getElementById('nuevoEstado')
};

// Elementos de error
const errorElements = {
    username: document.getElementById('errorUsername'),
    email: document.getElementById('errorEmail'),
    password: document.getElementById('errorPassword'),
    confirmPassword: document.getElementById('errorConfirmPassword'),
    rol: document.getElementById('errorRol'),
    estado: document.getElementById('errorEstado')
};

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    configurarEventos();
});

// Configurar eventos
function configurarEventos() {
    if (formAgregarCliente) {
        formAgregarCliente.addEventListener('submit', manejarSubmit);
    }

    // Validación en tiempo real
    Object.keys(inputs).forEach(key => {
        if (inputs[key]) {
            inputs[key].addEventListener('blur', () => validarCampo(key));
            inputs[key].addEventListener('input', () => {
                limpiarError(key);
                if (key === 'password') {
                    actualizarIndicadorPassword(inputs[key].value);
                }
            });
        }
    });
    
    // Inicializar indicador de contraseña
    if (inputs.password) {
        actualizarIndicadorPassword('');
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

    // Recopilar datos del formulario
    const datosCliente = {
        username: inputs.username.value.trim(),
        email: inputs.email.value.trim(),
        password: inputs.password.value,
        rol: inputs.rol.value,
        estado: inputs.estado.value
    };

    try {
        // Mostrar indicador de carga
        mostrarCargando(true);
        
        // Enviar datos al servidor
        const response = await fetch(`${API_URL}/clientes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datosCliente)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Error HTTP: ${response.status}`);
        }

        const resultado = await response.json();
        
        // Mostrar mensaje de éxito
        mostrarExito('Cliente agregado exitosamente');
        
        // Limpiar formulario
        limpiarFormulario();
        
        // Redirigir después de un breve delay
        setTimeout(() => {
            window.location.href = 'consulta-clientes.html';
        }, 2000);
        
    } catch (error) {
        console.error('Error al agregar cliente:', error);
        mostrarError('Error al agregar el cliente: ' + error.message);
    } finally {
        mostrarCargando(false);
    }
}

// Validar formulario completo
function validarFormulario() {
    let esValido = true;
    
    // Validar cada campo
    Object.keys(inputs).forEach(key => {
        if (!validarCampo(key)) {
            esValido = false;
        }
    });
    
    return esValido;
}

// Validar campo individual
function validarCampo(campo) {
    const valor = inputs[campo].value.trim();
    let esValido = true;
    let mensaje = '';
    
    switch (campo) {
        case 'username':
            if (!valor) {
                mensaje = 'El nombre de usuario es obligatorio';
                esValido = false;
            } else if (valor.length < 3) {
                mensaje = 'El nombre de usuario debe tener al menos 3 caracteres';
                esValido = false;
            }
            break;
            
        case 'email':
            if (!valor) {
                mensaje = 'El correo electrónico es obligatorio';
                esValido = false;
            } else if (!validarEmail(valor)) {
                mensaje = 'Por favor ingresa un correo electrónico válido';
                esValido = false;
            }
            break;
            
        case 'password':
            if (!valor) {
                mensaje = 'La contraseña es obligatoria';
                esValido = false;
            } else {
                const validacionPassword = validarSeguridadPassword(valor);
                if (!validacionPassword.esValida) {
                    mensaje = validacionPassword.mensaje;
                    esValido = false;
                }
            }
            break;
            
        case 'confirmPassword':
            if (!valor) {
                mensaje = 'Confirma tu contraseña';
                esValido = false;
            } else if (valor !== inputs.password.value) {
                mensaje = 'Las contraseñas no coinciden';
                esValido = false;
            }
            break;
            
        case 'rol':
            if (!valor) {
                mensaje = 'Selecciona un rol';
                esValido = false;
            }
            break;
            
        case 'estado':
            if (!valor) {
                mensaje = 'Selecciona un estado';
                esValido = false;
            }
            break;
    }
    
    // Mostrar u ocultar error
    if (esValido) {
        limpiarError(campo);
    } else {
        mostrarErrorCampo(campo, mensaje);
    }
    
    return esValido;
}

// Validar formato de email
function validarEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Validar seguridad de contraseña
function validarSeguridadPassword(password) {
    const requisitos = {
        longitud: password.length >= 8,
        mayuscula: /[A-Z]/.test(password),
        minuscula: /[a-z]/.test(password),
        numero: /[0-9]/.test(password),
        especial: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
    };
    
    const errores = [];
    
    if (!requisitos.longitud) {
        errores.push('al menos 8 caracteres');
    }
    if (!requisitos.mayuscula) {
        errores.push('una letra mayúscula');
    }
    if (!requisitos.minuscula) {
        errores.push('una letra minúscula');
    }
    if (!requisitos.numero) {
        errores.push('un número');
    }
    if (!requisitos.especial) {
        errores.push('un carácter especial (!@#$%^&*)');
    }
    
    const esValida = Object.values(requisitos).every(req => req);
    
    return {
        esValida,
        mensaje: esValida ? '' : `La contraseña debe contener: ${errores.join(', ')}`,
        requisitos
    };
}

// Actualizar indicador visual de fortaleza de contraseña
function actualizarIndicadorPassword(password) {
    const validacion = validarSeguridadPassword(password);
    const requisitos = validacion.requisitos;
    
    // Mapeo de requisitos a elementos DOM
    const elementosRequisitos = {
        longitud: document.getElementById('req-length'),
        mayuscula: document.getElementById('req-uppercase'),
        minuscula: document.getElementById('req-lowercase'),
        numero: document.getElementById('req-number'),
        especial: document.getElementById('req-special')
    };
    
    // Actualizar cada requisito
    Object.keys(requisitos).forEach(key => {
        const elemento = elementosRequisitos[key];
        const icono = elemento.querySelector('i');
        
        if (requisitos[key]) {
            elemento.classList.add('valid');
            elemento.classList.remove('invalid');
            icono.className = 'fas fa-check';
        } else {
            elemento.classList.add('invalid');
            elemento.classList.remove('valid');
            icono.className = 'fas fa-times';
        }
    });
    
    // Mostrar/ocultar indicador
    const indicador = document.getElementById('passwordStrength');
    if (password.length > 0) {
        indicador.style.display = 'block';
    } else {
        indicador.style.display = 'none';
    }
}

// Mostrar error en campo específico
function mostrarErrorCampo(campo, mensaje) {
    if (errorElements[campo]) {
        errorElements[campo].textContent = mensaje;
        errorElements[campo].style.display = 'block';
        inputs[campo].classList.add('error');
    }
}

// Limpiar error de campo específico
function limpiarError(campo) {
    if (errorElements[campo]) {
        errorElements[campo].textContent = '';
        errorElements[campo].style.display = 'none';
        inputs[campo].classList.remove('error');
    }
}

// Limpiar formulario
function limpiarFormulario() {
    formAgregarCliente.reset();
    
    // Limpiar todos los errores
    Object.keys(errorElements).forEach(key => {
        limpiarError(key);
    });
}

// Mostrar indicador de carga
function mostrarCargando(mostrar) {
    const submitBtn = document.querySelector('.btn-guardar');
    if (submitBtn) {
        if (mostrar) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
        } else {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Guardar Cliente';
        }
    }
}

// Mostrar mensaje de éxito
function mostrarExito(mensaje) {
    const mensajeDiv = document.createElement('div');
    mensajeDiv.className = 'mensaje-exito';
    mensajeDiv.textContent = mensaje;
    mensajeDiv.style.cssText = `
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
    document.body.appendChild(mensajeDiv);
    
    setTimeout(() => {
        mensajeDiv.remove();
    }, 3000);
}

// Mostrar mensaje de error
function mostrarError(mensaje) {
    const mensajeDiv = document.createElement('div');
    mensajeDiv.className = 'mensaje-error';
    mensajeDiv.textContent = mensaje;
    mensajeDiv.style.cssText = `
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
    document.body.appendChild(mensajeDiv);
    
    setTimeout(() => {
        mensajeDiv.remove();
    }, 5000);
}

// Agregar estilos de animación
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .form-group input.error,
    .form-group select.error {
        border-color: #dc3545;
        box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25);
    }
    
    .error-message {
        display: none;
        color: #dc3545;
        font-size: 0.875rem;
        margin-top: 0.25rem;
    }
`;
document.head.appendChild(style);