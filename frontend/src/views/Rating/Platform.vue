<template>
  <div class="platform-container">
    <van-nav-bar
      :title="`平台评价：${platformName}`"
      left-text="返回"
      left-arrow
      @click-left="goBack"
    >
      <template #right>
        <van-button size="small" type="primary" @click="showArchive">
          查看自评表
        </van-button>
      </template>
    </van-nav-bar>

    <div class="form-content">
      <van-cell-group inset>
        <van-field
          v-model="form.comment"
          type="textarea"
          rows="10"
          maxlength="2000"
          placeholder="请输入对该平台的评价..."
          show-word-limit
          autosize
        />
      </van-cell-group>

      <div class="button-group">
        <van-button type="primary" size="large" block @click="submit" :loading="loading">
          {{ isEditMode ? '修改评价' : '提交评价' }}
        </van-button>
        <van-button size="large" block @click="goBack">取消</van-button>
      </div>
    </div>

    <!-- PDF预览弹框 -->
    <PdfViewer v-model:show="pdfVisible" :title="`${platformName} - 平台自评表`" :url="pdfUrl" />
    
    <!-- 全屏加载覆盖层 -->
    <van-overlay :show="pageLoading" z-index="9999">
      <div class="loading-wrapper">
        <van-loading size="48px" vertical>加载中...</van-loading>
      </div>
    </van-overlay>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { rateAPI, ratePlatformAPI } from '@/utils/api'
import { ratingStore } from '@/stores/ratingStore'
import { COS_BASE_URL } from '@/utils/constants'
import PdfViewer from '@/components/PdfViewer.vue'

const router = useRouter()
const route = useRoute()

const platformName = ref('')
const loading = ref(false)
const pageLoading = ref(false)
const pdfVisible = ref(false)
const pdfUrl = ref('')
const isEditMode = ref(false)
const form = ref({
  comment: ''
})

const goBack = () => {
  router.go(-1)
}

const showArchive = () => {
  // 平台自评表URL: archives/platform_{platformName}/archive.pdf
  const archiveKey = `archives/platform_${platformName.value}/archive.pdf`
  pdfUrl.value = `${COS_BASE_URL}/${archiveKey}`
  pdfVisible.value = true
}

// 加载已有评价数据
const loadExistingComment = async (platform) => {
  try {
    const result = await ratePlatformAPI.getAll({ 
      filter: JSON.stringify({ 
        judgeId: ratingStore.currentJudge.id, 
        platform 
      }) 
    })
    
    if (result.data && result.data.length > 0) {
      isEditMode.value = true
      form.value.comment = result.data[0].comment || ''
    }
  } catch (error) {
    console.error('加载已有评价失败:', error)
  }
}

const submit = async () => {
  if (!form.value.comment.trim()) {
    showToast('请输入评语')
    return
  }

  try {
    await showConfirmDialog({
      title: isEditMode.value ? '确认修改' : '确认提交',
      message: isEditMode.value ? '确认修改该平台评价？' : '确认提交该平台评价？',
      confirmButtonText: '确认',
      cancelButtonText: '取消'
    })

    loading.value = true
    await rateAPI.submitPlatform({
      judgeId: ratingStore.currentJudge.id,
      platform: platformName.value,
      comment: form.value.comment
    })

    // 标记已评价
    ratingStore.markPlatformRated(platformName.value)

    showToast({ type: 'success', message: isEditMode.value ? '修改成功' : '提交成功' })
    goBack()
  } catch (error) {
    if (error !== 'cancel') {
      showToast({ type: 'fail', message: error.response?.data?.message || '提交失败' })
    }
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  platformName.value = decodeURIComponent(route.params.name)
  
  if (!ratingStore.currentJudge) {
    router.push('/rating')
    return
  }

  // 显示全屏加载状态，防止用户在加载期间操作
  pageLoading.value = true
  try {
    // 加载已有评价数据（如果有）
    await loadExistingComment(platformName.value)
  } finally {
    pageLoading.value = false
  }
})
</script>

<style scoped>
.platform-container {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.form-content {
  padding: 16px;
}

.button-group {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.loading-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}
</style>
