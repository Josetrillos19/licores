import sqlite3

# Conectar a la base de datos
conn = sqlite3.connect('surtilicores.db')
cursor = conn.cursor()

# Verificar productos existentes
print("Productos en inventario_productos (últimos 3):")
cursor.execute("SELECT id, codigo, nombre, precio_venta, stock_minimo FROM inventario_productos ORDER BY id DESC LIMIT 3;")
productos = cursor.fetchall()

for producto in productos:
    print(f"ID: {producto[0]}, Código: {producto[1]}, Nombre: {producto[2]}, Precio: {producto[3]}, Stock Min: {producto[4]}")

print(f"\nTotal de productos en la base de datos:")
cursor.execute("SELECT COUNT(*) FROM inventario_productos;")
total = cursor.fetchone()[0]
print(f"Total: {total}")

conn.close()