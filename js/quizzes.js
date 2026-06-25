// js/quizzes.js - Quiz Maker & Taker Module
import { saveState, addXP } from '../app.js';

let appState = null;

// Quiz Taker Session State
let activeQuiz = null;
let activeQuestions = [];
let currentQuestionIndex = 0;
let quizTimerInterval = null;
let quizTimeElapsed = 0; // in seconds
let userAnswers = []; // stores user responses

// Quiz Builder Form State
let builderQuestions = [];

export function initQuizzes(state) {
    appState = state;

    // Element bindings
    const openCreateQuizBtn = document.getElementById('open-create-quiz-modal');
    const quizForm = document.getElementById('quiz-modal-form');
    const builderAddQBtn = document.getElementById('builder-add-q-btn');
    const exitQuizBtn = document.getElementById('exit-quiz-btn');
    const nextQBtn = document.getElementById('quiz-next-question-btn');
    const retryQuizBtn = document.getElementById('result-retry-btn');
    const closeResultBtn = document.getElementById('result-close-btn');

    if (openCreateQuizBtn) {
        openCreateQuizBtn.addEventListener('click', () => {
            // Reset builder state
            builderQuestions = [];
            document.getElementById('quiz-modal-form').reset();
            document.getElementById('builder-questions-container').innerHTML = '';
            document.getElementById('quiz-modal').classList.add('active');
            
            // Add initial empty question
            addBuilderQuestion();
        });
    }

    if (builderAddQBtn) {
        builderAddQBtn.addEventListener('click', () => addBuilderQuestion());
    }

    if (quizForm) {
        quizForm.addEventListener('submit', handleQuizSubmit);
    }

    if (exitQuizBtn) {
        exitReviewButtons();
    }

    if (nextQBtn) {
        nextQBtn.addEventListener('click', handleNextQuestion);
    }

    if (retryQuizBtn) {
        retryQuizBtn.addEventListener('click', () => startQuizSession(activeQuiz));
    }

    if (closeResultBtn) {
        closeResultBtn.addEventListener('click', () => {
            switchScreen('list');
            renderQuizzes();
        });
    }

    document.addEventListener('viewchanged', (e) => {
        if (e.detail.view === 'quizzes') {
            renderQuizzes();
            switchScreen('list');
        }
    });

    renderQuizzes();
}

function exitReviewButtons() {
    const btn = document.getElementById('exit-quiz-btn');
    if (btn) {
        btn.addEventListener('click', () => {
            if (confirm('Are you sure you want to quit the quiz? Your current progress will be lost.')) {
                stopQuizTimer();
                switchScreen('list');
                renderQuizzes();
            }
        });
    }
}

// Switch between sub-screens in Quizzes View
function switchScreen(screenName) {
    const screens = document.querySelectorAll('.quizzes-screen');
    screens.forEach(scr => {
        if (scr.id === `quizzes-${screenName}-screen`) {
            scr.classList.add('active');
        } else {
            scr.classList.remove('active');
        }
    });
}

// Render quiz cards catalog
export function renderQuizzes() {
    const gridContainer = document.getElementById('quizzes-grid-container');
    if (!gridContainer) return;

    if (appState.quizzes.length === 0) {
        gridContainer.innerHTML = '<p class="empty-state">No quizzes available. Design one to test your learning!</p>';
        return;
    }

    gridContainer.innerHTML = '';
    appState.quizzes.forEach(quiz => {
        const qCount = quiz.questions ? quiz.questions.length : 0;
        
        const card = document.createElement('div');
        card.className = 'quiz-card';
        card.innerHTML = `
            <button class="quiz-delete-btn" title="Delete Quiz" data-id="${quiz.id}">
                <i data-lucide="trash-2"></i>
            </button>
            <div class="deck-details">
                <h3 class="deck-title">${escapeHTML(quiz.title)}</h3>
                <p class="quiz-card-desc">${escapeHTML(quiz.desc || 'No description provided.')}</p>
                <div class="quiz-meta-row">
                    <div class="quiz-meta-badge">
                        <i data-lucide="book-open"></i>
                        <span>${qCount} Question${qCount !== 1 ? 's' : ''}</span>
                    </div>
                </div>
            </div>
            <div class="deck-actions">
                <button class="btn btn-primary btn-sm take-btn" data-id="${quiz.id}" ${qCount === 0 ? 'disabled' : ''}>
                    <i data-lucide="play-circle"></i> Start Test
                </button>
            </div>
        `;

        // Bind play
        const startBtn = card.querySelector('.take-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => startQuizSession(quiz));
        }

        // Bind delete
        card.querySelector('.quiz-delete-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteQuiz(quiz.id);
        });

        gridContainer.appendChild(card);
    });

    if (window.lucide) window.lucide.createIcons();
}

function deleteQuiz(id) {
    if (confirm('Are you sure you want to delete this quiz?')) {
        const idx = appState.quizzes.findIndex(q => q.id === id);
        if (idx !== -1) {
            appState.quizzes.splice(idx, 1);
            saveState();
            renderQuizzes();
        }
    }
}

// ==========================================================================
// QUIZ CREATOR/BUILDER BUILD MECHANISM
// ==========================================================================

function addBuilderQuestion() {
    const container = document.getElementById('builder-questions-container');
    const qIdx = builderQuestions.length;

    const qCard = document.createElement('div');
    qCard.className = 'builder-q-card';
    qCard.id = `builder-q-${qIdx}`;
    
    // Default Multiple choice builder
    qCard.innerHTML = `
        <button type="button" class="builder-q-delete-btn" title="Remove Question">
            <i data-lucide="trash-2"></i>
        </button>
        <div class="form-group">
            <label>Question ${qIdx + 1}</label>
            <input type="text" placeholder="Enter question description..." required class="form-input q-text-input">
        </div>
        
        <div class="form-row">
            <div class="form-group" style="flex: 1;">
                <label>Question Type</label>
                <select class="form-input q-type-select">
                    <option value="mc">Multiple Choice</option>
                    <option value="sa">Short Answer</option>
                </select>
            </div>
        </div>

        <!-- Multiple Choice Options Container -->
        <div class="mc-options-container">
            <div class="builder-options-grid">
                <div class="builder-option-field">
                    <label>A</label>
                    <input type="text" class="form-input opt-input-0" placeholder="Option A" required>
                </div>
                <div class="builder-option-field">
                    <label>B</label>
                    <input type="text" class="form-input opt-input-1" placeholder="Option B" required>
                </div>
                <div class="builder-option-field">
                    <label>C</label>
                    <input type="text" class="form-input opt-input-2" placeholder="Option C" required>
                </div>
                <div class="builder-option-field">
                    <label>D</label>
                    <input type="text" class="form-input opt-input-3" placeholder="Option D" required>
                </div>
            </div>
            
            <div class="builder-correct-row">
                <label>Correct Answer Option</label>
                <select class="form-input builder-correct-select">
                    <option value="0">Option A</option>
                    <option value="1">Option B</option>
                    <option value="2">Option C</option>
                    <option value="3">Option D</option>
                </select>
            </div>
        </div>

        <!-- Short Answer Correct input container (hidden by default) -->
        <div class="sa-answer-container" style="display: none; margin-top: 16px;">
            <div class="form-group">
                <label>Exact Correct Answer Text (Case-Insensitive)</label>
                <input type="text" class="form-input sa-correct-input" placeholder="e.g. Mitochondria">
            </div>
        </div>
    `;

    // Hook type changer event
    const typeSelect = qCard.querySelector('.q-type-select');
    const mcContainer = qCard.querySelector('.mc-options-container');
    const saContainer = qCard.querySelector('.sa-answer-container');

    typeSelect.addEventListener('change', (e) => {
        if (e.target.value === 'sa') {
            mcContainer.style.display = 'none';
            saContainer.style.display = 'block';
            // Disable requirement on options, enable on SA input
            mcContainer.querySelectorAll('input').forEach(i => i.required = false);
            saContainer.querySelector('input').required = true;
        } else {
            mcContainer.style.display = 'block';
            saContainer.style.display = 'none';
            mcContainer.querySelectorAll('input').forEach(i => i.required = true);
            saContainer.querySelector('input').required = false;
        }
    });

    // Hook delete button
    qCard.querySelector('.builder-q-delete-btn').addEventListener('click', () => {
        qCard.remove();
        // Remove from state array
        const cardId = qCard.id;
        const index = parseInt(cardId.split('-').pop());
        builderQuestions.splice(index, 1);
        // Refresh indices visual count labels
        renumberQuestions();
    });

    container.appendChild(qCard);
    
    // Add dummy state block
    builderQuestions.push({ type: 'mc' });

    if (window.lucide) window.lucide.createIcons();
}

function renumberQuestions() {
    const cards = document.querySelectorAll('.builder-q-card');
    cards.forEach((card, idx) => {
        card.id = `builder-q-${idx}`;
        const label = card.querySelector('label');
        if (label) label.textContent = `Question ${idx + 1}`;
    });
}

// Scrape elements from form, validate and save quiz
function handleQuizSubmit(e) {
    e.preventDefault();

    const title = document.getElementById('quiz-title-input').value.trim();
    const desc = document.getElementById('quiz-desc-input').value.trim();

    const qCards = document.querySelectorAll('.builder-q-card');
    if (qCards.length === 0) {
        alert('Please add at least one question to save the quiz.');
        return;
    }

    const quizQuestions = [];

    for (let card of qCards) {
        const questionText = card.querySelector('.q-text-input').value.trim();
        const type = card.querySelector('.q-type-select').value;
        
        if (!questionText) continue;

        if (type === 'mc') {
            const options = [
                card.querySelector('.opt-input-0').value.trim(),
                card.querySelector('.opt-input-1').value.trim(),
                card.querySelector('.opt-input-2').value.trim(),
                card.querySelector('.opt-input-3').value.trim(),
            ];
            const correctIndex = parseInt(card.querySelector('.builder-correct-select').value);
            
            quizQuestions.push({
                type: 'mc',
                question: questionText,
                options,
                correct: correctIndex
            });
        } else {
            const correctText = card.querySelector('.sa-correct-input').value.trim();
            if (!correctText) {
                alert('Please enter correct answer text for Short Answer questions.');
                return;
            }
            quizQuestions.push({
                type: 'sa',
                question: questionText,
                correct: correctText
            });
        }
    }

    const newQuiz = {
        id: `quiz-${Date.now()}`,
        title,
        desc,
        questions: quizQuestions
    };

    appState.quizzes.push(newQuiz);
    addXP(20); // Builder bonus
    saveState();
    renderQuizzes();

    document.getElementById('quiz-modal').classList.remove('active');
}

// ==========================================================================
// INTERACTIVE QUIZ PLAYER ENGINE
// ==========================================================================

function startQuizSession(quiz) {
    activeQuiz = quiz;
    activeQuestions = [...quiz.questions];
    currentQuestionIndex = 0;
    userAnswers = [];
    
    // Start stopwatch
    quizTimeElapsed = 0;
    startQuizTimer();

    document.getElementById('taking-quiz-title').textContent = quiz.title;
    
    showQuizQuestion();
    switchScreen('take');
}

function startQuizTimer() {
    stopQuizTimer();
    updateQuizTimerDisplay();
    quizTimerInterval = setInterval(() => {
        quizTimeElapsed++;
        updateQuizTimerDisplay();
    }, 1000);
}

function stopQuizTimer() {
    if (quizTimerInterval) {
        clearInterval(quizTimerInterval);
        quizTimerInterval = null;
    }
}

function updateQuizTimerDisplay() {
    const min = Math.floor(quizTimeElapsed / 60);
    const sec = quizTimeElapsed % 60;
    const timeBadge = document.getElementById('quiz-taker-timer');
    if (timeBadge) {
        timeBadge.textContent = `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    }
}

function showQuizQuestion() {
    const question = activeQuestions[currentQuestionIndex];
    if (!question) return;

    // Reset button
    const nextBtn = document.getElementById('quiz-next-question-btn');
    nextBtn.disabled = true;
    nextBtn.innerHTML = currentQuestionIndex === activeQuestions.length - 1 
        ? 'Finish Quiz <i data-lucide="check"></i>' 
        : 'Next Question <i data-lucide="arrow-right"></i>';

    // Update progress numbers
    const total = activeQuestions.length;
    document.getElementById('quiz-progress-text').textContent = `Question ${currentQuestionIndex + 1} of ${total}`;
    document.getElementById('quiz-progress-fill').style.width = `${((currentQuestionIndex) / total) * 100}%`;

    // Question label
    document.getElementById('quiz-question-text').textContent = question.question;

    // Clear and build options panel
    const answersContainer = document.getElementById('quiz-answers-container');
    answersContainer.innerHTML = '';

    if (question.type === 'mc') {
        const letters = ['A', 'B', 'C', 'D'];
        question.options.forEach((opt, idx) => {
            const div = document.createElement('div');
            div.className = 'choice-option';
            div.innerHTML = `
                <div class="choice-letter">${letters[idx]}</div>
                <div class="choice-text">${escapeHTML(opt)}</div>
            `;

            div.addEventListener('click', () => {
                // Clear sibling selections
                answersContainer.querySelectorAll('.choice-option').forEach(c => c.classList.remove('selected'));
                div.classList.add('selected');
                
                // Store answer and enable next
                userAnswers[currentQuestionIndex] = idx;
                nextBtn.disabled = false;
            });

            answersContainer.appendChild(div);
        });
    } else {
        // Short Answer layout
        const wrapper = document.createElement('div');
        wrapper.className = 'form-group';
        wrapper.innerHTML = `
            <input type="text" id="sa-user-input" class="form-input quiz-text-answer-input" placeholder="Type your answer here..." autocomplete="off">
        `;
        answersContainer.appendChild(wrapper);

        const input = wrapper.querySelector('input');
        input.focus();
        
        // Listen to keystrokes to enable Next
        input.addEventListener('input', (e) => {
            const val = e.target.value.trim();
            userAnswers[currentQuestionIndex] = val;
            nextBtn.disabled = val.length === 0;
        });

        // Enter key to click next question
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && input.value.trim().length > 0) {
                e.preventDefault();
                handleNextQuestion();
            }
        });
    }

    if (window.lucide) window.lucide.createIcons();
}

function handleNextQuestion() {
    if (currentQuestionIndex < activeQuestions.length - 1) {
        currentQuestionIndex++;
        showQuizQuestion();
    } else {
        // Quiz completed!
        stopQuizTimer();
        calculateResults();
    }
}

// Calculate score, record to statistics, and render report card
function calculateResults() {
    let score = 0;
    const total = activeQuestions.length;
    const breakdown = [];

    activeQuestions.forEach((q, idx) => {
        const uAns = userAnswers[idx];
        let correct = false;
        let correctAnswerText = '';

        if (q.type === 'mc') {
            correct = uAns === q.correct;
            correctAnswerText = q.options[q.correct];
        } else {
            // Case-insensitive clean match for short answer
            const cleanUser = String(uAns).trim().toLowerCase();
            const cleanCorrect = String(q.correct).trim().toLowerCase();
            correct = cleanUser === cleanCorrect;
            correctAnswerText = q.correct;
        }

        if (correct) score++;

        breakdown.push({
            question: q.question,
            correct,
            userAnswer: q.type === 'mc' ? q.options[uAns] : uAns,
            correctAnswer: correctAnswerText
        });
    });

    const pct = Math.round((score / total) * 100);

    // Save score to log array
    const scoreLog = {
        quizId: activeQuiz.id,
        score,
        total,
        pct
    };
    appState.quizScores.push(scoreLog);

    // XP Reward formula: 50 XP for doing the test + 20 XP for each correct answer!
    const rewardXP = 50 + (score * 20);
    addXP(rewardXP);

    saveState();
    
    // Renders result UI card contents
    document.getElementById('result-quiz-name').textContent = activeQuiz.title;
    document.getElementById('result-score-fraction').textContent = `${score} / ${total}`;
    document.getElementById('result-score-percent').textContent = `${pct}% Accuracy`;

    // Congratulatory greeting
    const greetEl = document.getElementById('result-greeting');
    if (pct === 100) {
        greetEl.textContent = 'Perfect Score! 🏆';
    } else if (pct >= 80) {
        greetEl.textContent = 'Outstanding Job! 🌟';
    } else if (pct >= 50) {
        greetEl.textContent = 'Well Done! 👍';
    } else {
        greetEl.textContent = 'Keep Practicing! 📚';
    }

    // Detail breakdown logs
    const container = document.getElementById('result-breakdown-details');
    container.innerHTML = '<h4>Review Questions</h4>';

    breakdown.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'breakdown-item';
        row.innerHTML = `
            <div class="breakdown-q" title="${escapeHTML(item.question)}">${idx + 1}. ${escapeHTML(item.question)}</div>
            <div class="breakdown-status ${item.correct ? 'correct' : 'wrong'}">
                ${item.correct ? 'Correct' : 'Incorrect'}
            </div>
        `;
        container.appendChild(row);
    });

    switchScreen('result');
}

// Utility: HTML Sanitizer
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
