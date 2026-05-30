<script setup lang="ts">
import { ref, computed } from 'vue'
import { HardDrive, Zap, CheckCircle2, Clock, Trash2 } from 'lucide-vue-next'
import UploadArea from '../components/UploadArea.vue'
import FileCard from '../components/FileCard.vue'
import DuplicateToast from '../components/DuplicateToast.vue'
import { useFileUpload, type DuplicateFileInfo } from '../composables/useFileUpload'
import { formatFileSize } from '../utils/file'

const {
  files,
  totalProgress,
  completedFiles,
  uploadingFiles,
  addFiles,
  removeFile,
  clearCompleted,
  retryFile,
} = useFileUpload()

const showDuplicateToast = ref(false)
const duplicateFiles = ref<DuplicateFileInfo[]>([])

const totalSize = computed(() => files.value.reduce((sum, f) => sum + f.size, 0))
const secUploadCount = computed(() =>
  files.value.filter((f) => f.isSecUpload).length,
)

function handleFilesAdded(fileList: FileList): void {
  const duplicates = addFiles(fileList)
  if (duplicates.length > 0) {
    duplicateFiles.value = duplicates
    showDuplicateToast.value = true

    setTimeout(() => {
      showDuplicateToast.value = false
    }, 5000)
  }
}

function closeDuplicateToast(): void {
  showDuplicateToast.value = false
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
    <header class="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <HardDrive class="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 class="text-lg font-bold text-slate-800">云盘上传</h1>
              <p class="text-xs text-slate-500">大文件秒传 · 分片续传</p>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <div v-if="files.length > 0" class="text-sm text-slate-600">
              <span class="font-medium">{{ files.length }}</span> 个文件，共
              <span class="font-medium">{{ formatFileSize(totalSize) }}</span>
            </div>
          </div>
        </div>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div v-if="files.length > 0" class="mb-6">
        <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-6">
              <div class="flex items-center gap-2">
                <Clock class="w-4 h-4 text-blue-500" />
                <span class="text-sm text-slate-600">
                  上传中 <span class="font-semibold">{{ uploadingFiles.length }}</span>
                </span>
              </div>
              <div class="flex items-center gap-2">
                <CheckCircle2 class="w-4 h-4 text-emerald-500" />
                <span class="text-sm text-slate-600">
                  已完成 <span class="font-semibold">{{ completedFiles.length }}</span>
                </span>
              </div>
              <div class="flex items-center gap-2">
                <Zap class="w-4 h-4 text-amber-500" />
                <span class="text-sm text-slate-600">
                  秒传 <span class="font-semibold">{{ secUploadCount }}</span>
                </span>
              </div>
            </div>
            <button
              v-if="completedFiles.length > 0"
              class="flex items-center gap-1.5 px-3 py-1.5 text-sm text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              @click="clearCompleted"
            >
              <Trash2 class="w-4 h-4" />
              清除已完成
            </button>
          </div>
          <div class="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              class="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500 ease-out"
              :style="{ width: `${totalProgress * 100}%` }"
            />
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div class="lg:col-span-2">
          <div class="sticky top-24">
            <UploadArea @files="handleFilesAdded" />

            <div class="mt-6 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 class="font-semibold text-slate-800 mb-4">上传说明</h3>
              <ul class="space-y-3 text-sm text-slate-600">
                <li class="flex items-start gap-3">
                  <span class="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0">1</span>
                  <span>拖拽文件到虚线区域或点击选择文件</span>
                </li>
                <li class="flex items-start gap-3">
                  <span class="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0">2</span>
                  <span>系统自动计算文件MD5值，检查是否可秒传</span>
                </li>
                <li class="flex items-start gap-3">
                  <span class="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0">3</span>
                  <span>大文件自动切分为5MB分片，并行上传</span>
                </li>
                <li class="flex items-start gap-3">
                  <span class="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0">4</span>
                  <span>所有分片上传完成后自动合并为完整文件</span>
                </li>
              </ul>

              <div class="mt-5 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg border border-amber-200">
                <div class="flex items-center gap-2 text-amber-700">
                  <Zap class="w-4 h-4" />
                  <span class="font-medium text-sm">秒传技术</span>
                </div>
                <p class="mt-2 text-sm text-amber-600">
                  基于MD5哈希值的文件去重技术，如果服务器已存在相同文件，可实现瞬间秒传，节省您的带宽和时间。
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-3">
          <div v-if="files.length === 0" class="text-center py-16">
            <div class="w-20 h-20 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
              <HardDrive class="w-10 h-10 text-slate-300" />
            </div>
            <p class="text-slate-500">暂无上传文件</p>
            <p class="text-sm text-slate-400 mt-1">拖拽文件到左侧区域开始上传</p>
          </div>

          <div v-else class="space-y-3">
            <div
              v-for="file in files"
              :key="file.id"
            >
              <FileCard
                :file="file"
                @remove="removeFile"
                @retry="retryFile"
              />
            </div>
          </div>
        </div>
      </div>
    </main>

    <DuplicateToast
      :show="showDuplicateToast"
      :duplicates="duplicateFiles"
      @close="closeDuplicateToast"
    />
  </div>
</template>
