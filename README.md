# Punto Fitness Nicaragua

Tienda en línea de suplementos deportivos para Nicaragua. El sitio permite explorar el catálogo, elegir presentaciones y registrar pedidos en córdobas nicaragüenses (NIO).

**Tienda:** [puntofitnessnic.com](https://puntofitnessnic.com/)

## Funcionalidades

- **Catálogo:** búsqueda y filtros, fichas de producto y variantes por presentación.
- **Carrito y combos:** selección de cantidades, consulta de totales y combos activos que se pueden agregar al carrito.
- **Pedidos:** registro con cuenta o como invitado. El sitio no cobra en línea; el equipo de la tienda coordina el pago y la entrega después del registro.
- **Administración:** gestión de productos, marcas, categorías, imágenes, combos, códigos de descuento y pedidos desde un panel con acceso restringido.
- **Integración con Meta:** generación de un feed CSV de productos publicados y variantes activas para Commerce Manager.

## Tecnología

- **Aplicación:** React, TypeScript y TanStack Start, con estilos de Tailwind CSS y compilación mediante Vite.
- **Backend:** Supabase para base de datos, autenticación y almacenamiento.
- **Desarrollo y publicación:** repositorio en GitHub y proyecto conectado a Lovable.

## Desarrollo local

El repositorio incluye un archivo de bloqueo de Bun. Con Bun instalado:

```sh
git clone https://github.com/maltezmarcelo43-debug/punto-fitness.git
cd punto-fitness
bun install --frozen-lockfile
```

Para ejecutar los flujos que usan el backend, configurá un proyecto Supabase de desarrollo. Definí `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` para el cliente. El servidor también admite `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`; las operaciones administrativas del servidor requieren `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. La clave de servicio debe quedar exclusivamente en el servidor: no la incluyás en variables `VITE_*` ni la subás al repositorio.

```sh
bun run dev     # Iniciar el servidor local
bun run test    # Ejecutar las pruebas
bun run lint    # Revisar el código con ESLint
bun run build   # Compilar para producción
```

## Estructura del repositorio

| Ruta | Contenido |
| --- | --- |
| `src/routes/` | Páginas de la tienda, flujo de pedido, panel administrativo y endpoints. |
| `src/components/` | Componentes de la tienda, la cuenta y el panel. |
| `src/lib/` | Lógica del catálogo, carrito, combos y pedidos. |
| `src/integrations/supabase/` | Clientes y tipos de Supabase. |
| `public/` | Imágenes y demás recursos estáticos. |
