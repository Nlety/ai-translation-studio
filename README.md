# AI 翻译工坊 (AI Translation Studio)

本项目由阿里云ESA提供加速、计算和保护

<img src="https://img.alicdn.com/imgextra/i3/O1CN01H1UU3i1Cti9lYtFrs_!!6000000000139-2-tps-7534-844.png" width="50%" />

---

## 项目简介

AI 翻译工坊是一款智能翻译工具，支持多种语言互译，提供高质量的翻译结果。

## 核心功能

- 🌍 **多语言翻译** - 支持主流语言
- 🎯 **语境优化** - 根据上下文优化翻译
- 🔄 **双向翻译** - 一键互换语言
- 📚 **翻译记忆** - 保存翻译历史
- 📋 **快速复制** - 一键复制结果

## 支持语言

中文、英语、日语、韩语、法语、德语、西班牙语、俄语

## 技术栈

- HTML5 + Tailwind CSS
- 原生 JavaScript
- OpenAI API
- 阿里云 ESA EdgeKV

## 本地运行

```
file:///d:/WorkSpace/Nodejs/esa-pages/ai-translation-studio/index.html
```

## 部署到 ESA

1. 创建 EdgeKV Namespace: `ai_translation`
2. 上传边缘函数和静态资源
3. 配置路由规则

## 项目结构

```
ai-translation-studio/
├── index.html
├── esa.jsonc
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── aiService.js
│   ├── storageService.js
│   └── app.js
└── edge-functions/
    └── translation-storage.js
```
