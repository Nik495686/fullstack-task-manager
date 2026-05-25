from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from . import views

router = DefaultRouter()
router.register('lists', views.TodoListViewSet, basename='todolist')
router.register('items', views.TodoItemViewSet, basename='todoitem')
router.register('tags', views.TagViewSet, basename='tag')

urlpatterns = [
    path('', include(router.urls)),
    path('auth/register/', views.RegisterView.as_view(), name='register'),
    path('auth/login/', TokenObtainPairView.as_view(), name='token_obtain'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/me/', views.MeView.as_view(), name='me'),
    path('lists/<int:item_pk>/items/<int:pk>/subtasks/', 
         views.SubTaskViewSet.as_view({'get': 'list', 'post': 'create'}), 
         name='subtask-list'),
    path('items/<int:item_pk>/subtasks/', 
         views.SubTaskViewSet.as_view({'get': 'list', 'post': 'create'}), 
         name='subtask-list2'),
    path('items/<int:item_pk>/subtasks/<int:pk>/', 
         views.SubTaskViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}), 
         name='subtask-detail'),
    path('items/<int:item_pk>/subtasks/<int:pk>/toggle/', 
         views.SubTaskViewSet.as_view({'post': 'toggle'}), 
         name='subtask-toggle'),
]
