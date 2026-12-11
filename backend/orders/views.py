from django.db import transaction
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Order, OrderItem
from .serializers import OrderSerializer
from cart.models import Cart


# Place Order API
@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def place_order(request):

    try:
        cart = Cart.objects.get(user=request.user)

    except Cart.DoesNotExist:
        return Response(
            {"error": "Cart not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    cart_items = list(
        cart.items.select_related('product').all()
    )

    if not cart_items:
        return Response(
            {"error": "Your cart is empty"},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check product stock
    for item in cart_items:

        if item.quantity <= 0:
            return Response(
                {"error": "Invalid product quantity"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if item.quantity > item.product.stock:
            return Response(
                {
                    "error": f"Insufficient stock for {item.product.name}"
                },
                status=status.HTTP_400_BAD_REQUEST
            )

    # Calculate total amount
    total_amount = sum(
        item.product.price * item.quantity
        for item in cart_items
    )

    # Create order
    order = Order.objects.create(
        user=request.user,
        total_amount=total_amount
    )

    # Create order items and update stock
    for item in cart_items:

        OrderItem.objects.create(
            order=order,
            product=item.product,
            quantity=item.quantity,
            price=item.product.price
        )

        item.product.stock -= item.quantity
        item.product.save(update_fields=['stock'])

        item.delete()

    serializer = OrderSerializer(order)

    return Response(
        {
            "message": "Order placed successfully",
            "order": serializer.data
        },
        status=status.HTTP_201_CREATED
    )


# View My Orders API
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_orders(request):

    orders = Order.objects.filter(
        user=request.user
    ).order_by('-created_at')

    serializer = OrderSerializer(
        orders, many=True
    )

    return Response({
        "message": "Orders fetched successfully",
        "orders": serializer.data
    })


# Order Detail API
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_detail(request, order_id):

    try:
        order = Order.objects.get(
            id=order_id,
            user=request.user
        )

        serializer = OrderSerializer(order)
        return Response(serializer.data)

    except Order.DoesNotExist:
        return Response(
            {"error": "Order not found"},
            status=status.HTTP_404_NOT_FOUND
        )


# Cancel Order API
@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def cancel_order(request, order_id):

    try:
        order = Order.objects.get(
            id=order_id,
            user=request.user
        )

    except Order.DoesNotExist:
        return Response(
            {"error": "Order not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check order status
    if order.status != 'Pending':
        return Response(
            {"error": "Only pending orders can be cancelled"},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Prevent cancellation of successfully paid orders
    if order.payments.filter(status='Success').exists():
        return Response(
            {
                "error": "This order has already been paid. Refund is required before cancellation."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # Restore product stock
    for item in order.items.select_related('product').all():

        product = item.product
        product.stock += item.quantity

        product.save(update_fields=['stock'])

    # Update order status
    order.status = 'Cancelled'
    order.save(update_fields=['status'])

    return Response({
        "message": "Order cancelled successfully",
        "order": OrderSerializer(order).data
    })