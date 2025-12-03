from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.config.extensions import db
from app.models import Post, Like, Comment, User, Friend, Notification

from werkzeug.utils import secure_filename
import os

post_bp = Blueprint('post', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_post_with_user(post):
    """Convert post to dict with user info"""
    post_dict = post.to_dict()
    return post_dict

@post_bp.route('/create', methods=['POST'])
@jwt_required()
def create_post():
    """Create a new post"""
    user_id = int(get_jwt_identity())
    data = request.form.get('data')
    
    try:
        import json
        if data:
            data = json.loads(data)
        else:
            data = {}
        
        content = request.form.get('content')
        if not content:
            return jsonify({'message': 'Content is required'}), 400
        
        # Handle image upload
        image = None
        print(f"DEBUG: request.files keys: {request.files.keys()}")
        print(f"DEBUG: request.form keys: {request.form.keys()}")
        
        if 'image' in request.files:
            file = request.files['image']
            print(f"DEBUG: Found image file: {file.filename}")
            if file and allowed_file(file.filename):
                filename = secure_filename(f"{user_id}_{file.filename}")
                save_path = os.path.join(current_app.config['POST_FOLDER'], filename)
                print(f"DEBUG: Saving to {save_path}")
                file.save(save_path)
                image = filename
            else:
                print(f"DEBUG: File not allowed or empty. Allowed: {allowed_file(file.filename)}")
        else:
            print("DEBUG: No 'image' in request.files")
        
        post = Post(user_id=user_id, content=content, image=image)
        db.session.add(post)
        db.session.commit()
        
        return jsonify({'message': 'Post created successfully', 'post': get_post_with_user(post)}), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/<int:post_id>', methods=['GET'])
@jwt_required()
def get_post(post_id):
    """Get a specific post by ID"""
    try:
        post = Post.query.get(post_id)
        if not post:
            return jsonify({'message': 'Post not found'}), 404
        return jsonify(get_post_with_user(post)), 200
    except Exception as e:
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/edit/<int:post_id>', methods=['PUT'])
@jwt_required()
def edit_post(post_id):
    """Edit a post"""
    user_id = int(get_jwt_identity())
    post = Post.query.get(post_id)
    
    if not post:
        return jsonify({'message': 'Post not found'}), 404
    
    if post.user_id != user_id:
        return jsonify({'message': 'Unauthorized'}), 403
    
    try:
        data = request.form.get('data')
        if data:
            import json
            data = json.loads(data)
            if 'content' in data:
                post.content = data['content']
        
        if 'image' in request.files:
            file = request.files['image']
            if file and allowed_file(file.filename):
                filename = secure_filename(f"{user_id}_{file.filename}")
                file.save(os.path.join(current_app.config['POST_FOLDER'], filename))
                post.image = filename
        
        db.session.commit()
        return jsonify({'message': 'Post updated successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/delete/<int:post_id>', methods=['DELETE'])
@jwt_required()
def delete_post(post_id):
    """Delete a post"""
    user_id = int(get_jwt_identity())
    post = Post.query.get(post_id)
    
    if not post:
        return jsonify({'message': 'Post not found'}), 404
    
    if post.user_id != user_id:
        return jsonify({'message': 'Unauthorized'}), 403
    
    try:
        db.session.delete(post)
        db.session.commit()
        return jsonify({'message': 'Post deleted successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/feed', methods=['GET'])
@jwt_required()
def get_feed():
    """Get posts for user's feed"""
    user_id = int(get_jwt_identity())
    try:
        # Get list of friend IDs
        friends_1 = Friend.query.filter_by(user1_id=user_id).all()
        friends_2 = Friend.query.filter_by(user2_id=user_id).all()
        friend_ids = [f.user2_id for f in friends_1] + [f.user1_id for f in friends_2]
        
        # Add current user to list (to see own posts)
        friend_ids.append(user_id)
        
        # Filter posts by these users
        posts = Post.query.filter(Post.user_id.in_(friend_ids)).order_by(Post.created_at.desc()).all()
        result = []
        for post in posts:
            post_dict = get_post_with_user(post)
            # Set liked_by_user for frontend
            post_dict['liked_by_user'] = bool(Like.query.filter_by(user_id=user_id, post_id=post.id).first())
            result.append(post_dict)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/myPosts', methods=['GET'])
@jwt_required()
def get_my_posts():
    """Get current user's posts"""
    user_id = int(get_jwt_identity())
    
    try:
        posts = Post.query.filter_by(user_id=user_id).order_by(Post.created_at.desc()).all()
        result = []
        for post in posts:
            post_dict = get_post_with_user(post)
            post_dict['liked_by_user'] = bool(Like.query.filter_by(user_id=user_id, post_id=post.id).first())
            result.append(post_dict)
        return jsonify(result), 200
    
    except Exception as e:
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/user/posts/<int:user_id>', methods=['GET'])
@jwt_required()
def get_user_posts(user_id):
    """Get specific user's posts"""
    try:
        current_user = int(get_jwt_identity())

        posts = Post.query.filter_by(user_id=user_id)\
                          .order_by(Post.created_at.desc()).all()

        result = []
        for post in posts:
            post_dict = get_post_with_user(post)

            # ADD THIS → tells frontend if liked already
            post_dict['liked_by_user'] = bool(
                Like.query.filter_by(user_id=current_user, post_id=post.id).first()
            )

            result.append(post_dict)

        return jsonify(result), 200

    except Exception as e:
        print("Error:", e)
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/like', methods=['POST'])
@jwt_required()
def like_post():
    """Like a post"""
    user_id = int(get_jwt_identity())
    data = request.get_json()
    post_id = data.get('postId')
    
    try:
        # Check if already liked
        existing = Like.query.filter_by(user_id=user_id, post_id=post_id).first()
        if existing:
            return jsonify({'message': 'You already liked this post'}), 400
        
        like = Like(user_id=user_id, post_id=post_id)
        db.session.add(like)
        
        # Create notification
        post = Post.query.get(post_id)
        if post.user_id != user_id:
            liker = User.query.get(user_id)
            notification = Notification(
                user_id=post.user_id,
                type='post_like',
                source_id=post_id,
                message=f"{liker.name} liked your post."
            )
            db.session.add(notification)
            
        db.session.commit()
        
        return jsonify({'message': 'Post liked successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/unlike', methods=['POST'])
@jwt_required()
def unlike_post():
    """Unlike a post"""
    user_id = int(get_jwt_identity())
    data = request.get_json()
    post_id = data.get('postId')
    
    try:
        like = Like.query.filter_by(user_id=user_id, post_id=post_id).first()
        if not like:
            return jsonify({'message': 'You have not liked this post'}), 400
        
        db.session.delete(like)
        db.session.commit()
        
        return jsonify({'message': 'Post unliked'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/<int:post_id>/liked-users', methods=['GET'])
def get_users_who_liked(post_id):
    """Get users who liked a post"""
    try:
        likes = Like.query.filter_by(post_id=post_id).all()
        users = [User.query.get(l.user_id).to_dict() for l in likes]
        return jsonify({'users': users}), 200
    
    except Exception as e:
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/comments/add', methods=['POST'])
@jwt_required()
def add_comment():
    """Add comment to post"""
    user_id = int(get_jwt_identity())
    data = request.get_json()
    
    post_id = data.get('postId')
    content = data.get('comment')
    
    if not content:
        return jsonify({'message': 'Content is required'}), 400
    
    try:
        comment = Comment(post_id=post_id, user_id=user_id, content=content)
        db.session.add(comment)
        
        # Create notification
        post = Post.query.get(post_id)
        if post.user_id != user_id:
            commenter = User.query.get(user_id)
            notification = Notification(
                user_id=post.user_id,
                type='comment',
                source_id=post_id,
                message=f"{commenter.name} commented on your post."
            )
            db.session.add(notification)
            
        db.session.commit()
        
        return jsonify({'message': 'Comment added successfully'}), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/comments/<int:post_id>', methods=['GET'])
@jwt_required()
def get_comments(post_id):
    """Get comments for a post"""
    try:
        comments = Comment.query.filter_by(post_id=post_id).order_by(Comment.created_at.desc()).all()
        return jsonify([c.to_dict() for c in comments]), 200
    
    except Exception as e:
        return jsonify({'message': 'Server error'}), 500

@post_bp.route('/likes/<int:post_id>', methods=['GET'])
@jwt_required()
def get_likes(post_id):
    """Get likes for a post"""
    try:
        likes = Like.query.filter_by(post_id=post_id).order_by(Like.created_at.desc()).all()
        users = [User.query.get(l.user_id).to_dict() for l in likes]
        return jsonify({'likes': users}), 200
    
    except Exception as e:
        return jsonify({'message': 'Server error'}), 500
