const { app, BrowserWindow } = require('electron')
const path = require('path')

let mainWindow

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 800,
    title: 'LAN-Chat',
    autoHideMenuBar: true, // 隐藏顶部菜单栏
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // 1. 启动内部的 WebSocket 和静态资源服务器
  // 由于采用了 ES Module，在 CommonJS 中需要使用动态 import
  try {
    // 这里指向编译后的或原本的 ws-server.js
    await import('./server/ws-server.js')
  } catch (err) {
    console.error('Failed to start local server:', err)
  }

  // 2. 给服务器一点点启动时间
  setTimeout(() => {
    // 3. 加载内部服务
    mainWindow.loadURL('http://localhost:8888')
  }, 500)
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// 所有窗口关闭时退出应用
app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit()
})
