# THE NIKKI

Статический сайт-портфолио для GitHub Pages. Внешний вид, фотографии, шрифты, анимации, галерея, RU/EN и ссылки для записи сохранены. Админки, API, авторизации, базы данных и загрузки файлов нет.

## Локальный запуск

Нужен Node.js 22.13+ и npm.

```sh
npm ci
npm run dev
```

Сайт откроется по адресу http://127.0.0.1:5174/. Команда запускает только локальную среду разработки.

## Готовая статическая версия

```sh
npm run build
npm run preview
```

Папка `out/` содержит готовые HTML, CSS, JavaScript, фотографии и шрифты. На хостинге Node.js не нужен. `preview` раздаёт именно содержимое `out/`, без серверных функций приложения.

После сборки автоматически проверяются локальные ссылки в HTML/CSS, наличие ресурсов и отсутствие маршрутов админки/API. Файл `.nojekyll` включён для корректной раздачи `_next/` на GitHub Pages.

## GitHub Pages

В репозитории есть `.github/workflows/pages.yml`. Он собирает сайт и передаёт **только `out/`** в Pages. Путь к сайту берётся из настроек GitHub Pages автоматически: поддерживаются адрес репозитория `https://username.github.io/repository/`, корневой сайт `https://username.github.io/` и свой домен.

Настройка на GitHub выполняется владельцем:

1. Загрузить исходники в репозиторий.
2. В **Settings → Pages → Build and deployment → Source** выбрать **GitHub Actions**.
3. Запустить **Publish THE NIKKI to GitHub Pages** во вкладке Actions. Далее публикация запускается при push в основную ветку `main` или `master`.

Если основная ветка называется иначе, изменить список `branches` в workflow. Запуск вручную из основной ветки также поддерживается.

Сам репозиторий или Pages из этой локальной копии не создавались и не настраивались.

### Сборка вручную для подпапки

Для адреса `https://username.github.io/repository/`:

```sh
NEXT_PUBLIC_BASE_PATH=/repository npm run build
npm run preview -- --base-path /repository
```

В PowerShell перед сборкой: `$env:NEXT_PUBLIC_BASE_PATH = '/repository'`.

Откройте http://127.0.0.1:5174/repository/. Для корневого адреса или своего домена оставьте `NEXT_PUBLIC_BASE_PATH` пустым. Путь задаётся **при сборке**; после смены адреса сайт нужно пересобрать.

При ручной публикации переносите **всё содержимое `out/`**, включая `.nojekyll`, в выбранную папку/ветку Pages. Исходная папка `app/` сама по себе для раздачи не подходит.

## Обновление содержимого

- `lib/content.ts` — тексты RU/EN, контакты, порядок и категории работ, тон галереи.
- `public/works/` — фотографии. Пути в `lib/content.ts` оставляйте в формате `/works/file.jpg`: префикс репозитория добавляется автоматически.
- `app/globals.css` и `components/*.css` — оформление.

После изменений выполните новую сборку или отправьте изменения в основную ветку, если настроен workflow.

Официальная документация: [статический экспорт Next.js](https://nextjs.org/docs/app/guides/static-exports), [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).
