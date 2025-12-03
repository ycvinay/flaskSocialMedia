let currentPostId = null;

document.addEventListener('DOMContentLoaded', () => {

  function loadUserProfile() {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams(window.location.search);
    const userId = params.get("userId");
    if (!userId) {
      alert("No user specified. Please use the search or explore to view a profile.");
      window.location.href = "explore.html";
      return;
    }
    if (!token) {
      console.error("No authentication token found.");
      alert("Please log in to access this page.");
      window.location.href = "login.html";
      return;
    }
    fetch(`http://localhost:5000/api/user/profile/${userId}`, {
      method: 'GET',
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      }
    })
      .then(response => {
        if (!response.ok) {
          throw new Error('Failed to fetch user profile');
        }
        return response.json();
      })
      .then(data => {
        const user = data.user;
        const { isFriend, isRequestSent, hasIncomingRequest } = data;
        const friendCount = data.friendCount;
        const posts = data.posts;
        const followBtn = document.getElementById('follow-btn');
        let currentStatus = "";

        function updateFollowButton(status) {
          currentStatus = status;
          followBtn.classList.remove('btn-primary', 'btn-outline-danger', 'btn-success', 'btn-warning');
          switch (status) {
            case 'unfollow':
              followBtn.textContent = 'Unfollow';
              followBtn.classList.add('btn-outline-danger');
              break;
            case 'cancel':
              followBtn.textContent = 'Cancel Request';
              followBtn.classList.add('btn-warning');
              break;
            case 'respond':
              followBtn.textContent = 'Accept Request';
              followBtn.classList.add('btn-success');
              break;
            default:
              followBtn.textContent = 'Follow';
              followBtn.classList.add('btn-primary');
          }
        }

        fetch(`http://localhost:5000/api/posts/user/posts/${userId}`, {
          method: 'GET',
          headers: {
            "Authorization": `Bearer ${token}`,
          }
        })
          .then(res => res.json())
          .then(posts => {
            const currentUser = JSON.parse(localStorage.getItem("userProfile"));
            const currentUserId = currentUser?.id;
            const container = document.getElementById("posts-container");
            container.innerHTML = "";
            if (!posts.length) {
              container.innerHTML = "<p style='text-align:center;'>No posts available</p>";
              return;
            }
            posts.forEach(post => {
              const avatar = post.author_avatar || (post.author && post.author.avatar);
              const avatarUrl = avatar
                ? `http://localhost:5000/uploads/avatars/${avatar}`
                : '../images/default_profile.png';
              const postImageUrl = post.image
                ? `http://localhost:5000/uploads/posts/${post.image}`
                : null;
              const liked = post.liked_by_user ? "👍 Liked" : "👍 Like";
              const likedClass = post.liked_by_user ? "liked-btn" : "";
              const isCurrentUser = post.user_id === currentUserId;
              const postMenu = isCurrentUser
                ? `
                    <div class="dropdown">
                      <button class="dots-btn" onclick="toggleDropdown(this)">⋯</button>
                      <div class="dropdown-menu">
                        <a href="#" onclick="editPost(${post.id})">✏️ Edit</a>
                        <a href="#" onclick="deletePost(${post.id})">🗑️ Delete</a>
                        <a href="#">🔗 Share</a>
                      </div>
                    </div>
                  `
                : `
                    <div class="dropdown">
                      <button class="dots-btn" onclick="toggleDropdown(this)">⋯</button>
                      <div class="dropdown-menu">
                        <a href="#">Unfollow</a>
                        <a href="#">🔗 Share</a>
                        <a href="#">Mute Posts</a>
                        <a href="#">Report</a>
                      </div>
                    </div>
                  `;
              const card = document.createElement("div");
              card.className = "post-card";
              card.innerHTML = `
                  <div class="post-header">
                    <img src="${avatarUrl}" alt="Profile Picture" class="profile-img" onerror="this.onerror=null;this.src='../images/default_profile.png';">
                    <div class="post-info">
                      <strong>${post.author_name || (post.author && post.author.name) || ''}</strong><br>
                      <small>@${post.author_username || (post.author && post.author.username) || "No bio available"}</small><br>
                      <span class="post-meta">${new Date(post.created_at).toLocaleString()}</span>
                    </div>
                    ${postMenu}
                  </div>
                  <div class="post-content">
                    <p>${post.content}</p>
                    ${postImageUrl ? `
                    <div class="post-image-container" style="background-color: #f0f2f5; border-radius: 8px; margin-top: 10px; display: flex; justify-content: center; align-items: center; overflow: hidden; max-height: 500px;">
                      <img src="${postImageUrl}" style="max-width: 100%; max-height: 500px; object-fit: contain; width: auto; height: auto;" />
                    </div>` : ""}
                  </div>
                  <div class="post-stats">
                    <span class="likes-count" onclick="openLikesModal(${post.id})">${post.likes_count} Likes</span>
                    <span class="comments-count" onclick="openCommentsModal(${post.id})">${post.comments_count} Comments</span>
                  </div>
                  <div class="post-actions">
                    <button class="like-btn ${likedClass}" onclick="react('like', ${post.id}, this)">${liked}</button>
                    <button onclick="react('comment', ${post.id}, this)">💬 Comment</button>
                    <div class="dropdown">
                      <button class="dots-btn" onclick="toggleDropdown(this)">⋯</button>
                      <div class="dropdown-menu">
                        <a href="#">💾 Save</a>
                        <a href="#">🔗 Share</a>
                        <a href="#">💬 Reply</a>
                      </div>
                    </div>
                  </div>
                `;
              container.appendChild(card);
            });
          })
          .catch(err => {
            console.error("Error fetching user posts:", err);
            container.innerHTML = "<p style='text-align:center; color: red;'>Failed to load posts. Please try again later.</p>";
          });
        document.getElementById('profile-avatar').src = user.avatar
          ? `http://localhost:5000/uploads/avatars/${user.avatar}`
          : '../images/default_profile.png';
        document.getElementById('profile-avatar').onerror = function () {
          this.onerror = null;
          this.src = '../images/default_profile.png';
        };
        document.getElementById('profile-name').textContent = user.username;
        document.getElementById('profile-bio').textContent = user.bio;
        document.getElementById('followers-count').textContent = friendCount;

        if (isFriend) updateFollowButton('unfollow');
        else if (isRequestSent) updateFollowButton('cancel');
        else if (hasIncomingRequest) updateFollowButton('respond');
        else updateFollowButton('follow');

        followBtn.addEventListener('click', () => {
          switch (currentStatus) {
            case 'follow':
              followUser(userId, followBtn);
              updateFollowButton('cancel');
              break;
            case 'cancel':
              removeRequest(userId, followBtn);
              updateFollowButton('follow');
              break;
            case 'unfollow':
              unfollowUser(userId, followBtn);
              updateFollowButton('follow');
              break;
            case 'respond':
              acceptRequest(userId, followBtn);
              break;
          }
        });

        function followUser(userId, button) {
          fetch(`http://localhost:5000/api/friends/send-request/${userId}`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          })
            .then((res) => res.json())
            .then((data) => {
              alert(data.message);
              button.textContent = "Cancel Request";
              button.classList.remove("btn-primary");
              button.classList.add("btn-warning");
              button.setAttribute("data-request-sent", "true");
            })
            .catch((err) => {
              console.error("Error following user:", err);
              alert("Something went wrong.");
            });
        }
      })
      .catch(error => {
        console.error('Error fetching profile data:', error);
        alert("Failed to load user profile. Please try again later.");
      });
  }

  // Initial load
  loadUserProfile();

  // Listen for URL changes (when navigating to another user-profile via search)
  window.addEventListener('popstate', loadUserProfile);
  window.addEventListener('hashchange', loadUserProfile);

  // Click handler
  function unfollowUser(userId, button) {
    fetch(`http://localhost:5000/api/friends/remove/${userId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        alert(data.message);
        button.textContent = "Follow";
        button.classList.remove("btn-outline-danger");
        button.classList.add("btn-primary");
        location.reload();
      })
      .catch((err) => {
        console.error("Error unfollowing user:", err);
        alert("Something went wrong.");
      });
  }

  function removeRequest(userId, button) {
    fetch(`http://localhost:5000/api/friends/cancel-request/${userId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        alert(data.message);
        // Update button instantly
        button.textContent = "Follow";
        button.classList.remove("btn-warning");
        button.classList.add("btn-primary");
        button.setAttribute("data-request-sent", "false");
      })
      .catch((err) => {
        console.error("Error removing request:", err);
        alert("Something went wrong.");
      });
  }

  function acceptRequest(userId, button) {
    fetch("http://localhost:5000/api/friends/respond-request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        senderId: userId,
        action: "accepted",
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        alert(data.message);
        location.reload();
      })
      .catch((err) => {
        console.error("Error accepting request:", err);
        alert("Something went wrong.");
      });
  }
});


function react(type, postId, btn) {

  if (type === 'comment') {
    currentPostId = postId;
    const cm = new bootstrap.Modal(document.getElementById("commentModal"));
    cm.show();
    return;
  }

  if (type === "like") {

    const isLiked = btn.classList.contains("liked-btn");
    const url = isLiked
      ? "http://localhost:5000/api/posts/unlike"
      : "http://localhost:5000/api/posts/like";

    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ postId }),
    })
      .then((res) => res.json().then(data => ({ status: res.status, ok: res.ok, data })))
      .then(({ status, ok, data }) => {

        if (!ok || status !== 200) {
          alert(data.message || "Action failed");
          return;
        }

        // UPDATE UI LIKE COUNT
        const likeSpan = btn.closest(".post-card").querySelector(".likes-count");
        let count = 0;

        if (likeSpan) {
          const match = likeSpan.textContent.match(/(\d+)/);
          if (match) count = parseInt(match[1]);
        }

        if (!isLiked) {
          // NOW LIKED
          btn.textContent = "👍 Liked";
          btn.classList.add("liked-btn");
          if (likeSpan) likeSpan.textContent = `${count + 1} Likes`;
        } else {
          // NOW UNLIKED
          btn.textContent = "👍 Like";
          btn.classList.remove("liked-btn");
          if (likeSpan) likeSpan.textContent = `${Math.max(count - 1, 0)} Likes`;
        }
      })
      .catch((err) => {
        console.error("Reaction failed:", err);
        alert("Something went wrong.");
      });
  }
}


function openLikesModal(postId) {
  fetch(`http://localhost:5000/api/posts/likes/${postId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  })
    .then(response => response.json())
    .then(data => {
      const likesModal = document.getElementById("likesModal");
      const likesList = document.getElementById("likesList");
      likesList.innerHTML = ""; // Clear existing list

      if (data.likes && data.likes.length) {
        data.likes.forEach(like => {
          const likeItem = document.createElement("div");
          likeItem.className = "like-item d-flex align-items-center mb-2";
          likeItem.style.cursor = "pointer";
          likeItem.setAttribute("data-user-id", like.id); // Add user ID

          const avatarUrl = like.avatar
            ? `http://localhost:5000/uploads/avatars/${like.avatar}`
            : '../images/default_profile.png';

          likeItem.innerHTML = `
            <img src="${avatarUrl}" alt="avatar" class="rounded-circle me-2" width="40" height="40" onerror="this.src='../images/default_profile.png'">
            <div>
              <p class="mb-0"><strong>${like.username}</strong></p>
            </div>
          `;

          // Add click event to open the user profile
          likeItem.addEventListener('click', () => {
            window.location.href = `user-profile.html?userId=${like.id}`;
          });

          likesList.appendChild(likeItem);
        });
      } else {
        likesList.innerHTML = "<p>No likes yet.</p>";
      }

      // Show the modal
      likesModal.style.display = "block";
    })
    .catch(err => {
      console.error("Error fetching likes:", err);
    });
}


function openCommentsModal(postId) {
  currentPostId = postId;
  fetch(`http://localhost:5000/api/posts/comments/${postId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  })
    .then(response => response.json())
    .then(data => {
      console.log("Comments data received:", data);
      const commentsModal = document.getElementById("commentsModal");
      const commentsList = document.getElementById("commentsList");
      commentsList.innerHTML = ""; // Clear existing list

      if (data && data.length) {
        data.forEach(comment => {
          console.log("Processing comment:", comment);
          const commentItem = document.createElement("div");
          commentItem.className = "comment-item";

          const avatarUrl = comment.author && comment.author.avatar
            ? `http://localhost:5000/uploads/avatars/${comment.author.avatar}`
            : '../images/default_profile.png';

          commentItem.innerHTML = `
            <a href="user-profile.html?userId=${comment.author.id}" style="flex-shrink: 0;">
              <img src="${avatarUrl}" class="comment-avatar" width="40" height="40" style="border-radius: 50%; object-fit: cover;" onerror="this.src='../images/default_profile.png'" />
            </a>
            <div class="comment-details" style="flex-grow: 1;">
              <div class="d-flex justify-content-between align-items-center" style="margin-bottom: 6px;">
                 <a href="user-profile.html?userId=${comment.author.id}" class="text-decoration-none fw-bold" style="font-size: 1rem; color: #0a66c2;">${comment.author.name}</a>
                 <small class="text-muted" style="font-size: 0.75rem;">${new Date(comment.created_at).toLocaleString()}</small>
              </div>
              <p class="comment-text mb-0" style="font-size: 0.95rem; color: #1a1a1a; line-height: 1.4;">${comment.content}</p>
            </div>
          `;

          commentsList.appendChild(commentItem);
        });
      } else {
        commentsList.innerHTML = "<p>No comments yet.</p>";
      }

      commentsModal.style.display = "block";
    })
    .catch(err => {
      console.error("Error fetching comments:", err);
    });
}

function submitComment() {
  const cmnt = document.getElementById("commentInput").value.trim();
  if (!cmnt) {
    alert("Please enter a comment.");
    return;
  }

  fetch("http://localhost:5000/api/posts/comments/add", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify({
      postId: currentPostId,
      comment: cmnt,
    }),
  })
    .then((res) => res.json())
    .then((data) => {
      alert(data.message);
      document.getElementById("commentInput").value = "";

      // Close the Bootstrap comment modal
      const commentModalElement = document.getElementById("commentModal");
      const commentModal = bootstrap.Modal.getInstance(commentModalElement);
      if (commentModal) {
        commentModal.hide();
      }

      // Update the comment count on the post card
      const postCard = document.querySelector(`[onclick*="openCommentsModal(${currentPostId})"]`);
      if (postCard) {
        const match = postCard.textContent.match(/(\d+)/);
        if (match) {
          const currentCount = parseInt(match[1]);
          postCard.textContent = `${currentCount + 1} Comments`;
        }
      }
    })
    .catch((err) => {
      console.error("Comment error:", err);
      alert("Failed to comment.");
    });
}

function toggleDropdown(button) {
  const dropdown = button.nextElementSibling;
  dropdown.style.display =
    dropdown.style.display === "block" ? "none" : "block";
}

// Close modals when clicking outside
window.onclick = function (event) {
  const likesModal = document.getElementById("likesModal");
  const commentsModal = document.getElementById("commentsModal");

  if (event.target == likesModal) {
    likesModal.style.display = "none";
  } else if (event.target == commentsModal) {
    commentsModal.style.display = "none";
  }
};

// Optional: close menu when clicking outside
document.addEventListener("click", function (event) {
  const dropdowns = document.querySelectorAll(".dropdown-menu");
  dropdowns.forEach((menu) => {
    if (!menu.parentElement.contains(event.target)) {
      menu.style.display = "none";
    }
  });
});