import type { NextConfig } from 'next';

const nextConfig = {
  output: 'export',
  env: {
    NEXT_FORMSPARK_FORM_ID: process.env.NEXT_FORMSPARK_FORM_ID ?? '',
  },
} satisfies NextConfig;

export default nextConfig;
