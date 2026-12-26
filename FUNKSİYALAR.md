# MALUS — istifadə qaydası və imkanlar

Əvvəlki iş sahəsi və dörd dil saxlanılıb. Yuxarıdakı kolba işarəsi **Alətlər** menyusunu açır. Bütün seçimləri görmək üçün **Sərbəst düşmə** təcrübəsini açın. Telefon görünüşündə təcrübələr **Obyektlər**, parametrlər **Xassələr** panelindədir.

## Təcrübələr

| Təcrübə | Nəyi sınamaq olar | Modelin sərhədi |
|---|---|---|
| Sərbəst düşmə | 10 m hündürlükdən stəkanı buraxın. Konsolda ilk təmas anını və sürəti yoxlayın. | Stəkan üçün silindrik təmas forması istifadə olunur. |
| Atış | Sürəti və bucağı dəyişin. Mühitdə hava sıxlığını sıfırdan yuxarı seçib X üzrə küləyi dəyişin. | RK4 proqnozu nöqtəvi cisim üçündür və digər cisimlərlə toqquşmanı nəzərə almır. |
| Toqquşma | Hər iki cismin bərpa əmsalını dəyişin. Təhlildə əvvəldə və indi ümumi impulsu və kinetik enerjini müqayisə edin. | Təmas impulsu bir addımda impuls dəyişməsinin təxminidir. Fırlanma enerjisi daxil deyil. |
| Maili səth | Bucağı, statik və hərəkət sürtünməsini dəyişin. | 5 m yolun sonunda cisim saxlanılır. |
| Rəqqas | Bucağı, sapın uzunluğunu və sönməni dəyişin. | Hərəkət qeyri-xətti hesablanır. Göstərilən period kiçik bucaq üçündür. |
| Yay | Sərtlik, başlanğıc yerdəyişməsi və kütləni dəyişin. | Tarazlıq nöqtəsi ətrafında xətti yay modeli işləyir. |
| İstilik | Temperaturu, mühiti və gücü dəyişin. Ərimə üçün buz, 270 K, 0.1 kq və 1000 W sınayın. | Buz və su üçün ərimə və donma var. Qaynama və daxili temperatur paylanması hesablanmır. |
| Üzmə | Mayenin və cismin sıxlığını dəyişin. | Şaquli hərəkətli qutu, 1 m maye səviyyəsi, sadələşdirilmiş müqavimət. Dalğalar modelləşdirilmir. |
| Sınma | Materialı, düşmə hündürlüyünü, dayanma yolunu və təmas sahəsini dəyişin. | σ ≈ E/(Aδ) tədris təxminidir. Sınanda stəkan ayrı-ayrı sərt parçalara bölünür. Qrafik kütlə mərkəzinin sürətini və parçaların cəmi irəliləmə enerjisini göstərir. Çatların forması və enerji payı təxminidir. Böyütməni söndürəndə parçaları həqiqi ölçüdə görəcəksiniz. Mühəndislik qərarları üçün yararlı deyil. |

Son altı rejim bir cisim üçün qurulub. Çoxlu obyektlər, 3D idxalı, skan və RealityScript üçün ilk üç rejimdən birini seçin. Rəqqas və yay obyektini ümumi səhnəyə əlavə etmək öz-özünə mexaniki bağ yaratmır.

## Alətlər

- **Obyekti skan et** bölməsində eyni əşyanın 1–8 görünüşünü kameradan və ya fayldan əlavə edin. Sadə fon və sabit kamera hündürlüyü seçin. Əşyanı şaquli ox ətrafında döndərin. İlk şəkil öndən, ikinci yandan çəkilir. Növbəti bucaqlar ekranda göstərilir. Maska fırçaları ilə fonu silin, konturu düzəldin, eni metrlə daxil edin. STL faylı millimetrlə saxlanılır. Nəticə siluetlərdən hesablanan təxmini həcmdir. Görünməyən boşluqlar, kütlə və möhkəmlik fotodan ölçülmür. Toqquşma üçün qabarıq örtükdən istifadə edilir.
- **3D model idxalı** OBJ, STL, GLB və daxili məlumatlı GLTF üçündür. Hər fayl üçün 12 MB və 30 000 üçbucaq həddi var. Xarici teksturalar və animasiya köçürülmür. Toqquşma sərhəd qutusu ilə hesablanır.
- **Fərdi material** Xassələr panelindədir. Rəng, sıxlıq, istilik tutumu, genişlənmə və hədd qiymətlərini dəyişib adla saxlayın. Standart qiymətlər tədris üçün götürülüb. Material variantlarının laboratoriya sertifikatı yoxdur.
- **Newton** üçün Alətlər → Newton → Pulsuz söhbət seçin. OpenRouter açarını Newton pəncərəsində daxil edin. Pəncərə bağlananda açar silinir. Sual və əvvəlki səkkiz sual-cavab OpenRouter-ə və seçilən model xidmətinə ötürülür. Təcrübə göstəricilərini ayrıca aktivləşdirə bilərsiniz. Yalnız pulsuz modellər işləyir. Limit bitdikdə oflayn fizikaya keçilir. Bu rejimdə hazır izahlar və hesablamalar açarsız işləyir.
- **RealityScript** nümunələr, ifadə yoxlaması, rəngli önbaxış və funksiya menyusu təklif edir. Cazibə, sıxlıq, material, kütlə, mövqe və qüvvə komponentləri dəstəklənir. Skript 24 sətir və 1600 işarə ilə məhduddur. Proqram JavaScript icra etmir. Qanunu silmək verilmiş başlanğıc qiymətlərini dəyişmir.
- **Paralel reallıqlar** eyni başlanğıc şərtlərini 2–4 səhnədə fərqli cazibələrlə göstərir. Kameranı sürüşdürün və miqyası dəyişin. **Zaman xətləri** bölməsində istədiyiniz kadrdan qol yaradın, parametrləri dəyişin və yenidən həmin bölmədə müqayisəni açın. Qollar brauzerin IndexedDB yaddaşında qalır. Dəyişikliklər üçün Saxla düyməsini basın. Cari təcrübə ilə yanaşı üç qol seçə bilərsiniz. Sınma sınağında parçalanmadan əvvəlki kadrı seçin. Toqquşma həlledicisinin daxili keşləri köçürülmür.
- **Təhlil** qrafikdə miqyas, zaman intervalı, qüvvə, təcil, enerji və impulsu göstərir. Ədədi xəta bölməsində Euler, Heun və RK4 müstəqil y′ = −y nümunəsi üzrə müqayisə edilir. Bu qrafik cari Rapier səhnəsinin xəta ölçüsü deyil.
- **PDF və PNG** üçün simulyasiyanı başladın, sonra istədiyiniz kadrda saxlayın. Hesabat həmin ana qədər nümunələri və səhnənin şəklini götürür. CSV qrafik panelindədir. İstilik rejimindən kənardakı 293 K şərti başlanğıc qiymətidir.
- **AR** rejimində kamerada obyektin yerini toxunmaqla seçin. Nişan rejimində parlaq çəhrayı düzbucaqlı kağızı göstərin. Uyğun cihazda WebXR düyməsini seçin, kameranı səthə yönəldin və halqa görünəndə toxunun. Təcrübə kiçildilmiş miqyasda başlayacaq. Nişan itəndə animasiya dayanır, nişan tapılanda davam edir. WebXR idarəetmə paneli olan cihazda fasilə, yenidən başlatma, yeri dəyişmə və bağlama düymələri görünür. Panel yoxdursa sistemin geri düyməsi ilə çıxın. Məkan lövbərləri cihaz dəstəyindən asılıdır.
- **PWA** yığılmış versiyada işləyir. İlk açılışı internetlə edin. Brauzerdə quraşdırma və ya ana ekrana əlavə etmə seçimini istifadə edin. Kamera üçün icazə və HTTPS və ya localhost tələb olunur. Müxtəlif portlar brauzerdə fərqli yerli yaddaşlardan istifadə edir. Layihəni köçürmək üçün JSON ixracı və idxalından istifadə edin.

Hesab və bulud yaddaşı əlavə edilməyib. Şəkillər və modellər brauzerdə emal olunur. Yerli yaddaş limiti böyük layihələrə kifayət etməyə bilər.





