require 'sinatra'
require 'sinatra/reloader' if development?
require 'json'
require 'time'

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
end

# Зберігаємо замовлення
def save_order(order)
  orders = read_orders
  order['id'] = Time.now.to_i.to_s + rand(1000..9999).to_s
  order['created_at'] = Time.now.iso8601
  order['status'] = 'new' # новий за статусом
  orders << order
  File.write(ORDERS_FILE, orders.to_json)
  order
end

# Оновлюємо статус замовлення
def update_order_status(order_id, status)
  orders = read_orders
  order = orders.find { |o| o['id'] == order_id }
  return false unless order

  order['status'] = status
  order['updated_at'] = Time.now.iso8601
  File.write(ORDERS_FILE, orders.to_json)
  true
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
  halt 401, "Not authorized\n"
end

def authorized?
  @auth ||= Rack::Auth::Basic::Request.new(request.env)
  @auth.provided? && @auth.basic? && @auth.credentials &&
    @auth.credentials == ['admin', 'budmoda2024'] # Логін: admin, Пароль: budmoda2024
end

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
  name = params[:name]
  phone = params[:phone]

  # Зберігаємо заявку
  order = {
    'name' => name,
    'phone' => phone,
    'source' => 'website_form'
  }

  saved_order = save_order(order)

  # Логування в консоль
  puts "=" * 50
  puts "НОВЕ ЗАМОВЛЕНЯ ##{saved_order['id']}"
  puts "Ім'я: #{name}"
  puts "Телефон: #{phone}"
  puts "Час: #{saved_order['created_at']}"
  puts "=" * 50

  # Повертаємо JSON відповідь
  content_type :json
  {
    success: true,
    message: "Дякуємо! Ми отримали вашу заявку та зв'яжемося з вами найближчим часом.",
    order_id: saved_order['id']
  }.to_json
end

# Сторінка для перевірки роботи адмінки (без пароля)
get '/admin/test' do
  "Адмін-панель працює! Перейдіть до <a href='/admin'>/admin</a> для автентифікації."
end