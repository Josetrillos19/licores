# app.py
from flask import Flask, jsonify, request, send_from_directory, redirect, url_for, send_file
from flask_cors import CORS
from flask_mail import Mail, Message
import pymysql
import sqlite3
import os
import threading
import json
import re
import random
import string
import bcrypt
from datetime import datetime, timedelta
import secrets
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch
from io import BytesIO
from werkzeug.utils import secure_filename


app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})  # Habilita CORS para cualquier origen

# Configuración de la base de datos
db_config = return pymysql.connect(
        host=os.environ.get("DB_HOST", "bgprayow53pygufrqxis-mysql.services.clever-cloud.com"),
        user=os.environ.get("DB_USER", "uos4ctc9xxjyyw9j"),
        password=os.environ.get("DB_PASSWORD", "uos4ctc9xxjyyw9j"),  # 👈 pega tu pass real aquí
        database=os.environ.get("DB_NAME", "bgprayow53pygufrqxis"),
        port=int(os.environ.get("DB_PORT", 21900)),
        cursorclass=DictCursor,
        charset="utf8mb4",
        ssl={"ssl": {}}  # Clever Cloud obliga a usar SSL
    )
# Configuración de Flask-Mail
# IMPORTANTE: Para que funcione el envío de correos, debes:
# 1. Activar la verificación en 2 pasos en tu cuenta de Gmail
# 2. Generar una "Contraseña de aplicación" en tu cuenta de Google
# 3. Usar esa contraseña de aplicación (no tu contraseña normal)
app.config['MAIL_SERVER'] = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
app.config['MAIL_PORT'] = int(os.getenv('MAIL_PORT', 587))
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME', 'infosurtilicoresw@gmail.com')
app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD', 'yanu dhog oxda seib')
app.config['MAIL_DEFAULT_SENDER'] = os.getenv('MAIL_DEFAULT_SENDER', 'infosurtilicoresw@gmail.com')

mail = Mail(app)



# Función auxiliar para conectar a SQLite
def get_sqlite_connection():
    """Obtiene una conexión a la base de datos SQLite"""
    conn = sqlite3.connect('surtilicores.db')
    conn.row_factory = sqlite3.Row  # Para obtener resultados como diccionarios
    return conn

# Función para enviar correo de confirmación
def enviar_correo_confirmacion(email, username):
    """Envía un correo de confirmación al nuevo usuario"""
    try:
        msg = Message(
            subject='¡Bienvenido a SurtiLicores!',
            recipients=[email]
        )
        
        msg.html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: #4ECDC4; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
                .welcome {{ font-size: 24px; margin-bottom: 20px; }}
                .info {{ background: white; padding: 20px; border-radius: 5px; margin: 20px 0; }}
                .footer {{ text-align: center; margin-top: 30px; color: #666; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🍷 SurtiLicores</h1>
                </div>
                <div class="content">
                    <div class="welcome">¡Bienvenido, {username}!</div>
                    <p>Tu cuenta ha sido creada exitosamente en SurtiLicores.</p>
                    
                    <div class="info">
                        <h3>Detalles de tu cuenta:</h3>
                        <p><strong>Usuario:</strong> {username}</p>
                        <p><strong>Email:</strong> {email}</p>
                        <p><strong>Fecha de registro:</strong> {datetime.now().strftime('%d/%m/%Y %H:%M')}</p>
                    </div>
                    
                    <p>Ya puedes acceder a nuestra plataforma y disfrutar de nuestros productos premium.</p>
                    
                    <div class="footer">
                        <p>Gracias por confiar en SurtiLicores</p>
                        <p><em>Este es un correo automático, por favor no responder.</em></p>
                    </div>
                </div>
            </div>
        </body>
        </html>
        """
        
        mail.send(msg)
        print(f"Correo de confirmación enviado a {email}")
        return True
        
    except Exception as e:
        print(f"Error al enviar correo a {email}: {str(e)}")
        return False

# Función para enviar correo en segundo plano
def enviar_correo_async(email, username):
    """Envía correo de confirmación en un hilo separado"""
    def enviar_con_contexto():
        with app.app_context():
            enviar_correo_confirmacion(email, username)
    
    thread = threading.Thread(target=enviar_con_contexto)
    thread.daemon = True
    thread.start()

# Función para enviar código de verificación
def enviar_codigo_verificacion(email, nombre_completo, codigo):
    """Envía un código de verificación al email del usuario"""
    try:
        msg = Message(
            subject='Código de Verificación - SurtiLicores',
            recipients=[email]
        )
        
        msg.html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: #4ECDC4; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
                .codigo-container {{ background: white; padding: 30px; border-radius: 10px; margin: 20px 0; text-align: center; border: 2px dashed #4ECDC4; }}
                .codigo {{ font-size: 36px; font-weight: bold; color: #4ECDC4; letter-spacing: 8px; margin: 20px 0; }}
                .instrucciones {{ background: #e8f4f3; padding: 20px; border-radius: 5px; margin: 20px 0; }}
                .footer {{ text-align: center; margin-top: 30px; color: #666; }}
                .warning {{ color: #e74c3c; font-weight: bold; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🍷 SurtiLicores</h1>
                    <h2>Verificación de Cuenta</h2>
                </div>
                <div class="content">
                    <p>Hola <strong>{nombre_completo}</strong>,</p>
                    <p>Para completar tu registro en SurtiLicores, necesitamos verificar tu dirección de email.</p>
                    
                    <div class="codigo-container">
                        <p>Tu código de verificación es:</p>
                        <div class="codigo">{codigo}</div>
                        <p><small>Ingresa este código en la página de verificación</small></p>
                    </div>
                    
                    <div class="instrucciones">
                        <h3>📋 Instrucciones:</h3>
                        <ol>
                            <li>Regresa a la página de registro</li>
                            <li>Ingresa el código de 6 dígitos mostrado arriba</li>
                            <li>Haz clic en "Verificar Código"</li>
                            <li>¡Tu cuenta será activada inmediatamente!</li>
                        </ol>
                    </div>
                    
                    <p class="warning">⚠️ Este código expira en 15 minutos por seguridad.</p>
                    
                    <div class="footer">
                        <p>Si no solicitaste este código, puedes ignorar este email.</p>
                        <p><em>Este es un correo automático, por favor no responder.</em></p>
                    </div>
                </div>
            </div>
        </body>
        </html>
        """
        
        mail.send(msg)
        print(f"Código de verificación enviado a {email}")
        return True
        
    except Exception as e:
        print(f"Error al enviar código de verificación a {email}: {str(e)}")
        return False

# Función para enviar código de verificación en segundo plano
def enviar_codigo_verificacion_async(email, nombre_completo, codigo):
    """Envía código de verificación en un hilo separado"""
    def enviar_con_contexto():
        with app.app_context():
            enviar_codigo_verificacion(email, nombre_completo, codigo)
    
    thread = threading.Thread(target=enviar_con_contexto)
    thread.daemon = True
    thread.start()



# Rutas para servir archivos estáticos
@app.route('/')
def index():
    return redirect('/fontend/index.html')

@app.route('/fontend/<path:filename>')
def serve_frontend(filename):
    return send_from_directory('fontend', filename)

@app.route('/css/<path:filename>')
def serve_css(filename):
    return send_from_directory('css', filename)

@app.route('/js/<path:filename>')
def serve_js(filename):
    return send_from_directory('js', filename)



# Ruta para autenticación de usuarios
@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    if not email or not password:
        return jsonify({'success': False, 'message': 'Email y contraseña son requeridos'}), 400
    
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Buscar usuario por email o username
        query = """
            SELECT id_login, username, email, password_hash, rol, estado 
            FROM login 
            WHERE (email = %s OR username = %s) AND estado = 'Activo'
        """
        cursor.execute(query, (email, email))
        user = cursor.fetchone()
        
        if user and bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
            return jsonify({
                'success': True, 
                'message': 'Login exitoso',
                'user': {
                    'id': user['id_login'],
                    'username': user['username'],
                    'email': user['email'],
                    'rol': user['rol']
                }
            })
        else:
            return jsonify({'success': False, 'message': 'Credenciales incorrectas'}), 401
            
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'success': False, 'message': 'Error del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para registro de nuevos clientes (con verificación)
@app.route('/api/registro', methods=['POST'])
def registro():
    data = request.get_json()
    
    # Validar datos requeridos
    required_fields = ['nombre', 'apellido', 'email', 'telefono', 'direccion', 'password']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'El campo {field} es requerido'}), 400
    
    nombre = data.get('nombre').strip()
    apellido = data.get('apellido').strip()
    email = data.get('email').strip().lower()
    telefono = data.get('telefono').strip()
    direccion = data.get('direccion').strip()
    password = data.get('password')
    newsletter = data.get('newsletter', False)
    metodo_verificacion = data.get('metodo_verificacion', 'email')
    
    # Hashear la contraseña
    password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    # Validaciones adicionales
    
    # Validar email
    email_regex = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
    if not re.match(email_regex, email):
        return jsonify({'error': 'Formato de email inválido'}), 400
    
    # Validar contraseña
    if len(password) < 8:
        return jsonify({'error': 'La contraseña debe tener al menos 8 caracteres'}), 400
    
    if not re.search(r'[A-Z]', password):
        return jsonify({'error': 'La contraseña debe contener al menos una letra mayúscula'}), 400
    
    if not re.search(r'[a-z]', password):
        return jsonify({'error': 'La contraseña debe contener al menos una letra minúscula'}), 400
    
    if not re.search(r'\d', password):
        return jsonify({'error': 'La contraseña debe contener al menos un número'}), 400
    
    # Validar teléfono
    phone_regex = r'^[+]?[0-9\s\-()]{10,}$'
    if not re.match(phone_regex, telefono):
        return jsonify({'error': 'Formato de teléfono inválido'}), 400
    
    # Generar código de verificación de 6 dígitos
    codigo_verificacion = ''.join(random.choices(string.digits, k=6))
    
    conn = None
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Eliminar registros pendientes expirados (más de 15 minutos)
        cursor.execute("""
            DELETE FROM registros_pendientes 
            WHERE fecha_expiracion < datetime('now')
        """)
        
        # Eliminar registro pendiente anterior si existe para este email
        cursor.execute("""
            DELETE FROM registros_pendientes 
            WHERE email = ?
        """, (email,))
        
        # Calcular fecha de expiración (15 minutos desde ahora)
        from datetime import datetime, timedelta
        fecha_expiracion = datetime.now() + timedelta(minutes=15)
        
        # Insertar registro pendiente
        cursor.execute("""
            INSERT INTO registros_pendientes 
            (nombre, apellido, email, telefono, direccion, password_hash, newsletter, codigo_verificacion, metodo_verificacion, fecha_expiracion) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (nombre, apellido, email, telefono, direccion, password_hash, newsletter, codigo_verificacion, metodo_verificacion, fecha_expiracion))
        
        conn.commit()
        
        # Enviar código de verificación por email únicamente
        enviar_codigo_verificacion_async(email, f"{nombre} {apellido}", codigo_verificacion)
        mensaje = 'Código de verificación enviado a tu email'
        
        return jsonify({
            'success': True,
            'message': mensaje,
            'email': email,
            'metodo': 'email',
            'expires_in': 15  # minutos
        }), 200
        
    except (pymysql.MySQLError, sqlite3.Error) as err:
        print(f"Error de base de datos: {err}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Error al crear la cuenta. Por favor intenta nuevamente.'}), 500
    except Exception as e:
        print(f"Error general: {e}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para verificar código de confirmación
@app.route('/api/verificar-codigo', methods=['POST'])
def verificar_codigo():
    data = request.get_json()
    
    # Validar datos requeridos
    if not data.get('email') or not data.get('codigo'):
        print("Error: Email y código son requeridos")
        return jsonify({'error': 'Email y código son requeridos'}), 400
    
    email = data.get('email').strip().lower()
    codigo = data.get('codigo').strip()
    print(f"Verificando código para email: {email}, código: {codigo}")
    
    conn = None
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Buscar registro pendiente
        cursor.execute("""
            SELECT * FROM registros_pendientes 
            WHERE email = ? AND codigo_verificacion = ? AND fecha_expiracion > datetime('now', 'localtime')
        """, (email, codigo))
        
        registro_pendiente = cursor.fetchone()
        print(f"Registro encontrado: {registro_pendiente}")
        
        if not registro_pendiente:
            print("Error: Código inválido o expirado")
            return jsonify({'error': 'Código inválido o expirado'}), 400
        
        # Extraer datos del registro pendiente
        nombre = registro_pendiente[1]
        apellido = registro_pendiente[2] or ''
        telefono = registro_pendiente[4]
        direccion = registro_pendiente[5]
        password_hash = registro_pendiente[6]
        newsletter = registro_pendiente[7]
        
        # Cerrar conexión SQLite
        cursor.close()
        conn.close()
        
        # Conectar a MySQL para guardar el cliente
        mysql_conn = None
        try:
            mysql_conn = pymysql.connect(**db_config)
            mysql_cursor = mysql_conn.cursor()
            
            # Verificar si el email ya existe en la tabla login
            mysql_cursor.execute("SELECT id_login FROM login WHERE email = %s", (email,))
            if mysql_cursor.fetchone():
                # Si ya existe, solo eliminar el registro pendiente
                conn = get_sqlite_connection()
                cursor = conn.cursor()
                cursor.execute("DELETE FROM registros_pendientes WHERE email = ?", (email,))
                conn.commit()
                cursor.close()
                conn.close()
                return jsonify({'error': 'El correo electrónico ya está registrado'}), 400

            # Insertar nuevo cliente en la tabla login
            mysql_cursor.execute("""
                INSERT INTO login (username, email, password_hash, telefono, direccion, rol, estado, fecha_creacion) 
                VALUES (%s, %s, %s, %s, %s, %s, %s, NOW())
            """, (f"{nombre}_{apellido}".strip().replace(' ', '_'), email, password_hash, telefono, direccion, 'cliente', 'Activo'))
            
            cliente_id = mysql_cursor.lastrowid
            mysql_conn.commit()
            
            # Eliminar registro pendiente de SQLite
            conn = get_sqlite_connection()
            cursor = conn.cursor()
            cursor.execute("DELETE FROM registros_pendientes WHERE email = ?", (email,))
            conn.commit()
            cursor.close()
            conn.close()
            
            print(f"Cliente guardado exitosamente en tabla login: {email}")
            
            return jsonify({
                'success': True,
                'message': 'Código verificado exitosamente. Cuenta creada y activada.',
                'user': {
                    'id': cliente_id,
                    'email': email,
                    'username': f"{nombre}_{apellido}".strip().replace(' ', '_'),
                    'telefono': telefono,
                    'direccion': direccion
                }
            }), 200
            
        except pymysql.MySQLError as mysql_err:
            print(f"Error de MySQL: {mysql_err}")
            if mysql_conn:
                mysql_conn.rollback()
            return jsonify({'error': 'Error al crear la cuenta en el sistema'}), 500
        finally:
            if mysql_conn:
                try:
                    mysql_cursor.close()
                    mysql_conn.close()
                except Exception:
                    pass
        
    except (pymysql.MySQLError, sqlite3.Error) as err:
        print(f"Error de base de datos en verificar_codigo: {err}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Error al verificar el código. Por favor intenta nuevamente.'}), 500
    except Exception as e:
        print(f"Error general en verificar_codigo: {e}")
        import traceback
        print(f"Traceback: {traceback.format_exc()}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para obtener productos (con o sin filtro por categoría)
@app.route('/api/productos', methods=['GET'])
def obtener_productos():
    categoria = request.args.get('categoria')
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        if categoria:
            query = """
                SELECT p.id_producto AS id, p.nombre, p.descripcion, p.precio, p.imagen, p.stock, c.nombre AS categoria
                FROM producto p
                JOIN categoria c ON p.id_categoria = c.id_categoria
                WHERE LOWER(c.nombre) = LOWER(%s)
            """
            cursor.execute(query, (categoria,))
        else:
            query = """
                SELECT p.id_producto AS id, p.nombre, p.descripcion, p.precio, p.imagen, p.stock, c.nombre AS categoria
                FROM producto p
                JOIN categoria c ON p.id_categoria = c.id_categoria
            """
            cursor.execute(query)
        productos = cursor.fetchall()
        return jsonify(productos)
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al conectar a la base de datos'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para obtener categorías
@app.route('/api/categorias', methods=['GET'])
def obtener_categorias():
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        query = "SELECT DISTINCT nombre FROM categoria ORDER BY nombre"
        cursor.execute(query)
        categorias = cursor.fetchall()
        # Convertir a lista simple
        lista_categorias = [cat['nombre'] for cat in categorias]
        return jsonify(lista_categorias)
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al conectar a la base de datos'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para obtener clientes
@app.route('/api/clientes', methods=['GET'])
def obtener_clientes():
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Query que obtiene solo datos de la tabla login
        query = """
            SELECT 
                id_login as id,
                username as nombre,
                username,
                email,
                telefono,
                direccion,
                rol,
                estado,
                DATE(fecha_creacion) as fecha_registro,
                fecha_creacion as fecha_login_creacion
            FROM login
            ORDER BY id_login ASC
        """
        
        cursor.execute(query)
        clientes = cursor.fetchall()
        
        # Limpiar valores None y formatear fechas
        for cliente in clientes:
            for key, value in cliente.items():
                if value is None:
                    cliente[key] = 'N/A'
                elif key in ['fecha_registro', 'fecha_login_creacion'] and value != 'N/A':
                    if hasattr(value, 'strftime'):
                        cliente[key] = value.strftime('%Y-%m-%d %H:%M:%S') if 'creacion' in key else value.strftime('%Y-%m-%d')
            
        return jsonify(clientes)
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al conectar a la base de datos'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para crear nuevo cliente
@app.route('/api/clientes', methods=['POST'])
def crear_cliente():
    data = request.get_json()
    
    # Validar datos requeridos
    required_fields = ['username', 'email', 'password', 'rol', 'estado']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'El campo {field} es requerido'}), 400
    
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    rol = data.get('rol')
    estado = data.get('estado')
    
    # Hashear la contraseña
    password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si el email ya existe
        cursor.execute("SELECT id_login FROM login WHERE email = %s", (email,))
        if cursor.fetchone():
            return jsonify({'error': 'El correo electrónico ya está registrado'}), 400
        
        # Verificar si el username ya existe
        cursor.execute("SELECT id_login FROM login WHERE username = %s", (username,))
        if cursor.fetchone():
            return jsonify({'error': 'El nombre de usuario ya está en uso'}), 400
        
        # Verificar si existe la columna fecha_creacion
        cursor.execute("DESCRIBE login")
        columns = cursor.fetchall()
        column_names = [col['Field'] for col in columns]
        
        # Insertar nuevo cliente
        if 'fecha_creacion' in column_names:
            query = """
                INSERT INTO login (username, email, password_hash, rol, estado, fecha_creacion) 
                VALUES (%s, %s, %s, %s, %s, NOW())
            """
        else:
            query = """
                INSERT INTO login (username, email, password_hash, rol, estado) 
                VALUES (%s, %s, %s, %s, %s)
            """
        
        cursor.execute(query, (username, email, password_hash, rol, estado))
        cliente_id = cursor.lastrowid
        conn.commit()
        
        # Enviar correo de confirmación en segundo plano
        enviar_correo_async(email, username)
        
        # Crear notificación automática para nuevo cliente
        try:
            cursor.execute("""
                INSERT INTO notificaciones (tipo, titulo, mensaje, datos_extra, fecha_creacion, leida)
                VALUES (%s, %s, %s, %s, NOW(), %s)
            """, (
                'nuevo_cliente',
                'Nuevo Cliente Registrado',
                f'Se ha registrado un nuevo cliente: {username} ({email})',
                json.dumps({'cliente_id': cliente_id, 'username': username, 'email': email}),
                False
            ))
            conn.commit()
        except Exception as e:
            print(f"Error al crear notificación: {e}")
        
        return jsonify({
            'success': True,
            'message': 'Cliente creado exitosamente',
            'cliente_id': cliente_id
        }), 201
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Error al crear el cliente'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para actualizar cliente
@app.route('/api/clientes/<int:cliente_id>', methods=['PUT'])
def actualizar_cliente(cliente_id):
    conn = None
    try:
        data = request.get_json()
        
        # Validar datos requeridos
        if not data or not all(key in data for key in ['username', 'email', 'rol', 'estado']):
            return jsonify({'error': 'Datos incompletos. Se requieren username, email, rol y estado'}), 400
        
        # Validar email
        if '@' not in data['email']:
            return jsonify({'error': 'Email inválido'}), 400
        
        # Validar rol
        roles_validos = ['admin', 'empleado', 'cliente']
        if data['rol'] not in roles_validos:
            return jsonify({'error': 'Rol inválido. Debe ser: admin, empleado o cliente'}), 400
        
        # Validar estado
        estados_validos = ['activo', 'inactivo', 'suspendido']
        if data['estado'] not in estados_validos:
            return jsonify({'error': 'Estado inválido. Debe ser: activo, inactivo o suspendido'}), 400
        
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si el cliente existe
        cursor.execute("SELECT id_login FROM login WHERE id_login = %s", (cliente_id,))
        if not cursor.fetchone():
            return jsonify({'error': 'Cliente no encontrado'}), 404
        
        # Verificar si el username ya existe en otro cliente
        cursor.execute("SELECT id_login FROM login WHERE username = %s AND id_login != %s", 
                      (data['username'], cliente_id))
        if cursor.fetchone():
            return jsonify({'error': 'El nombre de usuario ya está en uso'}), 409
        
        # Verificar si el email ya existe en otro cliente
        cursor.execute("SELECT id_login FROM login WHERE email = %s AND id_login != %s", 
                      (data['email'], cliente_id))
        if cursor.fetchone():
            return jsonify({'error': 'El email ya está en uso'}), 409
        
        # Actualizar cliente
        query = """
            UPDATE login 
            SET username = %s, email = %s, rol = %s, estado = %s
            WHERE id_login = %s
        """
        cursor.execute(query, (data['username'], data['email'], data['rol'], data['estado'], cliente_id))
        conn.commit()
        
        return jsonify({
            'message': 'Cliente actualizado exitosamente',
            'cliente': {
                'id': cliente_id,
                'username': data['username'],
                'email': data['email'],
                'rol': data['rol'],
                'estado': data['estado']
            }
        })
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al actualizar el cliente'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para eliminar cliente
@app.route('/api/clientes/<int:cliente_id>', methods=['DELETE'])
def eliminar_cliente(cliente_id):
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si el cliente existe
        cursor.execute("SELECT username FROM login WHERE id_login = %s", (cliente_id,))
        cliente = cursor.fetchone()
        if not cliente:
            return jsonify({'error': 'Cliente no encontrado'}), 404
        
        # Eliminar cliente
        cursor.execute("DELETE FROM login WHERE id_login = %s", (cliente_id,))
        conn.commit()
        
        if cursor.rowcount == 0:
            return jsonify({'error': 'No se pudo eliminar el cliente'}), 500
        
        return jsonify({
            'message': f'Cliente "{cliente["username"]}" eliminado exitosamente',
            'cliente_id': cliente_id
        })
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al eliminar el cliente'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para crear producto
@app.route('/api/productos', methods=['POST'])
def crear_producto():
    data = request.get_json()
    
    # Validar datos requeridos
    required_fields = ['nombre', 'descripcion', 'precio', 'id_categoria', 'stock']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'El campo {field} es requerido'}), 400
    
    nombre = data.get('nombre')
    descripcion = data.get('descripcion')
    precio = data.get('precio')
    id_categoria = data.get('id_categoria')
    stock = data.get('stock')
    imagen = data.get('imagen', '')
    
    # Validar tipos de datos
    try:
        precio = float(precio)
        stock = int(stock)
        id_categoria = int(id_categoria)
    except ValueError:
        return jsonify({'error': 'Formato de datos inválido'}), 400
    
    # Validar rangos
    if precio <= 0:
        return jsonify({'error': 'El precio debe ser mayor a 0'}), 400
    if stock < 0:
        return jsonify({'error': 'El stock no puede ser negativo'}), 400
    
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si la categoría existe
        cursor.execute("SELECT id_categoria FROM categoria WHERE id_categoria = %s", (id_categoria,))
        if not cursor.fetchone():
            return jsonify({'error': 'La categoría especificada no existe'}), 400
        
        # Verificar si el producto ya existe
        cursor.execute("SELECT id_producto FROM producto WHERE nombre = %s", (nombre,))
        if cursor.fetchone():
            return jsonify({'error': 'Ya existe un producto con ese nombre'}), 400
        
        # Insertar nuevo producto
        query = """
            INSERT INTO producto (nombre, descripcion, precio, imagen, stock, id_categoria) 
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        
        cursor.execute(query, (nombre, descripcion, precio, imagen, stock, id_categoria))
        producto_id = cursor.lastrowid
        
        # Crear notificación automática para nuevo producto
        try:
            cursor.execute("""
                INSERT INTO notificaciones (tipo, titulo, mensaje, datos_extra, fecha_creacion, leida)
                VALUES (%s, %s, %s, %s, NOW(), %s)
            """, (
                'nuevo_producto',
                'Nuevo Producto Agregado',
                f'Se ha agregado un nuevo producto: {nombre} (Stock: {stock})',
                json.dumps({'producto_id': producto_id, 'nombre': nombre, 'stock': stock, 'precio': precio}),
                False
            ))
        except Exception as e:
            print(f"Error al crear notificación de producto: {e}")
        
        conn.commit()
        
        return jsonify({
            'success': True,
            'message': 'Producto creado exitosamente',
            'producto_id': producto_id
        }), 201
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Error al crear el producto'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para actualizar producto
@app.route('/api/productos/<int:producto_id>', methods=['PUT'])
def actualizar_producto(producto_id):
    conn = None
    try:
        data = request.get_json()
        
        # Validar datos requeridos
        if not data or not all(key in data for key in ['nombre', 'descripcion', 'precio', 'id_categoria', 'stock']):
            return jsonify({'error': 'Datos incompletos. Se requieren nombre, descripcion, precio, id_categoria y stock'}), 400
        
        # Validar tipos de datos
        try:
            precio = float(data['precio'])
            stock = int(data['stock'])
            id_categoria = int(data['id_categoria'])
        except ValueError:
            return jsonify({'error': 'Formato de datos inválido'}), 400
        
        # Validar rangos
        if precio <= 0:
            return jsonify({'error': 'El precio debe ser mayor a 0'}), 400
        if stock < 0:
            return jsonify({'error': 'El stock no puede ser negativo'}), 400
        
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si el producto existe
        cursor.execute("SELECT id_producto FROM producto WHERE id_producto = %s", (producto_id,))
        if not cursor.fetchone():
            return jsonify({'error': 'Producto no encontrado'}), 404
        
        # Verificar si la categoría existe
        cursor.execute("SELECT id_categoria FROM categoria WHERE id_categoria = %s", (id_categoria,))
        if not cursor.fetchone():
            return jsonify({'error': 'La categoría especificada no existe'}), 400
        
        # Verificar si el nombre ya existe en otro producto
        cursor.execute("SELECT id_producto FROM producto WHERE nombre = %s AND id_producto != %s", 
                      (data['nombre'], producto_id))
        if cursor.fetchone():
            return jsonify({'error': 'Ya existe otro producto con ese nombre'}), 409
        
        # Actualizar producto
        imagen = data.get('imagen', '')
        query = """
            UPDATE producto 
            SET nombre = %s, descripcion = %s, precio = %s, imagen = %s, stock = %s, id_categoria = %s
            WHERE id_producto = %s
        """
        cursor.execute(query, (data['nombre'], data['descripcion'], precio, imagen, stock, id_categoria, producto_id))
        conn.commit()
        
        return jsonify({
            'message': 'Producto actualizado exitosamente',
            'producto': {
                'id': producto_id,
                'nombre': data['nombre'],
                'descripcion': data['descripcion'],
                'precio': precio,
                'imagen': imagen,
                'stock': stock,
                'id_categoria': id_categoria
            }
        })
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al actualizar el producto'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para eliminar producto
@app.route('/api/productos/<int:producto_id>', methods=['DELETE'])
def eliminar_producto(producto_id):
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si el producto existe
        cursor.execute("SELECT nombre FROM producto WHERE id_producto = %s", (producto_id,))
        producto = cursor.fetchone()
        if not producto:
            return jsonify({'error': 'Producto no encontrado'}), 404
        
        # Eliminar producto
        cursor.execute("DELETE FROM producto WHERE id_producto = %s", (producto_id,))
        conn.commit()
        
        if cursor.rowcount == 0:
            return jsonify({'error': 'No se pudo eliminar el producto'}), 500
        
        return jsonify({
            'message': f'Producto "{producto["nombre"]}" eliminado exitosamente',
            'producto_id': producto_id
        })
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al eliminar el producto'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Endpoints para el sistema de notificaciones

# Función para crear notificación
def crear_notificacion(tipo, titulo, mensaje, datos_extra=None):
    """Crea una nueva notificación en la base de datos"""
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        query = """
            INSERT INTO notificaciones (tipo, titulo, mensaje, datos_extra, fecha_creacion, leida) 
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        
        cursor.execute(query, (tipo, titulo, mensaje, datos_extra, datetime.now(), False))
        notificacion_id = cursor.lastrowid
        conn.commit()
        
        return notificacion_id
        
    except pymysql.MySQLError as err:
        print(f"Error al crear notificación: {err}")
        return None
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para obtener todas las notificaciones
@app.route('/api/notificaciones', methods=['GET'])
def obtener_notificaciones():
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Obtener parámetros de consulta
        solo_no_leidas = request.args.get('solo_no_leidas', 'false').lower() == 'true'
        limite = request.args.get('limite', 50, type=int)
        
        # Construir consulta
        query = """
            SELECT id_notificacion, tipo, titulo, mensaje, datos_extra, 
                   fecha_creacion, leida
            FROM notificaciones
        """
        
        if solo_no_leidas:
            query += " WHERE leida = FALSE"
            
        query += " ORDER BY fecha_creacion DESC LIMIT %s"
        
        cursor.execute(query, (limite,))
        notificaciones = cursor.fetchall()
        
        # Formatear fechas para JSON
        for notif in notificaciones:
            if notif['fecha_creacion']:
                notif['fecha_creacion'] = notif['fecha_creacion'].isoformat()
        
        return jsonify({
            'success': True,
            'notificaciones': notificaciones,
            'total': len(notificaciones)
        })
        
    except pymysql.MySQLError as err:
        print(f"Error al obtener notificaciones: {err}")
        return jsonify({'error': 'Error al obtener notificaciones'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para marcar notificación como leída
@app.route('/api/notificaciones/<int:notificacion_id>/marcar-leida', methods=['PUT'])
def marcar_notificacion_leida(notificacion_id):
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si la notificación existe
        cursor.execute("SELECT id_notificacion FROM notificaciones WHERE id_notificacion = %s", (notificacion_id,))
        if not cursor.fetchone():
            return jsonify({'error': 'Notificación no encontrada'}), 404
        
        # Marcar como leída
        cursor.execute(
            "UPDATE notificaciones SET leida = TRUE WHERE id_notificacion = %s", 
            (notificacion_id,)
        )
        conn.commit()
        
        return jsonify({
            'success': True,
            'message': 'Notificación marcada como leída'
        })
        
    except pymysql.MySQLError as err:
        print(f"Error al marcar notificación como leída: {err}")
        return jsonify({'error': 'Error al actualizar notificación'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para eliminar notificación
@app.route('/api/notificaciones/<int:notificacion_id>', methods=['DELETE'])
def eliminar_notificacion(notificacion_id):
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si la notificación existe
        cursor.execute("SELECT id_notificacion FROM notificaciones WHERE id_notificacion = %s", (notificacion_id,))
        if not cursor.fetchone():
            return jsonify({'error': 'Notificación no encontrada'}), 404
        
        # Eliminar notificación
        cursor.execute("DELETE FROM notificaciones WHERE id_notificacion = %s", (notificacion_id,))
        conn.commit()
        
        return jsonify({
            'success': True,
            'message': 'Notificación eliminada exitosamente'
        })
        
    except pymysql.MySQLError as err:
        print(f"Error al eliminar notificación: {err}")
        return jsonify({'error': 'Error al eliminar notificación'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para limpiar todas las notificaciones
@app.route('/api/notificaciones/limpiar', methods=['DELETE'])
def limpiar_notificaciones():
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Eliminar todas las notificaciones
        cursor.execute("DELETE FROM notificaciones")
        notificaciones_eliminadas = cursor.rowcount
        conn.commit()
        
        return jsonify({
            'success': True,
            'message': f'{notificaciones_eliminadas} notificaciones eliminadas',
            'eliminadas': notificaciones_eliminadas
        })
        
    except pymysql.MySQLError as err:
        print(f"Error al limpiar notificaciones: {err}")
        return jsonify({'error': 'Error al limpiar notificaciones'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para crear nueva notificación
@app.route('/api/notificaciones', methods=['POST'])
def crear_notificacion():
    conn = None
    try:
        data = request.get_json()
        
        # Validar datos requeridos
        required_fields = ['tipo', 'titulo', 'mensaje']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'El campo {field} es requerido'}), 400
        
        tipo = data.get('tipo')
        titulo = data.get('titulo')
        mensaje = data.get('mensaje')
        datos_extra = data.get('datos_extra')
        
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Insertar nueva notificación
        cursor.execute("""
            INSERT INTO notificaciones (tipo, titulo, mensaje, datos_extra, fecha_creacion, leida)
            VALUES (%s, %s, %s, %s, NOW(), %s)
        """, (tipo, titulo, mensaje, datos_extra, False))
        
        notificacion_id = cursor.lastrowid
        conn.commit()
        
        return jsonify({
            'success': True,
            'message': 'Notificación creada exitosamente',
            'notificacion_id': notificacion_id
        }), 201
        
    except pymysql.MySQLError as err:
        print(f"Error al crear notificación: {err}")
        return jsonify({'error': 'Error al crear notificación'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para obtener conteo de notificaciones no leídas
@app.route('/api/notificaciones/conteo', methods=['GET'])
def conteo_notificaciones():
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Contar notificaciones no leídas
        cursor.execute("SELECT COUNT(*) as total FROM notificaciones WHERE leida = FALSE")
        resultado = cursor.fetchone()
        
        return jsonify({
            'success': True,
            'no_leidas': resultado['total']
        })
        
    except pymysql.MySQLError as err:
        print(f"Error al contar notificaciones: {err}")
        return jsonify({'error': 'Error al contar notificaciones'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Endpoint para registrar compras
@app.route('/api/compras', methods=['POST'])
def registrar_compra():
    data = request.get_json()
    
    # Validar datos requeridos
    required_fields = ['cliente_id', 'productos', 'total']
    for field in required_fields:
        if not data.get(field):
            return jsonify({'error': f'El campo {field} es requerido'}), 400
    
    cliente_id = data.get('cliente_id')
    productos = data.get('productos')  # Lista de productos con id y cantidad
    total = data.get('total')
    
    # Validar tipos de datos
    try:
        total = float(total)
        cliente_id = int(cliente_id)
    except ValueError:
        return jsonify({'error': 'Formato de datos inválido'}), 400
    
    if total <= 0:
        return jsonify({'error': 'El total debe ser mayor a 0'}), 400
    
    if not isinstance(productos, list) or len(productos) == 0:
        return jsonify({'error': 'Debe incluir al menos un producto'}), 400
    
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar si el cliente existe
        cursor.execute("SELECT username FROM login WHERE id_login = %s", (cliente_id,))
        cliente = cursor.fetchone()
        if not cliente:
            return jsonify({'error': 'Cliente no encontrado'}), 404
        
        # Crear tabla de compras si no existe
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS compras (
                id_compra INT AUTO_INCREMENT PRIMARY KEY,
                id_cliente INT NOT NULL,
                total DECIMAL(10,2) NOT NULL,
                fecha_compra TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (id_cliente) REFERENCES login(id_login)
            )
        """)
        
        # Crear tabla de detalles de compra si no existe
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS detalle_compras (
                id_detalle INT AUTO_INCREMENT PRIMARY KEY,
                id_compra INT NOT NULL,
                id_producto INT NOT NULL,
                cantidad INT NOT NULL,
                precio_unitario DECIMAL(10,2) NOT NULL,
                subtotal DECIMAL(10,2) NOT NULL,
                FOREIGN KEY (id_compra) REFERENCES compras(id_compra),
                FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
            )
        """)
        
        # Insertar compra
        cursor.execute("""
            INSERT INTO compras (id_cliente, total, fecha_compra)
            VALUES (%s, %s, NOW())
        """, (cliente_id, total))
        
        compra_id = cursor.lastrowid
        
        # Procesar productos y actualizar stock
        productos_nombres = []
        for producto in productos:
            producto_id = int(producto['id'])
            cantidad = int(producto['cantidad'])
            
            # Obtener información del producto
            cursor.execute("""
                SELECT nombre, precio, stock FROM producto WHERE id_producto = %s
            """, (producto_id,))
            
            producto_info = cursor.fetchone()
            if not producto_info:
                conn.rollback()
                return jsonify({'error': f'Producto con ID {producto_id} no encontrado'}), 404
            
            # Verificar stock disponible
            if producto_info['stock'] < cantidad:
                conn.rollback()
                return jsonify({
                    'error': f'Stock insuficiente para {producto_info["nombre"]}. Disponible: {producto_info["stock"]}, Solicitado: {cantidad}'
                }), 400
            
            # Calcular subtotal
            subtotal = cantidad * producto_info['precio']
            
            # Insertar detalle de compra
            cursor.execute("""
                INSERT INTO detalle_compras (id_compra, id_producto, cantidad, precio_unitario, subtotal)
                VALUES (%s, %s, %s, %s, %s)
            """, (compra_id, producto_id, cantidad, producto_info['precio'], subtotal))
            
            # Actualizar stock
            nuevo_stock = producto_info['stock'] - cantidad
            cursor.execute("""
                UPDATE producto SET stock = %s WHERE id_producto = %s
            """, (nuevo_stock, producto_id))
            
            productos_nombres.append(f"{producto_info['nombre']} (x{cantidad})")
        
        # Crear notificación automática para la compra
        try:
            productos_texto = ", ".join(productos_nombres)
            cursor.execute("""
                INSERT INTO notificaciones (tipo, titulo, mensaje, datos_extra, fecha_creacion, leida)
                VALUES (%s, %s, %s, %s, NOW(), %s)
            """, (
                'compra_realizada',
                'Nueva Compra Realizada',
                f'Compra realizada por {cliente["username"]} - Total: ${total:.2f} - Productos: {productos_texto}',
                json.dumps({
                    'compra_id': compra_id,
                    'cliente_id': cliente_id,
                    'cliente_nombre': cliente['username'],
                    'total': total,
                    'productos': productos
                }),
                False
            ))
        except Exception as e:
            print(f"Error al crear notificación de compra: {e}")
        
        conn.commit()
        
        return jsonify({
            'success': True,
            'message': 'Compra registrada exitosamente',
            'compra_id': compra_id,
            'total': total
        }), 201
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Error al registrar la compra'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Endpoint para obtener ventas
@app.route('/api/ventas', methods=['GET'])
def obtener_ventas():
    conn = None
    try:
        # Usar SQLite para obtener pedidos (que son las "ventas" del sistema)
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Crear tabla pedidos si no existe
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS pedidos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                customer_phone TEXT,
                customer_email TEXT,
                customer_address TEXT,
                total REAL NOT NULL,
                payment_method TEXT,
                items TEXT,
                timestamp TEXT,
                status TEXT DEFAULT 'pending'
            )
        """)
        conn.commit()
        
        # Obtener pedidos desde SQLite
        cursor.execute("""
            SELECT 
                id,
                customer_name,
                customer_phone,
                customer_email,
                customer_address,
                total,
                payment_method,
                items,
                timestamp,
                status
            FROM pedidos
            ORDER BY timestamp DESC
        """)
        
        pedidos_raw = cursor.fetchall()
        
        # Formatear los datos para que coincidan con el formato esperado por el frontend
        ventas = []
        for pedido in pedidos_raw:
            try:
                # Parsear los items JSON
                items = json.loads(pedido[7]) if pedido[7] else []
                productos_str = ', '.join([f"{item.get('name', 'Producto')} ({item.get('quantity', 1)} x ${item.get('price', 0):,.0f})" for item in items])
                
                venta = {
                    'id_venta': pedido[0],
                    'fecha': pedido[8],  # timestamp
                    'total': pedido[5],
                    'estado': pedido[9] or 'pending',
                    'cliente': pedido[1],  # customer_name
                    'email': pedido[2],   # customer_email
                    'productos': productos_str or 'Sin productos registrados'
                }
                ventas.append(venta)
            except (json.JSONDecodeError, IndexError) as e:
                print(f"Error procesando pedido {pedido[0]}: {e}")
                continue
        
        # Calcular estadísticas
        cursor.execute("""
            SELECT 
                COUNT(*) as total_ventas,
                COALESCE(SUM(total), 0) as ingresos_totales,
                COALESCE(AVG(total), 0) as venta_promedio,
                COUNT(DISTINCT customer_email) as clientes_unicos
            FROM pedidos
        """)
        
        estadisticas_raw = cursor.fetchone()
        estadisticas = {
            'total_ventas': estadisticas_raw[0],
            'ingresos_totales': estadisticas_raw[1],
            'venta_promedio': estadisticas_raw[2],
            'clientes_unicos': estadisticas_raw[3]
        }
        
        return jsonify({
            'ventas': ventas,
            'estadisticas': estadisticas
        })
        
    except sqlite3.Error as err:
        print(f"Error de base de datos SQLite: {err}")
        return jsonify({'error': 'Error al obtener ventas'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                conn.close()
            except Exception:
                pass

# Endpoint para generar reporte PDF
@app.route('/api/reportes/pdf', methods=['GET'])
def generar_reporte_pdf():
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Obtener productos
        cursor.execute("""
            SELECT p.nombre, p.descripcion, p.precio, p.stock, c.nombre as categoria
            FROM producto p
            JOIN categoria c ON p.id_categoria = c.id_categoria
            ORDER BY p.nombre
        """)
        productos = cursor.fetchall()
        
        # Obtener clientes
        cursor.execute("""
            SELECT username, email, rol, estado
            FROM login
            ORDER BY username
        """)
        clientes = cursor.fetchall()
        
        # Crear PDF en memoria
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=72, leftMargin=72, topMargin=72, bottomMargin=18)
        
        # Estilos
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=18,
            spaceAfter=30,
            alignment=1,  # Centrado
            textColor=colors.HexColor('#2C3E50')
        )
        
        subtitle_style = ParagraphStyle(
            'CustomSubtitle',
            parent=styles['Heading2'],
            fontSize=14,
            spaceAfter=12,
            textColor=colors.HexColor('#34495E')
        )
        
        # Contenido del PDF
        story = []
        
        # Título principal
        story.append(Paragraph('Reporte de Inventario y Clientes', title_style))
        story.append(Paragraph(f'Generado el: {datetime.now().strftime("%d/%m/%Y %H:%M")}', styles['Normal']))
        story.append(Spacer(1, 20))
        
        # Sección de Productos
        story.append(Paragraph('Inventario de Productos', subtitle_style))
        
        if productos:
            # Encabezados de la tabla de productos
            productos_data = [['Producto', 'Descripción', 'Precio', 'Stock', 'Categoría']]
            
            # Agregar datos de productos
            for producto in productos:
                productos_data.append([
                    producto['nombre'],
                    producto['descripcion'][:50] + '...' if len(producto['descripcion']) > 50 else producto['descripcion'],
                    f"${producto['precio']:.2f}",
                    str(producto['stock']),
                    producto['categoria']
                ])
            
            # Crear tabla de productos
            productos_table = Table(productos_data, colWidths=[2*inch, 2.5*inch, 1*inch, 0.8*inch, 1.2*inch])
            productos_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3498DB')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0, 1), (-1, -1), 8),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            
            story.append(productos_table)
        else:
            story.append(Paragraph('No hay productos registrados.', styles['Normal']))
        
        story.append(Spacer(1, 30))
        
        # Sección de Clientes
        story.append(Paragraph('Lista de Clientes', subtitle_style))
        
        if clientes:
            # Encabezados de la tabla de clientes
            clientes_data = [['Usuario', 'Email', 'Rol', 'Estado']]
            
            # Agregar datos de clientes
            for cliente in clientes:
                clientes_data.append([
                    cliente['username'],
                    cliente['email'],
                    cliente['rol'].title(),
                    cliente['estado'].title()
                ])
            
            # Crear tabla de clientes
            clientes_table = Table(clientes_data, colWidths=[1.5*inch, 2.5*inch, 1.2*inch, 1.3*inch])
            clientes_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#E74C3C')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0, 1), (-1, -1), 9),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            
            story.append(clientes_table)
        else:
            story.append(Paragraph('No hay clientes registrados.', styles['Normal']))
        
        # Pie de página
        story.append(Spacer(1, 30))
        story.append(Paragraph('SurtiLicores - Sistema de Gestión', styles['Normal']))
        
        # Construir PDF
        doc.build(story)
        
        # Preparar respuesta
        buffer.seek(0)
        pdf_data = buffer.getvalue()
        buffer.close()
        
        # Crear respuesta con el PDF
        from flask import make_response
        response = make_response(pdf_data)
        response.headers['Content-Type'] = 'application/pdf'
        response.headers['Content-Disposition'] = f'attachment; filename="reporte_surtilicores_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pdf"'
        
        return response
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al generar el reporte'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Endpoint para obtener estadísticas del admin
@app.route('/api/admin/estadisticas', methods=['GET'])
def obtener_estadisticas_admin():
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Obtener estadísticas de ventas
        cursor.execute("""
            SELECT 
                COUNT(*) as total_ventas,
                COALESCE(SUM(total), 0) as ingresos_totales
            FROM venta
            WHERE estado = 'Completado'
        """)
        
        estadisticas_ventas = cursor.fetchone()
        
        # Obtener número de productos
        cursor.execute("""
            SELECT COUNT(*) as total_productos
            FROM producto
        """)
        
        productos = cursor.fetchone()
        
        # Obtener número de clientes
        cursor.execute("""
            SELECT COUNT(*) as total_clientes
            FROM login
            WHERE rol = 'cliente'
        """)
        
        clientes = cursor.fetchone()
        
        return jsonify({
            'ventas_totales': estadisticas_ventas['total_ventas'],
            'ingresos': estadisticas_ventas['ingresos_totales'],
            'productos': productos['total_productos'],
            'clientes': clientes['total_clientes']
        })
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos: {err}")
        return jsonify({'error': 'Error al obtener estadísticas'}), 500
    except Exception as e:
        print(f"Error inesperado: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

@app.route('/api/pedidos', methods=['POST'])
def registrar_pedido():
    """Registrar pedido y guardar en tabla ventas"""
    try:
        # Obtener datos del formulario
        customer_name = request.form.get('customer_name', 'Cliente')
        customer_phone = request.form.get('customer_phone', '')
        customer_email = request.form.get('customer_email', '')
        customer_address = request.form.get('customer_address', '')
        customer_notes = request.form.get('customer_notes', '')
        total = request.form.get('total', '0')
        items_json = request.form.get('items', '[]')
        
        # Generar ID único
        order_id = f"PED-{int(datetime.now().timestamp())}"
        
        print(f"Procesando pedido para: {customer_name}, Total: {total}")
        
        # Guardar en base de datos
        try:
            conn = get_sqlite_connection()
            cursor = conn.cursor()
            
            # Crear tabla pedidos si no existe (compatible con consulta-ventas)
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS pedidos (
                     id INTEGER PRIMARY KEY AUTOINCREMENT,
                     customer_name TEXT NOT NULL,
                     customer_phone TEXT,
                     customer_email TEXT,
                     customer_address TEXT,
                     customer_notes TEXT,
                     total REAL NOT NULL,
                     payment_method TEXT DEFAULT 'nequi',
                     items TEXT,
                     timestamp TEXT NOT NULL,
                     status TEXT DEFAULT 'pending'
                 )
             ''')
            
            # Insertar pedido
            cursor.execute('''
                INSERT INTO pedidos (
                     customer_name, customer_phone, customer_email, 
                     customer_address, customer_notes, total, payment_method, items, timestamp
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ''', (
                 customer_name,
                 customer_phone,
                 customer_email,
                 customer_address,
                 customer_notes,
                 float(total) if total else 0,
                 'nequi',
                 items_json,
                 datetime.now().isoformat()
             ))
            
            conn.commit()
            conn.close()
            
            print(f"✅ Pedido guardado en BD: {order_id}")
            
        except Exception as db_error:
            print(f"Error en base de datos: {db_error}")
            # Continuar aunque falle la BD
        
        # Actualizar inventario automáticamente
        try:
            actualizar_inventario_por_venta(items_json)
            print(f"📦 Inventario actualizado por venta: {order_id}")
        except Exception as inv_error:
            print(f"Error actualizando inventario: {inv_error}")
            # No fallar el pedido si hay error en inventario
        
        return jsonify({
            'success': True,
            'message': 'Pedido registrado exitosamente',
            'order_id': order_id
        }), 200
        
    except Exception as e:
        print(f"Error: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error procesando pedido'
        }), 500

# ===== SISTEMA DE INVENTARIO =====

@app.route('/api/inventario/productos', methods=['GET'])
def obtener_productos_inventario():
    """Obtener todos los productos con información de inventario"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Crear tablas de inventario si no existen
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS inventario_productos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                codigo TEXT UNIQUE NOT NULL,
                nombre TEXT NOT NULL,
                categoria TEXT NOT NULL,
                presentacion TEXT NOT NULL,
                precio_compra REAL NOT NULL,
                precio_venta REAL NOT NULL,
                stock_actual INTEGER DEFAULT 0,
                stock_minimo INTEGER DEFAULT 5,
                activo BOOLEAN DEFAULT 1,
                fecha_creacion TEXT NOT NULL
            )
        ''')
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS inventario_entradas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                producto_id INTEGER NOT NULL,
                cantidad INTEGER NOT NULL,
                precio_unitario REAL NOT NULL,
                proveedor TEXT,
                numero_factura TEXT,
                archivo_factura TEXT,
                fecha_entrada TEXT NOT NULL,
                observaciones TEXT,
                FOREIGN KEY (producto_id) REFERENCES inventario_productos (id)
            )
        ''')
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS inventario_salidas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                producto_id INTEGER NOT NULL,
                cantidad INTEGER NOT NULL,
                tipo_salida TEXT NOT NULL,
                cliente TEXT,
                documento TEXT,
                fecha_salida TEXT NOT NULL,
                observaciones TEXT,
                -- Campos específicos para ventas
                precio_venta REAL,
                metodo_pago TEXT,
                -- Campos específicos para mermas/pérdidas
                motivo TEXT,
                responsable TEXT,
                -- Campos específicos para devoluciones
                proveedor TEXT,
                numero_devolucion TEXT,
                autorizacion TEXT,
                -- Campos específicos para ajustes
                autorizado_por TEXT,
                -- Campos específicos para traslados
                destino TEXT,
                fecha_entrega TEXT,
                -- Campos específicos para donaciones
                beneficiario TEXT,
                contacto TEXT,
                FOREIGN KEY (producto_id) REFERENCES inventario_productos (id)
            )
        ''')
        
        # Agregar columnas nuevas si no existen (para compatibilidad con bases de datos existentes)
        nuevas_columnas = [
            ('precio_venta', 'REAL'),
            ('metodo_pago', 'TEXT'),
            ('motivo', 'TEXT'),
            ('responsable', 'TEXT'),
            ('proveedor', 'TEXT'),
            ('numero_devolucion', 'TEXT'),
            ('autorizacion', 'TEXT'),
            ('autorizado_por', 'TEXT'),
            ('destino', 'TEXT'),
            ('fecha_entrega', 'TEXT'),
            ('beneficiario', 'TEXT'),
            ('contacto', 'TEXT')
        ]
        
        for columna, tipo in nuevas_columnas:
            try:
                cursor.execute(f'ALTER TABLE inventario_salidas ADD COLUMN {columna} {tipo}')
            except sqlite3.OperationalError:
                # La columna ya existe, continuar
                pass
        
        conn.commit()
        
        # Obtener productos con stock actual
        cursor.execute('''
            SELECT 
                p.*,
                COALESCE((
                    SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id
                ) - (
                    SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id
                ), 0) as stock_calculado
            FROM inventario_productos p
            WHERE p.activo = 1
            ORDER BY p.nombre
        ''')
        
        productos = cursor.fetchall()
        conn.close()
        
        # Formatear respuesta
        productos_formateados = []
        for producto in productos:
            productos_formateados.append({
                'id': producto[0],
                'codigo': producto[1],
                'nombre': producto[2],
                'categoria': producto[3],
                'presentacion': producto[4],
                'precio_compra': producto[5],
                'precio_venta': producto[6],
                'stock_actual': producto[7],
                'stock_minimo': producto[8],
                'stock_calculado': producto[11],
                'estado_stock': 'bajo' if producto[11] <= producto[8] else 'normal',
                'fecha_creacion': producto[10]
            })
        
        return jsonify({
            'success': True,
            'productos': productos_formateados
        }), 200
        
    except Exception as e:
        print(f"Error obteniendo productos inventario: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error obteniendo productos'
        }), 500

@app.route('/api/inventario/productos', methods=['POST'])
def crear_producto_inventario():
    """Crear nuevo producto en inventario"""
    try:
        data = request.get_json()
        
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO inventario_productos (
                codigo, nombre, categoria, presentacion, 
                precio_compra, precio_venta, stock_minimo, fecha_creacion
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            data['codigo'],
            data['nombre'],
            data['categoria'],
            data['presentacion'],
            float(data['precio_compra']),
            float(data['precio_venta']),
            int(data['stock_minimo']),
            datetime.now().isoformat()
        ))
        
        conn.commit()
        producto_id = cursor.lastrowid
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Producto creado exitosamente',
            'producto_id': producto_id
        }), 201
        
    except Exception as e:
        print(f"Error creando producto: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error creando producto'
        }), 500

@app.route('/api/inventario/entradas', methods=['POST'])
def registrar_entrada_inventario():
    """Registrar entrada de mercancía con factura adjunta"""
    try:
        # Obtener datos del formulario
        producto_id = request.form.get('producto_id')
        cantidad = request.form.get('cantidad')
        precio_unitario = request.form.get('precio_unitario')
        proveedor = request.form.get('proveedor', '')
        numero_factura = request.form.get('numero_factura', '')
        observaciones = request.form.get('observaciones', '')
        
        # Validar datos requeridos
        if not producto_id or not cantidad or not precio_unitario:
            return jsonify({
                'success': False,
                'error': 'Faltan datos requeridos'
            }), 400
        
        archivo_factura_path = None
        
        # Procesar archivo de factura si existe
        if 'archivo_factura' in request.files:
            file = request.files['archivo_factura']
            if file and file.filename:
                try:
                    # Crear directorio para facturas
                    upload_dir = 'uploads/facturas'
                    os.makedirs(upload_dir, exist_ok=True)
                    
                    # Generar nombre único para el archivo
                    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                    filename = secure_filename(file.filename)
                    safe_filename = f"factura_{timestamp}_{filename}"
                    archivo_factura_path = os.path.join(upload_dir, safe_filename)
                    
                    file.save(archivo_factura_path)
                    print(f"Factura guardada: {archivo_factura_path}")
                    
                except Exception as file_error:
                    print(f"Error guardando factura: {file_error}")
                    # Continuar sin archivo si hay error
        
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO inventario_entradas (
                producto_id, cantidad, precio_unitario, proveedor,
                numero_factura, archivo_factura, fecha_entrada, observaciones
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            int(producto_id),
            int(cantidad),
            float(precio_unitario),
            proveedor,
            numero_factura,
            archivo_factura_path,
            datetime.now().isoformat(),
            observaciones
        ))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Entrada registrada exitosamente',
            'archivo_adjunto': archivo_factura_path is not None
        }), 201
        
    except Exception as e:
        print(f"Error registrando entrada: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error registrando entrada'
        }), 500

@app.route('/api/inventario/salidas', methods=['POST'])
def registrar_salida_inventario():
    """Registrar salida de mercancía con tipos específicos"""
    try:
        data = request.get_json()
        
        # Validar datos básicos requeridos
        if not data.get('producto_id') or not data.get('cantidad') or not data.get('tipo'):
            return jsonify({
                'success': False,
                'error': 'Faltan datos requeridos: producto_id, cantidad y tipo'
            }), 400
        
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Verificar que el producto existe y tiene suficiente stock
        cursor.execute('''
            SELECT nombre, stock_actual FROM inventario_productos 
            WHERE id = ? AND activo = 1
        ''', (int(data['producto_id']),))
        
        producto = cursor.fetchone()
        if not producto:
            return jsonify({
                'success': False,
                'error': 'Producto no encontrado o inactivo'
            }), 404
        
        cantidad_solicitada = int(data['cantidad'])
        if cantidad_solicitada > producto[1]:
            return jsonify({
                'success': False,
                'error': f'Stock insuficiente. Disponible: {producto[1]}, Solicitado: {cantidad_solicitada}'
            }), 400
        
        # Preparar datos básicos
        tipo_salida = data['tipo']
        fecha_actual = datetime.now().isoformat()
        
        # Preparar campos específicos según el tipo
        campos_especificos = {}
        
        if tipo_salida == 'venta':
            campos_especificos.update({
                'cliente': data.get('cliente', ''),
                'precio_venta': float(data.get('precio_venta', 0)),
                'documento': data.get('documento', ''),
                'metodo_pago': data.get('metodo_pago', ''),
                'observaciones': data.get('observaciones', '')
            })
        elif tipo_salida == 'merma':
            campos_especificos.update({
                'motivo': data.get('motivo', ''),
                'responsable': data.get('responsable', ''),
                'observaciones': data.get('observaciones', '')
            })
        elif tipo_salida == 'devolucion':
            campos_especificos.update({
                'proveedor': data.get('proveedor', ''),
                'numero_devolucion': data.get('numero_devolucion', ''),
                'motivo': data.get('motivo', ''),
                'autorizacion': data.get('autorizacion', ''),
                'documento': data.get('documento', ''),
                'observaciones': data.get('observaciones', '')
            })
        elif tipo_salida == 'ajuste':
            campos_especificos.update({
                'motivo': data.get('motivo', ''),
                'autorizado_por': data.get('autorizado_por', ''),
                'observaciones': data.get('observaciones', '')
            })
        elif tipo_salida == 'traslado':
            campos_especificos.update({
                'destino': data.get('destino', ''),
                'responsable': data.get('responsable', ''),
                'documento': data.get('documento', ''),
                'fecha_entrega': data.get('fecha_entrega', ''),
                'observaciones': data.get('observaciones', '')
            })
        elif tipo_salida == 'donacion':
            campos_especificos.update({
                'beneficiario': data.get('beneficiario', ''),
                'contacto': data.get('contacto', ''),
                'motivo': data.get('motivo', ''),
                'documento': data.get('documento', ''),
                'observaciones': data.get('observaciones', '')
            })
        
        # Insertar registro de salida
        cursor.execute('''
            INSERT INTO inventario_salidas (
                producto_id, cantidad, tipo_salida, fecha_salida,
                cliente, precio_venta, metodo_pago, motivo, responsable,
                proveedor, numero_devolucion, autorizacion, autorizado_por,
                destino, fecha_entrega, beneficiario, contacto, documento, observaciones
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            int(data['producto_id']),
            cantidad_solicitada,
            tipo_salida,
            fecha_actual,
            campos_especificos.get('cliente'),
            campos_especificos.get('precio_venta'),
            campos_especificos.get('metodo_pago'),
            campos_especificos.get('motivo'),
            campos_especificos.get('responsable'),
            campos_especificos.get('proveedor'),
            campos_especificos.get('numero_devolucion'),
            campos_especificos.get('autorizacion'),
            campos_especificos.get('autorizado_por'),
            campos_especificos.get('destino'),
            campos_especificos.get('fecha_entrega'),
            campos_especificos.get('beneficiario'),
            campos_especificos.get('contacto'),
            campos_especificos.get('documento'),
            campos_especificos.get('observaciones')
        ))
        
        # Actualizar stock del producto
        nuevo_stock = producto[1] - cantidad_solicitada
        cursor.execute('''
            UPDATE inventario_productos 
            SET stock_actual = ? 
            WHERE id = ?
        ''', (nuevo_stock, int(data['producto_id'])))
        
        conn.commit()
        conn.close()
        
        # Crear notificación según el tipo de salida
        tipo_nombres = {
            'venta': 'Venta',
            'merma': 'Merma/Pérdida',
            'devolucion': 'Devolución',
            'ajuste': 'Ajuste de Inventario',
            'traslado': 'Traslado',
            'donacion': 'Donación'
        }
        
        tipo_nombre = tipo_nombres.get(tipo_salida, 'Salida')
        crear_notificacion(
            'inventario',
            f'{tipo_nombre} Registrada',
            f'{tipo_nombre} de {cantidad_solicitada} unidades del producto {producto[0]}. Stock actual: {nuevo_stock}',
            {'producto_id': int(data['producto_id']), 'tipo': tipo_salida, 'cantidad': cantidad_solicitada}
        )
        
        return jsonify({
            'success': True,
            'message': f'{tipo_nombre} registrada exitosamente',
            'nuevo_stock': nuevo_stock
        }), 201
        
    except ValueError as e:
        return jsonify({
            'success': False,
            'error': f'Error en los datos proporcionados: {str(e)}'
        }), 400
    except Exception as e:
        print(f"Error registrando salida: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error interno del servidor al registrar la salida'
        }), 500

@app.route('/api/inventario/kardex/<int:producto_id>', methods=['GET'])
def obtener_kardex_producto(producto_id):
    """Obtener kardex (historial) de un producto específico"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Obtener entradas
        cursor.execute('''
            SELECT 'entrada' as tipo, cantidad, precio_unitario, 
                   proveedor as tercero, numero_factura as documento,
                   fecha_entrada as fecha, observaciones
            FROM inventario_entradas 
            WHERE producto_id = ?
        ''', (producto_id,))
        entradas = cursor.fetchall()
        
        # Obtener salidas
        cursor.execute('''
            SELECT 'salida' as tipo, cantidad, 0 as precio_unitario,
                   cliente as tercero, documento, 
                   fecha_salida as fecha, observaciones
            FROM inventario_salidas 
            WHERE producto_id = ?
        ''', (producto_id,))
        salidas = cursor.fetchall()
        
        conn.close()
        
        # Combinar y ordenar por fecha
        movimientos = []
        
        for entrada in entradas:
            movimientos.append({
                'tipo': entrada[0],
                'cantidad': entrada[1],
                'precio_unitario': entrada[2],
                'tercero': entrada[3],
                'documento': entrada[4],
                'fecha': entrada[5],
                'observaciones': entrada[6]
            })
        
        for salida in salidas:
            movimientos.append({
                'tipo': salida[0],
                'cantidad': -salida[1],  # Negativo para salidas
                'precio_unitario': salida[2],
                'tercero': salida[3],
                'documento': salida[4],
                'fecha': salida[5],
                'observaciones': salida[6]
            })
        
        # Ordenar por fecha
        movimientos.sort(key=lambda x: x['fecha'])
        
        # Calcular saldo acumulado
        saldo = 0
        for movimiento in movimientos:
            saldo += movimiento['cantidad']
            movimiento['saldo'] = saldo
        
        return jsonify({
            'success': True,
            'kardex': movimientos
        }), 200
        
    except Exception as e:
        print(f"Error obteniendo kardex: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error obteniendo kardex'
        }), 500

# ===== INTEGRACIÓN INVENTARIO CON VENTAS =====

def actualizar_inventario_por_venta(items_json):
    """Actualizar inventario automáticamente cuando se realiza una venta"""
    try:
        items = json.loads(items_json) if isinstance(items_json, str) else items_json
        
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        for item in items:
            # Obtener información del producto
            nombre_producto = item.get('nombre') or item.get('name', '')
            cantidad_vendida = int(item.get('cantidad') or item.get('quantity', 0))
            
            if not nombre_producto or cantidad_vendida <= 0:
                continue
            
            # Buscar producto en inventario por nombre
            cursor.execute('''
                SELECT id, nombre, stock_actual FROM inventario_productos 
                WHERE LOWER(nombre) LIKE LOWER(?) AND activo = 1
                LIMIT 1
            ''', (f'%{nombre_producto}%',))
            
            producto_inventario = cursor.fetchone()
            
            if producto_inventario:
                producto_id = producto_inventario[0]
                
                # Registrar salida automática por venta
                cursor.execute('''
                    INSERT INTO inventario_salidas (
                        producto_id, cantidad, tipo_salida, cliente,
                        documento, fecha_salida, observaciones
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (
                    producto_id,
                    cantidad_vendida,
                    'venta',
                    'Cliente Web',
                    'Venta Online',
                    datetime.now().isoformat(),
                    f'Venta automática - {nombre_producto}'
                ))
                
                print(f"📦 Stock actualizado: {nombre_producto} (-{cantidad_vendida})")
            else:
                print(f"⚠️ Producto no encontrado en inventario: {nombre_producto}")
        
        conn.commit()
        conn.close()
        
    except Exception as e:
        print(f"Error en actualizar_inventario_por_venta: {str(e)}")
        raise e

@app.route('/api/inventario/reportes/stock-bajo', methods=['GET'])
def obtener_productos_stock_bajo():
    """Obtener productos con stock bajo"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT 
                p.*,
                COALESCE((
                    SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id
                ) - (
                    SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id
                ), 0) as stock_calculado
            FROM inventario_productos p
            WHERE p.activo = 1
            AND COALESCE((
                SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id
            ) - (
                SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id
            ), 0) <= p.stock_minimo
            ORDER BY stock_calculado ASC
        ''')
        
        productos = cursor.fetchall()
        conn.close()
        
        productos_formateados = []
        for producto in productos:
            productos_formateados.append({
                'id': producto[0],
                'codigo': producto[1],
                'nombre': producto[2],
                'categoria': producto[3],
                'stock_actual': producto[11],
                'stock_minimo': producto[8],
                'diferencia': producto[11] - producto[8]
            })
        
        return jsonify({
            'success': True,
            'productos_stock_bajo': productos_formateados,
            'total': len(productos_formateados)
        }), 200
        
    except Exception as e:
        print(f"Error obteniendo productos stock bajo: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error obteniendo reporte'
        }), 500

@app.route('/api/inventario/reportes/mas-vendidos', methods=['GET'])
def obtener_productos_mas_vendidos():
    """Obtener productos más vendidos"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT 
                p.nombre,
                p.categoria,
                SUM(s.cantidad) as total_vendido,
                COUNT(s.id) as num_ventas
            FROM inventario_productos p
            INNER JOIN inventario_salidas s ON p.id = s.producto_id
            WHERE s.tipo_salida = 'venta' AND p.activo = 1
            GROUP BY p.id, p.nombre, p.categoria
            ORDER BY total_vendido DESC
            LIMIT 10
        ''')
        
        productos = cursor.fetchall()
        conn.close()
        
        productos_formateados = []
        for producto in productos:
            productos_formateados.append({
                'nombre': producto[0],
                'categoria': producto[1],
                'total_vendido': producto[2],
                'num_ventas': producto[3]
            })
        
        return jsonify({
            'success': True,
            'productos_mas_vendidos': productos_formateados
        }), 200
        
    except Exception as e:
        print(f"Error obteniendo productos más vendidos: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error obteniendo reporte'
        }), 500

# ===== DASHBOARD Y ANALYTICS =====

@app.route('/api/dashboard/estadisticas', methods=['GET'])
def obtener_estadisticas_dashboard():
    """Obtener estadísticas completas para dashboard"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Estadísticas de ventas
        cursor.execute('''
            SELECT 
                COUNT(*) as total_pedidos,
                COALESCE(SUM(total), 0) as ingresos_totales,
                COALESCE(AVG(total), 0) as venta_promedio,
                COUNT(DISTINCT customer_email) as clientes_unicos
            FROM pedidos
        ''')
        stats_ventas = cursor.fetchone()
        
        # Estadísticas de inventario
        cursor.execute('''
            SELECT COUNT(*) as total_productos
            FROM inventario_productos WHERE activo = 1
        ''')
        stats_productos = cursor.fetchone()
        
        # Productos con stock bajo
        cursor.execute('''
            SELECT COUNT(*) as productos_stock_bajo
            FROM inventario_productos p
            WHERE p.activo = 1 
            AND COALESCE(
                (SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id) - 
                (SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id), 0
            ) <= p.stock_minimo
        ''')
        stats_stock_bajo = cursor.fetchone()
        
        # Ventas por mes (últimos 6 meses)
        cursor.execute('''
            SELECT 
                strftime('%Y-%m', timestamp) as mes,
                COUNT(*) as num_pedidos,
                SUM(total) as ingresos
            FROM pedidos
            WHERE timestamp >= date('now', '-6 months')
            GROUP BY strftime('%Y-%m', timestamp)
            ORDER BY mes
        ''')
        ventas_mensuales = cursor.fetchall()
        
        # Productos más vendidos (últimos 30 días)
        cursor.execute('''
            SELECT 
                p.nombre,
                p.categoria,
                SUM(s.cantidad) as total_vendido
            FROM inventario_productos p
            INNER JOIN inventario_salidas s ON p.id = s.producto_id
            WHERE s.tipo_salida = 'venta' 
            AND s.fecha_salida >= date('now', '-30 days')
            GROUP BY p.id, p.nombre, p.categoria
            ORDER BY total_vendido DESC
            LIMIT 5
        ''')
        productos_top = cursor.fetchall()
        
        # Ventas por categoría
        cursor.execute('''
            SELECT 
                p.categoria,
                COUNT(s.id) as num_ventas,
                SUM(s.cantidad) as total_vendido
            FROM inventario_productos p
            INNER JOIN inventario_salidas s ON p.id = s.producto_id
            WHERE s.tipo_salida = 'venta'
            GROUP BY p.categoria
            ORDER BY total_vendido DESC
        ''')
        ventas_categoria = cursor.fetchall()
        
        conn.close()
        
        # Formatear respuesta
        estadisticas = {
            'resumen': {
                'total_pedidos': stats_ventas[0] or 0,
                'ingresos_totales': stats_ventas[1] or 0,
                'venta_promedio': stats_ventas[2] or 0,
                'clientes_unicos': stats_ventas[3] or 0,
                'total_productos': stats_productos[0] or 0,
                'productos_stock_bajo': stats_stock_bajo[0] or 0
            },
            'ventas_mensuales': [{
                'mes': row[0],
                'pedidos': row[1],
                'ingresos': row[2]
            } for row in ventas_mensuales],
            'productos_top': [{
                'nombre': row[0],
                'categoria': row[1],
                'vendido': row[2]
            } for row in productos_top],
            'ventas_categoria': [{
                'categoria': row[0],
                'ventas': row[1],
                'total_vendido': row[2]
            } for row in ventas_categoria]
        }
        
        return jsonify({
            'success': True,
            'estadisticas': estadisticas
        }), 200
        
    except Exception as e:
        print(f"Error obteniendo estadísticas dashboard: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error obteniendo estadísticas'
        }), 500

@app.route('/api/dashboard/tendencias', methods=['GET'])
def obtener_tendencias():
    """Análisis de tendencias de ventas e inventario"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Tendencia de ventas diarias (últimos 30 días)
        cursor.execute('''
            SELECT 
                date(timestamp) as fecha,
                COUNT(*) as pedidos,
                SUM(total) as ingresos
            FROM pedidos
            WHERE timestamp >= date('now', '-30 days')
            GROUP BY date(timestamp)
            ORDER BY fecha
        ''')
        tendencia_diaria = cursor.fetchall()
        
        # Crecimiento mensual
        cursor.execute('''
            SELECT 
                strftime('%Y-%m', timestamp) as mes,
                COUNT(*) as pedidos,
                SUM(total) as ingresos
            FROM pedidos
            WHERE timestamp >= date('now', '-12 months')
            GROUP BY strftime('%Y-%m', timestamp)
            ORDER BY mes
        ''')
        crecimiento_mensual = cursor.fetchall()
        
        # Productos con tendencia ascendente
        cursor.execute('''
            SELECT 
                p.nombre,
                p.categoria,
                COUNT(s.id) as ventas_recientes
            FROM inventario_productos p
            INNER JOIN inventario_salidas s ON p.id = s.producto_id
            WHERE s.tipo_salida = 'venta' 
            AND s.fecha_salida >= date('now', '-15 days')
            GROUP BY p.id, p.nombre, p.categoria
            HAVING ventas_recientes >= 3
            ORDER BY ventas_recientes DESC
        ''')
        productos_tendencia = cursor.fetchall()
        
        # Análisis de estacionalidad por categoría
        cursor.execute('''
            SELECT 
                p.categoria,
                strftime('%m', s.fecha_salida) as mes,
                SUM(s.cantidad) as total_vendido
            FROM inventario_productos p
            INNER JOIN inventario_salidas s ON p.id = s.producto_id
            WHERE s.tipo_salida = 'venta'
            GROUP BY p.categoria, strftime('%m', s.fecha_salida)
            ORDER BY p.categoria, mes
        ''')
        estacionalidad = cursor.fetchall()
        
        conn.close()
        
        # Calcular predicciones simples
        predicciones = calcular_predicciones_simples(crecimiento_mensual)
        
        tendencias = {
            'ventas_diarias': [{
                'fecha': row[0],
                'pedidos': row[1],
                'ingresos': row[2]
            } for row in tendencia_diaria],
            'crecimiento_mensual': [{
                'mes': row[0],
                'pedidos': row[1],
                'ingresos': row[2]
            } for row in crecimiento_mensual],
            'productos_tendencia': [{
                'nombre': row[0],
                'categoria': row[1],
                'ventas_recientes': row[2]
            } for row in productos_tendencia],
            'estacionalidad': [{
                'categoria': row[0],
                'mes': row[1],
                'vendido': row[2]
            } for row in estacionalidad],
            'predicciones': predicciones
        }
        
        return jsonify({
            'success': True,
            'tendencias': tendencias
        }), 200
        
    except Exception as e:
        print(f"Error obteniendo tendencias: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error obteniendo tendencias'
        }), 500

def calcular_predicciones_simples(datos_mensuales):
    """Calcular predicciones simples basadas en tendencia lineal"""
    if len(datos_mensuales) < 3:
        return {'prediccion_siguiente_mes': 0, 'tendencia': 'insuficientes_datos'}
    
    # Obtener últimos 3 meses de ingresos
    ultimos_ingresos = [row[2] for row in datos_mensuales[-3:]]
    
    # Calcular tendencia simple
    if len(ultimos_ingresos) >= 2:
        crecimiento = (ultimos_ingresos[-1] - ultimos_ingresos[0]) / len(ultimos_ingresos)
        prediccion = ultimos_ingresos[-1] + crecimiento
        
        if crecimiento > 0:
            tendencia = 'creciente'
        elif crecimiento < 0:
            tendencia = 'decreciente'
        else:
            tendencia = 'estable'
    else:
        prediccion = ultimos_ingresos[-1] if ultimos_ingresos else 0
        tendencia = 'estable'
    
    return {
        'prediccion_siguiente_mes': max(0, prediccion),
        'tendencia': tendencia,
        'crecimiento_promedio': crecimiento if 'crecimiento' in locals() else 0
    }

@app.route('/api/dashboard/exportar-excel', methods=['POST'])
def exportar_excel():
    """Exportar datos de inventario y ventas a Excel"""
    try:
        import pandas as pd
        from io import BytesIO
        
        conn = get_sqlite_connection()
        
        # Crear archivo Excel en memoria
        output = BytesIO()
        
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            # Hoja de productos
            productos_df = pd.read_sql_query('''
                SELECT 
                    codigo, nombre, categoria, presentacion,
                    precio_compra, precio_venta, stock_minimo,
                    COALESCE((
                        SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id
                    ) - (
                        SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id
                    ), 0) as stock_actual
                FROM inventario_productos p
                WHERE activo = 1
            ''', conn)
            productos_df.to_excel(writer, sheet_name='Productos', index=False)
            
            # Hoja de ventas
            ventas_df = pd.read_sql_query('''
                SELECT 
                    customer_name as cliente,
                    customer_email as email,
                    total,
                    timestamp as fecha,
                    status as estado
                FROM pedidos
                ORDER BY timestamp DESC
            ''', conn)
            ventas_df.to_excel(writer, sheet_name='Ventas', index=False)
            
            # Hoja de movimientos de inventario
            movimientos_df = pd.read_sql_query('''
                SELECT 
                    'Entrada' as tipo,
                    p.nombre as producto,
                    e.cantidad,
                    e.precio_unitario,
                    e.proveedor as tercero,
                    e.fecha_entrada as fecha
                FROM inventario_entradas e
                JOIN inventario_productos p ON e.producto_id = p.id
                UNION ALL
                SELECT 
                    'Salida' as tipo,
                    p.nombre as producto,
                    -s.cantidad as cantidad,
                    0 as precio_unitario,
                    s.cliente as tercero,
                    s.fecha_salida as fecha
                FROM inventario_salidas s
                JOIN inventario_productos p ON s.producto_id = p.id
                ORDER BY fecha DESC
            ''', conn)
            movimientos_df.to_excel(writer, sheet_name='Movimientos', index=False)
        
        conn.close()
        
        output.seek(0)
        
        return send_file(
            BytesIO(output.read()),
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name=f'reporte_inventario_{datetime.now().strftime("%Y%m%d_%H%M%S")}.xlsx'
        )
        
    except ImportError:
        return jsonify({
            'success': False,
            'error': 'Pandas no está instalado. Ejecuta: pip install pandas openpyxl'
        }), 500
    except Exception as e:
        print(f"Error exportando Excel: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error generando archivo Excel'
        }), 500

@app.route('/api/dashboard/exportar-pdf', methods=['POST'])
def exportar_pdf_dashboard():
    """Exportar reporte completo a PDF con gráficos"""
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib import colors
        from reportlab.lib.units import inch
        from io import BytesIO
        import matplotlib.pyplot as plt
        import matplotlib
        matplotlib.use('Agg')  # Backend sin GUI
        
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Crear PDF en memoria
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        styles = getSampleStyleSheet()
        story = []
        
        # Título
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            spaceAfter=30,
            textColor=colors.HexColor('#8b0000')
        )
        story.append(Paragraph('Reporte de Inventario y Ventas', title_style))
        story.append(Paragraph(f'Generado el {datetime.now().strftime("%d/%m/%Y %H:%M")}', styles['Normal']))
        story.append(Spacer(1, 20))
        
        # Estadísticas generales
        cursor.execute('''
            SELECT 
                COUNT(*) as pedidos,
                COALESCE(SUM(total), 0) as ingresos,
                COUNT(DISTINCT customer_email) as clientes
            FROM pedidos
        ''')
        stats = cursor.fetchone()
        
        story.append(Paragraph('Resumen Ejecutivo', styles['Heading2']))
        resumen_data = [
            ['Métrica', 'Valor'],
            ['Total Pedidos', str(stats[0])],
            ['Ingresos Totales', f'${stats[1]:,.0f}'],
            ['Clientes Únicos', str(stats[2])]
        ]
        
        resumen_table = Table(resumen_data)
        resumen_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#8b0000')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        
        story.append(resumen_table)
        story.append(Spacer(1, 20))
        
        # Productos con stock bajo
        cursor.execute('''
            SELECT 
                p.codigo,
                p.nombre,
                COALESCE((
                    SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id
                ) - (
                    SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id
                ), 0) as stock_actual,
                p.stock_minimo
            FROM inventario_productos p
            WHERE p.activo = 1
            HAVING stock_actual <= p.stock_minimo
            ORDER BY stock_actual ASC
            LIMIT 10
        ''')
        stock_bajo = cursor.fetchall()
        
        if stock_bajo:
            story.append(Paragraph('Productos con Stock Bajo', styles['Heading2']))
            stock_data = [['Código', 'Producto', 'Stock Actual', 'Stock Mínimo']]
            for row in stock_bajo:
                stock_data.append([row[0], row[1], str(row[2]), str(row[3])])
            
            stock_table = Table(stock_data)
            stock_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#dc3545')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BACKGROUND', (0, 1), (-1, -1), colors.lightgrey),
                ('GRID', (0, 0), (-1, -1), 1, colors.black)
            ]))
            
            story.append(stock_table)
        
        conn.close()
        
        # Construir PDF
        doc.build(story)
        buffer.seek(0)
        
        return send_file(
            buffer,
            mimetype='application/pdf',
            as_attachment=True,
            download_name=f'reporte_dashboard_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pdf'
        )
        
    except ImportError as import_error:
        return jsonify({
            'success': False,
            'error': f'Bibliotecas faltantes: {str(import_error)}. Instala: pip install matplotlib pandas'
        }), 500
    except Exception as e:
        print(f"Error exportando PDF: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Error generando PDF'
        }), 500

def crear_datos_ejemplo():
    """Crear datos de ejemplo para el dashboard"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Crear productos de ejemplo
        productos_ejemplo = [
            ('AGU001', 'Aguardiente Antioqueño 750ml', 'aguardientes', '750ml', 15000, 22000, 10),
            ('CER001', 'Cerveza Corona 355ml', 'cervezas', '355ml', 2500, 4000, 20),
            ('WHI001', 'Whisky Johnnie Walker Red', 'whiskys', '750ml', 85000, 120000, 5),
            ('CER002', 'Cerveza Aguila 330ml', 'cervezas', '330ml', 2200, 3500, 25),
            ('AGU002', 'Aguardiente Nectar 750ml', 'aguardientes', '750ml', 16000, 23000, 8)
        ]
        
        for producto in productos_ejemplo:
            cursor.execute('''
                INSERT OR IGNORE INTO inventario_productos (
                    codigo, nombre, categoria, presentacion, precio_compra, 
                    precio_venta, stock_minimo, activo, fecha_creacion
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
            ''', (*producto, datetime.now().isoformat()))
        
        # Crear entradas de ejemplo
        cursor.execute('SELECT id FROM inventario_productos LIMIT 5')
        productos_ids = [row[0] for row in cursor.fetchall()]
        
        for i, producto_id in enumerate(productos_ids):
            # Entradas del mes pasado
            fecha_entrada = (datetime.now() - timedelta(days=30-i*5)).isoformat()
            cursor.execute('''
                INSERT OR IGNORE INTO inventario_entradas (
                    producto_id, cantidad, precio_unitario, proveedor,
                    numero_factura, fecha_entrada, observaciones
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (
                producto_id, 50 + i*10, 15000 + i*5000, f'Proveedor {i+1}',
                f'FAC-{1000+i}', fecha_entrada, f'Entrada inicial producto {i+1}'
            ))
        
        # Crear salidas de ejemplo (ventas)
        for i, producto_id in enumerate(productos_ids):
            for j in range(5):  # 5 ventas por producto
                fecha_salida = (datetime.now() - timedelta(days=j*3)).isoformat()
                cursor.execute('''
                    INSERT OR IGNORE INTO inventario_salidas (
                        producto_id, cantidad, tipo_salida, cliente,
                        documento, fecha_salida, observaciones
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (
                    producto_id, 2 + j, 'venta', f'Cliente {j+1}',
                    f'VEN-{2000+i*10+j}', fecha_salida, f'Venta ejemplo {j+1}'
                ))
        
        # Crear pedidos de ejemplo
        pedidos_ejemplo = [
            ('Juan Pérez', '3001234567', 'juan@email.com', 'Calle 123 #45-67', 45000),
            ('María García', '3007654321', 'maria@email.com', 'Carrera 89 #12-34', 78000),
            ('Carlos López', '3009876543', 'carlos@email.com', 'Avenida 56 #78-90', 32000),
            ('Ana Rodríguez', '3005432109', 'ana@email.com', 'Calle 45 #23-56', 67000),
            ('Luis Martínez', '3008765432', 'luis@email.com', 'Carrera 12 #34-78', 89000)
        ]
        
        for i, pedido in enumerate(pedidos_ejemplo):
            fecha_pedido = (datetime.now() - timedelta(days=i*2)).isoformat()
            items_ejemplo = f'[{{"nombre":"Producto {i+1}","cantidad":{2+i},"precio":{15000+i*5000}}}]'
            
            cursor.execute('''
                INSERT OR IGNORE INTO pedidos (
                    customer_name, customer_phone, customer_email, customer_address,
                    total, payment_method, items, timestamp, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                *pedido, 'nequi', items_ejemplo, fecha_pedido, 'completed'
            ))
        
        conn.commit()
        conn.close()
        
        print("✅ Datos de ejemplo creados para el dashboard")
        
    except Exception as e:
        print(f"Error creando datos de ejemplo: {str(e)}")

@app.route('/api/crear-datos-ejemplo', methods=['POST'])
def endpoint_crear_datos_ejemplo():
    """Endpoint para crear datos de ejemplo"""
    try:
        crear_datos_ejemplo()
        return jsonify({
            'success': True,
            'message': 'Datos de ejemplo creados exitosamente'
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

def send_order_confirmation_email(order_data):
    """Enviar correo de confirmación de pedido"""
    try:
        # Crear el mensaje de correo
        subject = f"Confirmación de Pedido #{order_data['order_id']} - Surtilicores"
        
        # Formatear los items del pedido
        items_html = ""
        for item in order_data['items']:
            items_html += f"""
            <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">{item.get('name', 'Producto')}</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">{item.get('quantity', 1)}</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${item.get('price', 0):,.0f}</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${item.get('quantity', 1) * item.get('price', 0):,.0f}</td>
            </tr>
            """
        
        # Crear el HTML del correo
        html_body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Confirmación de Pedido</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                <h1 style="color: #28a745; text-align: center; margin-bottom: 10px;">¡Pedido Confirmado!</h1>
                <p style="text-align: center; font-size: 18px; margin: 0;">Gracias por tu compra en Surtilicores</p>
            </div>
            
            <div style="background-color: white; padding: 20px; border: 1px solid #ddd; border-radius: 8px; margin-bottom: 20px;">
                <h2 style="color: #333; border-bottom: 2px solid #28a745; padding-bottom: 10px;">Información del Pedido</h2>
                <p><strong>Número de Pedido:</strong> {order_data['order_id']}</p>
                <p><strong>Fecha:</strong> {datetime.fromisoformat(order_data['timestamp']).strftime('%d/%m/%Y %H:%M')}</p>
                <p><strong>Total:</strong> ${order_data['total']:,.0f}</p>
                <p><strong>Método de Pago:</strong> {order_data['payment_method'].upper()}</p>
                <p><strong>Número Nequi:</strong> {order_data['nequi_number']}</p>
            </div>
            
            <div style="background-color: white; padding: 20px; border: 1px solid #ddd; border-radius: 8px; margin-bottom: 20px;">
                <h2 style="color: #333; border-bottom: 2px solid #28a745; padding-bottom: 10px;">Información de Entrega</h2>
                <p><strong>Nombre:</strong> {order_data['customer_name']}</p>
                <p><strong>Teléfono:</strong> {order_data['customer_phone']}</p>
                <p><strong>Email:</strong> {order_data['customer_email']}</p>
                <p><strong>Dirección:</strong> {order_data['customer_address']}</p>
                {f"<p><strong>Notas:</strong> {order_data['customer_notes']}</p>" if order_data['customer_notes'] else ""}
            </div>
            
            <div style="background-color: white; padding: 20px; border: 1px solid #ddd; border-radius: 8px; margin-bottom: 20px;">
                <h2 style="color: #333; border-bottom: 2px solid #28a745; padding-bottom: 10px;">Productos Pedidos</h2>
                <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                    <thead>
                        <tr style="background-color: #f8f9fa;">
                            <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">Producto</th>
                            <th style="padding: 12px; text-align: center; border-bottom: 2px solid #ddd;">Cantidad</th>
                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #ddd;">Precio Unit.</th>
                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #ddd;">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items_html}
                        <tr style="background-color: #f8f9fa; font-weight: bold;">
                            <td colspan="3" style="padding: 12px; text-align: right; border-top: 2px solid #28a745;">TOTAL:</td>
                            <td style="padding: 12px; text-align: right; border-top: 2px solid #28a745;">${order_data['total']:,.0f}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div style="background-color: #e9f7ef; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745;">
                <h3 style="color: #28a745; margin-top: 0;">Próximos Pasos:</h3>
                <ol style="margin: 10px 0;">
                    <li>Hemos recibido tu comprobante de pago</li>
                    <li>Verificaremos el pago en las próximas horas</li>
                    <li>Te contactaremos para coordinar la entrega</li>
                    <li>Prepararemos tu pedido para envío</li>
                </ol>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
                <p style="color: #666; font-size: 14px;">¿Tienes preguntas sobre tu pedido?</p>
                <p style="color: #666; font-size: 14px;">Contáctanos: <a href="mailto:infosurtilicoresw@gmail.com" style="color: #28a745;">infosurtilicoresw@gmail.com</a></p>
                <p style="color: #666; font-size: 12px; margin-top: 20px;">© 2024 Surtilicores - Todos los derechos reservados</p>
            </div>
        </body>
        </html>
        """
        
        # Crear y enviar el mensaje
        msg = Message(
            subject=subject,
            recipients=[order_data['customer_email']],
            html=html_body
        )
        
        mail.send(msg)
        print(f"Correo de confirmación enviado a {order_data['customer_email']}")
        
    except Exception as e:
        print(f"Error enviando correo de confirmación: {str(e)}")
        raise e

# Ruta para recuperar contraseña
@app.route('/api/verify-password', methods=['POST'])
def verify_password():
    """Verifica la contraseña actual del usuario"""
    try:
        data = request.get_json()
        email = data.get('email')
        current_password = data.get('currentPassword')
        
        if not email or not current_password:
            return jsonify({
                'success': False,
                'message': 'Email y contraseña actual son requeridos'
            }), 400
        
        # Conectar a la base de datos
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Buscar el usuario por email
        cursor.execute('SELECT * FROM usuarios WHERE email = ?', (email,))
        user = cursor.fetchone()
        
        if not user:
            conn.close()
            return jsonify({
                'success': False,
                'message': 'Usuario no encontrado'
            }), 404
        
        # Verificar la contraseña
        if bcrypt.checkpw(current_password.encode('utf-8'), user['password'].encode('utf-8')):
            conn.close()
            return jsonify({
                'success': True,
                'message': 'Contraseña verificada correctamente'
            })
        else:
            conn.close()
            return jsonify({
                'success': False,
                'message': 'Contraseña incorrecta'
            }), 401
            
    except Exception as e:
        print(f"Error al verificar contraseña: {e}")
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/change-password', methods=['POST'])
def change_password():
    """Cambia la contraseña del usuario"""
    try:
        data = request.get_json()
        email = data.get('email')
        current_password = data.get('currentPassword')
        new_password = data.get('newPassword')
        
        if not email or not current_password or not new_password:
            return jsonify({
                'success': False,
                'message': 'Todos los campos son requeridos'
            }), 400
        
        # Conectar a la base de datos
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Buscar el usuario por email
        cursor.execute('SELECT * FROM usuarios WHERE email = ?', (email,))
        user = cursor.fetchone()
        
        if not user:
            conn.close()
            return jsonify({
                'success': False,
                'message': 'Usuario no encontrado'
            }), 404
        
        # Verificar la contraseña actual
        if not bcrypt.checkpw(current_password.encode('utf-8'), user['password'].encode('utf-8')):
            conn.close()
            return jsonify({
                'success': False,
                'message': 'Contraseña actual incorrecta'
            }), 401
        
        # Encriptar la nueva contraseña
        hashed_new_password = bcrypt.hashpw(new_password.encode('utf-8'), bcrypt.gensalt())
        
        # Actualizar la contraseña en la base de datos
        cursor.execute(
            'UPDATE usuarios SET password = ? WHERE email = ?',
            (hashed_new_password.decode('utf-8'), email)
        )
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Contraseña actualizada correctamente'
        })
        
    except Exception as e:
        print(f"Error al cambiar contraseña: {e}")
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/recuperar-contraseña', methods=['POST'])
def recuperar_contraseña():
    data = request.get_json()
    
    if not data.get('email'):
        return jsonify({'error': 'El email es requerido'}), 400
    
    email_or_username = data.get('email').strip()
    
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Buscar usuario por email o username
        cursor.execute("""
            SELECT id_login, username, email FROM login 
            WHERE email = %s OR username = %s
        """, (email_or_username, email_or_username))
        
        usuario = cursor.fetchone()
        
        if not usuario:
            # Por seguridad, no revelamos si el usuario existe o no
            return jsonify({
                'success': True,
                'message': 'Si el email existe en nuestro sistema, recibirás un enlace de recuperación.'
            }), 200
        
        # Generar token seguro
        token = secrets.token_urlsafe(32)
        fecha_expiracion = datetime.now() + timedelta(hours=1)  # Token válido por 1 hora
        
        # Guardar token en base de datos (necesitamos crear tabla para tokens)
        cursor.execute("""
            INSERT INTO password_reset_tokens (user_id, email, token, expires_at, created_at, used)
            VALUES (%s, %s, %s, %s, NOW(), %s)
            ON DUPLICATE KEY UPDATE 
            token = VALUES(token), 
            expires_at = VALUES(expires_at), 
            created_at = NOW(), 
            used = 0
        """, (usuario['id_login'], usuario['email'], token, fecha_expiracion, False))
        
        conn.commit()
        
        # Enviar email con enlace de recuperación
        enviar_email_recuperacion_async(usuario['email'], usuario['username'], token)
        
        return jsonify({
            'success': True,
            'message': 'Si el email existe en nuestro sistema, recibirás un enlace de recuperación.'
        }), 200
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos en recuperar contraseña: {err}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    except Exception as e:
        print(f"Error general en recuperar contraseña: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Ruta para cambiar contraseña con token
@app.route('/api/cambiar-contraseña', methods=['POST'])
def cambiar_contraseña():
    data = request.get_json()
    
    if not data.get('token') or not data.get('password'):
        return jsonify({'error': 'Token y nueva contraseña son requeridos'}), 400
    
    token = data.get('token')
    nueva_password = data.get('password')
    
    # Validar contraseña
    if len(nueva_password) < 8:
        return jsonify({'error': 'La contraseña debe tener al menos 8 caracteres'}), 400
    
    if not re.search(r'[A-Z]', nueva_password):
        return jsonify({'error': 'La contraseña debe contener al menos una letra mayúscula'}), 400
    
    if not re.search(r'[a-z]', nueva_password):
        return jsonify({'error': 'La contraseña debe contener al menos una letra minúscula'}), 400
    
    if not re.search(r'\d', nueva_password):
        return jsonify({'error': 'La contraseña debe contener al menos un número'}), 400
    
    conn = None
    try:
        conn = pymysql.connect(**db_config)
        cursor = conn.cursor()
        
        # Verificar token válido y no usado
        cursor.execute("""
            SELECT user_id, email FROM password_reset_tokens 
            WHERE token = %s AND expires_at > NOW() AND used = 0
        """, (token,))
        
        token_data = cursor.fetchone()
        
        if not token_data:
            return jsonify({'error': 'Token inválido o expirado'}), 400
        
        # Hashear nueva contraseña
        password_hash = bcrypt.hashpw(nueva_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        # Actualizar contraseña del usuario
        cursor.execute("""
            UPDATE login SET password_hash = %s WHERE id_login = %s
        """, (password_hash, token_data['user_id']))
        
        # Marcar token como usado
        cursor.execute("""
            UPDATE password_reset_tokens SET used = 1 WHERE token = %s
        """, (token,))
        
        conn.commit()
        
        return jsonify({
            'success': True,
            'message': 'Contraseña actualizada exitosamente. Ya puedes iniciar sesión con tu nueva contraseña.'
        }), 200
        
    except pymysql.MySQLError as err:
        print(f"Error de base de datos en cambiar contraseña: {err}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    except Exception as e:
        print(f"Error general en cambiar contraseña: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
    finally:
        if conn is not None:
            try:
                cursor.close()
                conn.close()
            except Exception:
                pass

# Función para enviar email de recuperación
def enviar_email_recuperacion(email, username, token):
    """Envía un email con enlace de recuperación de contraseña"""
    try:
        reset_url = f"http://127.0.0.1:5000/fontend/cambiar-contraseña.html?token={token}"
        
        msg = Message(
            subject='Recuperación de Contraseña - SurtiLicores',
            recipients=[email]
        )
        
        msg.html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: #4ECDC4; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
                .reset-btn {{ display: inline-block; background: #4ECDC4; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }}
                .warning {{ background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }}
                .footer {{ text-align: center; margin-top: 30px; color: #666; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🔐 SurtiLicores</h1>
                </div>
                <div class="content">
                    <h2>Recuperación de Contraseña</h2>
                    <p>Hola {username},</p>
                    <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en SurtiLicores.</p>
                    
                    <div style="text-align: center;">
                        <a href="{reset_url}" class="reset-btn">Cambiar Contraseña</a>
                    </div>
                    
                    <div class="warning">
                        <strong>⚠️ Importante:</strong>
                        <ul>
                            <li>Este enlace es válido por <strong>1 hora</strong></li>
                            <li>Solo puede ser usado una vez</li>
                            <li>Si no solicitaste este cambio, ignora este correo</li>
                        </ul>
                    </div>
                    
                    <p>Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
                    <p style="word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 3px;">{reset_url}</p>
                    
                    <div class="footer">
                        <p>Gracias por usar SurtiLicores</p>
                        <p><em>Este es un correo automático, por favor no responder.</em></p>
                    </div>
                </div>
            </div>
        </body>
        </html>
        """
        
        mail.send(msg)
        print(f"Email de recuperación enviado a {email}")
        return True
        
    except Exception as e:
        print(f"Error al enviar email de recuperación a {email}: {str(e)}")
        return False

# Función para enviar email de recuperación en segundo plano
def enviar_email_recuperacion_async(email, username, token):
    """Envía email de recuperación en un hilo separado"""
    def enviar_con_contexto():
        with app.app_context():
            enviar_email_recuperacion(email, username, token)
    
    thread = threading.Thread(target=enviar_con_contexto)
    thread.daemon = True
    thread.start()

# ===== SINCRONIZACIÓN CON NUEVA ESTRUCTURA DE BASE DE DATOS =====

# Función para migrar a la nueva estructura
def migrar_estructura_bd():
    """Migrar datos existentes a la nueva estructura de base de datos"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Crear tabla de categorías si no existe
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS categoria (
                id_categoria INTEGER PRIMARY KEY,
                nombre TEXT
            )
        ''')
        
        # Insertar categorías básicas
        categorias = [
            (1, 'Whisky'),
            (2, 'Cerveza'),
            (3, 'Aguardiente')
        ]
        
        for categoria in categorias:
            cursor.execute('INSERT OR IGNORE INTO categoria (id_categoria, nombre) VALUES (?, ?)', categoria)
        
        # Crear tabla de proveedores
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS proveedores (
                id_proveedor INTEGER PRIMARY KEY AUTOINCREMENT,
                nombre TEXT NOT NULL,
                contacto TEXT,
                telefono TEXT,
                email TEXT,
                direccion TEXT,
                estado TEXT DEFAULT 'Activo',
                fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Insertar un proveedor básico para referencia
        cursor.execute('''
            INSERT OR IGNORE INTO proveedores (nombre, contacto, telefono, email, direccion)
            VALUES (?, ?, ?, ?, ?)
        ''', ('Proveedor General', 'Contacto', '3000000000', 'contacto@proveedor.com', 'Dirección'))
        
        # Crear tabla de configuración
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS configuracion (
                id_config INTEGER PRIMARY KEY AUTOINCREMENT,
                clave TEXT UNIQUE NOT NULL,
                valor TEXT NOT NULL,
                descripcion TEXT,
                fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Configuraciones iniciales
        configuraciones = [
            ('stock_minimo_global', '10', 'Stock mínimo por defecto para productos'),
            ('notificar_stock_bajo', '1', 'Activar notificaciones de stock bajo'),
            ('moneda', 'COP', 'Moneda del sistema'),
            ('iva_porcentaje', '19', 'Porcentaje de IVA'),
            ('empresa_nombre', 'Surtilicores', 'Nombre de la empresa'),
            ('empresa_nit', '900123456-7', 'NIT de la empresa'),
            ('empresa_direccion', 'Calle Principal #123-45', 'Dirección de la empresa'),
            ('empresa_telefono', '3001234567', 'Teléfono de la empresa')
        ]
        
        for config in configuraciones:
            cursor.execute('''
                INSERT OR IGNORE INTO configuracion (clave, valor, descripcion)
                VALUES (?, ?, ?)
            ''', config)
        
        # Crear tabla de promociones
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS promociones (
                id_promocion INTEGER PRIMARY KEY AUTOINCREMENT,
                nombre TEXT NOT NULL,
                descripcion TEXT,
                tipo_descuento TEXT NOT NULL,
                valor_descuento DECIMAL(10,2) NOT NULL,
                fecha_inicio DATETIME NOT NULL,
                fecha_fin DATETIME NOT NULL,
                activo INTEGER DEFAULT 1,
                aplicable_a TEXT DEFAULT 'todos',
                id_categoria INTEGER,
                id_producto INTEGER,
                cantidad_minima INTEGER DEFAULT 1,
                fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Insertar promociones de ejemplo
        promociones = [
            ('Descuento Cervezas', '15% de descuento en todas las cervezas', 'porcentaje', 15.00, 
             '2025-09-01 00:00:00', '2025-12-31 23:59:59', 1, 'categoria', 2, None, 1),
            ('Promoción Whisky Premium', '$20,000 de descuento en whiskys', 'valor_fijo', 20000.00,
             '2025-09-15 00:00:00', '2025-10-15 23:59:59', 1, 'categoria', 1, None, 1)
        ]
        
        for promocion in promociones:
            cursor.execute('''
                INSERT OR IGNORE INTO promociones (
                    nombre, descripcion, tipo_descuento, valor_descuento,
                    fecha_inicio, fecha_fin, activo, aplicable_a, id_categoria, id_producto, cantidad_minima
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', promocion)
        
        # Migrar productos existentes para incluir categoría
        cursor.execute('SELECT COUNT(*) FROM inventario_productos')
        productos_existentes = cursor.fetchone()[0]
        
        if productos_existentes > 0:
            # Actualizar productos existentes con categorías basadas en su nombre
            cursor.execute('''
                UPDATE inventario_productos 
                SET categoria = CASE 
                    WHEN LOWER(nombre) LIKE '%whisky%' OR LOWER(nombre) LIKE '%whiskey%' THEN 'whiskys'
                    WHEN LOWER(nombre) LIKE '%cerveza%' OR LOWER(nombre) LIKE '%beer%' THEN 'cervezas'
                    WHEN LOWER(nombre) LIKE '%aguardiente%' THEN 'aguardientes'
                    ELSE 'otros'
                END
                WHERE categoria IS NULL OR categoria = '' OR categoria = 'sin_categoria'
            ''')
        
        conn.commit()
        conn.close()
        
        print("✅ Migración de estructura de base de datos completada")
        
    except Exception as e:
        print(f"Error en migración: {str(e)}")

# APIs para funcionalidades esenciales del negocio

@app.route('/api/clientes-frecuentes', methods=['GET'])
def obtener_clientes_frecuentes():
    """Obtener clientes que más compran"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT customer_name, customer_email, customer_phone,
                   COUNT(*) as total_pedidos,
                   SUM(total) as total_gastado,
                   MAX(timestamp) as ultima_compra
            FROM pedidos
            WHERE status = 'completed'
            GROUP BY customer_email
            HAVING COUNT(*) >= 2
            ORDER BY total_gastado DESC
            LIMIT 10
        ''')
        
        clientes = []
        for row in cursor.fetchall():
            clientes.append({
                'nombre': row[0],
                'email': row[1],
                'telefono': row[2],
                'total_pedidos': row[3],
                'total_gastado': row[4],
                'ultima_compra': row[5]
            })
        
        conn.close()
        
        return jsonify({
            'success': True,
            'clientes_frecuentes': clientes
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/alertas-stock', methods=['GET'])
def obtener_alertas_stock():
    """Obtener productos con stock crítico"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Obtener stock mínimo de configuración
        cursor.execute('SELECT valor FROM configuracion WHERE clave = "stock_minimo_global"')
        stock_minimo_result = cursor.fetchone()
        stock_minimo = int(stock_minimo_result[0]) if stock_minimo_result else 10
        
        cursor.execute('''
            SELECT p.id, p.nombre, p.categoria, p.precio_venta,
                   COALESCE((
                       SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id
                   ) - (
                       SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id
                   ), 0) as stock_actual,
                   p.stock_minimo
            FROM inventario_productos p
            WHERE p.activo = 1
            AND COALESCE((
                SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id
            ) - (
                SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id
            ), 0) <= ?
            ORDER BY stock_actual ASC
        ''', (stock_minimo,))
        
        alertas = []
        for row in cursor.fetchall():
            nivel_alerta = 'CRÍTICO' if row[4] <= 5 else 'BAJO' if row[4] <= stock_minimo else 'NORMAL'
            alertas.append({
                'id': row[0],
                'nombre': row[1],
                'categoria': row[2],
                'precio': row[3],
                'stock_actual': row[4],
                'stock_minimo': row[5] or stock_minimo,
                'nivel_alerta': nivel_alerta
            })
        
        conn.close()
        
        return jsonify({
            'success': True,
            'alertas_stock': alertas,
            'stock_minimo_configurado': stock_minimo
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/resumen-negocio', methods=['GET'])
def obtener_resumen_negocio():
    """Obtener resumen ejecutivo del negocio"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Ventas del día
        cursor.execute('''
            SELECT COUNT(*), COALESCE(SUM(total), 0)
            FROM pedidos
            WHERE DATE(timestamp) = DATE('now') AND status = 'completed'
        ''')
        ventas_hoy = cursor.fetchone()
        
        # Ventas del mes
        cursor.execute('''
            SELECT COUNT(*), COALESCE(SUM(total), 0)
            FROM pedidos
            WHERE strftime('%Y-%m', timestamp) = strftime('%Y-%m', 'now') AND status = 'completed'
        ''')
        ventas_mes = cursor.fetchone()
        
        # Producto más vendido del mes
        cursor.execute('''
            SELECT p.nombre, SUM(s.cantidad) as total_vendido
            FROM inventario_productos p
            JOIN inventario_salidas s ON p.id = s.producto_id
            WHERE s.tipo_salida = 'venta'
            AND strftime('%Y-%m', s.fecha_salida) = strftime('%Y-%m', 'now')
            GROUP BY p.id
            ORDER BY total_vendido DESC
            LIMIT 1
        ''')
        producto_top = cursor.fetchone()
        
        # Stock crítico
        cursor.execute('''
            SELECT COUNT(*)
            FROM inventario_productos p
            WHERE p.activo = 1
            AND COALESCE((
                SELECT SUM(cantidad) FROM inventario_entradas WHERE producto_id = p.id
            ) - (
                SELECT SUM(cantidad) FROM inventario_salidas WHERE producto_id = p.id
            ), 0) <= 10
        ''')
        productos_stock_bajo = cursor.fetchone()[0]
        
        conn.close()
        
        return jsonify({
            'success': True,
            'resumen': {
                'ventas_hoy': {
                    'cantidad': ventas_hoy[0],
                    'total': ventas_hoy[1]
                },
                'ventas_mes': {
                    'cantidad': ventas_mes[0],
                    'total': ventas_mes[1]
                },
                'producto_mas_vendido': {
                    'nombre': producto_top[0] if producto_top else 'N/A',
                    'cantidad': producto_top[1] if producto_top else 0
                },
                'productos_stock_bajo': productos_stock_bajo
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/configuracion', methods=['GET'])
def obtener_configuracion():
    """Obtener configuración del sistema"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        cursor.execute('SELECT clave, valor, descripcion FROM configuracion')
        
        configuracion = {}
        for row in cursor.fetchall():
            configuracion[row[0]] = {
                'valor': row[1],
                'descripcion': row[2]
            }
        
        conn.close()
        
        return jsonify({
            'success': True,
            'configuracion': configuracion
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/promociones', methods=['GET'])
def obtener_promociones():
    """Obtener promociones activas"""
    try:
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT p.id_promocion, p.nombre, p.descripcion, p.tipo_descuento,
                   p.valor_descuento, p.fecha_inicio, p.fecha_fin, p.aplicable_a,
                   c.nombre as categoria_nombre
            FROM promociones p
            LEFT JOIN categoria c ON p.id_categoria = c.id_categoria
            WHERE p.activo = 1 AND datetime('now') BETWEEN p.fecha_inicio AND p.fecha_fin
            ORDER BY p.fecha_creacion DESC
        ''')
        
        promociones = []
        for row in cursor.fetchall():
            promociones.append({
                'id': row[0],
                'nombre': row[1],
                'descripcion': row[2],
                'tipo_descuento': row[3],
                'valor_descuento': row[4],
                'fecha_inicio': row[5],
                'fecha_fin': row[6],
                'aplicable_a': row[7],
                'categoria_nombre': row[8]
            })
        
        conn.close()
        
        return jsonify({
            'success': True,
            'promociones': promociones
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# API para sincronizar datos del dashboard
@app.route('/api/sincronizar-datos', methods=['POST'])
def sincronizar_datos():
    """Sincronizar todos los datos del sistema"""
    try:
        # Ejecutar migración de estructura
        migrar_estructura_bd()
        
        # Actualizar estadísticas del dashboard
        conn = get_sqlite_connection()
        cursor = conn.cursor()
        
        # Verificar y crear datos de ejemplo si no existen
        cursor.execute('SELECT COUNT(*) FROM pedidos')
        pedidos_count = cursor.fetchone()[0]
        
        if pedidos_count == 0:
            crear_datos_ejemplo()
        
        # Actualizar categorías de productos existentes
        cursor.execute('''
            UPDATE inventario_productos 
            SET categoria = CASE 
                WHEN LOWER(nombre) LIKE '%whisky%' OR LOWER(nombre) LIKE '%whiskey%' THEN 'whiskys'
                WHEN LOWER(nombre) LIKE '%cerveza%' OR LOWER(nombre) LIKE '%beer%' THEN 'cervezas'
                WHEN LOWER(nombre) LIKE '%aguardiente%' THEN 'aguardientes'
                ELSE 'otros'
            END
            WHERE categoria IS NULL OR categoria = '' OR categoria = 'sin_categoria'
        ''')
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Datos sincronizados exitosamente',
            'timestamp': datetime.now().isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# Ejecutar el servidor
if __name__ == '__main__':
    # Ejecutar migración al iniciar
    migrar_estructura_bd()
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
