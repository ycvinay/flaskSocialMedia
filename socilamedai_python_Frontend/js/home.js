$(document).ready(function () {

  const token = localStorage.getItem('token');
  const expiry = localStorage.getItem('tokenExpiry');


  if (!token || !expiry || Date.now() > Number(expiry)) {
    // Token expired or doesn't exist
    localStorage.clear(); // Clear any leftover data
    window.location.href = 'login.html'; // Redirect to login
    return;
  }

  // Force hide modals on page load (fixes back button issue)
  window.addEventListener('pageshow', function () {
    $('#likesModal').hide();
    $('#commentsModal').hide();
    $('.modal-backdrop').remove(); // Remove bootstrap backdrops if any
    $('body').removeClass('modal-open');
    $('body').css('padding-right', '');
  });

  // Fetch latest user profile from backend to ensure we have current data (name, bio, avatar)
  fetch("http://localhost:5000/api/user/me", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
    .then(res => res.json())
    .then(data => {
      if (data.user) {
        // Update localStorage with latest profile
        localStorage.setItem('userProfile', JSON.stringify(data.user));
        updateUserDisplay(data.user);
      }
    })
    .catch(err => {
      console.error("Error fetching user profile:", err);
      // Fall back to localStorage data if API fails
      const userProfile = JSON.parse(localStorage.getItem('userProfile'));
      if (userProfile) {
        updateUserDisplay(userProfile);
      }
    });

  function updateUserDisplay(userProfile) {
    const avatarUrl = userProfile && userProfile.avatar
      ? `http://localhost:5000/uploads/avatars/${userProfile.avatar}`
      : '../images/default_profile.png';
    $('#start-post-avatar').attr('src', avatarUrl).on('error', function () {
      $(this).attr('src', '../images/default_profile.png');
    });
    $('#modalProfilePic').attr('src', avatarUrl).on('error', function () {
      $(this).attr('src', '../images/default_profile.png');
    });

    if (userProfile && userProfile.username) {
      $('#modalUsername').text(userProfile.username);
    }
  }
});

$(document).ready(function () {
  fetchPosts();
});

function fetchPosts() {
  const currentUser = JSON.parse(localStorage.getItem("userProfile"));
  const currentUserId = currentUser?.id;

  const container = document.getElementById("posts-container");
  container.innerHTML = "<p style='text-align:center;'>Loading posts...</p>";

  fetch("http://localhost:5000/api/posts/feed", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  })
    .then(res => res.json())
    .then(posts => {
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
            <img src="${avatarUrl}" alt="Profile Picture" class="profile-img">
            <div class="post-info">
              <strong>${post.author.name}</strong><br>
              <small>@${post.author.username || "No bio available"}</small><br>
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
      console.error("Error fetching posts:", err);
      container.innerHTML = "<p style='text-align:center; color: red;'>Failed to load posts. Please try again later.</p>";
    });
}

document.addEventListener("DOMContentLoaded", function () {
  const input = document.getElementById("postInput");
  const modal = document.getElementById("postModal");
  const closeModal = document.getElementById("closeModal");

  if (input && modal && closeModal) {
    input.addEventListener("click", function () {
      modal.style.display = "block";
      document.body.style.overflow = "hidden"; // Prevent background scrolling
      input.blur(); // Remove focus from input when modal opens
    });

    closeModal.addEventListener("click", function () {
      modal.style.display = "none";
      document.body.style.overflow = "auto"; // Restore background scrolling
      input.value = ""; // Clear input field when modal closes
    });

    window.addEventListener("click", function (e) {
      if (e.target == modal) {
        modal.style.display = "none";
        document.body.style.overflow = "auto"; // Restore background scrolling
      }
    });
  }
});



function react(type, postId, btn) {

  if (type === 'comment') {
    currentPostId = postId;
    $('#commentModal').modal('show');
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
      .then((res) => {
        return res.json().then(data => ({ status: res.status, ok: res.ok, data }));
      })
      .then(({ status, ok, data }) => {
        const likeSpan = btn.closest(".post-card").querySelector(".post-stats span");
        let count = 0;
        if (likeSpan) {
          const match = likeSpan.textContent.match(/(\d+)/);
          if (match) count = parseInt(match[1], 10);
        }

        if (ok && status === 200) {
          if (!isLiked) {
            btn.textContent = "👍 Liked";
            btn.classList.add("liked-btn");
            btn.style.backgroundColor = "#e0ffe0";
            btn.style.color = "#155724";
            if (likeSpan) likeSpan.textContent = `${count + 1} Likes`;
          } else {
            btn.textContent = "👍 Like";
            btn.classList.remove("liked-btn");
            btn.style.backgroundColor = "";
            btn.style.color = "";
            if (likeSpan) likeSpan.textContent = `${Math.max(count - 1, 0)} Likes`;
          }
        } else {
          alert(data.message || 'Action failed');
        }
      })
      .catch((err) => {
        console.error("Reaction failed:", err);
        alert("Something went wrong.");
      });
  }
}

function submitComment() {
  const cmnt = $('#commentInput').val().trim();
  if (!cmnt) {
    alert("Please enter a comment.");
    return;
  }

  $.ajax({
    url: "http://localhost:5000/api/posts/comments/add",
    method: "POST",
    contentType: "application/json",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    },
    data: JSON.stringify({
      postId: currentPostId,
      comment: cmnt
    }),
    success: function (data) {
      alert(data.message);
      $('#commentInput').val('');
      $('#commentModal').modal('hide');
      fetchPosts(); // Refresh posts
    },
    error: function (xhr) {
      console.error("Comment error:", xhr);
      alert("Failed to comment.");
    }
  });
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

          const avatarUrl = comment.author.avatar
            ? `http://localhost:5000/uploads/avatars/${comment.author.avatar}`
            : '../images/default_profile.png';

          commentItem.innerHTML = `
            <a href="../views/user-profile.html?userId=${comment.author.id}" style="flex-shrink: 0;">
              <img src="${avatarUrl}" class="comment-avatar" width="40" height="40" style="border-radius: 50%; object-fit: cover;" onerror="this.src='../images/default_profile.png'" />
            </a>
            <div class="comment-details" style="flex-grow: 1;">
              <div class="d-flex justify-content-between align-items-center" style="margin-bottom: 6px;">
                 <a href="../views/user-profile.html?userId=${comment.author.id}" class="text-decoration-none fw-bold" style="font-size: 1rem; color: #0a66c2;">${comment.author.name}</a>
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

// Close modals when the user clicks outside the modal content
window.onclick = function (event) {
  const likesModal = document.getElementById("likesModal");
  const commentsModal = document.getElementById("commentsModal");

  if (event.target == likesModal) {
    likesModal.style.display = "none";
  } else if (event.target == commentsModal) {
    commentsModal.style.display = "none";
  }
}


//  post settings

document.addEventListener("DOMContentLoaded", function () {
  const modal = document.getElementById("postModal");
  const postInput = document.getElementById("postInput");
  const closeModal = document.getElementById("closeModal");

  const mainContent = document.getElementById("postMainContent");
  const settingsContent = document.getElementById("postSettingsContent");

  const openSettings = document.getElementById("openSettings");
  const settingsBack = document.getElementById("settingsBack");
  const settingsDone = document.getElementById("settingsDone");

  // Open modal when input clicked
  postInput.addEventListener("click", () => {
    modal.style.display = "block";
    mainContent.style.display = "block";
    settingsContent.style.display = "none";
  });

  // Close modal
  closeModal.addEventListener("click", () => {
    modal.style.display = "none";
  });

  window.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.style.display = "none";
    }
  });



  // Open Post Settings section
  openSettings.addEventListener("click", () => {
    mainContent.style.display = "none";
    settingsContent.style.display = "block";
  });

  // Back to Post main section
  settingsBack.addEventListener("click", () => {
    settingsContent.style.display = "none";
    mainContent.style.display = "block";
  });

  // Done with settings
  settingsDone.addEventListener("click", () => {
    const selected = document.querySelector('input[name="visibility"]:checked').value;
    console.log("Post visibility set to:", selected);
    settingsContent.style.display = "none";
    mainContent.style.display = "block";
  });
});



//   photo uploading


function handleAction(action) {
  if (action === 'photo') {
    // Open the post modal and focus image input inside modal
    const modal = document.getElementById('postModal');
    modal.style.display = 'block';
    // Simulate click on imageInput inside modal
    setTimeout(function () {
      document.getElementById('imageInput').click();
    }, 200);
    // Remove photo preview from feed area if any
    document.getElementById('photoPreview').src = '';
    document.getElementById('photoPreviewContainer').style.display = 'none';
  }
  // add more actions if needed
}

// Show image preview after selecting a file
document.getElementById('photoInput').addEventListener('change', function (event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      // Only show preview in modal, not in feed
      const modalPreview = document.getElementById('imagePreview');
      modalPreview.src = e.target.result;
      modalPreview.style.display = 'block';
    };
    reader.readAsDataURL(file);
  }
});


function toggleDropdown(button) {
  const dropdown = button.nextElementSibling;
  dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
}

// Optional: close menu when clicking outside
document.addEventListener('click', function (event) {
  const dropdowns = document.querySelectorAll('.dropdown-menu');
  dropdowns.forEach(menu => {
    if (!menu.parentElement.contains(event.target)) {
      menu.style.display = 'none';
    }
  });
});

// Image preview when file is selected
$(document).ready(function () {
  $('#imageInput').on('change', function () {
    const file = this.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function (e) {
        $('#imagePreview').attr('src', e.target.result).css('display', 'block');
      };
      reader.readAsDataURL(file);
    }
  });

  // Reset modal image preview on close
  $('#closeModal').on('click', function () {
    $('#imagePreview').hide().attr('src', '');
    $('#imageInput').val('');
  });
});

$(document).ready(function () {
  $('#submitPost').on('click', function () {
    const content = $('#postText').val().trim();
    const imageFile = $('#imageInput')[0].files[0];

    if (!content && !imageFile) {
      alert('Please write something or attach an image.');
      return;
    }

    const formData = new FormData();
    formData.append('content', content);
    if (imageFile) {
      formData.append('image', imageFile);
    }

    fetch('http://localhost:5000/api/posts/create', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      },
      body: formData
    })
      .then(res => res.json())
      .then(data => {
        if (data.message === 'Post created successfully') {
          alert('Post uploaded!');
          $('#postModal').hide();
          $('#postText').val('');
          $('#imageInput').val('');
          $('#imagePreview').hide().attr('src', '');
          // Hide photo preview in feed after post
          document.getElementById('photoPreview').src = '';
          document.getElementById('photoPreviewContainer').style.display = 'none';
          fetchPosts(); // Refresh feed
        } else {
          alert(data.message || 'Something went wrong');
        }
      })
      .catch(err => {
        console.error('Post error:', err);
        alert('Upload failed. Try again.');
      });
  });
});
