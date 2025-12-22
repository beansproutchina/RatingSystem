<template>
  <div class="reset-page">
    <el-card>
      <template #header>
        <h2>重置评分状态</h2>
      </template>

      <div class="reset-content">
        <el-alert
          title="危险操作"
          type="warning"
          description="重置评分状态将清空所有评分数据和平台评价，此操作不可恢复！"
          :closable="false"
          show-icon
          style="margin-bottom: 20px;"
        />

        <p class="description">
          重置后将清空以下数据：
        </p>
        <ul class="data-list">
          <li>所有人员评分记录</li>
          <li>所有平台评价记录</li>
          <li>所有评委的在线状态</li>
          <li>所有候选人的评分统计数据</li>
        </ul>

        <el-button 
          type="danger" 
          size="large" 
          @click="confirmReset"
          :loading="loading"
        >
          重置所有评分数据
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { rateAPI } from '@/utils/api'

const loading = ref(false)

const confirmReset = async () => {
  try {
    await ElMessageBox.confirm(
      '确认要重置所有评分数据吗？此操作不可恢复！',
      '确认重置',
      {
        confirmButtonText: '确认重置',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )

    // 二次确认
    await ElMessageBox.confirm(
      '这是最后的警告！重置后所有评分数据将永久丢失，请再次确认！',
      '最终确认',
      {
        confirmButtonText: '我已知晓风险，确认重置',
        cancelButtonText: '取消',
        type: 'error',
        confirmButtonClass: 'el-button--danger'
      }
    )

    // 输入二级密码验证
    const { value: password } = await ElMessageBox.prompt(
      '请输入二级密码以完成重置操作',
      '密码验证',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputType: 'password',
        inputPlaceholder: '请输入二级密码',
        inputValidator: (value) => {
          if (!value) {
            return '密码不能为空'
          }
          if (value !== 'tdli2025') {
            return '密码错误'
          }
          return true
        }
      }
    )

    loading.value = true
    await rateAPI.clear()
    
    ElMessage.success('重置成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '重置失败')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.reset-page h2 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.reset-content {
  padding: 20px;
}

.description {
  font-size: 16px;
  color: #666;
  margin-bottom: 20px;
}

.data-list {
  margin: 20px 0 30px 0;
  padding-left: 20px;
}

.data-list li {
  margin: 10px 0;
  color: #f56c6c;
  font-size: 15px;
}
</style>
