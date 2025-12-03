from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS

db = SQLAlchemy()
jwt = JWTManager()

def init_extensions(app):
    """Initialize Flask extensions"""
    db.init_app(app)
    jwt.init_app(app)
    CORS(app, origins=["http://127.0.0.1:5500", "http://localhost:5500", "http://localhost:8000", "http://127.0.0.1:8000"], supports_credentials=True)
