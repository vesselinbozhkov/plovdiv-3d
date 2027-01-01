# Звукът

Първата стъпка от плана: стъпки, градски фон, фонтани и кънтеж под земята. Кодът е в `src/zvuk.ts`, файловете са в `public/zvuk`, плъзгачът „Звук“ е в менюто (по подразбиране 70%). Без музика.

## Какво се чува

| Звук | От какво зависи |
|---|---|
| Стъпки | Настилката под краката: плочи, асфалт, калдъръм, трева, чакъл; скоростта (крачка около 0.8 m при ходене и 1.6 m при бягане); скок; в плитка вода се чува плясък |
| Далечно движение | Колко коли има наоколо и колко бързо карат; нощем и по високото е по-тихо |
| Листа | Броят дървета до 40 m и височината |
| Глъчка | Броят минувачи наблизо |
| Бързолети, врабчета, косове | Само по светло; врабчетата и косовете са там, където има дървета |
| Дървесни щурци | Само нощем, повече до дърветата |
| Фонтани | До три най-близки, всеки от мястото си |
| Под земята | Отвън се чува глухо, стъпките кънтят; пътният тунел кънти по-дълго от подлеза. Откритите изкопи (стадионът, форумът) само заглушават |

Мостовете, стълбите и подовете на сградите нямат свой вид в данните и звучат като плочи. Отделните коли и автобуси, камбаните, гарата, Мильо и Пеещите фонтани още не са направени.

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
| `potok.mp3` | [River water stream with high flow](https://freesound.org/people/klau78/sounds/557170/), взет от [Internet Archive](https://archive.org/details/soundica-fs-557170-river-water-stream-with-high-flow) | klau78 | водата на фонтаните |
| `apus-749679.wav` | [бързолет, Аму, Франция](https://www.inaturalist.org/observations/169151159) | botaflo | бързолетите |
| `apus-419335.mp3` | [бързолет, Бергамо](https://www.inaturalist.org/observations/114588956) | margherita_bg | бързолетите |
| `passer-983773.wav` | [врабче, Йорк](https://www.inaturalist.org/observations/209465296) | freyagreaves | врабчетата |
| `passer-951557.wav` | [врабче, Аму](https://www.inaturalist.org/observations/205203351) | botaflo | врабчетата |
| `merula-2258895.wav` | [кос, Милано](https://www.inaturalist.org/observations/419850346) | rogerio-gribel | косовете |
| `oecan-797941.m4a` | [дървесен щурец, Офенбах](https://www.inaturalist.org/observations/179731786) | stephankleinfelder | щурците |
| `oecan-296968.mp3`, `oecan-316382.mp3` | [Вънътор, Румъния](https://www.inaturalist.org/observations/92563990), [втори запис](https://www.inaturalist.org/observations/98214060) | plucian | щурците |
| `pazar.flac` | [Hötorget Square. Flower Market, Стокхолм](https://archive.org/details/HotorgetSquare.FlowerMarket) | Albert Murillo | глъчката: няколко места едно върху друго, само средни честоти, за да няма разбираеми думи |

Файловете от iNaturalist са на `https://static.inaturalist.org/sounds/НОМЕР.разширение`.

Не са ползвани: BigSoundBank и OpenGameArt (не искат автоматично сваляне), Sonniss (файловете не бива да се раздават отделно), „The Designer's Choice“ (обявена е CC0, но приложеният лиценз добавя ограничения), „Walking-on-gravel“ в Commons (идва от Pixabay, чийто лиценз е друг).

## Наново

`python scripts/zvuk.py ПАПКА` със записите под имената от таблицата; иска `numpy` и `ffmpeg`. Проверка при пуснат сървър: `node scripts/zvuk-proverka.mjs`.
