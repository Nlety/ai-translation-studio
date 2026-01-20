/**
 * AI Translation Studio - 主应用
 */
const AppState = { sourceText: '', targetText: '', sourceLang: 'auto', targetLang: 'en', history: [] };
const DOM = {};

function initDOM() {
    DOM.sourceText = document.getElementById('source-text');
    DOM.targetText = document.getElementById('target-text');
    DOM.sourceLang = document.getElementById('source-lang');
    DOM.targetLang = document.getElementById('target-lang');
    DOM.charCount = document.getElementById('char-count');
    DOM.historyPanel = document.getElementById('history-panel');
    DOM.historyOverlay = document.getElementById('history-overlay');
    DOM.historyList = document.getElementById('history-list');
    DOM.settingsModal = document.getElementById('settings-modal');
    DOM.loadingOverlay = document.getElementById('loading-overlay');
    DOM.loadingText = document.getElementById('loading-text');
    DOM.toast = document.getElementById('toast');
}

function initEvents() {
    DOM.sourceText.addEventListener('input', () => { AppState.sourceText = DOM.sourceText.value; DOM.charCount.textContent = `${DOM.sourceText.value.length} 字符`; });
    DOM.sourceLang.addEventListener('change', () => AppState.sourceLang = DOM.sourceLang.value);
    DOM.targetLang.addEventListener('change', () => AppState.targetLang = DOM.targetLang.value);

    document.getElementById('btn-translate').addEventListener('click', handleTranslate);
    document.getElementById('btn-clear').addEventListener('click', () => { DOM.sourceText.value = ''; DOM.charCount.textContent = '0 字符'; AppState.sourceText = ''; });
    document.getElementById('btn-swap').addEventListener('click', handleSwap);
    document.getElementById('btn-save').addEventListener('click', handleSave);
    document.getElementById('btn-copy-source').addEventListener('click', () => copyText(DOM.sourceText.value));
    document.getElementById('btn-copy-target').addEventListener('click', () => copyText(AppState.targetText));

    document.getElementById('btn-history').addEventListener('click', openHistory);
    document.getElementById('btn-close-history').addEventListener('click', closeHistory);
    DOM.historyOverlay.addEventListener('click', closeHistory);

    document.getElementById('btn-settings').addEventListener('click', openSettings);
    document.getElementById('btn-close-settings').addEventListener('click', closeSettings);
    document.getElementById('btn-cancel-settings').addEventListener('click', closeSettings);
    document.getElementById('btn-save-settings').addEventListener('click', saveSettings);

    // 示例按钮
    document.querySelectorAll('.example-btn').forEach(btn => {
        btn.addEventListener('click', () => loadExample(btn.dataset.example));
    });
}

// 示例文本数据
const TEXT_EXAMPLES = {
    greeting: {
        text: `你好！很高兴认识你。我叫小明，来自中国北京。我是一名软件工程师，对人工智能和机器学习非常感兴趣。希望我们能成为好朋友，一起交流学习！`,
        sourceLang: 'zh',
        targetLang: 'en'
    },
    business: {
        text: `尊敬的王经理：

感谢您上周与我们团队的会面。我们对贵公司提出的合作方案非常感兴趣，认为这将是一个双赢的机会。

经过内部讨论，我们希望能够进一步了解以下几点：
1. 项目的具体时间表和里程碑
2. 技术团队的人员配置
3. 预算和付款方式

期待您的回复，祝您工作顺利！

此致
敬礼
李明`,
        sourceLang: 'zh',
        targetLang: 'en'
    },
    tech: {
        text: `本系统采用微服务架构设计，包含以下核心组件：

1. API网关：负责请求路由、负载均衡和认证授权
2. 用户服务：处理用户注册、登录和权限管理
3. 订单服务：管理订单的创建、支付和物流状态
4. 消息队列：使用RabbitMQ实现服务间异步通信

所有服务均部署在Kubernetes集群中，支持自动扩缩容和故障恢复。`,
        sourceLang: 'zh',
        targetLang: 'en'
    },
    poetry: {
        text: `静夜思
床前明月光，
疑是地上霜。
举头望明月，
低头思故乡。

——李白`,
        sourceLang: 'zh',
        targetLang: 'en'
    }
};

function loadExample(type) {
    const example = TEXT_EXAMPLES[type];
    if (!example) return;

    DOM.sourceText.value = example.text;
    DOM.sourceLang.value = example.sourceLang;
    DOM.targetLang.value = example.targetLang;
    AppState.sourceText = example.text;
    AppState.sourceLang = example.sourceLang;
    AppState.targetLang = example.targetLang;
    DOM.charCount.textContent = `${example.text.length} 字符`;
    showToast('info', '已加载示例', '点击"开始翻译"体验 AI 翻译');
}

async function handleTranslate() {
    const text = DOM.sourceText.value.trim();
    if (!text) { showToast('warning', '请输入文本', ''); return; }

    DOM.targetText.innerHTML = '';
    AppState.targetText = '';

    await AIService.translate(text, AppState.sourceLang, AppState.targetLang,
        (t) => { AppState.targetText += t; DOM.targetText.textContent = AppState.targetText; },
        () => { showToast('success', '翻译完成', ''); },
        (e) => { showToast('error', '翻译失败', e.message); }
    );
}

function handleSwap() {
    if (AppState.sourceLang === 'auto') { showToast('warning', '无法交换', '源语言为自动检测'); return; }
    const tmpLang = AppState.sourceLang;
    AppState.sourceLang = AppState.targetLang;
    AppState.targetLang = tmpLang;
    DOM.sourceLang.value = AppState.sourceLang;
    DOM.targetLang.value = AppState.targetLang;

    const tmpText = DOM.sourceText.value;
    DOM.sourceText.value = AppState.targetText;
    AppState.sourceText = AppState.targetText;
    AppState.targetText = tmpText;
    DOM.targetText.textContent = tmpText;
    DOM.charCount.textContent = `${DOM.sourceText.value.length} 字符`;
}

async function handleSave() {
    if (!AppState.sourceText || !AppState.targetText) { showToast('warning', '无内容保存', ''); return; }
    showLoading('保存中...');
    const item = { sourceText: AppState.sourceText, sourceLang: AppState.sourceLang, targetText: AppState.targetText, targetLang: AppState.targetLang };
    const result = await StorageService.saveTranslation(item);
    hideLoading();
    if (result.success) { showToast('success', '保存成功', result.cloudSync ? '已同步云端' : '已保存本地'); loadHistory(); }
}

function copyText(text) {
    if (!text) { showToast('warning', '无内容复制', ''); return; }
    navigator.clipboard.writeText(text).then(() => showToast('success', '已复制', ''));
}

async function loadHistory() { AppState.history = await StorageService.getTranslations(); renderHistory(); }

function renderHistory() {
    if (AppState.history.length === 0) { DOM.historyList.innerHTML = '<p class="text-gray-400 text-sm text-center py-8">暂无历史</p>'; return; }
    DOM.historyList.innerHTML = AppState.history.map(i => `
    <div class="history-item" data-id="${i.id}">
      <div class="preview">${escapeHtml(i.sourceText.substring(0, 40))}...</div>
      <div class="meta"><span class="lang-badge">${AIService.LANG_NAMES[i.sourceLang]} → ${AIService.LANG_NAMES[i.targetLang]}</span><span>${formatDate(i.translatedAt)}</span></div>
    </div>
  `).join('');
    DOM.historyList.querySelectorAll('.history-item').forEach(el => el.addEventListener('click', () => loadItem(el.dataset.id)));
}

function loadItem(id) {
    const item = StorageService.getLocal(id);
    if (!item) return;
    DOM.sourceText.value = item.sourceText;
    DOM.sourceLang.value = item.sourceLang;
    DOM.targetLang.value = item.targetLang;
    DOM.targetText.textContent = item.targetText;
    AppState.sourceText = item.sourceText;
    AppState.targetText = item.targetText;
    AppState.sourceLang = item.sourceLang;
    AppState.targetLang = item.targetLang;
    DOM.charCount.textContent = `${item.sourceText.length} 字符`;
    closeHistory();
}

function openHistory() { DOM.historyPanel.classList.add('open'); DOM.historyOverlay.classList.add('show'); }
function closeHistory() { DOM.historyPanel.classList.remove('open'); DOM.historyOverlay.classList.remove('show'); }

function openSettings() {
    const config = AIService.getModelConfig() || {};
    document.getElementById('api-url').value = config.apiUrl || '';
    document.getElementById('api-key').value = config.apiKey || '';
    document.getElementById('model-name').value = config.modelName || '';
    DOM.settingsModal.classList.add('show');
}
function closeSettings() { DOM.settingsModal.classList.remove('show'); }
function saveSettings() {
    const config = { apiUrl: document.getElementById('api-url').value.trim(), apiKey: document.getElementById('api-key').value.trim(), modelName: document.getElementById('model-name').value.trim() };
    if (!config.apiUrl || !config.apiKey || !config.modelName) { showToast('warning', '配置不完整', ''); return; }
    AIService.saveModelConfig(config); closeSettings(); showToast('success', '配置已保存', '');
}

function showLoading(t) { DOM.loadingText.textContent = t; DOM.loadingOverlay.classList.add('show'); }
function hideLoading() { DOM.loadingOverlay.classList.remove('show'); }

function showToast(type, title, message) {
    const colors = { success: 'from-green-500 to-emerald-500', error: 'from-red-500 to-rose-500', warning: 'from-amber-500 to-orange-500', info: 'from-teal-500 to-cyan-500' };
    document.getElementById('toast-icon').className = `w-8 h-8 rounded-full flex items-center justify-center text-white font-bold bg-gradient-to-r ${colors[type]}`;
    document.getElementById('toast-icon').textContent = { success: '✓', error: '✕', warning: '!', info: 'i' }[type];
    document.getElementById('toast-title').textContent = title;
    document.getElementById('toast-message').textContent = message;
    DOM.toast.classList.add('show');
    setTimeout(() => DOM.toast.classList.remove('show'), 3000);
}

function escapeHtml(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
function formatDate(d) { const date = new Date(d), diff = Date.now() - date; if (diff < 60000) return '刚刚'; if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`; if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`; return date.toLocaleDateString('zh-CN'); }

async function init() {
    initDOM(); initEvents(); await loadHistory();
    const config = await AIService.initConfig();
    if (!config) setTimeout(() => { openSettings(); showToast('info', '欢迎使用', '请配置 AI 模型'); }, 500);
}
document.addEventListener('DOMContentLoaded', init);
