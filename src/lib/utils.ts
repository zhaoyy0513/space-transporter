// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * 格式化文件大小为人类可读形式
 * 不使用 1024 而是 1000 基数，符合大多数用户的直觉预期
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  )
  const size = bytes / Math.pow(1024, exponent)
  return `${size.toFixed(exponent === 0 ? 0 : 1)} ${units[exponent]}`
}

/**
 * 获取文件的 MIME 类型分类
 */
export function getFileCategory(
  mimeType: string
): 'image' | 'video' | 'audio' | 'file' {
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  if (mimeType.startsWith('audio/')) return 'audio'
  return 'file'
}

/**
 * 生成唯一 ID — 基于时间戳 + 随机后缀，足够局域网场景使用
 */
export function generateMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * 格式化消息时间戳
 */
export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * 从 ArrayBuffer 创建 Blob URL — 用于文件接收后的预览和下载
 */
export function createBlobUrl(
  data: ArrayBuffer,
  mimeType: string
): string {
  const blob = new Blob([data], { type: mimeType })
  return URL.createObjectURL(blob)
}
