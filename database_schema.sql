-- =====================================================
-- ESQUEMA DE BASE DE DATOS PARA SURTILICORES
-- Base de datos MySQL para Railway
-- =====================================================

-- Configurar charset y collation
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- =====================================================
-- TABLA: login
-- Usuarios del sistema (administradores y clientes)
-- =====================================================
CREATE TABLE IF NOT EXISTS login (
    id_login INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL COMMENT 'Nombre de usuario único',
    email VARCHAR(100) UNIQUE NOT NULL COMMENT 'Email único del usuario',
    password_hash VARCHAR(255) NOT NULL COMMENT 'Hash de la contraseña (bcrypt)',
    telefono VARCHAR(20) COMMENT 'Número de teléfono',
    direccion TEXT COMMENT 'Dirección del usuario',
    rol ENUM('admin', 'cliente') DEFAULT 'cliente' COMMENT 'Rol del usuario',
    estado ENUM('Activo', 'Inactivo') DEFAULT 'Activo' COMMENT 'Estado de la cuenta',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Fecha de registro',
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tabla de usuarios del sistema';

-- Índices para optimizar consultas
CREATE INDEX idx_login_email ON login(email);
CREATE INDEX idx_login_username ON login(username);
CREATE INDEX idx_login_rol ON login(rol);
CREATE INDEX idx_login_estado ON login(estado);

-- =====================================================
-- TABLA: categorias
-- Categorías de productos
-- =====================================================
CREATE TABLE IF NOT EXISTS categorias (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE COMMENT 'Nombre de la categoría',
    descripcion TEXT COMMENT 'Descripción de la categoría',
    imagen_url VARCHAR(255) COMMENT 'URL de la imagen de la categoría',
    estado ENUM('Activo', 'Inactivo') DEFAULT 'Activo',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Categorías de productos';

-- Insertar categorías por defecto
INSERT IGNORE INTO categorias (nombre, descripcion) VALUES 
('Whiskys', 'Whiskys premium y de alta calidad'),
('Cervezas', 'Cervezas nacionales e importadas'),
('Aguardientes', 'Aguardientes tradicionales y especiales'),
('Vinos', 'Vinos tintos, blancos y rosados'),
('Licores', 'Licores y bebidas espirituosas');

-- =====================================================
-- TABLA: productos
-- Catálogo de productos
-- =====================================================
CREATE TABLE IF NOT EXISTS productos (
    id_producto INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL COMMENT 'Nombre del producto',
    descripcion TEXT COMMENT 'Descripción detallada del producto',
    precio DECIMAL(10,2) NOT NULL COMMENT 'Precio del producto',
    categoria_id INT COMMENT 'ID de la categoría',
    stock INT DEFAULT 0 COMMENT 'Cantidad en inventario',
    imagen_url VARCHAR(255) COMMENT 'URL de la imagen del producto',
    codigo_barras VARCHAR(50) COMMENT 'Código de barras del producto',
    marca VARCHAR(100) COMMENT 'Marca del producto',
    contenido VARCHAR(50) COMMENT 'Contenido (ej: 750ml, 1L)',
    grado_alcoholico DECIMAL(4,2) COMMENT 'Grado alcohólico (%)',
    pais_origen VARCHAR(100) COMMENT 'País de origen',
    estado ENUM('Activo', 'Inactivo', 'Agotado') DEFAULT 'Activo',
    destacado BOOLEAN DEFAULT FALSE COMMENT 'Producto destacado',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (categoria_id) REFERENCES categorias(id_categoria) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Catálogo de productos';

-- Índices para productos
CREATE INDEX idx_productos_categoria ON productos(categoria_id);
CREATE INDEX idx_productos_estado ON productos(estado);
CREATE INDEX idx_productos_precio ON productos(precio);
CREATE INDEX idx_productos_destacado ON productos(destacado);
CREATE INDEX idx_productos_nombre ON productos(nombre);

-- =====================================================
-- TABLA: clientes
-- Información adicional de clientes
-- =====================================================
CREATE TABLE IF NOT EXISTS clientes (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    login_id INT UNIQUE NOT NULL COMMENT 'Referencia al usuario en tabla login',
    nombre VARCHAR(100) NOT NULL COMMENT 'Nombre del cliente',
    apellido VARCHAR(100) COMMENT 'Apellido del cliente',
    fecha_nacimiento DATE COMMENT 'Fecha de nacimiento',
    genero ENUM('M', 'F', 'Otro') COMMENT 'Género del cliente',
    documento_identidad VARCHAR(20) COMMENT 'Número de documento',
    tipo_documento ENUM('CC', 'CE', 'Pasaporte') COMMENT 'Tipo de documento',
    newsletter BOOLEAN DEFAULT FALSE COMMENT 'Suscrito al newsletter',
    fecha_ultima_compra TIMESTAMP NULL COMMENT 'Fecha de la última compra',
    total_compras DECIMAL(12,2) DEFAULT 0.00 COMMENT 'Total histórico de compras',
    numero_compras INT DEFAULT 0 COMMENT 'Número total de compras',
    estado ENUM('Activo', 'Inactivo', 'Suspendido') DEFAULT 'Activo',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (login_id) REFERENCES login(id_login) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Información adicional de clientes';

-- =====================================================
-- TABLA: ventas
-- Registro de ventas
-- =====================================================
CREATE TABLE IF NOT EXISTS ventas (
    id_venta INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT COMMENT 'ID del cliente',
    numero_venta VARCHAR(20) UNIQUE NOT NULL COMMENT 'Número único de venta',
    subtotal DECIMAL(10,2) NOT NULL COMMENT 'Subtotal antes de impuestos',
    impuestos DECIMAL(10,2) DEFAULT 0.00 COMMENT 'Valor de impuestos',
    descuento DECIMAL(10,2) DEFAULT 0.00 COMMENT 'Descuento aplicado',
    total DECIMAL(10,2) NOT NULL COMMENT 'Total de la venta',
    metodo_pago ENUM('Efectivo', 'Tarjeta', 'Transferencia', 'PSE', 'Nequi') COMMENT 'Método de pago',
    estado ENUM('Pendiente', 'Pagada', 'Enviada', 'Entregada', 'Cancelada') DEFAULT 'Pendiente',
    direccion_envio TEXT COMMENT 'Dirección de envío',
    telefono_contacto VARCHAR(20) COMMENT 'Teléfono de contacto',
    observaciones TEXT COMMENT 'Observaciones de la venta',
    comprobante_pago VARCHAR(255) COMMENT 'Ruta del comprobante de pago',
    fecha_venta TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_entrega TIMESTAMP NULL COMMENT 'Fecha estimada/real de entrega',
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (cliente_id) REFERENCES clientes(id_cliente) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Registro de ventas';

-- Índices para ventas
CREATE INDEX idx_ventas_cliente ON ventas(cliente_id);
CREATE INDEX idx_ventas_estado ON ventas(estado);
CREATE INDEX idx_ventas_fecha ON ventas(fecha_venta);
CREATE INDEX idx_ventas_numero ON ventas(numero_venta);

-- =====================================================
-- TABLA: detalle_ventas
-- Detalle de productos en cada venta
-- =====================================================
CREATE TABLE IF NOT EXISTS detalle_ventas (
    id_detalle INT AUTO_INCREMENT PRIMARY KEY,
    venta_id INT NOT NULL COMMENT 'ID de la venta',
    producto_id INT NOT NULL COMMENT 'ID del producto',
    cantidad INT NOT NULL COMMENT 'Cantidad vendida',
    precio_unitario DECIMAL(10,2) NOT NULL COMMENT 'Precio unitario al momento de la venta',
    subtotal DECIMAL(10,2) NOT NULL COMMENT 'Subtotal (cantidad * precio_unitario)',
    descuento_item DECIMAL(10,2) DEFAULT 0.00 COMMENT 'Descuento aplicado al item',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (venta_id) REFERENCES ventas(id_venta) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id_producto) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Detalle de productos en ventas';

-- Índices para detalle_ventas
CREATE INDEX idx_detalle_venta ON detalle_ventas(venta_id);
CREATE INDEX idx_detalle_producto ON detalle_ventas(producto_id);

-- =====================================================
-- TABLA: carrito
-- Carrito de compras temporal
-- =====================================================
CREATE TABLE IF NOT EXISTS carrito (
    id_carrito INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT NOT NULL COMMENT 'ID del cliente',
    producto_id INT NOT NULL COMMENT 'ID del producto',
    cantidad INT NOT NULL DEFAULT 1 COMMENT 'Cantidad en el carrito',
    fecha_agregado TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (cliente_id) REFERENCES clientes(id_cliente) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id_producto) ON DELETE CASCADE,
    UNIQUE KEY unique_cliente_producto (cliente_id, producto_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Carrito de compras temporal';

-- =====================================================
-- TABLA: favoritos
-- Productos favoritos de los clientes
-- =====================================================
CREATE TABLE IF NOT EXISTS favoritos (
    id_favorito INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT NOT NULL COMMENT 'ID del cliente',
    producto_id INT NOT NULL COMMENT 'ID del producto',
    fecha_agregado TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (cliente_id) REFERENCES clientes(id_cliente) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id_producto) ON DELETE CASCADE,
    UNIQUE KEY unique_cliente_producto_fav (cliente_id, producto_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Productos favoritos';

-- =====================================================
-- TABLA: notificaciones
-- Sistema de notificaciones
-- =====================================================
CREATE TABLE IF NOT EXISTS notificaciones (
    id_notificacion INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL COMMENT 'Tipo de notificación',
    titulo VARCHAR(200) NOT NULL COMMENT 'Título de la notificación',
    mensaje TEXT NOT NULL COMMENT 'Mensaje de la notificación',
    destinatario_id INT COMMENT 'ID del destinatario (NULL = para todos)',
    leida BOOLEAN DEFAULT FALSE COMMENT 'Si la notificación fue leída',
    datos_extra JSON COMMENT 'Datos adicionales en formato JSON',
    prioridad ENUM('Baja', 'Media', 'Alta', 'Crítica') DEFAULT 'Media',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_leida TIMESTAMP NULL COMMENT 'Fecha en que fue leída',
    
    FOREIGN KEY (destinatario_id) REFERENCES login(id_login) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Sistema de notificaciones';

-- Índices para notificaciones
CREATE INDEX idx_notificaciones_destinatario ON notificaciones(destinatario_id);
CREATE INDEX idx_notificaciones_leida ON notificaciones(leida);
CREATE INDEX idx_notificaciones_tipo ON notificaciones(tipo);
CREATE INDEX idx_notificaciones_fecha ON notificaciones(fecha_creacion);

-- =====================================================
-- TABLA: configuracion
-- Configuraciones del sistema
-- =====================================================
CREATE TABLE IF NOT EXISTS configuracion (
    id_config INT AUTO_INCREMENT PRIMARY KEY,
    clave VARCHAR(100) UNIQUE NOT NULL COMMENT 'Clave de configuración',
    valor TEXT COMMENT 'Valor de configuración',
    descripcion TEXT COMMENT 'Descripción de la configuración',
    tipo ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    categoria VARCHAR(50) COMMENT 'Categoría de configuración',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Configuraciones del sistema';

-- Configuraciones por defecto
INSERT IGNORE INTO configuracion (clave, valor, descripcion, tipo, categoria) VALUES 
('sitio_nombre', 'SurtiLicores', 'Nombre del sitio web', 'string', 'general'),
('sitio_email', 'info@surtilicores.com', 'Email de contacto', 'string', 'general'),
('sitio_telefono', '+57 300 123 4567', 'Teléfono de contacto', 'string', 'general'),
('envio_gratis_minimo', '100000', 'Monto mínimo para envío gratis', 'number', 'ventas'),
('iva_porcentaje', '19', 'Porcentaje de IVA', 'number', 'ventas'),
('mantenimiento_activo', 'false', 'Modo mantenimiento activado', 'boolean', 'sistema');

-- =====================================================
-- TABLA: logs_sistema
-- Registro de actividades del sistema
-- =====================================================
CREATE TABLE IF NOT EXISTS logs_sistema (
    id_log INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT COMMENT 'ID del usuario que realizó la acción',
    accion VARCHAR(100) NOT NULL COMMENT 'Acción realizada',
    tabla_afectada VARCHAR(50) COMMENT 'Tabla afectada',
    registro_id INT COMMENT 'ID del registro afectado',
    datos_anteriores JSON COMMENT 'Datos antes del cambio',
    datos_nuevos JSON COMMENT 'Datos después del cambio',
    ip_address VARCHAR(45) COMMENT 'Dirección IP',
    user_agent TEXT COMMENT 'User Agent del navegador',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (usuario_id) REFERENCES login(id_login) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Registro de actividades del sistema';

-- Índices para logs
CREATE INDEX idx_logs_usuario ON logs_sistema(usuario_id);
CREATE INDEX idx_logs_accion ON logs_sistema(accion);
CREATE INDEX idx_logs_fecha ON logs_sistema(fecha_creacion);
CREATE INDEX idx_logs_tabla ON logs_sistema(tabla_afectada);

-- =====================================================
-- VISTAS ÚTILES
-- =====================================================

-- Vista de productos con información de categoría
CREATE OR REPLACE VIEW vista_productos AS
SELECT 
    p.id_producto,
    p.nombre,
    p.descripcion,
    p.precio,
    p.stock,
    p.imagen_url,
    p.marca,
    p.contenido,
    p.grado_alcoholico,
    p.estado,
    p.destacado,
    c.nombre AS categoria_nombre,
    c.id_categoria
FROM productos p
LEFT JOIN categorias c ON p.categoria_id = c.id_categoria;

-- Vista de ventas con información del cliente
CREATE OR REPLACE VIEW vista_ventas AS
SELECT 
    v.id_venta,
    v.numero_venta,
    v.total,
    v.estado,
    v.metodo_pago,
    v.fecha_venta,
    cl.nombre AS cliente_nombre,
    cl.apellido AS cliente_apellido,
    l.email AS cliente_email,
    l.telefono AS cliente_telefono
FROM ventas v
LEFT JOIN clientes cl ON v.cliente_id = cl.id_cliente
LEFT JOIN login l ON cl.login_id = l.id_login;

-- =====================================================
-- TRIGGERS PARA AUDITORÍA
-- =====================================================

-- Trigger para actualizar estadísticas de cliente después de una venta
DELIMITER //
CREATE TRIGGER after_venta_completada
AFTER UPDATE ON ventas
FOR EACH ROW
BEGIN
    IF NEW.estado = 'Entregada' AND OLD.estado != 'Entregada' THEN
        UPDATE clientes 
        SET 
            fecha_ultima_compra = NEW.fecha_venta,
            total_compras = total_compras + NEW.total,
            numero_compras = numero_compras + 1
        WHERE id_cliente = NEW.cliente_id;
    END IF;
END//
DELIMITER ;

-- =====================================================
-- PROCEDIMIENTOS ALMACENADOS ÚTILES
-- =====================================================

-- Procedimiento para obtener estadísticas de ventas
DELIMITER //
CREATE PROCEDURE GetEstadisticasVentas(
    IN fecha_inicio DATE,
    IN fecha_fin DATE
)
BEGIN
    SELECT 
        COUNT(*) as total_ventas,
        SUM(total) as total_ingresos,
        AVG(total) as promedio_venta,
        COUNT(DISTINCT cliente_id) as clientes_unicos
    FROM ventas 
    WHERE DATE(fecha_venta) BETWEEN fecha_inicio AND fecha_fin
    AND estado IN ('Pagada', 'Enviada', 'Entregada');
END//
DELIMITER ;

-- =====================================================
-- DATOS DE PRUEBA (OPCIONAL)
-- =====================================================

-- Usuario administrador por defecto
INSERT IGNORE INTO login (username, email, password_hash, rol, estado) VALUES 
('admin', 'admin@surtilicores.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PmvlxO', 'admin', 'Activo');
-- Contraseña: admin123 (cambiar en producción)

-- =====================================================
-- COMENTARIOS FINALES
-- =====================================================
/*
Este esquema incluye:
1. Gestión completa de usuarios y clientes
2. Catálogo de productos con categorías
3. Sistema de ventas y carrito de compras
4. Favoritos y notificaciones
5. Configuraciones del sistema
6. Logs de auditoría
7. Vistas y procedimientos útiles
8. Triggers para automatización

Para usar este esquema:
1. Ejecuta este script en tu base de datos MySQL de Railway
2. Actualiza las credenciales en los scripts de Python
3. Ejecuta el script de migración para transferir datos existentes
4. Configura las variables de entorno en Render
*/