const firebaseConfig = {
  apiKey: "AIzaSyCXkP9jN-sQfz1c3YYgO3n5agI66A7FPlI",
  authDomain: "event-manager-site.firebaseapp.com",
  projectId: "event-manager-site",
  storageBucket: "event-manager-site.firebasestorage.app",
  messagingSenderId: "73746880686",
  appId: "1:73746880686:web:88070f10f16cb2ef7f753f"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Auth and Firestore references
const auth = firebase.auth();
const db = firebase.firestore();
