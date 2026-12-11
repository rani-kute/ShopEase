from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status

from .models import Product, Category


class ProductAPITestCase(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.category = Category.objects.create(
            name="Electronics",
            description="Electronic products"
        )

        self.product = Product.objects.create(
            name="Laptop",
            description="Test laptop",
            price=50000,
            stock=10,
            category=self.category
        )

    def test_get_products(self):
        response = self.client.get('/api/products/')

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    def test_get_single_product(self):
        response = self.client.get(
            f'/api/products/{self.product.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    def test_create_product(self):
        data = {
            "name": "Mobile",
            "description": "Test mobile",
            "price": "20000",
            "stock": 5,
            "category": self.category.id
        }

        response = self.client.post(
            '/api/products/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

    def test_negative_price_validation(self):
        data = {
            "name": "Invalid Product",
            "description": "Test",
            "price": "-100",
            "stock": 5,
            "category": self.category.id
        }

        response = self.client.post(
            '/api/products/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )