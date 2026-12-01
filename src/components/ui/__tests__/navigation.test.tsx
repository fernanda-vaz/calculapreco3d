import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePathname } from 'next/navigation';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { TabBar } from '@/components/ui/TabBar';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

describe('TabBar', () => {
  const mockPathname = vi.mocked(usePathname);

  beforeEach(() => mockPathname.mockReset());

  it.each([
    ['/', '/', 'Calcular'],
    ['/pecas', '/pecas', 'Peças'],
    ['/canais/', '/canais', 'Canais'],
    ['/parametros/impressora', '/parametros', 'Parâmetros'],
  ])('marks the matching tab for %s', (pathname, href, label) => {
    mockPathname.mockReturnValue(pathname);
    const html = renderToStaticMarkup(<TabBar />);

    expect(html).toContain('<nav aria-label="Navegação principal"');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(new RegExp(`<a[^>]*aria-current="page"[^>]*href="${href}"[^>]*>(?:(?!</a>).)*${label}</a>`));
    expect(html.match(/<a /g)).toHaveLength(4);
    expect(html.match(/<svg /g)).toHaveLength(4);
    expect(html.match(/aria-hidden="true"><svg /g)).toHaveLength(4);
  });

  it('keeps every tab inactive for an unrelated path with a similar prefix', () => {
    mockPathname.mockReturnValue('/canais-antigos');
    expect(renderToStaticMarkup(<TabBar />)).not.toContain('aria-current');
  });
});

describe('BottomSheet', () => {
  it('renders a labeled native dialog and a keyboard-operable close button', () => {
    const html = renderToStaticMarkup(
      <BottomSheet open={false} title="Editar parâmetros" onClose={() => undefined}>
        <label>Estado<input /></label>
      </BottomSheet>,
    );

    expect(html).toMatch(/<dialog aria-labelledby="([^"]+)"[^>]*>.*<h2 id="\1">Editar parâmetros<\/h2>/);
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Fechar<\/button>/);
    expect(html).toContain('<label>Estado<input');
    expect(html).not.toMatch(/<dialog[^>]*\sopen=/);
  });
});
