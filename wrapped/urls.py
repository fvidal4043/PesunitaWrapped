from django.urls import path

from . import views

app_name = 'wrapped'

urlpatterns = [
    path('', views.wrapped_home, name='home'),
    path('lock/', views.wrapped_lock, name='lock'),
    path('timer-unlock/', views.timer_unlock, name='timer_unlock'),
]
