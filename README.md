# API de Inventario

## Características
- **Autenticación de Usuarios**: Registro, Inicio de Sesión, Cierre de Sesión, Recuperación de Contraseña (Olvido/Restablecimiento).
- **Gestión de Productos**: Operaciones CRUD con validación de propiedad (solo el creador puede editar/eliminar).
- **Seguridad**: Rotación de Refresh Tokens, hasheo de contraseñas con BCrypt.
- **Infraestructura**: Entorno Dockerizado con configuración centralizada.

## Requisitos Previos
- Node.js 20+
- Docker y Docker Compose
- MySQL (si se ejecuta localmente sin Docker)

## Configuración

1. Copia el archivo de entorno de ejemplo:
   ```bash
   cp .env.example .env
   ```
2. Actualiza `.env` con tus credenciales seguras.

## Ejecución de la Aplicación

### Usando Docker Compose (Recomendado)
Este método iniciará la aplicación, la base de datos MySQL y **ejecutará automáticamente las migraciones** para crear las tablas necesarias.

1. Iniciar los servicios:
   ```bash
   docker-compose up --build -d
   ```
   > **Nota sobre la Base de Datos:** El contenedor de la API está configurado para ejecutar `npx sequelize-cli db:migrate` antes de iniciar el servidor. Esto asegura que la estructura de la base de datos esté siempre sincronizada.

2. La API estará disponible en `http://localhost:3000`.

Para detener los servicios:
```bash
docker-compose down
```

### Ejecución Local

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Iniciar MySQL y asegurar que exista una base de datos llamada `inventory`.
3. Actualizar `DB_URI` en el archivo `.env` para apuntar a tu instancia local de MySQL.
4. Ejecutar las migraciones manualmente para crear las tablas:
   ```bash
   npx sequelize-cli db:migrate
   ```
5. Iniciar la aplicación para desarrollo:
   ```bash
   npm run dev
   ```

## Flujo de Recuperación de Contraseña

El sistema de recuperación de contraseña simula el envío de un correo electrónico.

1. Llama al endpoint de **Olvido de Contraseña** con tu correo.
2. El servidor generará un token de restablecimiento y **lo imprimirá en la consola** (logs del servidor), simulando el servicio de email.
   - Busca en los logs algo como: `[MOCK EMAIL] Reset Token for <email>: <token>` o en la tabla `users` donde se guarda en la columna `resetPasswordToken` que se definio para fines practicos.
3. Usa ese token en el endpoint de **Restablecer Contraseña** para definir una nueva clave.

## Testing

### Pruebas Unitarias
Ejecutar las pruebas con Jest:
```bash
npm test
```

## Documentación de Endpoints

Puedes interactuar con la API usando Curl, Postman o cualquier cliente HTTP.

### Autenticación

#### Registro de Usuario
**POST** `/api/auth/register`
```json
{
  "email": "usuario@ejemplo.com",
  "password": "password123",
  "name": "Juan Perez"
}
```

#### Iniciar Sesión (Login)
**POST** `/api/auth/login`
```json
{
  "email": "usuario@ejemplo.com",
  "password": "password123"
}
```
**Respuesta:** Retorna `accessToken` y `refreshToken`.

#### Cerrar Sesión (Logout)
**POST** `/api/auth/logout`
**Headers:** `Authorization: Bearer <ACCESS_TOKEN>`
```json
{
  "refreshToken": "<REFRESH_TOKEN>"
}
```

#### Refrescar Token
Obtener un nuevo access token usando el refresh token.
**POST** `/api/auth/refreshToken`
```json
{
  "refreshToken": "<REFRESH_TOKEN>"
}
```

#### Olvido de Contraseña
Solicitar un token para restablecer la contraseña.
**POST** `/api/auth/forgot-password`
```json
{
  "email": "usuario@ejemplo.com"
}
```
**Nota:** Revisa los logs del servidor para ver el token generado o en la tabla `users` en la columna `resetPasswordToken`.

#### Restablecer Contraseña
Usar el token recibido para cambiar la contraseña.
**POST** `/api/auth/reset-password`
```json
{
  "token": "<RESET_TOKEN>",
  "newPassword": "nuevaPassword123"
}
```

### Productos (Protegido)
Todos los endpoints de productos requieren el header `Authorization: Bearer <ACCESS_TOKEN>`.

#### Crear Producto
**POST** `/api/products`
```json
{
  "name": "Laptop",
  "price": 999.99,
  "stock": 50
}
```

#### Listar Productos
**GET** `/api/products`

Retorna los productos que pertenecen al usuario autenticado.

```json
[
    {
        "id": 1,
        "name": "Laptop",
        "price": "999.99",
        "stock": 200,
        "userId": 1,
        "createdAt": "2026-02-16T06:24:02.000Z",
        "updatedAt": "2026-02-16T06:24:02.000Z"
    }
]
```

#### Obtener Producto
**GET** `/api/products/:id`

#### Actualizar Producto
**PUT** `/api/products/:id`
```json
{
  "price": 899.99,
  "stock": 45
}
```

#### Eliminar Producto
**DELETE** `/api/products/:id`
