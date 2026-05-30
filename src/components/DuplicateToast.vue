<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { CheckCircle2, X } from 'lucide-vue-next'
import type { DuplicateFileInfo } from '../composables/useFileUpload'
import { formatFileSize } from '../utils/file'

const props = defineProps<{
  show: boolean
  duplicates: DuplicateFileInfo[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const visible = ref(false)
const animate = ref(false)

watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      visible.value = true
      setTimeout(() => {
        animate.value = true
      }, 10)
    } else {
      animate.value = false
      setTimeout(() => {
        visible.value = false
      }, 300)
    }
  },
)

const totalDuplicates = computed(() => {
  return props.duplicates.reduce((sum, d) => sum + d.count, 0)
})

const savedSize = computed(() => {
  return props.duplicates.reduce((sum, d) => sum + d.size * d.count, 0)
})

function handleClose(): void {
  emit('close')
}
</script>

<template>
  <Transition name="toast">
    <div
      v-if="visible"
      class="fixed top-6 right-6 z-50 max-w-md"
      :class="{ 'opacity-100 translate-y-0': animate, 'opacity-0 -translate-y-4': !animate }"
    >
      <div class="bg-white rounded-2xl shadow-2xl border border-emerald-100 overflow-hidden">
        <div class="bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <CheckCircle2 class="w-5 h-5 text-white" />
              <span class="font-semibold text-white">智能去重</span>
            </div>
            <button
              class="p-1 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition-colors"
              @click="handleClose"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
        </div>

        <div class="p-5">
          <p class="text-slate-800 font-medium mb-4">
            我们发现这里面有
            <span class="text-emerald-600 font-bold">{{ totalDuplicates }}</span>
            个重复的文件，已经自动帮你剔除了，只留了一份，省下了你的网盘空间。
          </p>

          <div class="bg-emerald-50 rounded-xl p-4 mb-4">
            <div class="flex items-center justify-between text-sm">
              <span class="text-slate-600">共节省空间</span>
              <span class="font-bold text-emerald-600">{{ formatFileSize(savedSize) }}</span>
            </div>
          </div>

          <div v-if="duplicates.length > 0" class="space-y-2 max-h-48 overflow-y-auto">
            <p class="text-xs font-medium text-slate-500 mb-2">重复文件列表：</p>
            <div
              v-for="(dup, index) in duplicates"
              :key="index"
              class="flex items-center justify-between text-sm py-2 px-3 bg-slate-50 rounded-lg"
            >
              <span class="text-slate-700 truncate flex-1" :title="dup.name">
                {{ dup.name }}
              </span>
              <span class="text-emerald-600 font-medium ml-3">
                剔除 {{ dup.count }} 份
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-16px);
}
</style>
