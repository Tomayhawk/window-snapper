function triggerSnap(preset, detach) {
  browser.runtime.sendMessage({ action: 'snap', preset, detach })
    .then(() => window.close())
    .catch(console.error);
}

document.getElementById('btn-snap-1').addEventListener('click', () => triggerSnap(1, false));
document.getElementById('btn-snap-2').addEventListener('click', () => triggerSnap(2, false));
document.getElementById('btn-detach').addEventListener('click', () => triggerSnap(1, true));

document.getElementById('btn-copy').addEventListener('click', async () => {
  try {
    const { left, top, width, height } = await browser.windows.getCurrent();
    const configString = `{ left: ${left}, top: ${top}, width: ${width}, height: ${height} }`;
    await navigator.clipboard.writeText(configString);

    const status = document.getElementById('status');
    status.textContent = "Copied to clipboard!";
    status.style.color = "#87cf3a";
  } catch {
    document.getElementById('status').textContent = "Failed to copy.";
  }
});
