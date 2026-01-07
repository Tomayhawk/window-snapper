function triggerSnap(preset, detach) {
  browser.runtime.sendMessage({ action: 'snap', preset, detach })
    .then(() => window.close())
    .catch(console.error);
}

document.getElementById('btn-bot-left').addEventListener('click', () => triggerSnap('bottom-left', false));
document.getElementById('btn-bot-right').addEventListener('click', () => triggerSnap('bottom-right', false));
document.getElementById('btn-native').addEventListener('click', () => triggerSnap('native-right', false));
document.getElementById('btn-detach').addEventListener('click', () => triggerSnap('bottom-right', true));

document.getElementById('btn-copy').addEventListener('click', async () => {
  try {
    const { left, top, width, height } = await browser.windows.getCurrent();
    const configString = `{ left: ${left}, top: ${top}, width: ${width}, height: ${height} }`;
    await navigator.clipboard.writeText(configString);

    const status = document.getElementById('status');
    status.textContent = "Copied to clipboard!";
    status.style.color = "#87cf3a";
  } catch {
    const status = document.getElementById('status');
    status.textContent = "Failed to copy.";
    status.style.color = "#e06c75";
  }
});
