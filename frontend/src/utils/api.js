import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 响应拦截器
api.interceptors.response.use(
  response => {
    return response.data
  },
  error => {
    console.error('API Error:', error)
    return Promise.reject(error)
  }
)

// API接口
export const judgeAPI = {
  // 获取所有评委
  getAll: () => api.get('/judges'),
  // 获取评委信息
  getOne: (judgeId) => api.get(`/judges/${judgeId}`),
  // 评委上线
  online: (judgeId, online) => api.post('/judgeOnline', { judgeId, online })
}

export const candidateAPI = {
  // 获取所有候选人
  getAll: () => api.get('/candidates')
}

export const rateAPI = {
  // 提交人员评分
  submitPerson: (data) => api.post('/submitPersonRate', data),
  // 提交平台评价
  submitPlatform: (data) => api.post('/submitPlatformRate', data),
  // 清空评分
  clear: () => api.post('/clearRate')
}

export const rateEntryAPI = {
  // 获取评分记录
  getAll: (params) => api.get('/rateentrys', { params })
}

export const ratePlatformAPI = {
  // 获取平台评价
  getAll: (params) => api.get('/rateplatforms', { params })
}

export const archiveAPI = {
  // 上传/更新自评表
  upload: (candidateId, file) => {
    const formData = new FormData()
    formData.append('candidateId', candidateId)
    formData.append('file', file)
    return api.post('/updateCandidateArchive', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

export default api
