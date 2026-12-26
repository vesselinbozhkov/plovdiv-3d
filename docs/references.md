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

**Парк „Лаута“** (`src/lauta.ts`, `data/lauta.json`). Алеите и оста на картинг пистата са от OpenStreetMap, залата и недовършената сграда са по кадастъра, оградите, трибуната и гумите по въздушната снимка от 2024. Видът е по снимки в Mapillary (ivanatora 2023 и 2024, batvanyu 2023) и по снимки на въжения парк, пистата, залата, руината и детската площадка, намерени с търсачка. Снимките са само разгледани: нищо от тях не е в играта, надписите на спонсорите са пропуснати. По преценка: точните места на беседките под короните, вътрешността на въжения парк, разпределението на уредите в детската площадка, задните страни на залата.

**Цар-Симеоновата градина** (`src/gradina.ts`, `data/gradina.json`; водата е в `src/water.ts`). Алеите, фонтаните, павилионът и местата на паметниците са от OpenStreetMap и въздушната снимка от 2024. Видът на павилиона, „Деметра“, езерцето с рибките, Момотаро и паметника на Гюро Михайлов е по снимки в Mapillary и по снимки, намерени с търсачка, само разгледани: нищо от тях не е в играта. Скулптурите са свободни и опростени. По преценка: мечката, фигурата до рибките, бюстовете (общ вид, вярно е само името), лехите и живите плетове.

**Окръжна болница, „Хирургиите“ и болницата на бул. „Перущица“** (`src/bolnici.ts`). Контурите и броят на етажите са от кадастъра, видът е по снимки в Mapillary, само разгледани: нищо от тях не е в играта. По преценка: дворовете, задните фасади и детската клиника, за които няма снимка.

**Новата сграда на ПУ, общежитията и спортната зала** (`src/univ.ts`). Контурите и броят на етажите са от кадастъра и OpenStreetMap, височините са преценени по етажите.
- Mapillary (CC BY-SA 4.0), потребител ivanatora, 2023–2025: кадри по алеята, пред входа, при паркинга и по бул. „България“
- Снимки **без свободен лиценз**, само разгледани в резултатите на търсачка: челото с релефа над входа, блоковете на общежитията, фасадата на спортната зала
- Гърбовете на общежитията и дворът на учебната сграда нямат намерена снимка: направени са по общия вид

**Гребната база** (`src/grebna.ts`; продължението извън картата е в `src/zapad.ts`). Контурите са от OpenStreetMap, размерите от въздушната снимка от 2024. Последните 850 м от канала са извън държавните данни: брегът там продължава разреза от ръба на картата, дърветата са разпръснати по правило. Височините на сградите и на моста са преценени по снимки, не са мерени.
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
