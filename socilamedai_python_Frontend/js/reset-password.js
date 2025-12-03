$('#toggleNewPass').on('click', function () {
    const input = $('#newPass');
    const icon = $(this);
    const type = input.attr('type') === 'password' ? 'text' : 'password';
    input.attr('type', type);
    icon.toggleClass('bi-eye bi-eye-slash');
  });
  
  $('#toggleConfirmPass').on('click', function () {
    const input = $('#confirmPass');
    const icon = $(this);
    const type = input.attr('type') === 'password' ? 'text' : 'password';
    input.attr('type', type);
    icon.toggleClass('bi-eye bi-eye-slash');
  });
  
  $('#resetForm').on('submit', function (e) {
    e.preventDefault();
  
    const newPass = $('#newPass').val().trim();
    const confirmPass = $('#confirmPass').val().trim();
  
    if (newPass.length < 6 || newPass !== confirmPass) {
      $('#confirmPass').addClass('is-invalid');
      return;
    } else {
      $('#confirmPass').removeClass('is-invalid');
    }
  
    $('#resetBtnText').text('Saving...');
    $('#resetBtnSpinner').removeClass('d-none');
  
    setTimeout(() => {
      alert("✅ Password successfully reset!");
      window.location.href = "login.html";
    }, 1500);
  });
  