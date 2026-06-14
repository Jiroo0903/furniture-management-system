# 斯米帝成品家具管理系统

## 项目概述

基于 Electron + Vue 3 + Element Plus + SQLite (sql.js) 的 Windows 桌面应用，用于管理家具成品产品的全部文档资料。

## 开发命令

```bash
npm run dev        # 启动开发模式（热重载）
npm run build      # 编译构建
npm run preview    # 预览构建结果
npm run build:win  # 打包 Windows 安装包（.exe）
```

## 技术栈

- **桌面框架**: Electron 35
- **前端**: Vue 3.5 (Composition API) + Element Plus 2.9 + Pinia 2
- **数据库**: sql.js (SQLite WASM，无需原生编译)
- **构建**: electron-vite 5 + electron-builder

## 项目结构

```
src/
├── main/                    # Electron 主进程
│   ├── index.ts             # 应用入口
│   ├── database/            # 数据库层
│   │   ├── connection.ts    # sql.js 封装（StatementWrapper）
│   │   ├── migrations.ts    # 建表迁移
│   │   ├── seed.ts          # 11 类文档类型种子数据
│   │   └── repositories/    # 数据访问层
│   ├── ipc/index.ts         # IPC 处理器注册
│   ├── services/            # 业务逻辑
│   └── utils/               # 工具函数
├── preload/                 # 预加载脚本（contextBridge）
└── renderer/src/            # Vue 3 前端
    ├── views/               # 页面组件（8个）
    ├── components/          # 可复用组件
    ├── stores/              # Pinia 状态管理
    ├── router/              # Vue Router
    └── styles/              # 全局样式
```

## 数据库表结构（6 张表）

1. `product_categories` — 产品分类
2. `products` — 产品主表
3. `document_types` — 文档类型树（自引用）
4. `documents` — 文档记录
5. `document_versions` — 版本历史
6. `development_logs` — 开发日志
7. `settings` — 应用设置

## 功能清单

- [x] 产品分类管理（奶油风/原木风）
- [x] 产品 CRUD（编码/名称/型号/规格/状态）
- [x] 11 大类文档管理（上传/下载/删除/版本历史）
- [x] 文档拖拽上传
- [x] 文件预览（PDF/图片用外部程序打开）
- [x] 文档完成度追踪（进度条）
- [x] 产品开发日志（时间线视图，支持 Markdown）
- [x] 全文搜索（产品名称/编码）
- [x] 首页仪表盘（统计概览）
- [x] 分类快速过滤（侧边栏）
- [x] 数据存储路径配置
- [ ] NSIS 安装包生成

## 数据存储

默认存储路径：`%APPDATA%/product-doc-manager/data/product_docs.db`

文件存储路径（可选配置）：`%USERPROFILE%/斯米帝成品家具数据/`

## 注意事项

- Electron 二进制需要手动下载（国内网络限制）。如遇到 `Electron failed to install correctly` 错误，请设置 `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/` 环境变量后重新安装
- sql.js 为纯 JavaScript 实现，无需 Visual Studio 编译环境
- 每次写操作后自动保存数据库到磁盘
