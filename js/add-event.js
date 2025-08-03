auth.onAuthStateChanged((user) => {
  if (!user) {
    
    window.location.href = "index.html";
    return;
  }

  const eventForm = document.getElementById("event-form");
  const reminderCheckbox = document.getElementById("set-reminder");
  const reminderOptions = document.getElementById("reminder-options");

  
  reminderCheckbox.addEventListener("change", () => {
    if (reminderCheckbox.checked) {
      reminderOptions.classList.remove("hidden");
    } else {
      reminderOptions.classList.add("hidden");
    }
  });

  
  eventForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = document.getElementById("event-title").value.trim();
    const note = document.getElementById("event-note").value.trim();
    const date = document.getElementById("event-date").value;
    const startTime = document.getElementById("start-time").value;
    const endTime = document.getElementById("end-time").value;
    const reminder = reminderCheckbox.checked;
    const reminderMinutes = reminder ? parseInt(document.getElementById("reminder-mins").value) : null;

    
    if (!title || !date || !startTime || !endTime) {
      alert("Please fill in all required fields.");
      return;
    }

    try {
      
      const startDateTime = new Date(`${date}T${startTime}`);
      const endDateTime = new Date(`${date}T${endTime}`);

      
      await db.collection("events").add({
        userId: user.uid,
        title: title,
        note: note,
        date: firebase.firestore.Timestamp.fromDate(new Date(date)),
        startTime: firebase.firestore.Timestamp.fromDate(startDateTime),
        endTime: firebase.firestore.Timestamp.fromDate(endDateTime),
        reminder: reminder,
        reminderMinutes: reminderMinutes,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      alert("Event saved successfully!");
      eventForm.reset();
      reminderOptions.classList.add("hidden");

    } catch (error) {
      console.error("Error saving event:", error);
      alert("Failed to save event. Please try again.");
    }
  });
});
