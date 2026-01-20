/**
 * AI 服务 - 翻译专用
 */
const CONFIG_KEY = 'ai_translation_config';
const REMOTE_CONFIG_URL = 'https://ai-pages.dc616fa1.er.aliyun-esa.net/api/storage?key=config';
const DECRYPT_KEY = 'shfn73fnein348un';
const LANG_NAMES = { auto: '自动', zh: '中文', en: '英语', ja: '日语', ko: '韩语', fr: '法语', de: '德语', es: '西班牙语', ru: '俄语' };

/**
 * 使用 CryptoJS RC4 解密配置
 */
function decryptConfig(encryptedValue) {
    try {
        const decrypted = CryptoJS.RC4.decrypt(encryptedValue, DECRYPT_KEY).toString(CryptoJS.enc.Utf8);
        if (!decrypted) return null;
        const config = JSON.parse(decrypted);
        config.modelName = 'GLM-4-Flash';
        return config;
    } catch (e) {
        console.error('Decrypt error:', e);
        return null;
    }
}

async function fetchRemoteConfig() {
    try {
        const response = await fetch(REMOTE_CONFIG_URL);
        if (!response.ok) return null;
        const data = await response.json();
        if (data && data.value) {
            const config = decryptConfig(data.value);
            if (config && config.apiUrl && config.apiKey) {
                localStorage.setItem(CONFIG_KEY + '_remote', JSON.stringify(config));
                return config;
            }
        }
        return null;
    } catch (e) { return null; }
}

function getModelConfig() {
    try {
        const userConfig = localStorage.getItem(CONFIG_KEY);
        if (userConfig) {
            const parsed = JSON.parse(userConfig);
            if (parsed && parsed.apiUrl && parsed.apiKey && parsed.modelName) return parsed;
        }
        const remoteConfig = localStorage.getItem(CONFIG_KEY + '_remote');
        if (remoteConfig) return JSON.parse(remoteConfig);
        return null;
    } catch (e) { return null; }
}

function saveModelConfig(config) { localStorage.setItem(CONFIG_KEY, JSON.stringify(config)); }

async function initConfig() {
    const existingConfig = getModelConfig();
    if (existingConfig) return existingConfig;
    return await fetchRemoteConfig();
}

async function hasAvailableConfig() {
    const config = getModelConfig();
    if (config && config.apiUrl && config.apiKey) return true;
    const remoteConfig = await fetchRemoteConfig();
    return !!(remoteConfig && remoteConfig.apiUrl && remoteConfig.apiKey);
}

async function translate(text, sourceLang, targetLang, onMessage, onComplete, onError) {
    let config = getModelConfig();
    if (!config || !config.apiUrl || !config.apiKey) config = await fetchRemoteConfig();
    if (!config || !config.apiUrl || !config.apiKey || !config.modelName) { onError(new Error('请先配置模型')); return { abort: () => { } }; }

    const controller = new AbortController();
    const sourceHint = sourceLang === 'auto' ? '' : `源语言是${LANG_NAMES[sourceLang]}，`;
    const prompt = `请将以下文本翻译成${LANG_NAMES[targetLang]}。${sourceHint}只输出翻译结果，不要任何解释：\n\n${text}`;

    try {
        const response = await fetch(`${config.apiUrl}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
            body: JSON.stringify({ model: config.modelName, messages: [{ role: 'user', content: prompt }], stream: true, temperature: 0.3 }),
            signal: controller.signal
        });

        if (!response.ok) throw new Error(`请求失败: ${response.status}`);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) { onComplete(); break; }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6).trim();
                    if (data === '[DONE]') { onComplete(); return; }
                    try { const content = JSON.parse(data).choices?.[0]?.delta?.content; if (content) onMessage(content); } catch (e) { }
                }
            }
        }
    } catch (error) { if (error.name !== 'AbortError') onError(error); }

    return { abort: () => controller.abort() };
}

window.AIService = { getModelConfig, saveModelConfig, initConfig, hasAvailableConfig, translate, LANG_NAMES };
