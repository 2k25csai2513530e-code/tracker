/**
 * Fitness Tracker App Class
 * Handles data management and localStorage interactions
 */
class FitnessTracker {
    constructor() {
        // Initialize from local storage or set defaults
        const storedData = localStorage.getItem('fitTrackData');
        this.data = storedData ? JSON.parse(storedData) : {
            goalSteps: 10000,
            entries: []
        };
    }

    // Save current state to LocalStorage
    save() {
        localStorage.setItem('fitTrackData', JSON.stringify(this.data));
    }

    setGoal(steps) {
        this.data.goalSteps = Number(steps);
        this.save();
    }

    getGoal() {
        return this.data.goalSteps;
    }

    // Helper to get local date string YYYY-MM-DD
    getLocalDateString() {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // Logging Methods
    addWorkout(name, duration, calories) {
        this.data.entries.push({
            id: Date.now().toString(),
            date: this.getLocalDateString(),
            type: 'workout',
            name: name,
            duration: Number(duration),
            calories: Number(calories)
        });
        this.save();
    }

    addSteps(amount) {
        this.data.entries.push({
            id: Date.now().toString(),
            date: this.getLocalDateString(),
            type: 'steps',
            amount: Number(amount)
        });
        this.save();
    }

    addDistance(amount) {
        this.data.entries.push({
            id: Date.now().toString(),
            date: this.getLocalDateString(),
            type: 'distance',
            amount: Number(amount)
        });
        this.save();
    }

    deleteEntry(id) {
        this.data.entries = this.data.entries.filter(entry => entry.id !== id);
        this.save();
    }

    // Retrieve stats for a specific date
    getStatsForDate(dateString) {
        const dayEntries = this.data.entries.filter(e => e.date === dateString);
        let steps = 0;
        let calories = 0;
        let distance = 0;

        dayEntries.forEach(e => {
            if (e.type === 'steps') steps += e.amount;
            if (e.type === 'distance') distance += e.amount;
            if (e.type === 'workout') calories += e.calories;
        });

        return { steps, calories, distance };
    }

    getTodayStats() {
        return this.getStatsForDate(this.getLocalDateString());
    }

    getEntriesForDate(dateString) {
        // Return reversed to show newest first
        return this.data.entries.filter(e => e.date === dateString).reverse();
    }
}

/**
 * UI & App Logic
 */
document.addEventListener('DOMContentLoaded', () => {
    const tracker = new FitnessTracker();
    let chartInstance = null;

    // DOM Elements
    const elements = {
        themeToggle: document.getElementById('themeToggle'),
        goalInput: document.getElementById('goalInput'),
        saveGoalBtn: document.getElementById('saveGoalBtn'),
        stepsProgressBar: document.getElementById('stepsProgressBar'),
        progressText: document.getElementById('progressText'),
        motivationalMessage: document.getElementById('motivationalMessage'),
        
        totalSteps: document.getElementById('totalSteps'),
        quickStepsInput: document.getElementById('quickStepsInput'),
        addStepsBtn: document.getElementById('addStepsBtn'),
        
        totalCalories: document.getElementById('totalCalories'),
        
        totalDistance: document.getElementById('totalDistance'),
        quickDistInput: document.getElementById('quickDistInput'),
        addDistBtn: document.getElementById('addDistBtn'),
        
        workoutForm: document.getElementById('workoutForm'),
        workoutName: document.getElementById('workoutName'),
        workoutDuration: document.getElementById('workoutDuration'),
        workoutCalories: document.getElementById('workoutCalories'),
        
        historyList: document.getElementById('historyList'),
        weeklyChart: document.getElementById('weeklyChart')
    };

    // Initialize App
    function init() {
        initTheme();
        elements.goalInput.value = tracker.getGoal();
        updateDashboard();
        renderHistory();
        renderChart();
        setupEventListeners();
    }

    // Setup Theme (Dark/Light)
    function initTheme() {
        const storedTheme = localStorage.getItem('fitTrackTheme') || 'light';
        document.documentElement.setAttribute('data-theme', storedTheme);
        updateThemeIcon(storedTheme);
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('fitTrackTheme', newTheme);
        updateThemeIcon(newTheme);
        renderChart(); // Re-render chart to adapt colors
    }

    function updateThemeIcon(theme) {
        const icon = elements.themeToggle.querySelector('i');
        if (theme === 'dark') {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
    }

    // Messages array
    const motivationalMessages = [
        "Every step counts!",
        "Keep pushing forward!",
        "You're doing great today!",
        "Sweat now, shine later.",
        "Small progress is still progress.",
        "Almost there, keep it up!",
        "Goal smashed! Phenomenal work!"
    ];

    // Update Dashboard UI
    function updateDashboard() {
        const stats = tracker.getTodayStats();
        const goal = tracker.getGoal();
        
        // Update Stats values
        // Animate numbers for better UX
        animateValue(elements.totalSteps, parseInt(elements.totalSteps.innerText), stats.steps, 500);
        animateValue(elements.totalCalories, parseInt(elements.totalCalories.innerText), stats.calories, 500, ' kcal');
        animateValue(elements.totalDistance, parseFloat(elements.totalDistance.innerText), stats.distance, 500, ' km', true);

        // Update Progress Bar
        const percentage = Math.min((stats.steps / goal) * 100, 100);
        elements.stepsProgressBar.style.width = `${percentage}%`;
        elements.progressText.innerText = `${stats.steps.toLocaleString()} / ${goal.toLocaleString()} Steps`;

        // Update Motivational Message
        if (percentage >= 100) {
            elements.motivationalMessage.innerText = motivationalMessages[6];
            elements.stepsProgressBar.style.background = 'linear-gradient(90deg, #10b981, #10b981)'; // Solid green when complete
        } else if (percentage >= 50) {
            elements.motivationalMessage.innerText = "You're past halfway! Keep going!";
            elements.stepsProgressBar.style.background = 'linear-gradient(90deg, var(--accent-steps), var(--primary))';
        } else {
            const randomMsgIndex = Math.floor(Math.random() * 5);
            elements.motivationalMessage.innerText = motivationalMessages[randomMsgIndex];
            elements.stepsProgressBar.style.background = 'linear-gradient(90deg, var(--accent-steps), var(--primary))';
        }
    }

    // Animate Number Counter
    function animateValue(obj, start, end, duration, suffix = '', isFloat = false) {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            let current = progress * (end - start) + start;
            if (isFloat) {
                obj.innerHTML = current.toFixed(1) + `<span class="unit">${suffix}</span>`;
            } else {
                obj.innerHTML = Math.floor(current).toLocaleString() + (suffix ? `<span class="unit">${suffix}</span>` : '');
            }
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }

    // Render History List
    function renderHistory() {
        const entries = tracker.getEntriesForDate(tracker.getLocalDateString());
        elements.historyList.innerHTML = '';

        if (entries.length === 0) {
            elements.historyList.innerHTML = '<p class="empty-state">No activities logged yet for today.</p>';
            return;
        }

        entries.forEach(entry => {
            const div = document.createElement('div');
            div.className = 'history-item fade-in';
            
            let iconClass, iconBg, detailsHtml;

            if (entry.type === 'workout') {
                iconClass = 'fa-dumbbell';
                iconBg = 'hi-workout';
                detailsHtml = `
                    <div class="history-text">
                        <strong>${entry.name}</strong>
                        <span>${entry.duration} mins • ${entry.calories} kcal burned</span>
                    </div>
                `;
            } else if (entry.type === 'steps') {
                iconClass = 'fa-shoe-prints';
                iconBg = 'hi-steps';
                detailsHtml = `
                    <div class="history-text">
                        <strong>Walked</strong>
                        <span>+${entry.amount.toLocaleString()} steps</span>
                    </div>
                `;
            } else if (entry.type === 'distance') {
                iconClass = 'fa-route';
                iconBg = 'hi-distance';
                detailsHtml = `
                    <div class="history-text">
                        <strong>Distance Added</strong>
                        <span>+${entry.amount} km</span>
                    </div>
                `;
            }

            div.innerHTML = `
                <div class="history-details">
                    <div class="history-icon ${iconBg}">
                        <i class="fa-solid ${iconClass}"></i>
                    </div>
                    ${detailsHtml}
                </div>
                <button class="delete-btn" data-id="${entry.id}" aria-label="Delete entry">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            `;

            elements.historyList.appendChild(div);
        });

        // Add delete listeners
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                tracker.deleteEntry(id);
                refreshUI();
            });
        });
    }

    // Render Chart.js
    function renderChart() {
        const ctx = elements.weeklyChart.getContext('2d');
        const theme = document.documentElement.getAttribute('data-theme');
        const textColor = theme === 'dark' ? '#9ca3af' : '#6b7280';
        const gridColor = theme === 'dark' ? '#374151' : '#e5e7eb';

        // Get past 7 days data
        const dates = [];
        const stepsData = [];
        const caloriesData = [];

        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
            
            // Format label as "Mon", "Tue", etc.
            const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
            dates.push(dayName);

            const stats = tracker.getStatsForDate(dateStr);
            stepsData.push(stats.steps);
            caloriesData.push(stats.calories);
        }

        if (chartInstance) {
            chartInstance.destroy(); // Destroy previous instance to avoid overlay
        }

        chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: dates,
                datasets: [
                    {
                        label: 'Steps',
                        data: stepsData,
                        backgroundColor: '#3b82f6', // Primary color
                        borderRadius: 4,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Calories (kcal)',
                        data: caloriesData,
                        type: 'line',
                        borderColor: '#f59e0b', // Accent calories
                        backgroundColor: '#f59e0b',
                        borderWidth: 2,
                        tension: 0.4,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                plugins: {
                    legend: {
                        labels: { color: textColor }
                    }
                },
                scales: {
                    x: {
                        grid: { color: gridColor, drawBorder: false },
                        ticks: { color: textColor }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        grid: { color: gridColor, drawBorder: false },
                        ticks: { color: textColor },
                        title: { display: true, text: 'Steps', color: textColor }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        grid: { drawOnChartArea: false }, // only draw grid lines for one axis
                        ticks: { color: textColor },
                        title: { display: true, text: 'Calories', color: textColor }
                    }
                }
            }
        });
    }

    // Full UI Refresh
    function refreshUI() {
        updateDashboard();
        renderHistory();
        renderChart();
    }

    // Set up all event listeners
    function setupEventListeners() {
        // Theme toggle
        elements.themeToggle.addEventListener('click', toggleTheme);

        // Goal setter
        elements.saveGoalBtn.addEventListener('click', () => {
            const newGoal = elements.goalInput.value;
            if (newGoal && newGoal > 0) {
                tracker.setGoal(newGoal);
                updateDashboard();
            }
        });

        // Add Steps
        elements.addStepsBtn.addEventListener('click', () => {
            const val = elements.quickStepsInput.value;
            if (val && val > 0) {
                tracker.addSteps(val);
                elements.quickStepsInput.value = '';
                refreshUI();
            }
        });

        // Add Distance
        elements.addDistBtn.addEventListener('click', () => {
            const val = elements.quickDistInput.value;
            if (val && val > 0) {
                tracker.addDistance(val);
                elements.quickDistInput.value = '';
                refreshUI();
            }
        });

        // Add Workout Form Submit
        elements.workoutForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = elements.workoutName.value.trim();
            const duration = elements.workoutDuration.value;
            const calories = elements.workoutCalories.value;

            if (name && duration > 0 && calories > 0) {
                tracker.addWorkout(name, duration, calories);
                elements.workoutForm.reset();
                refreshUI();
            }
        });
    }

    // Run the app
    init();
});
