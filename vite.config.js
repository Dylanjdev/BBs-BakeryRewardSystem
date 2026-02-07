import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Set the base path for GitHub Pages: https://dylanjdev.github.io/BBs-BakeryRewardSystem/
  base: '/BBs-BakeryRewardSystem/',
})
