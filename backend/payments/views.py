import uuid

from django.db import transaction

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from orders.models import Order
from .models import Payment
from .serializers import PaymentSerializer


# Make Payment API
@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def make_payment(request):

    order_id = request.data.get('order_id')
    payment_method = request.data.get('payment_method')

    if not order_id or not payment_method:
        return Response(
            {"error": "Order ID and payment method are required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if payment_method not in ['UPI', 'Card', 'Net Banking', 'COD']:
        return Response(
            {"error": "Invalid payment method"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        order = Order.objects.select_for_update().get(
            id=order_id,
            user=request.user
        )

    except Order.DoesNotExist:
        return Response(
            {"error": "Order not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    if order.status == 'Cancelled':
        return Response(
            {"error": "Cannot pay for a cancelled order"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if order.status != 'Pending':
        return Response(
            {"error": "Payment is not allowed for this order"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if Payment.objects.filter(
        order=order,
        status='Success'
    ).exists():

        return Response(
            {"error": "Payment already completed"},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Reuse an existing pending payment if available
    payment = Payment.objects.filter(
        order=order,
        status='Pending'
    ).first()

    if payment:
        payment.payment_method = payment_method
        payment.save(update_fields=['payment_method'])

    else:
        payment = Payment.objects.create(
            user=request.user,
            order=order,
            amount=order.total_amount,
            payment_method=payment_method,
            status='Pending',
            transaction_id=str(uuid.uuid4())
        )

    # Cash on Delivery
    if payment_method == 'COD':

        order.status = 'Confirmed'
        order.save(update_fields=['status'])

        message = "Order confirmed. Payment will be collected on delivery."

    else:

        # Online payment remains pending until verified
        # by a real payment gateway.
        message = (
            "Payment is pending. Complete payment through "
            "a verified payment gateway."
        )

    serializer = PaymentSerializer(payment)

    return Response(
        {
            "message": message,
            "payment": serializer.data,
            "order_status": order.status
        },
        status=status.HTTP_200_OK
    )


# Payment History API
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payment_history(request):

    payments = Payment.objects.filter(
        user=request.user
    ).order_by('-created_at')

    serializer = PaymentSerializer(
        payments,
        many=True
    )

    return Response({
        "message": "Payment history fetched successfully",
        "payments": serializer.data
    })