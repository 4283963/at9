<script setup lang="ts">
import { HardDrive, Upload, Zap, ArrowRight } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

const router = useRouter()

function goToUpload(): void {
  router.push('/disk/upload')
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
    <header class="bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <HardDrive class="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 class="text-lg font-bold text-slate-800">云盘上传系统</h1>
              <p class="text-xs text-slate-500">大文件秒传 · 分片续传</p>
            </div>
          </div>
          <button
            class="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-200 hover:shadow-xl hover:shadow-blue-200 hover:-translate-y-0.5"
            @click="goToUpload"
          >
            <Upload class="w-4 h-4" />
            开始上传
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div class="text-center max-w-3xl mx-auto mb-16">
        <div class="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-6">
          <Zap class="w-4 h-4" />
          全新上传技术
        </div>
        <h2 class="text-5xl font-bold text-slate-800 mb-6 leading-tight">
          大文件上传，
          <span class="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            从未如此简单
          </span>
        </h2>
        <p class="text-xl text-slate-600 leading-relaxed">
          采用 MD5 秒传和分片上传技术，支持 2GB+ 大文件断点续传，
          让您告别上传失败的烦恼。
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        <div class="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mb-6">
            <Zap class="w-7 h-7 text-white" />
          </div>
          <h3 class="text-xl font-bold text-slate-800 mb-3">极速秒传</h3>
          <p class="text-slate-600 leading-relaxed">
            基于 MD5 哈希值的文件去重技术，服务器已存在的文件可实现瞬间秒传，节省 100% 带宽。
          </p>
        </div>

        <div class="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mb-6">
            <Upload class="w-7 h-7 text-white" />
          </div>
          <h3 class="text-xl font-bold text-slate-800 mb-3">分片上传</h3>
          <p class="text-slate-600 leading-relaxed">
            大文件自动切分为 5MB 分片，支持断点续传，网络中断后无需重新开始。
          </p>
        </div>

        <div class="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-6">
            <HardDrive class="w-7 h-7 text-white" />
          </div>
          <h3 class="text-xl font-bold text-slate-800 mb-3">智能合并</h3>
          <p class="text-slate-600 leading-relaxed">
            所有分片上传完成后，后端自动合并为完整文件，确保文件完整性和一致性。
          </p>
        </div>
      </div>

      <div class="text-center">
        <button
          class="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-lg rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-xl shadow-blue-200 hover:shadow-2xl hover:shadow-blue-200 hover:-translate-y-1"
          @click="goToUpload"
        >
          立即体验
          <ArrowRight class="w-5 h-5" />
        </button>
        <p class="mt-4 text-sm text-slate-500">
          支持任意格式 · 不限文件大小 · 断点自动续传
        </p>
      </div>
    </main>
  </div>
</template>
