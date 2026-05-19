// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { fork, type ChildProcess } from 'child_process'

/**
 * Vite 插件：开发模式下自动启动 WebSocket 服务器
 * 这样 `npm run dev` 一条命令搞定前后端
 */
function wsServerPlugin() {
  let serverProcess: ChildProcess | null = null

  return {
    name: 'vite-plugin-ws-server',
    configureServer() {
      const serverPath = path.resolve(__dirname, 'server/ws-server.js')
      serverProcess = fork(serverPath, ['8888'], {
        stdio: 'inherit',
      })

      serverProcess.on('error', (err) => {
        console.error('[ws-server] 启动失败:', err.message)
      })
    },
    closeBundle() {
      serverProcess?.kill()
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), wsServerPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
})
