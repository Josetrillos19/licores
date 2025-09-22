document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('recovery-form');
    const successMessage = document.getElementById('success-message');
    const errorMessage = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    const submitButton = form.querySelector('button[type="submit"]');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        
        if (!email) {
            showError('Por favor, ingresa tu correo electrónico o usuario.');
            return;
        }
        
        // Mostrar estado de carga
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin" style="margin-right: 0.5rem;"></i>Enviando...';
        
        // Ocultar mensajes previos
        hideMessages();
        
        try {
            const response = await fetch('http://localhost:5000/api/recuperar-contraseña', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email: email })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess();
                form.style.display = 'none';
            } else {
                showError(data.error || 'Error al procesar la solicitud. Inténtalo de nuevo.');
            }
        } catch (error) {
            console.error('Error:', error);
            showError('Error de conexión. Verifica tu conexión a internet e inténtalo de nuevo.');
        } finally {
            // Restaurar botón
            submitButton.disabled = false;
            submitButton.innerHTML = '<i class="fas fa-paper-plane" style="margin-right: 0.5rem;"></i>Enviar Enlace de Recuperación';
        }
    });
    
    function showSuccess() {
        successMessage.style.display = 'block';
        errorMessage.style.display = 'none';
    }
    
    function showError(message) {
        errorText.textContent = message;
        errorMessage.style.display = 'block';
        successMessage.style.display = 'none';
    }
    
    function hideMessages() {
        successMessage.style.display = 'none';
        errorMessage.style.display = 'none';
    }
    
    // Validación en tiempo real del email
    const emailInput = document.getElementById('email');
    emailInput.addEventListener('input', function() {
        hideMessages();
    });
});