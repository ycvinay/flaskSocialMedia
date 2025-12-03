import requests
import time

BASE = 'http://localhost:5000'


def wait_for_server(timeout=15):
    start = time.time()
    while time.time() - start < timeout:
        try:
            r = requests.get(BASE + '/')
            if r.status_code == 200:
                print('Server ready')
                return True
        except Exception:
            pass
        time.sleep(0.5)
    raise RuntimeError('Server did not become ready in time')


def register_user(username, name, email, password):
    print(f'Registering {username}...')
    r = requests.post(BASE + '/api/auth/register', json={
        'username': username,
        'name': name,
        'email': email,
        'password': password
    })
    print('->', r.status_code, r.text)
    return r


def login_user(username, password):
    print(f'Logging in {username}...')
    r = requests.post(BASE + '/api/auth/login', json={'username': username, 'password': password})
    print('->', r.status_code, r.text)
    r.raise_for_status()
    data = r.json()
    return data['token'], data['user']


def create_post(token, content):
    print('Creating post...')
    files = {'content': (None, content)}
    r = requests.post(BASE + '/api/posts/create', headers={'Authorization': f'Bearer {token}'}, files=files)
    print('->', r.status_code, r.text)
    r.raise_for_status()
    return r.json().get('post')


def like_post(token, post_id):
    print(f'Liking post {post_id}...')
    r = requests.post(BASE + '/api/posts/like', json={'postId': post_id}, headers={'Authorization': f'Bearer {token}'})
    print('->', r.status_code, r.text)
    return r


def unlike_post(token, post_id):
    print(f'Unliking post {post_id}...')
    r = requests.post(BASE + '/api/posts/unlike', json={'postId': post_id}, headers={'Authorization': f'Bearer {token}'})
    print('->', r.status_code, r.text)
    return r


def add_comment(token, post_id, comment):
    print(f'Adding comment to {post_id}...')
    r = requests.post(BASE + '/api/posts/comments/add', json={'postId': post_id, 'comment': comment}, headers={'Authorization': f'Bearer {token}'})
    print('->', r.status_code, r.text)
    return r


def send_friend_request(token, receiver_id):
    print(f'Sending friend request to {receiver_id}...')
    r = requests.post(BASE + f'/api/friends/send-request/{receiver_id}', headers={'Authorization': f'Bearer {token}'})
    print('->', r.status_code, r.text)
    return r


def get_friend_requests(token):
    print('Getting friend requests...')
    r = requests.get(BASE + '/api/friends/requests', headers={'Authorization': f'Bearer {token}'})
    print('->', r.status_code, r.text)
    r.raise_for_status()
    return r.json()


def respond_request(token, sender_id, action='accepted'):
    print(f'Responding to request from {sender_id} -> {action}...')
    r = requests.post(BASE + '/api/friends/respond-request', json={'senderId': sender_id, 'action': action}, headers={'Authorization': f'Bearer {token}'})
    print('->', r.status_code, r.text)
    return r


def get_friends(token):
    print('Getting friends list...')
    r = requests.get(BASE + '/api/friends/list', headers={'Authorization': f'Bearer {token}'})
    print('->', r.status_code, r.text)
    r.raise_for_status()
    return r.json()


def get_feed(token):
    print('Getting feed...')
    r = requests.get(BASE + '/api/posts/feed', headers={'Authorization': f'Bearer {token}'})
    print('->', r.status_code, r.text)
    r.raise_for_status()
    return r.json()


if __name__ == '__main__':
    # Wait for server
    wait_for_server()

    # Register two users
    register_user('usera', 'User A', 'a@example.com', 'password123')
    register_user('userb', 'User B', 'b@example.com', 'password123')

    # Login both
    tokenA, userA = login_user('usera', 'password123')
    tokenB, userB = login_user('userb', 'password123')

    # Create a post as userA
    post = create_post(tokenA, 'Hello from User A')
    post_id = post.get('id')
    print('Created post id:', post_id)

    # userB likes the post
    like_post(tokenB, post_id)

    # userB comments
    add_comment(tokenB, post_id, 'Nice post!')

    # userB sends friend request to userA
    send_friend_request(tokenB, userA['id'])

    # userA fetches requests and accepts
    reqs = get_friend_requests(tokenA)
    if isinstance(reqs, list) and len(reqs) > 0:
        first = reqs[0]
        sender_id = first.get('sender_id') or first.get('senderId') or first.get('sender', {}).get('id')
        print('Accepting request from:', sender_id)
        respond_request(tokenA, sender_id, 'accepted')

    # Verify friends
    friends = get_friends(tokenA)
    print('Friends:', friends)

    # Get feed for userA
    feed = get_feed(tokenA)
    print('Feed items count:', len(feed) if isinstance(feed, list) else feed)

    print('End-to-end script completed')
