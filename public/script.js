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

// Обробка форми
document.getElementById('contact-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const form = this;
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
            }
        })
        .catch(error => {
            console.error('Помилка:', error);
            alert('Виникла помилка при відправці. Спробуйте ще раз.');
        })
        .finally(() => {
            // Відновлюємо кнопку
            submitBtn.textContent = originalBtnText;
            submitBtn.disabled = false;
        });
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