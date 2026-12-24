import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // Keep the initial document/UI chunk small. Three/R3F is shared by
        // the persistent canvas and is cached independently by the browser.
        manualChunks: {
          'three-runtime': ['three', '@react-three/fiber', '@react-three/drei'],
          'motion-runtime': ['gsap']
        }
      }
    }
  }
})
