document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");

  if (token) {
    // User is already logged in, redirect to home page
    window.location.href = "home.html";
  }
});


$(document).ready(function () {
  $('#loginForm').on('submit', function (e) {
    e.preventDefault();

    const username = $('#username').val().trim();
    const password = $('#password').val().trim();

    let isValid = true;

    if (!username) {
      $('#username').addClass('is-invalid');
      isValid = false;
    } else {
      $('#username').removeClass('is-invalid');
    }

    if (!password) {
      $('#password').addClass('is-invalid');
      isValid = false;
    } else {
      $('#password').removeClass('is-invalid');
    }

    if (!isValid) return;

    // Show loading spinner
    $('#btnText').text('Logging in...');
    $('#btnSpinner').removeClass('d-none');
    $('button[type="submit"]').prop('disabled', true);

    // Send request to backend
    $.ajax({
      url: 'http://localhost:5000/api/auth/login', // Update with your backend URL
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({ username, password }),

      success: function (response) {
        const toastSuccess = new bootstrap.Toast(document.getElementById('loginToast'));
        toastSuccess.show();

        // Store token and user profile data in localStorage
        localStorage.setItem('token', response.token);
        localStorage.setItem('userProfile', JSON.stringify(response.user)); // Storing user profile

        const expiryTime = Date.now() + 60 * 60 * 1000; // 1 hour in milliseconds
        localStorage.setItem('tokenExpiry', expiryTime);

        setTimeout(() => {
          window.location.href = "home.html"; // Redirect after login
        }, 1500);
      },

      error: function (xhr) {
        const toastFail = new bootstrap.Toast(document.getElementById('loginFailToast'));
        toastFail.show();
      },

      complete: function () {
        $('#btnText').text('Log In');
        $('#btnSpinner').addClass('d-none');
        $('button[type="submit"]').prop('disabled', false);
      }
    });
  });

  // Toggle Password Visibility
  $('#toggleLoginPassword').on('click', function () {
    const passwordInput = $('#password');
    const type = passwordInput.attr('type') === 'password' ? 'text' : 'password';
    passwordInput.attr('type', type);
    $(this).toggleClass('bi-eye bi-eye-slash');
  });
});
