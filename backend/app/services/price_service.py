import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[3]
ML_PATH = PROJECT_ROOT / "ml"
INFERENCE_PATH = ML_PATH / "inference"

for path in (ML_PATH, INFERENCE_PATH):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))


def get_price_estimate(
    product_name: str,
    material: str | None = None,
    product_type: str | None = None,
    mrp: float | None = None,
):
    # Delay loading Pandas, XGBoost and the fitted model until this API is used.
    from price_engine import estimate_price

    return estimate_price(
        product_name=product_name,
        material=material,
        product_type=product_type,
        mrp=mrp,
    )
