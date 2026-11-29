# Punto Fitness

Crea un proyecto nuevo llamado «Punto Fitness»: una tienda de suplementos en español para Nicaragua. Adjunto el prototipo de Stitch (ZIP con 12 pantallas móvil/escritorio, README.md, DESIGN.md, CONFIGURACION.md, products.json y navegación) y el logo oficial PNG. Examina ambos archivos primero y usa el logo exacto como imagen, sin redibujarlo. El trabajo ya realizado es la base de diseño y flujo, pero los HTML son prototipos: conviértelos en UNA aplicación TypeScript/React responsive y funcional, con componentes, rutas y datos compartidos. No apiles pantallas HTML aisladas.

Fidelidad visual: negro casi puro #0e0e12, superficies #18181f, violeta #8b5cf6, bordes #272732, blanco, amarillo mínimo reservado a detalles del logo; Montserrat para títulos, Plus Jakarta Sans para cuerpo; composición limpia y poco saturada. Nunca emojis: iconos SVG coherentes tipo Lucide. Conservar logo PF circular negro/morado sin «Nicaragua» ni eslogan. Inspiración de organización y microinteracciones en nicamuscle.com/#/suplementos, pero identidad propia. Lee DESIGN.md como especificación. Accesibilidad de teclado/táctil y prefers-reduced-motion.

Implementa rutas y navegación real para Inicio, Catálogo, Detalle de producto, Carrito, Revisar pedido y Contacto/Ayuda, con adaptación móvil y escritorio. Cabecera compacta; página de inicio breve; banda horizontal continua de marcas que pueda pausarse y configurarse; catálogo con búsqueda, categorías/subtipos, ordenar y paginación NUMÉRICA después del filtrado (no «cargar más»); dos columnas de productos en móvil y cuatro en escritorio; detalle con variantes/presentación, cantidad y agregar; carrito con cantidad, quitar, subtotales y total consistente al cambiar ruta/recargar; revisión de pedido con formulario validado, resumen, método de contacto. Envío por coordinar hasta que exista tarifa real. Contacto con espacios configurables para WhatsApp, Instagram, Facebook, TikTok y correo, y espacio para futura integración de chatbot marcado «Próximamente», sin fingir respuestas.

Usa el backend predeterminado de Lovable (Lovable Cloud/Supabase si está disponible) para persistir catálogo, categorías, marcas, variantes/inventario, configuración de canales y pedidos. Prepara esquema/migraciones y seguridad apropiada; lectura pública solo de productos publicados, administración protegida para editar catálogo, marcas, imágenes, contactos y estado de pedidos. Un comprador debe poder armar el carrito y revisar el pedido sin una cuenta; persiste carrito localmente con versión y validación y no almacenes datos personales del formulario en localStorage. Cuando se confirme el pedido, guarda cabecera e ítems en la base de datos con precios del servidor y devuelve identificador; jamás muestres «pedido enviado» si no hubo confirmación. Si no hay backend conectado, deja el pedido en revisión/copiar resumen y explica esa limitación en interfaz. No integres pagos ficticios.

Los ocho productos y precios de products.json son SOLO contenido de diseño no verificado: se pueden usar como demostración visual marcada claramente «Vista previa», pero no publicarlos como inventario real ni prometer disponibilidad. No inventes marcas, teléfonos, redes, garantías, tiempos de entrega ni bancos. Los canales sin configurar deben decir «Pendiente de configurar» y no abrir enlaces falsos. Manten el contenido comercial administrable. En pie de página, páginas de Políticas, Términos y Privacidad como borradores claramente identificados, sin textos jurídicos ficticios.

Interacciones: menú y drawer de carrito con overlay, Escape, foco manejado, cierre externo y scroll bloqueado; tarjetas con hover sutil, revelado discreto, banda con pausa visible. No newsletter ni filas de tarjetas redundantes de beneficios. Si debes dividir el trabajo en etapas, empieza dejando el recorrido completo funcionando y después termina administración y backend. Al final indica qué está conectado de verdad, qué está pendiente de datos del propietario y valida navegación, búsqueda/filtros/paginación, carrito/totales y pedido. No publiques el sitio en producción; genera vista previa.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/275528b6-f894-4b33-9d3d-12efc25479b3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
