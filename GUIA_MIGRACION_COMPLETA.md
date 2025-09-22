# 🚀 Guía Completa de Migración SurtiLicores

## Railway + Render Deployment

Esta guía te llevará paso a paso desde tu aplicación local hasta tenerla funcionando en producción.

---

## 📋 Checklist de Archivos Preparados

✅ **Archivos de configuración**:
- `Procfile` - Configurado para Render
- `runtime.txt` - Python 3.11.0
- `requirements.txt` - Incluye gunicorn
- `.env.example` - Variables de entorno
- `.gitignore` - Archivos a ignorar

✅ **Scripts de migración**:
- `migrate_to_railway.py` - Migración automática de datos
- `test_railway_connection.py` - Verificación de conexión
- `database_schema.sql` - Esquema completo de BD

✅ **Configuración de aplicación**:
- `app.py` - Configurado para variables de entorno

---

## 🎯 FASE 1: Configurar Railway (Base de Datos)

### Paso 1.1: Crear Proyecto en Railway

1. Ve a [railway.app](https://railway.app)
2. Regístrate con GitHub
3. Haz clic en "New Project"
4. Selecciona "Provision MySQL"
5. Espera a que se cree el servicio

### Paso 1.2: Obtener Credenciales

1. En tu proyecto Railway, haz clic en el servicio MySQL
2. Ve a la pestaña "Variables"
3. Copia estos valores:
   ```
   MYSQL_HOST=containers-us-west-xxx.railway.app
   MYSQL_USER=root
   MYSQL_PASSWORD=xxxxxxxxxx
   MYSQL_DATABASE=railway
   MYSQL_PORT=3306
   ```

### Paso 1.3: Crear Estructura de Base de Datos

**Opción A: Usando MySQL Workbench/DBeaver**
1. Conecta a Railway usando las credenciales
2. Ejecuta el archivo `database_schema.sql`

**Opción B: Usando línea de comandos**
```bash
mysql -h containers-us-west-xxx.railway.app -u root -p railway < database_schema.sql
```

---

## 🔧 FASE 2: Configurar Scripts de Migración

### Paso 2.1: Actualizar Credenciales

Edita `test_railway_connection.py` (líneas 12-18):
```python
RAILWAY_CONFIG = {
    'host': 'containers-us-west-xxx.railway.app',  # Tu host real
    'user': 'root',
    'password': 'tu-password-real',  # Tu contraseña real
    'database': 'railway',
    'charset': 'utf8mb4',
    'port': 3306
}
```

Edita `migrate_to_railway.py` (líneas 15-21) con los mismos valores.

### Paso 2.2: Probar Conexión

```bash
python test_railway_connection.py
```

Deberías ver:
```
✅ Conexión exitosa
📊 Versión MySQL: 8.x.x
🗄️ Base de datos actual: railway
```

---

## 📊 FASE 3: Migrar Datos

### Paso 3.1: Verificar Datos Locales

Revisa qué datos tienes en `surtilicores.db`:
```bash
sqlite3 surtilicores.db ".tables"
sqlite3 surtilicores.db "SELECT COUNT(*) FROM login;"
```

### Paso 3.2: Ejecutar Migración

```bash
python migrate_to_railway.py
```

El script:
1. ✅ Verifica conexiones
2. 🏗️ Crea tablas en MySQL
3. 📊 Migra datos tabla por tabla
4. 🔍 Verifica que todo esté correcto

### Paso 3.3: Verificar Migración

Conecta a Railway y verifica:
```sql
SELECT COUNT(*) FROM login;
SELECT * FROM login LIMIT 5;
SHOW TABLES;
```

---

## 🚀 FASE 4: Configurar Render (Aplicación)

### Paso 4.1: Subir Código a GitHub

```bash
# Inicializar git (si no lo has hecho)
git init
git add .
git commit -m "Preparar para deployment en Render"

# Conectar con GitHub
git remote add origin https://github.com/tu-usuario/surtilicores.git
git push -u origin main
```

### Paso 4.2: Crear Web Service en Render

1. Ve a [render.com](https://render.com)
2. Regístrate/inicia sesión
3. Haz clic en "New +" → "Web Service"
4. Conecta tu repositorio de GitHub
5. Configura:
   - **Name**: `surtilicores`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app`
   - **Plan**: Free (o el que prefieras)

### Paso 4.3: Configurar Variables de Entorno

En Render, ve a "Environment" y agrega:

```bash
# Base de datos Railway
DB_HOST=containers-us-west-xxx.railway.app
DB_USER=root
DB_PASSWORD=tu-password-railway
DB_NAME=railway
DB_PORT=3306

# Email (Gmail)
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=tu-email@gmail.com
MAIL_PASSWORD=tu-app-password-gmail
MAIL_DEFAULT_SENDER=tu-email@gmail.com

# Flask
FLASK_ENV=production
FLASK_DEBUG=False
PORT=10000
```

### Paso 4.4: Configurar Email de Gmail

1. **Activar verificación en 2 pasos** en tu cuenta Gmail
2. **Generar contraseña de aplicación**:
   - Ve a Configuración de Google → Seguridad
   - "Verificación en 2 pasos" → "Contraseñas de aplicaciones"
   - Genera una nueva para "Correo"
   - Usa esta contraseña de 16 caracteres en `MAIL_PASSWORD`

---

## ✅ FASE 5: Desplegar y Verificar

### Paso 5.1: Iniciar Deployment

1. Haz clic en "Create Web Service" en Render
2. Espera 5-10 minutos mientras se construye
3. Recibirás una URL como: `https://surtilicores.onrender.com`

### Paso 5.2: Verificar Funcionamiento

**Pruebas básicas**:
1. ✅ Acceder a la URL de Render
2. ✅ Navegar por las páginas
3. ✅ Probar registro de usuario
4. ✅ Verificar envío de emails
5. ✅ Probar login/logout
6. ✅ Revisar funcionalidades principales

**Si hay errores**:
1. Revisa los logs en Render
2. Verifica las variables de entorno
3. Confirma que Railway esté funcionando

---

## 🔧 Solución de Problemas Comunes

### Error: "Can't connect to MySQL server"
**Solución**:
- Verifica credenciales de Railway
- Confirma que el servicio MySQL esté activo
- Revisa las variables de entorno en Render

### Error: "SMTPAuthenticationError"
**Solución**:
- Usa contraseña de aplicación de Gmail (no tu contraseña normal)
- Verifica que la verificación en 2 pasos esté activa
- Confirma el email y contraseña en las variables

### Error: "Application failed to start"
**Solución**:
- Revisa los logs en Render
- Verifica que `gunicorn` esté en `requirements.txt`
- Confirma que el `Procfile` sea correcto

### Archivos CSS/JS no cargan
**Solución**:
- Verifica que los archivos estén en el repositorio
- Confirma las rutas en `app.py`
- Revisa que no haya errores en las rutas estáticas

---

## 📊 Monitoreo y Mantenimiento

### Logs y Métricas
- **Render**: Dashboard → Logs
- **Railway**: Dashboard → Metrics

### Actualizaciones
1. Haz cambios en tu código local
2. Commit y push a GitHub
3. Render automáticamente redesplegará

### Backups
- **Railway**: Automático (plan de pago)
- **Manual**: Exportar datos regularmente

---

## 💰 Costos Estimados

### Plan Gratuito
- **Railway**: $5 de crédito mensual
- **Render**: 750 horas/mes (se suspende tras 15 min inactivo)
- **Total**: Gratis para proyectos pequeños

### Plan de Pago (Recomendado para producción)
- **Railway**: ~$5-10/mes (base de datos)
- **Render**: ~$7/mes (aplicación siempre activa)
- **Total**: ~$12-17/mes

---

## 🎉 ¡Felicitaciones!

Si llegaste hasta aquí, tu aplicación SurtiLicores debería estar funcionando en:

🌐 **URL de producción**: `https://surtilicores.onrender.com`
🗄️ **Base de datos**: Railway MySQL
📧 **Emails**: Gmail SMTP

### Próximos Pasos Recomendados

1. **Configurar dominio personalizado** (opcional)
2. **Implementar SSL** (Render lo incluye gratis)
3. **Configurar monitoreo** y alertas
4. **Optimizar rendimiento** según el uso
5. **Implementar backups** regulares

---

## 📞 Soporte

Si tienes problemas:
1. Revisa esta guía paso a paso
2. Consulta los logs de Render y Railway
3. Verifica las configuraciones
4. Prueba los scripts de verificación

¡Tu aplicación está lista para el mundo! 🚀