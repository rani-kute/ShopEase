from django.urls import path
from . import views

urlpatterns = [
    path('products/', views.product_list, name='product_list'),
    path('products/<int:pk>/', views.product_detail, name='product_detail'),
    path('products/search/', views.ProductSearchView.as_view(), name='product_search'),
    path('products/filter/', views.ProductPriceFilterView.as_view(), name='product_filter'),
    path('categories/', views.category_list, name='category_list'),
]