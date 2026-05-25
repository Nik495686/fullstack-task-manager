from rest_framework import serializers
from tasks.models import TodoList, TodoItem, SubTask, Tag
from users.models import User
from django.contrib.auth import authenticate
from django.utils import timezone


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password2']

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError('Passwords do not match')
        return data

    def create(self, validated_data):
        validated_data.pop('password2')
        return User.objects.create_user(**validated_data)


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name', 'color']


class SubTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubTask
        fields = ['id', 'title', 'completed', 'position', 'created_at']
        read_only_fields = ['created_at']


class TodoItemSerializer(serializers.ModelSerializer):
    subtasks = SubTaskSerializer(many=True, read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    tag_ids = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Tag.objects.all(), source='tags', write_only=True, required=False
    )
    subtasks_count = serializers.SerializerMethodField()
    subtasks_done = serializers.SerializerMethodField()

    class Meta:
        model = TodoItem
        fields = [
            'id', 'title', 'description', 'created_at', 'updated_at',
            'due_date', 'priority', 'status', 'completed', 'completed_at',
            'position', 'todo_list', 'tags', 'tag_ids', 'subtasks',
            'subtasks_count', 'subtasks_done',
        ]
        read_only_fields = ['created_at', 'updated_at', 'completed_at']

    def get_subtasks_count(self, obj):
        return obj.subtasks.count()

    def get_subtasks_done(self, obj):
        return obj.subtasks.filter(completed=True).count()

    def update(self, instance, validated_data):
        if 'completed' in validated_data:
            if validated_data['completed'] and not instance.completed:
                validated_data['completed_at'] = timezone.now()
                validated_data['status'] = 'done'
            elif not validated_data['completed']:
                validated_data['completed_at'] = None
                if instance.status == 'done':
                    validated_data['status'] = 'todo'
        return super().update(instance, validated_data)


class TodoListSerializer(serializers.ModelSerializer):
    items_count = serializers.SerializerMethodField()
    done_count = serializers.SerializerMethodField()

    class Meta:
        model = TodoList
        fields = ['id', 'title', 'created_at', 'updated_at', 'items_count', 'done_count']
        read_only_fields = ['created_at', 'updated_at']

    def get_items_count(self, obj):
        return obj.items.count()

    def get_done_count(self, obj):
        return obj.items.filter(completed=True).count()


class TodoListDetailSerializer(TodoListSerializer):
    items = TodoItemSerializer(many=True, read_only=True)

    class Meta(TodoListSerializer.Meta):
        fields = TodoListSerializer.Meta.fields + ['items']
