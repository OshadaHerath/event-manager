auth.onAuthStateChanged(async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  
  const greetingText = document.getElementById("greeting-text");
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const today = new Date();
  const dayName = days[today.getDay()];
  greetingText.textContent = `Greetings. Have a Happy ${dayName}!`;

  
  const profileIcon = document.getElementById("profile-icon");

  if (user.photoURL) {
    profileIcon.style.backgroundImage = `url(${user.photoURL})`;
    profileIcon.style.backgroundSize = "cover";
    profileIcon.textContent = "";
  } else {
    const letter = user.email.charAt(0).toUpperCase();
    profileIcon.textContent = letter;
    profileIcon.style.backgroundColor = "#888";
    profileIcon.style.color = "#fff";
    profileIcon.style.display = "flex";
    profileIcon.style.alignItems = "center";
    profileIcon.style.justifyContent = "center";
    profileIcon.style.fontWeight = "bold";
  }

  
  const profileContainer = document.getElementById("profile-container");
  const dropdown = document.getElementById("profile-dropdown");
  const logoutBtn = document.getElementById("logout-btn");

  profileContainer.addEventListener("click", () => {
    dropdown.classList.toggle("hidden");
  });

  document.addEventListener("click", (e) => {
    if (!profileContainer.contains(e.target)) {
      dropdown.classList.add("hidden");
    }
  });

  logoutBtn.addEventListener("click", () => {
    auth.signOut().then(() => {
      window.location.href = "index.html";
    }).catch((error) => {
      console.error("Logout failed:", error);
      alert("Something went wrong while logging out.");
    });
  });

  
  function getDayRange(date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  function getCurrentWeekRange() {
    const now = new Date();
    const day = now.getDay();
    const mondayOffset = (day === 0) ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + mondayOffset);
    monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    return { monday, sunday };
  }

  
  async function loadEventsForDate(date) {
    const { start, end } = getDayRange(date);
    try {
      const snapshot = await db.collection("events")
        .where("userId", "==", user.uid)
        .where("startTime", ">=", firebase.firestore.Timestamp.fromDate(start))
        .where("startTime", "<=", firebase.firestore.Timestamp.fromDate(end))
        .orderBy("startTime")
        .get();

      const events = [];
      snapshot.forEach(doc => {
        events.push({ id: doc.id, ...doc.data() });
      });
      return events;
    } catch (error) {
      console.error("Error loading events:", error);
      alert("Failed to load events. Check the console for more info.");
      return [];
    }
  }

  async function loadEventsForWeek() {
    const { monday, sunday } = getCurrentWeekRange();
    try {
      const snapshot = await db.collection("events")
        .where("userId", "==", user.uid)
        .where("startTime", ">=", firebase.firestore.Timestamp.fromDate(monday))
        .where("startTime", "<=", firebase.firestore.Timestamp.fromDate(sunday))
        .orderBy("startTime")
        .get();

      const events = [];
      snapshot.forEach(doc => {
        events.push({ id: doc.id, ...doc.data() });
      });

      return { events, monday, sunday };
    } catch (error) {
      console.error("Error loading week events:", error);
      alert("Failed to load weekly events. Check the console for more info.");
      return { events: [], monday: null, sunday: null };
    }
  }

  function renderDailySummary(events) {
    const summaryResults = document.getElementById("summary-results");
    summaryResults.innerHTML = "";

    if (events.length === 0) {
      summaryResults.innerHTML = "<p>No events found for selected day.</p>";
      return;
    }

    let html = "<div class='summary-list'>";
    events.forEach(event => {
      const start = event.startTime.toDate();
      const end = event.endTime.toDate();

      html += `
        <div class="event-summary-card">
          <h4>${event.title}</h4>
          <p>🕒 ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - 
             ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          ${event.note ? `<p>📝 ${event.note}</p>` : ""}
          ${event.reminder ? `<p>🔔 Reminder: ${event.reminderMinutes} mins before</p>` : ""}
        </div>
      `;
    });
    html += "</div>";
    summaryResults.innerHTML = html;
  }

  function renderWeeklySummary(events, monday) {
    const container = document.getElementById("weekly-cards");
    container.innerHTML = "";

    for (let i = 0; i < 7; i++) {
      const currentDay = new Date(monday);
      currentDay.setDate(monday.getDate() + i);

      const dayEvents = events.filter(event => {
        const start = event.startTime.toDate();
        return (
          start.getFullYear() === currentDay.getFullYear() &&
          start.getMonth() === currentDay.getMonth() &&
          start.getDate() === currentDay.getDate()
        );
      });

      const card = document.createElement("div");
      card.className = "weekly-card";

      const dateLabel = currentDay.toLocaleDateString(undefined, {
        weekday: "long",
        month: "short",
        day: "numeric",
      });

      let cardHTML = `<h4>${dateLabel}</h4>`;

      if (dayEvents.length === 0) {
        cardHTML += `<p>No events for this day.</p>`;
      } else {
        dayEvents.forEach(ev => {
          const startTime = ev.startTime.toDate().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });
          const endTime = ev.endTime.toDate().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });

          cardHTML += `
            <div class="event-item">
              <h5>${ev.title}</h5>
              <p>🕒 ${startTime} - ${endTime}</p>
              ${ev.note ? `<p>📝 ${ev.note}</p>` : ""}
              ${ev.reminder ? `<p>🔔 Reminder: ${ev.reminderMinutes} mins before</p>` : ""}
            </div>
          `;
        });
      }

      card.innerHTML = cardHTML;
      container.appendChild(card);
    }

    container.scrollTo({ left: 0, behavior: "instant" });
  }

  
  document.getElementById("prev-day").addEventListener("click", () => {
    document.getElementById("weekly-cards").scrollBy({ left: -300, behavior: "smooth" });
  });

  document.getElementById("next-day").addEventListener("click", () => {
    document.getElementById("weekly-cards").scrollBy({ left: 300, behavior: "smooth" });
  });

  
  document.getElementById("show-summary-btn").addEventListener("click", async () => {
    const range = document.getElementById("summary-range").value;
    const summaryPanel = document.getElementById("summary-panel");
    const summaryResults = document.getElementById("summary-results");
    const weeklyWrapper = document.getElementById("weekly-wrapper");

    summaryPanel.classList.remove("hidden");
    summaryResults.innerHTML = "<p>Loading events...</p>";
    weeklyWrapper.classList.add("hidden");

    if (range === "today") {
      const events = await loadEventsForDate(new Date());
      renderDailySummary(events);
      weeklyWrapper.classList.add("hidden");

    } else if (range === "tomorrow") {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const events = await loadEventsForDate(tomorrow);
      renderDailySummary(events);
      weeklyWrapper.classList.add("hidden");

    } else if (range === "week") {
      const { events, monday } = await loadEventsForWeek();
      summaryResults.innerHTML = "";
      weeklyWrapper.classList.remove("hidden");
      renderWeeklySummary(events, monday);
    }
  });

  document.getElementById("close-summary").addEventListener("click", () => {
    document.getElementById("summary-panel").classList.add("hidden");
  });
});
