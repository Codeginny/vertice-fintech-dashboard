/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'node:url';

export default {
  serverExternalPackages: ['@electric-sql/pglite'],
  devIndicators: false,
  outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)),
};
