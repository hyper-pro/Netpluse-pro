/* ==========================================================================
   NetPulse Pro — Interactive Preview Controller
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initWindowTabs();
  initSessionStopwatchDemo();
  initSpeedometerCanvas();
  initAnalyticsBarChart();
  initFaqAccordion();
});

function initWindowTabs() {
  const buttons = document.querySelectorAll('.sb-btn');
  const panes = document.querySelectorAll('.win-pane');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tab');
      buttons.forEach((b) => b.classList.remove('active'));
      panes.forEach((p) => p.classList.remove('active'));

      btn.classList.add('active');
      const target = document.getElementById(targetId);
      if (target) target.classList.add('active');
    });
  });
}

function initSessionStopwatchDemo() {
  const clockEl = document.getElementById('demo-clock');
  const toggleBtn = document.getElementById('demo-toggle-btn');
  const resetBtn = document.getElementById('demo-reset-btn');
  const statusPill = document.getElementById('demo-status-pill');

  const dlValEl = document.getElementById('demo-dl-val');
  const ulValEl = document.getElementById('demo-ul-val');
  const totValEl = document.getElementById('demo-tot-val');
  const dlSpeedEl = document.getElementById('demo-dl-speed');
  const ulSpeedEl = document.getElementById('demo-ul-speed');
  const totSpeedEl = document.getElementById('demo-tot-speed');

  if (!clockEl || !toggleBtn || !resetBtn) return;

  let isRunning = true;
  let elapsedSeconds = 14 * 60 + 38;
  let dlMb = 428.5;
  let ulMb = 68.2;

  function formatClock(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  }

  function render() {
    clockEl.textContent = formatClock(elapsedSeconds);
    dlValEl.textContent = `${dlMb.toFixed(2)} MB`;
    ulValEl.textContent = `${ulMb.toFixed(2)} MB`;
    totValEl.textContent = `${(dlMb + ulMb).toFixed(2)} MB`;
  }

  setInterval(() => {
    if (!isRunning) return;
    elapsedSeconds += 1;

    const rx = 2.1 + Math.random() * 3.6;
    const tx = 0.3 + Math.random() * 0.5;
    dlMb += rx;
    ulMb += tx;

    dlSpeedEl.textContent = `Speed: ${rx.toFixed(1)} MB/s`;
    ulSpeedEl.textContent = `Speed: ${(tx * 1024).toFixed(0)} KB/s`;
    totSpeedEl.textContent = `Speed: ${(rx + tx).toFixed(1)} MB/s`;
    render();
  }, 1000);

  toggleBtn.addEventListener('click', () => {
    isRunning = !isRunning;
    if (isRunning) {
      toggleBtn.textContent = 'STOP';
      toggleBtn.classList.remove('paused');
      if (statusPill) {
        statusPill.textContent = 'RECORDING';
        statusPill.className = 'status-badge recording';
      }
    } else {
      toggleBtn.textContent = 'START';
      toggleBtn.classList.add('paused');
      dlSpeedEl.textContent = 'Speed: 0.0 KB/s';
      ulSpeedEl.textContent = 'Speed: 0.0 KB/s';
      totSpeedEl.textContent = 'Speed: 0.0 KB/s';
      if (statusPill) {
        statusPill.textContent = 'STOPPED';
        statusPill.className = 'status-badge stopped';
      }
    }
  });

  resetBtn.addEventListener('click', () => {
    elapsedSeconds = 0;
    dlMb = 0;
    ulMb = 0;
    render();
    if (!isRunning) {
      dlSpeedEl.textContent = 'Speed: 0.0 KB/s';
      ulSpeedEl.textContent = 'Speed: 0.0 KB/s';
      totSpeedEl.textContent = 'Speed: 0.0 KB/s';
    }
  });
}

function initSpeedometerCanvas() {
  const canvas = document.getElementById('hero-speed-canvas');
  const startBtn = document.getElementById('btn-demo-speedtest');
  const statusLine = document.getElementById('hero-speed-status');
  const finalBanner = document.getElementById('hud-final-banner');
  const pingEl = document.getElementById('hud-ping');
  const jitterEl = document.getElementById('hud-jitter');
  const dlEl = document.getElementById('hud-dl');
  const ulEl = document.getElementById('hud-ul');

  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const dpr = window.devicePixelRatio || 1;
  const logicalW = 460;
  const logicalH = 270;
  canvas.width = logicalW * dpr;
  canvas.height = logicalH * dpr;
  canvas.style.width = `${logicalW}px`;
  canvas.style.height = `${logicalH}px`;
  ctx.scale(dpr, dpr);

  let targetSpeed = 84.5;
  let currentSpeed = 0;
  let maxSpeed = 100;
  let gaugeTag = 'READY';
  let isTesting = false;

  function drawGauge() {
    const cx = logicalW / 2;
    const cy = logicalH * 0.52;
    const radius = Math.min(logicalW, logicalH) * 0.42;

    ctx.clearRect(0, 0, logicalW, logicalH);

    const dialGrad = ctx.createLinearGradient(cx, cy - radius, cx, cy + radius);
    dialGrad.addColorStop(0, '#181c30');
    dialGrad.addColorStop(1, '#0c0e18');
    ctx.fillStyle = dialGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#323a5a';
    ctx.lineWidth = 2;
    ctx.stroke();

    const startAngle = (135 * Math.PI) / 180;
    const sweepAngle = (270 * Math.PI) / 180;
    const arcRadius = radius - 16;

    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#242a44';
    ctx.beginPath();
    ctx.arc(cx, cy, arcRadius, startAngle, startAngle + sweepAngle);
    ctx.stroke();

    const speedRatio = Math.min(1, Math.max(0, currentSpeed / maxSpeed));
    const activeEnd = startAngle + speedRatio * sweepAngle;

    if (speedRatio > 0.005) {
      let arcColor = '#00e5ff';
      if (speedRatio > 0.75) arcColor = '#ef4444';
      else if (speedRatio > 0.50) arcColor = '#f59e0b';
      else if (speedRatio > 0.25) arcColor = '#10b981';

      ctx.strokeStyle = arcColor;
      ctx.beginPath();
      ctx.arc(cx, cy, arcRadius, startAngle, activeEnd);
      ctx.stroke();
    }

    const majorTicks = 10;
    ctx.font = '700 9.5px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= majorTicks; i++) {
      const tickVal = Math.round((i / majorTicks) * maxSpeed);
      const angle = startAngle + (i / majorTicks) * sweepAngle;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const isRedline = i >= 8;

      ctx.strokeStyle = isRedline ? '#ef4444' : '#64739b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + (arcRadius - 17) * cos, cy + (arcRadius - 17) * sin);
      ctx.lineTo(cx + (arcRadius - 7) * cos, cy + (arcRadius - 7) * sin);
      ctx.stroke();

      ctx.fillStyle = isRedline ? '#ef4444' : '#7b89b0';
      ctx.fillText(String(tickVal), cx + (arcRadius - 29) * cos, cy + (arcRadius - 29) * sin);
    }

    const needleAngle = startAngle + speedRatio * sweepAngle;
    const nCos = Math.cos(needleAngle);
    const nSin = Math.sin(needleAngle);
    const pCos = Math.cos(needleAngle + Math.PI / 2);
    const pSin = Math.sin(needleAngle + Math.PI / 2);

    const needleLen = arcRadius - 10;
    const baseW = 4.5;
    const tailLen = 13;
    const needleColor = speedRatio > 0.75 ? '#ef4444' : '#00e5ff';

    ctx.fillStyle = needleColor;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + needleLen * nCos, cy + needleLen * nSin);
    ctx.lineTo(cx - tailLen * nCos + baseW * pCos, cy - tailLen * nSin + baseW * pSin);
    ctx.lineTo(cx - tailLen * nCos - baseW * pCos, cy - tailLen * nSin - baseW * pSin);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1c2034';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = needleColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5f8ff';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(currentSpeed.toFixed(1), cx, cy + 36);

    ctx.fillStyle = '#00e5ff';
    ctx.font = '700 10px "Inter", sans-serif';
    ctx.fillText('Mbps', cx, cy + 54);

    ctx.fillStyle = '#828caf';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillText(gaugeTag, cx, cy + 70);
  }

  function animate() {
    const delta = targetSpeed - currentSpeed;
    if (Math.abs(delta) > 0.04) {
      currentSpeed += delta * 0.2;
    } else {
      currentSpeed = targetSpeed;
    }
    drawGauge();
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  if (startBtn) {
    startBtn.addEventListener('click', () => {
      if (isTesting) return;
      isTesting = true;
      startBtn.disabled = true;
      startBtn.textContent = 'TESTING CONNECTION...';

      pingEl.textContent = '...';
      jitterEl.textContent = '...';
      dlEl.textContent = '...';
      ulEl.textContent = '...';
      finalBanner.style.color = '#00e5ff';
      finalBanner.textContent = 'Running live 10-second bandwidth benchmark — watch the speedometer needle.';

      gaugeTag = 'REV-UP...';
      statusLine.textContent = 'Probing lowest latency route...';
      targetSpeed = 82;

      setTimeout(() => {
        targetSpeed = 10;
        const ping = Math.floor(19 + Math.random() * 9);
        const jitter = Math.floor(1 + Math.random() * 3);
        pingEl.textContent = `${ping} ms`;
        jitterEl.textContent = `${jitter} ms`;

        const dlStart = performance.now();
        const baseDl = 76 + Math.random() * 18;
        const dlTimer = setInterval(() => {
          const sec = (performance.now() - dlStart) / 1000;
          if (sec >= 4.0) {
            clearInterval(dlTimer);
            const finalDl = baseDl;
            dlEl.textContent = `${finalDl.toFixed(1)} Mbps`;

            const ulStart = performance.now();
            const baseUl = 24 + Math.random() * 9;
            targetSpeed = 0;

            const ulTimer = setInterval(() => {
              const uSec = (performance.now() - ulStart) / 1000;
              if (uSec >= 2.8) {
                clearInterval(ulTimer);
                ulEl.textContent = `${baseUl.toFixed(1)} Mbps`;
                targetSpeed = finalDl;
                gaugeTag = 'TEST COMPLETE';
                statusLine.textContent = `Completed • Peak Download: ${(finalDl + 4.2).toFixed(1)} Mbps`;
                finalBanner.style.color = '#10b981';
                finalBanner.textContent = `FINAL RESULT: Download ${finalDl.toFixed(1)} Mbps  |  Upload ${baseUl.toFixed(1)} Mbps  |  Ping ${ping} ms  •  4K Ultra-HD & Cloud Gaming Ready`;
                startBtn.disabled = false;
                startBtn.textContent = 'START SPEED TEST';
                isTesting = false;
                return;
              }
              const liveUl = baseUl + (Math.random() - 0.5) * 4.0;
              targetSpeed = liveUl;
              ulEl.textContent = `${liveUl.toFixed(1)} Mbps`;
              gaugeTag = 'UPLOAD';
              statusLine.textContent = `UPLOADING... (${(uSec * 2.5).toFixed(1)}s / 7s)  •  Live: ${liveUl.toFixed(1)} Mbps`;
            }, 110);
            return;
          }

          const liveDl = baseDl + (Math.random() - 0.5) * 8.0;
          targetSpeed = liveDl;
          dlEl.textContent = `${liveDl.toFixed(1)} Mbps`;
          gaugeTag = 'DOWNLOAD';
          statusLine.textContent = `DOWNLOADING... (${(sec * 2.5).toFixed(1)}s / 10s)  •  Live: ${liveDl.toFixed(1)} Mbps`;
        }, 110);
      }, 550);
    });
  }
}

function initAnalyticsBarChart() {
  const container = document.getElementById('demo-barchart-rows');
  const filterBtns = document.querySelectorAll('.f-btn');
  const searchInput = document.getElementById('demo-search-input');

  if (!container) return;

  const datasets = {
    1: [
      { name: '#1  Google Chrome', val: '248.4 MB', pct: 58.2, grad: 'linear-gradient(90deg, #00e5ff, #10b981)' },
      { name: '#2  Discord', val: '92.1 MB', pct: 21.6, grad: 'linear-gradient(90deg, #8b5cf6, #3b82f6)' },
      { name: '#3  Spotify Music', val: '45.8 MB', pct: 10.7, grad: 'linear-gradient(90deg, #f59e0b, #ef4444)' },
      { name: '#4  Antigravity IDE', val: '28.5 MB', pct: 6.7, grad: 'linear-gradient(90deg, #10b981, #00e5ff)' },
      { name: '#5  Windows System', val: '12.0 MB', pct: 2.8, grad: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' }
    ],
    24: [
      { name: '#1  Google Chrome', val: '2.87 GB', pct: 59.5, grad: 'linear-gradient(90deg, #00e5ff, #10b981)' },
      { name: '#2  Steam Gaming', val: '1.26 GB', pct: 26.1, grad: 'linear-gradient(90deg, #8b5cf6, #3b82f6)' },
      { name: '#3  Antigravity IDE', val: '475 MB', pct: 9.8, grad: 'linear-gradient(90deg, #f59e0b, #ef4444)' },
      { name: '#4  Discord Voice', val: '148 MB', pct: 3.1, grad: 'linear-gradient(90deg, #10b981, #00e5ff)' },
      { name: '#5  OneDrive Sync', val: '72 MB', pct: 1.5, grad: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' }
    ],
    168: [
      { name: '#1  Steam Gaming', val: '24.6 GB', pct: 48.4, grad: 'linear-gradient(90deg, #00e5ff, #10b981)' },
      { name: '#2  Google Chrome', val: '18.2 GB', pct: 35.8, grad: 'linear-gradient(90deg, #8b5cf6, #3b82f6)' },
      { name: '#3  Microsoft Edge', val: '4.9 GB', pct: 9.6, grad: 'linear-gradient(90deg, #f59e0b, #ef4444)' },
      { name: '#4  Discord', val: '2.1 GB', pct: 4.1, grad: 'linear-gradient(90deg, #10b981, #00e5ff)' },
      { name: '#5  Windows Update', val: '1.1 GB', pct: 2.1, grad: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' }
    ],
    720: [
      { name: '#1  Google Chrome', val: '82.4 GB', pct: 44.2, grad: 'linear-gradient(90deg, #00e5ff, #10b981)' },
      { name: '#2  Steam Gaming', val: '68.9 GB', pct: 36.9, grad: 'linear-gradient(90deg, #8b5cf6, #3b82f6)' },
      { name: '#3  Spotify & Media', val: '18.5 GB', pct: 9.9, grad: 'linear-gradient(90deg, #f59e0b, #ef4444)' },
      { name: '#4  Antigravity IDE', val: '10.2 GB', pct: 5.5, grad: 'linear-gradient(90deg, #10b981, #00e5ff)' },
      { name: '#5  Windows Update', val: '6.5 GB', pct: 3.5, grad: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' }
    ]
  };

  let activeHours = 24;

  function renderBars(hours, query = '') {
    const rows = datasets[hours] || datasets[24];
    const filtered = rows.filter((r) => r.name.toLowerCase().includes(query.toLowerCase()));
    const maxPct = filtered.length > 0 ? filtered[0].pct : 100;

    container.innerHTML = filtered
      .map((item) => {
        const widthPct = Math.max(8, (item.pct / maxPct) * 100);
        return `
          <div class="bc-row">
            <span class="bc-app">${item.name}</span>
            <div class="bc-track">
              <div class="bc-fill" style="width: ${widthPct}%; background: ${item.grad};"></div>
            </div>
            <span class="bc-val">${item.val} (${item.pct}%)</span>
          </div>
        `;
      })
      .join('');
  }

  renderBars(activeHours);

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeHours = parseInt(btn.getAttribute('data-hrs'), 10) || 24;
      renderBars(activeHours, searchInput ? searchInput.value : '');
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderBars(activeHours, e.target.value);
    });
  }
}

function initFaqAccordion() {
  const items = document.querySelectorAll('.faq-item');
  items.forEach((item) => {
    const btn = item.querySelector('.faq-q');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const wasOpen = item.classList.contains('open');
      items.forEach((other) => other.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
}
