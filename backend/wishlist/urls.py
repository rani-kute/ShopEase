from django.urls import path
from . import views

urlpatterns = [
    path('add/', views.add_to_wishlist, name='add_to_wishlist'),
    path('', views.view_wishlist, name='view_wishlist'),
    path('remove/<int:item_id>/', views.remove_from_wishlist, name='remove_from_wishlist'),
]