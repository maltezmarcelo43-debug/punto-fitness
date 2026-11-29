export const ORDER_ERRORS: Record<string, string> = {
  ITEM_UNAVAILABLE: "Uno o más productos ya no están disponibles. Revisa tu carrito.",
  OUT_OF_STOCK: "No hay suficiente inventario para una de las cantidades solicitadas.",
  INVALID_QUANTITY: "Revisa las cantidades del carrito (de 1 a 20).",
  INVALID_CUSTOMER: "Revisa los datos del formulario.",
  INVALID_ITEMS: "El carrito está vacío o tiene demasiados productos.",
  DUPLICATE_ITEMS: "El carrito tiene productos repetidos. Revisa tu carrito.",
  RATE_LIMIT_PHONE: "Ya registramos varios pedidos con este teléfono en la última hora. Espera un poco o contáctanos.",
  RATE_LIMIT_GLOBAL: "Estamos recibiendo muchos pedidos. Inténtalo de nuevo en unos minutos.",
  AUTH_REQUIRED: "Inicia sesión de nuevo para usar tus puntos.",
  EMAIL_NOT_VERIFIED: "Confirma tu correo para usar puntos.",
  INVALID_POINTS: "La cantidad de puntos no es válida.",
  POINTS_EXCEED_SUBTOTAL: "Los puntos superan el subtotal de productos.",
  CODE_UNAVAILABLE: "El código de descuento ya no está disponible. Quítalo o prueba otro.",
  INSUFFICIENT_POINTS: "No tienes suficientes puntos disponibles. Actualiza tu saldo.",
};

export function orderErrorMessage(message: string): string | null {
  const key = Object.keys(ORDER_ERRORS).find((k) => message.includes(k));
  return key ? ORDER_ERRORS[key]! : null;
}
