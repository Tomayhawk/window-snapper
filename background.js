const DEFAULT_PRESETS = {
  'Bottom Left':  { left: 0, top: 496, width: 1199, height: 1400 },
  'Bottom Right': { left: 1361, top: 496, width: 1199, height: 1400 },
  'Right Half':   { left: 1280, top: 0, width: 1280, height: 1440 }, 
  'Detach Right': { left: 1361, top: 496, width: 1199, height: 1400, detach: true }
};

browser.runtime.onInstalled.addListener(async () => {
  const { presets } = await browser.storage.local.get('presets');
  if (!presets) await browser.storage.local.set({ presets: DEFAULT_PRESETS });
});

async function getPresets() {
  const { presets } = await browser.storage.local.get('presets');
  return presets || DEFAULT_PRESETS;
}

browser.tabs.onCreated.addListener((tab) => {
  if (tab.url) handleCommand(tab.id, tab.url);
});

browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const urlToCheck = changeInfo.url || tab.url;
  handleCommand(tabId, urlToCheck);
});

async function handleCommand(tabId, url) {
  if (!url || !url.startsWith('http://cmd/')) return;
  const command = new URL(url).pathname.substring(1).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  browser.tabs.remove(tabId).catch(() => {});

  const presets = await getPresets();
  const presetKey = Object.keys(presets).find(k => k.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() === command);

  if (presetKey) executeSnap(presets[presetKey]);
}

browser.runtime.onMessage.addListener((message) => {
  if (message.action === 'snap') executeSnap(message.presetConfig);
});

async function executeSnap(config) {
  try {
    const tabs = await browser.tabs.query({ url: "*://*.youtube.com/*" });
    const validTabs = tabs.filter(tab => !tab.url.includes("/shorts/"));
    if (!validTabs.length) return;

    const lastWin = await browser.windows.getLastFocused();
    let targetTab = validTabs.find(tab => tab.audible) || validTabs.find(tab => tab.windowId === lastWin.id) || validTabs[0];
    let finalWindowId = targetTab.windowId;

    if (config.detach) {
      const currentWin = await browser.windows.get(targetTab.windowId, { populate: true });
      if (currentWin.tabs.length > 1) {
        const newWin = await browser.windows.create({ tabId: targetTab.id });
        finalWindowId = newWin.id;
      }
    }

    // state: "normal" forces the OS to release snapped/fullscreen constraints before moving
    await browser.windows.update(finalWindowId, {
      focused: true,
      state: "normal", 
      left: config.left,
      top: config.top,
      width: config.width,
      height: config.height
    });
    
    await browser.tabs.update(targetTab.id, { active: true });
  } catch (error) {
    console.error("Snap Error:", error);
  }
}
