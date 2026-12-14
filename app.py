"""Glow Salon Studio — Flask backend (runs locally; live preview serves the static front end).

Setup: pip install -r requirements.txt, then flask --app app run --debug
Reads DATABASE_URL from environment (PostgreSQL)."""
import os
from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL", "sqlite:///salon.db")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db = SQLAlchemy(app)

class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="admin")

    def to_dict(self):
        return {"id": self.id, "name": self.name, "username": self.username, "role": self.role}

class Customer(db.Model):
    __tablename__ = "customers"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(30), nullable=False)
    notes = db.Column(db.Text, default="")

class Staff(db.Model):
    __tablename__ = "staff"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    role = db.Column(db.String(80), nullable=False)
    phone = db.Column(db.String(30))
    salary = db.Column(db.Numeric(10, 2), default=0)

class Service(db.Model):
    __tablename__ = "services"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(40), nullable=False)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    minutes = db.Column(db.Integer, default=30)

class Appointment(db.Model):
    __tablename__ = "appointments"
    id = db.Column(db.Integer, primary_key=True)
    customer = db.Column(db.String(120), nullable=False, index=True)
    service = db.Column(db.String(120), nullable=False)
    staff = db.Column(db.String(120), nullable=False)
    date = db.Column(db.Date, nullable=False, index=True)
    time = db.Column(db.String(10), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="Pending")

class Bill(db.Model):
    __tablename__ = "bills"
    id = db.Column(db.Integer, primary_key=True)
    customer = db.Column(db.String(120), nullable=False)
    service = db.Column(db.String(120), nullable=False)
    amount = db.Column(db.Numeric(10, 2), nullable=False)
    method = db.Column(db.String(30), default="Cash")
    status = db.Column(db.String(20), default="Unpaid")

class InventoryItem(db.Model):
    __tablename__ = "inventory"
    id = db.Column(db.Integer, primary_key=True)
    item = db.Column(db.String(120), nullable=False)
    qty = db.Column(db.Integer, nullable=False, default=0)
    unit = db.Column(db.String(30))
    min_qty = db.Column(db.Integer, default=0)
    price = db.Column(db.Numeric(10, 2), default=0)

TABLES = {
    "customers": Customer, "staff": Staff, "services": Service,
    "appointments": Appointment, "bills": Bill, "inventory": InventoryItem, "users": User,
}
FIELDS = {
    "customers": ["name", "phone", "notes"],
    "staff": ["name", "role", "phone", "salary"],
    "services": ["name", "category", "price", "minutes"],
    "appointments": ["customer", "service", "staff", "date", "time", "status"],
    "bills": ["customer", "service", "amount", "method", "status"],
    "inventory": ["item", "qty", "unit", "min_qty", "price"],
}

def serialize(rows):
    out = []
    for r in rows:
        d = {c.name: str(getattr(r, c.name)) for c in r.__table__.columns}
        out.append(d)
    return out

@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": {"message": "Not found"}}), 404

@app.errorhandler(500)
def server_error(e):
    app.logger.exception("Server error")
    return jsonify({"error": {"message": "Something went wrong"}}), 500

@app.post("/api/login")
def login():
    body = request.get_json(silent=True) or {}
    username = str(body.get("username", "")).strip()
    password = str(body.get("password", ""))
    if not username or not password:
        return jsonify({"error": {"message": "Username and password required"}}), 400
    user = User.query.filter_by(username=username).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"error": {"message": "Invalid credentials"}}), 401
    return jsonify({"data": user.to_dict()})

@app.get("/api/<table>")
def list_rows(table):
    model = TABLES.get(table)
    if not model:
        return jsonify({"error": {"message": "Unknown table"}}), 404
    return jsonify({"data": serialize(model.query.all())})

@app.post("/api/<table>")
def create_row(table):
    model = TABLES.get(table)
    if not model or table not in FIELDS:
        return jsonify({"error": {"message": "Unknown table"}}), 404
    body = request.get_json(silent=True) or {}
    kwargs = {}
    for f in FIELDS[table]:
        if f not in body:
            return jsonify({"error": {"message": f"Missing field: {f}"}}), 400
        kwargs[f] = body[f]
    if table == "users":
        kwargs["password_hash"] = generate_password_hash(str(kwargs.pop("password", "")))
        kwargs["role"] = body.get("role", "admin")
    try:
        row = model(**kwargs)
        db.session.add(row)
        db.session.commit()
    except Exception:
        db.session.rollback()
        app.logger.exception("Create failed")
        return jsonify({"error": {"message": "Could not save record"}}), 400
    return jsonify({"data": serialize([row])[0]}), 201

@app.put("/api/<table>/<int:row_id>")
def update_row(table, row_id):
    model = TABLES.get(table)
    if not model:
        return jsonify({"error": {"message": "Unknown table"}}), 404
    row = db.session.get(model, row_id)
    if not row:
        return jsonify({"error": {"message": "Not found"}}), 404
    body = request.get_json(silent=True) or {}
    for f in FIELDS.get(table, []):
        if f in body:
            setattr(row, f, body[f])
    db.session.commit()
    return jsonify({"data": serialize([row])[0]})

@app.delete("/api/<table>/<int:row_id>")
def delete_row(table, row_id):
    model = TABLES.get(table)
    if not model:
        return jsonify({"error": {"message": "Unknown table"}}), 404
    row = db.session.get(model, row_id)
    if not row:
        return jsonify({"error": {"message": "Not found"}}), 404
    db.session.delete(row)
    db.session.commit()
    return jsonify({"data": {"deleted": row_id}})

with app.app_context():
    db.create_all()
    if not User.query.first():
        db.session.add(User(name="Sara Ahmed", username="admin",
                            password_hash=generate_password_hash("admin123"), role="admin"))
        db.session.add(User(name="Bilal Khan", username="superadmin",
                            password_hash=generate_password_hash("super123"), role="superadmin"))
        db.session.commit()

if __name__ == "__main__":
    app.run(debug=True)