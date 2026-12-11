from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth.models import User

from products.models import Product
from orders.models import Order
from .models import Payment


class PaymentsAPITestCase(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="paymentuser",
            password="Test@12345"
        )

        self.client.force_authenticate(user=self.user)

        self.product = Product.objects.create(
            name="Test Laptop",
            description="Payment test product",
            price=50000,
            stock=10
        )

        self.order = Order.objects.create(
            user=self.user,
            total_amount=50000
        )

    def test_successful_payment(self):
        data = {
            "order_id": self.order.id,
            "payment_method": "UPI"
        }

        response = self.client.post(
            '/api/payments/make-payment/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.order.refresh_from_db()

        self.assertEqual(self.order.status, 'Confirmed')

        self.assertEqual(
            Payment.objects.filter(
                order=self.order,
                status='Success'
            ).count(),
            1
        )

    def test_duplicate_payment(self):
        Payment.objects.create(
            user=self.user,
            order=self.order,
            amount=self.order.total_amount,
            payment_method='UPI',
            status='Success',
            transaction_id='TEST-TRANSACTION-001'
        )

        response = self.client.post(
            '/api/payments/make-payment/',
            {
                "order_id": self.order.id,
                "payment_method": "UPI"
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_payment_for_cancelled_order(self):
        self.order.status = 'Cancelled'
        self.order.save()

        response = self.client.post(
            '/api/payments/make-payment/',
            {
                "order_id": self.order.id,
                "payment_method": "UPI"
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_invalid_payment_method(self):
        response = self.client.post(
            '/api/payments/make-payment/',
            {
                "order_id": self.order.id,
                "payment_method": "Bitcoin"
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_payment_history(self):
        response = self.client.get(
            '/api/payments/history/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )