import { execSync } from 'child_process'
import fs from 'fs'

async function pack() {
  try {
    console.log('📦 1/3 开始编译 React 前端页面...')
    execSync('npm run build', { stdio: 'inherit' })

    console.log('\n⚙️ 2/3 开始将服务端代码降级为 CommonJS...')
    if (!fs.existsSync('dist-server')) fs.mkdirSync('dist-server')
    
    // 使用 npx 调用 esbuild，免去由于环境问题导致安装 esbuild 失败的烦恼
    execSync('npx esbuild server/ws-server.js --bundle --platform=node --target=node18 --format=cjs --outfile=dist-server/index.cjs --external:fsevents', { stdio: 'inherit' })

    console.log('\n🚀 3/3 正在使用 pkg 封装单文件 .exe (可能需要一点时间下载 Node 基础镜像)...')
    // 包含前端静态资源打包
    execSync('npx pkg dist-server/index.cjs --assets "dist/**/*" --target node18-win-x64 --output release/LAN-Chat-Light.exe', { stdio: 'inherit' })
    
    console.log('\n✅ 打包完成！请到 release 文件夹下获取 LAN-Chat-Light.exe (体积通常在 40MB 左右)')
  } catch (error) {
    console.error('\n❌ 打包失败:', error.message)
  }
}

pack()
