// 腾讯云 COS 存储地址
export const COS_BASE_URL = import.meta.env.VITE_COS_BASE_URL

// 平台列表
export const PLATFORMS = ['LAP', '拓扑', 'JUST', 'TRIDENT', 'PandaX', '尖端制造实验室']

// 职级映射
export const LEVEL_MAP = {
  'xuezhe': '平台学者',
  'yanjiuyuan': '研究员序列',
  'gongchengshi': '工程师序列',
  'pinyong': '项目聘用人员'
}

// 评委类型映射
export const JUDGE_TYPE_MAP = {
  'changshe': '常设评委',
  'liudong': '流动评委'
}

// 格式化职级
export const formatLevel = (level) => {
  return LEVEL_MAP[level] || level
}

// 格式化评委类型
export const formatJudgeType = (type) => {
  return JUDGE_TYPE_MAP[type] || type
}
