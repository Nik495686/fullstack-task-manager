from django.db import models
from users.models import User


class Priority(models.TextChoices):
    LOW = 'low', 'Low'
    MEDIUM = 'medium', 'Medium'
    HIGH = 'high', 'High'
    URGENT = 'urgent', 'Urgent'


class Status(models.TextChoices):
    TODO = 'todo', 'To Do'
    IN_PROGRESS = 'in_progress', 'In Progress'
    ON_HOLD = 'on_hold', 'On Hold'
    DONE = 'done', 'Done'


class TodoListManager(models.Manager):
    def for_user(self, user):
        return self.get_queryset().filter(owner=user)


class TodoList(models.Model):
    title = models.CharField(max_length=100)
    owner = models.ForeignKey(User, models.CASCADE, related_name='todo_lists')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = TodoListManager()

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class Tag(models.Model):
    name = models.CharField(max_length=50)
    color = models.CharField(max_length=7, default='#6366f1')
    owner = models.ForeignKey(User, models.CASCADE, related_name='tags')

    class Meta:
        unique_together = ['name', 'owner']

    def __str__(self):
        return self.name


class TodoItem(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    due_date = models.DateTimeField(null=True, blank=True)
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.MEDIUM)
    status = models.CharField(max_length=15, choices=Status.choices, default=Status.TODO)
    completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    position = models.PositiveIntegerField(default=0)

    todo_list = models.ForeignKey(TodoList, models.CASCADE, related_name='items')
    tags = models.ManyToManyField(Tag, blank=True, related_name='items')

    class Meta:
        ordering = ['position', '-created_at']

    def __str__(self):
        return self.title


class SubTask(models.Model):
    title = models.CharField(max_length=200)
    completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    position = models.PositiveIntegerField(default=0)
    todo_item = models.ForeignKey(TodoItem, models.CASCADE, related_name='subtasks')

    class Meta:
        ordering = ['position', 'created_at']

    def __str__(self):
        return self.title
