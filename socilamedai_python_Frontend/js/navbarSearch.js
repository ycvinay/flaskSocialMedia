function initNavbarSearch() {
    const searchInput = document.getElementById('searchInput');
    const suggestions = document.getElementById('suggestions');
    const spinner = document.getElementById('spinner');
  
    if (!searchInput || !suggestions || !spinner) return;
  
    let debounceTimeout;
  
    searchInput.addEventListener('input', function () {
      const query = this.value.trim().toLowerCase();
      clearTimeout(debounceTimeout);
      suggestions.innerHTML = '';
      suggestions.style.display = 'none';
      spinner.style.display = 'none';

      console.log('[NavbarSearch] Input event, query:', query);

      if (query.length < 2) return;

      spinner.style.display = 'block';

      debounceTimeout = setTimeout(async () => {
        try {
            console.log('[NavbarSearch] Fetching:', `http://localhost:5000/api/user/search?q=${encodeURIComponent(query)}`);
            const response = await fetch(`http://localhost:5000/api/user/search?q=${encodeURIComponent(query)}`);
            const data = await response.json();
            console.log('[NavbarSearch] API response:', data);
            spinner.style.display = 'none';
            suggestions.innerHTML = '';

            // Backend returns { users: [...] } — normalize to an array
            const users = Array.isArray(data) ? data : (data.users || []);
            console.log('[NavbarSearch] Normalized users:', users);

            if (!Array.isArray(users) || users.length === 0) {
              suggestions.innerHTML = '<li>No search found</li>';
            } else {
              users.forEach(user => {
              const username = user.username;
              const startIndex = username.toLowerCase().indexOf(query);
              const endIndex = startIndex + query.length;

              const avatarUrl = user.avatar
                ? `http://localhost:5000/uploads/avatars/${user.avatar}`
                : '../images/default_profile.png';

              const highlighted = username.slice(0, startIndex) +
                '<strong>' + username.slice(startIndex, endIndex) + '</strong>' +
                username.slice(endIndex);

                const li = document.createElement('li');
                li.dataset.userId = user.id;
                li.innerHTML = `
                  <div style="display: flex; align-items: center; gap: 8px; padding: 5px 10px;">
                    <img src="${avatarUrl}"
                         alt="${user.username}"
                         style="width: 24px; height: 24px; border-radius: 50%;"
                         onerror="this.onerror=null;this.src='../images/default_profile.png';">
                    <span>${highlighted}</span>
                  </div>
                `;
                suggestions.appendChild(li);
                console.log('[NavbarSearch] Appended user:', user);
            });
          }

          suggestions.style.display = 'block';
          console.log('[NavbarSearch] Suggestions shown');
        } catch (error) {
          spinner.style.display = 'none';
          suggestions.innerHTML = '<li>Error fetching data</li>';
          console.error('[NavbarSearch] API error:', error);
        }
      }, 500);
    });

    suggestions.addEventListener('click', (e) => {
      const li = e.target.closest('li[data-user-id]');
      if (!li) return;
    
      const userId = li.dataset.userId;
      localStorage.setItem('viewUserId', userId); 
    
      // Redirect to profile.html (same page you use for current user)
      window.location.href = `../views/user-profile.html?userId=${userId}`;
    });
    
  }

  
  