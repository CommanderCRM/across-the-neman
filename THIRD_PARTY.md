# Источники и условия использования

MIT в LICENSE относится к собственному коду, документации и инструментам Across the Neman. У сторонних компонентов и данных свои условия. Указание марок и названий организаций служит частью игрового мира и не означает участия этих организаций в проекте.

## Движок

Three.js и дополнения — MIT, © three.js authors. Текст лицензии прилагается к игре в THREE-LICENSE.txt, в исходниках доступен после npm ci в node_modules/three/LICENSE. Инструменты сборки и тестирования устанавливаются по package-lock.json.

## Картография

© OpenStreetMap contributors. https://www.openstreetmap.org/copyright

Производная картографическая база распространяется по [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Машиночитаемые данные версии находятся в assets/ исходного архива Neman-<версия>-source.zip. Генерация секторов и дополнительные правки описаны в docs/mapping.md. При распространении игры приложите соответствующий архив исходников или укажите доступный адрес скачивания.

| Файлы в assets/ | Содержание |
| --- | --- |
| route.json, addresses.json | Дороги, контуры, адреса и высоты основного участка |
| gps.json | Узлы и связи дорог |
| dairy.json | Маршрут через OSRM, геометрия восточного участка и высоты |
| sovetsk.json, infill.json | Контуры домов, местные улицы и дорожки |

Рельеф использует Mapzen Terrain Tiles, Skadi N55E021 и N55E022. [Сведения об источниках высот](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. Геометрия упрощена, высоты сглажены для игрового масштаба.

## Материалы и звук

[Poly Haven, CC0](https://polyhaven.com/license). Имена карт соответствуют оригинальным материалам.

| Файлы в assets/ | Источник |
| --- | --- |
| snow_field_2_puresky_hdri.hdr | [Snow Field 2](https://polyhaven.com/a/snow_field_2_puresky) |
| snow_02_Diffuse.jpg, snow_02_nor_gl.jpg | [Snow 02](https://polyhaven.com/a/snow_02) |
| asphalt_snow_Diffuse.jpg | [Asphalt Snow](https://polyhaven.com/a/asphalt_snow) |
| worn_asphalt_Diffuse.jpg, worn_asphalt_Rough.jpg, worn_asphalt_nor_gl.jpg | [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) |
| bark_willow_Diffuse.jpg | [Bark Willow](https://polyhaven.com/a/bark_willow) |
| withered_grass_Diffuse.jpg | [Withered Grass](https://polyhaven.com/a/withered_grass) |

По сведениям из PLAY.txt, два фрагмента Freesound использованы на условиях [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Они переведены в моно, отфильтрованы и выровнены по уровню.

- rolling.wav — [Inside Car Noise While Driving, jackthemurray](https://freesound.org/people/jackthemurray/sounds/439311/)
- airRelease.wav — [air_brakes_loud_fade_out, rabbydaw](https://freesound.org/people/rabbydaw/sounds/504865/)

Дополнительные источники и ориентиры для моделирования перечислены в PLAY.txt (в игре — README.txt).
