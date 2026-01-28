const slides = document.querySelector('.slides');
const images = document.querySelectorAll('.slides img');
let index = 0;

function showNextSlide() {
    index++;
    if (index >= images.length) index = 0;
    slides.style.transform = `translateX(-${index * 100}%)`;
}

setInterval(showNextSlide, 3000); // змінюємо фото кожні 3 секунди
