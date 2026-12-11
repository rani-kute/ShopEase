from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth.models import User

from products.models import Product
from cart.models import Cart, CartItem
from .models import Order


class OrdersAPITestCase(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="orderuser",
            password="Test@12345"
        )

        self.client.force_authenticate(user=self.user)

        self.product = Product.objects.create(
            name="Test Mobile",
            description="Test product",
            price=20000,
            stock=10
        )

        self.cart = Cart.objects.create(
            user=self.user
        )

    def test_place_order(self):
        CartItem.objects.create(
            cart=self.cart,
            product=self.product,
            quantity=2
        )

        response = self.client.post(
            '/api/orders/place/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(Order.objects.count(), 1)

        self.product.refresh_from_db()

        self.assertEqual(self.product.stock, 8)

    def test_place_order_with_empty_cart(self):
        response = self.client.post(
            '/api/orders/place/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_my_orders(self):
        response = self.client.get(
            '/api/orders/my-orders/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    def test_order_detail(self):
        order = Order.objects.create(
            user=self.user,
            total_amount=20000
        )

        response = self.client.get(
            f'/api/orders/{order.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    def test_order_not_found(self):
        response = self.client.get(
            '/api/orders/9999/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND
        )