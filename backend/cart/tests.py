from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth.models import User

from products.models import Product
from .models import Cart, CartItem


class CartAPITestCase(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="cartuser",
            password="Test@12345"
        )

        self.client.force_authenticate(user=self.user)

        self.product = Product.objects.create(
            name="Test Laptop",
            description="Test product",
            price=50000,
            stock=10
        )

    def test_get_cart(self):
        response = self.client.get('/api/cart/')

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    def test_add_product_to_cart(self):
        data = {
            "product_id": self.product.id,
            "quantity": 2
        }

        response = self.client.post(
            '/api/cart/add/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(
            CartItem.objects.count(),
            1
        )

    def test_add_invalid_product(self):
        data = {
            "product_id": 9999,
            "quantity": 1
        }

        response = self.client.post(
            '/api/cart/add/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND
        )

    def test_add_quantity_greater_than_stock(self):
        data = {
            "product_id": self.product.id,
            "quantity": 20
        }

        response = self.client.post(
            '/api/cart/add/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )