# Architecture Decisions

## ADR-001: React, TypeScript, and Vite

**Status:** Accepted
**Date:** 2026-12-10

The project uses React, TypeScript, and Vite because the site needs component-based UI, type safety, and a fast local development loop.

## ADR-002: Keep the First Screen Lightweight

**Status:** Accepted
**Date:** 2026-12-10

The initial implementation uses local CSS and no UI framework. This keeps the foundation small while the Figma visual language is being transferred.

## ADR-003: One SSR application and PostgreSQL

**Status:** Accepted
**Date:** 2026-12-12

The site now uses React Router in framework mode with Node.js SSR and PostgreSQL through `pg`. The public site and admin routes share one deployment and database. Product-specific modules keep wallpaper rules separate from future product types. New types require code and migrations; a generic catalog builder is outside the agreed scope.

## ADR-004: Atomic wallpaper collections and managed images

**Status:** Accepted
**Date:** 2026-12-12

Collection changes run in a database transaction. A global product table enforces article uniqueness; wallpaper tables hold collection, group, attribute, and variant data. The main article is constrained to its group. Files are staged in local storage and claimed by one collection on save. Database transactions cannot include filesystem deletion, so expired and detached files enter a retryable cleanup queue. Deployment storage and automatic cleanup scheduling remain open.

## ADR-005: One shared admin account with separate sessions

**Status:** Accepted
**Date:** 2026-12-12

The owner chose one login and password for all administrators. A database index enforces one account. Passwords use salted scrypt; browsers receive separate eight-hour sessions whose tokens are stored only as hashes. Changing shared credentials revokes all sessions. Write requests require an exact configured `Origin`, and login attempts are limited. This choice cannot identify individual editors or revoke only one person's access; reconsider it if individual accountability becomes necessary.

## ADR-006: Server routes before the admin interface

**Status:** Accepted
**Date:** 2026-12-12

Routes for login, sessions, wallpaper collection management, reference values, image upload, and image delivery connect the existing modules without a UI. Administrative reads require a session; writes check session and origin before parsing the body. Raw image requests and JSON have size limits. The admin interface and public catalog remain separate follow-up work.


## 2026-12-14 — Группировка по области и экрану

Декларации маршрутов вынесены в `app/routing/`, route-модули разделены на `public/` и `admin/`, внутри админки — по общим возможностям и видам товаров. UI обоев находится в `pages/admin/wallpapers/` с отдельными экранами действий, списка и редактора. Общий диспетчер по адресу страницы удалён, чтобы каждый новый вид получал собственную область вместо роста единого файла. Проверка сессии остаётся в каждом защищённом маршруте.

Тесты отделены от эксплуатационных команд: `tests/integration/` и `scripts/` соответственно. Мигратор находится рядом с SQL в `database/tools/`, но SQL-история сохраняет общую последовательность: между предметными областями есть внешние ключи, а имена уже применённых миграций записаны в базе. Это реорганизация исходников, без изменения модели данных и публичных URL. Полная карта — в [STRUCTURE.md](./STRUCTURE.md).

## 2026-12-14 — Публичное чтение каталога до вёрстки

Чтение обоев выделено в `modules/wallpapers/catalog/`, отдельно от сохранения коллекций и административных обработчиков. Публичный API и loader страницы используют один контракт. Группы и коллекции выдаются порциями; значения фильтров основаны на используемых сохранённых данных. SQL параметризован; карточки и общий счётчик читаются в одном снимке одним запросом. Новых миграций не требуется.

Кеш пока отключён, чтобы следующий запрос отражал изменения админки. Начальные 24 карточки, максимум 60, и порядок по убыванию ID — рабочие технические решения; они не утверждают будущий дизайн пагинации или сортировки. Режим коллекций снимает атрибутные фильтры; интерфейс должен отдельно управлять неприменённым выбором и сбрасывать страницу при изменении запроса. Подробности и проверки — в [CATALOG.md](./CATALOG.md).

## 2026-12-14 — Общая координация поиска и отдельные правила видов

Точный артикул читается из общего реестра, после чего подключённый модуль проверяет публичный товар и строит адрес. Текстовый поиск каждого вида изолирован; сейчас реализованы только обои. Подсказки и выбор после подтверждения возвращают JSON, навигация остаётся задачей интерфейса. Это позволяет предложить выбор из нескольких каталогов без автоматического перехода при вводе.

Владелец подтвердил OR между словами. Реализация использует PostgreSQL `simple` для целых слов без морфологии; точный артикул сравнивается отдельно с учётом регистра. Эти технические правила и лимиты запроса описаны в [SEARCH.md](./SEARCH.md), они не расширяют требования до исправления опечаток или поиска по части артикула. Подсказка и каталог обоев используют одно условие, а ссылки коллекций сохраняют `q`. Данные читаются без кеша и без новой миграции.

## 2026-12-14 — Публичные интерфейсы по исходным кадрам

Главная и каталог реализованы на существующих публичных контрактах без изменения рабочих данных. Общая шапка, поиск, диалоги и статические ресурсы отделены от предметной страницы каталога. Параметры фильтров применяются через URL; неприменённый выбор хранится только в состоянии экрана.

Компоновка первоначально уточнялась по кадрам 1280/834/402 с масштабированием до кадра 1600; последующим решением ниже масштабирование отменено. Новые предоставленные изображения снова содержат «Панно»; кнопка сохранена и открывает поиск в обоях, без нового типа. Временные страницы будущих видов не выдают несуществующие товары. Публичный сценарий проверен в браузере с отдельной временной схемой и исходными изображениями; рабочая БД не наполнялась этими данными.

## 2026-12-14 — Тёмный каталог, постоянный контейнер и SVG-компоненты

По новому запросу владельца каталог переведён на кадры `1:4`, `1:55`, `1:126` файла Figma `qiuMRCtZgJyQnnj1mHuSto`. Их тёмная палитра заменяет исходную светлую во всём проекте. Полезный контейнер ограничен 1200 px, размеры шрифтов не зависят от ширины окна. Главная и админка получают новые общие цвета, сохраняя собственную компоновку.

Шапка фиксирована; её структура одинакова при открытых и закрытых фильтрах. Одновременно раскрывается один раздел, а синий круг считает применённые значения, исключая «Вид». Для чётких иконок используются отдельные SVG-компоненты с `currentColor` и штрихом 1.5 px; бренд выводится текстом с межбуквенным расстоянием 5%. Это прямые требования владельца; исходные заполненные контуры иконок адаптированы под заданную толщину. Серверные контракты и модель обоев не менялись.

## 2026-12-14 — Полноэкранный поиск и анимированные панели

По правкам владельца поиск телефона и планшета выделен в экран внутри общей feature: плитки из Figma, состояние ввода с «Отмена», локальная история последних шести запросов. История не требует таблицы или серверной аналитики; повтор проходит через существующее разрешение поиска. В мобильных фильтрах сброс находится справа в заголовке, «Показать» — в отдельном нижнем блоке.

Длительности и easing вынесены в общие токены. Для появления и закрытия используется существующий нативный dialog с сохранением модальности до конца перехода; закрытая боковая панель получает `inert`. Аккордеон и строки анимируются CSS. Новые зависимости не добавлялись; уменьшение движения учитывается. Контекст трёх дополнительных кадров получен полностью, два других ограничены Figma Starter; границы визуальной сверки записаны в `DESIGN_SYSTEM.md`.
