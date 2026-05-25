from rest_framework import viewsets, generics, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response # type: ignore
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q

from tasks.models import TodoList, TodoItem, SubTask, Tag
from .serializers import (
    TodoListSerializer, TodoListDetailSerializer,
    TodoItemSerializer, SubTaskSerializer,
    TagSerializer, RegisterSerializer, UserSerializer
)


class RegisterView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'user': UserSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }, status=status.HTTP_201_CREATED)


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class TagViewSet(viewsets.ModelViewSet):
    serializer_class = TagSerializer

    def get_queryset(self):
        return Tag.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class TodoListViewSet(viewsets.ModelViewSet):
    filter_backends = [filters.SearchFilter]
    search_fields = ['title']

    def get_queryset(self):
        return TodoList.objects.for_user(self.request.user)

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return TodoListDetailSerializer
        return TodoListSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['get'])
    def items(self, request, pk=None):
        todo_list = self.get_object()
        qs = todo_list.items.all()

        priority = request.query_params.get('priority')
        status_filter = request.query_params.get('status')
        completed = request.query_params.get('completed')
        search = request.query_params.get('search')

        if priority:
            qs = qs.filter(priority=priority)
        if status_filter:
            qs = qs.filter(status=status_filter)
        if completed is not None:
            qs = qs.filter(completed=completed.lower() == 'true')
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(description__icontains=search))

        serializer = TodoItemSerializer(qs, many=True)
        return Response(serializer.data)


class TodoItemViewSet(viewsets.ModelViewSet):
    serializer_class = TodoItemSerializer

    def get_queryset(self):
        return TodoItem.objects.filter(todo_list__owner=self.request.user)

    @action(detail=True, methods=['post'])
    def toggle(self, request, pk=None):
        item = self.get_object()
        item.completed = not item.completed
        if item.completed:
            from django.utils import timezone
            item.completed_at = timezone.now()
            item.status = 'done'
        else:
            item.completed_at = None
            item.status = 'todo'
        item.save()
        return Response(TodoItemSerializer(item).data)

    @action(detail=True, methods=['post'])
    def reorder(self, request, pk=None):
        item = self.get_object()
        new_position = request.data.get('position', 0)
        item.position = new_position
        item.save()
        return Response({'status': 'ok'})


class SubTaskViewSet(viewsets.ModelViewSet):
    serializer_class = SubTaskSerializer

    def get_queryset(self):
        return SubTask.objects.filter(
            todo_item__todo_list__owner=self.request.user
        )

    def get_todo_item(self):
        item_pk = self.kwargs.get('item_pk')
        return TodoItem.objects.get(pk=item_pk, todo_list__owner=self.request.user)

    def perform_create(self, serializer):
        todo_item = self.get_todo_item()
        serializer.save(todo_item=todo_item)

    def get_queryset(self):
        item_pk = self.kwargs.get('item_pk')
        return SubTask.objects.filter(
            todo_item_id=item_pk,
            todo_item__todo_list__owner=self.request.user
        )

    @action(detail=True, methods=['post'])
    def toggle(self, request, pk=None, item_pk=None):
        subtask = self.get_object()
        subtask.completed = not subtask.completed
        subtask.save()
        return Response(SubTaskSerializer(subtask).data)
