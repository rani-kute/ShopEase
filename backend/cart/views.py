from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Cart, CartItem
from .serializers import CartSerializer
from products.models import Product


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def cart_detail(request):

    cart, created = Cart.objects.get_or_create(
        user=request.user
    )

    serializer = CartSerializer(cart)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_to_cart(request):

    product_id = request.data.get('product_id')
    quantity = request.data.get('quantity', 1)

    if not product_id:
        return Response(
            {"error": "Product ID is required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        product_id = int(product_id)
        quantity = int(quantity)

        if quantity <= 0:
            return Response(
                {"error": "Quantity must be greater than zero"},
                status=status.HTTP_400_BAD_REQUEST
            )

        product = Product.objects.get(id=product_id)

    except (ValueError, TypeError):
        return Response(
            {"error": "Invalid product ID or quantity"},
            status=status.HTTP_400_BAD_REQUEST
        )

    except Product.DoesNotExist:
        return Response(
            {"error": "Product not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    cart, created = Cart.objects.get_or_create(
        user=request.user
    )

    item = CartItem.objects.filter(
        cart=cart,
        product=product
    ).first()

    existing_quantity = item.quantity if item else 0

    if existing_quantity + quantity > product.stock:
        return Response(
            {"error": "Requested quantity exceeds available stock"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if item:
        item.quantity += quantity
        item.save()
    else:
        CartItem.objects.create(
            cart=cart,
            product=product,
            quantity=quantity
        )

    return Response(
        {
            "message": "Product added to cart successfully",
            "cart": CartSerializer(cart).data
        },
        status=status.HTTP_201_CREATED
    )


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_from_cart(request, item_id):

    try:
        cart = Cart.objects.get(user=request.user)

        item = CartItem.objects.get(
            id=item_id,
            cart=cart
        )

        item.delete()

        return Response({
            "message": "Product removed from cart successfully"
        })

    except Cart.DoesNotExist:
        return Response(
            {"error": "Cart not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    except CartItem.DoesNotExist:
        return Response(
            {"error": "Cart item not found"},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_cart_quantity(request, item_id):

    try:
        cart = Cart.objects.get(user=request.user)

        item = CartItem.objects.get(
            id=item_id,
            cart=cart
        )

        quantity = int(request.data.get('quantity', 1))

        if quantity <= 0:
            return Response(
                {"error": "Quantity must be greater than zero"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if quantity > item.product.stock:
            return Response(
                {"error": "Requested quantity exceeds available stock"},
                status=status.HTTP_400_BAD_REQUEST
            )

        item.quantity = quantity
        item.save()

        return Response({
            "message": "Cart quantity updated successfully",
            "item_id": item.id,
            "quantity": item.quantity
        })

    except Cart.DoesNotExist:
        return Response(
            {"error": "Cart not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    except CartItem.DoesNotExist:
        return Response(
            {"error": "Cart item not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    except (ValueError, TypeError):
        return Response(
            {"error": "Invalid quantity"},
            status=status.HTTP_400_BAD_REQUEST
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def cart_total(request):

    try:
        cart = Cart.objects.get(user=request.user)

    except Cart.DoesNotExist:
        return Response({
            "total_items": 0,
            "total_price": "0.00"
        })

    items = cart.items.select_related('product').all()

    total_items = 0
    total_price = 0

    for item in items:
        total_items += item.quantity
        total_price += item.product.price * item.quantity

    return Response({
        "total_items": total_items,
        "total_price": str(total_price)
    })