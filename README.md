# StudyMentor — Premium Study Planner & Focus Hub

StudyMentor is a premium, feature-rich study planner and focus hub built with a modern dark-neon glassmorphic UI. It helps students, engineers, and professionals track their tasks, focus on work using Pomodoro timers, review concepts with flashcards, and test their knowledge with a custom quiz engine — all tied together with a gamified XP (Experience Points) reward system.

---

## 🚀 Live Demo & Visuals

The application runs fully in the browser and maintains persistent storage locally on your system using `localStorage`.

*   **Design Language**: Dark mode glassmorphism with high-contrast accent glows, hover transitions, and micro-animations.
*   **Font Stacks**: `Outfit` for display typography and headings, `JetBrains Mono` for timers, values, and precise labels.
*   **Iconography**: Powered dynamically by `Lucide Icons`.

---

## 🎨 System Workflows & Flow Diagrams

### 1. Application Navigation & State Sync Flow
StudyMentor is structured as a Single Page Application (SPA). Views are toggled dynamically through sidebar links or deep links within the dashboard, triggering UI re-renders and auto-saving current state.

```mermaid
flowchart TD
    A[User Loads Page] --> B[loadState: Fetch studymentor_state]
    B -->|Found State| C[Migrate and Load State into App memory]
    B -->|No State| D[Load DEFAULT_STATE & Add Sample Onboarding Data]
    C --> E[initDateBadge, initMotivationalQuotes, updateDashboardStats]
    D --> E
    E --> F[Display Active View: Dashboard]
    
    F --> G{User Actions}
    G -->|Click Sidebar Nav| H[switchView: Switch Active Section]
    G -->|Add Task / Deck / Quiz| I[State Modified]
    G -->|Complete Focus / Review / Quiz| I
    
    I --> J[saveState: Serialize state to localStorage]
    J --> K[updateDashboardStats: Re-render state indicators & stats panels]
    K --> G
```

### 2. Pomodoro Focus & Reward Loop
This diagram represents the execution and calculation path for study sessions, including ambient audio integration and XP allocation.

```mermaid
flowchart TD
    A[Switch to Pomodoro View] --> B[Load custom Pomodoro Settings]
    B --> C{User Clicks Start Focus}
    C -->|Yes| D[Activate Countdown Timer Loop]
    D --> E{Timer Reaches 0:00}
    E -->|No| F[Decrement time by 1s & update visual timer circle]
    F --> D
    
    E -->|Yes| G[Play Audio Buzzer Alert]
    G --> H[Calculate Reward: 10 XP + 5 XP per 5 min focus]
    H --> I[Add Study Log: duration, time, type]
    I --> J[addXP: Trigger pulse animation on XP indicator]
    J --> K[saveState & updateDashboardStats]
    K --> L[Start Break Timer Loop]
```

### 3. Quiz Studio & Flashcards Lifecycle
This flowchart explains how content creation and interactive reviews interact with user profiles.

```mermaid
flowchart TD
    subgraph Flashcard Deck Lifecycle
        F1[User Creates New Deck] --> F2[Add Flashcard: Front & Back prompts]
        F2 --> F3[Launch Deck Review Session]
        F3 --> F4[Card Displayed: Click to Flip Animation]
        F4 --> F5[Click Next / Prev Card]
        F5 --> F6[Finish Session: Award 5 XP per card reviewed]
    end

    subgraph Quiz Studio Lifecycle
        Q1[User Builds New Quiz] --> Q2[Add Question: Choose Multiple-Choice or True/False]
        Q2 --> Q3[Enter Options & Set Correct Answer Index]
        Q3 --> Q4[Launch Quiz Session]
        Q4 --> Q5[Answer Questions sequentially with instant indicator feedback]
        Q5 --> Q6[Finish Quiz: Compute final score and accuracy %]
        Q6 --> Q7[Award XP: 50 XP completion + 10 XP per correct answer]
    end
    
    F6 --> S[Update Global State & Save]
    Q7 --> S
```

---

## ✨ Features Breakdown

### 📊 Gamified Dashboard
*   **Motivational Quotes**: Dynamic selection of inspirational quotes updated on every session.
*   **Real-time Performance Metrics**:
    *   *Total Focus Time*: Accumulated study minutes format (automatically scales to hours `h` for values $\ge 60$ mins).
    *   *Tasks Finished*: Counter of checked checklist items.
    *   *Cards Reviewed*: Tracking total active flips during card sessions.
    *   *Quiz Success*: Dynamic percentage average calculated across all attempted test suites.
*   **Quick Focus Widget**: Quick-start a standard Pomodoro session immediately from the dashboard.
*   **Actionable Previews**: Compact views showing your immediate upcoming schedule and recommended flashcard decks.

### 📅 Tasks & Weekly Planner
*   **Interactive Task Board**: Create tasks specifying priority (High, Medium, Low), target Pomodoro counts, categories, and due dates.
*   **Weekly Grid**: Tasks are auto-mapped onto a calendar grid showing daily schedule blocks from Monday to Sunday.
*   **Categorization & Filters**: Dynamic tags (e.g., Chemistry, Coding, Math) allow instant grid-filtering.

### ⏱️ Pomodoro Focus Timer
*   **Interactive Progress Ring**: Visually animated circle tracking remaining session seconds.
*   **Ambient Music Integration**: Toggle a background white noise oscillator or ambient background sound configuration.
*   **Custom Intervals**: Edit focus length (default 25m), short breaks (default 5m), and long breaks (default 15m) directly in the UI.

### 🗂️ Flashcards Studio
*   **Deck Builder**: Group flashcards into semantic modules (e.g., "Physics Core Principles", "Spanish Verbs").
*   **Double-Sided Study Mode**: Clean 3D card flipping transition animations.
*   **XP Scaling**: Tracks the active cards processed, providing XP rewards only after a full review.

### 📝 Quiz Studio
*   **Interactive Test Maker**: Support for adding custom questions (Multiple Choice & True/False).
*   **Quiz Player**: Interactive validation highlighting correct choices in green and incorrect ones in red instantly.
*   **Accuracy Log**: Computes percentages and feeds into the dashboard metrics.

---

## 🛠️ Tech Stack & Setup

### Technologies Used
*   **Markup**: HTML5 (Semantic modules)
*   **Styles**: Vanilla CSS3 (Custom properties, grid layouts, backdrop-filters, custom keyframe transitions)
*   **Logic**: ES6+ Javascript (Module files, localStorage serialization, state migration)
*   **Icons**: [Lucide Icons](https://lucide.dev/) (CDN version)
*   **Fonts**: [Google Fonts (Outfit & JetBrains Mono)](https://fonts.google.com/)

### Running Locally
To get a local development copy running on your system, follow these steps:

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/codewithhema08/studymentor.git
    cd studymentor
    ```

2.  **Launch Web Server**:
    Since the application uses ES6 Javascript imports/exports, files must be served from a web server rather than opened directly as static files.
    
    *   *Option A: Python Web Server (Recommended)*:
        ```bash
        python -m http.server 8080
        ```
        Then, navigate to `http://localhost:8080` in your browser.
        
    *   *Option B: Node.js (http-server / Vite / Live Server)*:
        ```bash
        npx http-server -p 8080
        ```
        Then, navigate to `http://localhost:8080` in your browser.

---

## 📂 Project Structure

```
studymentor/
├── index.html          # Main application page (nav, views, modals skeleton)
├── style.css           # Styling system & dark-neon custom color palette
├── app.js              # Application core state controller & setup routes
├── js/
│   ├── planner.js      # Task creation list & weekly calendar controller
│   ├── pomodoro.js     # Pomodoro clock timer mechanics & controls
│   ├── flashcards.js   # Deck builder & card flipper interactions
│   └── quizzes.js      # Quiz builder & interactive score controller
└── README.md           # Project documentation and workflows (this file)
```

---

## 🛡️ License
Distributed under the MIT License. See `LICENSE` for more information.
