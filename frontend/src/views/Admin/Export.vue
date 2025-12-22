<template>
  <div class="export-page">
    <el-card>
      <template #header>
        <h2>数据导出</h2>
      </template>

      <div class="export-content">
        <p class="description">
          导出所有评分数据到 Excel 文件，包含以下内容：
        </p>
        <ul class="sheet-list">
          <li>Sheet1: 人员总分统计</li>
          <li>Sheet2: 平台评价汇总</li>
          <li>Sheet3: 研究员评分详情</li>
          <li>Sheet4: 工程师评分详情</li>
          <li>Sheet5: 项目聘用人员评分详情</li>
        </ul>

        <el-button 
          type="primary" 
          size="large" 
          @click="exportData" 
          :loading="loading"
          :icon="loading ? '' : 'Download'"
        >
          {{ loading ? '导出中...' : '导出数据' }}
        </el-button>

        <el-progress 
          v-if="loading" 
          :percentage="progress" 
          :status="progress === 100 ? 'success' : ''"
          style="margin-top: 20px;"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { candidateAPI, rateEntryAPI, ratePlatformAPI, judgeAPI } from '@/utils/api'
import * as XLSX from 'xlsx'
import { formatLevel } from '@/utils/constants'

const loading = ref(false)
const progress = ref(0)

const exportData = async () => {
  loading.value = true
  progress.value = 0

  try {
    // 加载基础数据
    const [candidatesRes, judgesRes, platformsRes] = await Promise.all([
      candidateAPI.getAll(),
      judgeAPI.getAll(),
      ratePlatformAPI.getAll()
    ])

    progress.value = 20

    const candidates = candidatesRes.data || []
    const judges = judgesRes.data || []
    const platformRatings = platformsRes.data || []

    // 创建评委ID到姓名的映射
    const judgeMap = {}
    judges.forEach(judge => {
      judgeMap[judge.id] = judge.name
    })

    // Sheet1: 人员总分
    const sheet1Data = candidates.map(c => ({
      'ID': c.id,
      '姓名': c.name,
      '平台': c.platform,
      '等级': formatLevel(c.level),
      '所领导评价人数': c.num1,
      '所领导平均分': c.num1 > 0 ? (c.score1 / c.num1).toFixed(2) : '-',
      '负责人评价人数': c.num2,
      '负责人平均分': c.num2 > 0 ? (c.score2 / c.num2).toFixed(2) : '-',
      '流动评价人数': c.num3,
      '流动平均分': c.num3 > 0 ? (c.score3 / c.num3).toFixed(2) : '-',
      '加权总分': c.totalScore.toFixed(2)
    }))

    progress.value = 40

    // Sheet2: 平台评价
    const sheet2Data = platformRatings.map(p => ({
      '平台': p.platform,
      '评委': judgeMap[p.judgeId] || `评委${p.judgeId}`,
      '评价': p.comment
    }))

    progress.value = 50

    // 获取所有评分详情
    const allEntries = []
    for (let i = 0; i < candidates.length; i++) {
      const res = await rateEntryAPI.getAll({
        filter: JSON.stringify({ candidateId: candidates[i].id })
      })
      if (res.data) {
        allEntries.push(...res.data.map(entry => ({
          ...entry,
          candidateName: candidates[i].name,
          candidatePlatform: candidates[i].platform,
          candidateLevel: candidates[i].level
        })))
      }
      progress.value = 50 + Math.floor((i / candidates.length) * 30)
    }

    // Sheet3-5: 按等级分类的评分详情
    const yanjiuyuanEntries = []
    const gongchengshiEntries = []
    const pinyongEntries = []

    allEntries.forEach(entry => {
      const details = entry.details ? JSON.parse(entry.details) : {}
      const baseInfo = {
        '候选人': entry.candidateName,
        '平台': entry.candidatePlatform,
        '评委': judgeMap[entry.judgeId] || `评委${entry.judgeId}`,
        '总分': entry.score
      }

      if (entry.candidateLevel === 'yanjiuyuan' || entry.candidateLevel === 'gongchengshi') {
        const record = {
          ...baseInfo,
          '工作完成度': details['科研工作进展与产出.工作完成度'] || 0,
          '完成质量及创新性': details['科研工作进展与产出.完成质量及创新性'] || 0,
          '论文/基金/专利/人才培养': details['科研工作进展与产出.论文/基金/专利/人才培养'] || 0,
          '本团队内非科研的服务工作': details['本团队内非科研的服务工作'] || 0,
          '其他服务工作': details['其他服务工作'] || 0,
          '评语': details['评语'] || ''
        }
        
        if (entry.candidateLevel === 'yanjiuyuan') {
          yanjiuyuanEntries.push(record)
        } else {
          gongchengshiEntries.push(record)
        }
      } else if (entry.candidateLevel === 'pinyong') {
        pinyongEntries.push({
          ...baseInfo,
          '岗位职责履行情况': details['岗位职责履行情况'] || 0,
          '团队协作与服务意识': details['团队协作与服务意识'] || 0,
          '责任意识与专业水平': details['责任意识与专业水平'] || 0,
          '评语': details['评语'] || ''
        })
      }
    })

    progress.value = 90

    // 创建工作簿
    const wb = XLSX.utils.book_new()

    // 添加各个sheet
    const ws1 = XLSX.utils.json_to_sheet(sheet1Data)
    XLSX.utils.book_append_sheet(wb, ws1, '人员总分')

    const ws2 = XLSX.utils.json_to_sheet(sheet2Data)
    XLSX.utils.book_append_sheet(wb, ws2, '平台评价')

    const ws3 = XLSX.utils.json_to_sheet(yanjiuyuanEntries.length > 0 ? yanjiuyuanEntries : [{ '提示': '暂无数据' }])
    XLSX.utils.book_append_sheet(wb, ws3, '研究员序列评分详情')

    const ws4 = XLSX.utils.json_to_sheet(gongchengshiEntries.length > 0 ? gongchengshiEntries : [{ '提示': '暂无数据' }])
    XLSX.utils.book_append_sheet(wb, ws4, '工程师序列评分详情')

    const ws5 = XLSX.utils.json_to_sheet(pinyongEntries.length > 0 ? pinyongEntries : [{ '提示': '暂无数据' }])
    XLSX.utils.book_append_sheet(wb, ws5, '项目聘用人员评分详情')

    // 导出文件
    const fileName = `评分数据_${new Date().toISOString().slice(0, 10)}.xlsx`
    XLSX.writeFile(wb, fileName)

    progress.value = 100
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败：' + (error.message || '未知错误'))
  } finally {
    setTimeout(() => {
      loading.value = false
      progress.value = 0
    }, 1000)
  }
}
</script>

<style scoped>
.export-page h2 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.export-content {
  padding: 20px;
}

.description {
  font-size: 16px;
  color: #666;
  margin-bottom: 20px;
}

.sheet-list {
  margin: 20px 0;
  padding-left: 20px;
}

.sheet-list li {
  margin: 10px 0;
  color: #333;
  font-size: 15px;
}
</style>
