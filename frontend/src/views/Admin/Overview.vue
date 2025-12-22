<template>
  <div class="overview-page">
    <el-card>
      <template #header>
        <h2>评分总览</h2>
      </template>

      <el-table :data="candidates" border stripe>
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="platform" label="平台" width="120" />
        <el-table-column prop="level" label="等级" width="100">
          <template #default="{ row }">
            {{ formatLevel(row.level) }}
          </template>
        </el-table-column>
        <el-table-column label="常设评委" align="center">
          <el-table-column label="所领导/研究部主任(20%)" align="center">
            <el-table-column prop="num1" label="评价人数" width="100" align="center" />
            <el-table-column label="平均分" width="100" align="center">
              <template #default="{ row }">
                {{ row.num1 > 0 ? (row.score1 / row.num1).toFixed(2) : '-' }}
              </template>
            </el-table-column>
          </el-table-column>
          <el-table-column label="平台负责人(40%)" align="center">
            <el-table-column prop="num2" label="评价人数" width="100" align="center" />
            <el-table-column label="平均分" width="100" align="center">
              <template #default="{ row }">
                {{ row.num2 > 0 ? (row.score2 / row.num2).toFixed(2) : '-' }}
              </template>
            </el-table-column>
          </el-table-column>
          </el-table-column>
          <el-table-column label="流动评委(40%)" align="center">
          <el-table-column prop="num3" label="评价人数" width="100" align="center" />
          <el-table-column label="平均分" width="100" align="center">
            <template #default="{ row }">
              {{ row.num3 > 0 ? (row.score3 / row.num3).toFixed(2) : '-' }}
            </template>
          </el-table-column>
        </el-table-column>
        <el-table-column label="加权总分" width="100" align="center">
          <template #default="{ row }">
            {{ row.totalScore.toFixed(2) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { candidateAPI } from '@/utils/api'
import { ElMessage } from 'element-plus'
import { formatLevel } from '@/utils/constants'

const candidates = ref([])
let timer = null

const loadCandidates = async () => {
  try {
    const res = await candidateAPI.getAll()
    candidates.value = res.data || []
  } catch (error) {
    ElMessage.error('加载候选人列表失败')
  }
}

onMounted(() => {
  loadCandidates()
  // 每5秒刷新一次
  timer = setInterval(loadCandidates, 5000)
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<style scoped>
.overview-page h2 {
  margin: 0;
  font-size: 20px;
  color: #333;
}
</style>
