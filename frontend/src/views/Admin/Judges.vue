<template>
  <div class="judges-page">
    <el-card>
      <template #header>
        <h2>评委管理</h2>
      </template>

      <el-table :data="judges" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="姓名" width="280" />
        <el-table-column prop="type" label="类型" width="100" :formatter="formatType" />
        <el-table-column prop="platform" label="平台" />
        <el-table-column prop="level" label="职称" width="120" :formatter="formatLevel" />
        <el-table-column prop="online" label="在线状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.online ? 'success' : 'info'">
              {{ row.online ? '在线' : '离线' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.online"
              type="warning"
              size="small"
              @click="setOffline(row)"
            >
              设为离线
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { judgeAPI } from '@/utils/api'
import { ElMessage } from 'element-plus'
import { LEVEL_MAP, JUDGE_TYPE_MAP } from '@/utils/constants'

const judges = ref([])
let timer = null

const loadJudges = async () => {
  try {
    const res = await judgeAPI.getAll()
    judges.value = res.data || []
  } catch (error) {
    ElMessage.error('加载评委列表失败')
  }
}

const formatType = (row) => {
  return JUDGE_TYPE_MAP[row.type] || row.type
}

const formatLevel = (row) => {
  return LEVEL_MAP[row.level] || row.level
}

const setOffline = async (judge) => {
  try {
    await judgeAPI.online(judge.id, false)
    ElMessage.success(`已将 ${judge.name.split('-').slice(-1)[0]} 设为离线`)
    await loadJudges()
  } catch (error) {
    ElMessage.error('设置离线失败')
  }
}

onMounted(() => {
  loadJudges()
  // 每5秒刷新一次
  timer = setInterval(loadJudges, 5000)
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<style scoped>
.judges-page h2 {
  margin: 0;
  font-size: 20px;
  color: #333;
}
</style>
