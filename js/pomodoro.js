// js/pomodoro.js - Pomodoro Focus Timer Module
import { saveState, addXP } from '../app.js';

let appState = null;

// Timer Configuration (in seconds)
const MODES = {
    focus: 25 * 60,
    'short-break': 5 * 60,
    'long-break': 15 * 60
};

const MODE_LABELS = {
    focus: 'Time to Focus',
    'short-break': 'Short Break',
    'long-break': 'Long Break'
};

let currentMode = 'focus';
let timeLeft = MODES.focus;
let timerInterval = null;
let isRunning = false;

// Web Audio API Synth Cache
let audioCtx = null;
let whiteNoiseNode = null;
let ambientGainNode = null;

// Circumference of SVG circle (2 * Math.PI * r where r=45)
const CIRCUMFERENCE = 282.7;

export function initPomodoro(state) {
    appState = state;

    // Load initial values from settings
    timeLeft = MODES[currentMode];
    
    // Bind Timer view elements
    const timerToggleBtn = document.getElementById('timer-toggle-btn');
    const timerResetBtn = document.getElementById('timer-reset-btn');
    const timerSkipBtn = document.getElementById('timer-skip-btn');
    const modeBtns = document.querySelectorAll('.timer-mode-btn');
    const volSlider = document.getElementById('pomodoro-volume');
    const ambientCheck = document.getElementById('ambient-sound-toggle');
    const quickTimerBtn = document.getElementById('quick-timer-btn');

    // Timer controls
    if (timerToggleBtn) {
        timerToggleBtn.addEventListener('click', toggleTimer);
    }
    if (timerResetBtn) {
        timerResetBtn.addEventListener('click', resetTimer);
    }
    if (timerSkipBtn) {
        timerSkipBtn.addEventListener('click', skipTimer);
    }

    // Mode buttons
    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            setMode(btn.getAttribute('data-mode'));
        });
    });

    // Option controls
    if (volSlider) {
        volSlider.value = appState.settings.volume;
        volSlider.addEventListener('input', (e) => {
            appState.settings.volume = parseInt(e.target.value);
            updateAmbientVolume();
            saveState();
        });
    }

    if (ambientCheck) {
        ambientCheck.checked = appState.settings.ambient;
        ambientCheck.addEventListener('change', (e) => {
            appState.settings.ambient = e.target.checked;
            if (isRunning && appState.settings.ambient) {
                startAmbientSound();
            } else {
                stopAmbientSound();
            }
            saveState();
        });
    }

    // Quick timer button on Dashboard
    if (quickTimerBtn) {
        quickTimerBtn.addEventListener('click', () => {
            // Goto Pomodoro and start
            const navDashboard = document.querySelector('[data-view="pomodoro"]');
            if (navDashboard) navDashboard.click();
            if (!isRunning) toggleTimer();
        });
    }

    // Page state listeners
    document.addEventListener('viewchanged', (e) => {
        if (e.detail.view === 'pomodoro' || e.detail.view === 'dashboard') {
            updateTimerDisplay();
            renderFocusLog();
        }
    });

    updateTimerDisplay();
    renderFocusLog();
}

function getAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
}

// Set active timer mode
function setMode(mode) {
    stopTimer();
    currentMode = mode;
    timeLeft = MODES[mode];
    
    // Sync mode button classes
    const modeBtns = document.querySelectorAll('.timer-mode-btn');
    modeBtns.forEach(btn => {
        if (btn.getAttribute('data-mode') === mode) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    updateTimerDisplay();
}

// Toggle Timer (Start / Pause)
function toggleTimer() {
    if (isRunning) {
        stopTimer();
    } else {
        startTimer();
    }
}

function startTimer() {
    if (isRunning) return;
    
    // Resume audio context if locked by browser
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
        ctx.resume();
    }

    isRunning = true;
    timerInterval = setInterval(tick, 1000);
    
    if (appState.settings.ambient) {
        startAmbientSound();
    }

    updateControlsUI();
}

function stopTimer() {
    if (!isRunning) return;
    
    isRunning = false;
    clearInterval(timerInterval);
    timerInterval = null;
    
    stopAmbientSound();
    updateControlsUI();
}

function resetTimer() {
    stopTimer();
    timeLeft = MODES[currentMode];
    updateTimerDisplay();
}

function skipTimer() {
    stopTimer();
    timerCompleted();
}

// Timer tick decrement
function tick() {
    if (timeLeft > 0) {
        timeLeft--;
        updateTimerDisplay();
    } else {
        stopTimer();
        timerCompleted();
    }
}

// Updates HTML digits and circle paths
function updateTimerDisplay() {
    const min = Math.floor(timeLeft / 60);
    const sec = timeLeft % 60;
    const digits = `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;

    // Timer pages
    const countdownEl = document.getElementById('timer-countdown');
    const statusEl = document.getElementById('timer-status');
    const progressSvg = document.getElementById('timer-progress-svg');

    // Dashboard quick widgets
    const quickTimerDigits = document.getElementById('quick-timer-digits');

    if (countdownEl) countdownEl.textContent = digits;
    if (quickTimerDigits) quickTimerDigits.textContent = digits;
    if (statusEl) statusEl.textContent = MODE_LABELS[currentMode];

    if (progressSvg) {
        const total = MODES[currentMode];
        const fraction = total > 0 ? timeLeft / total : 0;
        const offset = CIRCUMFERENCE * (1 - fraction);
        progressSvg.style.strokeDashoffset = offset;
        
        // Change progress bar color based on mode
        if (currentMode === 'focus') {
            progressSvg.style.stroke = 'var(--primary)';
        } else {
            progressSvg.style.stroke = 'var(--success)';
        }
    }
}

// Updates play/pause button texts and icons
function updateControlsUI() {
    const toggleText = document.getElementById('timer-toggle-text');
    const toggleIcon = document.getElementById('timer-toggle-icon');
    const dashboardBtn = document.getElementById('quick-timer-btn');

    if (toggleIcon && toggleText) {
        if (isRunning) {
            toggleIcon.setAttribute('data-lucide', 'pause');
            toggleText.textContent = 'Pause';
        } else {
            toggleIcon.setAttribute('data-lucide', 'play');
            toggleText.textContent = currentMode === 'focus' ? 'Start Focus' : 'Start Break';
        }
        if (window.lucide) window.lucide.createIcons();
    }

    if (dashboardBtn) {
        dashboardBtn.textContent = isRunning ? 'Pause Focus' : 'Start Focus';
        if (isRunning) {
            dashboardBtn.classList.replace('btn-primary', 'btn-secondary');
        } else {
            dashboardBtn.classList.replace('btn-secondary', 'btn-primary');
        }
    }
}

// Timer finished event
function timerCompleted() {
    playChime();
    
    // Log focus session details
    const sessionDurationMinutes = Math.round(MODES[currentMode] / 60);
    
    const newLog = {
        type: currentMode,
        duration: sessionDurationMinutes,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    appState.focusLog.unshift(newLog);

    if (currentMode === 'focus') {
        appState.focusTime += sessionDurationMinutes;
        addXP(30); // Focus sessions reward 30 XP!
        
        // Auto transition to short break or long break
        const finishedSessionsCount = appState.focusLog.filter(l => l.type === 'focus').length;
        if (finishedSessionsCount % 4 === 0) {
            setMode('long-break');
        } else {
            setMode('short-break');
        }
    } else {
        // Transition back to focus after break
        setMode('focus');
    }

    saveState();
    renderFocusLog();
}

// Audio Synthesizer: Play arpeggiated chime
function playChime() {
    try {
        const ctx = getAudioContext();
        if (ctx.state === 'suspended') {
            ctx.resume();
        }
        const now = ctx.currentTime;
        const volume = appState.settings.volume / 100;
        
        const playNote = (frequency, delay, length) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(frequency, now + delay);
            
            gain.gain.setValueAtTime(0, now + delay);
            gain.gain.linearRampToValueAtTime(volume * 0.4, now + delay + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + length);
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.start(now + delay);
            osc.stop(now + delay + length);
        };
        
        // Arpeggio: C5 - E5 - G5 - C6
        playNote(523.25, 0, 0.7);      // C5
        playNote(659.25, 0.12, 0.7);   // E5
        playNote(783.99, 0.24, 0.7);   // G5
        playNote(1046.50, 0.36, 1.2);  // C6
    } catch (e) {
        console.error("Synthesizer failed to generate chime sound", e);
    }
}

// Audio Synthesizer: Start looping white noise (sound of gentle rain/wash)
function startAmbientSound() {
    try {
        const ctx = getAudioContext();
        if (ctx.state === 'suspended') {
            ctx.resume();
        }

        stopAmbientSound();

        // Create buffer of white noise
        const bufferSize = 2 * ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        whiteNoiseNode = ctx.createBufferSource();
        whiteNoiseNode.buffer = noiseBuffer;
        whiteNoiseNode.loop = true;

        // Apply a Biquad lowpass filter to make white noise smooth and calming
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 750; // soft brown-ish rumble

        ambientGainNode = ctx.createGain();
        updateAmbientVolume();

        whiteNoiseNode.connect(filter);
        filter.connect(ambientGainNode);
        ambientGainNode.connect(ctx.destination);

        whiteNoiseNode.start();
    } catch (e) {
        console.error("Failed to initialize background ambient sound player", e);
    }
}

function stopAmbientSound() {
    if (whiteNoiseNode) {
        try {
            whiteNoiseNode.stop();
        } catch (e) {}
        whiteNoiseNode = null;
    }
}

function updateAmbientVolume() {
    if (ambientGainNode) {
        const ctx = getAudioContext();
        const volume = (appState.settings.volume / 100) * 0.12; // Scaled quiet multiplier
        ambientGainNode.gain.setValueAtTime(volume, ctx.currentTime);
    }
}

// Renders the logs of today's focus logs
function renderFocusLog() {
    const listContainer = document.getElementById('focus-log-list');
    if (!listContainer) return;

    if (appState.focusLog.length === 0) {
        listContainer.innerHTML = '<p class="empty-state">No focus sessions completed today yet.</p>';
        return;
    }

    listContainer.innerHTML = '';
    appState.focusLog.forEach(log => {
        const isFocus = log.type === 'focus';
        const typeLabel = isFocus ? 'Focus Session' : 'Rest Break';
        const iconName = isFocus ? 'hourglass' : 'coffee';
        const metaClass = isFocus ? 'focus' : 'break';

        const item = document.createElement('div');
        item.className = 'focus-log-item';
        item.innerHTML = `
            <div class="focus-log-meta ${metaClass}">
                <i data-lucide="${iconName}"></i>
                <span>${typeLabel}</span>
            </div>
            <div class="focus-log-time">
                <span>${log.duration}m</span>
                <span class="subtitle" style="margin-left: 8px;">${log.timestamp}</span>
            </div>
        `;
        listContainer.appendChild(item);
    });

    if (window.lucide) window.lucide.createIcons();
}
