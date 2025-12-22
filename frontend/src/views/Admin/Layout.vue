<template>
  <div class="admin-layout">
    <el-container>
      <!-- 侧边栏 -->
      <el-aside :width="collapsed ? '64px' : '200px'" class="sidebar">
        <div class="sidebar-header">
          <h2 v-show="!collapsed">管理后台</h2>
          <el-button 
            :icon="collapsed ? 'Expand' : 'Fold'" 
            @click="toggleCollapse" 
            text
          />
        </div>
        <el-menu
          :default-active="currentRoute"
          :collapse="collapsed"
          router
          @select="handleSelect"
        >
          <el-menu-item index="/admin/judges">
            <el-icon><User /></el-icon>
            <template #title>评委管理</template>
          </el-menu-item>
          <el-menu-item index="/admin/overview">
            <el-icon><DataAnalysis /></el-icon>
            <template #title>评分总览</template>
          </el-menu-item>
          <el-menu-item index="/admin/details">
            <el-icon><Document /></el-icon>
            <template #title>评分详情</template>
          </el-menu-item>
          <el-menu-item index="/admin/export">
            <el-icon><Download /></el-icon>
            <template #title>数据导出</template>
          </el-menu-item>
          <el-menu-item index="/admin/archives">
            <el-icon><Folder /></el-icon>
            <template #title>PDF自评表管理</template>
          </el-menu-item>
          <el-menu-item index="/admin/reset">
            <el-icon><RefreshLeft /></el-icon>
            <template #title>重置评分</template>
          </el-menu-item>
          <el-menu-item index="/admin/about">
            <el-icon><InfoFilled /></el-icon>
            <template #title>关于</template>
          </el-menu-item>
        </el-menu>
      </el-aside>

      <!-- 主内容区 -->
      <el-container>
        <el-header class="header">
          <h1>2025年度李政道研究所考核交流会评分系统</h1>
          <div class="header-actions">
            <el-button type="primary" @click="goToRating">进入评分界面</el-button>
            <el-button type="danger" @click="handleLogout">退出登录</el-button>
          </div>
        </el-header>
        <el-main class="main-content">
          <router-view />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox, ElMessage } from 'element-plus'
import { 
  User, 
  DataAnalysis, 
  Document, 
  Download,
  Folder,
  RefreshLeft, 
  InfoFilled 
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()

const collapsed = ref(false)

const currentRoute = computed(() => route.path)

const toggleCollapse = () => {
  collapsed.value = !collapsed.value
}

const handleSelect = (index) => {
  router.push(index)
}

const goToRating = () => {
  router.push('/rating')
}

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确认退出登录？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    sessionStorage.removeItem('adminAuth')
    ElMessage.success('已退出登录')
    router.push('/admin/login')
  } catch {
    // 用户取消
  }
}
</script>

<style scoped>
.admin-layout {
  height: 100vh;
  overflow: hidden;
}

.el-container {
  height: 100%;
}

.sidebar {
  background-color: #304156;
  transition: width 0.3s;
  overflow-x: hidden;
}

.sidebar-header {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  color: #fff;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 18px;
  white-space: nowrap;
}

.sidebar-header .el-button {
  color: #fff;
}

:deep(.el-menu) {
  border-right: none;
  background-color: #304156;
}

:deep(.el-menu-item) {
  color: #bfcbd9;
}

:deep(.el-menu-item:hover) {
  background-color: #263445 !important;
  color: #fff;
}

:deep(.el-menu-item.is-active) {
  background-color: #409eff !important;
  color: #fff;
}

.header {
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.header h1 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.main-content {
  background-color: #f0f2f5;
  padding: 20px;
  overflow-y: auto;
}

@media (max-width: 768px) {
  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    z-index: 1000;
  }
  
  .sidebar.collapsed {
    transform: translateX(-100%);
  }
  
  .header h1 {
    font-size: 16px;
  }
}
</style>
