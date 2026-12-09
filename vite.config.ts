import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 相対パスで出力して、dist/ をどこに置いても動くようにする
  base: './',
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
