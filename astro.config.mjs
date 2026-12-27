import { defineConfig } from 'astro/config';
import pins from './src/integrations/pins.mjs';

export default defineConfig({
  site: 'https://nielsutrecht.github.io',
  base: '/gta6',
  trailingSlash: 'always',
  integrations: [pins()],
});
