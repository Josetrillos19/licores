// logout.js - Funcionalidad para cerrar sesión

// Función para cerrar sesión (simplificada)
function logout() {
    // Limpiar localStorage
    localStorage.removeItem('user');
    
    // Redirigir a la página de login
    window.location.href = 'login.html';
}

// Función para verificar si el usuario está logueado
function checkUserSession() {
    const user = localStorage.getItem('user');
    if (!user) {
        // Si no hay usuario logueado, redirigir al login
        window.location.href = 'login.html';
        return null;
    }
    return JSON.parse(user);
}

// Función para actualizar la información del usuario en la interfaz
function updateUserInfo() {
    const user = checkUserSession();
    if (user) {
        const userNameElement = document.querySelector('.user-name');
        if (userNameElement) {
            userNameElement.textContent = `Bienvenido, ${user.username}`;
        }
    }
}

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    // Verificar sesión del usuario
    updateUserInfo();
    
    // Nota: La funcionalidad de cerrar sesión se maneja en admin.js
    // Este archivo solo mantiene la funcionalidad del dropdown
    
    // Manejar el dropdown del usuario admin
    const userDropdownBtn = document.getElementById('userDropdownBtn');
    const userDropdown = document.querySelector('.admin-welcome-dropdown');
    
    if (userDropdownBtn && userDropdown) {
        userDropdownBtn.addEventListener('click', function(e) {
            e.preventDefault();
            userDropdown.classList.toggle('active');
        });
        
        // Cerrar dropdown al hacer click fuera
        document.addEventListener('click', function(e) {
            if (!userDropdown.contains(e.target)) {
                userDropdown.classList.remove('active');
            }
        });
    }
});