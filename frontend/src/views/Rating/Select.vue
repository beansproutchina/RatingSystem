<template>
  <div class="select-container">
    <van-loading v-if="loading" vertical size="40px">加载中...</van-loading>
    
    <div v-else>
      <!-- 头部 -->
      <div class="header">
        <h2>欢迎，{{ ratingStore.currentJudge?.name.split("-").slice(-1)[0] }}老师</h2>
        <van-button type="danger" size="small" @click="logout">退出登录</van-button>
      </div>

      <!-- 平台评价 - 仅常设评委可见 -->
      <div class="section" v-if="ratingStore.currentJudge?.type === 'changshe'">
        <h3 class="section-title">平台评价</h3>
        <van-grid :column-num="2" :gutter="4">
          <van-grid-item 
            v-for="platform in platformList" 
            :key="platform.name">
            <van-cell 
              :title="platform.name"
              :is-link="!platform.isSelf"
              @click="ratePlatform(platform.name)"
              :class="{ 'disabled-cell': platform.isSelf }">
              <template #right-icon>
                <div class="right-icon-wrapper">
                  <van-tag v-if="platform.isSelf" type="default" size="mini" class="status-tag">负责平台</van-tag>
                  <van-tag v-else-if="platform.isRated" type="success" size="mini" class="status-tag">已评价</van-tag>
                  <van-icon v-if="!platform.isSelf" name="arrow" />
                </div>
              </template>
            </van-cell>
          </van-grid-item>
        </van-grid>
      </div>

      <!-- 人员评价 -->
      <div class="section">
        <h3 class="section-title">人员评价</h3>
        <van-grid :column-num="2" :gutter="4">
          <van-grid-item 
            v-for="candidate in candidateList" 
            :key="candidate.id">
              <van-cell 
                is-link
                @click="ratePerson(candidate)"
                :class="{ 'disabled-cell': !candidate.hasPermission }">
                <template #title>
                  <div class="candidate-title">
                    <span>{{ candidate.name }}</span>
                    <van-tag v-if="candidate.isRated" type="success" size="mini" class="status-tag">已评价</van-tag>
                    <van-tag v-else-if="!candidate.hasPermission" type="default" size="mini" class="status-tag">无权限</van-tag>
                  </div>
                </template>
                <template #label>
                  <div class="cell-label">
                    <van-tag plain size="small">{{ candidate.platform }}</van-tag>
                    <van-tag plain type="primary" size="small">{{ formatLevel(candidate.level) }}</van-tag>
                  </div>
                </template>
                <template #right-icon>
                  <div class="right-icon-wrapper">
                    <div v-if="candidate.myScore !== null" class="my-score">
                      <span class="score-text">{{ candidate.myScore }}分</span>
                    </div>
                    <van-icon name="arrow" />
                  </div>
                </template>
              </van-cell>
          </van-grid-item>
        </van-grid>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { judgeAPI } from '@/utils/api'
import { ratingStore } from '@/stores/ratingStore'
import { PLATFORMS, formatLevel } from '@/utils/constants'

const router = useRouter()
const loading = ref(false)

// 平台列表（带已评价标记，标记评委自己的平台为禁用状态）
const platformList = computed(() => {
  const judgePlatforms = ratingStore.currentJudge?.platform 
    ? ratingStore.currentJudge.platform.split('|') 
    : []
  
  return PLATFORMS
    .map(p => ({
      name: p,
      isRated: ratingStore.ratedPlatforms.includes(p),
      isSelf: judgePlatforms.includes(p) // 标记是否为评委自己的平台
    }))
})

// 计算候选人列表及权限
const candidateList = computed(() => {
  if (!ratingStore.currentJudge) return []
  
  return ratingStore.candidates.map(candidate => {
    let hasPermission = false
    
    const judgePlatforms = ratingStore.currentJudge.platform ? ratingStore.currentJudge.platform.split('|') : []
    
    // 常设评委可以给所有人打分
    if (ratingStore.currentJudge.type === 'changshe') {
        hasPermission = true;
    }
    // 流动评委
    else if (ratingStore.currentJudge.type === 'liudong') {
      // 只能给本平台的人打分
      if (judgePlatforms.includes(candidate.platform)) {
        if (ratingStore.currentJudge.level === 'xuezhe') {
          // 平台学者可以给研究员、工程师、聘用人员打分
          hasPermission = ['yanjiuyuan', 'gongchengshi', 'pinyong'].includes(candidate.level)
        } else if (ratingStore.currentJudge.level === 'yanjiuyuan') {
          // 研究员只能给聘用人员打分
          hasPermission = candidate.level === 'pinyong'
        } else if (ratingStore.currentJudge.level === 'gongchengshi') {
          // 工程师只能给聘用人员打分
          hasPermission = candidate.level === 'pinyong'
        }
      }
    }
    
    const isRated = ratingStore.ratedCandidateIds.includes(candidate.id)
    const ratedEntry = ratingStore.ratedEntries.find(e => e.candidateId === candidate.id)
    const myScore = ratedEntry ? ratedEntry.score : null
    
    return {
      ...candidate,
      hasPermission,
      isRated,
      myScore
    }
  })
})

// 评价平台
const ratePlatform = (platform) => {
  const platformItem = platformList.value.find(p => p.name === platform)
  if (platformItem && platformItem.isSelf) {
    showToast('不能评价自己负责的平台')
    return
  }
  router.push(`/rating/platform/${encodeURIComponent(platform)}`)
}

// 评价人员
const ratePerson = (candidate) => {
  if (!candidate.hasPermission) {
    showToast('您没有权限评价该人员')
    return
  }
  router.push(`/rating/person/${candidate.id}`)
}

// 退出登录
const logout = async () => {
  try {
    // 设置在线状态为false
    if (ratingStore.currentJudge?.id) {
      await judgeAPI.online(ratingStore.currentJudge.id, false)
    }
  } catch (error) {
    console.error('设置离线状态失败:', error)
  } finally {
    ratingStore.clear()
    router.push('/rating')
  }
}

onMounted(async () => {
  if (!ratingStore.currentJudge) {
    router.push('/rating')
    return
  }
  
  // 如果数据未加载，则加载已评价的数据
  if (!ratingStore.dataLoaded) {
    loading.value = true
    try {
      await ratingStore.loadRatedData()
    } catch (error) {
      showToast({ type: 'fail', message: '加载数据失败' })
    } finally {
      loading.value = false
    }
  }
})
</script>

<style scoped>
.select-container {
  width: 100%;
  min-height: 100vh;
  background-color: #f7f8fa;
  padding: 12px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: white;
  margin-bottom: 16px;
}

.header h2 {
  margin: 0;
  font-size: 18px;
  color: #333;
  font-weight: 600;
}

.section {
  margin-bottom: 20px;
}

.section-title {
  font-size: 18px;
  color: #333;
  margin-bottom: 12px;
  padding: 0 4px;
  font-weight: 600;
}

:deep(.van-grid-item__content) {
  padding: 0;
}

:deep(.van-cell) {
  padding: 12px 16px;
  font-size: 8px;
}

:deep(.van-cell__title) {
  font-size: 16px;
  font-weight: 500;
}

:deep(.van-cell__label) {
  margin-top: 6px;
}

.candidate-title {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cell-label {
  display: flex;
  gap: 4px;
  margin-top: 4px;
  flex-wrap: wrap;
}

.disabled-cell {
  opacity: 0.6;
  cursor: not-allowed;
}

.status-tag {
  font-size: 11px !important;
  padding: 1px 4px !important;
  transform: scale(0.9);
}

.my-score {
  display: flex;
  align-items: center;
  margin-right: 4px;
}

.score-text {
  font-size: 14px;
  font-weight: bold;
  color: #1989fa;
}

.right-icon-wrapper {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
