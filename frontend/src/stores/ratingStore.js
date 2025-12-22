import { reactive } from 'vue'
import { rateEntryAPI, ratePlatformAPI } from '@/utils/api'

export const ratingStore = reactive({
  currentJudge: null,
  candidates: [],
  ratedCandidateIds: [],
  ratedPlatforms: [],
  ratedEntries: [], // 存储评分详情
  dataLoaded: false, // 标记是否已加载过数据
  
  // 初始化评委和候选人数据
  init(judge, candidates) {
    this.currentJudge = judge
    this.candidates = candidates
    this.dataLoaded = false // 重置加载状态
  },
  
  // 加载已评价数据
  async loadRatedData() {
    if (!this.currentJudge) return
    if (this.dataLoaded) return // 已加载过，不重复加载
    
    try {
      // 加载已评价的人员
      const personRes = await rateEntryAPI.getAll({
        filter: JSON.stringify({ judgeId: this.currentJudge.id })
      })
      const entries = personRes.data || []
      const candidateIds = entries.map(entry => entry.candidateId)
      
      // 加载已评价的平台
      const platformRes = await ratePlatformAPI.getAll({
        filter: JSON.stringify({ judgeId: this.currentJudge.id })
      })
      const platforms = (platformRes.data || []).map(entry => entry.platform)
      
      this.setRatedData(candidateIds, platforms, entries)
      this.dataLoaded = true // 标记已加载
    } catch (error) {
      console.error('加载已评价数据失败:', error)
      throw error
    }
  },
  
  // 设置已评价数据
  setRatedData(candidateIds, platforms, entries = []) {
    this.ratedCandidateIds = candidateIds
    this.ratedPlatforms = platforms
    this.ratedEntries = entries
  },
  
  // 标记平台已评价
  markPlatformRated(platformName) {
    if (!this.ratedPlatforms.includes(platformName)) {
      this.ratedPlatforms.push(platformName)
    }
  },
  
  // 标记人员已评价
  markPersonRated(candidateId, score) {
    if (!this.ratedCandidateIds.includes(candidateId)) {
      this.ratedCandidateIds.push(candidateId)
    }
    // 更新或添加评分记录
    const existingIndex = this.ratedEntries.findIndex(e => e.candidateId === candidateId)
    if (existingIndex >= 0) {
      this.ratedEntries[existingIndex].score = score
    } else {
      this.ratedEntries.push({ candidateId, score })
    }
  },
  
  // 清空数据
  clear() {
    this.currentJudge = null
    this.candidates = []
    this.ratedEntries = []
    this.ratedCandidateIds = []
    this.ratedPlatforms = []
    this.dataLoaded = false
  }
})
