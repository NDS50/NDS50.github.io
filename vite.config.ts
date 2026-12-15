import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// A relative base lets the build run at any path, including a GitHub Pages project path.
export default defineConfig({ base: './', plugins: [react()] })
