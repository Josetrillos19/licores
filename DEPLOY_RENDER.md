# Guía para Subir SurtiLicores a Render

Esta guía te ayudará a desplegar tu aplicación Flask de SurtiLicores en Render.

## Prerrequisitos

1. **Cuenta en Render**: Crea una cuenta gratuita en [render.com](https://render.com)
2. **Repositorio Git**: Tu código debe estar en un repositorio de GitHub, GitLab o Bitbucket
3. **Base de datos MySQL**: Necesitarás una base de datos MySQL en la nube (puedes usar PlanetScale, Railway, o el servicio de base de datos de Render)

## Paso 1: Preparar el Repositorio

### 1.1 Subir código a Git
```bash
# Inicializar repositorio git (si no lo has hecho)
git init

# Agregar archivos
git add .

# Hacer commit
git commit -m "Preparar para deployment en Render"

# Conectar con repositorio remoto
git remote add origin https://github.com/tu-usuario/surtilicores.git

# Subir código
git push -u origin main
```

### 1.2 Verificar archivos de configuración
Asegúrate de que estos archivos estén presentes y configurados:

- ✅ `Procfile` - Configurado para usar gunicorn
- ✅ `requirements.txt` - Incluye todas las dependencias
- ✅ `runtime.txt` - Especifica la versión de Python
- ✅ `app.py` - Configurado para usar variables de entorno

## Paso 2: Configurar Base de Datos

### Opción A: Usar PlanetScale (Recomendado)
1. Ve a [planetscale.com](https://planetscale.com) y crea una cuenta
2. Crea una nueva base de datos
3. Obtén la cadena de conexión MySQL
4. Importa tu base de datos existente

### Opción B: Usar Railway
1. Ve a [railway.app](https://railway.app)
2. Crea un proyecto y agrega MySQL
3. Obtén las credenciales de conexión

## Paso 3: Crear Web Service en Render

### 3.1 Conectar Repositorio
1. Ve a tu dashboard de Render
2. Haz clic en "New +" → "Web Service"
3. Conecta tu repositorio de GitHub/GitLab/Bitbucket
4. Selecciona el repositorio de SurtiLicores

### 3.2 Configurar el Servicio
- **Name**: `surtilicores`
- **Environment**: `Python 3`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `gunicorn app:app`
- **Plan**: Selecciona el plan gratuito o de pago según tus necesidades

## Paso 4: Configurar Variables de Entorno

En la sección "Environment" de tu servicio en Render, agrega estas variables:

### Variables de Base de Datos
```
DB_HOST=tu-host-mysql.com
DB_USER=tu-usuario
DB_PASSWORD=tu-contraseña
DB_NAME=surester
```

### Variables de Email (Flask-Mail)
```
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=tu-email@gmail.com
MAIL_PASSWORD=tu-contraseña-de-aplicacion
MAIL_DEFAULT_SENDER=tu-email@gmail.com
```

### Variables de Flask
```
FLASK_ENV=production
FLASK_DEBUG=False
PORT=10000
```

## Paso 5: Configurar Email de Gmail

Para que funcione el envío de correos:

1. **Activar verificación en 2 pasos** en tu cuenta de Gmail
2. **Generar contraseña de aplicación**:
   - Ve a Configuración de Google → Seguridad
   - En "Verificación en 2 pasos" → "Contraseñas de aplicaciones"
   - Genera una nueva contraseña para "Correo"
   - Usa esta contraseña de 16 caracteres en `MAIL_PASSWORD`

## Paso 6: Desplegar

1. Haz clic en "Create Web Service"
2. Render comenzará a construir y desplegar tu aplicación
3. El proceso puede tomar 5-10 minutos
4. Una vez completado, recibirás una URL como: `https://surtilicores.onrender.com`

## Paso 7: Configurar Base de Datos

### 7.1 Crear tablas
Conéctate a tu base de datos MySQL y ejecuta los scripts SQL para crear las tablas necesarias:

```sql
-- Tabla login
CREATE TABLE login (
    id_login INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    telefono VARCHAR(20),
    direccion TEXT,
    rol ENUM('admin', 'cliente') DEFAULT 'cliente',
    estado ENUM('Activo', 'Inactivo') DEFAULT 'Activo',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Agregar otras tablas según tu esquema...
```

### 7.2 Migrar datos
Si tienes datos existentes, expórtalos de tu base de datos local e impórtalos a la nueva base de datos.

## Paso 8: Verificar Funcionamiento

1. **Accede a tu aplicación** usando la URL proporcionada por Render
2. **Prueba el registro** para verificar que el envío de emails funciona
3. **Prueba el login** para verificar la conexión a la base de datos
4. **Revisa los logs** en Render si hay algún error

## Solución de Problemas Comunes

### Error de conexión a base de datos
- Verifica que las variables de entorno estén correctamente configuradas
- Asegúrate de que la base de datos permita conexiones externas
- Revisa que el host, usuario y contraseña sean correctos

### Error de envío de emails
- Verifica que uses una contraseña de aplicación de Gmail (no tu contraseña normal)
- Asegúrate de que la verificación en 2 pasos esté activada
- Revisa que el email y contraseña en las variables de entorno sean correctos

### Error 500 en la aplicación
- Revisa los logs en Render para ver el error específico
- Verifica que todas las dependencias estén en `requirements.txt`
- Asegúrate de que no haya rutas hardcodeadas en el código

### Archivos estáticos no cargan
- Verifica que las rutas de archivos CSS/JS sean correctas
- Asegúrate de que los archivos estén en el repositorio

## Mantenimiento

### Actualizar la aplicación
1. Haz cambios en tu código local
2. Commit y push a tu repositorio
3. Render automáticamente detectará los cambios y redesplegará

### Monitorear la aplicación
- Usa el dashboard de Render para ver logs y métricas
- Configura alertas si es necesario
- Revisa regularmente el uso de recursos

## Costos

- **Plan gratuito**: 750 horas/mes, aplicación se suspende después de 15 minutos de inactividad
- **Plan de pago**: Desde $7/mes, aplicación siempre activa

## Recursos Adicionales

- [Documentación oficial de Render](https://render.com/docs)
- [Guía de Flask en Render](https://render.com/docs/deploy-flask)
- [Configuración de variables de entorno](https://render.com/docs/environment-variables)

---

¡Tu aplicación SurtiLicores debería estar funcionando en Render! 🎉