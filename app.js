// app.js - Main Application Controller
import { initPlanner } from './js/planner.js';
import { initPomodoro } from './js/pomodoro.js';
import { initFlashcards } from './js/flashcards.js';
import { initQuizzes } from './js/quizzes.js';

// Default State Configuration
const DEFAULT_STATE = {
    xp: 0,
    focusTime: 0, // in minutes
    tasksCompleted: 0,
    cardsReviewed: 0,
    quizScores: [], // { quizId, score, total, pct }
    tasks: [],
    decks: [],
    quizzes: [],
    focusLog: [], // { type, duration, timestamp }
    settings: {
        theme: 'dark',
        volume: 50,
        ambient: false
    }
};

let state = {};

// Load State from localStorage
function loadState() {
    let rawData = localStorage.getItem('studymentor_state');
    if (!rawData) {
        // Migrate legacy state if present
        const legacyData = localStorage.getItem('cintrack_state');
        if (legacyData) {
            rawData = legacyData;
            localStorage.setItem('studymentor_state', legacyData);
        }
    }
    if (rawData) {
        try {
            state = JSON.parse(rawData);
            // Migrate any missing fields from default state
            state = { ...DEFAULT_STATE, ...state };
            state.settings = { ...DEFAULT_STATE.settings, ...state.settings };
        } catch (e) {
            console.error('Failed to parse state, resetting to default.', e);
            state = JSON.parse(JSON.stringify(DEFAULT_STATE));
        }
    } else {
        state = JSON.parse(JSON.stringify(DEFAULT_STATE));
        // Add sample data for first time onboarding
        addSampleData();
    }
}

// Save State to localStorage
export function saveState() {
    localStorage.setItem('studymentor_state', JSON.stringify(state));
    updateDashboardStats();
}

export function getState() {
    return state;
}

// XP reward system
export function addXP(amount) {
    state.xp += amount;
    const xpCounter = document.getElementById('xp-counter');
    if (xpCounter) {
        xpCounter.textContent = `${state.xp} XP`;
        // Animation
        xpCounter.classList.add('pulse');
        setTimeout(() => xpCounter.classList.remove('pulse'), 1000);
    }
    saveState();
}

// Update statistics and elements on Dashboard
export function updateDashboardStats() {
    // Focus time element
    const focusTimeEl = document.getElementById('stats-focus-time');
    if (focusTimeEl) {
        focusTimeEl.textContent = state.focusTime >= 60 
            ? `${(state.focusTime / 60).toFixed(1)}h` 
            : `${state.focusTime}m`;
    }

    // Tasks completed
    const tasksCompletedEl = document.getElementById('stats-tasks-completed');
    if (tasksCompletedEl) {
        tasksCompletedEl.textContent = state.tasksCompleted;
    }

    // Cards reviewed
    const cardsReviewedEl = document.getElementById('stats-cards-reviewed');
    if (cardsReviewedEl) {
        cardsReviewedEl.textContent = state.cardsReviewed;
    }

    // Quiz average score
    const quizAccuracyEl = document.getElementById('stats-quiz-accuracy');
    if (quizAccuracyEl) {
        if (state.quizScores.length > 0) {
            const sum = state.quizScores.reduce((acc, q) => acc + q.pct, 0);
            const avg = Math.round(sum / state.quizScores.length);
            quizAccuracyEl.textContent = `${avg}%`;
        } else {
            quizAccuracyEl.textContent = '0%';
        }
    }

    // Update XP display
    const xpCounter = document.getElementById('xp-counter');
    if (xpCounter) {
        xpCounter.textContent = `${state.xp} XP`;
    }

    // Refresh Lucide icons in case new elements are rendered
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

// Routing between view panels
function initRouting() {
    const navItems = document.querySelectorAll('.nav-item');
    const viewPanels = document.querySelectorAll('.view-panel');
    const viewTitle = document.getElementById('view-title');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const viewId = item.getAttribute('data-view');
            switchView(viewId);
        });
    });

    // Handle dashboard deep links
    document.addEventListener('click', (e) => {
        const goto = e.target.closest('[data-goto]');
        if (goto) {
            const destination = goto.getAttribute('data-goto');
            switchView(destination);
        }
    });
}

export function switchView(viewId) {
    const viewTitle = document.getElementById('view-title');
    const viewPanels = document.querySelectorAll('.view-panel');
    const navItems = document.querySelectorAll('.nav-item');

    // Title updates
    const titleMap = {
        'dashboard': 'Dashboard',
        'planner': 'Tasks & Planner',
        'pomodoro': 'Pomodoro Focus Timer',
        'flashcards': 'Flashcard Decks',
        'quizzes': 'Quiz Studio'
    };

    viewTitle.textContent = titleMap[viewId] || 'Study Planner';

    // Toggle active classes
    viewPanels.forEach(panel => {
        if (panel.id === `${viewId}-view`) {
            panel.classList.add('active');
        } else {
            panel.classList.remove('active');
        }
    });

    navItems.forEach(item => {
        if (item.getAttribute('data-view') === viewId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Trigger window updates on view changes
    document.dispatchEvent(new CustomEvent('viewchanged', { detail: { view: viewId } }));
}

// Theme handling
function initTheme() {
    const body = document.body;
    const themeBtn = document.getElementById('theme-toggle-btn');
    const themeText = document.getElementById('theme-text');

    if (state.settings.theme === 'light') {
        body.classList.add('light-theme');
        body.classList.remove('dark-theme');
    } else {
        body.classList.add('dark-theme');
        body.classList.remove('light-theme');
    }

    themeBtn.addEventListener('click', () => {
        if (body.classList.contains('dark-theme')) {
            body.classList.replace('dark-theme', 'light-theme');
            state.settings.theme = 'light';
        } else {
            body.classList.replace('light-theme', 'dark-theme');
            state.settings.theme = 'dark';
        }
        saveState();
    });
}

// Utility: Modal opening / closing general triggers
function initModals() {
    document.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.getAttribute('data-close');
            document.getElementById(modalId).classList.remove('active');
        });
    });

    // Close on clicking outside modal content
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
            }
        });
    });
}

// Set today's date badge
function initDateBadge() {
    const dateBadge = document.getElementById('current-date-badge');
    if (dateBadge) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateBadge.textContent = new Date().toLocaleDateString('en-US', options);
    }
}

// Random motivational quotes
const QUOTES = [
    "The secret of getting ahead is getting started. – Mark Twain",
    "It always seems impossible until it's done. – Nelson Mandela",
    "Do what you can, with what you have, where you are. – Theodore Roosevelt",
    "Don't wish it were easier. Wish you were better. – Jim Rohn",
    "Success is the sum of small efforts, repeated day in and day out. – Robert Collier",
    "You don't have to be great to start, but you have to start to be great. – Zig Ziglar",
    "There are no shortcuts to any place worth going. – Beverly Sills"
];

function initMotivationalQuotes() {
    const quoteEl = document.getElementById('motivational-quote');
    if (quoteEl) {
        const randomIdx = Math.floor(Math.random() * QUOTES.length);
        quoteEl.textContent = QUOTES[randomIdx];
    }
}

// Add helpful onboarding templates for first use
function addSampleData() {
    // Sample tasks
    state.tasks = [
        {
            id: 'task-1',
            title: 'Read Chemistry Textbook (Chapter 4)',
            desc: 'Review properties of ionic compound crystalline structures.',
            category: 'Chemistry',
            dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // tomorrow
            priority: 'high',
            pomodoros: 2,
            completed: false
        },
        {
            id: 'task-2',
            title: 'Practice Binary Search Algorithms',
            desc: 'Solve 2 problems on Leetcode using binary search tree mechanisms.',
            category: 'Computer Science',
            dueDate: new Date().toISOString().split('T')[0], // today
            priority: 'medium',
            pomodoros: 3,
            completed: false
        }
    ];

    // Sample Flashcard Deck
    state.decks = [
        {
            id: 'deck-1',
            title: 'Physics Core Principles',
            desc: 'Formulas and theories for thermodynamics and kinematics.',
            cards: [
                { front: 'What is Newton\'s Second Law?', back: 'F = ma (Force equals mass times acceleration).' },
                { front: 'State the First Law of Thermodynamics.', back: 'Energy cannot be created or destroyed, only transformed from one form to another.' },
                { front: 'What is the speed of light in a vacuum?', back: 'Approximately 3 * 10^8 meters per second.' }
            ]
        }
    ];

    // Sample Quiz
    state.quizzes = [
        {
            id: 'quiz-1',
            title: 'General Biology Intro Quiz',
            desc: 'Assess basic knowledge on cellular organelles and operations.',
            questions: [
                {
                    type: 'mc',
                    question: 'Which organelle is known as the powerhouse of the cell?',
                    options: ['Ribosome', 'Mitochondria', 'Nucleus', 'Golgi Apparatus'],
                    correct: 1
                },
                {
                    type: 'mc',
                    question: 'What is the primary site of photosynthesis in plants?',
                    options: ['Mitochondria', 'Chloroplast', 'Cytoplasm', 'Stomata'],
                    correct: 1
                },
                {
                    type: 'sa',
                    question: 'What molecule carries genetic instructions in all living things? (Provide the common 3-letter acronym)',
                    correct: 'DNA'
                }
            ]
        }
    ];

    saveState();
}

// App Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    
    // Core Layout
    initTheme();
    initRouting();
    initModals();
    initDateBadge();
    initMotivationalQuotes();

    // Feature Modules Initializations
    initPlanner(state);
    initPomodoro(state);
    initFlashcards(state);
    initQuizzes(state);

    // Initial Stats Load
    updateDashboardStats();
    
    // Initialise Lucide icons
    if (window.lucide) {
        window.lucide.createIcons();
    }
});
