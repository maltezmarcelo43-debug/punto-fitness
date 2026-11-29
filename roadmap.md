# Banda de marcas
- [x] Persistir tamaño 80–220% por marca y añadir ajuste con vista previa fiel; guardado y conservación de referencias cubiertos por pruebas.
- [x] ON 220%, Dragon 180%, USN 220%, Metabolic/EC 100%; 40 logos cargados, pausa/bucle y movimiento reducido verificados a 360px/1440px; 92 pruebas y compilación/tipos automáticos correctos, sin publicar.
- [ ] Guardado real desde una sesión administradora: bloqueado porque no hay cuenta disponible para la sesión del solicitante; control real probado aislado con Playwright y guardado cubierto con mocks, sin crear usuarios ni modificar roles.

# Cuenta y direcciones
- [x] Barra móvil exactamente Inicio / Explorar / Cuenta; retirar favoritos sin borrar almacenamiento existente.
- [x] Cuenta invitada y autenticada, registro y recuperación; direcciones privadas con límite y predeterminada; selección en pedido.
- [x] Validar permisos SQL y denegación anónima real, 86 pruebas y recorridos invitado a 360px/escritorio; compilación/tipos automáticos correctos; preservar admin y productos, no publicar.
- [ ] Validación autenticada real de login, recuperación por correo, dirección CRUD/aislamiento entre cuentas y selección en checkout: bloqueada por falta de una cuenta disponible para la sesión del solicitante; cubierta con mocks, sin crear usuarios ni modificar roles.

# Limpieza pública
- [x] Servir exclusivamente productos publicados, retirar demos y mensajes pendientes, y resolver artículos guardados sin fotos/precios obsoletos.
- [x] Retirar asistente y recomendaciones públicas, redirigir la ruta antigua y sustituir el tercer destino móvil por Favoritos.
- [x] Validar estados vacíos, navegación, contactos y compra sin publicados a 360px/escritorio; 70 pruebas, compilación automática correcta, sin publicar ni cambiar datos.

# Pie de página compacto
- [x] Compactar el pie y Marcas vacía, retirar enlaces legales de borrador y mostrar solo canales validados.
- [x] Verificar 360/390px y escritorio, acceso táctil de 44px, 33 pruebas y comprobaciones automáticas correctas; sin publicar.

# Recomendaciones del catálogo
- [x] Confirmar y retirar únicamente cinco fotos de prueba sin referencias mediante Storage API; contenido idéntico al archivo sintético y bucket vacío verificados.
- [x] Corregir actualizaciones asíncronas de fotos en productos, marcas e inicio y probar que conservan otros campos, incluidas subidas de galería concurrentes.
- [x] Cerrar validación sin crear usuarios ni alterar roles; inspeccionar políticas y probar denegaciones con mocks y acceso público.
- [x] Medios privados con subida administradora y entrega pública condicionada; quitar referencias conservando archivos compartidos.
- [x] Panel adaptable con resumen, edición de productos y marcas, validación y duplicación.
- [x] Personalización persistente de inicio, destacados y aviso; conservar checkout y diseño público.
- [x] Verificar subida y publicación real con la cuenta administradora existente, contenido y móvil; 44 pruebas y comprobaciones automáticas correctas, sin publicar.
- [x] Crear /marcas con descripciones administrables y enlaces filtrados al catálogo; conectar la banda y verificar.
- [ ] Poblar las marcas y sus descripciones: pendiente de datos oficiales del propietario.
- [x] Integrar AI Gateway con catálogo leído en el servidor y respuestas verificadas.
- [x] Formulario y resultados retirados de la tienda; ruta antigua redirige al catálogo.
- [x] Probar recomendaciones reales, navegación y reglas; mantener sin publicar.

# Navegación inferior móvil
- [x] Adaptar la cápsula de referencia e integrar cinco destinos con estado por ruta y contador.
- [x] Reservar espacio inferior, respetar movimiento reducido y colocar la barra debajo de overlays.
- [x] Verificar rutas, filtros, contador, foco y contenido final a 360–390px; ejecutar pruebas y revisar comprobaciones automáticas.
- [x] Rediseño inspirado en el reel: tema claro/oscuro, portada editorial, carrusel de destacados, tarjetas nuevas y favoritos.
- Fuera del alcance de esta limpieza: pasar al navegador los datos ya cargados en el servidor para evitar la recarga breve del contenido al entrar.
