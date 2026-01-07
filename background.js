const PRESETS = {
  'bottom-left':  { left: 0, top: 496, width: 1199, height: 1400 },
  'bottom-right': { left: 1361, top: 496, width: 1199, height: 1400 },
  'native-right': { left: 0, top: 0, width: 0, height: 0 } 
};

const port = browser.runtime.connectNative("window_snapper_bridge");

function handleCommand(tabId, url) {
  if (!url || !url.startsWith('http://cmd/')) return;

  const command = new URL(url).pathname.substring(1);
  browser.tabs.remove(tabId).catch(() => {});

  const actions = {
    'snap-bottom-left': () => executeSnap('bottom-left', false),
    'snap-bottom-right': () => executeSnap('bottom-right', false),
    'snap-native': () => executeNativeSnap('right'),
    'detach-snap-right': () => executeSnap('bottom-right', true)
  };

  actions[command]?.();
}

browser.tabs.onCreated.addListener((tab) => {
  if (tab.url) handleCommand(tab.id, tab.url);
});

browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const urlToCheck = changeInfo.url || tab.url;
  handleCommand(tabId, urlToCheck);
});

browser.runtime.onMessage.addListener(({ action, preset, detach }) => {
  if (action === 'snap') {
    preset === 'native-right' ? executeNativeSnap('right') : executeSnap(preset, detach);
  }
});

async function executeNativeSnap(direction) {
  const tabs = await browser.tabs.query({ url: "*://*.youtube.com/*" });
  const targetTab = tabs.find(t => t.audible) || tabs.find(t => t.active) || tabs[0];
  if (!targetTab) return;

  await browser.windows.update(targetTab.windowId, { focused: true });
  await browser.tabs.update(targetTab.id, { active: true });

  port.postMessage({ action: 'native_snap', direction });
}

async function executeSnap(presetKey, shouldDetach) {
  const coords = PRESETS[presetKey];
  if (!coords) return;

  try {
    const tabs = await browser.tabs.query({ url: "*://*.youtube.com/*" });
    const validTabs = tabs.filter(tab => !tab.url.includes("/shorts/"));
    if (!validTabs.length) return;

    const lastWin = await browser.windows.getLastFocused();
    let targetTab = validTabs.find(tab => tab.audible) || validTabs.find(tab => tab.windowId === lastWin.id) || validTabs[0];
    let finalWindowId = targetTab.windowId;

    if (shouldDetach) {
      const currentWin = await browser.windows.get(targetTab.windowId, { populate: true });
      if (currentWin.tabs.length > 1) {
        const newWin = await browser.windows.create({ tabId: targetTab.id });
        finalWindowId = newWin.id;
      }
    }

    await browser.windows.update(finalWindowId, { focused: true });
    await browser.tabs.update(targetTab.id, { active: true });

    port.postMessage({ action: 'force_move', coords });
  } catch (error) {
    console.error("Snap Error:", error);
  }
}
