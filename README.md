# AI Chat - 智能对话助手

一个功能完整的前端AI聊天页面应用，支持真实大模型API流式对话和多会话历史记录本地持久化。

## 功能特性

### 核心功能
- ✅ **真实AI对话** - 支持流式逐字输出，模拟真实打字效果
- ✅ **多会话管理** - 新建、切换、删除、重命名会话
- ✅ **本地持久化** - 所有聊天记录通过 localStorage 存储，刷新不丢失
- ✅ **上下文记忆** - 每次对话自动携带历史上下文

### 界面特性
- ✅ **经典布局** - 左右分栏，左侧会话列表，右侧对话区域
- ✅ **主题切换** - 支持亮色/暗色主题一键切换
- ✅ **响应式设计** - 适配桌面端和移动端
- ✅ **微交互动效** - 按钮悬浮、消息弹出等动画效果

### 辅助功能
- ✅ **消息复制** - AI消息一键复制
- ✅ **Markdown渲染** - 支持代码块、粗体、斜体等格式
- ✅ **自动滚动** - 新消息自动滚动到底部
- ✅ **错误处理** - 网络异常时显示友好提示

## 快速开始

### 1. 配置API Key

打开 `app.js` 文件，找到以下代码并替换为你的API Key：

```javascript
const API_CONFIG = {
    endpoint: 'https://api.moonshot.cn/v1/chat/completions',
    model: 'moonshot-v1-8k',
    // ... 其他配置
};

// 在 sendMessage 函数中，找到这行并替换：
'Authorization': `Bearer sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` // 请替换为实际的API Key
```

### 2. 打开应用

直接双击 `index.html` 文件即可在浏览器中打开使用，无需任何服务器或部署。

## 文件结构

```
cloudecode-pro/
├── index.html      # 主页面文件
├── styles.css      # 样式文件
├── app.js          # 功能逻辑
└── README.md       # 说明文档
```

## 使用说明

### 基本操作

1. **新建对话** - 点击左侧"新建对话"按钮
2. **发送消息** - 在输入框输入内容，按 Enter 或点击发送按钮
3. **切换会话** - 点击左侧会话列表中的任意会话
4. **删除会话** - 悬停会话项，点击右侧出现的删除图标
5. **重命名会话** - 点击顶部标题旁的编辑图标

### 主题切换

点击左下角的主题切换按钮，可在亮色/暗色主题之间切换。

### 快捷键

- `Enter` - 发送消息
- `Shift + Enter` - 换行

## API 配置说明

### 支持的API

本项目默认配置为 Moonshot API，但也支持其他兼容 OpenAI 格式的 API：

- OpenAI
- Claude API
- 其他兼容 API

### 修改API配置

在 `app.js` 文件中修改 `API_CONFIG` 对象：

```javascript
const API_CONFIG = {
    endpoint: '你的API地址',
    model: '模型名称',
    maxTokens: 4096,
    temperature: 0.7
};
```

## 浏览器兼容性

- Chrome 80+
- Firefox 75+
- Safari 14+
- Edge 80+

## 注意事项

1. **API Key安全** - 请勿将包含真实API Key的代码提交到公开仓库
2. **存储限制** - localStorage 通常有 5-10MB 的存储限制
3. **跨域问题** - 如遇跨域问题，请确保API服务支持CORS

## 许可证

MIT License
