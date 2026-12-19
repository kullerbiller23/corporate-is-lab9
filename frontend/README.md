# Фронтенд магазина (лабораторная №8)

React 19 + TypeScript 7 + Vite 8. Каталог, карточка товара и отзывы используют контракт API из OpenAPI-схемы Django.

## Запуск

Из корня репозитория:

```powershell
docker compose up -d
```

Vite: <http://localhost:5173/>. Запросы `/api` и `/media` проксируются на `web:8000`, `changeOrigin: false` — Django видит `Host: localhost:5173`.

Локально без Docker (backend должен быть доступен на `http://127.0.0.1:8000`):

```powershell
npm ci
npm run dev
```

## Скрипты

```powershell
npm run api:types   # http://localhost:8000/api/schema/ → src/api/schema.d.ts
npm run typecheck   # tsc -b
npm run lint        # oxlint
npm test            # vitest run
npm run build       # tsc -b && vite build
```

`openapi-typescript` запускается через `npx --yes openapi-typescript@7.13.0`: его peer-диапазон ограничен TypeScript 5, а здесь TypeScript 7, поэтому в devDependencies его не ставим. Сгенерированный `src/api/schema.d.ts` коммитится.

## Структура

- `src/api/client.ts` — типизированный `openapi-fetch`-клиент, типы из схемы, `ApiError`;
- `src/api/queries.ts` — `queryOptions` для категорий, списка, товара, отзывов и подсказки при опечатке;
- `src/queryClient.ts` — общий кэш TanStack Query (`staleTime` 30 секунд, до двух повторов только для 5xx/сетевых ошибок, не для 4xx);
- `src/lib/catalogParams.ts` — разбор адреса в валидные параметры API;
- `src/router.tsx` — React Router 8 в режиме данных: `createBrowserRouter`, загрузчики, `ErrorBoundary`, `HydrateFallback`;
- `src/routes/` — `RootLayout`, `CatalogPage`, `ProductPage`, `RouteError` («Не найдено» для 404 товара), `NotFoundPage`;
- `src/components/` — `CategoryNav`, `Filters`, `ProductCard`, `Pagination`, `ProductGridSkeleton`, `Breadcrumbs`, `Reviews`; `ProductList.tsx` — переписанный пример из ревью кода ассистента.
- `src/test/` — типизированные фикстуры, MSW 3 (`onUnhandledFrame: 'error'`), setup и `renderRoute` с `createMemoryRouter`.

## Особенности поведения

- Состояние каталога — в адресе: `q`, `category`, `price_min`, `price_max`, `in_stock`, `on_sale`, `ordering`, `page`; неизвестные значения не уходят в API.
- Поиск и оба поля цены используют общий debounce 300 мс в обработчике ввода; смена сортировки сбрасывает страницу.
- Загрузчики каталога прогревают кэш через `prefetchQuery`, поэтому страница показывает `HydrateFallback`/заготовки; карточка товара использует `ensureQueryData` и `useSuspenseQuery`. Наведение/фокус на название товара заранее подгружает карточку (`prefetchQuery`).
- Ошибка списка показывает текст ошибки и кнопку «Повторить»; 404 товара обрабатывает `RouteError`.
- Если поиск ничего не нашёл, запрашивается `GET /api/catalog/suggest/?q=…` и показывается ссылка «Возможно, вы искали: …».
- Хлебные крошки на странице товара строят цепочку категорий из уже закэшированного `categoriesQuery`.
- `ReactQueryDevtools` — только для разработки (в production-сборку не попадает).

## Тесты

```powershell
npm test
```

11 тестов: 7 базовых из методички (параметры URL, дерево категорий, каталог: выдача, фильтры, сортировка, ошибка), подсказка при пустом поиске, debounce цены (один запрос после паузы), хлебные крошки и тест переписанного `ProductList` с MSW.

Исходная задача ревью и разбор 14 проблем — в [CODE_REVIEW.md](CODE_REVIEW.md).

## Лабораторная №9: JWT, корзина, заказы и менеджер

Демо-пользователи dev-базы: `buyer` / `buyer12345`, `manager` / `manager12345`.

### Что появилось

- `src/auth/tokens.ts` — access/refresh в localStorage; `src/api/client.ts` — auth-middleware: подстановка Bearer, одно общее обновление при 401, повтор исходного запроса (с сохранённой до отправки копией `Request`), обработка `detail`/полей/массивов DRF в `ApiError`.
- `src/auth/session.ts` — `meQuery`, `login` (переносит гостевую корзину через `POST /api/cart/merge/`), `register`, `logout`, `requireUser`/`requireManager` для загрузчиков; `src/router.tsx` защищает `/checkout`, `/orders`, `/orders/:id`, `/manager/orders` (раздел менеджера — lazy).
- `src/cart/guestCart.ts` — корзина гостя в `localStorage` через `useSyncExternalStore`; `src/cart/useCart.ts` — единый хук гостя/пользователя с оптимистичным PATCH количества, откатом и `invalidateQueries` в `onSettled`. `src/cart/useSetQuantity.ts` — исправленный хук из ревью.
- `src/orders/CheckoutPage.tsx`, `src/auth/LoginPage.tsx`, `RegisterPage.tsx` — React Hook Form + Zod и раскладка серверных ошибок (`src/lib/serverErrors.ts`).
- `src/orders/OrdersPage.tsx`, `OrderPage.tsx` — «Мои заказы», карточка с историей, отмена по `can_cancel`, номер страницы из адреса; `src/manager/ManagerOrdersPage.tsx` — фильтр по статусу, пагинация, действия по `allowed_transitions` с модальным `ManagerActionDialog` (фокус, Escape, возврат фокуса, обязательный комментарий для отмены).
- `src/components/ReviewForm.tsx`, `StarRating.tsx` — отзыв с клавиатурно-доступной оценкой 1–5★ на RHF + Zod, показ серверной ошибки-списка над формой, инвалидация отзывов и товара.
- `src/components/Pagination.tsx` принимает `basePath`; `OrdersPage` и `ManagerOrdersPage` используют `keepPreviousData`.
- `HOOK_REVIEW.md` — 11 проблем исходного хука; `src/test/...` новые тесты client/session/checkoutSchema.

### Проверки

```powershell
npm run typecheck
npm run lint
npm test        # 29 тестов
npx playwright install chromium   # один раз
npm run e2e     # 3 e2e, нужен запущенный docker compose up -d
```

Vitest: 29 тестов. Playwright: 3 сценария (гость→корзина→вход buyer→checkout; manager подтверждает заказ через модальное окно с проверкой фокуса/Escape; buyer получает «Нет доступа» в `/manager/orders`). E2E меняют данные dev-базы.
