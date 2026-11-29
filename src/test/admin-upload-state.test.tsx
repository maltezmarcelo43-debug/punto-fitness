import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Retain the callback that existed when upload started, just like MediaUpload's
// asynchronous operation, and complete it after other form fields have changed.
const pending = vi.hoisted(() => new Map<string, (value: string) => void>());
vi.mock('@/integrations/supabase/client', () => ({ supabase: { storage: { from: () => ({ createSignedUrl: async () => ({ data: { signedUrl: '/test-logo.webp' } }) }) } } }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: [], isPending: false, error: null }) }));
vi.mock('@/components/admin/hooks', () => ({ useAdminDirty: () => {}, useAdminSaved: () => vi.fn(), reportError: vi.fn() }));
vi.mock('@/components/admin/CategoriesPanel', () => ({ useAdminCategories: () => ({ data: [] }) }));
vi.mock('@/components/admin/MediaUpload', () => ({
  AdminImage: () => null,
  MediaUpload: ({ label = 'Foto', value, onChange }: { label?: string; value: string; onChange: (value: string) => void }) => <div>
    <button type="button" onClick={() => pending.set(label, onChange)}>Start {label}</button>
    <input aria-label={`${label} reference`} readOnly value={value}/>
  </div>,
}));

import { ProductsPanel } from '@/components/admin/ProductsPanel';
import { BrandsPanel } from '@/components/admin/BrandsPanel';
import { HomeSettingsPanel } from '@/components/admin/HomeSettingsPanel';

function complete(label: string, value: string) {
  const callback = pending.get(label);
  if (!callback) throw new Error('No upload was started');
  act(() => callback(value));
}
afterEach(() => { cleanup(); pending.clear(); });

describe('async admin photo updates', () => {
  it('retains product name, description and variant edits after principal photo upload completes', () => {
    render(<ProductsPanel/>);
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start Foto principal' }));
    fireEvent.change(screen.getByLabelText('Nombre', { exact: true }), { target: { value: 'Nombre editado durante la subida' } });
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'Descripción nueva' } });
    fireEvent.change(screen.getByLabelText('Precio C$'), { target: { value: '325' } });
    complete('Foto principal', '/api/public/media?path=uploaded-photo');
    expect(screen.getByLabelText('Nombre', { exact: true })).toHaveValue('Nombre editado durante la subida');
    expect(screen.getByLabelText('Descripción')).toHaveValue('Descripción nueva');
    expect(screen.getByLabelText('Precio C$')).toHaveValue(325);
    expect(screen.getByLabelText('Foto principal reference')).toHaveValue('/api/public/media?path=uploaded-photo');
  });

  it('retains concurrent gallery photos and product edits when gallery uploads finish in reverse order', () => {
    render(<ProductsPanel/>);
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Foto adicional' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start Foto adicional 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Foto adicional' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start Foto adicional 2' }));
    fireEvent.change(screen.getByLabelText('Nombre', { exact: true }), { target: { value: 'Edición con galería pendiente' } });
    complete('Foto adicional 2', 'second-photo');
    complete('Foto adicional 1', 'first-photo');
    expect(screen.getByLabelText('Foto adicional 1 reference')).toHaveValue('first-photo');
    expect(screen.getByLabelText('Foto adicional 2 reference')).toHaveValue('second-photo');
    expect(screen.getByLabelText('Nombre', { exact: true })).toHaveValue('Edición con galería pendiente');
  });

  it('retains brand name and description edited during logo upload', () => {
    render(<BrandsPanel/>);
    fireEvent.click(screen.getByRole('button', { name: 'Nueva marca' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start Logo de la marca' }));
    fireEvent.change(screen.getByLabelText('Nombre de la marca'), { target: { value: 'Marca editada durante la subida' } });
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'Descripción aprobada' } });
    fireEvent.change(screen.getByLabelText('Tamaño del logo en la banda'), { target: { value: '180' } });
    complete('Logo de la marca', 'brand-photo');
    expect(screen.getByLabelText('Nombre de la marca')).toHaveValue('Marca editada durante la subida');
    expect(screen.getByLabelText('Descripción')).toHaveValue('Descripción aprobada');
    expect(screen.getByLabelText('Tamaño del logo en la banda')).toHaveValue('180');
    expect(screen.getByLabelText('Logo de la marca reference')).toHaveValue('brand-photo');
  });

  it('retains homepage title, announcement and pagination edited during image upload', () => {
    render(<HomeSettingsPanel/>);
    fireEvent.click(screen.getByRole('button', { name: 'Start Imagen del inicio (opcional)' }));
    fireEvent.change(screen.getByLabelText('Título', { exact: true }), { target: { value: 'Título editado durante la subida' } });
    fireEvent.change(screen.getByLabelText('Aviso promocional (opcional)'), { target: { value: 'Aviso aprobado' } });
    fireEvent.change(screen.getByLabelText('Productos por página'), { target: { value: '12' } });
    complete('Imagen del inicio (opcional)', 'home-photo');
    expect(screen.getByLabelText('Título', { exact: true })).toHaveValue('Título editado durante la subida');
    expect(screen.getByLabelText('Aviso promocional (opcional)')).toHaveValue('Aviso aprobado');
    expect(screen.getByLabelText('Productos por página')).toHaveValue(12);
    expect(screen.getByLabelText('Imagen del inicio (opcional) reference')).toHaveValue('home-photo');
  });
});