# Звукът

Първите три стъпки от плана: стъпки, градски фон, фонтани, кънтеж под земята, коли, автобуси и спирки, местата (Капана, реката, тепетата). Кодът е в `src/zvuk.ts`, `src/zvuk-koli.ts` и `src/zvuk-mesta.ts`, файловете са в `public/zvuk`, плъзгачът „Звук“ е в менюто (по подразбиране 70%). Без музика.

## Какво се чува

| Звук | От какво зависи |
|---|---|
| Стъпки | Настилката под краката: плочи, асфалт, калдъръм, трева, чакъл; скоростта (крачка около 0.8 m при ходене и 1.6 m при бягане); скок; в плитка вода се чува плясък |
| Далечно движение | Колко други коли има наоколо и колко бързо карат; нощем и по високото е по-тихо |
| Коли поотделно | До шест най-близки (на ниските нива четири): гуми според скоростта, бензинов или дизелов двигател според оборотите. Зад сграда и отдалеч са по-глухи; в тунела кънтят, ако и ти си вътре |
| Автобуси | До два: двигател, въздух при спиране, врати при отваряне и затваряне, потегляне |
| Листа | Броят дървета до 40 m и височината |
| Глъчка | Броят минувачи наблизо |
| Бързолети, врабчета, косове | Само по светло; врабчетата и косовете са там, където има дървета |
| Дървесни щурци | Само нощем, повече до дърветата |
| Заведения | Глъчка и чаши от самите маси; до три най-близки заведения |
| Река и Гребен канал | От най-близкия бряг: реката тече, каналът плиска |
| Жаби | Само нощем, до Гребния канал и по-големите стоящи води (предположение, не е по данни) |
| Вятър | Колко по-високо си от околността; в тясна улица е по-слаб |
| Ехо на улицата | Колко близо са стените наоколо: в Капана и Стария град стъпките отекват леко |
| Фонтани | До три най-близки, всеки от мястото си |
| Под земята | Отвън се чува глухо, стъпките кънтят; пътният тунел кънти по-дълго от подлеза. Откритите изкопи (стадионът, форумът) само заглушават |

Мостовете, стълбите и подовете на сградите нямат свой вид в данните и звучат като плочи. Камбаните, гарата, Мильо и Пеещите фонтани още не са направени.

## Откъде са звуците

Смятат се от `scripts/zvuk.py`, не са записи: мехурчетата на фонтана, далечното движение, листата и двата отзвука.

Записите са само CC0. В проекта влизат обработени парчета, не суровите файлове:

| Име в папката | Запис | Автор | За какво |
|---|---|---|---|
| `R27-45.wav` | [Footsteps on Hard Surface](https://archive.org/details/Red_Library_Footsteps_4) | архив на USC (киноучилището на Университета на Южна Калифорния) | стъпки по плочи и асфалт |
| `R11-13.wav` | [Walking Quickly on Sidewalk](https://archive.org/details/Red_Library_Footsteps_3) | USC | песъчинките по асфалта |
| `R10-50.wav` | [Footsteps On Hard Stone](https://archive.org/details/Red_Library_Footsteps_2) | USC | стъпки по калдъръм |
| `R10-48.wav` | [Light but Quick Steps on Ground](https://archive.org/details/Red_Library_Footsteps_2) | USC | стъпки по трева и пръст |
| `R11-03.wav` | [Walking on Gravel](https://archive.org/details/Red_Library_Footsteps_3) | USC | стъпки по чакъл |
| `fsd-233467.wav`, `fsd-233465.wav`, `fsd-237336.wav` | минаващи коли: [1](https://freesound.org/s/233467/), [2](https://freesound.org/s/233465/), [3](https://freesound.org/s/237336/) | Donmann | гумите по асфалта |
| `fsd-3184.wav` | [минаваща дизелова кола](https://freesound.org/s/3184/) | Pingel | гумите по асфалта |
| `fsd-369054.wav` | [Honda CRV на празен ход](https://freesound.org/s/369054/) | AndrewAlexander | бензинов двигател |
| `fsd-401552.wav` | [BMW 120d на празен ход](https://freesound.org/s/401552/) | GiocoSound | дизелов двигател |
| `fsd-379383.wav`, `fsd-379372.wav`, `fsd-379374.wav` | градски автобус: [двигател](https://freesound.org/s/379383/), [отваряне](https://freesound.org/s/379372/) и [затваряне](https://freesound.org/s/379374/) на вратите | 13FPanska_Sychra_Petr | автобусите |
| `fsd-360743.wav`, `fsd-263116.wav` | въздух от спирачките: [1](https://freesound.org/s/360743/), [2](https://freesound.org/s/263116/) | vacuumfan7072, lauramellis | спирането и потеглянето |
| `fsd-60469.wav`, `…60470`, `…60471`, `…60473`, `…60475` | [чаен сервиз](https://freesound.org/s/60469/) | thumpmonk | чашите |
| `fsd-214848.wav`, `…214849`, `…214850` | [чаша и лъжичка](https://freesound.org/s/214850/) | kikuchiyo | чашите |
| `fsd-131879.wav` | [чаша кафе](https://freesound.org/s/131879/) | sKydran | чашите |
| `fsd-411844.wav` | [река Сарт, Франция](https://freesound.org/s/411844/) | SamuelGremaud | Марица |
| `fsd-390287.wav` | [езерото Бива](https://freesound.org/s/390287/) | pflanigan | Гребният канал |
| `vyatar.mp3` | [вятър в дървета](https://freesound.org/s/817606/), взет от [Internet Archive](https://archive.org/search?query=soundica-fs-817606) | sounds_from_palestine | тепетата |
| `pelophylax-1498305.mp3` | [голяма водна жаба, Адлер](https://www.inaturalist.org/observations/285883359) | microvipera | жабите |
| `potok.mp3` | [River water stream with high flow](https://freesound.org/people/klau78/sounds/557170/), взет от [Internet Archive](https://archive.org/details/soundica-fs-557170-river-water-stream-with-high-flow) | klau78 | водата на фонтаните |
| `apus-749679.wav` | [бързолет, Аму, Франция](https://www.inaturalist.org/observations/169151159) | botaflo | бързолетите |
| `apus-419335.mp3` | [бързолет, Бергамо](https://www.inaturalist.org/observations/114588956) | margherita_bg | бързолетите |
| `passer-983773.wav` | [врабче, Йорк](https://www.inaturalist.org/observations/209465296) | freyagreaves | врабчетата |
| `passer-951557.wav` | [врабче, Аму](https://www.inaturalist.org/observations/205203351) | botaflo | врабчетата |
| `merula-2258895.wav` | [кос, Милано](https://www.inaturalist.org/observations/419850346) | rogerio-gribel | косовете |
| `oecan-797941.m4a` | [дървесен щурец, Офенбах](https://www.inaturalist.org/observations/179731786) | stephankleinfelder | щурците |
| `oecan-296968.mp3`, `oecan-316382.mp3` | [Вънътор, Румъния](https://www.inaturalist.org/observations/92563990), [втори запис](https://www.inaturalist.org/observations/98214060) | plucian | щурците |
| `pazar.flac` | [Hötorget Square. Flower Market, Стокхолм](https://archive.org/details/HotorgetSquare.FlowerMarket) | Albert Murillo | глъчката: няколко места едно върху друго, само средни честоти, за да няма разбираеми думи |

Файловете `fsd-…` са от научната сбирка [FSD50K](https://zenodo.org/records/4060432), в която лицензът е посочен за всеки запис; взети са само тези с CC0, от `https://huggingface.co/datasets/Fhrozen/FSD50k` (`clips/dev/НОМЕР.wav`).

Файловете от iNaturalist са на `https://static.inaturalist.org/sounds/НОМЕР.разширение`.

Не са ползвани: BigSoundBank и OpenGameArt (не искат автоматично сваляне), Sonniss (файловете не бива да се раздават отделно), „The Designer's Choice“ (обявена е CC0, но приложеният лиценз добавя ограничения), „Walking-on-gravel“ в Commons (идва от Pixabay, чийто лиценз е друг).

## Наново

`python scripts/zvuk.py ПАПКА` със записите под имената от таблицата; иска `numpy` и `ffmpeg`. Проверка при пуснат сървър: `node scripts/zvuk-proverka.mjs`.
