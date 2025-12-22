<template>
  <div class="login-container">
    <div class="login-card">
      <h1 class="title">2025年度李政道研究所<br>考核交流会评分系统</h1>

      <van-form @submit="handleLogin">
        <van-cell-group inset>
          <van-field v-model="loginForm.code" name="code" label="工号" placeholder="请输入工号"
            :rules="[{ required: true, message: '请输入工号' }]" clearable />
          <van-field v-model="loginForm.name" name="name" label="姓名" placeholder="请输入姓名"
            :rules="[{ required: true, message: '请输入姓名' }]" clearable />
        </van-cell-group>

        <div style="margin: 24px 16px;">
          <van-button round block type="primary" native-type="submit" :loading="loading" :disabled="dataLoading">
            {{ dataLoading ? '加载中...' : '登录' }}
          </van-button>
        </div>
      </van-form>
    </div>

    <!-- 确认信息弹窗 -->
    <van-dialog v-model:show="confirmVisible" title="确认信息" show-cancel-button @confirm="confirmLogin"
      :before-close="beforeClose" confirm-button-text="确认登录" cancel-button-text="返回">
      <div v-if="selectedJudge" class="judge-info">
        <van-cell-group inset>
          <van-cell title="姓名" :value="selectedJudge.name.split('-').slice(-1)[0]" />
          <van-cell title="类型" :value="formatType(selectedJudge)" />
          <van-cell v-if="selectedJudge.platform" title="平台" :value="selectedJudge.platform" />
          <van-cell v-if="selectedJudge.level" title="职称" :value="formatLevel(selectedJudge)" />
        </van-cell-group>
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { judgeAPI, candidateAPI } from '@/utils/api'
import { ratingStore } from '@/stores/ratingStore'
import { LEVEL_MAP, JUDGE_TYPE_MAP } from '@/utils/constants'

const router = useRouter()
const judges = ref([])
const confirmVisible = ref(false)
const selectedJudge = ref(null)
const loading = ref(false)
const dataLoading = ref(true)
const loginForm = ref({
  code: '',
  name: ''
})

// 生成设备唯一标识
const getDeviceId = () => {
  let deviceId = localStorage.getItem('deviceId')
  if (!deviceId) {
    deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    localStorage.setItem('deviceId', deviceId)
  }
  return deviceId
}

// 保存登录记录
const saveLoginRecord = (judgeId) => {
  const deviceId = getDeviceId()
  localStorage.setItem(`judge_${judgeId}_device`, deviceId)
}

// 检查是否是同一设备
const isSameDevice = (judgeId) => {
  const deviceId = getDeviceId()
  const savedDeviceId = localStorage.getItem(`judge_${judgeId}_device`)
  return savedDeviceId === deviceId
}

// 获取评委列表
const loadJudges = async () => {
  try {
    const res = await judgeAPI.getAll()
    judges.value = res.data || []
  } catch (error) {
    showToast('加载评委列表失败')
  }
}

// 加载候选人列表
const loadCandidates = async () => {
  try {
    const res = await candidateAPI.getAll()
    return res.data || []
  } catch (error) {
    showToast('加载候选人列表失败')
    return []
  }
}

// 处理登录
const handleLogin = async () => {
  const code = loginForm.value.code.trim()
  const name = loginForm.value.name.trim()

  if (!code || !name) {
    showToast('请输入工号和姓名')
    return
  }

  // 查找匹配的评委
  const matchedJudge = judges.value.find(judge => {
    // 工号匹配
    if (judge.code !== code) return false

    // 姓名匹配：取 name 字段最后一个-之后的内容
    const judgeName = judge.name.split('-').slice(-1)[0]
    return judgeName === name
  })

  if (!matchedJudge) {
    showToast('工号或姓名不匹配，请检查后重试')
    return
  }

  // 重新获取该评委的最新状态
  loading.value = true
  try {
    const res = await judgeAPI.getOne(matchedJudge.id)
    const latestJudge = res.data;

    if (!latestJudge) {
      showToast('获取评委信息失败，请重试')
      return
    }

    // 检查最新的在线状态
    if (latestJudge.online) {
      // 如果是同一设备，允许登录
      if (isSameDevice(latestJudge.id)) {
        selectedJudge.value = latestJudge
        confirmVisible.value = true
        return
      }
      // 其他设备不允许登录
      showToast('该评委已在其他设备登录')
      return
    }

    // 不在线，弹出确认框
    selectedJudge.value = latestJudge
    confirmVisible.value = true
  } catch (error) {
    showToast('验证失败，请重试')
  } finally {
    loading.value = false
  }
}

// 格式化类型
const formatType = (row) => {
  return JUDGE_TYPE_MAP[row.type] || row.type
}

// 格式化职称
const formatLevel = (row) => {
  return LEVEL_MAP[row.level] || row.level
}

// 对话框关闭前
const beforeClose = (action) => {
  if (action === 'confirm') {
    return new Promise((resolve) => {
      // 不在这里关闭，让 confirmLogin 处理
      resolve(false)
    })
  }
  return true
}

// 确认登录
const confirmLogin = async () => {
  loading.value = true
  try {
    await judgeAPI.online(selectedJudge.value.id, true)

    // 保存登录记录
    saveLoginRecord(selectedJudge.value.id)

    // 初始化 store
    ratingStore.init(selectedJudge.value, ratingStore.candidates)

    showToast({ type: 'success', message: '登录成功' })
    router.push('/rating/select')
  } catch (error) {
    showToast({ type: 'fail', message: '登录失败' })
  } finally {
    loading.value = false
    confirmVisible.value = false
  }
}

onMounted(async () => {
  // 清空 store
  ratingStore.clear()

  // 预加载评委和候选人列表
  dataLoading.value = true
  try {
    const [judgesData, candidatesData] = await Promise.all([
      loadJudges(),
      loadCandidates()
    ])
    // 将候选人数据存入 store
    ratingStore.candidates = candidatesData
  } catch (error) {
    console.error('加载数据失败:', error)
  } finally {
    dataLoading.value = false
  }
})
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  background-color: #f7f8fa;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.login-card {
  width: 100%;
  max-width: 500px;
  background: white;
  padding: 40px 20px;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.title {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  margin-bottom: 32px;
  line-height: 1.5;
  text-align: center;
}

.judge-info {
  padding: 16px 0;
}
</style>
