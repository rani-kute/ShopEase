from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Wishlist
from .serializers import WishlistSerializer
from products.models import Product


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_to_wishlist(request):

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

    wishlist, created = Wishlist.objects.get_or_create(
        user=request.user,
        product=product
    )

    if not created:
        return Response(
            {"message": "Product already in wishlist"}
        )

    return Response(
        {
            "message": "Product added to wishlist",
            "wishlist": WishlistSerializer(wishlist).data
        },
        status=status.HTTP_201_CREATED
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def view_wishlist(request):

    wishlist = Wishlist.objects.filter(
        user=request.user
    )

    serializer = WishlistSerializer(
        wishlist,
        many=True
    )

    return Response({
        "message": "Wishlist fetched successfully",
        "wishlist": serializer.data
    })


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_from_wishlist(request, item_id):

    try:
        wishlist = Wishlist.objects.get(
            id=item_id,
            user=request.user
        )
    except Wishlist.DoesNotExist:
        return Response(
            {"error": "Wishlist item not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    wishlist.delete()

    return Response({
        "message": "Product removed from wishlist"
    })