// 1. Твоята конфигурация (Вземи я от Firebase Console -> Project Settings)
const firebaseConfig = {
    apiKey: "ТВОЯТ_API_KEY",
    authDomain: "ТВОЯТ_PROJECT_ID.firebaseapp.com",
    databaseURL: "https://ТВОЯТ_PROJECT_ID-default-rtdb.firebaseio.com",
    projectId: "ТВОЯТ_PROJECT_ID",
    storageBucket: "ТВОЯТ_PROJECT_ID.appspot.com",
    messagingSenderId: "...",
    appId: "..."
};

// Инициализиране на Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();
const pointsRef = database.ref('pollutionPoints');

document.addEventListener('DOMContentLoaded', function() {

    // Настройка на картата (Центрирана над Русе)
    const map = L.map('map').setView([43.8356, 25.9653], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const colors = {
        "Препълнени контейнери, боклуци около коша": "green",
        "Боклуци по река Дунав": "red",
        "Боклуци натрупани на едно място": "blue"
    };

    let tempMarker = null;
    let tempLatLng = null;

    // 2. СЛУШАТЕЛ: Когато някой добави точка в облака, тя се появява при всички
    pointsRef.on('child_added', (snapshot) => {
        const p = snapshot.val();
        const key = snapshot.key; // Вземаме уникалното ID на записа от Firebase
        
        renderMarker(p, key);
    });

    // Функция за създаване на маркер
    function renderMarker(p, key) {
        let popup = `<b>Тип:</b> ${p.type}<br><b>Описание:</b> ${p.description}`;
        if(p.imageUrl) popup += `<br><img src="${p.imageUrl}" width="150"/>`;
        popup += `<br><button class="deleteBtn" data-id="${key}">Премахни</button>`;

        const marker = L.circleMarker([p.lat, p.lng], {
            color: colors[p.type] || "orange", 
            radius: 8, 
            fillOpacity: 0.8
        }).addTo(map);

        marker.bindPopup(popup);

        // Изтриване
        marker.on('popupopen', function() {
            const btn = document.querySelector(`button[data-id="${key}"]`);
            if(btn) {
                btn.onclick = function() {
                    database.ref('pollutionPoints/' + key).remove();
                    map.removeLayer(marker);
                };
            }
        });
    }

    // Слушател за изтриване (ако някой друг изтрие точка)
    pointsRef.on('child_removed', (snapshot) => {
        // Най-сигурният начин за опресняване при всички
        location.reload(); 
    });

    // Временен маркер при клик на картата
    map.on('click', function(e) {
        if(tempMarker) map.removeLayer(tempMarker);
        tempLatLng = e.latlng;
        tempMarker = L.circleMarker([e.latlng.lat, e.latlng.lng], {
            color: 'orange', 
            radius: 8, 
            fillOpacity: 0.5
        }).addTo(map);
        tempMarker.bindPopup("Избрано място (Чернова)").openPopup();
    });

    // Бутон за добавяне КЪМ ОБЛАКА
    document.getElementById('addPollutionBtn').onclick = function() {
        if(!tempLatLng) { alert("Моля, първо кликнете върху картата!"); return; }

        const type = document.getElementById('pollutionType').value;
        const desc = document.getElementById('description').value || "Няма описание";
        const file = document.getElementById('imageInput').files[0];

        const finalizeAddition = (imageUrl = null) => {
            // ИЗПРАЩАНЕ КЪМ FIREBASE
            pointsRef.push({
                lat: tempLatLng.lat,
                lng: tempLatLng.lng,
                type: type,
                description: desc,
                imageUrl: imageUrl,
                timestamp: Date.now()
            });

            // Нулиране на формата
            map.removeLayer(tempMarker);
            tempMarker = null;
            tempLatLng = null;
            document.getElementById('description').value = "";
            document.getElementById('imageInput').value = "";
        };

        if(file) {
            const reader = new FileReader();
            reader.onload = e => finalizeAddition(e.target.result);
            reader.readAsDataURL(file);
        } else {
            finalizeAddition();
        }
    };

    // Затваряне на инструкциите
    document.getElementById("closeInstructions").onclick = function() {
        document.getElementById("instructions").style.display = "none";
    };
});