from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from django.contrib.auth import authenticate
from django.contrib.auth.models import User

from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import RegisterSerializer


# User Registration with Automatic Login
@api_view(['POST'])
def register_user(request):

    serializer = RegisterSerializer(data=request.data)

    if serializer.is_valid():

        user = serializer.save()

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Registration successful",
                "username": user.username,
                "email": user.email,
                "name": user.first_name,
                "access": str(refresh.access_token),
                "refresh": str(refresh)
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# User Login using Email and Password
@api_view(['POST'])
def login_user(request):

    email = request.data.get('email')
    password = request.data.get('password')

    if not email or not password:
        return Response(
            {"error": "Email and password are required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        user_obj = User.objects.get(email__iexact=email)

    except User.DoesNotExist:
        return Response(
            {"error": "Invalid email or password"},
            status=status.HTTP_401_UNAUTHORIZED
        )

    user = authenticate(
        username=user_obj.username,
        password=password
    )

    if user is not None:

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Login successful",
                "username": user.username,
                "email": user.email,
                "name": user.first_name,
                "access": str(refresh.access_token),
                "refresh": str(refresh)
            },
            status=status.HTTP_200_OK
        )

    return Response(
        {"error": "Invalid email or password"},
        status=status.HTTP_401_UNAUTHORIZED
    )


# User Profile
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_profile(request):

    return Response(
        {
            "username": request.user.username,
            "email": request.user.email,
            "name": request.user.first_name
        },
        status=status.HTTP_200_OK
    )