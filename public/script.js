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