// server/ws-server.js
// WebSocket 中继 + HTTP 信息端点
// 可独立运行: node server/ws-server.js
// 也可被 Vite 插件自动拉起
import { createServer } from 'http'
import { WebSocketServer } from 'ws'
import { networkInterfaces } from 'os'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { exec } from 'child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = parseInt(process.argv[2] || '8888', 10)

function getLanIp() {
  const interfaces = networkInterfaces()
  let bestIp = null
  let fallbackIp = null

  for (const devName of Object.keys(interfaces)) {
    const iface = interfaces[devName]
    if (!iface) continue
    
    // 排除常见的虚拟机、WSL 网卡
    const isVirtual = devName.toLowerCase().match(/(virtual|vmware|wsl|vethernet|hyper-v)/)

    for (const alias of iface) {
      if (alias.family === 'IPv4' && !alias.internal) {
        if (!isVirtual) {
          if (alias.address.startsWith('192.168.') || alias.address.startsWith('10.')) {
            return alias.address
          }
          bestIp = bestIp || alias.address
        }
        fallbackIp = fallbackIp || alias.address
      }
    }
  }
  return bestIp || fallbackIp || '127.0.0.1'
}

const lanIp = getLanIp()
const distPath = path.resolve(__dirname, '../dist')

// HTTP 服务 — 提供 API 和 静态网页服务
const httpServer = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET')

  if (req.url === '/api/network-info') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      lanIp,
      wsPort: PORT,
      wsUrl: `ws://${lanIp}:${PORT}`,
    }))
    return
  }

  // 静态文件服务 (用于可执行文件打包后运行前端)
  let filePath = path.join(distPath, req.url === '/' ? 'index.html' : req.url)
  // 防止目录穿越攻击
  if (!filePath.startsWith(distPath)) {
    res.writeHead(403)
    return res.end('Forbidden')
  }

  const extname = String(path.extname(filePath)).toLowerCase()
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
  }
  const contentType = mimeTypes[extname] || 'application/octet-stream'

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        // SPA 路由回退到 index.html
        fs.readFile(path.join(distPath, 'index.html'), (err, html) => {
          if (err) {
            res.writeHead(404)
            res.end('Not Found or Build Missing')
          } else {
            res.writeHead(200, { 'Content-Type': 'text/html' })
            res.end(html, 'utf-8')
          }
        })
      } else {
        res.writeHead(500)
        res.end(`Server Error: ${error.code}`)
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType })
      res.end(content, 'utf-8')
    }
  })
})

// WebSocket 服务 — 挂载到同一个 HTTP 服务器
const wss = new WebSocketServer({ server: httpServer })

/** @type {Set<import('ws').WebSocket>} */
const clients = new Set()

wss.on('connection', (ws) => {
  clients.add(ws)
  console.log(`[+] 新设备连接，当前在线: ${clients.size}`)

  ws.on('message', (data, isBinary) => {
    // 广播给其他所有已连接客户端
    for (const client of clients) {
      if (client !== ws && client.readyState === 1) {
        client.send(data, { binary: isBinary })
      }
    }
  })

  ws.on('close', () => {
    clients.delete(ws)
    console.log(`[-] 设备断开，当前在线: ${clients.size}`)
  })

  ws.on('error', (err) => {
    console.error('[!] WebSocket 异常:', err.message)
    clients.delete(ws)
  })
})

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log('─'.repeat(50))
  console.log(`  LAN-Chat 服务已启动`)
  console.log(`  局域网地址: ws://${lanIp}:${PORT}`)
  console.log(`  本机地址:   ws://localhost:${PORT}`)
  console.log(`  IP 端点:    http://localhost:${PORT}/api/network-info`)
  console.log('─'.repeat(50))
})

export { getLanIp }
