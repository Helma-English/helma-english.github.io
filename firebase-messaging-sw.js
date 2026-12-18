self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const appUrl = self.registration.scope;

  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(appUrl)) {
          return client.focus();
        }
      }

      return self.clients.openWindow(appUrl);
    })
  );
});
importScripts(
    'https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js'
  );
  
  importScripts(
    'https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js'
  );
  
  firebase.initializeApp({
    apiKey: 'AIzaSyBxnAk1IeN2u5kUjr1TzvBim2BZmicNnHU',
    appId: '1:864000209450:web:0e024d8ac5ff3c78324953',
    messagingSenderId: '864000209450',
    projectId: 'helma-english',
    authDomain: 'helma-english.firebaseapp.com',
    storageBucket: 'helma-english.firebasestorage.app',
  });
  
  const messaging = firebase.messaging();
  