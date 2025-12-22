# 环境变量重构说明

## 修改内容

已将前端项目中所有硬编码的腾讯云 COS 地址 `https://lisuo-1253144067.cos.ap-shanghai.myqcloud.com` 替换为可配置的环境变量。

## 修改的文件

### 新增文件
1. **.env** - 本地环境变量文件（已添加到 .gitignore）
2. **.env.example** - 环境变量模板文件（提交到 Git）
3. **DEPLOYMENT.md** - 部署说明文档

### 修改的文件
1. **src/utils/constants.js** - 添加 `COS_BASE_URL` 常量导出
2. **src/views/Rating/Platform.vue** - 使用环境变量替换硬编码 URL
3. **src/views/Rating/Person.vue** - 使用环境变量替换硬编码 URL
4. **src/views/Admin/Archives.vue** - 使用环境变量替换硬编码 URL
5. **.gitignore** - 添加 `.env` 文件到忽略列表
6. **README.md** - 添加环境变量配置说明

## 使用方法

### 开发环境

1. 复制环境变量模板：
   ```bash
   cd frontend
   cp .env.example .env
   ```

2. 编辑 `.env` 文件，填入实际的 COS 地址（当前值已配置）：
   ```env
   VITE_COS_BASE_URL=https://lisuo-1253144067.cos.ap-shanghai.myqcloud.com
   ```

3. 启动开发服务器：
   ```bash
   npm run dev
   ```

### 生产环境

构建时会自动读取 `.env` 文件中的配置：
```bash
npm run build
```

或者通过命令行传递：
```bash
VITE_COS_BASE_URL=https://your-bucket.cos.your-region.myqcloud.com npm run build
```

## 安全性说明

1. **已添加到 .gitignore**
   - `.env` 文件已被添加到 `.gitignore`
   - 敏感配置不会被提交到 Git 仓库

2. **模板文件**
   - `.env.example` 提供了配置模板
   - 使用占位符 `https://your-cos-bucket.cos.your-region.myqcloud.com`

3. **代码中的使用**
   - 所有组件通过 `import { COS_BASE_URL } from '@/utils/constants'` 导入
   - 使用模板字符串 `${COS_BASE_URL}/${path}` 拼接完整 URL

## 开源准备

现在项目可以安全地开源，因为：
1. 实际的 COS 地址存储在 `.env` 文件中，不会被提交到仓库
2. `.env.example` 提供了配置示例，但不包含真实地址
3. 文档中说明了如何配置环境变量

## 注意事项

1. 部署到服务器时，需要手动创建 `.env` 文件并配置正确的值
2. 在 CI/CD 环境中，应使用 secrets 管理环境变量
3. 环境变量必须以 `VITE_` 开头才能在 Vite 客户端代码中访问

## 验证

可以通过以下命令验证源代码中不再包含敏感 URL：
```bash
grep -r "lisuo-1253144067" frontend/src/
```

应该返回空结果（dist 目录中的构建文件除外）。
