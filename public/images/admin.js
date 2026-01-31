// Скрипт для адмін-панелі

// Автоматичне оновлення сторінки кожні 60 секунд
setTimeout(function() {
    window.location.reload();
}, 60000);

// Підтвердження при зміні статусу
document.querySelectorAll('form').forEach(form => {
    form.addEventListener('submit', function(e) {
        const status = this.querySelector('input[name="status"]').value;
        const messages = {
            'processing': 'Взяти заявку в роботу?',
            'completed': 'Позначити заявку як виконану?',
            'cancelled': 'Скасувати заявку?'
        };

        if (messages[status] && !confirm(messages[status])) {
            e.preventDefault();
        }
    });
});

// Пошук за телефоном або іменем (додаємо пошукове поле)
document.addEventListener('DOMContentLoaded', function() {
    const filters = document.querySelector('.filters');
    if (filters) {
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.placeholder = 'Пошук за іменем або телефоном...';
        searchInput.style.cssText = 'padding: 8px; border: 1px solid #ddd; border-radius: 5px; width: 300px; margin-left: auto;';

        filters.appendChild(searchInput);

        searchInput.addEventListener('keyup', function() {
            const searchTerm = this.value.toLowerCase();
            const rows = document.querySelectorAll('tbody tr');

            rows.forEach(row => {
                const name = row.cells[2]?.textContent?.toLowerCase() || '';
                const phone = row.cells[3]?.textContent?.toLowerCase() || '';
                const isVisible = name.includes(searchTerm) || phone.includes(searchTerm);
                row.style.display = isVisible ? '' : 'none';
            });
        });
    }
});

// Функція для оновлення статистики без перезавантаження сторінки
function refreshStats() {
    fetch('/admin/api/orders')
        .then(response => response.json())
        .then(data => {
            // Оновлюємо статистичні картки
            document.querySelectorAll('.stat-number')[0].textContent = data.stats.total;
            document.querySelectorAll('.stat-number')[1].textContent = data.stats.new;

            // Оновлюємо лічильники у фільтрах
            const filterLinks = document.querySelectorAll('.filter-btn');
            filterLinks[0].innerHTML = `Всі (${data.stats.total})`;
            filterLinks[1].innerHTML = `Нові (${data.stats.new})`;
        })
        .catch(error => console.error('Помилка оновлення статистики:', error));
}

// Оновлюємо статистику кожні 30 секунд
setInterval(refreshStats, 30000);

// Додаємо кнопку для швидкого копіювання телефону
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('btn-view')) {
        const row = e.target.closest('tr');
        const phoneCell = row.cells[3];
        const phoneLink = phoneCell.querySelector('a');
        const phoneNumber = phoneLink ? phoneLink.textContent.trim() : '';

        if (phoneNumber) {
            // Копіюємо номер телефону в буфер обміну
            navigator.clipboard.writeText(phoneNumber)
                .then(() => {
                    const originalText = e.target.innerHTML;
                    e.target.innerHTML = '<i class="fas fa-check"></i>';
                    e.target.style.background = '#2ecc71';

                    setTimeout(() => {
                        e.target.innerHTML = originalText;
                        e.target.style.background = '';
                    }, 2000);
                })
                .catch(err => {
                    console.error('Помилка копіювання: ', err);
                });
        }
    }
});