import { validImageReference } from './media';
export const HOME_DEFAULTS = {
  title: 'Lo que necesitas para entrenar, en un solo punto.',
  subtitle: 'Explora el catálogo, arma tu carrito y envía tu pedido. Te contactamos para coordinar la entrega y el pago.',
  cta: 'Ver catálogo',
  ctaDestination: 'catalogo',
  image: '',
  announcement: '',
};
export type HomeContent = typeof HOME_DEFAULTS;
export function parseHomeContent(value: unknown): HomeContent {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const text = (key: keyof HomeContent, max: number) => typeof raw[key] === 'string' ? raw[key].trim().slice(0,max) : HOME_DEFAULTS[key];
  const image = text('image', 1000);
  const destination = text('ctaDestination', 30);
  return { title: text('title',150) || HOME_DEFAULTS.title, subtitle: text('subtitle',500) || HOME_DEFAULTS.subtitle, cta: destination === 'recomendaciones' ? HOME_DEFAULTS.cta : text('cta',40) || HOME_DEFAULTS.cta, ctaDestination: ['catalogo','contacto','marcas'].includes(destination) ? destination : 'catalogo', image: validImageReference(image) ? image : '', announcement: text('announcement',200) };
}