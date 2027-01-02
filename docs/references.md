# Бележки за емблемите

Използвани са само числа и факти от тези страници, прочетени като откъси от търсене, а не цели. Текстовете в програмата са собствени. Не са копирани снимки, модели или текстури.

- **Джумая джамия**: девет купола, минаре с мрежа от червени тухли. [Wikipedia](https://en.wikipedia.org/wiki/Dzhumaya_Mosque), [Ancient History Sites](https://www.ancient-history-sites.com/sites/dzhumaya-mosque/)
- **Античен театър**: диаметър 82 m, орхестра 26.64 m, два пояса по 14 реда. [Wikipedia](https://en.wikipedia.org/wiki/Roman_theatre_of_Philippopolis)
- **Римски стадион**: дължина около 240 m, 14 реда. [Wikipedia](https://en.wikipedia.org/wiki/Plovdiv_Roman_Stadium), [Structurae](https://structurae.net/en/structures/stadium-of-philippopolis)
- **Етнографски музей**: къща на Аргир Куюмджиоглу, 1847 г. [In Your Pocket](https://www.inyourpocket.com/plovdiv/Regional-Ethnographic-Museum_98303v)
- **Успение Богородично**: [Wikipedia](https://en.wikipedia.org/wiki/Church_of_the_Holy_Mother_of_God,_Plovdiv), [Structurae](https://structurae.net/structures/virgin-mary-church-1844-plovdiv)
- **Св. Лудвиг**: [Wikipedia](https://en.wikipedia.org/wiki/Cathedral_of_St_Louis,_Plovdiv)

Координати и очертания: OpenStreetMap. Останалите твърдения в кратките текстове са по обща справка и не са проверени поотделно.

## Главната: пилотна отсечка (15 сгради)

Фасадите в `src/glavnata.ts` са моделирани на око по снимките по-долу. Снимките са само разгледани: в проекта няма техни копия и текстури от тях. Истинските имена на магазини и рекламите нарочно са пропуснати; надписите са общи и измислени. Google Earth и Street View не са ползвани, защото условията им не позволяват по тях да се прави друг модел.

- Mapillary, поредица на `artenovis9020` от 12.10.2026, CC BY-SA 4.0: [начало](https://www.mapillary.com/app/?pKey=3190826867781658&focus=photo), [край](https://www.mapillary.com/app/?pKey=2339213746893326&focus=photo)
- Wikimedia Commons, Realsteel007, CC BY-SA 4.0: [Glavnata6](https://commons.wikimedia.org/wiki/File:Glavnata6.jpg), [Plovdiv1133](https://commons.wikimedia.org/wiki/File:Plovdiv1133.jpg)
- Wikimedia Commons, TodorBelomorski, CC BY-SA 4.0: [Plovdiv main street](https://commons.wikimedia.org/wiki/File:Plovdiv_main_street,_Пловдив_главна_улица.jpg)

| Сгради | Колко е сигурен видът |
|---|---|
| Л1, Д2, Д3, Д4, Д5 | Добър: етажи, цветове и основни елементи се виждат ясно |
| Л2, Л3, Л4, Д6, Д7 | Среден: видът се вижда под ъгъл, броят прозорци и размерите са на око |
| Л5, Л7, Д1, Д8 | Приблизителен: съответствието между снимка и сграда е по реда им в улицата |
| Л6 | Горните етажи са предположение, на снимките са под мрежа за ремонт |

Височините, местата на саксиите и пейките и шарката на настилката също са преценени по снимки, не са измерени. Страничните и задните стени остават генерирани.

## Материали и модели

От [Poly Haven](https://polyhaven.com), лиценз CC0 (свободни за всякаква употреба): `painted_plaster_wall`, `granite_tile`, `brick_pavement_02`, `clay_roof_tiles_02`, `roof_slates_02`, `bark_platanus`, `sparse_grass`, `outdoor_table_chair_set_01`, `metal_trash_can`, `potted_plant_01`. Свалени, но неизползвани: `shrub_sorrel_01` (твърде дребен) и `hansaplatz` (слънцето в него е неподвижно). Повърхностите са истински сканирани материали, но не от самите сгради.

От Poly Haven, CC0, за настилките и каменния зид: `asphalt_04`, `asphalt_02`, `patterned_cobblestone`, `cobblestone_floor_001`, `hexagonal_concrete_paving`, `old_stone_wall` (свалени са 15 повърхности, около 28 MB, в `data/raw/pbr2`).

От [ambientCG](https://ambientcg.com), CC0, за листата: LeafSet 002, 010, 013, 014, 019, 022, 023, 024 (около 40 MB в `data/raw/leaves`). В проекта влизат около 1.4 MB от двата източника. Изходниците не влизат в git и няма скрипт, който да ги сваля.

## Данни, свалени за преработката (декември 2026)

Общо около 1 GB в `data/raw`; не влизат в git.

| Източник | За какво | Лиценз | Размер |
|---|---|---|---|
| Министерство на земеделието и храните, ИНСПАЙЪР: `Dem_2024`, `Dem_2021`, въздушни снимки 2024 | терен, голи скали, ширини, настилки, дървета | „No conditions apply to access and use“ | 496 MB |
| [АГКК, отворени данни](https://kais.cadastre.bg/bg/OpenData): сгради и имоти, без собственост | очертания, етажи, улични имоти, дворове | отворени данни | 46 MB |
| NASA ICESat-2 ATL08 чрез OpenAltimetry | контролни точки, само за проверка | отворени данни на NASA | под 5 MB |
| GEDI (копие в Zenodo) | пробна проверка на релефа, не участва в модела | CC BY 4.0 | 316 MB |
| OpenStreetMap, Overture | улици, стълби, дървета, допълнителни сгради | ODbL | около 60 MB |
| Mapillary: Kristiqn, ivanatora, neau, artenovis9020, ivanov, batvanyu, ivanbranco | 45 снимки за сравнение, само за гледане | CC BY-SA 4.0 | 36 MB |

Проверени и неизползвани: FABDEM (само нетърговски лиценз), SlideRule (иска профил), Google Earth и Street View (условията не позволяват).

## Добавено на 26.12.2026

**Главната, площадите и Капана** (`data/facades-center.json`, полето `p` сочи снимката за всяка сграда). Снимките са само разгледани, нищо не е копирано.

- Mapillary, CC BY-SA 4.0: artenovis9020 (12.10.2026, поредица от 1115416864208992; 6.08.2026, от 3219359158451894), neau (19.02.2023, от 133072386342767 и 730159998898245)
- Wikimedia Commons: Realsteel007 (CC BY-SA 4.0), VladislavNedelev, Ivelin Vraykov, Ivanowitsch, Colin W (CC BY-SA 3.0), BrankaVV (CC BY-SA 4.0), Esther Westerveld (CC BY 2.0), Hans Birger Nilsen (CC BY-SA 2.0), Mick D Kirkov (CC0), Elean (обществено достояние)

| Източник | За какво | Лиценз | Размер |
|---|---|---|---|
| Poly Haven: `rock_boulder_dry`, `mud_forest`, `brown_mud_dry` | скала, горска постеля, пръст | CC0 | 38 MB пробни, ползват се 3 текстури |
| Copernicus DEM GLO-90 (ESA/Airbus, през AWS) | само силуетът на планините | отворени данни | 17 MB |
| OpenStreetMap, `scripts/osm-street.mjs` | автобусни линии, спирки, забрани за завой, детска железница, площадки | ODbL | около 3 MB |

**Централна поща, Форумът, Одеонът, площад „Централен“ и хотел „Тримонциум“** (`src/central.ts`, `data/central.json`). 23 снимки от Wikimedia Commons, около 10 MB, само разгледани: нищо от тях не е в играта. Контурите са от OpenStreetMap и въздушната снимка от 2024.

- Обществено достояние и CC0: „Central Post Office“ (2019), „Postplovbg“, „SP A0426“, „View from Ancient Theater 2“, „View from Sahat hill 5“
- CC BY-SA 4.0: „Central post office, Plovdiv“, „Forum plovdiv 4“, „Plovdiv Feb 2020“ (три снимки), „Sculptur Fountain“, „Forum Philippopolis“ (две снимки)
- CC BY-SA 3.0: „Plovdiv - Bulgarien 006–008“, Colin W (три снимки)
- CC BY 4.0: „Forum roman plovdiv 2“; CC BY 3.0: пет снимки от Panoramio, една от тях на хотела; CC BY 2.0: „Roman Forum“

Истинският релеф върху кулата на пощата и стоманеният фонтан на площада са съвременни творби: на кулата има собствен отвлечен релеф, а във фонтана има само струи. Търговски марки няма.

**Джумая джамия, Римският стадион и сцената на Античния театър** (`src/antic.ts`, `data/central.json`). 29 снимки от Wikimedia Commons, около 11 MB, само разгледани: нищо от тях не е в играта. Контурите са от OpenStreetMap и въздушната снимка от 2024.

- CC BY-SA 4.0: Ggia (три снимки на джамията), Leon.anavi (две на театъра), Христо Христов („Античен театър Пловдив F82803“)
- CC BY-SA 3.0: Edi koi si (четири на джамията), Vammpi („Plowdiw (45)“), Ivelin Vraykov (четири на стадиона), Delyana (три на стадиона), Kmrakmra („Stadio romano“), Zulbish (таблото с плана на стадиона), Edal Anton Lefterov, VladislavNedelev
- CC BY-SA 2.0: Dennis G. Jarvis (две на театъра); CC BY 2.0: Kyle Taylor (три), Boyko Blagoev; CC BY 2.5: N. Lazarov

Надписите по дюкяните са измислени. Двете статуи на сцената са опростени фигури, не копия.

**Военният клуб и бившият Партиен дом** (`src/klub.ts`). Очертанията са от OpenStreetMap и въздушната снимка от 2024. Снимките са само разгледани: нищо от тях не е в играта.

- Клубът, Wikimedia Commons, около 6 MB: Gitanes232 (десет, CC BY-SA 4.0), Ivan Plachkov (CC0), Mister No (CC BY 3.0)
- Партийният дом: свободна снимка на кулата не намерих. Ниското тяло се вижда на снимка от Mister No (CC BY 3.0). Кулата е по снимки към новини в stroiteli-bg.com, dir.bg, plovdiv24.bg, plovdiv-online.com, marica.bg и bnr.bg: те **не са със свободен лиценз**, затова от тях са взети само броят на полетата и етажите, подредбата и цветовете
- История на клуба: [Lost in Plovdiv](https://www.lostinplovdiv.com/en/articles/the-military-club-in-plovdiv-a-place-for-endless-celebration)

Рекламните пана върху покрива на филхармонията и паметникът пред клуба не са показани.

**Стълбите „Каменица“** (`src/kamenitsa.ts`, `data/kamenitsa.json`). Контурите, броят на стъпалата и дължината са по OSM и въздушната снимка от 2024, височината е по държавния повърхностен модел и по снимка. Видът е по една снимка на място от [Komoot](https://www.komoot.com/highlight/3848831), само разгледана: нищо от нея не е в играта. Историята: [Lost in Plovdiv](https://www.lostinplovdiv.com/en/articles/what-was-in-place-of-the-stairs-of-kamenitza). Паметникът на Мильо и знакът „Пловдив 2019“ не са копирани.

**Ректоратът на ПУ, Халите, бившата БНБ и Пешеходният мост** (`src/rektorat.ts`, `src/hali.ts`, `src/bnb.ts`, `src/most.ts`). Очертанията са от OpenStreetMap и въздушната снимка от 2024. Снимките са само разгледани: нищо от тях не е в играта.

- Ректоратът, Wikimedia Commons: RawrzOr (три, CC BY-SA 3.0). Архитектът и френският колеж са по [uni-plovdiv.bg](https://uni-plovdiv.bg).
- БНБ, Wikimedia Commons: Gitanes232 (три, CC BY-SA 4.0)
- Мостът, Wikimedia Commons: „Bridge above Maritsa river, Plovdiv 2018-09-06“ (CC BY-SA 4.0), „Plovdiv, Pedestrian Bridge, 2008“ и „Pedestrian Bridge in Plovdiv“ (лицензите на последните две не са проверени). Данните за строежа са по статията в българската Уикипедия.
- Улични кадри от Mapillary (CC BY-SA): Kristiqn, ivanatora, neau, artenovis9020
- Снимки **без свободен лиценз**, само разгледани: мостът в opoznai.bg и входът на Халите в marica.bg

Имената на магазините и дюнерите са общи, без търговски марки. Рисунките по източната стена на Халите са собствени.

**Площад „Съединение“, Дондуковата градина, електроразпределението и Природонаучният музей** (`src/saedinenie.ts`, `src/dondukova.ts`, `src/evn.ts`, `src/muzei.ts`). Очертанията са от OpenStreetMap и въздушната снимка от 2024. Снимките са само разгледани: нищо от тях не е в играта.

- Паметникът, Wikimedia Commons: VladislavNedelev и Neriyana Ivanova (CC BY-SA 3.0), Martijn Munneke (CC BY 2.0), Hans Birger Nilsen (CC BY-SA 2.0)
- Градината и паметниците в нея, Wikimedia Commons: VladislavNedelev (CC BY-SA 3.0), Gitanes232 (CC BY-SA 4.0)
- Зала „Лотос“, Wikimedia Commons: podtepeto.com и alternativeplovdiv.com (CC BY-SA 4.0)
- Музеят, Wikimedia Commons: Agity88 (три, CC BY-SA 4.0)
- Сградата на електроразпределението и „Христо Г. Данов“: улични кадри от Mapillary (CC BY-SA), ivanatora
- Историята: статиите „Дондукова градина“, „Зала Лотос Пловдив“ и „Регионален природонаучен музей (Пловдив)“ в българската Уикипедия

Паметникът на Съединението е съвременна авторска творба, затова скулптурата в играта е собствена и опростена, а не копие. Табелите на електроразпределението са с измислен общ надпис.

**Булевард „Шести септември“** (`src/septemvri.ts`): розите и парапетите в средната ивица по цялата дължина, Домът на младоженците, Ташкьопрю джамия, Четвъртък пазар, правният център, новият офис на завоя и Детският комплекс. Очертанията са от OpenStreetMap, покривите и мястото на ивицата по въздушната снимка от 2024, видът по снимки от търсачка и улични снимки от 2020–2026, само разгледани. По преценка: Ташкьопрю джамия (няма ясна снимка, видът е по въздушната), от коя страна е главният вход на Дома на младоженците, цветовете на розите по участъци, рисунките и сергиите на пазара. За участъка на изток от Небет тепе и за сградите в двата края няма улични снимки и те са с общия вид за своя тип.

**Булевард „Руски“** (`src/ruski.ts`): средната алея с червените плочки, парапетите, колчетата, пейките и лампите; търговският център, хотелът с петнадесетте етажа, банята „Орта мезар“, училището, къщата с кръглата кула, сградите до моста, каменната сграда, институтът с ребрата и жилищните сгради срещу хотела. Очертанията са от OpenStreetMap и кадастъра, покривите по въздушната снимка от 2024, видът по улични снимки от 2021–2026 и снимки от търсачка, само разгледани. Имената на търговски обекти не са пренесени: надписите са общи („ХОТЕЛ“, „КИНО“, „АПТЕКА“). Бордюрите в `data/bulevardi.json` ги записва `scripts/build.mjs`. По преценка: подредбата на пейките, лампите и кошчетата, задните фасади, вътрешността на банята, точното място на светлата част на сградата при (-695, 935). Останалите сгради по булеварда са с общия вид за своя тип.

**Старият град** (`src/stargrad.ts`): къщите Куюмджиоглу (Етнографският музей), Георгиади, Балабанова, Хиндлиян, Недкович, Чомаков, Антониади (аптеката „Хипократ“), Мавриди (Ламартин), Клианти, Стамболян и Данчовата къща; храмовете „Св. св. Константин и Елена“, „Успение Богородично“ и „Света Марина“ с камбанариите. Очертанията са от OpenStreetMap и въздушната снимка от 2024, видът е по снимки, намерени с търсачка и само разгледани: нищо от тях не е в играта. Рисунките по фасадите са свободни орнаменти, а не копия на истинските. По преценка: задните фасади, височините на етажите (мерени са само на око по снимките), апсидите, подредбата на вратите откъм дворовете. Всички останали къщи в квартала са с общия вид на възрожденска къща.

**Парк „Лаута“** (`src/lauta.ts`, `data/lauta.json`). Алеите и оста на картинг пистата са от OpenStreetMap, залата и недовършената сграда са по кадастъра, оградите, трибуната и гумите по въздушната снимка от 2024. Видът е по снимки в Mapillary (ivanatora 2023 и 2024, batvanyu 2023) и по снимки на въжения парк, пистата, залата, руината и детската площадка, намерени с търсачка. Снимките са само разгледани: нищо от тях не е в играта, надписите на спонсорите са пропуснати. По преценка: точните места на беседките под короните, вътрешността на въжения парк, разпределението на уредите в детската площадка, задните страни на залата.

**Цар-Симеоновата градина** (`src/gradina.ts`, `data/gradina.json`; водата е в `src/water.ts`). Алеите, фонтаните, павилионът и местата на паметниците са от OpenStreetMap и въздушната снимка от 2024. Видът на павилиона, „Деметра“, езерцето с рибките, Момотаро и паметника на Гюро Михайлов е по снимки в Mapillary и по снимки, намерени с търсачка, само разгледани: нищо от тях не е в играта. Скулптурите са свободни и опростени. По преценка: мечката, фигурата до рибките, бюстовете (общ вид, вярно е само името), лехите и живите плетове.

**Окръжна болница, „Хирургиите“ и болницата на бул. „Перущица“** (`src/bolnici.ts`). Контурите и броят на етажите са от кадастъра, видът е по снимки в Mapillary, само разгледани: нищо от тях не е в играта. По преценка: дворовете, задните фасади и детската клиника, за които няма снимка.

**Новата сграда на ПУ, общежитията и спортната зала** (`src/univ.ts`). Контурите и броят на етажите са от кадастъра и OpenStreetMap, височините са преценени по етажите.
- Mapillary (CC BY-SA 4.0), потребител ivanatora, 2023–2025: кадри по алеята, пред входа, при паркинга и по бул. „България“
- Снимки **без свободен лиценз**, само разгледани в резултатите на търсачка: челото с релефа над входа, блоковете на общежитията, фасадата на спортната зала
- Гърбовете на общежитията и дворът на учебната сграда нямат намерена снимка: направени са по общия вид

**Гребната база** (`src/grebna.ts`). Контурите са от OpenStreetMap, размерите от въздушната снимка от 2024. Целият канал вече е в държавните данни; нивото на водата е закрепено с `levels` в `data/street-fixes.json`. Височините на сградите и на моста са преценени по снимки, не са мерени.
- Уикимедия Общомедия: „Grebna baza Plovdiv.jpg“, „ГРЕБНА.jpg“, „Keyat na grebnata baza.jpg“, „Гребна База Пловдив.jpg“, „Mostat, poglednat ot dolu.jpg“, „Aleyatai brega.jpg“
- Mapillary (CC BY-SA 4.0), потребител ivanatora, 2023–2026: кадри по двата бряга, при кулата, трибуните, хангарите и моста
- Младежкият център няма намерена улична снимка: етажите са по OSM, фасадата е по общия вид на сградите от това време

**Стадионите** (`src/tribuni.ts` – общи части; `src/botev.ts`, `src/lokomotiv.ts`, `src/plovdivstad.ts`, `src/igrishta.ts`). Местата са от OpenStreetMap и въздушната снимка от 2024. Снимките са само разгледани: нищо от тях не е в играта.

- „Христо Ботев“, Wikimedia Commons: Subiestoian; улични кадри от Mapillary (CC BY-SA), ivanatora
- „Христо Бонев“ (Лаута), Wikimedia Commons: Valkovtodor („Lokomotiv Stadium 2022“), Granturismo bg и снимките на Централната трибуна и „Спортклуб“ от 2018
- „Пловдив“, Wikimedia Commons: Ellies; улични кадри от Mapillary (CC BY-SA), ivanatora
- „Марица“: Mapillary (CC BY-SA), batvanyu
- Снимки **без свободен лиценз**, само разгледани в резултатите на търсачка: новите трибуни на „Лаута“, трибуната на „Тодор Диев“, сградата на „Марица“, редовете на стадион „Пловдив“
- Историята и размерите: статиите „Христо Ботев (стадион, Пловдив)“ и „Христо Бонев (стадион, Пловдив)“ в българската Уикипедия

Допускания: източната трибуна на „Лаута“ е показана завършена (на въздушната снимка е в строеж). Височините на трибуните са по снимка, не са мерени. Клубни емблеми и реклами няма; шарките от седалки са собствени. „Спартак“ е показан на две места: „Тодор Диев“ (както е на снимката от 2024) и игрището на спортния комплекс.

### Централна гара, линиите и мостовете

- Трасетата, пероните, прелезите, контурите и имената: OpenStreetMap (ODbL). Местата на навесите, броят коловози и разделението на платната: въздушната снимка от 2024. Височините на мостовете, насипите и надлезите: повърхностният модел; там, където държавният терен е размазан от моста, е поправен с `relief`, `banks`, `deck` и `deckz` в `data/street-fixes.json`
- Снимки **без свободен лиценз**, само разгледани в резултатите на търсачка: Централна гара отвън и откъм перона, гара „Филипово“, Железният мост, мостовете на „Васил Априлов“, „Победа“, при Панаира и „Адата“

Допускания: вътрешността на чакалнята, влаковете (без знаци на превозвачи) и местата на контактните стълбове са по преценка. Навесът на втория перон е показан завършен. Броят и местата на колоните под мостовете са разпределени по дължината, а не са мерени.

### Училищата

- Контурите и етажите: кадастърът (АГКК); дворовете и игрищата: OpenStreetMap (ODbL) и въздушната снимка от 2024
- Снимки **без свободен лиценз**, само разгледани в резултатите на търсачка: фасадите към дворовете на шестте училища, паметникът на Димчо Дебелянов, обновеното общежитие на „Иван Вазов“
- Адресите на двете гимназии на бул. „България“: сайтът на ЕГ „Иван Вазов“ и статията Plovdiv Language School в Уикипедия

Допускания: задните фасади, физкултурните салони, двете по-стари общежития и оградите са по преценка. Емблеми няма; изписани са само имената на училищата.

### Панаирът

- Контурите и етажите: кадастърът (АГКК); номерата на палатите: OpenStreetMap (ODbL); височините: повърхностният модел; площадът, езерото и покривите: въздушната снимка от 2024
- Снимки **без свободен лиценз**, само разгледани в резултатите на търсачка: администрацията с кулата, пилоните, цветните часовници, челото на палата 10, стъкленият вход на конгресния център, паркингът

Допускания: за повечето експозиционни палати (2, 3, 7, 11, 13, 14, 21, 22, 23, 25, 27, 29, 30) няма ясна снимка отблизо; фасадите им са по преценка върху верния контур и височина. Номер 30 на втория корпус в източния край също е по преценка. Релефът на администрацията е опростен до лъчи.

### Търговската гимназия, „Дървото“ и „Строителния“

- Контурите и етажите: кадастърът; дворовете: въздушната снимка
- Снимки **без свободен лиценз**, само разгледани: главните фасади и входовете на трите училища, челото с релефа на „Строителния“

Допускания: „Дървото“ е ПГВАД „Христо Ботев“, а „Строителния“ е ПГСАГ „Арх. Камен Петков“. Дворните фасади са по преценка.

### КАТ и поликлиниките

- Адресите: МВР (ул. „Напредък“ 2) и списъкът на zdrave-plovdiv.com; местата на КАТ, ДКЦ 3, „Изток“ и Кючук Париж: проверени в Google Карти и по въздушната снимка
- Снимки **без свободен лиценз**, само разгледани: главните входове и фасади

Допускания: ДКЦ „Пловдив“ и ДКЦ „Свети Георги“ са в комплексите на болниците, които вече са моделирани. За ДКЦ 3 и ДКЦ „Изток“ има снимки само на входа; останалото е по преценка. Емблеми, аптеки и реклами няма. ДКЦ 5 е отвъд източния край на подробния терен (x = 3584), затова дворът му (земя, алеи, дървета) се прави в `src/poliklinki.ts`, а достъпът дотам е отворен с `dkc5()` в `src/world.ts`.

### Централните гробища

- Контурът, алеите, храмът и аркадата: OpenStreetMap; военното поле, кръглият площад и моравата: въздушната снимка
- Снимки **без свободен лиценз**, само разгледани: храмът с притвора и фенера, аркадата, мавзолеят, стените за урни, алеите

Допускания: отделните гробове са подредени по сметка между истинските алеи, в шест вида, без имена и портрети. Местата на двете дълги стени за урни и паметникът в средата на площада са по преценка. Арменското и Католическото гробище до тях не са правени.

### Училища, градини, ясли, университети, община, районни управления

- Контури, етажи и дворове: кадастърът (функция 230 „детско заведение“ и 240 „учебна сграда“); игрищата и имената на училищата: OpenStreetMap
- Имена, адреси и места на градините и яслите: https://dz-priem.plovdiv.bg/schools и https://dz-priem.plovdiv.bg/map
- Адреси на районните управления: страниците на ОДМВР Пловдив в mvr.bg; на районните администрации: plovdiv.bg
- Снимки **без свободен лиценз**, само разгледани: по няколко на училище и градина от търсене на изображения и уличен изглед

Допускания: „районни управления“ значи и полицията, и районните администрации; „ВХВП“ е Университетът по хранителни технологии. Обектите без ясна снимка и непотвърдените имена са отбелязани в `docs/uchilishta-gradini.md`. Уредите за игра и вторите входове са подредени по сметка.

### Бунарджикът, площад „Стамболов“, моловете, залите, музеите, съдът и махалите

- Контури: OpenStreetMap и кадастърът; покриви, алеи, сметища и гъстота на махалите: въздушната снимка от 2024
- Бингото: https://www.lostinplovdiv.com/en/articles/balkan-cinema-plovdiv
- Махалите: https://en.wikipedia.org/wiki/Stolipinovo, https://en.wikipedia.org/wiki/Sheker_Mahala, https://en.wikipedia.org/wiki/Harman_Mahala
- Снимки **без свободен лиценз**, само разгледани: търсене на изображения за всеки обект

Допускания: „Бингото“ е бившето кино „Балкан“; „телевизионната кула“ е станцията на Сахат тепе; „Преспите“ са шестте високи блока на ул. „Преспа“; „Строител“ е днешната зала „Марица“; „Арман махала“ е Харман махала. Скулптурите са собствени опростени форми. Марки, лога и реклами няма.

### Източната порта, улица „Жан Жорес“ и големите магазини

- Портата: bta.bg, citybuild.bg, citiesfund.bg, iskra.bg, dir.bg и https://en.wikipedia.org/wiki/Eastern_gate_of_Philippopolis; контурът на разкопките е от въздушната снимка от 2024
- „Жан Жорес“: marica.bg, plovdiv.bg и podtepeto.com (кестените и паважът), bulgarianproperties.bg, снимки от Mapillary (юни 2025)
- Магазините: контури от OpenStreetMap; входове, рампи и фотоволтаици от въздушната снимка от 2024
- Снимки **без свободен лиценз**, само разгледани: търсене на изображения за всеки обект и всяка верига

Допускания: дълбочината на разкопките е по снимки. Лицата на къщите по „Жан Жорес“ без снимка следват видимите страни. Магазините от една верига имат общ вид, а контурът, височината, входът и рампата са на конкретната сграда; където няма снимка точно на този магазин, фасадата е по други от веригата. Четири магазина са построени след въздушната снимка („Никола Вапцаров“, „Цар Симеон“, „Асеновградско шосе“, „Шести септември“) и мястото на входа им е предположено. Имената на веригите стоят само в менюто с места; по сградите пише само видът на магазина, без лога. Веригите в партера на жилищни блокове не са моделирани отделно.

### Улица „Христо Г. Данов“

- Mapillary (CC BY-SA 4.0): artenovis9020 (12.10.2026, източната част), ivanatora (март–септември 2023), neau (21.05.2023), Kristiqn (15.08.2026). Кадър на около 13 м по цялата улица, само за гледане; номерът на кадъра за всяка сграда е в полето `p` в `data/facades-center.json`
- Контури: OpenStreetMap и кадастърът; бордюрите: въздушната снимка от 2024

Допускания: горните етажи от северната страна между „Скайлер“ и Кукления театър почти не се виждат на снимките и са по преценка. Височините са преброени по етажи на снимките, а не са мерени. Надписите са общи думи, без марки. Мрежите върху „Орта мезар“ и временната ограда на музея не са показани. Паркираните коли са примерни.

### Паметниците, бензиностанциите, колите и автобусите (28.12.2026)

- **Паметници:** списък, места и автори на снимките в [pametnitsi.md](pametnitsi.md). Местата на Лавренов и Сладура: [inyourpocket.com](https://www.inyourpocket.com/plovdiv/the-statues-of-plovdiv_75361f)
- **Бензиностанции:** точките и навесите са по OpenStreetMap и въздушната снимка от 2024. Цветовете са пет общи набора, без марки. Цените по таблата са измислени
- **Колко стари са колите:** [avtoindex.bg](https://avtoindex.bg/oblasti/plovdiv), регистър на МВР към 01.12.2026, област Пловдив: 318 347 коли. До 5 години 22 270, 6–10 години 27 745, 11–15 години 36 615, 15–20 години 71 082, над 20 години 160 635 (50.5%). Най-чести марки: VW, Mercedes, Opel, Toyota, BMW
- **Град Пловдив:** [ponomer.com](https://ponomer.com/statistika), към 01.06.2026: средна възраст 19.5 години, 75.2% над 15 години
- **Товарни бусове:** [ACEA, Vehicles on European Roads, декември 2026](https://www.acea.auto/files/Vehicles-on-European-Roads-December-2026-1.pdf): 3.25 млн. коли и 359 хил. бусове в България
- **Автобуси:** [leidaro.com](https://leidaro.com/razpisanie-avtobusi-plovdiv.html) за линиите; въздушната снимка от 2024 (паркът при 3050, 2832) за белите и зелените автобуси; Wikimedia Commons „Bus in Plovdiv 2006“, Smiley.toerist, CC BY-SA 4.0

Допускания: регистърът дава възраст и марка, но не каросерия и цвят. Деленето на хечбек, седан, комби и висока кола, както и цветовете, са преценка. Моделите са общи форми без емблеми. Дрехите и телосложението на хората са измислени.

### Надлезите и римският акведукт (28.12.2026)

- **Места, ръбове и нива:** очертанията и осите са от OpenStreetMap, проверени върху въздушната снимка от 2024. Нивата на платната са от държавния повърхностен модел от 2021. Теренът под плочите е взет от пътищата и релсите извън моста (`scripts/nadlezi.mjs`, ръчните стойности са в `data/nadlezi-vhod.json`)
- **Бетонният мост:** платно 9 м, тротоари 3 и 2 м, просвет 6.10–6.40 м и вдигане с 1.40 м при ремонта от 2024: [marica.bg](https://www.marica.bg/plovdiv/gradat/vdigat-betonniq-most-s-1-40-metra-nqma-da-ima-veloaleq). Конструкцията, стълбищата и годините 1970–1973: [plovdiv24.bg](https://www.plovdiv24.bg/novini/plovdiv/Seriozni-problemi-s-Betonniya-most-sled-izpulnenie-na-ZhP-nadleza-chasti-ot-nego-sa-v-predavariino-sustoyanie-2696522). Пилонът при северното стълбище: [plovdivmedia.bg](https://plovdivmedia.bg/218437.html)
- **Надлез „Родопи“:** [Уикипедия](https://bg.wikipedia.org/wiki/%D0%A0%D0%BE%D0%B4%D0%BE%D0%BF%D0%B8_(%D0%BD%D0%B0%D0%B4%D0%BB%D0%B5%D0%B7)) за историята, [24plovdiv.bg](https://www.24plovdiv.bg/novini/article/18904309) за гредите и кръглите колони
- **Коматевският възел:** [Уикипедия](https://bg.wikipedia.org/wiki/%D0%9A%D0%BE%D0%BC%D0%B0%D1%82%D0%B5%D0%B2%D1%81%D0%BA%D0%B8_%D1%82%D1%80%D0%B0%D0%BD%D1%81%D0%BF%D0%BE%D1%80%D1%82%D0%B5%D0%BD_%D0%B2%D1%8A%D0%B7%D0%B5%D0%BB): декември 1985 г., стоманобетонен мост за линията към „Филипово“, стоманен за линията към София. Снимка отгоре: [focus-news.net](https://www.focus-news.net/novini/regioni/Obezopasyavat-Komatevskiya-vuzel-v-Plovdiv-2825254)
- **Акведуктът:** [rila.ws](https://rila.ws/en/%D1%80%D0%B8%D0%BC%D1%81%D0%BA%D0%B8-%D0%B0%D0%BA%D0%B2%D0%B5%D0%B4%D1%83%D0%BA%D1%82-%D0%B2-%D0%BF%D0%BB%D0%BE%D0%B2%D0%B4%D0%B8%D0%B2-%D0%B1%D1%8A%D0%BB%D0%B3%D0%B0%D1%80%D0%B8%D1%8F/), [romanplovdiv.org](https://www.romanplovdiv.org/%D0%B0%D0%BA%D0%B2%D0%B5%D0%B4%D1%83%D0%BA%D1%82/), [Археологическият музей](https://ramplovdiv.com/%D0%B0%D0%BA%D0%B2%D0%B5%D0%B4%D1%83%D0%BA%D1%82%D0%B8/) и [Уикипедия](https://bg.wikipedia.org/wiki/%D0%92%D0%BE%D0%B4%D0%BE%D1%81%D0%BD%D0%B0%D0%B1%D0%B4%D1%8F%D0%B2%D0%B0%D0%BD%D0%B5_%D0%BD%D0%B0_%D0%A4%D0%B8%D0%BB%D0%B8%D0%BF%D0%BE%D0%BF%D0%BE%D0%BB)
- Снимките по сайтовете са **без свободен лиценз** и са само разгледани

Допускания: нивата на Бетонния мост след 2024 са сметнати от просвета, защото повърхностният модел е отпреди ремонта. Местата на колоните са избрани така, че да не стъпват върху път или релси; броят им не е проверен. Двете стълбища на „Родопи“ са на местата си от картата, но видът им е по преценка. Подпорните стени при „Хаджи Димитър“ са по линията от картата и въздушната снимка, а височината им идва от разликата в нивата. Височината на арките (около 12 м) е премерена по снимка спрямо стъпката от 7 м. Височините на отделните ниски пилони са приблизителни.

### Старите училища, храмовете, базиликите и центърът (28.12.2026)

Очертанията и местата са от OpenStreetMap и въздушната снимка от 2024, релефът от АГКК. Снимките по-долу са **без свободен лиценз** (без тези в Commons) и са само разгледани; в проекта няма нито една.

- **АМТИИ, Жълтото и Гръцкото училище:** [bg.wikipedia.org](https://bg.wikipedia.org/wiki/Централно_гръцко_училище_(Пловдив)), [marica.bg](https://www.marica.bg/plovdiv/plovdiv-prez-godinite/obrazovanie-s-tradicii-marazliqta-vdiga-uchilishte-s-koloni-ot-garciq), [plovdivtime.bg](https://plovdivtime.bg/gradat/kak-predi-120-godini-grigorii-marazliiata-dari-plovdiv-9486/), [bg-guide.org](https://www.bg-guide.org/en/show-places/view/the-yellow-school), [capital.bg](https://www.capital.bg/politika_i_ikonomika/gradove/plovdiv/2026/11/21/4964046_muzikalnata_akademiia_v_plovdiv_remontira/)
- **Храмовете:** [Пловдивска митрополия](https://www.plovdivskamitropolia.bg/eparhiya/hramove.html), [plovdiv.bg](https://www.plovdiv.bg/en/tourists/sight-seeing/churches/), [duhoven.bg](https://duhoven.bg/), [spravochnik.marica.bg](https://spravochnik.marica.bg/), [opoznaiplovdiv.bg](https://opoznaiplovdiv.bg/), [plovdiv.capucini.bg](https://plovdiv.capucini.bg/), [ecc-plovdiv.com](https://ecc-plovdiv.com/), [stnicholascenter.org](https://www.stnicholascenter.org/gazetteer/st-nikolaly-mirlikiski-miracle-worker), [inyourpocket.com](https://www.inyourpocket.com/plovdiv/Sightseeing/Relgious-Buildings), Wikimedia Commons
- **Малката базилика:** [spravochnik.marica.bg](https://spravochnik.marica.bg/object/malka-bazilika-84913), [rezervaciq.com](https://rezervaciq.com/zabelejitelnosti/malka-bazilika-grad-plovdiv/535), [mosaictourplovdiv.balkanheritage.org](https://mosaictourplovdiv.balkanheritage.org/the-small-basilica/), [marica.bg](https://www.marica.bg/plovdiv/gradat/plovdiv-vzima-malkata-bazilika-za-10-godini), [bulgarianproperties.bg](https://www.bulgarianproperties.bg/imoti-tristayni-apartamenti/imot-87187-tristaen-apartament-za-prodajba-v-plovdiv.html)
- **Епископската базилика:** [stroiinfo.com](https://stroiinfo.com/ot-minalo-kym-budeshte/), [archinova.bg](https://archinova.bg/winner/385), [vplovdiv.com](https://vplovdiv.com/opera-plovdiv-s-proleten-kontsert-v-nepovtorimata-atmosfera-na-episkopskata-bazilika/), [pik.bg](https://pik.bg/рускоговорящи-вандали-вилняха-в-голямата-базилика-в-пловдив-news1224293.html), [plovdiv-online.com](https://plovdiv-online.com/news/plovdiv/posleden-den-ot-tombolata-za-golyamata-bazilika/), [spravochnik.marica.bg](https://spravochnik.marica.bg/object/filipopolska-golqma-bazilika-31599), [opoznaiplovdiv.bg](https://opoznaiplovdiv.bg/listing/episkopska-bazilika-na-filipopol/), [mosaictourplovdiv.balkanheritage.org](https://mosaictourplovdiv.balkanheritage.org/the-episcopal-basilica/), [museum-detective.com](https://museum-detective.com/museum/the-bishops-basilica-plovdiv/), [us4bg.org](https://us4bg.org/projects/the-bishops-basilica-of-philippopolis/)
- **Подлез „Археологически“:** [mosaictourplovdiv.balkanheritage.org](https://mosaictourplovdiv.balkanheritage.org/en/underpass-to-banya-starinna-en/), [alchetron.com](https://alchetron.com/Eirene-Residence-(Plovdiv)), [marica.bg](https://www.marica.bg/plovdiv/gradat/drujna-podkrepa-podlez-arheologicheski-stava-centar-za-kultura-s-otkrita-scena), [24chasa.bg](https://www.24chasa.bg/bulgaria/article/17796477), [plovdivtime.bg](https://plovdivtime.bg/gradat/plovdiv-2019-plashta-mesechen-naem-5-812-lv-prevrashta-23212/), [dnes.dir.bg](https://dnes.dir.bg/plovdiv/prevrashtat-podlez-arheologicheski-v-plovdiv-v-prostranstvo-za-kultura)
- **Водната палата:** [rod-bg.com](https://rod-bg.com/legislation/opinion-regarding-the-project-for-the-construction-of-a-breakthrough-of-the-water-palace-in-the-city-of-plovdiv.html), [podtepeto.com](https://podtepeto.com/aktualno/mercedes-kacna-vrhu-novoto-krgovo-na-vodnata-palata/), [marica.bg](https://www.marica.bg/plovdiv/gradat/otvoriha-kragovoto-krastovishte-do-vodnata-palata), [podtepeto.com](https://podtepeto.com/aktualno/demontiraha-fontana-na-vodnata-palata/), [old-news.bnr.bg](https://old-news.bnr.bg/plovdiv/post/100557362/puskat-novia-fontan-na-kragovoto-do-vodnata-palata-tazi-vecher), [gradinipl.bg](https://gradinipl.bg/pusnaha-i-fontana-do-vodnata-palata/)
- **Библиотека „Иван Вазов“:** [24chasa.bg](https://www.24chasa.bg/bulgaria/article/22057078), [izbulgaria.com](https://izbulgaria.com/народна-библиотека-иван-вазов/), [stroitelstvoimoti.com](https://stroitelstvoimoti.com/санират-библиотека-иван-вазов-в-пл/), [24chasa.bg](https://www.24chasa.bg/bulgaria/article/21424569), [pinterest.com](https://www.pinterest.com/pin/the-national-library-ivan-vazov-in-plovdiv-performs-the-functions-of-a-second-national-repository-and-contributes-to-the--629378116657353984/), [facebook.com](https://www.facebook.com/LibraryPlovdiv/), [thenightlibrary.com](https://thenightlibrary.com/Ivan-Vazov-National-Library-Plovdiv-Bulgaria)
- **Мильо:** [rezervaciq.com](https://rezervaciq.com/zabelejitelnosti/pametnik-na-milo-grad-plovdiv/559), [e-news.bg](https://e-news.bg/statuyata-na-milyo-simvol-na-dobrota-i-tsovetsnost-v-plovdiv/), [opoznaiplovdiv.bg](https://opoznaiplovdiv.bg/listing/pametnik-na-milo-ludiya/)
- **Градинката на Джумаята:** [podtepeto.com](https://podtepeto.com/aktualno/izostaveniyat-plovdiv-11-smetisthe-na-gradinkata-zad-dzhumayata/), [foursquare.com](https://foursquare.com/v/градинката-на-джумаята-djumaya-garden/4d92dcfd9213b1f7a05bbb46), [24chasa.bg](https://www.24chasa.bg/bulgaria/article/20814760), [dreamstime.com](https://www.dreamstime.com/editorial-stock-image-plovdiv-bulgaria-january-dzhumaya-mosque-park-plovdiv-bulgaria-city-image89841474)

Допускания: за Св. Роко и Евангелската църква в Коматево, Света Троица на „Христо Смирненски“, Евангелската на вяра и църквата на бул. „Марица“ няма намерена снимка на фасадата; видът им е сдържана обща форма по очертанието и покрива. Мозайките са собствен рисунък по мотивите от снимките, а не копие, и подредбата им в залите е приблизителна. Размерите на залата в подлеза са преценени по снимки. Фонтанът при Водната палата е показан с пуснати струи, а кръговото – както е на въздушната снимка от 2024. Фигурите в релефа на библиотеката са свободни.

### Краищата на града (1.1.2027)

- Очертания, етажи и предназначение на върнатите къщи: кадастърът (АГКК, отворени данни, файлът `сгради.zip` от 10.12.2026); файловете за собственост не са сваляни
- Кои наистина съществуват, цветът на покрива и видът на земята: въздушната снимка от 2024

### Махалите, втори път (1.1.2027)

- Къщите и пристройките: покривите от въздушната снимка от 2024, разпознати с `scripts/mahali-pokrivi.py`; където има, очертанието и етажите са от кадастъра (АГКК)
