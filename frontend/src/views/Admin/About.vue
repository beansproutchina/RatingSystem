<template>
  <div class="about-page">
    <el-card>
      <template #header>
        <h2>关于</h2>
      </template>

      <div class="about-content">
        <div class="info-section">
          <h3>系统信息</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="系统名称">
              2025年度李政道研究所考核交流会评分系统
            </el-descriptions-item>
            <el-descriptions-item label="版本">
              v1.0.0
            </el-descriptions-item>
            <el-descriptions-item label="开发时间">
              2025年12月
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="info-section">
          <h3>开发者</h3>
          <p class="developer-info">
            曹镐喆 18560929809
          </p>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
</script>

<style scoped>
.about-page h2 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.about-content {
  padding: 20px;
}

.info-section {
  margin-bottom: 30px;
}

.info-section h3 {
  font-size: 18px;
  color: #333;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 2px solid #409eff;
}

.feature-list {
  list-style: none;
  padding: 0;
}

.feature-list li {
  margin: 10px 0;
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
  line-height: 1.6;
}

.feature-list strong {
  color: #409eff;
}

.developer-info {
  font-size: 16px;
  color: #666;
  line-height: 1.8;
}
</style>
