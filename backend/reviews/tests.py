from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth.models import User

from products.models import Product
from .models import Review


class ReviewsAPITestCase(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="reviewuser",
            password="Test@12345"
        )

        self.client.force_authenticate(user=self.user)

        self.product = Product.objects.create(
            name="Test Smartphone",
            description="Test product",
            price=25000,
            stock=10
        )

    # Test 1: Add Review
    def test_add_review(self):
        response = self.client.post(
            '/api/reviews/add/',
            {
                "product_id": self.product.id,
                "rating": 5,
                "comment": "Excellent product"
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(Review.objects.count(), 1)

    # Test 2: View Product Reviews
    def test_view_product_reviews(self):
        Review.objects.create(
            user=self.user,
            product=self.product,
            rating=5,
            comment="Very good product"
        )

        response = self.client.get(
            f'/api/reviews/product/{self.product.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    # Test 3: Update Review
    def test_update_review(self):
        review = Review.objects.create(
            user=self.user,
            product=self.product,
            rating=4,
            comment="Good product"
        )

        response = self.client.patch(
            f'/api/reviews/update/{review.id}/',
            {
                "rating": 5,
                "comment": "Excellent product"
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        review.refresh_from_db()

        self.assertEqual(review.rating, 5)

    # Test 4: Delete Review
    def test_delete_review(self):
        review = Review.objects.create(
            user=self.user,
            product=self.product,
            rating=4,
            comment="Good product"
        )

        response = self.client.delete(
            f'/api/reviews/delete/{review.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertEqual(Review.objects.count(), 0)

    # Test 5: Invalid Rating
    def test_invalid_rating(self):
        response = self.client.post(
            '/api/reviews/add/',
            {
                "product_id": self.product.id,
                "rating": 6,
                "comment": "Invalid rating"
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )