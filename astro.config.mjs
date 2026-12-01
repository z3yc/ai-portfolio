// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  devToolbar: { enabled: false },
  vite: {
    server: {
      allowedHosts: ["4321-i9hsb9j8a7e66st5696vx-84e93b95.sg3.manus.computer"],
    },
  },
});
