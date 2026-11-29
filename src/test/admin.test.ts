import { describe, expect, it } from 'vitest';
import { imageFileError, imageMime, mediaPath, mediaUrl, MAX_IMAGE_BYTES } from '@/lib/media';
import { newProduct, productError } from '@/lib/admin-product';
import { HOME_DEFAULTS, parseHomeContent } from '@/lib/home-content';

describe('admin media',()=>{
  it('allows PNG JPEG and WebP only',()=>{
    for(const type of ['image/png','image/jpeg','image/webp']) expect(imageFileError({type,size:100})).toBeNull();
    for(const type of ['image/svg+xml','text/html']) expect(imageFileError({type,size:100})).not.toBeNull();
  });
  it('enforces a 5 MB file limit',()=>{
    expect(MAX_IMAGE_BYTES).toBe(5*1024*1024);
    expect(imageFileError({type:'image/png',size:MAX_IMAGE_BYTES})).toBeNull();
    expect(imageFileError({type:'image/png',size:MAX_IMAGE_BYTES+1})).not.toBeNull();
  });
  it('rejects traversal and wrong file types in public delivery paths',()=>{
    const path='products/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.webp';
    expect(mediaPath(mediaUrl(path))).toBe(path);
    expect(mediaPath(mediaUrl('../private/file.webp'))).toBeNull();
    expect(mediaPath(mediaUrl(path.replace('.webp','.html')))).toBeNull();
    expect(imageMime(new TextEncoder().encode('<svg/>'))).toBeNull();
  });
});
describe('product publication',()=>{
  it('allows a named draft without photo or price',()=>{
    expect(productError({...newProduct(),name:'Producto de prueba'})).toBeNull();
  });
  it('requires photo category and a priced active presentation before publication',()=>{
    const p={...newProduct(),name:'Producto de prueba',published:true};
    expect(productError(p)).not.toBeNull();
    const complete={...p,image_url:'https://example.com/product.webp',category_id:'category',variants:[{label:'500 g',price:'200',stock:'5',active:true}]};
    expect(productError(complete)).toBeNull();
    expect(productError({...complete,image_url:''})).not.toBeNull();
    expect(productError({...complete,category_id:''})).not.toBeNull();
    expect(productError({...complete,variants:[{label:'500 g',price:'0',stock:'5',active:true}]})).not.toBeNull();
  });
  it('requires integer nonnegative stock',()=>{
    const p={...newProduct(),name:'Producto de prueba',variants:[{label:'500 g',price:'200',stock:'-1',active:true}]};
    expect(productError(p)).not.toBeNull();
    expect(productError({...p,variants:[{...p.variants[0],label:'500 g',price:'200',stock:'1.5',active:true}]})).not.toBeNull();
  });
});
describe('store customization',()=>{
  it('preserves safe existing defaults when content is absent',()=>{
    expect(parseHomeContent(null)).toEqual(HOME_DEFAULTS);
  });
  it('accepts owner content but rejects unsafe CTA destinations and images',()=>{
    const result=parseHomeContent({title:'Punto Fitness',subtitle:'Catálogo oficial',cta:'Consultar',ctaDestination:'https://evil.invalid',image:'javascript:alert(1)',announcement:'Aviso del propietario'});
    expect(result.title).toBe('Punto Fitness');expect(result.cta).toBe('Consultar');expect(result.ctaDestination).toBe('catalogo');expect(result.image).toBe('');expect(result.announcement).toBe('Aviso del propietario');
  });
});