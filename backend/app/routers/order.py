from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_artisan, require_customer
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product import Product
from app.models.artisan import Artisan
from app.models.user import User
from app.schemas.order import OrderCreate, OrderResponse


router = APIRouter(prefix="/orders", tags=["Orders"])

SELLER_TRANSITIONS = {
    "awaiting_acceptance": {"accepted", "cancelled"},
    "accepted": {"preparing", "cancelled"},
    "preparing": {"shipped", "cancelled"},
    "shipped": {"delivered"},
    "delivered": set(),
    "cancelled": set(),
}


def _order_payload(order: Order, db: Session) -> dict:
    item_rows = (
        db.query(OrderItem, Product, Artisan)
        .join(Product, Product.id == OrderItem.product_id)
        .join(Artisan, Artisan.id == Product.artisan_id)
        .filter(OrderItem.order_id == order.id)
        .all()
    )
    return {
        "id": order.id,
        "user_id": order.user_id,
        "total_amount": order.total_amount,
        "status": order.status,
        "is_demo": order.is_demo,
        "created_at": order.created_at,
        "shipping_name": order.shipping_name,
        "shipping_email": order.shipping_email,
        "shipping_phone": order.shipping_phone,
        "shipping_address": order.shipping_address,
        "shipping_city": order.shipping_city,
        "shipping_state": order.shipping_state,
        "shipping_pincode": order.shipping_pincode,
        "payment_method": order.payment_method,
        "items": [
            {
                "id": item.id,
                "product_id": product.id,
                "quantity": item.quantity,
                "price": item.price,
                "product_name": product.name,
                "seller_status": item.seller_status,
                "seller_name": artisan.business_name,
            }
            for item, product, artisan in item_rows
        ],
    }


@router.post("/", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer),
):
    quantities: dict[int, int] = defaultdict(int)
    for item in order_data.items:
        quantities[item.product_id] += item.quantity

    products: dict[int, Product] = {}
    for product_id, quantity in sorted(quantities.items()):
        product = (
            db.query(Product)
            .filter(Product.id == product_id, Product.is_active.is_(True))
            .with_for_update()
            .first()
        )
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {product_id} not found or inactive.")
        if product.stock < quantity and not product.is_demo:
            raise HTTPException(status_code=400, detail=f"Not enough stock for {product.name}.")
        products[product_id] = product

    demo_items = {pid for pid, product in products.items() if product.is_demo}
    if demo_items and len(demo_items) != len(products):
        raise HTTPException(
            status_code=400,
            detail="Place sample-catalogue items and real artisan products in separate orders.",
        )
    is_demo_order = bool(demo_items)

    if is_demo_order:
        if order_data.payment_method != "demo":
            raise HTTPException(status_code=400, detail="Sample catalogue items can only create demo requests.")
    else:
        if order_data.payment_method != "cod":
            raise HTTPException(status_code=400, detail="Only Cash on Delivery is currently available.")
        required_shipping = {
            "full name": order_data.shipping_name,
            "email": order_data.shipping_email,
            "phone": order_data.shipping_phone,
            "address": order_data.shipping_address,
            "city": order_data.shipping_city,
            "state": order_data.shipping_state,
            "PIN code": order_data.shipping_pincode,
        }
        missing = [label for label, value in required_shipping.items() if not value or not str(value).strip()]
        if missing:
            raise HTTPException(status_code=400, detail="Missing shipping details: " + ", ".join(missing) + ".")

        # A real order can only be placed against a currently verified,
        # enabled seller. Never fulfil against a rejected/suspended seller.
        artisan_ids = {product.artisan_id for product in products.values()}
        verified = {
            row.id
            for row in db.query(Artisan)
            .join(User, User.id == Artisan.user_id)
            .filter(
                Artisan.id.in_(artisan_ids),
                Artisan.verification_status == "verified",
                User.role == "artisan",
                User.is_active.is_(True),
            )
            .all()
        }
        if verified != artisan_ids:
            raise HTTPException(status_code=409, detail="One or more seller listings are no longer available.")

    total_amount = sum(products[pid].price * qty for pid, qty in quantities.items())
    order = Order(
        user_id=current_user.id,
        total_amount=total_amount,
        status="demo_request" if is_demo_order else "placed",
        is_demo=is_demo_order,
        shipping_name=order_data.shipping_name.strip() if order_data.shipping_name else None,
        shipping_email=order_data.shipping_email.strip().lower() if order_data.shipping_email else None,
        shipping_phone=order_data.shipping_phone.strip() if order_data.shipping_phone else None,
        shipping_address=order_data.shipping_address.strip() if order_data.shipping_address else None,
        shipping_city=order_data.shipping_city.strip() if order_data.shipping_city else None,
        shipping_state=order_data.shipping_state.strip() if order_data.shipping_state else None,
        shipping_pincode=order_data.shipping_pincode,
        payment_method=order_data.payment_method,
    )

    try:
        db.add(order)
        db.flush()
        for product_id, quantity in quantities.items():
            product = products[product_id]
            db.add(OrderItem(
                order_id=order.id,
                product_id=product.id,
                quantity=quantity,
                price=product.price,
                seller_status="demo_request" if product.is_demo else "awaiting_acceptance",
            ))
            if not product.is_demo:
                product.stock -= quantity
        db.commit()
        db.refresh(order)
    except Exception:
        db.rollback()
        raise

    return _order_payload(order, db)


@router.get("/", response_model=list[OrderResponse])
def get_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer),
):
    orders = db.query(Order).filter(
        Order.user_id == current_user.id
    ).order_by(Order.id.desc()).all()
    return [_order_payload(order, db) for order in orders]


@router.get("/seller")
def get_seller_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    artisan = db.query(Artisan).filter(Artisan.user_id == current_user.id).first()
    order_ids = [
        row[0]
        for row in (
            db.query(OrderItem.order_id)
            .join(Product, Product.id == OrderItem.product_id)
            .filter(Product.artisan_id == artisan.id, OrderItem.seller_status != "demo_request")
            .distinct()
            .all()
        )
    ]
    if not order_ids:
        return []

    orders = db.query(Order, User).join(User, User.id == Order.user_id).filter(
        Order.id.in_(order_ids),
        Order.is_demo.is_(False),
    ).order_by(Order.created_at.desc()).all()

    result = []
    for order, buyer in orders:
        items = (
            db.query(OrderItem, Product)
            .join(Product, Product.id == OrderItem.product_id)
            .filter(OrderItem.order_id == order.id, Product.artisan_id == artisan.id)
            .all()
        )
        result.append({
            "id": order.id,
            "created_at": order.created_at,
            "status": order.status,
            "total_amount": sum(item.price * item.quantity for item, _ in items),
            "buyer_name": buyer.name,
            "buyer_email": buyer.email,
            "shipping_name": order.shipping_name,
            "shipping_phone": order.shipping_phone,
            "shipping_address": order.shipping_address,
            "shipping_city": order.shipping_city,
            "shipping_state": order.shipping_state,
            "shipping_pincode": order.shipping_pincode,
            "payment_method": order.payment_method,
            "items": [
                {
                    "id": item.id,
                    "product_id": product.id,
                    "product_name": product.name,
                    "quantity": item.quantity,
                    "price": item.price,
                    "seller_status": item.seller_status,
                    "seller_updated_at": item.seller_updated_at,
                }
                for item, product in items
            ],
        })
    return result


@router.patch("/seller/items/{item_id}/status")
def update_seller_order_item_status(
    item_id: int,
    update: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    status_value = str(update.get("status", "")).strip().lower()
    if status_value not in SELLER_TRANSITIONS:
        raise HTTPException(status_code=400, detail="Unknown seller fulfilment status.")

    artisan = db.query(Artisan).filter(Artisan.user_id == current_user.id).first()
    row = (
        db.query(OrderItem, Product, Order)
        .join(Product, Product.id == OrderItem.product_id)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(
            OrderItem.id == item_id,
            Product.artisan_id == artisan.id,
            Product.is_demo.is_(False),
            Order.is_demo.is_(False),
        )
        .with_for_update()
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Seller order item not found.")
    item, product, order = row

    allowed_next = SELLER_TRANSITIONS.get(item.seller_status, set())
    if status_value not in allowed_next:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot change {item.seller_status} to {status_value}.",
        )

    if status_value == "cancelled":
        product.stock += item.quantity

    item.seller_status = status_value
    item.seller_updated_at = datetime.now(timezone.utc)

    # The customer-facing order is complete only when every seller's item is delivered.
    all_items = db.query(OrderItem).filter(OrderItem.order_id == order.id).all()
    statuses = [
        status_value if existing.id == item.id else existing.seller_status
        for existing in all_items
    ]
    if all(value == "delivered" for value in statuses):
        order.status = "delivered"
    elif any(value == "cancelled" for value in statuses) and all(value in {"delivered", "cancelled"} for value in statuses):
        order.status = "partially_cancelled"
    else:
        order.status = "processing"

    db.commit()
    return {
        "success": True,
        "item_id": item.id,
        "seller_status": item.seller_status,
        "order_status": order.status,
    }
