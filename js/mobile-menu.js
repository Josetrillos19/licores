/**
 * SURTILICORES - MENÚ MÓVIL RESPONSIVE
 * Script para manejar la funcionalidad del menú hamburguesa
 * Compatible con todas las páginas del sitio
 * Optimizado para vista móvil 400x867px
 */

document.addEventListener('DOMContentLoaded', function() {
    // Elementos del menú móvil
    const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    const navLinks = document.querySelectorAll('#mobile-nav a');
    
    // Verificar que los elementos existen
    if (!mobileMenuToggle || !mobileNav) {
        console.log('Elementos del menú móvil no encontrados');
        return;
    }
    
    // Función para alternar el menú
    function toggleMobileMenu() {
        const isActive = mobileNav.classList.contains('active');
        
        if (isActive) {
            closeMobileMenu();
        } else {
            openMobileMenu();
        }
    }
    
    // Función para abrir el menú
    function openMobileMenu() {
        mobileNav.classList.add('active');
        mobileMenuToggle.classList.add('active');
        
        // Cambiar icono a X
        const icon = mobileMenuToggle.querySelector('i');
        if (icon) {
            icon.classList.remove('fa-bars');
            icon.classList.add('fa-times');
        }
        
        // Prevenir scroll del body cuando el menú está abierto
        document.body.style.overflow = 'hidden';
        
        // Agregar evento para cerrar al hacer click fuera
        setTimeout(() => {
            document.addEventListener('click', handleOutsideClick);
        }, 100);
    }
    
    // Función para cerrar el menú
    function closeMobileMenu() {
        mobileNav.classList.remove('active');
        mobileMenuToggle.classList.remove('active');
        
        // Cambiar icono a hamburguesa
        const icon = mobileMenuToggle.querySelector('i');
        if (icon) {
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        }
        
        // Restaurar scroll del body
        document.body.style.overflow = '';
        
        // Remover evento de click fuera
        document.removeEventListener('click', handleOutsideClick);
    }
    
    // Función para manejar clicks fuera del menú
    function handleOutsideClick(event) {
        if (!mobileNav.contains(event.target) && !mobileMenuToggle.contains(event.target)) {
            closeMobileMenu();
        }
    }
    
    // Event listener para el botón del menú
    mobileMenuToggle.addEventListener('click', function(event) {
        event.stopPropagation();
        toggleMobileMenu();
    });
    
    // Cerrar menú al hacer click en un enlace
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            // Solo cerrar si no es un dropdown
            if (!this.parentElement.classList.contains('dropdown')) {
                closeMobileMenu();
            }
        });
    });
    
    // Manejar dropdowns en móvil
    const dropdowns = document.querySelectorAll('.dropdown');
    dropdowns.forEach(dropdown => {
        const dropdownLink = dropdown.querySelector('a');
        const dropdownContent = dropdown.querySelector('.dropdown-content');
        
        if (dropdownLink && dropdownContent) {
            dropdownLink.addEventListener('click', function(event) {
                // En móvil, prevenir navegación y mostrar/ocultar dropdown
                if (window.innerWidth <= 768) {
                    event.preventDefault();
                    
                    // Toggle del dropdown
                    const isOpen = dropdownContent.style.display === 'block';
                    
                    // Cerrar todos los otros dropdowns
                    dropdowns.forEach(otherDropdown => {
                        if (otherDropdown !== dropdown) {
                            const otherContent = otherDropdown.querySelector('.dropdown-content');
                            if (otherContent) {
                                otherContent.style.display = 'none';
                            }
                        }
                    });
                    
                    // Toggle del dropdown actual
                    dropdownContent.style.display = isOpen ? 'none' : 'block';
                }
            });
        }
    });
    
    // Cerrar menú al redimensionar ventana
    window.addEventListener('resize', function() {
        if (window.innerWidth > 768) {
            closeMobileMenu();
            
            // Resetear dropdowns
            dropdowns.forEach(dropdown => {
                const dropdownContent = dropdown.querySelector('.dropdown-content');
                if (dropdownContent) {
                    dropdownContent.style.display = '';
                }
            });
        }
    });
    
    // Manejar tecla Escape para cerrar menú
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && mobileNav.classList.contains('active')) {
            closeMobileMenu();
        }
    });
    
    // Animación suave para el menú
    mobileNav.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
    
    console.log('Menú móvil inicializado correctamente');
});

// Función para inicializar el menú en páginas cargadas dinámicamente
function initMobileMenu() {
    // Re-ejecutar la inicialización si es necesario
    const event = new Event('DOMContentLoaded');
    document.dispatchEvent(event);
}

// Exportar función para uso global
window.initMobileMenu = initMobileMenu;