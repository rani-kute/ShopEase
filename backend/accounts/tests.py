from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status

from django.contrib.auth.models import User


class AccountsAPITestCase(TestCase):

    def setUp(self):
        self.client = APIClient()

    def test_user_registration(self):
        data = {
            "username": "testuser",
            "email": "test@gmail.com",
            "password": "Test@12345"
        }

        response = self.client.post(
            '/api/accounts/register/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

    def test_duplicate_username(self):
        User.objects.create_user(
            username="testuser",
            email="first@gmail.com",
            password="Test@12345"
        )

        data = {
            "username": "testuser",
            "email": "second@gmail.com",
            "password": "Test@12345"
        }

        response = self.client.post(
            '/api/accounts/register/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_user_login(self):
        User.objects.create_user(
            username="testuser",
            email="test@gmail.com",
            password="Test@12345"
        )

        data = {
            "username": "testuser",
            "password": "Test@12345"
        }

        response = self.client.post(
            '/api/accounts/login/',
            data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertIn('access', response.data)

    def test_profile_without_token(self):
        response = self.client.get(
            '/api/accounts/profile/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )