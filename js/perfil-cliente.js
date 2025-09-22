/* ========================================
   PERFIL DE CLIENTE - SURTILICORES
   JavaScript para funcionalidad del perfil de cliente
   ======================================== */

// Variables globales para el cliente
let clienteData = {
    // Información básica
    firstName: 'Carlos',
    lastName: 'Rodríguez',
    username: 'carlos.rodriguez',
    email: 'carlos.rodriguez@email.com',
    phone: '+57 300 123 4567',
    birthDate: '1985-03-15',
    gender: 'masculino',
    idNumber: '12345678',
    
    // Información de contacto
    alternativePhone: '+57 310 987 6543',
    emergencyContact: 'María Rodríguez',
    emergencyPhone: '+57 320 456 7890',
    
    // Preferencias y configuración
    language: 'es',
    currency: 'COP',
    emailNotifications: true,
    smsNotifications: false,
    pushNotifications: true,
    interests: ['whisky', 'cerveza'],
    
    // Preferencias de compra
    favoriteCategories: ['whisky', 'cerveza', 'aguardiente'],
    priceRange: 150000,
    preferredBrands: ['Jack Daniels', 'Corona', 'Aguardiente Antioqueño'],
    
    // Preferencias de entrega
    deliveryTime: 'manana',
    deliveryDays: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'],
    
    // Configuración de notificaciones
    orderUpdates: true,
    promotions: true,
    newsletter: false,
    
    // Configuración de privacidad
    profileVisibility: true,
    dataSharing: false,
    analytics: true
};

// Inicialización cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    console.log('Inicializando perfil de cliente...');
    loadUserDataFromStorage(); // Cargar datos del localStorage primero
    initializeClientProfile();
    setupTabNavigation();
    setupEventListeners();
    loadClientData();
    setupFormValidation();
    setupInteractiveElements();
});

// Inicializar componentes del perfil de cliente
function initializeClientProfile() {
    // Configurar navegación por pestañas
    const navTabs = document.querySelectorAll('.nav-tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    navTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            switchTab(targetTab);
        });
    });
}

// Configurar navegación por pestañas
function setupTabNavigation() {
    const navTabs = document.querySelectorAll('.nav-tab');
    
    navTabs.forEach(tab => {
        tab.addEventListener('click', function(e) {
            e.preventDefault();
            const targetTab = this.getAttribute('data-tab');
            
            // Remover clase active de todas las pestañas
            navTabs.forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            
            // Activar pestaña seleccionada
            this.classList.add('active');
            const targetContent = document.getElementById(targetTab);
            if (targetContent) {
                targetContent.classList.add('active');
            }
        });
    });
}

// Configurar event listeners
function setupEventListeners() {
    // Formulario de información personal
    const personalInfoForm = document.getElementById('personalInfoForm');
    if (personalInfoForm) {
        personalInfoForm.addEventListener('submit', handlePersonalInfoSubmit);
    }
    
    // Formulario de preferencias
    const preferencesForm = document.getElementById('preferencesForm');
    if (preferencesForm) {
        preferencesForm.addEventListener('submit', handlePreferencesSubmit);
    }
    
    // Tags de categorías
    setupCategoryTags();
    
    // Slider de rango de precio
    setupPriceRange();
    
    // Checkboxes de días de entrega
    setupDeliveryDays();
    
    // Toggles de notificaciones
    setupNotificationToggles();
    
    // Toggles de privacidad
    setupPrivacyToggles();
    
    // Botón de restaurar valores por defecto
    const resetButton = document.querySelector('.btn-outline');
    if (resetButton && resetButton.textContent.includes('Restaurar')) {
        resetButton.addEventListener('click', handleResetPreferences);
    }
}

// Cargar datos del cliente
// Cargar datos del usuario desde localStorage
function loadUserDataFromStorage() {
    const userData = localStorage.getItem('user');
    if (userData) {
        const user = JSON.parse(userData);
        // Actualizar clienteData con datos del localStorage
        if (user.username) clienteData.username = user.username;
        if (user.email) clienteData.email = user.email;
        if (user.phone) clienteData.phone = user.phone;
        if (user.firstName) clienteData.firstName = user.firstName;
        if (user.lastName) clienteData.lastName = user.lastName;
        
        console.log('Datos cargados desde localStorage:', user);
    }
}

function loadClientData() {
    // Cargar información básica
    const fields = {
        'firstName': clienteData.firstName,
        'lastName': clienteData.lastName,
        'username': clienteData.username,
        'email': clienteData.email,
        'phone': clienteData.phone,
        'birthDate': clienteData.birthDate,
        'gender': clienteData.gender,
        'idNumber': clienteData.idNumber,
        'alternativePhone': clienteData.alternativePhone,
        'emergencyContact': clienteData.emergencyContact,
        'emergencyPhone': clienteData.emergencyPhone,
        'language': clienteData.language,
        'currency': clienteData.currency
    };
    
    Object.keys(fields).forEach(fieldId => {
        const element = document.getElementById(fieldId);
        if (element) {
            element.value = fields[fieldId];
        }
    });
    
    // Cargar checkboxes de notificaciones
    const notificationFields = {
        'emailNotifications': clienteData.emailNotifications,
        'smsNotifications': clienteData.smsNotifications,
        'pushNotifications': clienteData.pushNotifications
    };
    
    Object.keys(notificationFields).forEach(fieldId => {
        const element = document.getElementById(fieldId);
        if (element) {
            element.checked = notificationFields[fieldId];
        }
    });
    
    // Cargar tags de intereses
    loadInterestTags();
    
    // Cargar preferencias si existen
    loadPreferences();
}

// Cargar tags de intereses
function loadInterestTags() {
    const interestTags = document.querySelectorAll('.interest-tag');
    interestTags.forEach(tag => {
        const interest = tag.getAttribute('data-interest');
        if (clienteData.interests.includes(interest)) {
            tag.classList.add('active');
        }
        
        tag.addEventListener('click', function() {
            this.classList.toggle('active');
            updateInterests();
        });
    });
}

// Actualizar intereses seleccionados
function updateInterests() {
    const activeTags = document.querySelectorAll('.interest-tag.active');
    clienteData.interests = Array.from(activeTags).map(tag => tag.getAttribute('data-interest'));
}

// Configurar tags de categorías
function setupCategoryTags() {
    const categoryTags = document.querySelectorAll('.category-tag');
    categoryTags.forEach(tag => {
        tag.addEventListener('click', function() {
            this.classList.toggle('active');
            updateFavoriteCategories();
        });
    });
}

// Actualizar categorías favoritas
function updateFavoriteCategories() {
    const activeTags = document.querySelectorAll('.category-tag.active');
    clienteData.favoriteCategories = Array.from(activeTags).map(tag => tag.textContent.trim());
}

// Configurar slider de rango de precio
function setupPriceRange() {
    const priceSlider = document.getElementById('priceRange');
    const priceDisplay = document.querySelector('.price-display');
    
    if (priceSlider && priceDisplay) {
        priceSlider.value = clienteData.priceRange;
        updatePriceDisplay(clienteData.priceRange);
        
        priceSlider.addEventListener('input', function() {
            const value = parseInt(this.value);
            clienteData.priceRange = value;
            updatePriceDisplay(value);
        });
    }
}

// Actualizar visualización del precio
function updatePriceDisplay(value) {
    const priceDisplay = document.querySelector('.price-display');
    if (priceDisplay) {
        priceDisplay.textContent = `Hasta $${value.toLocaleString('es-CO')}`;
    }
}

// Configurar días de entrega
function setupDeliveryDays() {
    const dayCheckboxes = document.querySelectorAll('.day-checkbox input[type="checkbox"]');
    dayCheckboxes.forEach(checkbox => {
        const day = checkbox.value;
        if (clienteData.deliveryDays.includes(day)) {
            checkbox.checked = true;
        }
        
        checkbox.addEventListener('change', function() {
            updateDeliveryDays();
        });
    });
}

// Actualizar días de entrega
function updateDeliveryDays() {
    const checkedDays = document.querySelectorAll('.day-checkbox input[type="checkbox"]:checked');
    clienteData.deliveryDays = Array.from(checkedDays).map(checkbox => checkbox.value);
}

// Configurar toggles de notificaciones
function setupNotificationToggles() {
    const toggles = {
        'orderUpdates': clienteData.orderUpdates,
        'promotions': clienteData.promotions,
        'newsletter': clienteData.newsletter
    };
    
    Object.keys(toggles).forEach(toggleId => {
        const toggle = document.getElementById(toggleId);
        if (toggle) {
            toggle.checked = toggles[toggleId];
            toggle.addEventListener('change', function() {
                clienteData[toggleId] = this.checked;
            });
        }
    });
}

// Configurar toggles de privacidad
function setupPrivacyToggles() {
    const toggles = {
        'profileVisibility': clienteData.profileVisibility,
        'dataSharing': clienteData.dataSharing,
        'analytics': clienteData.analytics
    };
    
    Object.keys(toggles).forEach(toggleId => {
        const toggle = document.getElementById(toggleId);
        if (toggle) {
            toggle.checked = toggles[toggleId];
            toggle.addEventListener('change', function() {
                clienteData[toggleId] = this.checked;
            });
        }
    });
}

// Cargar preferencias
function loadPreferences() {
    // Cargar categorías favoritas
    const categoryTags = document.querySelectorAll('.category-tag');
    categoryTags.forEach(tag => {
        const category = tag.textContent.trim().toLowerCase();
        if (clienteData.favoriteCategories.some(cat => cat.toLowerCase().includes(category))) {
            tag.classList.add('active');
        }
    });
    
    // Cargar horario de entrega
    const timeSlots = document.querySelectorAll('input[name="deliveryTime"]');
    timeSlots.forEach(slot => {
        if (slot.value === clienteData.deliveryTime) {
            slot.checked = true;
        }
    });
}

// Configurar validación de formularios
function setupFormValidation() {
    const requiredFields = document.querySelectorAll('input[required], select[required]');
    
    requiredFields.forEach(field => {
        field.addEventListener('blur', function() {
            validateField(this);
        });
        
        field.addEventListener('input', function() {
            if (this.classList.contains('error')) {
                validateField(this);
            }
        });
    });
}

// Validar campo individual
function validateField(field) {
    const value = field.value.trim();
    let isValid = true;
    let errorMessage = '';
    
    // Validación básica de campos requeridos
    if (field.hasAttribute('required') && !value) {
        isValid = false;
        errorMessage = 'Este campo es obligatorio';
    }
    
    // Validación específica por tipo
    if (value && field.type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
            isValid = false;
            errorMessage = 'Ingrese un email válido';
        }
    }
    
    if (value && field.type === 'tel') {
        const phoneRegex = /^\+?[0-9\s-()]{10,}$/;
        if (!phoneRegex.test(value)) {
            isValid = false;
            errorMessage = 'Ingrese un teléfono válido';
        }
    }
    
    // Mostrar/ocultar error
    showFieldError(field, isValid, errorMessage);
    return isValid;
}

// Mostrar error en campo
function showFieldError(field, isValid, errorMessage) {
    const formGroup = field.closest('.form-group');
    let errorElement = formGroup.querySelector('.field-error');
    
    if (!isValid) {
        field.classList.add('error');
        
        if (!errorElement) {
            errorElement = document.createElement('span');
            errorElement.className = 'field-error';
            errorElement.style.color = '#e74c3c';
            errorElement.style.fontSize = '12px';
            errorElement.style.marginTop = '5px';
            errorElement.style.display = 'block';
            formGroup.appendChild(errorElement);
        }
        
        errorElement.textContent = errorMessage;
    } else {
        field.classList.remove('error');
        if (errorElement) {
            errorElement.remove();
        }
    }
}

// Configurar elementos interactivos
function setupInteractiveElements() {
    // Efectos hover para tarjetas
    const cards = document.querySelectorAll('.section-card, .preference-item, .benefit-item');
    cards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
}

// Manejar envío de información personal
function handlePersonalInfoSubmit(event) {
    event.preventDefault();
    
    // Validar todos los campos
    const form = event.target;
    const fields = form.querySelectorAll('input[required], select[required]');
    let isFormValid = true;
    
    fields.forEach(field => {
        if (!validateField(field)) {
            isFormValid = false;
        }
    });
    
    if (!isFormValid) {
        showToast('Por favor, corrija los errores en el formulario', 'error');
        return;
    }
    
    // Recopilar datos del formulario
    const formData = new FormData(form);
    const updatedData = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        username: formData.get('username'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        birthDate: formData.get('birthDate'),
        gender: formData.get('gender'),
        idNumber: formData.get('idNumber'),
        alternativePhone: formData.get('alternativePhone'),
        emergencyContact: formData.get('emergencyContact'),
        emergencyPhone: formData.get('emergencyPhone'),
        language: formData.get('language'),
        currency: formData.get('currency'),
        emailNotifications: formData.get('emailNotifications') === 'on',
        smsNotifications: formData.get('smsNotifications') === 'on',
        pushNotifications: formData.get('pushNotifications') === 'on'
    };
    
    // Simular guardado
    showLoadingState(form);
    
    setTimeout(() => {
        // Actualizar datos locales
        Object.assign(clienteData, updatedData);
        
        // Guardar en localStorage y actualizar sesión global
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        const updatedUser = {
            ...currentUser,
            username: updatedData.username,
            email: updatedData.email,
            phone: updatedData.phone,
            firstName: updatedData.firstName,
            lastName: updatedData.lastName
        };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // Usar el gestor de sesión global
        if (window.SessionManager) {
            window.SessionManager.updateUserData(updatedUser);
        }
        
        // Actualizar UI
        updateProfileHeader();
        
        hideLoadingState(form);
        showToast('Información personal guardada correctamente', 'success');
        
        console.log('Datos guardados:', clienteData);
        console.log('Usuario actualizado en localStorage:', updatedUser);
    }, 1500);
}

// Manejar envío de preferencias
function handlePreferencesSubmit(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    // Recopilar datos de preferencias
    const preferencesData = {
        favoriteCategories: clienteData.favoriteCategories,
        priceRange: clienteData.priceRange,
        preferredBrands: Array.from(formData.getAll('preferredBrands')),
        deliveryTime: formData.get('deliveryTime'),
        deliveryDays: clienteData.deliveryDays,
        orderUpdates: clienteData.orderUpdates,
        promotions: clienteData.promotions,
        newsletter: clienteData.newsletter,
        profileVisibility: clienteData.profileVisibility,
        dataSharing: clienteData.dataSharing,
        analytics: clienteData.analytics
    };
    
    // Simular guardado
    showLoadingState(form);
    
    setTimeout(() => {
        // Actualizar datos locales
        Object.assign(clienteData, preferencesData);
        
        hideLoadingState(form);
        showToast('Preferencias guardadas correctamente', 'success');
        
        console.log('Preferencias guardadas:', preferencesData);
    }, 1500);
}

// Restaurar preferencias por defecto
function handleResetPreferences(event) {
    event.preventDefault();
    
    if (confirm('¿Está seguro de que desea restaurar las preferencias por defecto?')) {
        // Restaurar valores por defecto
        clienteData.favoriteCategories = [];
        clienteData.priceRange = 100000;
        clienteData.preferredBrands = [];
        clienteData.deliveryTime = 'manana';
        clienteData.deliveryDays = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
        clienteData.orderUpdates = true;
        clienteData.promotions = false;
        clienteData.newsletter = false;
        clienteData.profileVisibility = true;
        clienteData.dataSharing = false;
        clienteData.analytics = true;
        
        // Recargar UI
        loadPreferences();
        setupPriceRange();
        setupDeliveryDays();
        setupNotificationToggles();
        setupPrivacyToggles();
        
        // Limpiar tags activos
        document.querySelectorAll('.category-tag.active').forEach(tag => {
            tag.classList.remove('active');
        });
        
        showToast('Preferencias restauradas por defecto', 'info');
    }
}

// Actualizar header del perfil
function updateProfileHeader() {
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const userName = document.getElementById('userName');
    
    if (profileName) {
        profileName.textContent = `${clienteData.firstName} ${clienteData.lastName}`;
    }
    
    if (profileEmail) {
        profileEmail.textContent = clienteData.email;
    }
    
    if (userName) {
        userName.textContent = `${clienteData.firstName} ${clienteData.lastName}`;
    }
    
    // Usar el gestor de sesión global para actualizar el header
    if (window.SessionManager && clienteData.username) {
        window.SessionManager.updateUserData(clienteData);
    }
}

// Función para actualizar el dropdown del header
function updateHeaderDropdown() {
    const loginBtn = document.querySelector('.login-btn-nav');
    if (loginBtn && clienteData.username) {
        loginBtn.innerHTML = `<i class="fas fa-user"></i> ${clienteData.username}`;
    }
}

// ========================================
// INTEGRACIÓN CON BASE DE DATOS
// ========================================

// Función para cargar datos del cliente desde la base de datos
async function loadClientDataFromDatabase(clientId) {
    try {
        // TODO: Implementar llamada a la API del backend
        // const response = await fetch(`/api/clientes/${clientId}`);
        // const clientData = await response.json();
        
        console.log('Función preparada para cargar datos desde BD');
        // return clientData;
    } catch (error) {
        console.error('Error al cargar datos del cliente:', error);
        showToast('Error al cargar datos del perfil', 'error');
    }
}

// Función para guardar datos del cliente en la base de datos
async function saveClientDataToDatabase(clientData) {
    try {
        // TODO: Implementar llamada a la API del backend
        // const response = await fetch('/api/clientes/update', {
        //     method: 'PUT',
        //     headers: {
        //         'Content-Type': 'application/json',
        //         'Authorization': `Bearer ${getAuthToken()}`
        //     },
        //     body: JSON.stringify(clientData)
        // });
        
        console.log('Función preparada para guardar datos en BD');
        // return await response.json();
    } catch (error) {
        console.error('Error al guardar datos del cliente:', error);
        showToast('Error al guardar datos del perfil', 'error');
    }
}

// Función para obtener el token de autenticación
function getAuthToken() {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user.token || null;
}

// Cambiar pestaña
function switchTab(tabName) {
    const navTabs = document.querySelectorAll('.nav-tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // Remover clase active
    navTabs.forEach(tab => tab.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));
    
    // Activar pestaña seleccionada
    const activeTab = document.querySelector(`[data-tab="${tabName}"]`);
    const activeContent = document.getElementById(tabName);
    
    if (activeTab) activeTab.classList.add('active');
    if (activeContent) activeContent.classList.add('active');
}

// Mostrar estado de carga
function showLoadingState(form) {
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
    }
}

// Ocultar estado de carga
function hideLoadingState(form) {
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = '<i class="fas fa-save"></i> Guardar Cambios';
    }
}

// Mostrar notificación toast
function showToast(message, type = 'info') {
    // Crear elemento toast
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 10000;
        font-weight: 500;
        max-width: 300px;
        transform: translateX(100%);
        transition: transform 0.3s ease;
    `;
    
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        ${message}
    `;
    
    document.body.appendChild(toast);
    
    // Animar entrada
    setTimeout(() => {
        toast.style.transform = 'translateX(0)';
    }, 100);
    
    // Remover después de 3 segundos
    setTimeout(() => {
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

// Exportar funciones para uso global
window.clienteProfile = {
    showToast,
    switchTab,
    clienteData,
    updateProfileHeader
};