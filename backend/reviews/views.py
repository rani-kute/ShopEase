from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Review
from .serializers import ReviewSerializer
from products.models import Product


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_review(request):

    product_id = request.data.get('product_id')

    if not product_id:
        return Response(
            {"error": "Product ID is required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return Response(
            {"error": "Product not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    if Review.objects.filter(
        user=request.user,
        product=product
    ).exists():
        return Response(
            {"error": "You have already reviewed this product"},
            status=status.HTTP_400_BAD_REQUEST
        )

    serializer = ReviewSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    serializer.save(
        user=request.user,
        product=product
    )

    return Response(
        {
            "message": "Review added successfully",
            "review": serializer.data
        },
        status=status.HTTP_201_CREATED
    )


@api_view(['GET'])
def product_reviews(request, product_id):

    reviews = Review.objects.filter(
        product_id=product_id
    ).select_related('user', 'product')

    serializer = ReviewSerializer(
        reviews,
        many=True
    )

    return Response({
        "message": "Reviews fetched successfully",
        "reviews": serializer.data
    })


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_review(request, review_id):

    try:
        review = Review.objects.get(
            id=review_id,
            user=request.user
        )
    except Review.DoesNotExist:
        return Response(
            {"error": "Review not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = ReviewSerializer(
        review,
        data=request.data,
        partial=request.method == 'PATCH'
    )

    serializer.is_valid(raise_exception=True)
    serializer.save()

    return Response({
        "message": "Review updated successfully",
        "review": serializer.data
    })


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_review(request, review_id):

    try:
        review = Review.objects.get(
            id=review_id,
            user=request.user
        )
    except Review.DoesNotExist:
        return Response(
            {"error": "Review not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    review.delete()

    return Response({
        "message": "Review deleted successfully"
    })