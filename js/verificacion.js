document.addEventListener('DOMContentLoaded', function() {
    // Elementos del DOM
    const form = document.getElementById('verificationForm');
    const emailInput = document.getElementById('email');
    const codigoInput = document.getElementById('codigo');
    const btnVerify = document.getElementById('btnVerify');
    const btnResend = document.getElementById('btnResend');
    const countdown = document.getElementById('countdown');
    const countdownTime = document.getElementById('countdownTime');
    const codigoError = document.getElementById('codigoError');

    // Variables de estado
    let resendTimer = null;
    let resendTimeLeft = 0;

    // Obtener email de la URL o localStorage
    function initializeEmail() {
        const urlParams = new URLSearchParams(window.location.search);
        const emailFromUrl = urlParams.get('email');
        const emailFromStorage = localStorage.getItem('pendingVerificationEmail');
        const metodoFromStorage = localStorage.getItem('pendingVerificationMethod') || 'email';
        
        const email = emailFromUrl || emailFromStorage;
        
        if (email) {
            emailInput.value = email;
            
            // Actualizar el mensaje según el método de verificación
            const subtitleElement = document.getElementById('verification-subtitle');
            if (metodoFromStorage === 'sms') {
                subtitleElement.textContent = 'Ingresa el código de verificación que enviamos a tu teléfono por SMS';
                // Cambiar el icono del input de email
                const emailIcon = document.querySelector('.input-container i.fa-envelope');
                if (emailIcon) {
                    emailIcon.className = 'fas fa-phone';
                }
                // Cambiar el label
                const emailLabel = document.querySelector('label[for="email"]');
                if (emailLabel) {
                    emailLabel.textContent = 'Teléfono';
                }
                // Mostrar el teléfono en lugar del email
                const telefonoFromStorage = localStorage.getItem('pendingVerificationPhone');
                if (telefonoFromStorage) {
                    emailInput.value = telefonoFromStorage;
                    emailInput.placeholder = telefonoFromStorage;
                }
            } else {
                subtitleElement.textContent = 'Ingresa el código de verificación que enviamos a tu correo electrónico';
            }
        } else {
            // Si no hay email, redirigir al registro
            showNotification('No se encontró información de registro. Redirigiendo...', 'error');
            setTimeout(() => {
                window.location.href = 'registro.html';
            }, 2000);
        }
    }

    // Validar código de verificación
    function validateCodigo(codigo) {
        const errors = [];
        
        if (!codigo) {
            errors.push('El código es requerido');
        } else if (codigo.length !== 6) {
            errors.push('El código debe tener 6 dígitos');
        } else if (!/^\d{6}$/.test(codigo)) {
            errors.push('El código solo debe contener números');
        }
        
        return errors;
    }

    // Mostrar errores de validación
    function showFieldError(fieldErrorElement, errors) {
        if (errors.length > 0) {
            fieldErrorElement.textContent = errors[0];
            fieldErrorElement.style.display = 'block';
        } else {
            fieldErrorElement.textContent = '';
            fieldErrorElement.style.display = 'none';
        }
    }

    // Mostrar notificación
    function showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type}`;
        notification.classList.add('show');
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 5000);
    }

    // Mostrar estado de carga
    function setLoadingState(isLoading) {
        if (isLoading) {
            btnVerify.classList.add('loading');
            btnVerify.disabled = true;
            codigoInput.disabled = true;
        } else {
            btnVerify.classList.remove('loading');
            btnVerify.disabled = false;
            codigoInput.disabled = false;
        }
    }

    // Verificar código
    async function verificarCodigo(email, codigo) {
        try {
            const response = await fetch('http://localhost:5000/api/verificar-codigo', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    codigo: codigo
                })
            });

            const data = await response.json();

            if (response.ok) {
                showNotification('¡Cuenta creada exitosamente! Redirigiendo al login...', 'success');
                
                // Limpiar datos temporales
                localStorage.removeItem('pendingVerificationEmail');
                
                // Redirigir al login después de un momento
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
                
                return { success: true, data };
            } else {
                return { success: false, error: data.error || 'Error al verificar el código' };
            }
        } catch (error) {
            console.error('Error:', error);
            return { success: false, error: 'Error de conexión. Por favor intenta nuevamente.' };
        }
    }

    // Reenviar código
    async function reenviarCodigo(email) {
        try {
            const response = await fetch('http://localhost:5000/api/registro', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    resend: true
                })
            });

            const data = await response.json();

            if (response.ok) {
                showNotification('Código reenviado exitosamente. Revisa tu correo.', 'success');
                startResendTimer();
                return { success: true };
            } else {
                return { success: false, error: data.error || 'Error al reenviar el código' };
            }
        } catch (error) {
            console.error('Error:', error);
            return { success: false, error: 'Error de conexión. Por favor intenta nuevamente.' };
        }
    }

    // Iniciar temporizador de reenvío
    function startResendTimer() {
        resendTimeLeft = 60;
        btnResend.disabled = true;
        btnResend.style.display = 'none';
        countdown.style.display = 'block';
        
        resendTimer = setInterval(() => {
            resendTimeLeft--;
            countdownTime.textContent = resendTimeLeft;
            
            if (resendTimeLeft <= 0) {
                clearInterval(resendTimer);
                btnResend.disabled = false;
                btnResend.style.display = 'inline-flex';
                countdown.style.display = 'none';
            }
        }, 1000);
    }

    // Validación en tiempo real del código
    codigoInput.addEventListener('input', function() {
        const codigo = this.value.trim();
        const errors = validateCodigo(codigo);
        showFieldError(codigoError, errors);
        
        // Solo permitir números
        this.value = this.value.replace(/[^0-9]/g, '');
        
        // Limitar a 6 dígitos
        if (this.value.length > 6) {
            this.value = this.value.slice(0, 6);
        }
    });

    // Envío del formulario
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = emailInput.value.trim();
        const codigo = codigoInput.value.trim();
        
        // Validar código
        const codigoErrors = validateCodigo(codigo);
        showFieldError(codigoError, codigoErrors);
        
        if (codigoErrors.length > 0) {
            codigoInput.focus();
            return;
        }
        
        // Mostrar estado de carga
        setLoadingState(true);
        
        // Verificar código
        const result = await verificarCodigo(email, codigo);
        
        setLoadingState(false);
        
        if (!result.success) {
            showNotification(result.error, 'error');
            codigoInput.focus();
            codigoInput.select();
        }
    });

    // Reenviar código
    btnResend.addEventListener('click', async function() {
        const email = emailInput.value.trim();
        
        if (!email) {
            showNotification('No se encontró el email para reenviar el código', 'error');
            return;
        }
        
        btnResend.disabled = true;
        const originalText = btnResend.innerHTML;
        btnResend.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
        
        const result = await reenviarCodigo(email);
        
        btnResend.innerHTML = originalText;
        
        if (!result.success) {
            btnResend.disabled = false;
            showNotification(result.error, 'error');
        }
    });

    // Auto-focus en el campo de código
    codigoInput.addEventListener('paste', function(e) {
        // Permitir pegar códigos y limpiar automáticamente
        setTimeout(() => {
            this.value = this.value.replace(/[^0-9]/g, '').slice(0, 6);
            const errors = validateCodigo(this.value);
            showFieldError(codigoError, errors);
        }, 10);
    });

    // Envío automático cuando se completan 6 dígitos
    codigoInput.addEventListener('input', function() {
        if (this.value.length === 6 && /^\d{6}$/.test(this.value)) {
            // Pequeña pausa para mejor UX
            setTimeout(() => {
                form.dispatchEvent(new Event('submit'));
            }, 500);
        }
    });

    // Inicializar la página
    initializeEmail();
    
    // Focus inicial en el campo de código
    setTimeout(() => {
        codigoInput.focus();
    }, 100);
    
    // Limpiar timer al salir de la página
    window.addEventListener('beforeunload', function() {
        if (resendTimer) {
            clearInterval(resendTimer);
        }
    });
});