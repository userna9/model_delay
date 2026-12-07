# 微光典藏展厅 · 3D Collector Exhibition Hall

基于 Three.js + Vite 构建的本地与线上可交互 3D 展厅网页。已内置高精度 **皮卡丘**（01 号展柜）与 **蜡笔小新 · 新次元 3DCG 原型**（02 号展柜）于透明钢化玻璃典藏柜内，支持 360° 拖拽环视、滚轮缩放、全景巡览及隐藏玻璃壁检视。

## 本地运行

```powershell
cd D:\反重力\exhibition-hall
npm install
npm run dev
```

默认本地访问地址：`http://127.0.0.1:5173/`

## GitHub Pages 与自定义域名部署

项目已配置 `.github/workflows/deploy-pages.yml`，同时兼容默认仓库子路径（`https://<用户名>.github.io/<仓库名>/`）与独立线上域名：

1. 在 GitHub 新建空仓库（例如 `exhibition-hall`）。
2. 在本目录推送代码到 `main` 分支：

   ```powershell
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```

3. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**，等待工作流自动打包部署完成即可访问。
4. **绑定自定义线上域名**：在 GitHub 仓库 **Settings → Pages → Custom domain** 填入你的域名/子域名（例如 `hall.你的域名.com`），并在域名 DNS 解析处添加一条 `CNAME` 记录指向 `<你的用户名>.github.io`；勾选 **Enforce HTTPS** 即可生效。

## 后续添加新待展模型

大厅已预置 **03–07 号透明收藏柜**，新增展品只需两步：

1. 将新模型的 `.glb` 文件放入 `public/models/`（如 `public/models/charizard.glb`）。
2. 编辑 `src/data/exhibits.js`，将对应展柜位的 `status` 改为 `'active'` 并填入 `modelUrl: 'models/charizard.glb'`（带不带前导 `/` 均可，展厅会自动适配 `BASE_URL`）。
