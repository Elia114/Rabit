import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@rabit/ui', '@rabit/types', '@rabit/api-client', '@rabit/validation'],
  turbopack: { root: path.join(__dirname, '../..') },
  poweredByHeader: false,
};

export default config;
