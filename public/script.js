// Слайдер з автоматичною зміною та паузою при наведенні
const slides = document.querySelector('.slides');
const images = document.querySelectorAll('.slides img');
const slider = document.querySelector('.slider');
let index = 0;
let intervalId;

// Створюємо навігаційні точки
const sliderNav = document.createElement('div');
sliderNav.className = 'slider-nav';
slider.appendChild(sliderNav);

images.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.className = 'dot';
    if (i === 0) dot.classList.add('active');
    dot.addEventListener('click', () => goToSlide(i));
    sliderNav.appendChild(dot);
});

const dots = document.querySelectorAll('.dot');

function goToSlide(slideIndex) {
    index = slideIndex;
    slides.style.transform = `translateX(-${index * 100}%)`;

    // Оновлюємо активну точку
    dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === index);
    });
}

function showNextSlide() {
    index = (index + 1) % images.length;
    goToSlide(index);
}

function startSlider() {
    intervalId = setInterval(showNextSlide, 4000);
}

// Запускаємо слайдер
startSlider();

// Зупиняємо при наведенні
slider.addEventListener('mouseenter', () => {
    clearInterval(intervalId);
});

// Продовжуємо при відведенні
slider.addEventListener('mouseleave', () => {
    startSlider();
});

// Додаємо можливість перемикання стрілками клавіатури
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
        clearInterval(intervalId);
        index = (index - 1 + images.length) % images.length;
        goToSlide(index);
        startSlider();
    } else if (e.key === 'ArrowRight') {
        clearInterval(intervalId);
        index = (index + 1) % images.length;
        goToSlide(index);
        startSlider();
    }
});

// Плавна прокрутка для всіх посилань з якорями
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        if (targetId === '#') return;

        const targetElement = document.querySelector(targetId);
        if (targetElement) {
            window.scrollTo({
                top: targetElement.offsetTop - 80,
                behavior: 'smooth'
            });
        }
    });
});

// Функція валідації номера телефону
function validatePhone(phone) {
    // Видаляємо всі символи, крім цифр
    const cleaned = phone.replace(/\D/g, '');

    // Перевіряємо формат українського номера
    // Може починатися з: 380, 0, +380
    // Повинно бути 10-12 цифр залежно від формату
    const regex = /^(?:\+?380|0)?\d{9}$/;
    return regex.test(cleaned);
}

// Функція форматування номера телефону
function formatPhoneNumber(phone) {
    const cleaned = phone.replace(/\D/g, '');

    if (cleaned.length === 10 && cleaned.startsWith('0')) {
        // Формат: 0XX XXX XX XX
        return cleaned.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4');
    } else if (cleaned.length === 12 && cleaned.startsWith('380')) {
        // Формат: +380 XX XXX XX XX
        return '+380 ' + cleaned.slice(3).replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4');
    }

    return phone;
}

// Обробка форми
document.getElementById('contact-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const form = this;
    const phoneInput = form.querySelector('input[name="phone"]');
    const nameInput = form.querySelector('input[name="name"]');
    const phone = phoneInput.value.trim();
    const name = nameInput.value.trim();

    // Валідація імені
    if (!name) {
        showError('Будь ласка, введіть ваше ім\'я');
        nameInput.focus();
        return;
    }

    // Валідація телефону
    if (!phone) {
        showError('Будь ласка, введіть ваш номер телефону');
        phoneInput.focus();
        return;
    }

    if (!validatePhone(phone)) {
        showError('Будь ласка, введіть коректний номер телефону у форматі: 0XX XXX XX XX або +380 XX XXX XX XX');
        phoneInput.focus();
        phoneInput.select();
        return;
    }

    const formData = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.textContent;

    // Змінюємо текст кнопки на час відправки
    submitBtn.textContent = 'Відправка...';
    submitBtn.disabled = true;

    // Відправляємо дані через Fetch API
    fetch('/send', {
        method: 'POST',
        body: new URLSearchParams(formData)
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Показуємо повідомлення про успіх
                document.getElementById('success-message').textContent = data.message;
                document.getElementById('success-modal').style.display = 'flex';

                // Очищаємо форму
                form.reset();
            } else {
                // Показуємо помилку від сервера
                showError(data.message || 'Виникла помилка при відправці заявки');
            }
        })
        .catch(error => {
            console.error('Помилка:', error);
            showError('Виникла помилка при відправці. Спробуйте ще раз.');
        })
        .finally(() => {
            // Відновлюємо кнопку
            submitBtn.textContent = originalBtnText;
            submitBtn.disabled = false;
        });
});

// Функція для показу помилок
function showError(message) {
    // Видаляємо стару помилку, якщо вона є
    const existingError = document.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }

    // Створюємо нове повідомлення про помилку
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <div class="error-icon">
            <i class="fas fa-exclamation-circle"></i>
        </div>
        <div class="error-text">${message}</div>
        <button class="error-close"><i class="fas fa-times"></i></button>
    `;

    // Додаємо стилі
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #e74c3c;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        animation: slideInRight 0.3s ease;
        max-width: 400px;
    `;

    // Додаємо іконку стилі
    errorDiv.querySelector('.error-icon').style.cssText = `
        font-size: 1.5em;
    `;

    // Додаємо текст стилі
    errorDiv.querySelector('.error-text').style.cssText = `
        flex: 1;
        font-size: 0.95em;
    `;

    // Додаємо кнопку закриття стилі
    errorDiv.querySelector('.error-close').style.cssText = `
        background: transparent;
        border: none;
        color: white;
        cursor: pointer;
        font-size: 1em;
        padding: 5px;
    `;

    document.body.appendChild(errorDiv);

    // Автоматично видаляємо через 5 секунд
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => errorDiv.remove(), 300);
        }
    }, 5000);

    // Закриття по кліку
    errorDiv.querySelector('.error-close').addEventListener('click', () => {
        errorDiv.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => errorDiv.remove(), 300);
    });
}

// Додаємо анімації для повідомлення про помилку
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Маска для номера телефону
document.querySelector('input[name="phone"]').addEventListener('input', function(e) {
    let value = e.target.value.replace(/\D/g, '');

    if (value.startsWith('380') && value.length === 12) {
        // Формат: +380 XX XXX XX XX
        value = '+380 ' + value.slice(3).replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4');
    } else if (value.startsWith('0') && value.length === 10) {
        // Формат: 0XX XXX XX XX
        value = value.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4');
    } else if (value.length > 0 && !value.startsWith('0') && !value.startsWith('380')) {
        // Якщо починається не з 0 або 380, додаємо 0
        value = '0' + value;
        if (value.length === 10) {
            value = value.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4');
        }
    }

    e.target.value = value;
});

// Валідація при втраті фокусу
document.querySelector('input[name="phone"]').addEventListener('blur', function(e) {
    const phone = e.target.value.trim();
    if (phone && !validatePhone(phone)) {
        e.target.style.borderColor = '#e74c3c';
        e.target.style.boxShadow = '0 0 0 3px rgba(231, 76, 60, 0.1)';
    } else {
        e.target.style.borderColor = '';
        e.target.style.boxShadow = '';
    }
});

// Валідація при фокусі
document.querySelector('input[name="phone"]').addEventListener('focus', function(e) {
    e.target.style.borderColor = '#ff6600';
    e.target.style.boxShadow = '0 0 0 3px rgba(255, 102, 0, 0.1)';
});

// Закриття модального вікна
document.getElementById('close-modal').addEventListener('click', function() {
    document.getElementById('success-modal').style.display = 'none';
});

// Закриття модального вікна при кліку поза ним
document.getElementById('success-modal').addEventListener('click', function(e) {
    if (e.target === this) {
        this.style.display = 'none';
    }
});

// Закриття модального вікна клавішею ESC
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        document.getElementById('success-modal').style.display = 'none';
    }
});