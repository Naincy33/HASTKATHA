from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_artisan, require_customer
from app.models.artisan import Artisan
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product import Product
from app.models.user import User
from app.schemas.order import OrderCreate, OrderResponse, SellerOrderItemStatusUpdate


router = APIRouter(prefix="/orders", tags=["Orders"])


def _order_payload(order: Order, db: Session) -> dict:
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
                "product_id": item.product_id,
                "quantity": item.quantity,
                "price": item.price,
                "seller_status": item.seller_status,
                "product_name": product_name,
            }
            for item, product_name in (
                db.query(OrderItem, Product.name)
                .join(Product, Product.id == OrderItem.product_id)
                .filter(OrderItem.order_id == order.id)
                .all()
            )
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
        product = db.query(Product).filter(
            Product.id == product_id
        ).with_for_update().first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {product_id} not found")
        if not product.is_active:
            raise HTTPException(status_code=400, detail=f"Product {product.name} is inactive")
        if product.stock < quantity:
            raise HTTPException(status_code=400, detail=f"Not enough stock for {product.name}")
        products[product_id] = product

    demo_items = {product_id for product_id, product in products.items() if product.is_demo}
    if demo_items and len(demo_items) != len(products):
        raise HTTPException(
            status_code=400,
            detail="Please place sample-catalogue items and live artisan listings in separate orders.",
        )
    is_demo_order = bool(demo_items)

    if not is_demo_order:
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
            raise HTTPException(status_code=400, detail="Missing shipping details: " + ", ".join(missing))

    total_amount = sum(products[pid].price * qty for pid, qty in quantities.items())
    order = Order(
        user_id=current_user.id,
        total_amount=total_amount,
        status="demo_request" if is_demo_order else "confirmed",
        is_demo=is_demo_order,
        shipping_name=order_data.shipping_name.strip() if order_data.shipping_name else None,
        shipping_email=order_data.shipping_email.strip().lower() if order_data.shipping_email else None,
        shipping_phone=order_data.shipping_phone.strip() if order_data.shipping_phone else None,
        shipping_address=order_data.shipping_address.strip() if order_data.shipping_address else None,
        shipping_city=order_data.shipping_city.strip() if order_data.shipping_city else None,
        shipping_state=order_data.shipping_state.strip() if order_data.shipping_state else None,
        shipping_pincode=order_data.shipping_pincode,
        payment_method="cod" if not is_demo_order else "demo",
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
            ))
            if not product.is_demo:
                product.stock -= quantity
        db.commit()
        db.refresh(order)
    except Exception:
        db.rollback()
        raise

    return _order_payload(order, db)


@router.get("/seller")
def get_seller_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    artisan = db.query(Artisan).filter(
        Artisan.user_id == current_user.id,
        Artisan.verification_status == "verified",
    ).first()
    if not artisan:
        raise HTTPException(status_code=403, detail="Verified seller profile not found.")

    rows = (
        db.query(Order, OrderItem, Product, User)
        .join(OrderItem, OrderItem.order_id == Order.id)
        .join(Product, Product.id == OrderItem.product_id)
        .join(User, User.id == Order.user_id)
        .filter(Product.artisan_id == artisan.id, Order.is_demo.is_(False))
        .order_by(Order.created_at.desc(), Order.id.desc(), OrderItem.id.asc())
        .all()
    )

    grouped: dict[int, dict] = {}
    for order, item, product, buyer in rows:
        if order.id not in grouped:
            grouped[order.id] = {
                "id": order.id,
                "created_at": order.created_at,
                "status": order.status,
                "customer_name": buyer.name,
                "customer_email": buyer.email,
                "shipping_name": order.shipping_name,
                "shipping_phone": order.shipping_phone,
                "shipping_address": order.shipping_address,
                "shipping_city": order.shipping_city,
                "shipping_state": order.shipping_state,
                "shipping_pincode": order.shipping_pincode,
                "payment_method": order.payment_method,
                "seller_total": 0.0,
                "items": [],
            }
        grouped[order.id]["seller_total"] += item.price * item.quantity
        grouped[order.id]["items"].append({
            "id": item.id,
            "product_id": product.id,
            "product_name": product.name,
            "quantity": item.quantity,
            "price": item.price,
            "seller_status": item.seller_status,
            "seller_updated_at": item.seller_updated_at,
        })

    return list(grouped.values())


@router.patch("/items/{order_item_id}/seller-status")
def update_seller_order_item_status(
    order_item_id: int,
    update: SellerOrderItemStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    artisan = db.query(Artisan).filter(
        Artisan.user_id == current_user.id,
        Artisan.verification_status == "verified",
    ).first()
    item = (
        db.query(OrderItem)
        .join(Product, Product.id == OrderItem.product_id)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(
            OrderItem.id == order_item_id,
            Product.artisan_id == artisan.id,
            Order.is_demo.is_(False),
        )
        .with_for_update()
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Incoming order item not found.")

    transitions = {
        "awaiting_acceptance": {"accepted", "rejected"},
        "accepted": {"processing"},
        "processing": {"shipped"},
        "shipped": {"delivered"},
    }
    next_status = update.status
    if next_status not in transitions.get(item.seller_status, set()):
        raise HTTPException(
            status_code=409,
            detail=f"Cannot move this item from {item.seller_status} to {next_status}.",
        )

    if next_status == "rejected":
        product = db.query(Product).filter(Product.id == item.product_id).with_for_update().first()
        product.stock += item.quantity

    item.seller_status = next_status
    item.seller_updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(item)
    return {
        "id": item.id,
        "seller_status": item.seller_status,
        "seller_updated_at": item.seller_updated_at,
    }


@router.get("/", response_model=list[OrderResponse])
def get_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer),
):
    orders = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.id.desc())
        .all()
    )
    return [_order_payload(order, db) for order in orders]
