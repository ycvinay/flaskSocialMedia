$(document).ready(function () {
  // Fetch user profile from localStorage
  const userProfile = JSON.parse(localStorage.getItem("userProfile"));

  const token = localStorage.getItem("token");
  const expiry = localStorage.getItem("tokenExpiry");

  if (!token || !expiry || Date.now() > Number(expiry)) {
    // Token expired or doesn't exist
    localStorage.clear(); // Clear any leftover data
    window.location.href = "login.html"; // Redirect to login
    return;
  }

  // Check if user profile exists and has avatar
  // Set avatar
  const avatarUrl = userProfile && userProfile.avatar
    ? `http://localhost:5000/uploads/avatars/${userProfile.avatar}`
    : '../images/default_profile.png';
  $("#avatar").attr("src", avatarUrl);
  $("#start-post-avatar").attr("src", avatarUrl);

  // Update name and bio if they exist in localStorage
  if (userProfile && userProfile.username) {
    $("#userName").text(userProfile.username);
  }

  if (userProfile && userProfile.bio) {
    $("#userBio").text(userProfile.bio);
  }

  // Fetch posts after loading the profile
  fetchPosts();
});

// Handle opening edit modal with existing values
function openEditPostModal(postId, currentContent) {
  $("#editPostId").val(postId);
  $("#editPostContent").val(currentContent);

  // Ensure previous file input is cleared
  $("#editPostImage").val("");

  const editModal = new bootstrap.Modal(
    document.getElementById("editPostModal")
  );
  editModal.show();
}

document
  .querySelector('[data-bs-target="#editModal"]')
  .addEventListener("click", () => {
    const userProfile = JSON.parse(localStorage.getItem("userProfile"));
    $("#editName").val(userProfile.name || "");
    $("#editBio").val(userProfile.bio || "");
  });

// Handle Edit Profile Form Submit
$("#editProfileForm").submit(function (e) {
  e.preventDefault();

  const name = $("#editName").val();
  const bio = $("#editBio").val();
  const avatarFile = $("#editAvatar")[0].files[0];

  const formData = new FormData();
  if (name) formData.append("name", name);
  if (bio) formData.append("bio", bio);
  if (avatarFile) formData.append("avatar", avatarFile);

  fetch("http://localhost:5000/api/user/update-profile", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: formData,
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.user) {
        localStorage.setItem("userProfile", JSON.stringify(data.user));
        alert(data.message || "Profile updated!");
        location.reload();
      } else {
        throw new Error(data.message || "Failed to update profile.");
      }
    })
    .catch((err) => {
      console.error("Error updating profile:", err);
      alert("Update failed. Please try again.");
    });
});

// Submit edit post form
$("#editPostForm").submit(function (e) {
  e.preventDefault();

  const postId = $("#editPostId").val();
  const content = $("#editPostContent").val();
  const imageFile = $("#editPostImage")[0].files[0];

  const formData = new FormData();
  formData.append("content", content);
  if (imageFile) {
    formData.append("image", imageFile);
  }

  fetch(`http://localhost:5000/api/posts/edit/${postId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: formData,
  })
    .then((res) => res.json())
    .then((data) => {
      $("#editPostModal").modal("hide");
      fetchPosts(); // Refresh posts
    })
    .catch((err) => {
      console.error("Error updating post:", err);
    });
});

function fetchPosts() {
  fetch("http://localhost:5000/api/posts/myPosts", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  })
    .then((res) => res.json())
    .then((posts) => {
      const container = document.getElementById("posts-container");
      container.innerHTML = "";

      if (!posts.length) {
        container.innerHTML =
          "<p style='text-align:center;'>No posts available</p>";
        return;
      }

      posts.forEach((post) => {
        const avatar =
          post.author_avatar ||
          (post.author && post.author.avatar) ||
          "default_profile.png";
        const avatarUrl = `http://localhost:5000/uploads/avatars/${avatar}`;
        const postImageUrl = post.image
          ? `http://localhost:5000/uploads/posts/${post.image}`
          : null;

        const card = document.createElement("div");
        card.className = "post-card";


        const liked = post.liked_by_user ? "👍 Liked" : "👍 Like";
        const likedClass = post.liked_by_user ? "liked-btn" : "";

        card.innerHTML = `
          <div class="post-header">
            <img src="${avatarUrl}" alt="Profile Picture" class="profile-img">
            <div class="post-info">
              <strong>${post.author_name || (post.author && post.author.name) || ""
          }</strong><br>
              <small>@${post.author_username ||
          (post.author && post.author.username) ||
          ""
          }</small><br>
              <span class="post-meta">${new Date(
            post.created_at
          ).toLocaleString()} • 🌐</span>
            </div>
            <div class="dropdown">
              <button class="dots-btn" onclick="toggleDropdown(this)">⋯</button>
              <div class="dropdown-menu">
  <a href="#" onclick="openEditPostModal(${post.id}, \`${post.content.replace(
            /`/g,
            "\\`"
          )}\`)">Edit</a>
  <a href="#" onclick="deletePost(${post.id})">Remove</a>
</div>

    </div>
          </div>

          <div class="post-content">
            <p>${post.content}</p>
            ${postImageUrl ? `
            <div class="post-image-container" style="background-color: #f0f2f5; border-radius: 8px; margin-top: 10px; display: flex; justify-content: center; align-items: center; overflow: hidden; max-height: 500px;">
              <img src="${postImageUrl}" style="max-width: 100%; max-height: 500px; object-fit: contain; width: auto; height: auto;" />
            </div>` : ""}
          </div>

          <div class="post-stats">
            <span class="likes-count" onclick="openLikesModal(${post.id})">${post.likes_count
          } Likes</span>
            <span class="comments-count" onclick="openCommentsModal(${post.id
          })">${post.comments_count} Comments</span>
          </div>

          <div class="post-actions">
            <button class="like-btn ${likedClass}" onclick="react('like', ${post.id
          }, this)">${liked}</button>
            <button onclick="react('comment', ${post.id
          }, this)">💬 Comment</button>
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
    .catch((err) => {
      console.error("Error fetching posts:", err);
    });
}

function deletePost(postId) {
  if (confirm("Are you sure you want to delete this post?")) {
    fetch(`http://localhost:5000/api/posts/delete/${postId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then(() => fetchPosts())
      .catch((err) => console.error("Error deleting post:", err));
  }
}

function toggleDropdown(button) {
  const dropdown = button.nextElementSibling;
  dropdown.style.display =
    dropdown.style.display === "block" ? "none" : "block";
}

function react(type, postId, btn) {
  if (type === "comment") {
    currentPostId = postId;
    $("#commentModal").modal("show");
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
      .then((res) =>
        res.json().then((data) => ({ status: res.status, ok: res.ok, data }))
      )
      .then(({ status, ok, data }) => {
        const likeSpan = btn
          .closest(".post-card")
          .querySelector(".post-stats span");
        let count = 0;
        if (likeSpan) {
          const match = likeSpan.textContent.match(/(\d+)/);
          if (match) count = parseInt(match[1], 10);
        }

        if (ok && status === 200) {
          if (!isLiked) {
            btn.textContent = "👍 Liked";
            btn.classList.add("liked-btn");
            if (likeSpan) likeSpan.textContent = `${count + 1} Likes`;
          } else {
            btn.textContent = "👍 Like";
            btn.classList.remove("liked-btn");
            if (likeSpan)
              likeSpan.textContent = `${Math.max(count - 1, 0)} Likes`;
          }
        } else {
          alert(data.message || "Action failed");
        }
      })
      .catch((err) => {
        console.error("Reaction failed:", err);
        alert("Something went wrong.");
      });
  }
}

// function openLikesModal(postId) {
//   fetch(`http://localhost:5000/api/posts/likes/${postId}`, {
//     method: "GET",
//     headers: {
//       Authorization: `Bearer ${localStorage.getItem("token")}`,
//     },
//   })
//     .then((response) => response.json())
//     .then((data) => {
//       const likesModal = document.getElementById("likesModal");
//       const likesList = document.getElementById("likesList");
//       likesList.innerHTML = ""; // Clear existing list

//       if (data.likes && data.likes.length) {
//         data.likes.forEach((like) => {
//           const likeItem = document.createElement("div");
//           likeItem.className = "like-item d-flex align-items-center mb-2";
//           likeItem.style.cursor = "pointer";
//           likeItem.setAttribute("data-user-id", like.id); // Add user ID

//           likeItem.innerHTML = `
//           <img src="http://localhost:5000/uploads/avatars/${like.avatar || "default_profile.png"
//             }" alt="avatar" class="rounded-circle me-2" width="40" height="40">
//           <div>
//             <p class="mb-0"><strong>${like.username}</strong></p>
//           </div>
//         `;

//           // Add click event to open the user profile
//           likeItem.addEventListener("click", () => {
//             window.location.href = `../views/user-profile.html?userId=${like.id}`;
//           });

//           likesList.appendChild(likeItem);
//         });
//       } else {
//         likesList.innerHTML = "<p>No likes yet.</p>";
//       }

//       // Show the modal
//       likesModal.style.display = "flex";
//     })
//     .catch((err) => {
//       console.error("Error fetching likes:", err);
//     });
// }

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

// function openCommentsModal(postId) {
//   fetch(`http://localhost:5000/api/posts/comments/${postId}`, {
//     method: "GET",
//     headers: {
//       Authorization: `Bearer ${localStorage.getItem("token")}`,
//     },
//   })
//     .then((response) => response.json())
//     .then((data) => {
//       const commentsModal = document.getElementById("commentsModal");
//       const commentsList = document.getElementById("commentsList");
//       commentsList.innerHTML = ""; // Clear existing list

//       if (data.comments && data.comments.length) {
//         data.comments.forEach((comment) => {
//           const commentItem = document.createElement("div");
//           commentItem.className = "comment-item";

//           commentItem.innerHTML = `
//           <div class="comment-user d-flex align-items-start gap-2">
//             <a href="../views/user-profile.html?userId=${comment.user_id}">
//               <img src="http://localhost:5000/uploads/avatars/${comment.avatar || "default_profile.png"
//             }" class="comment-avatar" width="40" height="40" style="border-radius: 50%;" />
//             </a>
//             <div class="comment-details">
//               <a href="../views/user-profile.html?userId=${comment.user_id
//             }" class="text-decoration-none text-dark fw-bold">${comment.username
//             }</a>
//               <p class="comment-text mb-1">${comment.comment}</p>
//             </div>
//           </div>
//         `;

//           commentsList.appendChild(commentItem);
//         });
//       } else {
//         commentsList.innerHTML = "<p>No comments yet.</p>";
//       }

//       commentsModal.style.display = "flex";
//     })
//     .catch((err) => {
//       console.error("Error fetching comments:", err);
//     });
// }

// Close modals when the user clicks outside the modal content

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

window.onclick = function (event) {
  const likesModal = document.getElementById("likesModal");
  const commentsModal = document.getElementById("commentsModal");

  if (event.target == likesModal) {
    likesModal.style.display = "none";
  } else if (event.target == commentsModal) {
    commentsModal.style.display = "none";
  }
};

// submit comment
function submitComment() {
  const cmnt = $("#commentInput").val().trim();
  if (!cmnt) {
    alert("Please enter a comment.");
    return;
  }

  $.ajax({
    url: "http://localhost:5000/api/posts/comments/add",
    method: "POST",
    contentType: "application/json",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    data: JSON.stringify({
      postId: currentPostId,
      comment: cmnt,
    }),
    success: function (data) {
      alert(data.message);
      $("#commentInput").val("");
      $("#commentModal").modal("hide");
      fetchPosts(); // Refresh posts
    },
    error: function (xhr) {
      console.error("Comment error:", xhr);
      alert("Failed to comment.");
    },
  });
}

// Optional: close menu when clicking outside
document.addEventListener("click", function (event) {
  const dropdowns = document.querySelectorAll(".dropdown-menu");
  dropdowns.forEach((menu) => {
    if (!menu.parentElement.contains(event.target)) {
      menu.style.display = "none";
    }
  });
});
