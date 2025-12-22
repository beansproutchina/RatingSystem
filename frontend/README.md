# 李政道研究所评分系统 - 前端

## 项目简介

2025年度李政道研究所考核交流会评分系统的前端应用，使用 Vue 3 + Element Plus 开发。

## 技术栈

- Vue 3
- Vue Router 4
- Element Plus
- Axios
- Vite
- SheetJS (xlsx)

## 功能模块

### 评分界面
- 评委登录
- 选择评价对象（平台/人员）
- 平台评价
- 人员评价（根据类型显示不同表单）

### 管理界面
- 评委管理（实时显示在线状态）
- 评分总览（实时显示统计数据）
- 评分详情（查看详细评分和评语）
- 数据导出（导出为 Excel 文件）
- 重置评分状态
- 关于页面

## 安装依赖

```bash
npm install
```

## 环境变量配置

在项目根目录创建 `.env` 文件（已在 `.gitignore` 中被忽略），配置腾讯云 COS 存储地址：

```bash
cp .env.example .env
```

然后编辑 `.env` 文件，填入实际的 COS 地址：

```env
VITE_COS_BASE_URL=https://your-cos-bucket.cos.your-region.myqcloud.com
```

**注意：** `.env` 文件包含敏感信息，不会被提交到 Git 仓库。

## 开发运行

```bash
npm run dev
```

访问 http://localhost:5173

## 构建生产版本

```bash
npm run build
```

## 注意事项

1. 确保后端服务已启动（默认端口 3000）
2. 评分界面适配移动端和平板设备
3. 管理界面支持响应式布局
4. 自动代理 `/api` 请求到后端服务

## 目录结构

```
frontend/
├── src/
│   ├── views/
│   │   ├── Rating/          # 评分界面
│   │   │   ├── Layout.vue   # 布局
│   │   │   ├── Login.vue    # 登录
│   │   │   ├── Select.vue   # 选择评价对象
│   │   │   ├── Platform.vue # 平台评价
│   │   │   └── Person.vue   # 人员评价
│   │   └── Admin/           # 管理界面
│   │       ├── Layout.vue   # 布局
│   │       ├── Judges.vue   # 评委管理
│   │       ├── Overview.vue # 评分总览
│   │       ├── Details.vue  # 评分详情
│   │       ├── Export.vue   # 数据导出
│   │       ├── Reset.vue    # 重置
│   │       └── About.vue    # 关于
│   ├── router/
│   │   └── index.js         # 路由配置
│   ├── utils/
│   │   └── api.js           # API 接口
│   ├── App.vue
│   └── main.js
├── index.html
├── vite.config.js
└── package.json
```

## API 接口

所有接口前缀为 `/api`

### 评委相关
- GET `/judges` - 获取评委列表
- POST `/judgeOnline` - 评委上线

### 候选人相关
- GET `/candidates` - 获取候选人列表

### 评分相关
- POST `/submitPersonRate` - 提交人员评分
- POST `/submitPlatformRate` - 提交平台评价
- GET `/rateentrys` - 获取评分记录
- GET `/rateplatforms` - 获取平台评价

### 管理相关
- POST `/clearRate` - 清空所有评分
