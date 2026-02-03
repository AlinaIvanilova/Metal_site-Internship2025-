require 'sinatra'
require 'sinatra/reloader' if development?
require 'json'
require 'time'
require 'logger'
require 'securerandom' # Додай цей require

# Конфігурація
configure do
  set :public_folder, 'public'
  set :views, 'views'

  # УВІМКНУТИ СЕСІЇ ПЕРШЕ!
  enable :sessions
  # Генеруємо випадковий ключ (мінімум 64 символи)
  set :session_secret, ENV['SESSION_SECRET'] || SecureRandom.hex(32)

  # Тепер можна використовувати захист
  use Rack::Protection::RemoteToken
  use Rack::Protection::SessionHijacking
end

# Решта твого коду залишається без змін...
# Логер
def logger
  @logger ||= Logger.new(STDOUT)
end

# Просте зберігання даних у файлі JSON
ORDERS_FILE = 'orders.json'

# Ініціалізуємо файл замовлень, якщо його немає
def init_orders_file
  unless File.exist?(ORDERS_FILE)
    File.write(ORDERS_FILE, [].to_json)
  end
end

# Зчитуємо всі замовлення
def read_orders
  init_orders_file
  JSON.parse(File.read(ORDERS_FILE))
rescue => e
  logger.error("Помилка читання файлу замовлень: #{e.message}")
  []
end

# Функція для валідації номера телефону на сервері
def validate_phone(phone)
  # Видаляємо всі нецифрові символи
  cleaned = phone.gsub(/\D/, '')

  # Перевіряємо українські формати номерів
  if cleaned.match?(/^0\d{9}$/) || cleaned.match?(/^380\d{9}$/)
    return { valid: true, formatted: format_phone(cleaned) }
  else
    return {
      valid: false,
      message: "Невірний формат номера. Використовуйте формат: 0XX XXX XX XX або +380 XX XXX XX XX"
    }
  end
end

# Функція для форматування номера
def format_phone(phone)
  cleaned = phone.gsub(/\D/, '')

  if cleaned.length == 10 && cleaned.start_with?('0')
    cleaned.gsub(/(\d{3})(\d{3})(\d{2})(\d{2})/, '\1 \2 \3 \4')
  elsif cleaned.length == 12 && cleaned.start_with?('380')
    "+380 " + cleaned[3..-1].gsub(/(\d{2})(\d{3})(\d{2})(\d{2})/, '\1 \2 \3 \4')
  else
    phone
  end
end

# Функція для валідації імені
def validate_name(name)
  if name.match?(/^[A-Za-zА-Яа-яІіЇїЄєҐґ\s\'\-]{2,50}$/)
    { valid: true }
  else
    {
      valid: false,
      message: "Будь ласка, введіть коректне ім'я (2-50 символів). Дозволені тільки букви, пробіли, апостроф та дефіс."
    }
  end
end

# Зберігаємо замовлення
def save_order(order)
  orders = read_orders
  order['id'] = Time.now.to_i.to_s + rand(1000..9999).to_s
  order['created_at'] = Time.now.iso8601
  order['status'] = 'new'
  orders << order

  begin
    File.write(ORDERS_FILE, orders.to_json)
    logger.info("Збережено нове замовлення ##{order['id']} - #{order['name']}")
    order
  rescue => e
    logger.error("Помилка збереження замовлення: #{e.message}")
    nil
  end
end

# Оновлюємо статус замовлення
def update_order_status(order_id, status)
  orders = read_orders
  order = orders.find { |o| o['id'] == order_id }
  return false unless order

  order['status'] = status
  order['updated_at'] = Time.now.iso8601

  begin
    File.write(ORDERS_FILE, orders.to_json)
    logger.info("Оновлено статус замовлення ##{order_id} -> #{status}")
    true
  rescue => e
    logger.error("Помилка оновлення статусу: #{e.message}")
    false
  end
end

# Фільтруємо замовлення за статусом
def filter_orders(status = nil)
  orders = read_orders
  if status && status != 'all'
    orders.select { |o| o['status'] == status }
  else
    orders
  end
end

# Базова автентифікація для адмінки
def protected!
  return if authorized?
  headers['WWW-Authenticate'] = 'Basic realm="Restricted Area"'
  halt 401, "Не авторизовано\n"
end

def authorized?
  @auth ||= Rack::Auth::Basic::Request.new(request.env)
  @auth.provided? && @auth.basic? && @auth.credentials &&
    @auth.credentials == ['admin', 'budmoda2024']
end

# Таймінг запитів
before do
  @request_time = Time.now
end

after do
  duration = Time.now - @request_time
  logger.info("#{request.request_method} #{request.path} - #{response.status} (#{duration.round(3)}s)")
end

# ===== МАРШРУТИ =====

# Головна сторінка сайту
get '/' do
  erb :index
end

# Адмін-панель (потребує автентифікації)
get '/admin' do
  protected!

  @status_filter = params[:status] || 'all'
  @orders = filter_orders(@status_filter)
  @orders_count = {
    all: read_orders.count,
    new: filter_orders('new').count,
    processing: filter_orders('processing').count,
    completed: filter_orders('completed').count,
    cancelled: filter_orders('cancelled').count
  }

  erb :admin
end

# API для отримання замовлень у JSON форматі
get '/admin/api/orders' do
  protected!

  content_type :json
  {
    orders: read_orders,
    stats: {
      total: read_orders.count,
      new: filter_orders('new').count
    }
  }.to_json
end

# Оновлення статусу замовлення
post '/admin/orders/:id/update' do
  protected!

  if update_order_status(params[:id], params[:status])
    redirect '/admin?status=' + (params[:status_filter] || 'all')
  else
    status 404
    "Замовлення не знайдено"
  end
end

# Обробка заявки з форми
post '/send' do
  content_type :json

  begin
    name = params[:name].to_s.strip
    phone = params[:phone].to_s.strip

    # Валідація імені
    name_validation = validate_name(name)
    unless name_validation[:valid]
      status 400
      return {
        success: false,
        message: name_validation[:message]
      }.to_json
    end

    # Валідація телефону
    if phone.empty?
      status 400
      return {
        success: false,
        message: "Будь ласка, введіть номер телефону"
      }.to_json
    end

    phone_validation = validate_phone(phone)
    unless phone_validation[:valid]
      status 400
      return {
        success: false,
        message: phone_validation[:message]
      }.to_json
    end

    # Зберігаємо заявку
    order = {
      'name' => name,
      'phone' => phone_validation[:formatted] || phone,
      'phone_raw' => phone.gsub(/\D/, ''),
      'source' => 'website_form'
    }

    saved_order = save_order(order)

    if saved_order.nil?
      status 500
      return {
        success: false,
        message: "Сталася помилка при збереженні заявки. Спробуйте ще раз."
      }.to_json
    end

    logger.info("НОВЕ ЗАМОВЛЕНЯ ##{saved_order['id']} - #{name}, #{order['phone']}")

    {
      success: true,
      message: "Дякуємо, #{name}! Ми отримали вашу заявку та зв'яжемося з вами найближчим часом.",
      order_id: saved_order['id']
    }.to_json

  rescue => e
    logger.error("Помилка при обробці заявки: #{e.message}")
    status 500
    {
      success: false,
      message: "Сталася внутрішня помилка сервера. Спробуйте пізніше."
    }.to_json
  end
end

# Сторінка для перевірки роботи адмінки (без пароля)
get '/admin/test' do
  "Адмін-панель працює! Перейдіть до <a href='/admin'>/admin</a> для автентифікації."
end

# Статус сайту
get '/status' do
  "Сайт працює! Загальна кількість замовлень: #{read_orders.count}"
end

# Обробка 404 помилок
not_found do
  "Сторінку не знайдено. <a href='/'>На головну</a>"
end

# Обробка помилок сервера
error do
  "Сталася помилка сервера. Спробуйте пізніше."
end