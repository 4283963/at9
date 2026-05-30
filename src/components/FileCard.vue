<script setup lang="ts">
import { computed } from 'vue'
import {
  FileVideo,
  FileAudio,
  FileImage,
  FileText,
  File,
  CheckCircle2,
  XCircle,
  Loader2,
  Zap,
  RefreshCw,
  X,
} from 'lucide-vue-next'
import type { UploadFile } from '../../shared/types'
import { formatFileSize, formatSpeed } from '../utils/file'

const props = defineProps<{
  file: UploadFile
}>()

const emit = defineEmits<{
  (e: 'remove', id: string): void
  (e: 'retry', id: string): void
}>()

const FileIcon = computed(() => {
  const name = props.file.name.toLowerCase()
  if (name.match(/\.(mp4|avi|mov|mkv|webm|flv)$/)) return FileVideo
  if (name.match(/\.(mp3|wav|flac|aac|ogg)$/)) return FileAudio
  if (name.match(/\.(jpg|jpeg|png|gif|webp|svg)$/)) return FileImage
  if (name.match(/\.(txt|doc|docx|pdf|xls|xlsx)$/)) return FileText
  return File
})

const statusText = computed(() => {
  switch (props.file.status) {
    case 'pending':
      return '等待上传'
    case 'calculating':
      return '计算MD5中...'
    case 'checking':
      return '检查秒传...'
    case 'sec_upload':
      return '秒传成功'
    case 'uploading':
      return `上传中 ${props.file.currentChunk}/${props.file.totalChunks}`
    case 'merging':
      return '合并文件中...'
    case 'success':
      return '上传成功'
    case 'error':
      return '上传失败'
    default:
      return ''
  }
})

const statusColor = computed(() => {
  switch (props.file.status) {
    case 'sec_upload':
    case 'success':
      return 'text-emerald-600'
    case 'error':
      return 'text-red-600'
    case 'uploading':
    case 'merging':
    case 'calculating':
    case 'checking':
      return 'text-blue-600'
    default:
      return 'text-slate-500'
  }
})

const progressColor = computed(() => {
  if (props.file.isSecUpload) return 'bg-emerald-500'
  if (props.file.status === 'error') return 'bg-red-500'
  if (props.file.status === 'success') return 'bg-emerald-500'
  return 'bg-blue-500'
})

function handleRetry(e: Event): void {
  e.stopPropagation()
  emit('retry', props.file.id)
}

function handleRemove(e: Event): void {
  e.stopPropagation()
  emit('remove', props.file.id)
}
</script>

<template>
  <div
    class="file-card p-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300"
  >
    <div class="flex items-start gap-4">
      <div
        class="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center"
        :class="{
          'bg-slate-100': !file.isSecUpload && file.status !== 'error',
          'bg-emerald-100': file.isSecUpload || file.status === 'success',
          'bg-red-100': file.status === 'error',
        }"
      >
        <component
          :is="FileIcon"
          class="w-6 h-6"
          :class="{
            'text-slate-500': !file.isSecUpload && file.status !== 'error',
            'text-emerald-600': file.isSecUpload || file.status === 'success',
            'text-red-600': file.status === 'error',
          }"
        />
      </div>

      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <p class="font-medium text-slate-800 truncate" :title="file.name">
              {{ file.name }}
            </p>
            <p class="text-sm text-slate-500 mt-0.5">
              {{ formatFileSize(file.size) }}
            </p>
          </div>
          <div class="flex items-center gap-1">
            <button
              v-if="file.status === 'error'"
              class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-blue-600 transition-colors"
              title="重试"
              @click="handleRetry"
            >
              <RefreshCw class="w-4 h-4" />
            </button>
            <button
              class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-red-500 transition-colors"
              title="移除"
              @click="handleRemove"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
        </div>

        <div class="mt-3">
          <div class="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-300 ease-out"
              :class="progressColor"
              :style="{ width: `${file.progress * 100}%` }"
            />
          </div>

          <div class="flex items-center justify-between mt-2 text-sm">
            <div class="flex items-center gap-2">
              <template v-if="file.status === 'calculating' || file.status === 'checking' || file.status === 'merging'">
                <Loader2 class="w-3.5 h-3.5 animate-spin text-blue-500" />
              </template>
              <template v-else-if="file.isSecUpload || file.status === 'sec_upload'">
                <Zap class="w-3.5 h-3.5 text-emerald-500" />
              </template>
              <template v-else-if="file.status === 'success'">
                <CheckCircle2 class="w-3.5 h-3.5 text-emerald-500" />
              </template>
              <template v-else-if="file.status === 'error'">
                <XCircle class="w-3.5 h-3.5 text-red-500" />
              </template>
              <span :class="statusColor">{{ statusText }}</span>
            </div>
            <div class="text-slate-500">
              <template v-if="file.status === 'uploading' && file.speed > 0">
                {{ formatSpeed(file.speed) }}
              </template>
              <template v-else-if="file.progress > 0 && file.progress < 1">
                {{ (file.progress * 100).toFixed(1) }}%
              </template>
              <template v-else-if="file.isSecUpload">
                极速秒传
              </template>
            </div>
          </div>
        </div>

        <div v-if="file.error" class="mt-2 text-sm text-red-600 bg-red-50 px-3 py-1.5 rounded-lg">
          {{ file.error }}
        </div>
      </div>
    </div>
  </div>
</template>
