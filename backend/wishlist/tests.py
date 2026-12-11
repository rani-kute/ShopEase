from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth.models import User

from products.models import Product
from .models import Wishlist


class WishlistAPITestCase(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="wishlistuser",
            password="Test@12345"
        )

        self.client.force_authenticate(user=self.user)

        self.product = Product.objects.create(
            name="Test Headphones",
            description="Wireless headphones",
            price=2000,
            stock=10
        )

    # Test 1: Add product to wishlist
    def test_add_to_wishlist(self):
        response = self.client.post(
            '/api/wishlist/add/',
            {
                "product_id": self.product.id
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(Wishlist.objects.count(), 1)

    # Test 2: View wishlist
    def test_view_wishlist(self):
        Wishlist.objects.create(
            user=self.user,
            product=self.product
        )

        response = self.client.get('/api/wishlist/')

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    # Test 3: Duplicate wishlist item
    def test_duplicate_wishlist_item(self):
        Wishlist.objects.create(
            user=self.user,
            product=self.product
        )

        response = self.client.post(
            '/api/wishlist/add/',
            {
                "product_id": self.product.id
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertEqual(Wishlist.objects.count(), 1)

    # Test 4: Remove product from wishlist
    def test_remove_from_wishlist(self):
        item = Wishlist.objects.create(
            user=self.user,
            product=self.product
        )

        response = self.client.delete(
            f'/api/wishlist/remove/{item.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertEqual(Wishlist.objects.count(), 0)