import csv
from pathlib import Path

from app.database import SessionLocal
from app.models.craft import Craft


PROJECT_ROOT = Path(__file__).resolve().parents[3]
ODOP_CSV = PROJECT_ROOT / "ml" / "datasets" / "processed" / "odop_handicrafts.csv"


def _normalise(value: str | None, limit: int | None = None) -> str | None:
    clean = (value or "").strip()
    if not clean:
        return None
    return clean[:limit] if limit else clean


def seed_crafts() -> int:
    """
    Import the repository's ODOP craft catalogue without overwriting user data.
    Existing rows are matched by (name, state, district/region).
    """
    if not ODOP_CSV.exists():
        print(f"[SEED] ODOP catalogue not found at {ODOP_CSV}; skipping.")
        return 0

    db = SessionLocal()
    inserted = 0
    try:
        existing = {
            (
                (name or "").strip().casefold(),
                (state or "").strip().casefold(),
                (region or "").strip().casefold(),
            )
            for name, state, region in db.query(
                Craft.name, Craft.state, Craft.region
            ).all()
        }

        with ODOP_CSV.open("r", encoding="utf-8-sig", newline="") as source:
            reader = csv.DictReader(source)
            required = {"Product", "State", "District", "Description"}
            if not reader.fieldnames or not required.issubset(reader.fieldnames):
                raise ValueError(
                    "ODOP CSV is missing one or more required columns: "
                    + ", ".join(sorted(required))
                )

            for row in reader:
                name = _normalise(row.get("Product"), 150)
                state = _normalise(row.get("State"), 100)
                region = _normalise(row.get("District"), 100)
                if not name or not state:
                    continue

                key = (name.casefold(), state.casefold(), (region or "").casefold())
                if key in existing:
                    continue

                gi_status = _normalise(row.get("GI Status"), 50) or "unknown"
                db.add(
                    Craft(
                        name=name,
                        state=state,
                        region=region,
                        description=_normalise(row.get("Description")),
                        gi_status=gi_status,
                    )
                )
                existing.add(key)
                inserted += 1

        if inserted:
            db.commit()
        print(f"[SEED] ODOP craft catalogue ready; inserted {inserted} record(s).")
        return inserted
    except Exception as exc:
        db.rollback()
        print(f"[SEED] Craft catalogue import failed: {exc}")
        raise
    finally:
        db.close()
