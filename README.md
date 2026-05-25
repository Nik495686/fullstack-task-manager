# TodoApp — Django REST + Vite React TypeScript

Полноценное приложение управления задачами с расширенным функционалом.

## Стек

| Часть | Технологии |
|-------|-----------|
| Backend | Django 5, Django REST Framework, SimpleJWT, django-cors-headers |
| Frontend | Vite, React 19, TypeScript, React Router, Axios |
| База данных | SQLite (dev), легко меняется на PostgreSQL |

## Функционал

- **Аутентификация** — регистрация, вход, JWT токены (access + refresh)
- **Списки задач** — создание, удаление, статистика выполнения
- **Задачи** с расширенными атрибутами:
  - Приоритет: Low / Medium / High / Urgent
  - Статус: To Do / In Progress / On Hold / Done
  - Дедлайн с подсветкой просроченных
  - Описание
- **Подзадачи** — чеклисты внутри каждой задачи
- **Теги** — цветные метки для задач
- **Фильтрация** по приоритету, статусу, скрытие выполненных
- **Дашборд** со статистикой (списки, задачи, выполнено, %)

## Запуск

### Backend

```bash
cd backend
pip install django djangorestframework django-cors-headers djangorestframework-simplejwt django-allauth django-filter
python manage.py migrate
python manage.py createsuperuser  # опционально
python manage.py runserver
```

API доступно на: http://localhost:8000/api/

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Приложение доступно на: http://localhost:5173/

## API Endpoints

| Метод | URL | Описание |
|-------|-----|----------|
| POST | /api/auth/register/ | Регистрация |
| POST | /api/auth/login/ | Вход (получить токены) |
| POST | /api/auth/refresh/ | Обновить access токен |
| GET | /api/auth/me/ | Текущий пользователь |
| GET/POST | /api/lists/ | Списки задач |
| GET/PATCH/DELETE | /api/lists/{id}/ | Конкретный список |
| GET | /api/lists/{id}/items/ | Задачи списка (с фильтрами) |
| GET/POST | /api/items/ | Все задачи |
| GET/PATCH/DELETE | /api/items/{id}/ | Конкретная задача |
| POST | /api/items/{id}/toggle/ | Отметить выполненной |
| GET/POST | /api/items/{id}/subtasks/ | Подзадачи |
| POST | /api/items/{id}/subtasks/{sub_id}/toggle/ | Отметить подзадачу |
| GET/POST | /api/tags/ | Теги |

## Структура проекта

```
todo-app/
├── backend/
│   ├── todo/           # Настройки Django
│   ├── tasks/          # Модели: TodoList, TodoItem, SubTask, Tag
│   ├── api/            # Сериализаторы, вьюхи, URL
│   └── users/          # Кастомная модель пользователя
└── frontend/
    └── src/
        ├── api/        # Axios клиент с JWT
        ├── context/    # AuthContext
        ├── pages/      # AuthPage, DashboardPage, ListPage
        └── types/      # TypeScript типы
```

## Модели данных

### TodoItem
- `title`, `description`
- `priority`: low | medium | high | urgent
- `status`: todo | in_progress | on_hold | done
- `completed`, `completed_at`
- `due_date`
- `tags` (ManyToMany)
- `subtasks` (reverse FK)

### SubTask
- `title`, `completed`, `position`
- `todo_item` (ForeignKey)

### Tag
- `name`, `color`, `owner`
