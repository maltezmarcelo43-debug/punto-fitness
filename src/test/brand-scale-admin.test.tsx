import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const saved = vi.hoisted(() => ({ upsert: vi.fn(async () => ({ error: null })) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => ({ upsert: saved.upsert }),
  storage: { from: () => ({ createSignedUrl: async () => ({ data: { signedUrl: '/test-logo.webp' } }) }) },
} }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: [{
  id: 'existing', name: 'Owner brand', logo_url: '/api/public/media?path=brands%2Fa2daec47-b881-48d7-99ea-d1c85a6a44e6%2F1cb1112d-286d-4909-9fd2-d88b2a186a83.webp',
  description: null, sort_order: 0, published: true, logo_scale: 100,
}], error: null }) }));
vi.mock('@/components/admin/hooks', () => ({ useAdminDirty: () => {}, useAdminSaved: () => vi.fn(), reportError: vi.fn() }));
vi.mock('@/components/admin/MediaUpload', () => ({ AdminImage: () => null, MediaUpload: () => null }));
import { BrandsPanel } from '@/components/admin/BrandsPanel';
afterEach(() => { cleanup(); saved.upsert.mockClear(); });

describe('admin per-brand size persistence', () => {
  it('saves the selected 180% without changing the logo reference or publication', async () => {
    render(<BrandsPanel/>);
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.change(screen.getByLabelText('Tamaño del logo en la banda'), { target: { value: '180' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar marca' }));
    await waitFor(() => expect(saved.upsert).toHaveBeenCalledWith(expect.objectContaining({
      id: 'existing', logo_scale: 180, logo_url: '/api/public/media?path=brands%2Fa2daec47-b881-48d7-99ea-d1c85a6a44e6%2F1cb1112d-286d-4909-9fd2-d88b2a186a83.webp', published: true,
    })));
  });
});