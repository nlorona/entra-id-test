# Plan de Implementación: Login y Perfil de Usuario (Tailwind CSS v4 + Arquitectura preparada para Entra ID)

## Descripción del Objetivo

Construir una aplicación web base sobre el proyecto actual de **React 19 + Vite 8** (`entra-id-test`) estilizada con **Tailwind CSS v4** que implemente:

1. **Inicio de sesión (`/login`)** mediante un proveedor de autenticación **local/simulado** con correo y contraseña, diseñado detrás de una capa de servicio desacoplada (`src/auth/`) para facilitar la futura migración a **Microsoft Entra ID (MSAL)** sin reescribir las vistas.
2. **Rutas reales y protegidas** usando `react-router-dom` (`/login` y `/profile`), evitando el acceso a `/profile` sin sesión activa y redirigiendo automáticamente a `/profile` si el usuario ya inició sesión.
3. **Página de perfil post-login (`/profile`)** que muestre:
   - Información general del usuario (avatar con iniciales, nombre, correo, rol/puesto, departamento, organización e identificador).
   - Un **visor técnico de sesión y claims** (en formato tabla y JSON crudo con botón de copiar), modelado con claims estándar OIDC / Entra ID (`oid`, `tid`, `sub`, `preferred_username`, `roles`, `iat`, `exp`, `iss`).
   - Un botón visible de **Cerrar sesión** que limpia el estado/almacenamiento y redirige a `/login`.

### Flujo de Navegación y Autenticación

```mermaid
flowchart LR
    Root["/ o ruta desconocida"] --> Check{"¿Sesión activa?"}
    Check -- "No" --> Login["/login (LoginPage)"]
    Check -- "Sí" --> Profile["/profile (ProtectedRoute → ProfilePage)"]
    Login -- "signIn() válido" --> AuthCtx["AuthProvider + sessionStorage"]
    AuthCtx --> Profile
    Profile -- "Cerrar sesión (signOut)" --> Clear["Limpiar AuthProvider y sessionStorage"]
    Clear --> Login
```

---

## Revisión Requerida por el Usuario

> [!IMPORTANT]
> **Dependencias nuevas:**
> - `react-router-dom` (`pnpm add react-router-dom`) para el enrutamiento y rutas protegidas.
> - `tailwindcss` y `@tailwindcss/vite` (`pnpm add -D tailwindcss @tailwindcss/vite`, versión 4.x con soporte nativo para Vite 8).
> - Se eliminará `src/App.css` de la plantilla inicial ya que los estilos de componentes y páginas se aplicarán mediante utilidades de Tailwind CSS (incluyendo variantes `dark:` para modo oscuro automático).

> [!NOTE]
> **Persistencia de sesión y credenciales de prueba:**
> - La sesión se almacenará en `sessionStorage` (mismo comportamiento por defecto que MSAL en SPAs), por lo que recargar `/profile` mantiene la sesión activa y pulsar **Cerrar sesión** (o cerrar la pestaña) la elimina.
> - Se incluirán 2 cuentas de demostración con botones de autocompletado en `/login` (`admin@demo.local` y `ana.garcia@demo.local`, contraseña `Demo1234!`). Además, cualquier correo con formato válido y contraseña de al menos 6 caracteres podrá iniciar sesión generando un perfil simulado, mientras que usar un correo de prueba con contraseña incorrecta mostrará un error de credenciales para facilitar pruebas de validación.

---

## Cambios Propuestos

### 1. Dependencias, Tailwind CSS v4 y Metadatos Base

Se instalan las dependencias necesarias, se registra el plugin oficial `@tailwindcss/vite` en Vite 8 y se actualiza el documento HTML.

#### [MODIFY] [package.json](./package.json)
- Instalar dependencias:
  - `pnpm add react-router-dom`
  - `pnpm add -D tailwindcss @tailwindcss/vite`

#### [MODIFY] [vite.config.js](./vite.config.js)
- Registrar el plugin `tailwindcss()` junto a `react()`:
```js
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
})
```

#### [MODIFY] [index.html](./index.html)
- Cambiar `<html lang="en">` a `<html lang="es">` y actualizar `<title>` a `Entra ID Test — Acceso y Perfil`.

#### [MODIFY] [src/index.css](./src/index.css)
- Reemplazar los estilos de la plantilla inicial de Vite por la entrada de Tailwind CSS v4 y estilos base mínimos:
```css
@import "tailwindcss";

@layer base {
  :root {
    color-scheme: light dark;
  }

  body {
    @apply min-h-screen bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100;
  }
}
```

#### [DELETE] [src/App.css](./src/App.css)
- Eliminar la hoja de estilos de la plantilla inicial de Vite, reemplazada completamente por clases utilitarias de Tailwind.

---

### 2. Capa de Autenticación Desacoplada (`src/auth/`)

Separamos la lógica de autenticación en tres archivos para cumplir con el principio de responsabilidad única, facilitar la futura integración de `@azure/msal-browser` / `@azure/msal-react` y respetar las reglas de `eslint-plugin-react-refresh` (archivos `.jsx` exportan solo componentes).

```mermaid
classDiagram
    class authService {
        +DEMO_ACCOUNTS: Array
        +getStoredSession() Session | null
        +signIn(credentials) Promise~Session~
        +signOut() Promise~void~
    }
    class AuthContext {
        +user: UserProfile | null
        +claims: Record | null
        +provider: string
        +isAuthenticated: boolean
        +isLoading: boolean
        +signIn(credentials) Promise~Session~
        +signOut() Promise~void~
    }
    class AuthProvider {
        +children: ReactNode
    }
    AuthProvider --> authService : usa adaptador
    AuthProvider --> AuthContext : provee estado
```

#### [NEW] `src/auth/authService.js`
Adaptador de autenticación local (`mock-local`) con contrato intercambiable por Entra ID:
- Define `DEMO_ACCOUNTS` con perfiles completos (nombre, correo, rol, puesto, departamento, organización, `oid`, `tid`, `roles`).
- `signIn({ email, password })`: valida formato de correo y contraseña (mínimo 6 caracteres; valida contraseña exacta para las cuentas demo), simula una breve latencia asíncrona (~350 ms) y genera un objeto `session` con:
  - `provider`: `'mock-local'`
  - `user`: `{ id, name, email, jobTitle, department, organization, roles }`
  - `claims`: claims con estructura OIDC / Entra ID (`iss`, `sub`, `oid`, `tid`, `name`, `preferred_username`, `email`, `roles`, `iat`, `exp`, `auth_time`, `ver`)
- Persiste la sesión bajo la clave `entra_id_test_session` en `sessionStorage`.
- `getStoredSession()`: recupera y valida la sesión (verificando que `exp` no haya vencido).
- `signOut()`: elimina la sesión de `sessionStorage`.

#### [NEW] `src/auth/AuthContext.js`
- Crea `AuthContext` con `createContext(null)`.
- Exporta el hook `useAuth()` que verifica que se invoque dentro de `<AuthProvider>`.

#### [NEW] `src/auth/AuthProvider.jsx`
- Inicializa el estado de sesión leyendo `getStoredSession()`.
- Expone `user`, `claims`, `provider`, `isAuthenticated`, `isLoading`, `signIn` y `signOut` a través de `AuthContext.Provider`.

---

### 3. Protección de Rutas y Enrutamiento

#### [NEW] `src/components/ProtectedRoute.jsx`
- Consume `useAuth()`.
- Si `!isAuthenticated`, redirige con `<Navigate to="/login" replace state={{ from: location }} />`.
- Si está autenticado, renderiza `<Outlet />`.

#### [MODIFY] [src/main.jsx](./src/main.jsx)
- Envolver `<App />` con `<BrowserRouter>` y `<AuthProvider>`:
```jsx
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
```

#### [MODIFY] [src/App.jsx](./src/App.jsx)
- Reemplazar la plantilla inicial de Vite por la definición de rutas:
  - `/login` → `<LoginPage />`
  - `/profile` (protegida con `<ProtectedRoute />`) → `<ProfilePage />`
  - `/` y `*` → `<Navigate to="/profile" replace />`

---

### 4. Páginas y Componentes de Interfaz con Tailwind CSS (`src/pages/` y `src/components/`)

#### [NEW] `src/pages/LoginPage.jsx`
- Si `isAuthenticated` es `true`, redirige automáticamente a `/profile` (o a `location.state?.from?.pathname`).
- Estilizado con Tailwind (layout centrado `min-h-screen`, tarjeta con bordes sutiles, sombras y soporte `dark:`):
  - Cabecera limpia con insignia de estado (`Modo local · Listo para Entra ID`).
  - Formulario accesible (`<form noValidate>`) con campos de **Correo electrónico** y **Contraseña** (con botón para mostrar/ocultar contraseña).
  - Manejo de errores de validación/autenticación mediante un aviso claro con `role="alert"`.
  - Botón **Iniciar sesión** con estado de carga deshabilitado (`Iniciando sesión...`).
  - Panel discreto de **Cuentas de prueba** que permite autocompletar las credenciales con un clic.

#### [NEW] `src/components/ClaimsInspector.jsx`
- Componente reutilizable con utilidades Tailwind para inspeccionar los claims/datos técnicos de la sesión:
  - Selector de vista tipo tabs: **Tabla de claims** (nombre del claim, descripción breve en español y valor formateado) vs. **JSON crudo**.
  - Botón **Copiar JSON** con confirmación visual temporal (`Copiado`).
  - Formateo legible de timestamps Unix (`iat`, `exp`, `auth_time`) junto al valor original.

#### [NEW] `src/pages/ProfilePage.jsx`
- Estructura de página post-login con layout responsivo Tailwind:
  - **Barra superior (`header` sticky)**: nombre de la app, badge del proveedor activo (`Proveedor: mock-local`) y botón destacado **Cerrar sesión** que llama a `signOut()` y navega a `/login`.
  - **Tarjeta de resumen del perfil**: avatar circular con iniciales calculadas desde el nombre, nombre completo, correo, puesto/departamento y badge de sesión activa.
  - **Tarjeta de detalles de cuenta**: cuadrícula responsiva (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`) con Nombre, Correo, Rol(es), Puesto, Departamento, Organización, Object ID (`oid`), Tenant ID (`tid`) y vigencia de la sesión.
  - **Tarjeta de visor técnico**: integra `<ClaimsInspector claims={claims} provider={provider} />`.

---

## Plan de Verificación

### Pruebas Automatizadas / Comprobaciones por CLI
Una vez implementado el código, se ejecutarán los siguientes comandos en la raíz del proyecto:
1. **Linting (ESLint 10 + React Hooks + React Refresh):**
   ```bash
   pnpm run lint
   ```
   Debe finalizar sin errores ni advertencias.
2. **Build de producción (Vite 8 + `@tailwindcss/vite`):**
   ```bash
   pnpm run build
   ```
   Debe compilar correctamente en `dist/` generando el CSS de Tailwind sin errores.

### Verificación Manual
Iniciar el servidor de desarrollo con `pnpm run dev` y comprobar los siguientes flujos en el navegador:
1. **Protección de ruta sin sesión:** Navegar a `/` o `/profile` sin sesión activa y confirmar redirección automática a `/login`.
2. **Validación de formulario:** Intentar enviar vacío, con correo inválido o contraseña incorrecta para una cuenta demo; verificar que aparezca el mensaje de error y no se inicie sesión.
3. **Inicio de sesión exitoso:** Usar un botón de cuenta de prueba (o escribir credenciales válidas) y pulsar **Iniciar sesión**; confirmar redirección a `/profile`.
4. **Estilos Tailwind y responsividad:** Verificar renderizado correcto de tarjetas, estados de foco/hover y vista adaptable tanto en escritorio como en móvil.
5. **Contenido del perfil y claims:** Verificar que se muestren los datos del usuario, el avatar con iniciales, la vista de **Tabla de claims**, el cambio a **JSON crudo** y el botón **Copiar JSON**.
6. **Persistencia al recargar:** Recargar la página en `/profile` (`Cmd+R` / `F5`) y confirmar que la sesión se mantiene activa.
7. **Cierre de sesión:** Pulsar **Cerrar sesión**, confirmar redirección a `/login` y verificar que navegar de nuevo a `/profile` vuelve a bloquear el acceso redirigiendo a `/login`.
