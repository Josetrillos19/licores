/* ========================================
   PÁGINA DE PERFIL - SURTILICORES
   JavaScript para funcionalidad interactiva
   ======================================== */

// Variables globales
let currentUser = {
    id: 1,
    username: 'admin',
    email: 'admin@surtilicores.com',
    firstName: 'Administrador',
    lastName: 'Sistema',
    phone: '+57 300 123 4567',
    role: 'Administrador',
    lastLogin: new Date().toISOString(),
    twoFactorEnabled: false,
    loginNotifications: true
};

// Variables globales para la cámara
let currentStream = null;

// Inicialización cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOMContentLoaded event fired - Starting profile initialization');
    initializeProfile();
    setupEventListeners();
    loadUserData();
    setupPasswordValidation();
    loadActivityLog();
    console.log('Profile initialization completed');
});

// Inicializar componentes de la página
function initializeProfile() {
    console.log('Inicializando página de perfil...');
    
    // Configurar tooltips si están disponibles
    if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
        var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
}

// Configurar event listeners
function setupEventListeners() {
    // Formulario de información personal
    const personalInfoForm = document.getElementById('personalInfoForm');
    if (personalInfoForm) {
        personalInfoForm.addEventListener('submit', handlePersonalInfoSubmit);
    }

    // Formulario de configuración de cuenta
    const accountSettingsForm = document.getElementById('accountSettingsForm');
    if (accountSettingsForm) {
        accountSettingsForm.addEventListener('submit', handleAccountSettingsSubmit);
    }

    // Formulario de cambio de contraseña
    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', handlePasswordSubmit);
    }

    // Botones de mostrar/ocultar contraseña
    const togglePasswordBtns = document.querySelectorAll('.toggle-password');
    togglePasswordBtns.forEach(btn => {
        btn.addEventListener('click', togglePasswordVisibility);
    });

    // Switches de seguridad
    const twoFactorSwitch = document.getElementById('twoFactorAuth');
    if (twoFactorSwitch) {
        twoFactorSwitch.addEventListener('change', handleTwoFactorToggle);
    }

    const notificationsSwitch = document.getElementById('loginNotifications');
    if (notificationsSwitch) {
        notificationsSwitch.addEventListener('change', handleNotificationsToggle);
    }

    // Botón de cambiar avatar y menú
    const changeAvatarBtn = document.getElementById('changeAvatarBtn');
    if (changeAvatarBtn) {
        changeAvatarBtn.addEventListener('click', toggleAvatarMenu);
    }

    // Opciones del menú de avatar
    const uploadFromFilesBtn = document.getElementById('uploadFromFiles');
    console.log('uploadFromFilesBtn found:', !!uploadFromFilesBtn);
    if (uploadFromFilesBtn) {
        uploadFromFilesBtn.addEventListener('click', handleUploadFromFiles);
        console.log('Event listener added to uploadFromFilesBtn');
    }

    const takePhotoBtn = document.getElementById('takePhoto');
    console.log('takePhotoBtn found:', !!takePhotoBtn);
    if (takePhotoBtn) {
        takePhotoBtn.addEventListener('click', handleTakePhoto);
        console.log('Event listener added to takePhotoBtn');
    }

    const removeAvatarBtn = document.getElementById('removeAvatar');
    console.log('removeAvatarBtn found:', !!removeAvatarBtn);
    if (removeAvatarBtn) {
        removeAvatarBtn.addEventListener('click', handleRemoveAvatar);
        console.log('Event listener added to removeAvatarBtn');
    }

    // Input de archivo oculto
    const fileInput = document.getElementById('fileInput');
    console.log('fileInput found:', !!fileInput);
    if (fileInput) {
        fileInput.addEventListener('change', handleFileSelect);
        console.log('Event listener added to fileInput');
    }

    // Event listeners para el modal de cámara
    const cameraClose = document.getElementById('cameraClose');
    const cancelCamera = document.getElementById('cancelCamera');
    const capturePhotoBtn = document.getElementById('capturePhoto');
    
    if (cameraClose) {
        cameraClose.addEventListener('click', closeCameraModal);
    }
    
    if (cancelCamera) {
        cancelCamera.addEventListener('click', closeCameraModal);
    }
    
    if (capturePhotoBtn) {
        capturePhotoBtn.addEventListener('click', handleCapturePhoto);
    }

    // Cerrar menú al hacer clic fuera
    document.addEventListener('click', function(event) {
        const avatarMenu = document.getElementById('avatarMenu');
        const changeAvatarBtn = document.getElementById('changeAvatarBtn');
        if (avatarMenu && !avatarMenu.contains(event.target) && !changeAvatarBtn.contains(event.target)) {
            avatarMenu.classList.remove('show');
        }
    });

    // Botón de cerrar sesiones activas
    const closeSessionsBtn = document.getElementById('closeActiveSessions');
    if (closeSessionsBtn) {
        closeSessionsBtn.addEventListener('click', handleCloseActiveSessions);
    }
}

// Cargar datos del usuario
function loadUserData() {
    // Información personal
    const usernameEl = document.getElementById('username');
    const emailEl = document.getElementById('email');
    const phoneEl = document.getElementById('phone');
    
    if (usernameEl) usernameEl.value = currentUser.username || '';
    if (emailEl) emailEl.value = currentUser.email || '';
    if (phoneEl) phoneEl.value = currentUser.phone || '';
    
    // Configuración de cuenta - ya no es necesario duplicar el campo username
    
    // Información del header
    const profileNameEl = document.getElementById('profileName');
    const profileRoleEl = document.getElementById('profileRole');
    const lastLoginEl = document.getElementById('lastLogin');
    
    if (profileNameEl) profileNameEl.textContent = currentUser.username;
    if (profileRoleEl) profileRoleEl.textContent = currentUser.role || 'Usuario';
    if (lastLoginEl) lastLoginEl.textContent = formatDate(currentUser.lastLogin);
    
    // Avatar inicial
    const avatarCircle = document.querySelector('.avatar-circle');
    if (avatarCircle && currentUser.username) {
        avatarCircle.textContent = currentUser.username.charAt(0).toUpperCase();
    }
    
    // Configuraciones de seguridad
    const twoFactorEl = document.getElementById('twoFactorAuth');
    const notificationsEl = document.getElementById('loginNotifications');
    
    if (twoFactorEl) twoFactorEl.checked = currentUser.twoFactorEnabled || false;
    if (notificationsEl) notificationsEl.checked = currentUser.loginNotifications !== false;
}

// Configurar validación de contraseña
function setupPasswordValidation() {
    const newPasswordInput = document.getElementById('newPassword');
    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', validatePassword);
    }
    
    const confirmPasswordInput = document.getElementById('confirmPassword');
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', validatePasswordConfirmation);
    }
}

// Validar fortaleza de contraseña
function validatePassword() {
    const passwordInput = document.getElementById('newPassword');
    if (!passwordInput) return;
    
    const password = passwordInput.value;
    const strengthBar = document.querySelector('.strength-fill');
    const strengthText = document.querySelector('.strength-text');
    const requirements = document.querySelectorAll('.password-requirements li');
    
    // Criterios de validación
    const criteria = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /\d/.test(password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
    
    // Actualizar indicadores visuales de requisitos
    requirements.forEach((req, index) => {
        const criteriaKeys = Object.keys(criteria);
        if (index < criteriaKeys.length) {
            const isValid = criteria[criteriaKeys[index]];
            req.classList.toggle('valid', isValid);
            const icon = req.querySelector('i');
            if (icon) {
                icon.className = isValid ? 'fas fa-check' : 'fas fa-times';
            }
        }
    });
    
    // Calcular puntuación de fortaleza
    const score = Object.values(criteria).filter(Boolean).length;
    let strength = 'weak';
    let strengthPercentage = 0;
    
    if (score >= 5) {
        strength = 'strong';
        strengthPercentage = 100;
    } else if (score >= 4) {
        strength = 'good';
        strengthPercentage = 75;
    } else if (score >= 3) {
        strength = 'fair';
        strengthPercentage = 50;
    } else if (score >= 1) {
        strength = 'weak';
        strengthPercentage = 25;
    }
    
    // Actualizar barra de fortaleza
    if (strengthBar) {
        strengthBar.className = `strength-fill ${strength}`;
        strengthBar.style.width = `${strengthPercentage}%`;
    }
    
    // Actualizar texto de fortaleza
    if (strengthText) {
        strengthText.className = `strength-text ${strength}`;
        const strengthLabels = {
            weak: 'Débil',
            fair: 'Regular',
            good: 'Buena',
            strong: 'Fuerte'
        };
        strengthText.textContent = `Fortaleza: ${strengthLabels[strength]}`;
    }
}

// Validar confirmación de contraseña
function validatePasswordConfirmation() {
    const newPasswordInput = document.getElementById('newPassword');
    const confirmInput = document.getElementById('confirmPassword');
    
    if (!newPasswordInput || !confirmInput) return;
    
    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmInput.value;
    
    if (confirmPassword && newPassword !== confirmPassword) {
        confirmInput.setCustomValidity('Las contraseñas no coinciden');
        confirmInput.style.borderColor = '#e74c3c';
    } else {
        confirmInput.setCustomValidity('');
        confirmInput.style.borderColor = '';
    }
}

// Alternar visibilidad de contraseña
function togglePasswordVisibility(event) {
    const button = event.target.closest('.toggle-password');
    const input = button.parentElement.querySelector('input');
    const icon = button.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        icon.className = 'fas fa-eye';
    }
}

// Manejar envío de información personal
function handlePersonalInfoSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const updatedData = {
        username: formData.get('username'),
        email: formData.get('email'),
        phone: formData.get('phone')
    };
    
    // Simular llamada a API
    showLoadingState(event.target);
    
    setTimeout(() => {
        // Actualizar datos locales
        Object.assign(currentUser, updatedData);
        
        // Actualizar UI
        const profileNameEl = document.getElementById('profileName');
        if (profileNameEl) {
            profileNameEl.textContent = updatedData.username;
        }
        
        hideLoadingState(event.target);
        showToast('Información personal actualizada correctamente', 'success');
        
        // Agregar a log de actividad
        addActivityLogEntry('Información personal actualizada', 'info');
    }, 1500);
}

// Manejar envío de configuración de cuenta
function handleAccountSettingsSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const newUsername = formData.get('username');
    
    if (newUsername === currentUser.username) {
        showToast('No se detectaron cambios en la configuración', 'info');
        return;
    }
    
    showLoadingState(event.target);
    
    setTimeout(() => {
        currentUser.username = newUsername;
        hideLoadingState(event.target);
        showToast('Configuración de cuenta actualizada', 'success');
        addActivityLogEntry('Nombre de usuario actualizado', 'info');
    }, 1500);
}

// Manejar cambio de contraseña
function handlePasswordSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const currentPassword = formData.get('currentPassword');
    const newPassword = formData.get('newPassword');
    const confirmPassword = formData.get('confirmPassword');
    
    // Validaciones
    if (!currentPassword) {
        showToast('Debe ingresar su contraseña actual', 'error');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        showToast('Las contraseñas nuevas no coinciden', 'error');
        return;
    }
    
    if (newPassword.length < 8) {
        showToast('La nueva contraseña debe tener al menos 8 caracteres', 'error');
        return;
    }
    
    showLoadingState(event.target);
    
    setTimeout(() => {
        // Limpiar formulario
        event.target.reset();
        
        // Resetear indicadores de fortaleza
        const strengthBar = document.querySelector('.strength-fill');
        const strengthText = document.querySelector('.strength-text');
        if (strengthBar) strengthBar.style.width = '0%';
        if (strengthText) strengthText.textContent = '';
        
        hideLoadingState(event.target);
        showToast('Contraseña actualizada correctamente', 'success');
        addActivityLogEntry('Contraseña actualizada', 'success');
    }, 2000);
}

// Manejar toggle de autenticación de dos factores
function handleTwoFactorToggle(event) {
    const isEnabled = event.target.checked;
    
    if (isEnabled) {
        // Simular configuración de 2FA
        showToast('Configurando autenticación de dos factores...', 'info');
        
        setTimeout(() => {
            currentUser.twoFactorEnabled = true;
            showToast('Autenticación de dos factores activada', 'success');
            addActivityLogEntry('Autenticación de dos factores activada', 'success');
        }, 1500);
    } else {
        currentUser.twoFactorEnabled = false;
        showToast('Autenticación de dos factores desactivada', 'warning');
        addActivityLogEntry('Autenticación de dos factores desactivada', 'warning');
    }
}

// Manejar toggle de notificaciones de login
function handleNotificationsToggle(event) {
    const isEnabled = event.target.checked;
    currentUser.loginNotifications = isEnabled;
    
    const message = isEnabled ? 'Notificaciones de inicio de sesión activadas' : 'Notificaciones de inicio de sesión desactivadas';
    showToast(message, 'info');
    addActivityLogEntry(message, 'info');
}



// Mostrar/ocultar menú de avatar
function toggleAvatarMenu() {
    const avatarMenu = document.getElementById('avatarMenu');
    if (avatarMenu) {
        avatarMenu.classList.toggle('show');
    }
}

// Manejar subida desde archivos
function handleUploadFromFiles() {
    console.log('handleUploadFromFiles called');
    
    const fileInput = document.getElementById('fileInput');
    console.log('fileInput element found:', !!fileInput);
    
    if (fileInput) {
        console.log('Triggering file input click...');
        fileInput.click();
        console.log('File input click triggered');
    } else {
        console.error('fileInput element not found!');
        showToast('Error: No se pudo encontrar el selector de archivos', 'error');
    }
    
    // Cerrar menú
    const avatarMenu = document.getElementById('avatarMenu');
    if (avatarMenu) {
        console.log('Closing avatar menu');
        avatarMenu.classList.remove('show');
    }
}

// Manejar selección de archivo
function handleFileSelect(event) {
    console.log('handleFileSelect called', event);
    const file = event.target.files[0];
    console.log('Selected file:', file);
    
    if (file) {
        console.log('File details:', {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified
        });
        
        // Validar tamaño (máximo 5MB)
        if (file.size > 5 * 1024 * 1024) {
            console.log('File too large:', file.size);
            showToast('El archivo es demasiado grande. Máximo 5MB.', 'error');
            return;
        }
        
        // Validar tipo
        if (!file.type.startsWith('image/')) {
            console.log('Invalid file type:', file.type);
            showToast('Por favor seleccione un archivo de imagen válido.', 'error');
            return;
        }
        
        console.log('File validation passed, reading file...');
        
        // Mostrar preview y actualizar avatar
        const reader = new FileReader();
        reader.onload = function(e) {
            console.log('FileReader onload triggered');
            console.log('Image data URL length:', e.target.result.length);
            console.log('Image data URL preview:', e.target.result.substring(0, 100) + '...');
            
            updateAvatarImage(e.target.result);
            showToast('Imagen de perfil actualizada correctamente', 'success');
            addActivityLogEntry('Imagen de perfil actualizada desde archivos', 'info');
        };
        
        reader.onerror = function(e) {
            console.error('FileReader error:', e);
            showToast('Error al leer el archivo de imagen', 'error');
        };
        
        reader.readAsDataURL(file);
    } else {
        console.log('No file selected');
    }
}

// Verificar disponibilidad de cámara
async function checkCameraAvailability() {
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        return videoDevices.length > 0;
    } catch (error) {
        console.error('Error checking camera availability:', error);
        return false;
    }
}

// Actualizar estado de la cámara
function updateCameraStatus(message) {
    const statusElement = document.getElementById('cameraStatus');
    if (statusElement) {
        statusElement.textContent = message;
        console.log('Camera Status:', message);
    }
}

// Intentar diferentes configuraciones de cámara
async function tryDifferentCameraConfigs() {
    const configs = [
        // Configuración básica
        { video: true, audio: false },
        // Configuración con resolución específica
        { 
            video: { 
                width: { ideal: 640 }, 
                height: { ideal: 480 },
                facingMode: 'user'
            }, 
            audio: false 
        },
        // Configuración con resolución menor
        { 
            video: { 
                width: { ideal: 320 }, 
                height: { ideal: 240 }
            }, 
            audio: false 
        },
        // Configuración mínima
        { 
            video: { 
                width: { min: 160 }, 
                height: { min: 120 }
            }, 
            audio: false 
        },
        // Configuración sin restricciones específicas
        { video: {}, audio: false }
    ];
    
    for (let i = 0; i < configs.length; i++) {
        try {
            updateCameraStatus(`Probando configuración ${i + 1}/${configs.length}...`);
            console.log(`Intentando configuración ${i + 1}:`, configs[i]);
            
            const stream = await navigator.mediaDevices.getUserMedia(configs[i]);
            console.log(`Configuración ${i + 1} exitosa:`, stream);
            return stream;
        } catch (error) {
            console.log(`Configuración ${i + 1} falló:`, error.name, error.message);
            if (i === configs.length - 1) {
                // Si todas las configuraciones fallan, lanzar el último error
                throw error;
            }
        }
    }
}

// Manejar tomar foto
async function handleTakePhoto() {
    // Cerrar menú
    const avatarMenu = document.getElementById('avatarMenu');
    if (avatarMenu) {
        avatarMenu.classList.remove('show');
    }
    
    // Verificar si el dispositivo tiene cámara
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast('Tu dispositivo no soporta acceso a la cámara', 'error');
        return;
    }
    
    // Verificar disponibilidad de cámara
    const cameraAvailable = await checkCameraAvailability();
    if (!cameraAvailable) {
        showToast('No se encontró ninguna cámara disponible en este dispositivo', 'error');
        return;
    }
    
    openCameraModal();
}

// Abrir modal de cámara
function openCameraModal() {
    const cameraModal = document.getElementById('cameraModal');
    if (!cameraModal) {
        console.error('Modal de cámara no encontrado');
        return;
    }
    
    // Mostrar modal
    cameraModal.style.display = 'flex';
    
    // Verificar si estamos en HTTPS o localhost
    const isSecureContext = window.isSecureContext || location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    
    if (!isSecureContext) {
        showToast('La cámara requiere una conexión segura (HTTPS). Intenta acceder desde localhost o una conexión HTTPS.', 'error');
        closeCameraModal();
        return;
    }
    
    // Esperar un poco para que el modal se muestre completamente
    setTimeout(() => {
        console.log('Intentando acceder a la cámara...');
        
        // Intentar diferentes configuraciones de cámara
        tryDifferentCameraConfigs()
        .then(function(stream) {
            console.log('Cámara accedida exitosamente:', stream);
            updateCameraStatus('Cámara conectada, configurando video...');
            
            currentStream = stream;
            const video = document.getElementById('cameraVideo');
            
            if (video) {
                video.srcObject = stream;
                video.style.display = 'block';
                
                // Log información del stream
                const tracks = stream.getVideoTracks();
                if (tracks.length > 0) {
                    const track = tracks[0];
                    console.log('Video track info:', {
                        label: track.label,
                        enabled: track.enabled,
                        readyState: track.readyState,
                        settings: track.getSettings()
                    });
                    updateCameraStatus(`Cámara: ${track.label || 'Desconocida'} - Configurando...`);
                }
                
                // Eventos del video
                video.onloadstart = function() {
                    console.log('Video: loadstart');
                    updateCameraStatus('Cargando video...');
                };
                
                video.onloadeddata = function() {
                    console.log('Video: loadeddata');
                    updateCameraStatus('Datos de video cargados...');
                };
                
                video.onloadedmetadata = function() {
                    console.log('Video metadata cargada:', {
                        videoWidth: video.videoWidth,
                        videoHeight: video.videoHeight,
                        duration: video.duration
                    });
                    updateCameraStatus('Metadata cargada, iniciando reproducción...');
                    
                    video.play().then(() => {
                        console.log('Video reproduciéndose correctamente');
                        updateCameraStatus(`Video activo (${video.videoWidth}x${video.videoHeight})`);
                    }).catch(function(error) {
                        console.error('Error playing video:', error);
                        updateCameraStatus('Error al reproducir video');
                        showToast('Error al reproducir el video de la cámara', 'error');
                    });
                };
                
                video.oncanplay = function() {
                    console.log('Video: canplay');
                };
                
                video.onplaying = function() {
                    console.log('Video: playing');
                    updateCameraStatus(`Cámara activa (${video.videoWidth}x${video.videoHeight})`);
                };
                
                video.onerror = function(e) {
                    console.error('Video error:', e);
                    updateCameraStatus('Error en el video');
                };
                
                // Timeout de seguridad para verificar si el video se está reproduciendo
                setTimeout(() => {
                    if (video.videoWidth === 0 || video.videoHeight === 0) {
                        console.warn('El video no tiene dimensiones válidas después de 3 segundos');
                        updateCameraStatus('Error: Video sin dimensiones válidas');
                        showToast('La cámara no está proporcionando video válido', 'error');
                    } else if (video.paused) {
                        console.warn('El video está pausado');
                        updateCameraStatus('Advertencia: Video pausado');
                    }
                }, 3000);
            }
        })
        .catch(function(error) {
            console.error('Error accessing camera:', error);
            console.error('Error details:', {
                name: error.name,
                message: error.message,
                constraint: error.constraint
            });
            
            let errorMessage = 'No se pudo acceder a la cámara.';
            
            if (error.name === 'NotReadableError') {
                errorMessage = 'La cámara está siendo utilizada por otra aplicación. Cierra otras aplicaciones que puedan estar usando la cámara e intenta nuevamente.';
            } else if (error.name === 'NotAllowedError') {
                errorMessage = 'Acceso a la cámara denegado. Verifica los permisos del navegador y permite el acceso a la cámara.';
            } else if (error.name === 'NotFoundError') {
                errorMessage = 'No se encontró ninguna cámara en este dispositivo.';
            } else if (error.name === 'OverconstrainedError') {
                errorMessage = 'La configuración de la cámara no es compatible con este dispositivo.';
            } else if (error.name === 'SecurityError') {
                errorMessage = 'Error de seguridad. La cámara requiere una conexión segura (HTTPS).';
            }
            
            showToast(errorMessage, 'error');
            closeCameraModal();
        });
    }, 100);
}



// Capturar foto
function handleCapturePhoto() {
    const video = document.getElementById('cameraVideo');
    const canvas = document.getElementById('photoCanvas');
    
    if (!video || !canvas) {
        showToast('Error: Elementos de video o canvas no encontrados', 'error');
        return;
    }
    
    // Verificar que el video tenga dimensiones válidas
    if (video.videoWidth === 0 || video.videoHeight === 0) {
        showToast('Error: El video no tiene dimensiones válidas para capturar', 'error');
        updateCameraStatus('Error: Video sin dimensiones para captura');
        return;
    }
    
    // Verificar que el video se esté reproduciendo
    if (video.paused || video.ended) {
        showToast('Error: El video no se está reproduciendo', 'error');
        updateCameraStatus('Error: Video no está reproduciéndose');
        return;
    }
    
    try {
        const context = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        console.log('Capturando foto con dimensiones:', {
            width: canvas.width,
            height: canvas.height
        });
        
        // Dibujar el frame actual del video en el canvas
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convertir a data URL
        const dataURL = canvas.toDataURL('image/jpeg', 0.8);
        
        // Verificar que se generó una imagen válida
        if (dataURL.length < 100) {
            throw new Error('La imagen capturada es demasiado pequeña');
        }
        
        console.log('Foto capturada exitosamente, tamaño:', dataURL.length);
        updateCameraStatus('Foto capturada exitosamente');
        
        // Actualizar avatar
        updateAvatarImage(dataURL);
        
        // Cerrar modal
        closeCameraModal();
        
        showToast('Foto capturada y perfil actualizado', 'success');
        addActivityLogEntry('Imagen de perfil actualizada con cámara', 'info');
        
    } catch (error) {
        console.error('Error al capturar foto:', error);
        updateCameraStatus('Error al capturar foto');
        showToast('Error al capturar la foto: ' + error.message, 'error');
    }
}

// Cambiar cámara (frontal/trasera)
function switchCamera() {
    if (currentStream) {
        // Detener stream actual
        currentStream.getTracks().forEach(track => track.stop());
        
        // Determinar la cámara actual y cambiar
        const video = document.getElementById('cameraVideo');
        const currentFacingMode = video.srcObject?.getVideoTracks()[0]?.getSettings()?.facingMode || 'user';
        const newFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
        
        // Solicitar nueva cámara
        navigator.mediaDevices.getUserMedia({ 
            video: { 
                facingMode: newFacingMode,
                width: { ideal: 640 },
                height: { ideal: 480 }
            } 
        })
        .then(function(stream) {
            currentStream = stream;
            if (video) {
                video.srcObject = stream;
                
                // Asegurar que el video se reproduzca
                video.onloadedmetadata = function() {
                    video.play().catch(function(error) {
                        console.error('Error playing video:', error);
                    });
                };
            }
        })
        .catch(function(error) {
            console.error('Error switching camera:', error);
            showToast('No se pudo cambiar la cámara', 'error');
        });
    }
}

// Cerrar modal de cámara
function closeCameraModal() {
    console.log('Cerrando modal de cámara...');
    
    // Detener stream de cámara
    if (currentStream) {
        console.log('Deteniendo stream de cámara...');
        currentStream.getTracks().forEach(track => {
            console.log('Deteniendo track:', track.kind, track.label);
            track.stop();
        });
        currentStream = null;
        console.log('Stream detenido');
    }
    
    // Limpiar video
    const video = document.getElementById('cameraVideo');
    if (video) {
        video.srcObject = null;
    }
    
    // Ocultar modal
    const cameraModal = document.getElementById('cameraModal');
    if (cameraModal) {
        cameraModal.style.display = 'none';
    }
}

// Actualizar imagen de avatar
function updateAvatarImage(imageSrc) {
    console.log('updateAvatarImage called with imageSrc length:', imageSrc ? imageSrc.length : 0);
    console.log('updateAvatarImage called with imageSrc preview:', imageSrc ? imageSrc.substring(0, 50) + '...' : 'null');
    
    const avatarImage = document.getElementById('avatarImage');
    const avatarIcon = document.getElementById('avatarIcon');
    const avatarCircle = document.getElementById('avatarPreview');
    
    console.log('avatarImage element found:', !!avatarImage);
    console.log('avatarIcon element found:', !!avatarIcon);
    console.log('avatarCircle element found:', !!avatarCircle);
    
    if (avatarImage && avatarIcon && imageSrc) {
        console.log('Setting avatarImage.src to:', imageSrc ? 'data URL' : 'empty');
        
        // Crear una nueva imagen para verificar que se carga correctamente
        const tempImg = new Image();
        tempImg.onload = function() {
            console.log('Image loaded successfully, updating avatar...');
            avatarImage.src = imageSrc;
            avatarImage.style.display = 'block';
            avatarImage.style.visibility = 'visible';
            avatarImage.style.opacity = '1';
            avatarIcon.style.display = 'none';
            
            // Forzar repaint
            if (avatarCircle) {
                avatarCircle.style.transform = 'scale(1.01)';
                setTimeout(() => {
                    avatarCircle.style.transform = 'scale(1)';
                }, 50);
            }
            
            console.log('Avatar image updated successfully');
            console.log('avatarImage.src after update:', avatarImage.src ? avatarImage.src.substring(0, 50) + '...' : 'empty');
            console.log('avatarImage.style.display:', avatarImage.style.display);
            console.log('avatarIcon.style.display:', avatarIcon.style.display);
        };
        
        tempImg.onerror = function() {
            console.error('Failed to load image data');
            showToast('Error: No se pudo cargar la imagen seleccionada', 'error');
        };
        
        tempImg.src = imageSrc;
    } else {
        console.error('Failed to find avatar elements or invalid image source');
        if (!avatarImage) console.error('avatarImage element not found');
        if (!avatarIcon) console.error('avatarIcon element not found');
        if (!imageSrc) console.error('imageSrc is empty or null');
    }
}

// Manejar eliminar avatar
function handleRemoveAvatar() {
    const avatarImage = document.getElementById('avatarImage');
    const avatarIcon = document.getElementById('avatarIcon');
    
    if (avatarImage && avatarIcon) {
        avatarImage.src = '';
        avatarImage.style.display = 'none';
        avatarIcon.style.display = 'block';
        
        showToast('Imagen de perfil eliminada', 'success');
        addActivityLogEntry('Imagen de perfil eliminada', 'info');
    }
    
    // Cerrar menú
    const avatarMenu = document.getElementById('avatarMenu');
    if (avatarMenu) {
        avatarMenu.classList.remove('show');
    }
}

// Manejar cierre de sesiones activas
function handleCloseActiveSessions() {
    if (confirm('¿Está seguro de que desea cerrar todas las sesiones activas? Esto lo desconectará de todos los dispositivos.')) {
        showToast('Cerrando sesiones activas...', 'info');
        
        setTimeout(() => {
            showToast('Todas las sesiones activas han sido cerradas', 'success');
            addActivityLogEntry('Sesiones activas cerradas', 'warning');
        }, 1500);
    }
}

// Cargar log de actividad
function loadActivityLog() {
    const activityContainer = document.querySelector('.activity-log');
    if (!activityContainer) return;
    
    // Datos de ejemplo
    const activities = [
        {
            action: 'Inicio de sesión exitoso',
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
            type: 'success',
            icon: 'fas fa-sign-in-alt'
        },
        {
            action: 'Información personal actualizada',
            timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            type: 'info',
            icon: 'fas fa-user-edit'
        },
        {
            action: 'Contraseña actualizada',
            timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            type: 'success',
            icon: 'fas fa-key'
        },
        {
            action: 'Intento de inicio de sesión fallido',
            timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            type: 'warning',
            icon: 'fas fa-exclamation-triangle'
        }
    ];
    
    activityContainer.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <div class="activity-icon ${activity.type}">
                <i class="${activity.icon}"></i>
            </div>
            <div class="activity-details">
                <h4>${activity.action}</h4>
                <p>${formatDate(activity.timestamp)}</p>
            </div>
        </div>
    `).join('');
}

// Agregar entrada al log de actividad
function addActivityLogEntry(action, type = 'info') {
    const activityContainer = document.querySelector('.activity-log');
    if (!activityContainer) return;
    
    const iconMap = {
        success: 'fas fa-check-circle',
        info: 'fas fa-info-circle',
        warning: 'fas fa-exclamation-triangle',
        error: 'fas fa-times-circle'
    };
    
    const newActivity = document.createElement('div');
    newActivity.className = 'activity-item';
    newActivity.innerHTML = `
        <div class="activity-icon ${type}">
            <i class="${iconMap[type] || 'fas fa-info-circle'}"></i>
        </div>
        <div class="activity-details">
            <h4>${action}</h4>
            <p>${formatDate(new Date())}</p>
        </div>
    `;
    
    // Insertar al principio
    activityContainer.insertBefore(newActivity, activityContainer.firstChild);
    
    // Limitar a 10 entradas
    const activities = activityContainer.querySelectorAll('.activity-item');
    if (activities.length > 10) {
        activities[activities.length - 1].remove();
    }
}

// Mostrar estado de carga en formulario
function showLoadingState(form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
    }
}

// Ocultar estado de carga en formulario
function hideLoadingState(form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Guardar Cambios';
    }
}

// Mostrar toast de notificación
function showToast(message, type = 'info') {
    // Crear contenedor si no existe
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    
    // Crear toast
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const iconMap = {
        success: 'fas fa-check-circle',
        error: 'fas fa-times-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    
    toast.innerHTML = `
        <i class="${iconMap[type] || 'fas fa-info-circle'}"></i>
        <span>${message}</span>
        <button type="button" class="btn-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    container.appendChild(toast);
    
    // Auto-remover después de 5 segundos
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

// Formatear fecha
function formatDate(date) {
    if (!date) return 'Nunca';
    
    const now = new Date();
    const targetDate = new Date(date);
    const diffTime = Math.abs(now - targetDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
        return 'Hace 1 día';
    } else if (diffDays < 7) {
        return `Hace ${diffDays} días`;
    } else {
        return targetDate.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}

// Función para volver al panel de administración
function goBack() {
    window.location.href = 'admin.html';
}

// Exportar funciones para uso global
window.profileManager = {
    showToast,
    formatDate,
    goBack,
    loadUserData,
    addActivityLogEntry
};