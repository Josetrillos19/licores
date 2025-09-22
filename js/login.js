// login.js - Funcionalidad para la página de login

// Crear contenedor de notificaciones
function createNotificationContainer() {
    if (!document.querySelector('.notification-container')) {
        const container = document.createElement('div');
        container.className = 'notification-container';
        document.body.appendChild(container);
    }
}

// Función para mostrar notificaciones modernas
function showNotification(type, title, message, duration = 4000) {
    createNotificationContainer();
    
    const container = document.querySelector('.notification-container');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icons = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    
    notification.innerHTML = `
        <div class="notification-header">
            <i class="notification-icon ${icons[type]}"></i>
            <h4 class="notification-title">${title}</h4>
            <button class="notification-close" onclick="closeNotification(this)">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <p class="notification-message">${message}</p>
        <div class="notification-progress">
            <div class="notification-progress-bar"></div>
        </div>
    `;
    
    container.appendChild(notification);
    
    // Mostrar notificación con animación
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    // Auto-cerrar después del tiempo especificado
    setTimeout(() => {
        closeNotification(notification.querySelector('.notification-close'));
    }, duration);
}

// Función para cerrar notificación
function closeNotification(closeBtn) {
    const notification = closeBtn.closest('.notification');
    notification.classList.add('hide');
    
    setTimeout(() => {
        notification.remove();
    }, 400);
}

// Animación de entrada
document.addEventListener('DOMContentLoaded', function() {
    const container = document.querySelector('.login-container');
    container.style.opacity = '0';
    container.style.transform = 'translateY(30px)';
    
    setTimeout(() => {
        container.style.transition = 'all 0.6s ease';
        container.style.opacity = '1';
        container.style.transform = 'translateY(0)';
    }, 100);
});

// Efecto de focus en inputs
const inputs = document.querySelectorAll('input');
inputs.forEach(input => {
    input.addEventListener('focus', function() {
        this.parentElement.style.transform = 'scale(1.02)';
    });
    
    input.addEventListener('blur', function() {
        this.parentElement.style.transform = 'scale(1)';
    });
});

// Validación y autenticación del formulario
document.querySelector('.login-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const submitBtn = document.querySelector('.login-btn');
    
    if (!email || !password) {
        showNotification('warning', 'Campos incompletos', 'Por favor, completa todos los campos para continuar.');
        return;
    }
    
    // Deshabilitar botón durante la autenticación
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin" style="margin-right: 0.5rem;"></i>Iniciando sesión...';
    
    try {
        const response = await fetch('http://localhost:5000/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Usar el gestor de sesión global
            if (window.SessionManager) {
                window.SessionManager.loginUser(data.user);
            } else {
                // Fallback si el gestor no está disponible
                localStorage.setItem('user', JSON.stringify(data.user));
                localStorage.setItem('isLoggedIn', 'true');
            }
            
            showNotification('success', '¡Bienvenido!', `Inicio de sesión exitoso. Hola ${data.user.username}`, 2000);
            
            // Redirigir después de mostrar la notificación
            setTimeout(() => {
                if (data.user.rol === 'admin') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'index.html';
                }
            }, 2000);
        } else {
            showNotification('error', 'Error de autenticación', data.message || 'Credenciales incorrectas. Verifica tu email y contraseña.');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('error', 'Error de conexión', 'No se pudo conectar con el servidor. Por favor, intenta de nuevo.');
    } finally {
        // Rehabilitar botón
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-sign-in-alt" style="margin-right: 0.5rem;"></i>Iniciar Sesión';
    }
});