<template>
  <div class="person-container">
    <van-nav-bar :title="candidate?.name || '人员评价'" left-text="返回" left-arrow @click-left="goBack">
      <template #right>
        <van-button size="small" type="primary" @click="showArchive" v-if="candidate?.archiveURL">
          查看自评表
        </van-button>
      </template>
    </van-nav-bar>

    <div class="content">
      <div class="candidate-info">
        <van-tag plain size="large">{{ candidate?.platform }}</van-tag>
        <van-tag plain type="primary" size="large">{{ formatLevel(candidate?.level) }}</van-tag>
      </div>

      <!-- 研究员/工程师评分表单 -->
      <van-form v-if="candidate?.level === 'yanjiuyuan' || candidate?.level === 'gongchengshi'" ref="formRef1">

        <van-cell-group title="科研工作进展与产出" inset>
          <van-field 
            v-model.number="form1.score1" 
            type="digit" 
            label="工作完成度"
            placeholder="请输入分数"
            name="score1"
            min="0"
            max="30"
            label-width="40vw"
            :rules="[{ required: true, message: '请填写分数' }]"
          >
            <template #extra>/30</template>
          </van-field>

          <van-field 
            v-model.number="form1.score2" 
            type="digit" 
            label="完成质量及创新性"
            placeholder="请输入分数"
            name="score2"
            min="0"
            max="40"
            
            label-width="40vw"
            :rules="[{ required: true, message: '请填写分数' }]"
          >
            <template #extra>/40</template>
          </van-field>

          <van-field 
            v-model.number="form1.score3" 
            type="digit" 
            label="论文/基金/专利/人才培养"
            placeholder="请输入分数"
            name="score3"
            min="0"
            max="10"
            
            label-width="40vw"
            :rules="[{ required: true, message: '请填写分数' }]"
          >
            <template #extra>/10</template>
          </van-field>
        </van-cell-group>

        <van-cell-group title="服务" inset>
          <van-field 
            v-model.number="form1.score4" 
            type="digit" 
            label="本团队内非科研的服务工作"
            placeholder="请输入分数"
            name="score4"
            min="0"
            max="10"
            
            label-width="40vw"
            :rules="[{ required: true, message: '请填写分数' }]"
          >
            <template #extra>/10</template>
          </van-field>

          <van-field 
            v-model.number="form1.score5" 
            type="digit" 
            label="其他服务工作"
            placeholder="请输入分数"
            name="score5"
            min="0"
            max="10"
            
            label-width="40vw"
            :rules="[{ required: true, message: '请填写分数' }]"
          >
            <template #extra>/10</template>
          </van-field>
        </van-cell-group>

        <van-cell-group title="评语" inset>
          <van-cell>
            <van-field v-model="form1.comment" rows="3" autosize type="textarea" maxlength="1000" placeholder="请输入评语（可选）"
              show-word-limit />
          </van-cell>

        </van-cell-group>


        <van-cell-group inset title=" ">
          <van-cell title="总分">
           <span class="total-score">{{ totalScore1 }} 分</span>
           </van-cell>
        </van-cell-group>

        <div class="button-group">
          <van-button type="primary" size="large" block @click="submit" :loading="loading">
            {{ isEditMode ? '修改评分' : '提交评分' }}
          </van-button>
          <van-button size="large" block @click="goBack">取消</van-button>
        </div>
      </van-form>

      <!-- 聘用人员评分表单 -->
      <van-form v-else-if="candidate?.level === 'pinyong'" ref="formRef2">
        <van-cell-group inset title="评分">
          <van-field 
            v-model.number="form2.score1" 
            type="digit" 
            label="岗位职责履行情况"
            placeholder="请输入分数"
            name="score1"
            min="0"
            max="40"
            
            label-width="40vw"
            :rules="[{ required: true, message: '请填写分数' }]"
          >
            <template #extra>/40</template>
          </van-field>

          <van-field 
            v-model.number="form2.score2" 
            type="digit" 
            label="团队协作与服务意识"
            placeholder="请输入分数"
            name="score2"
            min="0"
            max="30"
            
            label-width="40vw"
            :rules="[{ required: true, message: '请填写分数' }]"
          >
            <template #extra>/30</template>
          </van-field>

          <van-field 
            v-model.number="form2.score3" 
            type="digit" 
            label="责任意识与专业水平"
            placeholder="请输入分数"
            name="score3"
            min="0"
            max="30"
            
            label-width="40vw"
            :rules="[{ required: true, message: '请填写分数' }]"
          >
            <template #extra>/30</template>
          </van-field>
        </van-cell-group>

        <van-cell-group title="评语" inset>
          <van-cell>
            <van-field v-model="form2.comment" rows="3" autosize type="textarea" maxlength="1000" placeholder="请输入评语（可选）"
              show-word-limit />
          </van-cell>

        </van-cell-group>



        <van-cell-group inset title=" ">
          <van-cell title="总分">
           <span class="total-score">{{ totalScore2 }} 分</span>
           </van-cell>
        </van-cell-group>


        <div class="button-group">
          <van-button type="primary" size="large" block @click="submit" :loading="loading">
            {{ isEditMode ? '修改评分' : '提交评分' }}
          </van-button>
          <van-button size="large" block @click="goBack">取消</van-button>
        </div>
      </van-form>
    </div>

    <!-- PDF预览弹框 -->
    <PdfViewer v-model:show="pdfVisible" :title="`${candidate?.name} - 自评表预览`" :url="pdfUrl" />
    
    <!-- 全屏加载覆盖层 -->
    <van-overlay :show="pageLoading" z-index="9999">
      <div class="loading-wrapper">
        <van-loading size="48px" vertical>加载中...</van-loading>
      </div>
    </van-overlay>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { rateAPI, rateEntryAPI } from '@/utils/api'
import { ratingStore } from '@/stores/ratingStore'
import { formatLevel, COS_BASE_URL } from '@/utils/constants'
import PdfViewer from '@/components/PdfViewer.vue'

const router = useRouter()
const route = useRoute()

const candidate = ref(null)
const loading = ref(false)
const pageLoading = ref(false)
const formRef1 = ref(null)
const formRef2 = ref(null)
const pdfVisible = ref(false)
const pdfUrl = ref('')
const isEditMode = ref(false)

// 研究员/工程师表单
const form1 = ref({
  score1: null,
  score2: null,
  score3: null,
  score4: null,
  score5: null,
  comment: ''
})

// 聘用人员表单
const form2 = ref({
  score1: null,
  score2: null,
  score3: null,
  comment: ''
})

// 计算总分
const totalScore1 = computed(() => {
  const { score1, score2, score3, score4, score5 } = form1.value
  return Number(score1 || 0) + Number(score2 || 0) + Number(score3 || 0) + Number(score4 || 0) + Number(score5 || 0)
})

const totalScore2 = computed(() => {
  const { score1, score2, score3 } = form2.value
  return Number(score1 || 0) + Number(score2 || 0) + Number(score3 || 0)
})

const goBack = () => {
  router.go(-1)
}

const showArchive = () => {
  if (candidate.value?.archiveURL) {
    pdfUrl.value = `${COS_BASE_URL}/${candidate.value.archiveURL}`
    pdfVisible.value = true
  } else {
    showToast({ type: 'fail', message: '该候选人暂无自评表' })
  }
}

// 加载已有评分数据
const loadExistingScore = async (candidateId) => {
  try {
    const result = await rateEntryAPI.getAll({ 
      filter: JSON.stringify({ 
        judgeId: ratingStore.currentJudge.id, 
        candidateId 
      }) 
    })
    
    if (result.data && result.data.length > 0) {
      isEditMode.value = true
      const entry = result.data[0]
      const details = JSON.parse(entry.details)
      
      // 根据候选人级别填充对应表单
      if (candidate.value?.level === 'yanjiuyuan' || candidate.value?.level === 'gongchengshi') {
        form1.value = {
          score1: details['科研工作进展与产出.工作完成度'] || null,
          score2: details['科研工作进展与产出.完成质量及创新性'] || null,
          score3: details['科研工作进展与产出.论文/基金/专利/人才培养'] || null,
          score4: details['本团队内非科研的服务工作'] || null,
          score5: details['其他服务工作'] || null,
          comment: details['评语'] || ''
        }
      } else {
        form2.value = {
          score1: details['岗位职责履行情况'] || null,
          score2: details['团队协作与服务意识'] || null,
          score3: details['责任意识与专业水平'] || null,
          comment: details['评语'] || ''
        }
      }
    }
  } catch (error) {
    console.error('加载已有评分失败:', error)
  }
}

const submit = async () => {
  try {
    // 使用 Vant 内建验证
    const formRef = candidate.value?.level === 'yanjiuyuan' || candidate.value?.level === 'gongchengshi' 
      ? formRef1.value 
      : formRef2.value
    await formRef.validate()

    // 准备提交数据
    let score, details
    if (candidate.value?.level === 'yanjiuyuan' || candidate.value?.level === 'gongchengshi') {
      score = totalScore1.value
      details = {
        '科研工作进展与产出.工作完成度': form1.value.score1,
        '科研工作进展与产出.完成质量及创新性': form1.value.score2,
        '科研工作进展与产出.论文/基金/专利/人才培养': form1.value.score3,
        '本团队内非科研的服务工作': form1.value.score4,
        '其他服务工作': form1.value.score5,
        '评语': form1.value.comment
      }
    } else {
      score = totalScore2.value
      details = {
        '岗位职责履行情况': form2.value.score1,
        '团队协作与服务意识': form2.value.score2,
        '责任意识与专业水平': form2.value.score3,
        '评语': form2.value.comment
      }
    }

    await showConfirmDialog({
      title: isEditMode.value ? '确认修改' : '确认提交',
      message: isEditMode.value ? '确认修改该评分？' : '确认提交该评分？',
      confirmButtonText: '确认',
      cancelButtonText: '取消'
    })

    loading.value = true

    await rateAPI.submitPerson({
      judgeId: ratingStore.currentJudge.id,
      candidateId: candidate.value.id,
      score,
      details: JSON.stringify(details)
    })

    // 标记已评价并保存分数
    ratingStore.markPersonRated(candidate.value.id, score)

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
  const candidateId = parseInt(route.params.id)

  if (!ratingStore.currentJudge) {
    router.push('/rating')
    return
  }

  candidate.value = ratingStore.candidates.find(c => c.id === candidateId)
  if (!candidate.value) {
    showToast({ type: 'fail', message: '未找到该候选人' })
    router.push('/rating/select')
    return
  }

  // 显示全屏加载状态，防止用户在加载期间操作
  pageLoading.value = true
  try {
    // 加载已有评分数据（如果有）
    await loadExistingScore(candidateId)
  } finally {
    pageLoading.value = false
  }
})
</script>

<style scoped>
.person-container {
  min-height: 100vh;
  background-color: #f7f8fa;
}

.content {
  padding-top: 12px;
}

.total-score {
  font-size: 28px;
  font-weight: bold;
  color: #1989fa;
}

.button-group {
  margin: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.candidate-info{
  margin-left: 16px;
  margin-top:16px;
}

.loading-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}
</style>
