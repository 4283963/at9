<script setup lang="ts">
import { ref } from 'vue'
import { CloudUpload } from 'lucide-vue-next'

const emit = defineEmits<{
  (e: 'files', files: FileList): void
}>()

const isDragging = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)

function handleDragOver(e: DragEvent): void {
  e.preventDefault()
  isDragging.value = true
}

function handleDragLeave(e: DragEvent): void {
  e.preventDefault()
  isDragging.value = false
}

function handleDrop(e: DragEvent): void {
  e.preventDefault()
  isDragging.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    emit('files', e.dataTransfer.files)
  }
}

function handleClick(): void {
  inputRef.value?.click()
}

function handleFileChange(e: Event): void {
  const target = e.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    emit('files', target.files)
    target.value = ''
  }
}
</script>

<template>
  <div
    class="upload-area relative rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer overflow-hidden"
    :class="{
      'border-blue-500 bg-blue-50 scale-[1.01]': isDragging,
      'border-slate-300 hover:border-blue-400 hover:bg-slate-50': !isDragging,
    }"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
    @click="handleClick"
  >
    <div class="p-12 text-center">
      <div
        class="mb-6 inline-flex items-center justify-center w-20 h-20 rounded-full transition-all duration-300"
        :class="{
          'bg-blue-100': isDragging,
          'bg-slate-100': !isDragging,
        }"
      >
        <CloudUpload
          class="w-10 h-10 transition-all duration-300"
          :class="{
            'text-blue-600 animate-bounce': isDragging,
            'text-slate-400': !isDragging,
          }"
        />
      </div>
      <h3 class="text-xl font-semibold text-slate-800 mb-2">
        拖拽文件到此处上传
      </h3>
      <p class="text-slate-500 mb-4">
        或 <span class="text-blue-600 font-medium">点击选择文件</span>
      </p>
      <p class="text-sm text-slate-400">
        支持大文件分片上传 · MD5秒传 · 断点续传
      </p>
    </div>

    <input
      ref="inputRef"
      type="file"
      multiple
      class="hidden"
      @change="handleFileChange"
    />
  </div>
</template>

<style scoped>
.upload-area::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, transparent 50%);
  opacity: 0;
  transition: opacity 0.3s ease;
}
.upload-area:hover::before {
  opacity: 1;
}
</style>
