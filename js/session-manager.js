/* ========================================
   GESTOR DE SESIÓN GLOBAL - SURTILICORES
   Manejo de autenticación y sesión de usuario
   ======================================== */

// Variables globales para la sesión
let currentUser = null;
let isUserLoggedIn = false;

// Inicializar gestor de sesión
function initSessionManager() {
    checkAuthStatus();
    setupGlobalEventListeners();
}

// Verificar estado de autenticación
function checkAuthStatus() {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const userData = localStorage.getItem('user');
    
    if (isLoggedIn && userData) {
        try {
            currentUser = JSON.parse(userData);
            isUserLoggedIn = true;
            updateNavForLoggedUser(currentUser);
            console.log('Usuario autenticado:', currentUser.username);
        } catch (error) {
            console.error('Error al parsear datos del usuario:', error);
            clearSession();
        }
    } else {
        isUserLoggedIn = false;
        updateNavForGuestUser();
    }
}

// Actualizar navegación para usuario logueado
function updateNavForLoggedUser(user) {
    const loginBtn = document.querySelector('.login-btn-nav');
    
    if (loginBtn) {
        // Limpiar cualquier dropdown existente
        const existingDropdown = loginBtn.parentElement.querySelector('.user-dropdown');
        if (existingDropdown) {
            existingDropdown.remove();
        }
        
        // Remover clases de dropdown previas
        const loginLi = loginBtn.parentElement;
        loginLi.classList.remove('dropdown', 'user-dropdown-container');
        
        // Actualizar el botón con el nombre del usuario (sin flecha adicional)
        loginBtn.innerHTML = `<i class="fas fa-user"></i> ${user.username}`;
        loginBtn.href = '#';
        loginBtn.classList.add('user-menu-toggle');
        
        // Crear menú desplegable
        const userDropdown = document.createElement('div');
        userDropdown.className = 'dropdown-content user-dropdown';
        userDropdown.style.display = 'none';
        userDropdown.innerHTML = `
            <a href="perfil-cliente.html"><i class="fas fa-user-circle"></i> Mi Perfil</a>
            <a href="favoritos.html"><i class="fas fa-heart"></i> Favoritos</a>
            <a href="#" onclick="logout()"><i class="fas fa-sign-out-alt"></i> Cerrar Sesión</a>
        `;
        
        // Configurar el contenedor dropdown
        loginLi.classList.add('dropdown', 'user-dropdown-container');
        loginLi.appendChild(userDropdown);
        
        // Configurar eventos del dropdown
        setupDropdownEvents(loginLi, loginBtn, userDropdown);
    }
}

// Configurar eventos del dropdown
function setupDropdownEvents(container, button, dropdown) {
    let dropdownTimeout;
    
    // Eventos para hover (desktop)
    container.addEventListener('mouseenter', function() {
        clearTimeout(dropdownTimeout);
        dropdown.style.display = 'block';
    });
    
    container.addEventListener('mouseleave', function() {
        dropdownTimeout = setTimeout(() => {
            dropdown.style.display = 'none';
        }, 200);
    });
    
    // Evento para click (móvil)
    button.addEventListener('click', function(e) {
        e.preventDefault();
        const isVisible = dropdown.style.display === 'block';
        dropdown.style.display = isVisible ? 'none' : 'block';
    });
    
    // Cerrar dropdown al hacer click fuera
    document.addEventListener('click', function(e) {
        if (!container.contains(e.target)) {
            dropdown.style.display = 'none';
        }
    });
}

// Actualizar navegación para usuario invitado
function updateNavForGuestUser() {
    const loginBtn = document.querySelector('.login-btn-nav');
    
    if (loginBtn) {
        // Limpiar dropdown si existe
        const existingDropdown = loginBtn.parentElement.querySelector('.user-dropdown');
        if (existingDropdown) {
            existingDropdown.remove();
        }
        
        // Restaurar botón de login original
        const loginLi = loginBtn.parentElement;
        loginLi.classList.remove('dropdown', 'user-dropdown-container');
        loginBtn.classList.remove('user-menu-toggle');
        loginBtn.innerHTML = '<i class="fas fa-user"></i> Iniciar sesión';
        loginBtn.href = 'login.html';
    }
}

// Configurar eventos globales
function setupGlobalEventListeners() {
    // Escuchar cambios en localStorage (para sincronizar entre pestañas)
    window.addEventListener('storage', function(e) {
        if (e.key === 'isLoggedIn' || e.key === 'user') {
            checkAuthStatus();
        }
    });
}

// Función para iniciar sesión
function loginUser(userData) {
    currentUser = userData;
    isUserLoggedIn = true;
    
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('user', JSON.stringify(userData));
    
    updateNavForLoggedUser(userData);
    
    console.log('Sesión iniciada para:', userData.username);
}

// Función para cerrar sesión
function logout() {
    clearSession();
    
    // Redirigir a la página principal
    if (window.location.pathname !== '/fontend/index.html' && 
        !window.location.pathname.endsWith('index.html')) {
        window.location.href = 'index.html';
    } else {
        window.location.reload();
    }
}

// Limpiar datos de sesión
function clearSession() {
    currentUser = null;
    isUserLoggedIn = false;
    
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('user');
    
    updateNavForGuestUser();
    
    console.log('Sesión cerrada');
}

// Obtener usuario actual
function getCurrentUser() {
    return currentUser;
}

// Verificar si el usuario está logueado
function isLoggedIn() {
    return isUserLoggedIn;
}

// Actualizar datos del usuario
function updateUserData(newData) {
    if (currentUser) {
        currentUser = { ...currentUser, ...newData };
        localStorage.setItem('user', JSON.stringify(currentUser));
        updateNavForLoggedUser(currentUser);
    }
}

// Agregar estilos CSS para el dropdown
function addDropdownStyles() {
    if (document.getElementById('session-dropdown-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'session-dropdown-styles';
    style.textContent = `
        .user-dropdown-container {
            position: relative;
            z-index: 1000;
        }
        
        .user-dropdown {
            position: absolute;
            right: 0;
            left: auto;
            min-width: 220px;
            top: 100%;
            margin-top: 5px;
            border-radius: 10px;
            border: 1px solid #e0e0e0;
            background: white;
            box-shadow: 0 8px 25px rgba(0,0,0,0.15);
            z-index: 1001;
            opacity: 0;
            visibility: hidden;
            transform: translateY(-10px);
            transition: all 0.3s ease;
        }
        
        .user-dropdown[style*="block"] {
            opacity: 1;
            visibility: visible;
            transform: translateY(0);
        }
        
        .user-dropdown a {
            padding: 14px 18px;
            display: flex;
            align-items: center;
            gap: 12px;
            color: #333;
            text-decoration: none;
            transition: all 0.2s ease;
            border-bottom: 1px solid #f5f5f5;
            font-weight: 500;
        }
        
        .user-dropdown a:last-child {
            border-bottom: none;
            border-radius: 0 0 10px 10px;
        }
        
        .user-dropdown a:first-child {
            border-radius: 10px 10px 0 0;
        }
        
        .user-dropdown a:hover {
            background-color: var(--accent-color, #f0f0f0);
            color: #333;
            transform: translateX(3px);
        }
        
        .user-dropdown a i {
            width: 18px;
            text-align: center;
            font-size: 1.1em;
        }
        
        .user-menu-toggle {
            cursor: pointer;
            position: relative;
        }
    `;
    document.head.appendChild(style);
}

// Inicializar cuando se carga el DOM
document.addEventListener('DOMContentLoaded', function() {
    addDropdownStyles();
    initSessionManager();
});

// Exportar funciones para uso global
window.SessionManager = {
    loginUser,
    logout,
    getCurrentUser,
    isLoggedIn,
    updateUserData,
    checkAuthStatus
};