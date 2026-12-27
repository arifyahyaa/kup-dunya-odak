# Küp dünya

İki kişilik odaklanma uygulaması: döndürülen, piksel tarzı 3D bir küp. Yüzleri takvim, ortak çalışma masası, çalıştıkça büyüyen kasaba, analiz, sınav planı ve plak çalar.

- `js/world.js`: 3D sahne (three.js)
- `js/app.js`: sayaç, paneller, etkileşim
- `js/store.js`: ortak veri (Firebase) ve cihazdaki şarkılar
- `js/ayar.js`: Firebase proje bilgisi. `config` boşken veriler yalnızca cihazda durur.
- `firestore.rules`: Firestore güvenlik kuralı. `HESAP_UID` yerine ortak hesabın kimliği yazılıp Firebase konsoluna yapıştırılır.

Derleme adımı yoktur. Denemek için: `python3 -m http.server`
