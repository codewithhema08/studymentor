// js/flashcards.js - Flashcards Deck and Review Module
import { saveState, addXP } from '../app.js';

let appState = null;
let activeDeck = null;
let reviewQueue = [];
let currentQueueIndex = 0;
let isCardFlipped = false;

export function initFlashcards(state) {
    appState = state;

    // Deck management button triggers
    const openCreateDeckBtn = document.getElementById('open-create-deck-modal');
    const deckForm = document.getElementById('deck-modal-form');
    const cardForm = document.getElementById('card-modal-form');
    const openAddCardBtn = document.getElementById('open-add-card-modal-btn');
    
    // Review mode navigation buttons
    const exitReviewBtn = document.getElementById('exit-review-btn');
    const exitEditBtn = document.getElementById('exit-edit-btn');
    const flipCardBtn = document.getElementById('flip-card-btn');
    const flashcardEl = document.getElementById('flashcard-element');
    const ratingBtns = document.querySelectorAll('.btn-rating');

    if (openCreateDeckBtn) {
        openCreateDeckBtn.addEventListener('click', () => {
            document.getElementById('deck-modal-form').reset();
            document.getElementById('deck-modal').classList.add('active');
        });
    }

    if (deckForm) {
        deckForm.addEventListener('submit', handleDeckSubmit);
    }

    if (cardForm) {
        cardForm.addEventListener('submit', handleCardSubmit);
    }

    if (openAddCardBtn) {
        openAddCardBtn.addEventListener('click', () => {
            document.getElementById('card-modal-form').reset();
            document.getElementById('card-deck-id').value = activeDeck.id;
            document.getElementById('card-edit-index').value = '';
            document.getElementById('card-modal').classList.add('active');
        });
    }

    if (exitReviewBtn) {
        exitReviewBtn.addEventListener('click', () => switchScreen('list'));
    }

    if (exitEditBtn) {
        exitEditBtn.addEventListener('click', () => switchScreen('list'));
    }

    // Flip card trigger (both button and click on the card itself)
    if (flipCardBtn) {
        flipCardBtn.addEventListener('click', flipCard);
    }
    if (flashcardEl) {
        flashcardEl.addEventListener('click', flipCard);
    }

    // Spacebar to flip card shortcut
    document.addEventListener('keydown', (e) => {
        const activeView = document.querySelector('.view-panel.active');
        const activeScreen = document.querySelector('.flashcards-screen.active');
        if (activeView && activeView.id === 'flashcards-view' && activeScreen && activeScreen.id === 'flashcards-review-screen') {
            if (e.code === 'Space') {
                e.preventDefault();
                flipCard();
            }
        }
    });

    // Rating buttons
    ratingBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const rating = btn.getAttribute('data-rating');
            handleCardRating(rating);
        });
    });

    // View changer
    document.addEventListener('viewchanged', (e) => {
        if (e.detail.view === 'flashcards' || e.detail.view === 'dashboard') {
            renderDecks();
            switchScreen('list');
        }
    });

    renderDecks();
}

// Switch between sub-screens in flashcard view
function switchScreen(screenName) {
    const screens = document.querySelectorAll('.flashcards-screen');
    screens.forEach(scr => {
        if (scr.id === `flashcards-${screenName}-screen`) {
            scr.classList.add('active');
        } else {
            scr.classList.remove('active');
        }
    });
}

// Render decks catalog and dashboard widget
export function renderDecks() {
    const gridContainer = document.getElementById('decks-grid-container');
    const dashboardDeckContainer = document.getElementById('dashboard-deck-list');
    if (!gridContainer) return;

    // 1. Full grid catalog render
    if (appState.decks.length === 0) {
        gridContainer.innerHTML = '<p class="empty-state">No decks created yet. Click "Create Deck" to begin.</p>';
    } else {
        gridContainer.innerHTML = '';
        appState.decks.forEach(deck => {
            const cardCount = deck.cards ? deck.cards.length : 0;
            const cardEl = document.createElement('div');
            cardEl.className = 'deck-card';
            cardEl.innerHTML = `
                <button class="deck-delete-btn" title="Delete Deck" data-id="${deck.id}">
                    <i data-lucide="trash-2"></i>
                </button>
                <div class="deck-details">
                    <h3 class="deck-title">${escapeHTML(deck.title)}</h3>
                    <p class="deck-desc">${escapeHTML(deck.desc || 'No description provided.')}</p>
                    <div class="deck-card-count">
                        <i data-lucide="copy"></i>
                        <span>${cardCount} card${cardCount !== 1 ? 's' : ''}</span>
                    </div>
                </div>
                <div class="deck-actions">
                    <button class="btn btn-primary btn-sm review-btn" data-id="${deck.id}" ${cardCount === 0 ? 'disabled' : ''}>
                        <i data-lucide="play"></i> Study
                    </button>
                    <button class="btn btn-secondary btn-sm edit-btn" data-id="${deck.id}">
                        <i data-lucide="edit-3"></i> Edit Cards
                    </button>
                </div>
            `;

            // Delete deck
            cardEl.querySelector('.deck-delete-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteDeck(deck.id);
            });

            // Review deck
            const reviewBtn = cardEl.querySelector('.review-btn');
            if (reviewBtn) {
                reviewBtn.addEventListener('click', () => startReviewSession(deck));
            }

            // Edit deck cards
            cardEl.querySelector('.edit-btn').addEventListener('click', () => startEditMode(deck));

            gridContainer.appendChild(cardEl);
        });
    }

    // 2. Compact Dashboard recommended list
    if (dashboardDeckContainer) {
        if (appState.decks.length === 0) {
            dashboardDeckContainer.innerHTML = '<p class="empty-state">No study decks created yet.</p>';
        } else {
            dashboardDeckContainer.innerHTML = '';
            // Recommend up to 2 decks
            appState.decks.slice(0, 2).forEach(deck => {
                const count = deck.cards ? deck.cards.length : 0;
                
                const item = document.createElement('div');
                item.className = 'deck-item-compact';
                item.innerHTML = `
                    <div class="deck-compact-info">
                        <h4>${escapeHTML(deck.title)}</h4>
                        <p>${count} Cards</p>
                    </div>
                    <button class="btn btn-secondary btn-sm compact-review-btn" data-id="${deck.id}" ${count === 0 ? 'disabled' : ''}>
                        Study
                    </button>
                `;

                const btn = item.querySelector('.compact-review-btn');
                if (btn) {
                    btn.addEventListener('click', () => {
                        // Switch active view state to flashcards and run review
                        const navFlash = document.querySelector('[data-view="flashcards"]');
                        if (navFlash) navFlash.click();
                        startReviewSession(deck);
                    });
                }
                
                dashboardDeckContainer.appendChild(item);
            });
        }
    }

    if (window.lucide) window.lucide.createIcons();
}

// Add/Update Decks
function handleDeckSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('deck-title').value.trim();
    const desc = document.getElementById('deck-desc').value.trim();

    if (!title) return;

    const newDeck = {
        id: `deck-${Date.now()}`,
        title,
        desc,
        cards: []
    };

    appState.decks.push(newDeck);
    addXP(10); // Reward for planning study material
    saveState();
    renderDecks();

    document.getElementById('deck-modal').classList.remove('active');
}

// Delete Deck
function deleteDeck(id) {
    if (confirm('Are you sure you want to delete this study deck?')) {
        const idx = appState.decks.findIndex(d => d.id === id);
        if (idx !== -1) {
            appState.decks.splice(idx, 1);
            saveState();
            renderDecks();
        }
    }
}

// ==========================================================================
// REVIEW SESSION ENGINE
// ==========================================================================

function startReviewSession(deck) {
    activeDeck = deck;
    
    // Shuffle cards to simulate learning randomized sets
    reviewQueue = [...deck.cards].sort(() => Math.random() - 0.5);
    currentQueueIndex = 0;
    isCardFlipped = false;

    // Reset card UI
    const cardEl = document.getElementById('flashcard-element');
    if (cardEl) cardEl.classList.remove('flipped');
    
    document.getElementById('review-deck-title').textContent = deck.title;
    
    showActiveCard();
    switchScreen('review');
}

function showActiveCard() {
    const card = reviewQueue[currentQueueIndex];
    if (!card) return;

    // Update text
    document.getElementById('flashcard-front-content').textContent = card.front;
    document.getElementById('flashcard-back-content').textContent = card.back;

    // Update Progress
    const total = reviewQueue.length;
    const progressText = document.getElementById('review-progress-text');
    const progressBar = document.getElementById('review-progress-fill');
    
    if (progressText) progressText.textContent = `${currentQueueIndex + 1} / ${total}`;
    if (progressBar) progressBar.style.width = `${((currentQueueIndex) / total) * 100}%`;

    // Ensure card reset to front
    const cardEl = document.getElementById('flashcard-element');
    if (cardEl) cardEl.classList.remove('flipped');
    isCardFlipped = false;

    // Toggle button panels
    document.getElementById('flip-card-btn').classList.remove('hidden');
    document.getElementById('rating-controls-container').classList.add('hidden');
}

function flipCard() {
    const cardEl = document.getElementById('flashcard-element');
    if (!cardEl) return;

    if (!isCardFlipped) {
        cardEl.classList.add('flipped');
        isCardFlipped = true;
        // Toggle action buttons
        document.getElementById('flip-card-btn').classList.add('hidden');
        document.getElementById('rating-controls-container').classList.remove('hidden');
    } else {
        cardEl.classList.remove('flipped');
        isCardFlipped = false;
        document.getElementById('flip-card-btn').classList.remove('hidden');
        document.getElementById('rating-controls-container').classList.add('hidden');
    }
}

// Spaced Repetition queue progression handler
function handleCardRating(rating) {
    const currentCard = reviewQueue[currentQueueIndex];
    
    appState.cardsReviewed++;
    addXP(10); // Reward 10 XP per flashcard reviewed

    if (rating === 'hard') {
        // Spaced rep simulation: put card back in review pile (4 spots behind or at the end)
        const targetIdx = Math.min(reviewQueue.length, currentQueueIndex + 4);
        reviewQueue.splice(targetIdx, 0, currentCard);
    } 
    // If good or easy, card stays removed from queue as known

    // Advance index
    currentQueueIndex++;

    if (currentQueueIndex >= reviewQueue.length) {
        // Finished deck review session!
        const total = reviewQueue.length;
        const progressBar = document.getElementById('review-progress-fill');
        if (progressBar) progressBar.style.width = '100%';

        setTimeout(() => {
            alert(`🎉 Review session completed! You reviewed ${total} cards and earned some great XP.`);
            addXP(25); // Bonus completion XP
            saveState();
            renderDecks();
            switchScreen('list');
        }, 500);
    } else {
        saveState();
        showActiveCard();
    }
}

// ==========================================================================
// EDIT / CARDS MANAGER ENGINE
// ==========================================================================

function startEditMode(deck) {
    activeDeck = deck;
    document.getElementById('edit-deck-title').textContent = `Edit Deck: ${deck.title}`;
    
    renderCardsManagerList();
    switchScreen('edit');
}

function renderCardsManagerList() {
    const listContainer = document.getElementById('cards-manager-container');
    if (!listContainer) return;

    if (!activeDeck.cards || activeDeck.cards.length === 0) {
        listContainer.innerHTML = '<p class="empty-state">This deck has no cards. Add some cards above!</p>';
        return;
    }

    listContainer.innerHTML = '';
    activeDeck.cards.forEach((card, idx) => {
        const item = document.createElement('div');
        item.className = 'manager-card-item';
        item.innerHTML = `
            <div class="card-item-content">
                <div class="card-item-front">Q: ${escapeHTML(card.front)}</div>
                <div class="card-item-back">A: ${escapeHTML(card.back)}</div>
            </div>
            <div class="card-item-actions">
                <button class="btn btn-secondary btn-sm edit-card" data-idx="${idx}">
                    <i data-lucide="edit-3"></i>
                </button>
                <button class="btn btn-danger btn-sm delete-card" data-idx="${idx}">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;

        // Bind actions
        item.querySelector('.edit-card').addEventListener('click', () => openCardEditor(idx));
        item.querySelector('.delete-card').addEventListener('click', () => deleteCard(idx));

        listContainer.appendChild(item);
    });

    if (window.lucide) window.lucide.createIcons();
}

// Open modal to add or edit card details
function openCardEditor(index = null) {
    const modal = document.getElementById('card-modal');
    const frontText = document.getElementById('card-front');
    const backText = document.getElementById('card-back');
    const deckIdInput = document.getElementById('card-deck-id');
    const editIndexInput = document.getElementById('card-edit-index');

    deckIdInput.value = activeDeck.id;
    
    if (index !== null) {
        // Edit existing
        const card = activeDeck.cards[index];
        frontText.value = card.front;
        backText.value = card.back;
        editIndexInput.value = index;
    } else {
        // Add new card
        frontText.value = '';
        backText.value = '';
        editIndexInput.value = '';
    }

    modal.classList.add('active');
    setTimeout(() => frontText.focus(), 150);
}

function handleCardSubmit(e) {
    e.preventDefault();
    const front = document.getElementById('card-front').value.trim();
    const back = document.getElementById('card-back').value.trim();
    const editIndex = document.getElementById('card-edit-index').value;

    if (!front || !back) return;

    if (editIndex !== '') {
        // Editing existing card
        const idx = parseInt(editIndex);
        activeDeck.cards[idx] = { front, back };
    } else {
        // Adding new card
        if (!activeDeck.cards) activeDeck.cards = [];
        activeDeck.cards.push({ front, back });
        addXP(5); // Small build reward
    }

    saveState();
    renderCardsManagerList();
    renderDecks();

    document.getElementById('card-modal').classList.remove('active');
}

function deleteCard(index) {
    if (confirm('Delete this flashcard?')) {
        activeDeck.cards.splice(index, 1);
        saveState();
        renderCardsManagerList();
        renderDecks();
    }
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
