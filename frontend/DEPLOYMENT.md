# 部署说明

## 环境变量配置

本项目使用环境变量来管理敏感配置信息，避免将密钥等信息提交到代码仓库。

### 开发环境

1. 复制环境变量模板文件：
   ```bash
   cp .env.example .env
   ```

2. 编辑 `.env` 文件，填入实际的腾讯云 COS 地址：
   ```env
   VITE_COS_BASE_URL=https://your-cos-bucket.cos.your-region.myqcloud.com
   ```

3. 启动开发服务器：
   ```bash
   npm run dev
   ```

### 生产环境

#### 方式一：使用 .env.production 文件

1. 在项目根目录创建 `.env.production` 文件：
   ```env
   VITE_COS_BASE_URL=https://your-cos-bucket.cos.your-region.myqcloud.com
   ```

2. 构建生产版本：
   ```bash
   npm run build
   ```

#### 方式二：通过命令行传递环境变量

```bash
VITE_COS_BASE_URL=https://your-cos-bucket.cos.your-region.myqcloud.com npm run build
```

#### 方式三：CI/CD 环境变量

在 CI/CD 平台（如 GitHub Actions、GitLab CI）中配置环境变量：

```yaml
env:
  VITE_COS_BASE_URL: ${{ secrets.VITE_COS_BASE_URL }}
```

## 注意事项

1. **不要将 `.env` 文件提交到 Git**
   - `.env` 文件已在 `.gitignore` 中被忽略
   - 只提交 `.env.example` 作为配置模板

2. **环境变量命名规则**
   - Vite 环境变量必须以 `VITE_` 开头才能在客户端代码中访问
   - 使用 `import.meta.env.VITE_变量名` 访问环境变量

3. **安全性**
   - 不要在前端代码中使用后端密钥或 API 密钥
   - COS 地址是公开的 URL，但应避免直接暴露在代码中

4. **验证配置**
   - 构建前确保环境变量已正确配置
   - 可以在代码中添加 `console.log(import.meta.env.VITE_COS_BASE_URL)` 来验证

## 相关文件

- `.env` - 本地开发环境变量（不提交到 Git）
- `.env.example` - 环境变量模板（提交到 Git）
- `.env.production` - 生产环境变量（不提交到 Git）
- `.gitignore` - 忽略所有 `.env` 文件
- `src/utils/constants.js` - 导出环境变量为常量供全局使用
