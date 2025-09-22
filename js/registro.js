// =====================
// VARIABLES GLOBALES
// =====================
let notificationContainer = null;

// =====================
// SISTEMA DE NOTIFICACIONES
// =====================
function createNotificationContainer() {
    if (!notificationContainer) {
        notificationContainer = document.createElement('div');
        notificationContainer.className = 'notification-container';
        document.body.appendChild(notificationContainer);
    }
    return notificationContainer;
}

function showNotification(type, title, message, duration = 5000) {
    const container = createNotificationContainer();
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const iconMap = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    
    notification.innerHTML = `
        <div class="notification-header">
            <div style="display: flex; align-items: center;">
                <i class="${iconMap[type]} notification-icon"></i>
                <h4 class="notification-title">${title}</h4>
            </div>
            <button class="notification-close" onclick="closeNotification(this)">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <div class="notification-message">${message}</div>
        <div class="notification-progress">
            <div class="notification-progress-bar"></div>
        </div>
    `;
    
    container.appendChild(notification);
    
    // Mostrar notificación
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    // Auto-cerrar
    if (duration > 0) {
        setTimeout(() => {
            closeNotification(notification.querySelector('.notification-close'));
        }, duration);
    }
}

function closeNotification(closeBtn) {
    const notification = closeBtn.closest('.notification');
    notification.classList.remove('show');
    notification.classList.add('hide');
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 400);
}

// =====================
// VALIDACIÓN DE CONTRASEÑA
// =====================
function validatePassword(password) {
    const requirements = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /\d/.test(password)
    };
    
    // Actualizar indicadores visuales
    Object.keys(requirements).forEach(req => {
        const element = document.getElementById(req);
        if (element) {
            if (requirements[req]) {
                element.classList.add('valid');
                element.querySelector('i').className = 'fas fa-check';
            } else {
                element.classList.remove('valid');
                element.querySelector('i').className = 'fas fa-times';
            }
        }
    });
    
    return Object.values(requirements).every(req => req);
}

// =====================
// VALIDACIÓN DEL FORMULARIO
// =====================
function validateForm() {
    const form = document.getElementById('registerForm');
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const terms = document.getElementById('terms').checked;
    const submitBtn = document.querySelector('.register-btn');
    
    // Validar que las contraseñas coincidan
    const passwordsMatch = password === confirmPassword && password.length > 0;
    
    // Validar contraseña
    const passwordValid = validatePassword(password);
    
    // Validar todos los campos requeridos
    const requiredFields = form.querySelectorAll('input[required]');
    let allFieldsValid = true;
    
    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            allFieldsValid = false;
        }
    });
    
    // Habilitar/deshabilitar botón
    const formValid = allFieldsValid && passwordValid && passwordsMatch && terms;
    submitBtn.disabled = !formValid;
    
    // Mostrar error si las contraseñas no coinciden
    const confirmPasswordField = document.getElementById('confirmPassword');
    if (confirmPassword && !passwordsMatch) {
        confirmPasswordField.style.borderColor = '#dc3545';
    } else {
        confirmPasswordField.style.borderColor = '';
    }
}

// =====================
// ENVÍO DEL FORMULARIO
// =====================
async function submitForm(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    // Convertir FormData a objeto
    const data = {
        nombre: formData.get('nombre'),
        apellido: formData.get('apellido'),
        email: formData.get('email'),
        telefono: formData.get('telefono'),
        direccion: formData.get('direccion'),
        password: formData.get('password'),
        newsletter: formData.get('newsletter') === 'on',
        metodo_verificacion: formData.get('metodo-verificacion') || 'email'
    };
    
    // Validaciones adicionales
    if (data.password !== formData.get('confirmPassword')) {
        showNotification('error', 'Error de Validación', 'Las contraseñas no coinciden.');
        return;
    }
    
    if (!validatePassword(data.password)) {
        showNotification('error', 'Error de Validación', 'La contraseña no cumple con los requisitos.');
        return;
    }
    
    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
        showNotification('error', 'Error de Validación', 'Por favor ingresa un email válido.');
        return;
    }
    
    // Validar teléfono
    const phoneRegex = /^[+]?[0-9\s-()]{10,}$/;
    if (!phoneRegex.test(data.telefono)) {
        showNotification('error', 'Error de Validación', 'Por favor ingresa un teléfono válido.');
        return;
    }
    
    // Deshabilitar botón durante el envío
    const submitBtn = form.querySelector('.register-btn');
    const originalText = submitBtn.innerHTML;
    
    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin" style="margin-right: 0.5rem;"></i>Creando cuenta...';
        
        const response = await fetch('http://localhost:5000/api/registro', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Mostrar mensaje de éxito para verificación por correo
            const mensaje = `¡Hola ${data.nombre}! Hemos enviado un código de verificación a tu correo electrónico. Serás redirigido para verificar tu cuenta.`;
            
            showNotification('success', '¡Código Enviado!', mensaje);
            
            // Guardar información para la verificación
            localStorage.setItem('pendingVerificationEmail', result.email);
            localStorage.setItem('pendingVerificationMethod', 'email');
            
            // Limpiar formulario
            form.reset();
            validateForm();
            
            // Redirigir a la página de verificación después de 2 segundos
            setTimeout(() => {
                window.location.href = `verificacion.html?email=${encodeURIComponent(data.email)}`;
            }, 2000);
            
        } else {
            // Manejar errores específicos
            let errorMessage = 'Ocurrió un error al crear la cuenta.';
            
            if (result.error) {
                if (result.error.includes('email')) {
                    errorMessage = 'Este email ya está registrado. Por favor usa otro email.';
                } else if (result.error.includes('telefono')) {
                    errorMessage = 'Este teléfono ya está registrado.';
                } else {
                    errorMessage = result.error;
                }
            }
            
            showNotification('error', 'Error de Registro', errorMessage);
        }
        
    } catch (error) {
        console.error('Error:', error);
        showNotification('error', 'Error de Conexión', 
            'No se pudo conectar con el servidor. Por favor verifica tu conexión e intenta nuevamente.');
    } finally {
        // Restaurar botón
        const submitBtn = form.querySelector('.register-btn');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
        validateForm(); // Re-validar para habilitar/deshabilitar correctamente
    }
}

// =====================
// FORMATEO DE CAMPOS
// =====================
function formatPhone(input) {
    let value = input.value.replace(/\D/g, '');
    
    if (value.length > 0) {
        if (value.startsWith('57')) {
            value = '+' + value;
        } else if (!value.startsWith('+')) {
            value = '+57' + value;
        }
    }
    
    input.value = value;
}

function formatName(input) {
    // Capitalizar primera letra de cada palabra
    input.value = input.value.replace(/\b\w/g, l => l.toUpperCase());
}

// =====================
// INICIALIZACIÓN
// =====================
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('registerForm');
    const passwordField = document.getElementById('password');
    const confirmPasswordField = document.getElementById('confirmPassword');
    const phoneField = document.getElementById('telefono');
    const nameField = document.getElementById('nombre');
    const lastNameField = document.getElementById('apellido');
    
    // Event listeners para validación en tiempo real
    form.addEventListener('input', validateForm);
    form.addEventListener('change', validateForm);
    
    // Event listener para envío del formulario
    form.addEventListener('submit', submitForm);
    
    // Validación de contraseña en tiempo real
    passwordField.addEventListener('input', function() {
        validatePassword(this.value);
        validateForm();
    });
    
    // Validación de confirmación de contraseña
    confirmPasswordField.addEventListener('input', validateForm);
    
    // Formateo de teléfono
    phoneField.addEventListener('input', function() {
        formatPhone(this);
    });
    
    // Formateo de nombres
    nameField.addEventListener('blur', function() {
        formatName(this);
    });
    
    lastNameField.addEventListener('blur', function() {
        formatName(this);
    });
    
    // Animaciones de entrada
    const container = document.querySelector('.register-container');
    container.style.opacity = '0';
    container.style.transform = 'translateY(30px)';
    
    setTimeout(() => {
        container.style.transition = 'all 0.6s ease';
        container.style.opacity = '1';
        container.style.transform = 'translateY(0)';
    }, 100);
    
    // Validación inicial
    validateForm();
    
    console.log('Sistema de registro inicializado correctamente');
});