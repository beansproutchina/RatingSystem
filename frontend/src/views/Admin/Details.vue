<template>
  <div class="details-page">
    <el-card>
      <template #header>
        <h2>评分详情</h2>
      </template>

      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <!-- 人员评分详情 -->
        <el-tab-pane label="人员评分" name="person">
          <div style="display: flex; gap: 10px; margin-bottom: 20px; align-items: center;">
            <el-select v-model="selectedCandidate" placeholder="选择人员" @change="loadPersonDetails" style="width: 300px;">
              <el-option v-for="candidate in candidates" :key="candidate.id"
                :label="`${candidate.name} (${candidate.platform})`" :value="candidate.id" />
            </el-select>
            <el-button type="primary" :icon="Refresh" @click="refreshPersonDetails" :disabled="!selectedCandidate">
              刷新
            </el-button>
          </div>

          <template v-if="selectedCandidate">
            <!-- 评分统计信息 -->
            <el-card style="margin-top: 20px;">
              <template #header>
                <h3 style="margin: 0;">评分统计</h3>
              </template>
              <el-row :gutter="20">
                <el-col :span="12">
                  <el-descriptions title="常设评委" :column="1" border label-width="6em">
                    <el-descriptions-item label="已评人数">
                      <el-tag type="success">{{ ratingStats.changshe.rated }}</el-tag> / {{ ratingStats.changshe.total }}
                    </el-descriptions-item>
                    <el-descriptions-item label="未评评委">
                      <div v-if="ratingStats.changshe.unratedJudges.length > 0">
                        <el-tag v-for="judge in ratingStats.changshe.unratedJudges" :key="judge" type="info"
                          style="margin: 2px;">
                          {{ judge }}
                        </el-tag>
                      </div>
                      <span v-else style="color: #67c23a;">全部已评</span>
                    </el-descriptions-item>
                  </el-descriptions>
                </el-col>
                <el-col :span="12">
                  <el-descriptions title="流动评委" :column="1" border label-width="6em">
                    <el-descriptions-item label="已评人数">
                      <el-tag type="success">{{ ratingStats.liudong.rated }}</el-tag> / {{ ratingStats.liudong.total }}
                    </el-descriptions-item>
                    <el-descriptions-item label="未评评委">
                      <div v-if="ratingStats.liudong.unratedJudges.length > 0">
                        <el-tag v-for="judge in ratingStats.liudong.unratedJudges" :key="judge" type="info"
                          style="margin: 2px;">
                          {{ judge }}
                        </el-tag>
                      </div>
                      <span v-else style="color: #67c23a;">全部已评</span>
                    </el-descriptions-item>
                  </el-descriptions>
                </el-col>
              </el-row>
            </el-card>
            <el-table :data="personDetails" border stripe>
              <el-table-column prop="judgeName" label="评委" width="320" />
              <el-table-column prop="score" label="总分" width="80" align="center" />
              <el-table-column label="详细评分" min-width="400">
                <template #default="{ row }">
                  <div v-if="row.parsedDetails">
                    <div v-for="(value, key) in row.parsedDetails" :key="key" class="detail-item">
                      <span v-if="key !== '评语'" class="detail-key">{{ key }}:</span>
                      <span v-if="key !== '评语'" class="detail-value">{{ value }}</span>
                    </div>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="评语" min-width="200">
                <template #default="{ row }">
                  {{ row.parsedDetails?.['评语'] || '-' }}
                </template>
              </el-table-column>
              <template #empty>
                <el-empty description="暂无评分数据" />
              </template>
            </el-table>


          </template>

          <el-empty v-else description="请选择人员查看评分详情" />
        </el-tab-pane>

        <!-- 平台评价详情 -->
        <el-tab-pane label="平台评价" name="platform">
          <div style="display: flex; gap: 10px; margin-bottom: 20px; align-items: center;">
            <el-select v-model="selectedPlatform" placeholder="选择平台" @change="loadPlatformDetails"
              style="width: 300px;">
              <el-option v-for="platform in PLATFORMS" :key="platform" :label="platform" :value="platform" />
            </el-select>
            <el-button type="primary" :icon="Refresh" @click="refreshPlatformDetails" :disabled="!selectedPlatform">
              刷新
            </el-button>
          </div>

          <el-table v-if="platformDetails.length > 0" :data="platformDetails" border stripe>
            <el-table-column prop="judgeName" label="评委" width="320" />
            <el-table-column prop="comment" label="评价" min-width="400" show-overflow-tooltip />
          </el-table>
          <el-empty v-else description="请选择平台查看评价详情" />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { candidateAPI, rateEntryAPI, ratePlatformAPI, judgeAPI } from '@/utils/api'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { PLATFORMS } from '@/utils/constants'

const activeTab = ref('person')
const candidates = ref([])
const judges = ref([])
const judgeMap = ref({})

const selectedCandidate = ref(null)
const selectedPlatform = ref(null)
const personDetails = ref([])
const platformDetails = ref([])
const ratingStats = ref({
  changshe: { total: 0, rated: 0, unrated: 0, unratedJudges: [] },
  liudong: { total: 0, rated: 0, unrated: 0, unratedJudges: [] }
})

// 加载评委列表
const loadJudges = async () => {
  try {
    const res = await judgeAPI.getAll()
    judges.value = res.data || []
    judges.value.forEach(judge => {
      judgeMap.value[judge.id] = judge.name
    })
  } catch (error) {
    ElMessage.error('加载评委列表失败')
  }
}

// 加载候选人列表
const loadCandidates = async () => {
  try {
    const res = await candidateAPI.getAll()
    candidates.value = res.data || []
  } catch (error) {
    ElMessage.error('加载候选人列表失败')
  }
}

// 加载人员评分详情
const loadPersonDetails = async () => {
  if (!selectedCandidate.value) return

  try {
    const res = await rateEntryAPI.getAll({
      filter: JSON.stringify({ candidateId: selectedCandidate.value })
    })

    personDetails.value = (res.data || []).map(entry => ({
      ...entry,
      judgeName: judgeMap.value[entry.judgeId] || `评委${entry.judgeId}`,
      parsedDetails: entry.details ? JSON.parse(entry.details) : null
    }))

    // 计算评分统计
    calculateRatingStats()
  } catch (error) {
    ElMessage.error('加载评分详情失败')
  }
}

// 计算评分统计
const calculateRatingStats = () => {
  const candidate = candidates.value.find(c => c.id === selectedCandidate.value)
  if (!candidate) return

  // 已评价的评委ID集合
  const ratedJudgeIds = new Set(personDetails.value.map(d => d.judgeId))

  // 常设评委统计
  const changsheJudges = judges.value.filter(j => j.type === 'changshe')
  const changsheRated = changsheJudges.filter(j => ratedJudgeIds.has(j.id))
  const changsheUnrated = changsheJudges.filter(j => !ratedJudgeIds.has(j.id))

  ratingStats.value.changshe = {
    total: changsheJudges.length,
    rated: changsheRated.length,
    unrated: changsheUnrated.length,
    unratedJudges: changsheUnrated.map(j => j.name)
  }

  // 流动评委统计 - 需要根据权限判断
  const liudongJudges = judges.value.filter(j => j.type === 'liudong')
  const eligibleLiudongJudges = liudongJudges.filter(judge => {
    // 检查是否有权限评价该候选人
    const judgePlatforms = judge.platform ? judge.platform.split('|') : []

    // 只能给本平台的人打分
    if (!judgePlatforms.includes(candidate.platform)) {
      return false
    }

    // 根据评委职级判断
    if (judge.level === 'xuezhe') {
      // 平台学者可以给研究员、工程师、聘用人员打分
      return ['yanjiuyuan', 'gongchengshi', 'pinyong'].includes(candidate.level)
    } else if (judge.level === 'yanjiuyuan') {
      // 研究员只能给聘用人员打分
      return candidate.level === 'pinyong'
    } else if (judge.level === 'gongchengshi') {
      // 工程师只能给聘用人员打分
      return candidate.level === 'pinyong'
    }

    return false
  })

  const liudongRated = eligibleLiudongJudges.filter(j => ratedJudgeIds.has(j.id))
  const liudongUnrated = eligibleLiudongJudges.filter(j => !ratedJudgeIds.has(j.id))

  ratingStats.value.liudong = {
    total: eligibleLiudongJudges.length,
    rated: liudongRated.length,
    unrated: liudongUnrated.length,
    unratedJudges: liudongUnrated.map(j => j.name)
  }
}

// 加载平台评价详情
const loadPlatformDetails = async () => {
  if (!selectedPlatform.value) return

  try {
    const res = await ratePlatformAPI.getAll({
      filter: JSON.stringify({ platform: selectedPlatform.value })
    })

    platformDetails.value = (res.data || []).map(entry => ({
      ...entry,
      judgeName: judgeMap.value[entry.judgeId] || `评委${entry.judgeId}`
    }))
  } catch (error) {
    ElMessage.error('加载平台评价失败')
  }
}

// 刷新人员评分详情
const refreshPersonDetails = async () => {
  if (!selectedCandidate.value) return
  await loadPersonDetails()
  ElMessage.success('刷新成功')
}

// 刷新平台评价详情
const refreshPlatformDetails = async () => {
  if (!selectedPlatform.value) return
  await loadPlatformDetails()
  ElMessage.success('刷新成功')
}

const handleTabChange = () => {
  personDetails.value = []
  platformDetails.value = []
  selectedCandidate.value = null
  selectedPlatform.value = null
}

onMounted(async () => {
  await loadJudges()
  await loadCandidates()
})
</script>

<style scoped>
.details-page h2 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.detail-item {
  margin: 5px 0;
}

.detail-key {
  font-weight: bold;
  color: #666;
}

.detail-value {
  margin-left: 10px;
  color: #409eff;
}
</style>
