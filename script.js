
/* =====================================
   HABITFORGE - JAVASCRIPT
===================================== */

const STORAGE_KEY = "habitforge_data";

const defaultData = {
    totalXP: 850,
    habits: [
        {
            id: "read",
            name: "Read Books",
            description: "Read for at least 30 minutes",
            frequency: "daily",
            icon: "fa-book-open",
            completedDates: [getLocalDate()]
        },
        {
            id: "walk",
            name: "Morning Walk",
            description: "Walk for at least 20 minutes",
            frequency: "daily",
            icon: "fa-person-walking",
            completedDates: []
        },
        {
            id: "reflect",
            name: "Daily Reflection",
            description: "Write about your day",
            frequency: "daily",
            icon: "fa-brain",
            completedDates: []
        }
    ]
};

let appData;

try {
    const savedData = localStorage.getItem(STORAGE_KEY);
    appData = savedData ? JSON.parse(savedData) : defaultData;

    if (!Array.isArray(appData.habits) ||
        !Number.isSafeInteger(appData.totalXP) ||
        appData.totalXP < 0) {
        throw new Error("Invalid saved data");
    }

    appData.habits.forEach(habit => {
        if (!Array.isArray(habit.completedDates)) {
            habit.completedDates = [];
        }
    });

} catch (error) {
    appData = JSON.parse(JSON.stringify(defaultData));
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

/* =====================================
   DATE FUNCTIONS
===================================== */

function getLocalDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getMonday(date = new Date()) {
    const result = new Date(date);
    const day = result.getDay();

    result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));

    return getLocalDate(result);
}

function getPeriodKey(habit) {
    const today = getLocalDate();

    if (habit.frequency === "weekly") {
        return getMonday();
    }

    return today;
}

function isCompleted(habit) {
    return habit.completedDates.includes(getPeriodKey(habit));
}

/* =====================================
   DATE DISPLAY
===================================== */

function displayDate() {
    const dateElement = document.getElementById("currentDate");

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString(
            "en-US",
            {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric"
            }
        );
    }
}

/* =====================================
   XP AND LEVEL SYSTEM
===================================== */

function calculateLevel(xp) {
    return Math.floor(Math.sqrt(xp / 100)) + 1;
}

function getNextLevelXP(level) {
    return (level * level) * 100;
}

function updateXP() {
    const xp = appData.totalXP;
    const level = calculateLevel(xp);
    const nextLevelXP = getNextLevelXP(level);
    const previousLevelXP = (level - 1) ** 2 * 100;

    const progress = nextLevelXP === previousLevelXP
        ? 0
        : ((xp - previousLevelXP) /
            (nextLevelXP - previousLevelXP)) * 100;

    const xpCard = document.querySelectorAll(".stat-card")[1];

    if (xpCard) {
        xpCard.querySelector("h2").textContent = `${xp} XP`;

        xpCard.querySelector("span").textContent =
            `${nextLevelXP - xp} XP to next level`;
    }

    const levelCard = document.querySelector(".level-card");

    if (levelCard) {
        levelCard.querySelector("h1").textContent = `Level ${level}`;

        levelCard.querySelector(".level-card > p")?.remove();

        const description = levelCard.querySelector("h1");

        let levelName = levelCard.querySelector(".level-name");

        if (!levelName) {
            levelName = document.createElement("p");
            levelName.className = "level-name";
            description.insertAdjacentElement("afterend", levelName);
        }

        levelName.textContent = getLevelName(level);

        levelCard.querySelector(".level-progress-fill")
            .style.width = `${progress}%`;

        levelCard.querySelector(".level-card > span")?.remove();

        let xpText = levelCard.querySelector(".level-xp-text");

        if (!xpText) {
            xpText = document.createElement("span");
            xpText.className = "level-xp-text";
            levelCard.querySelector(".level-progress")
                .insertAdjacentElement("afterend", xpText);
        }

        xpText.textContent = `${xp} / ${nextLevelXP} XP`;
    }
}

function getLevelName(level) {
    if (level >= 10) return "Habit Master";
    if (level >= 7) return "Habit Champion";
    if (level >= 5) return "Consistency Expert";
    if (level >= 3) return "Habit Builder";

    return "Beginner";
}

/* =====================================
   STREAK SYSTEM
===================================== */

function calculateStreak() {
    const dailyDates = new Set();

    appData.habits
        .filter(habit => habit.frequency === "daily")
        .forEach(habit => {
            habit.completedDates.forEach(date => {
                dailyDates.add(date);
            });
        });

    const current = new Date();
    let streak = 0;

    if (!dailyDates.has(getLocalDate(current))) {
        current.setDate(current.getDate() - 1);
    }

    while (dailyDates.has(getLocalDate(current))) {
        streak++;
        current.setDate(current.getDate() - 1);
    }

    return streak;
}

/* =====================================
   DASHBOARD STATISTICS
===================================== */

function updateStatistics() {
    const dailyHabits = appData.habits.filter(
        habit => habit.frequency === "daily"
    );

    const completedToday = dailyHabits.filter(
        habit => isCompleted(habit)
    ).length;

    const streak = calculateStreak();

    const stats = document.querySelectorAll(".stat-card");

    if (stats.length >= 3) {
        stats[0].querySelector("h2").textContent =
            `${streak} Days`;

        stats[2].querySelector("h2").textContent =
            `${completedToday} / ${dailyHabits.length}`;

        stats[2].querySelector("span").textContent =
            completedToday === dailyHabits.length
                ? "All daily habits completed!"
                : "Keep going!";
    }

    updateSuccessRate();
}

function updateSuccessRate() {
    const dates = [];

    appData.habits.forEach(habit => {
        habit.completedDates.forEach(date => {
            dates.push(`${habit.id}:${date}`);
        });
    });

    const last30Days = [];

    for (let i = 0; i < 30; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        last30Days.push(getLocalDate(date));
    }

    let completed = 0;
    let eligible = 0;

    appData.habits.forEach(habit => {
        last30Days.forEach(date => {
            eligible++;

            if (habit.completedDates.includes(date)) {
                completed++;
            }
        });
    });

    const rate = eligible
        ? Math.round((completed / eligible) * 100)
        : 0;

    const card = document.querySelectorAll(".stat-card")[3];

    if (card) {
        card.querySelector("h2").textContent = `${rate}%`;
    }
}

/* =====================================
   RENDER HABITS
===================================== */

function renderHabits() {
    const habitList = document.getElementById("habitList");

    if (!habitList) return;

    habitList.innerHTML = "";

    appData.habits.forEach(habit => {
        const completed = isCompleted(habit);

        const card = document.createElement("div");
        card.className = "habit-card";
        card.dataset.habit = habit.id;

        const iconClass = getHabitIconClass(habit.icon);

        const icon = document.createElement("div");
        icon.className = `habit-icon ${iconClass}`;

        const iconElement = document.createElement("i");
        iconElement.className = `fa-solid ${habit.icon}`;
        icon.appendChild(iconElement);

        const details = document.createElement("div");
        details.className = "habit-details";

        const name = document.createElement("h3");
        name.textContent = habit.name;

        const description = document.createElement("p");
        description.textContent = habit.description || "Daily habit";

        const frequency = document.createElement("span");
        frequency.className = "habit-frequency";
        frequency.textContent =
            habit.frequency.charAt(0).toUpperCase() +
            habit.frequency.slice(1);

        details.append(name, description, frequency);

        const reward = document.createElement("div");
        reward.className = "habit-reward";
        reward.innerHTML =
            '<i class="fa-solid fa-bolt"></i> +20 XP';

        const button = document.createElement("button");
        button.className = completed
            ? "complete-btn completed"
            : "complete-btn";

        button.innerHTML = completed
            ? '<i class="fa-solid fa-check"></i> Completed'
            : '<i class="fa-regular fa-circle"></i> Complete';

        button.disabled = completed;

        button.addEventListener("click", () => {
            completeHabit(habit.id);
        });

        card.append(icon, details, reward, button);

        habitList.appendChild(card);
    });
}

function getHabitIconClass(icon) {
    if (icon.includes("book")) return "reading";
    if (icon.includes("person")) return "walking";
    if (icon.includes("brain")) return "reflection";

    return "purple";
}

/* =====================================
   COMPLETE HABIT
===================================== */

function completeHabit(habitId) {
    const habit = appData.habits.find(
        item => item.id === habitId
    );

    if (!habit) return;

    const periodKey = getPeriodKey(habit);

    if (habit.completedDates.includes(periodKey)) {
        alert("This habit is already completed for this period!");
        return;
    }

    habit.completedDates.push(periodKey);

    appData.totalXP += 20;

    saveData();

    renderAll();

    alert("Great job! You earned 20 XP!");
}

/* =====================================
   ADD HABIT MODAL
===================================== */

const habitModal = document.getElementById("habitModal");
const addHabitBtn = document.getElementById("addHabitBtn");
const closeModal = document.getElementById("closeModal");
const habitForm = document.getElementById("habitForm");

addHabitBtn.addEventListener("click", () => {
    habitModal.classList.add("show");
});

closeModal.addEventListener("click", () => {
    habitModal.classList.remove("show");
});

habitModal.addEventListener("click", event => {
    if (event.target === habitModal) {
        habitModal.classList.remove("show");
    }
});

/* =====================================
   CREATE NEW HABIT
===================================== */

habitForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("habitName")
        .value.trim();

    const description = document.getElementById("habitDescription")
        .value.trim();

    const frequency = document.getElementById("habitFrequency")
        .value;

    if (!name) {
        alert("Please enter a habit name.");
        return;
    }

    const newHabit = {
        id: "habit_" + Date.now(),
        name: name,
        description: description,
        frequency: frequency,
        icon: "fa-star",
        completedDates: []
    };

    appData.habits.push(newHabit);

    saveData();

    habitForm.reset();
    habitModal.classList.remove("show");

    renderAll();

    alert("New habit created successfully!");
});

/* =====================================
   WEEKLY PROGRESS CHART
===================================== */

function updateWeeklyChart() {
    const chart = document.querySelector(".chart-bars");

    if (!chart) return;

    chart.innerHTML = "";

    const today = new Date();

    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);

        const dateKey = getLocalDate(date);

        const completed = appData.habits.filter(habit =>
            habit.frequency === "daily" &&
            habit.completedDates.includes(dateKey)
        ).length;

        const total = appData.habits.filter(
            habit => habit.frequency === "daily"
        ).length;

        const percentage = total
            ? (completed / total) * 100
            : 0;

        const column = document.createElement("div");
        column.className = "chart-column";

        const bar = document.createElement("div");
        bar.className = "chart-bar";
        bar.style.height = `${Math.max(percentage, 3)}%`;

        const label = document.createElement("span");
        label.textContent = days[date.getDay()];

        column.append(bar, label);
        chart.appendChild(column);
    }
}

/* =====================================
   ACHIEVEMENTS
===================================== */

function updateAchievements() {
    const streak = calculateStreak();

    const achievements = document.querySelectorAll(
        ".achievement-card"
    );

    if (achievements.length >= 3) {
        achievements[0].querySelector("p").textContent =
            streak >= 7
                ? "Completed habits for 7 days."
                : `${streak} consecutive days completed.`;

        achievements[1].querySelector("p").textContent =
            appData.habits.some(
                habit => habit.completedDates.length > 0
            )
                ? "You have completed your first habit!"
                : "Complete a habit to unlock.";

        achievements[2].querySelector("p").textContent =
            appData.totalXP >= 500
                ? "Earned 500 XP points."
                : `${appData.totalXP} / 500 XP earned.`;
    }
}

/* =====================================
   REFRESH ALL DASHBOARD DATA
===================================== */

function renderAll() {
    renderHabits();
    updateXP();
    updateStatistics();
    updateWeeklyChart();
    updateAchievements();
}


displayDate();
saveData();
renderAll();
