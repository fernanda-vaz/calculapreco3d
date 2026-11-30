import { expect, it } from 'vitest';
import nextConfig from './next.config';

it('configures Next.js to export a static site', () => {
  expect(nextConfig.output).toBe('export');
});
