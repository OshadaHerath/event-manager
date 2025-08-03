auth.onAuthStateChanged(async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const userId = user.uid;

  const searchInput = document.getElementById("search-input");
  const todayBtn = document.getElementById("today-btn");
  const tomorrowBtn = document.getElementById("tomorrow-btn");
  const datePicker = document.getElementById("date-picker");
  const eventsList = document.getElementById("events-list");
  const noEvents = document.getElementById("no-events");
  const backBtn = document.getElementById("back-to-dashboard");

  
  const popup = document.getElementById("edit-event-popup");
  const closeBtn = document.getElementById("close-edit-popup");
  const editForm = document.getElementById("edit-event-form");

  
  function openEditPopup(event) {
    document.getElementById("edit-event-id").value = event.id;
    document.getElementById("edit-title").value = event.title;
    document.getElementById("edit-date").value = event.date.toDate().toISOString().split("T")[0];
    document.getElementById("edit-start-time").value = event.startTime.toDate().toTimeString().slice(0, 5);
    document.getElementById("edit-end-time").value = event.endTime.toDate().toTimeString().slice(0, 5);
    document.getElementById("edit-note").value = event.note || "";
    document.getElementById("edit-reminder").checked = event.reminder || false;
    document.getElementById("edit-reminder-minutes").value = event.reminderMinutes || "";

    popup.classList.remove("hidden");
  }

  
  closeBtn.addEventListener("click", () => {
    popup.classList.add("hidden");
  });

  
  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("edit-event-id").value;
    const title = document.getElementById("edit-title").value;
    const date = document.getElementById("edit-date").value;
    const startTime = document.getElementById("edit-start-time").value;
    const endTime = document.getElementById("edit-end-time").value;
    const note = document.getElementById("edit-note").value;
    const reminder = document.getElementById("edit-reminder").checked;
    const reminderMinutes = parseInt(document.getElementById("edit-reminder-minutes").value) || null;

    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);
    const dateObj = new Date(date);

    try {
      await db.collection("events").doc(id).update({
        title,
        note,
        reminder,
        reminderMinutes,
        startTime: firebase.firestore.Timestamp.fromDate(start),
        endTime: firebase.firestore.Timestamp.fromDate(end),
        date: firebase.firestore.Timestamp.fromDate(dateObj),
      });

      popup.classList.add("hidden");
      loadedEvents = await loadEventsForDate(dateObj);
      renderEvents(loadedEvents, searchInput.value);
    } catch (error) {
      console.error("Failed to update event:", error);
      alert("Could not update event.");
    }
  });

  function getDayRange(date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  async function loadEventsForDate(date) {
    const { start, end } = getDayRange(date);
    const now = new Date();

    try {
      const snapshot = await db.collection("events")
        .where("userId", "==", userId)
        .where("startTime", ">=", firebase.firestore.Timestamp.fromDate(start))
        .where("startTime", "<=", firebase.firestore.Timestamp.fromDate(end))
        .orderBy("startTime")
        .get();

      const events = [];
      const batch = db.batch();

      snapshot.forEach(doc => {
        const data = doc.data();
        const startTime = data.startTime.toDate();
        const timeDiff = now - startTime;

        if (timeDiff > 5 * 60 * 1000) {
          batch.delete(doc.ref);
        } else {
          events.push({ id: doc.id, ...data });
        }
      });

      if (!batch._ops || batch._ops.length > 0) {
        await batch.commit();
      }

      return events;
    } catch (error) {
      console.error("Error loading events:", error);
      alert("Failed to load events.");
      return [];
    }
  }

  async function loadAllUserEvents() {
    try {
      const snapshot = await db.collection("events")
        .where("userId", "==", userId)
        .orderBy("startTime")
        .get();

      const events = [];
      snapshot.forEach(doc => {
        events.push({ id: doc.id, ...doc.data() });
      });
      return events;
    } catch (error) {
      console.error("Error loading all user events:", error);
      return [];
    }
  }

  function renderEvents(events, search = "") {
    eventsList.innerHTML = "";
    const filtered = events.filter(event =>
      event.title.toLowerCase().includes(search.toLowerCase())
    );

    if (filtered.length === 0) {
      noEvents.classList.remove("hidden");
      return;
    }

    noEvents.classList.add("hidden");

    filtered.forEach(event => {
      const div = document.createElement("div");
      div.className = "event-card";

      const start = event.startTime.toDate();
      const end = event.endTime.toDate();

      div.innerHTML = `
        <h3>${event.title}</h3>
        <p>📅 ${start.toLocaleDateString()}</p>
        <p>⏰ ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - 
           ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        ${event.note ? `<p>📝 ${event.note}</p>` : ""}
        ${event.reminder ? `<p>🔔 Reminder: ${event.reminderMinutes} mins before</p>` : ""}
        <button class="edit-btn" data-id="${event.id}">✏️ Edit</button>
        <button class="delete-btn" data-id="${event.id}">🗑️ Delete</button>

      `;

      eventsList.appendChild(div);

      document.querySelectorAll(".delete-btn").forEach(button => {
  button.addEventListener("click", async () => {
    const eventId = button.getAttribute("data-id");
    const confirmDelete = confirm("Are you sure you want to delete this event?");
    if (confirmDelete) {
      try {
        await db.collection("events").doc(eventId).delete();
        
        loadedEvents = await loadEventsForDate(new Date(datePicker.value));
        renderEvents(loadedEvents, searchInput.value);
      } catch (error) {
        console.error("Error deleting event:", error);
        alert("Failed to delete event.");
      }
    }
  });
});

    });

    
    document.querySelectorAll(".edit-btn").forEach(button => {
      button.addEventListener("click", () => {
        const eventId = button.getAttribute("data-id");
        const eventData = filtered.find(e => e.id === eventId);
        openEditPopup(eventData);
      });
    });
  }

  let loadedEvents = [];
  const today = new Date();
  datePicker.valueAsDate = today;
  loadedEvents = await loadEventsForDate(today);
  renderEvents(loadedEvents);

  searchInput.addEventListener("input", async () => {
    const search = searchInput.value.trim();
    if (search === "") {
      renderEvents(loadedEvents);
    } else {
      const allUserEvents = await loadAllUserEvents();
      renderEvents(allUserEvents, search);
    }
  });

  todayBtn.addEventListener("click", async () => {
    const date = new Date();
    datePicker.valueAsDate = date;
    loadedEvents = await loadEventsForDate(date);
    renderEvents(loadedEvents, searchInput.value);
  });

  tomorrowBtn.addEventListener("click", async () => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    datePicker.valueAsDate = date;
    loadedEvents = await loadEventsForDate(date);
    renderEvents(loadedEvents, searchInput.value);
  });

  datePicker.addEventListener("change", async () => {
    const date = new Date(datePicker.value);
    loadedEvents = await loadEventsForDate(date);
    renderEvents(loadedEvents, searchInput.value);
  });

  backBtn.addEventListener("click", () => {
    window.location.href = "dashboard.html";
  });
});
