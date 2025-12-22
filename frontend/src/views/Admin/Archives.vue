<template>
  <div class="archives-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <h2>PDF自评表管理</h2>
          <el-button type="primary" @click="refreshData">刷新</el-button>
        </div>
      </template>

      <el-tabs v-model="activeTab">
        <!-- 人员自评表 -->
        <el-tab-pane label="人员自评表" name="person">
          <el-table :data="candidates" border stripe>
            <el-table-column prop="id" label="ID" width="60" />
            <el-table-column prop="name" label="姓名" width="120" />
            <el-table-column prop="platform" label="平台" width="150" />
            <el-table-column prop="level" label="等级" width="120">
              <template #default="{ row }">
                {{ formatLevel(row.level) }}
              </template>
            </el-table-column>
            <el-table-column label="自评表状态" width="120" align="center">
              <template #default="{ row }">
                <el-tag :type="row.archiveURL ? 'success' : 'info'">
                  {{ row.archiveURL ? '已上传' : '未上传' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="300" align="center">
              <template #default="{ row }">
                <el-button 
                  v-if="row.archiveURL" 
                  type="primary" 
                  size="small" 
                  @click="previewArchive(row.id, row.name)"
                >
                  预览
                </el-button>
                <el-upload
                  :action="`/api/updateCandidateArchive`"
                  :data="{ candidateId: row.id }"
                  :show-file-list="false"
                  :on-success="() => handleUploadSuccess(row.id)"
                  :on-error="() => handleUploadError(row.id)"
                  :before-upload="(file) => beforeUpload(file, row.id)"
                  accept=".pdf"
                  style="display: inline-block; margin-left: 10px;"
                >
                  <el-button 
                    type="warning" 
                    size="small"
                    :loading="uploadingIds.has(row.id)"
                  >
                    {{ row.archiveURL ? '更新自评表' : '上传自评表' }}
                  </el-button>
                </el-upload>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 平台自评表 -->
        <el-tab-pane label="平台自评表" name="platform">
          <el-table :data="platformList" border stripe>
            <el-table-column prop="name" label="平台名称" width="200" />
            <el-table-column label="自评表状态" width="120" align="center">
              <template #default="{ row }">
                <el-tag :type="row.hasArchive ? 'success' : 'info'">
                  {{ row.hasArchive ? '已上传' : '未上传' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="300" align="center">
              <template #default="{ row }">
                <el-button 
                  v-if="row.hasArchive" 
                  type="primary" 
                  size="small" 
                  @click="previewPlatformArchive(row.id, row.name)"
                >
                  预览
                </el-button>
                <el-upload
                  :action="`/api/updateCandidateArchive`"
                  :data="{ candidateId: row.id }"
                  :show-file-list="false"
                  :on-success="() => handlePlatformUploadSuccess(row.id)"
                  :on-error="() => handleUploadError(row.id)"
                  :before-upload="(file) => beforeUpload(file, row.id)"
                  accept=".pdf"
                  style="display: inline-block; margin-left: 10px;"
                >
                  <el-button 
                    type="warning" 
                    size="small"
                    :loading="uploadingIds.has(row.id)"
                  >
                    {{ row.hasArchive ? '更新自评表' : '上传自评表' }}
                  </el-button>
                </el-upload>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- PDF预览对话框 -->
    <el-dialog 
      v-model="previewVisible" 
      :title="`自评表预览 - ${previewTitle}`" 
      width="80%"
      top="10vh"
      destroy-on-close
    >
      <div class="pdf-preview">
        <VuePdfEmbed v-if="previewUrl" :source="previewUrl" />
        <el-empty v-else description="自评表加载失败" />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { candidateAPI, archiveAPI } from '@/utils/api'
import { PLATFORMS, formatLevel, COS_BASE_URL } from '@/utils/constants'
import VuePdfEmbed from 'vue-pdf-embed'

const activeTab = ref('person')
const candidates = ref([])
const uploadingIds = ref(new Set())
const platformList = ref([])
const previewVisible = ref(false)
const previewUrl = ref('')
const previewTitle = ref('')

// 初始化平台列表
const initPlatformList = () => {
  platformList.value = PLATFORMS.map(name => ({
    id: `platform_${name}`,
    name,
    hasArchive: false
  }))
}

const loadCandidates = async () => {
  try {
    const res = await candidateAPI.getAll()
    candidates.value = res.data || []
  } catch (error) {
    ElMessage.error('加载候选人列表失败')
  }
}

const checkPlatformArchives = async () => {
  // 通过HEAD请求检查平台自评表是否存在
  for (const platform of platformList.value) {
    try {
      const archiveKey = `archives/${platform.id}/archive.pdf`
      const url = `${COS_BASE_URL}/${archiveKey}`
      const response = await fetch(url, { method: 'HEAD' })
      platform.hasArchive = response.ok
    } catch {
      platform.hasArchive = false
    }
  }
}

const refreshData = async () => {
  await loadCandidates()
  await checkPlatformArchives()
  ElMessage.success('数据已刷新')
}

const previewArchive = (candidateId, name) => {
  const candidate = candidates.value.find(c => c.id === candidateId)
  if (candidate?.archiveURL) {
    previewTitle.value = name
    previewUrl.value = `${COS_BASE_URL}/${candidate.archiveURL}`
    previewVisible.value = true
  }
}

const previewPlatformArchive = (platformId, name) => {
  const archiveKey = `archives/${platformId}/archive.pdf`
  previewTitle.value = name
  previewUrl.value = `${COS_BASE_URL}/${archiveKey}`
  previewVisible.value = true
}

const beforeUpload = (file, id) => {
  const isPDF = file.type === 'application/pdf'
  const isLt50M = file.size / 1024 / 1024 < 50

  if (!isPDF) {
    ElMessage.error('只能上传PDF格式的文件!')
    return false
  }
  if (!isLt50M) {
    ElMessage.error('文件大小不能超过50MB!')
    return false
  }
  
  // 添加到上传中列表
  uploadingIds.value.add(id)
  return true
}

const handleUploadSuccess = async (id) => {
  uploadingIds.value.delete(id)
  ElMessage.success('自评表上传成功')
  await loadCandidates()
}

const handlePlatformUploadSuccess = async (id) => {
  uploadingIds.value.delete(id)
  ElMessage.success('平台自评表上传成功')
  await checkPlatformArchives()
}

const handleUploadError = (id) => {
  uploadingIds.value.delete(id)
  ElMessage.error('自评表上传失败，请重试')
}

onMounted(() => {
  initPlatformList()
  loadCandidates()
  checkPlatformArchives()
})
</script>

<style scoped>
.archives-page {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h2 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.pdf-preview {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}
</style>
