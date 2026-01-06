const PRESETS = {
  1: { left: 1371, top: 568, width: 1199, height: 1368 },
  2: { left: 0, top: 0, width: 960, height: 1080 }
};

browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading' && tab.url?.startsWith('http://cmd/')) {
    const command = new URL(tab.url).pathname.substring(1);
    browser.tabs.remove(tabId);

    const actions = {
      'snap-1': () => executeSnap(1, false),
      'snap-2': () => executeSnap(2, false),
      'detach-snap-1': () => executeSnap(1, true)
    };

    actions[command]?.();
  }
});

browser.runtime.onMessage.addListener(({ action, preset, detach }) => {
  if (action === 'snap') executeSnap(preset, detach);
});

async function executeSnap(presetId, shouldDetach) {
  const coords = PRESETS[presetId];
  if (!coords) return;

  try {
    const tabs = await browser.tabs.query({ url: "*://*.youtube.com/*" });
    const validTabs = tabs.filter(tab => !tab.url.includes("/shorts/"));

    if (!validTabs.length) {
      console.log("No valid YouTube tabs found.");
      return;
    }

    const lastWin = await browser.windows.getLastFocused();
    const targetTab = validTabs.find(tab => tab.audible) || validTabs.find(tab => tab.windowId === lastWin.id) || validTabs[0];

    if (shouldDetach) {
      const currentWin = await browser.windows.get(targetTab.windowId, { populate: true });
      if (currentWin.tabs.length > 1) {
        const newWin = await browser.windows.create({ tabId: targetTab.id });
        await browser.windows.update(newWin.id, { ...coords, focused: true });
        return;
      }
    }

    await browser.windows.update(targetTab.windowId, { ...coords, focused: true });
    await browser.tabs.update(targetTab.id, { active: true });
  } catch (error) {
    console.error("Snap Error:", error);
  }
}
