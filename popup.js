const screenWidth = window.screen.availWidth || 2560;
const screenHeight = window.screen.availHeight || 1440;
const previewEl = document.getElementById('window-preview');

async function loadPresets() {
  const { presets } = await browser.storage.local.get('presets');
  const container = document.getElementById('preset-container');
  container.innerHTML = '';

  for (const [name, config] of Object.entries(presets)) {
    const btn = document.createElement('button');
    btn.className = 'preset-btn';
    btn.textContent = name;

    btn.addEventListener('click', () => {
      browser.runtime.sendMessage({ action: 'snap', presetConfig: config })
        .then(() => window.close());
    });

    btn.addEventListener('mouseenter', () => {
      const leftPct = (config.left / screenWidth) * 100;
      const topPct = (config.top / screenHeight) * 100;
      const widthPct = (config.width / screenWidth) * 100;
      const heightPct = (config.height / screenHeight) * 100;

      previewEl.style.display = 'block';
      previewEl.style.left = `${Math.max(0, leftPct)}%`;
      previewEl.style.top = `${Math.max(0, topPct)}%`;
      previewEl.style.width = `${Math.min(100, widthPct)}%`;
      previewEl.style.height = `${Math.min(100, heightPct)}%`;
    });

    btn.addEventListener('mouseleave', () => {
      previewEl.style.display = 'none';
    });

    btn.addEventListener('contextmenu', async (e) => {
      e.preventDefault();
      if (confirm(`Delete preset "${name}"?`)) {
        delete presets[name];
        await browser.storage.local.set({ presets });
        loadPresets();
      }
    });

    container.appendChild(btn);
  }
}

document.getElementById('btn-add').addEventListener('click', async () => {
  let name = prompt("Enter a name for this layout preset:");
  if (!name) return;
  
  const isDetach = confirm("Should this preset detach the tab into a new window before snapping? (OK = Yes, Cancel = No)");

  const win = await browser.windows.getCurrent();
  const { presets } = await browser.storage.local.get('presets');

  presets[name] = { 
    left: win.left, 
    top: win.top, 
    width: win.width, 
    height: win.height,
    detach: isDetach
  };
  
  await browser.storage.local.set({ presets });
  loadPresets();
});

document.getElementById('btn-copy').addEventListener('click', async () => {
  try {
    const win = await browser.windows.getCurrent();
    const configString = `{ left: ${win.left}, top: ${win.top}, width: ${win.width}, height: ${win.height} }`;
    await navigator.clipboard.writeText(configString);
    showStatus("Copied to clipboard!", "#98c379");
  } catch {
    showStatus("Failed to copy.", "#e06c75");
  }
});

function showStatus(msg, color) {
  const status = document.getElementById('status');
  status.textContent = msg;
  status.style.color = color;
  setTimeout(() => status.textContent = '', 2000);
}

loadPresets();
